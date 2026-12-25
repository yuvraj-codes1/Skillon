'use strict'
const fs=require('node:fs'),path=require('node:path')
const {day,index,quality,candidate,growth,cleanDescription}=require('../public/discovery')
const {topics}=require('../lib/topics.cjs')
const {resourceCategories}=require('../public/categories')
const {partitions,PAGE}=require('./partitions.cjs')
const base=require('../public/catalog.json').rows.concat(require('../public/solution-tools.json'))
const now=Date.now(),today=Math.floor(now/day)
const safeTopic=t=>/^[a-z0-9][a-z0-9-]{1,49}$/.test(t)
function queries(state,limit){
 const list=['agent-skills','claude-skills','codex-skills','ai-agent-skills','skills-sh','claude-code-skills']
 const turn=state.turn||0
 const seeds=topics.flat()
 const result=['topic:'+list[turn%list.length]+' stars:>=3','"SKILL.md" in:readme stars:>=5']
 const queue=state.queue||[...seeds]
 // Mix freshly observed tags with the stable queue and the core categories.
 const fresh=state.fresh||[]
 const date=new Date(now-120*day).toISOString().slice(0,10)
 for(let i=2;i<limit;i++){
  const n=turn*(limit-2)+i-2
  const topic=i%2?(i%4===3&&fresh.length?fresh.shift():queue.shift())||seeds[n%seeds.length]:seeds[(Math.floor(n/2)*17)%seeds.length]
  if(i%2&&!queue.includes(topic))queue.push(topic)
  const range=['stars:1..49 pushed:>='+date,'stars:>=50','stars:50..499','stars:>=1 created:>='+date][(n+turn)%4]
  result.push('topic:'+topic+' '+range)
 }
 state.queue=queue
 return result
}
function skills(r,snap){
 if(!snap||snap.truncated||!(/^[a-f0-9]{40}$/.test(snap.sha))||!Array.isArray(snap.tree))return []
 const files=snap.tree.filter(f=>f.type!=='tree')
 const out=[]
 for(const f of files){
  if(f.mode!=='100644'||f.type!=='blob'||!/^([\w-]+\/)*SKILL\.md$/.test(f.path)||!(f.size>=100&&f.size<=500000)||!(/^[a-f0-9]{40}$/.test(f.sha)))continue
  const prefix=f.path.slice(0,-8),slug=prefix.split('/').at(-2)||r.repo.split('/')[1]
  if(prefix.length>140||!/^[a-z0-9][\w-]{0,99}$/i.test(slug)||/^(nul|aux|prn|con|com\d|lpt\d|example|template|test)$/i.test(slug))continue
  const group=files.filter(x=>x.path.startsWith(prefix))
  if(group.length>180||group.some(x=>!['100644','100755'].includes(x.mode))||group.reduce((n,x)=>n+x.size,0)>30000000)continue
  const key='skill-'+Buffer.from(r.repo.toLowerCase()+'/'+prefix).toString('hex')
  if(key.length>400)continue
  out.push({...r,t:1,key,slug,prefix,rev:snap.sha,blob:f.sha,name:slug.replace(/[-_]/g,' '),icon:'✧',documented:true})
  if(out.length>=500)break
 }
 return out
}
async function run(dir,api,small=false){
 fs.mkdirSync(dir,{recursive:true})
 const read=(file,fallback)=>fs.existsSync(path.join(dir,file))?JSON.parse(fs.readFileSync(path.join(dir,file))):fallback
 const state=read('state.json',{turn:0,history:{},trees:{},pages:{}})
 const archive=read('catalog-extra.json',{rows:[]})
 const store=partitions(dir)
 if((archive.cold?.count||0)!==store.db.count)throw Error('Catalog index mismatch')
 const rows=archive.rows,insert=index([...base,...rows]),start=rows.length
 const add=d=>store.contains(d)?{archived:true}:insert(d)
 const seen=new Map(),discovered=new Set(),trees=[],stats={at:now,scanned:0,updated:0,trees:0,skipped:0,failed:0}
 function observe(r){
  const d=candidate(r,now)
  if(!d||seen.has(d.githubId))return
  seen.set(d.githubId,d)
  for(const t of d.topics)if(safeTopic(t))discovered.add(t)
  const old=add(d)
  if(old){
   if(old.archived)return
   if(old.checkedAt)Object.assign(old,d,{key:old.key,documented:old.documented})
   stats.updated++
  }else rows.push(d)
  if(r.size<100000&&/skill|claude-code|codex/i.test([d.repo,...d.topics,d.desc].join(' '))&&state.trees[d.githubId]!==d.pushedAt)trees.push(d)
 }
 async function get(url){
  try{return await api(url)}catch(e){stats.failed++;console.warn(e.message);if(e.fatal)throw e}
 }
 for(const q of queries(state,small?6:20)){
  const key=q.replace(/\d{4}-\d\d-\d\d/g,'DATE')
  const page=state.pages[key]||1
  const result=await get('search/repositories?sort=stars&order=desc&per_page=100&page='+page+'&q='+encodeURIComponent(q+' archived:false fork:false'))
  if(!result?.items)continue
  state.pages[key]=page*100<Math.min(1000,result.total_count)?page+1:1
  stats.scanned+=result.items.length
  result.items.forEach(observe)
 }
 if(!seen.size)throw Error('No usable search results. Preserving previous snapshot.')
 if(!small)await require('./studio-queue.cjs').processQueue(api,observe)
 // Refresh a stable cohort daily so star comparisons use real observations.
 if(!small){
  const cohort=rows
  const ids=[...new Set(cohort.filter(d=>d.t===1).map(d=>d.githubId))].slice(0,40)
  for(const d of cohort)if(d.t===2&&!ids.includes(d.githubId)&&ids.length<120)ids.push(d.githubId)
  for(const id of ids)if(!seen.has(id)){
   const r=await get('repositories/'+id)
   if(r){stats.scanned++;observe(r)}
  }
 }
 const bundled=new Set(base.filter(d=>d.t===1).map(d=>d.repo.toLowerCase()))
 const priority=d=>Number(!bundled.has(d.repo.toLowerCase()))*10+Number(/skills/i.test(d.repo))*5+quality(d)/100
 trees.sort((a,b)=>priority(b)-priority(a))
 const addedSkills=[]
 // Probe the README for a sample, keeping requests bounded on the free runner.
 if(!small)for(const d of rows.slice(start,start+24)){
  const file=await get('repos/'+d.repo+'/readme')
  if(file?.size>=300)d.documented=true
 }
 for(const d of trees.slice(0,small?16:35)){
  const snap=await get('repos/'+d.repo+'/git/trees/HEAD?recursive=1')
  if(!snap||snap.truncated)continue
  stats.trees++
  state.trees[d.githubId]=d.pushedAt
  for(const s of skills(d,snap)){
   const old=add(s)
   if(old){stats.skipped++;if(old.archived)continue;if(old.checkedAt&&old.repo===s.repo&&old.prefix===s.prefix)Object.assign(old,s,{desc:old.desc});continue}
   rows.push(s);addedSkills.push(s)
  }
 }
 for(const d of addedSkills.slice(0,small?6:50)){
  const blob=await get('repos/'+d.repo+'/git/blobs/'+d.blob)
  if(blob?.encoding!=='base64')continue
  const text=Buffer.from(blob.content,'base64').toString('utf8')
  const desc=text.match(/^description:\s*["']?([^\r\n]{20,240})/im)?.[1]
  if(desc)d.desc=cleanDescription(desc.replace(/["']$/,''))
 }
 for(const d of seen.values()){
  const h=state.history[d.githubId]||[]
  state.history[d.githubId]=[...h.filter(p=>p[0]>=today-31&&p[0]!==today),[today,d.stars]]
 }
 for(const d of rows){
  // Repair previously clipped descriptions before writing or moving archived rows.
  if(typeof d.desc==='string')d.desc=cleanDescription(d.desc)
  const latest=seen.get(d.githubId)
  if(latest){d.repo=latest.repo;d.stars=latest.stars;d.checkedAt=now;d.pushedAt=latest.pushedAt}
  d.c=resourceCategories({...d,categoryIds:[]})[0]
  d.gains=growth(state.history[d.githubId]||[],today)
 }
 for(const [id,h] of Object.entries(state.history))if(!h.length||h.at(-1)[0]<today-31)delete state.history[id]
 const queued=new Set(state.queue)
 state.fresh=[...discovered].filter(t=>!queued.has(t)).slice(0,12)
 state.queue=[...new Set([...state.queue,...discovered])].slice(0,12000)
 state.turn++
 Object.assign(stats,{added:rows.length-start,skills:addedSkills.length,topics:state.queue.length,total:rows.length,unique:seen.size})
 // Keep the stable trend cohort and recent discoveries in the bounded browser snapshot.
 const move=Math.max(0,Math.floor((rows.length-16000)/PAGE)*PAGE)
 const db=store.append(rows.splice(512,move))
 const cold={repoIds:require("./coverage.cjs")(dir,db,archive.cold),count:db.count,skills:db.skills,counts:db.counts}
 stats.total=rows.length+db.count
 for(const [name,value] of Object.entries({'catalog-extra.json':{stats,rows,cold},'state.json':state})){
  const json=JSON.stringify(value)
  if(Buffer.byteLength(json)>90000000)throw Error('Split the archive before adding more rows')
  fs.writeFileSync(path.join(dir,name),json)
 }
 console.log(stats)
 return stats
}
if(require.main===module){
 let next=0
 const token=process.env.GITHUB_TOKEN
 async function request(endpoint){
  if(endpoint.startsWith('search/')){
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,next-Date.now())))
   next=Date.now()+(token?2300:6500)
  }
  const res=await fetch('https://api.github.com/'+endpoint,{headers:{'User-Agent':'Skillon-discovery',...(token?{Authorization:'Bearer '+token}:{})},signal:AbortSignal.timeout(20000)})
  if(res.status===404)return null
  if(!res.ok)throw Object.assign(Error('GitHub HTTP '+res.status),{fatal:[401,403,429].includes(res.status)})
  return res.json()
 }
 run(process.argv[2]||'archive',request,!token).catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={run,skills,queries}

