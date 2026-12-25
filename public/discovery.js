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
 return {day,aliases,index,quality,candidate,growth,cleanDescription}
})()
if(typeof module!=='undefined')module.exports=Discovery
