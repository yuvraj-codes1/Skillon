'use strict'
// Shared by the scheduled crawler and the directory.
const Discovery=(()=>{
 const day=86400000
 // In Unicode mode this matches only isolated surrogate code units, not valid emoji.
 const cleanDescription=s=>s.replace(/[\uD800-\uDFFF]/gu,'')
 const repo=s=>s.toLowerCase().replace(/\.git$/,'')
 const slug=s=>s.normalize('NFKC').toLowerCase().replace(/[-_\s]+/g,'-')
 const aliases=d=>d.t===2?['r:'+repo(d.repo),...(d.githubId?['id:'+d.githubId]:[])]:['s:'+slug(d.slug||d.name),'p:'+repo(d.repo)+'/'+(d.prefix||'').toLowerCase(),...(d.blob?['b:'+d.blob]:[])]
 function index(rows){
  const seen=new Map()
  function add(d){
   const keys=aliases(d),old=keys.map(k=>seen.get(k)).find(Boolean)
   if(!old)for(const k of keys)seen.set(k,d)
   return old
  }
  rows.forEach(add)
  return add
 }
 function quality(d,now=Date.now()){
  const age=(now-Date.parse(d.pushedAt))/day
  return Math.round(Math.min(25,Math.log10(1+(d.stars||0))*6)+
   (age<=60?25:age<=180?19:age<=365?12:age<=900?5:0)+
   Math.min(15,(d.desc||'').length/8)+(d.license?10:0)+
   Math.min(10,Math.log10(1+(d.forks||0))*5)+(d.documented?15:0))
 }
 function candidate(r,now=Date.now()){
  if(!/^[\w-]+\/[\w.-]+$/.test(r.full_name)||!Number.isSafeInteger(r.id)||r.archived||r.disabled||r.private||r.fork||r.mirror_url||!(r.size>0)||!(r.stargazers_count>=1)||!(r.description?.trim().length>=20)||!(Date.parse(r.pushed_at)>now-day*900))return
  const d={t:2,key:r.full_name,githubId:r.id,repo:r.full_name,name:r.name.replace(/[-_]/g,' '),icon:'↗',desc:cleanDescription(r.description.slice(0,240)),topics:r.topics||[],stars:r.stargazers_count,pushedAt:r.pushed_at,checkedAt:now,forks:r.forks_count||0,license:r.license?.spdx_id==='NOASSERTION'?null:r.license?.spdx_id||null,c:6}
  if(d.stars>=50||quality(d,now)>=45)return d
 }
 function growth(history,today){
  const current=history.at(-1)
  if(!current||current[0]<today-1)return {}
  const out={}
  for(const n of [1,7,30]){
   const previous=history.find(p=>p[0]===current[0]-n)
   if(previous)out[n]=current[1]-previous[1]
  }
  return out
 }
function skills(r,snap,requested){
 if(!snap||snap.truncated||!(/^[a-f0-9]{40}$/.test(snap.sha))||!Array.isArray(snap.tree))return []
 const files=snap.tree.filter(f=>f.type!=='tree')
 const out=[]
 for(const f of files){
  if(requested&&requested!==f.sha)continue
  if(f.mode!=='100644'||f.type!=='blob'||!/^([\w-]+\/)*SKILL\.md$/.test(f.path)||!(f.size>=100&&f.size<=500000)||!(/^[a-f0-9]{40}$/.test(f.sha)))continue
  const prefix=f.path.slice(0,-8),slug=prefix.split('/').at(-2)||r.repo.split('/')[1]
  if(prefix.length>140||!/^[a-z0-9][\w-]{0,99}$/i.test(slug)||/^(nul|aux|prn|con|com\d|lpt\d|example|template|test)$/i.test(slug))continue
  const group=files.filter(x=>x.path.startsWith(prefix))
  if(group.length>180||group.some(x=>!['100644','100755'].includes(x.mode))||group.reduce((n,x)=>n+x.size,0)>30000000)continue
  const key='skill-'+Array.from(new TextEncoder().encode(r.repo.toLowerCase()+'/'+prefix),b=>b.toString(16).padStart(2,'0')).join('')
  if(key.length>400)continue
  out.push({...r,t:1,key,slug,prefix,rev:snap.sha,blob:f.sha,name:slug.replace(/[-_]/g,' '),icon:'✧',documented:true})
  if(out.length>=500)break
 }
 return out
}
 function skillDescription(text){
  const head=text.replace(/^\uFEFF/,'').replaceAll('\r\n','\n').match(/^---\s*\n([\s\S]{0,8192}?)\n---(?:\n|$)/)?.[1]
  const desc=head?.match(/^description:[ \t]*([^\n]+(?:\n[ \t]+[^\n]+)*)/im)?.[1]
  const summary=desc?.replace(/^[>|][-+]?\s*/,'').replace(/^['"]|['"]$/g,'').replace(/\s+/g,' ').trim()
  return summary?.length>=12?cleanDescription(summary.slice(0,240)):''
 }
 return {skills,skillDescription,cleanDescription,day,aliases,index,quality,candidate,growth}
})()
if(typeof module!=='undefined')module.exports=Discovery
