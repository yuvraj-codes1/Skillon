'use strict'
const Archive=(()=>{
 let snapshot,displayed
 const source=document.querySelector('meta[name="skillon-archive"]')?.content
 let pending,checked=0
 const url='https://raw.githubusercontent.com/'+source+'/skillon-data/catalog-extra.json?schema=2'
 // Discovery writes stats.at before rows. Probe only the header on unchanged polls.
 async function changed(){
  if(!source)return false
  if(snapshot?.remote&&snapshot.stats.at>(displayed?.stats?.at||0))return true
  if(pending||Date.now()-checked<60000)return false
  try{
   const r=await fetch(url,{headers:{Range:'bytes=0-511'},cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)})
   if(!r.ok||!r.body)throw Error()
   const reader=r.body.getReader(),decoder=new TextDecoder()
   let head=''
   try{
    while(head.length<512){
     const {value,done}=await reader.read()
     if(done)break
     head+=decoder.decode(value.subarray(0,512-head.length))
     if(/"at":[0-9]+,/.test(head))break
    }
   }finally{reader.cancel().catch(()=>{})}
   const stamp=Number(head.match(/"at":([0-9]+),/)?.[1])
   if(snapshot?.remote&&stamp&&stamp<=snapshot.stats.at)return false
  }catch{
   // Fall back to a regular fetch if the host blocks byte ranges.
   if(Date.now()-checked<1800000)return false
  }
  if(!pending)pending=read(url,true).finally(()=>{checked=Date.now();pending=null})
  await pending
  return !!snapshot?.remote&&snapshot!==displayed
 }
 async function read(url,remote){
  try{
   const r=await fetch(url,{cache:remote?"no-cache":"default",signal:AbortSignal.timeout(remote?90000:20000),credentials:'omit'})
   if(!r.ok)return
   const s=await r.json()
   if(s.cold?.count&&typeof s.cold.repoIds!=="string")return
   if(!Array.isArray(s.rows)||!Number.isFinite(s.stats?.at))return
   if(!snapshot||snapshot.stats.at<s.stats.at||remote&&!snapshot.remote&&snapshot.stats.at===s.stats.at)
    snapshot={...s,remote}
  }catch{/* Keep the last usable snapshot while offline. */}
 }
 // Render the bundled catalog promptly, but keep the remote fetch alive.
 // A late result triggers one refresh after the first render finishes.
 async function load(reuse=false){
  if(!reuse&&source&&!pending&&Date.now()-checked>60000){
   pending=read(url,true)
    .finally(()=>{checked=Date.now();pending=null})
  }
  if(!snapshot){
   const local=read('/catalog-extra.json',false)
   if(pending)await Promise.race([local,pending])
   if(!snapshot)await local
  }
  const current=snapshot
  if(pending){
   const task=pending
   task.then(function refresh(){
    if(!snapshot?.remote||snapshot===current||snapshot===displayed||current?.remote&&snapshot.stats.at===current.stats.at)return
    if($('sync').disabled||document.querySelector('dialog[open]'))return setTimeout(refresh,500)
    sync()
   })
  }
  return current||{rows:[]}
 }
 async function combine(rows,extra){
  const add=Discovery.index([]),result=rows.slice()
  let start=performance.now(),count=0
  for(const d of rows.concat(extra)){
   if(++count%128===0&&performance.now()-start>8){
    if(globalThis.scheduler?.yield)await scheduler.yield()
    else await new Promise(resolve=>setTimeout(resolve,0))
    start=performance.now()
   }
   if(count<=rows.length){add(d);continue}
   if(![1,2].includes(d.t)||!(/^[\w-]+\/[\w.-]+$/.test(d.repo))||!(/^[\w./-]{1,400}$/.test(d.key))||typeof d.name!=='string'||typeof d.desc!=='string'||!Array.isArray(d.topics)||!d.topics.every(t=>/^[a-z0-9-]+$/.test(t))||!Number.isSafeInteger(d.stars))continue
   if(d.t===1&&(!/^([\w-]+\/)*$/.test(d.prefix)||!/^[\w-]+$/.test(d.slug)||!/^[a-f0-9]{40}$/.test(d.rev)))continue
   const old=add(d)
   if(!old){result.push(d);continue}
   if(old.repo.toLowerCase()!==d.repo.toLowerCase()&&old.githubId!==d.githubId)continue
   const details={gains:d.gains,license:d.license,forks:d.forks,documented:d.documented}
   if((old.checkedAt||0)<d.checkedAt)Object.assign(details,{stars:d.stars,pushedAt:d.pushedAt,checkedAt:d.checkedAt})
   Object.assign(old,details)
  }
  return result
 }
 function topicOptions(rows){
  const counts=new Map()
  for(const d of rows)if(d.t===2)for(const t of d.topics||[])counts.set(t,(counts.get(t)||0)+1)
  return [...counts].filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
 }
 function show(rows,source=displayed,prepared){
  displayed=source
  const snapshot=displayed
  const stats=snapshot?.stats
  $('scanInfo').textContent=stats?[(snapshot.remote?'GitHub Actions':'Bundled scan'),new Date(stats.at).toLocaleDateString(),stats.scanned+' results checked',stats.added+' added ('+stats.skills+' skills)',stats.trees+' trees inspected',stats.skipped+' repeat skills skipped',stats.topics.toLocaleString()+' topics queued',stats.failed?stats.failed+' requests failed':''].filter(Boolean).join(' · '):'Discovery history unavailable'
  const list=$('emerging')
  const topics=prepared||topicOptions(rows)
  const suggest=()=>{
   const q=$('tagFilter').value.trim().toLowerCase()
   const matches=q?topics.filter(([topic])=>topic.includes(q)):topics
   list.replaceChildren(...matches.slice(0,60).map(([topic,n])=>new Option(n+' repositories',topic)))
  }
  $('tagFilter').onfocus=suggest
  $('tagFilter').oninput=()=>{suggest();render()}
  suggest()
 }
 return {changed,load,combine,show,topicOptions,get latest(){return snapshot},async settled(){
  await pending
  if(syncTask)await syncTask
  if(snapshot?.remote&&displayed!==snapshot)await sync(false,null,true)
  return !source||!!displayed?.remote
 }}
})()
function discoveryView(items){
 const v=$('lens').value,topic=$('tagFilter').value.toLowerCase().trim()
 if(topic)items=items.filter(d=>d.topics?.includes(topic))
 if(v==='gems')items=items.filter(d=>d.t===2&&d.stars>0&&d.stars<50&&Discovery.quality(d)>=45)
 if(+v)items=items.filter(d=>d.gains?.[v]>0&&Date.now()-d.checkedAt<2*Discovery.day)
 $('lensHelp').textContent=+v?'Repository stars gained over '+v+' days. Only positive changes with two recorded samples appear. Skills use their parent repository.':v==='gems'?'Active projects with 1–49 stars and a quality score of at least 45.':v==='quality'?'Scores use activity, description length, license, documentation signals, stars and forks. Missing signals earn no points.':''
 return items
}
function discoveryBadge(d){
 const v=$('lens').value
 if(+v)return '+'+Number(d.gains[v]).toLocaleString()+' stars in '+v+' days · '
 if(v)return Discovery.quality(d)+'/100 quality · '
 return ''
}
let remoteCursor=null,requestId=0
function clearDiscovery(){
 remoteCursor=null;requestId++
 $('githubMore').hidden=true
 $('githubMore').disabled=$('find').disabled=false
 $('lens').value=$('tagFilter').value=''
}
async function searchPublic(more){
 const q=more?remoteCursor?.q:$('query').value.trim().replace(/^https:\/\/github.com\//,'').replace(/\/$/,'')
 if(!q)return $('query').focus()
 const id=++requestId
 $('githubMore').disabled=$('find').disabled=true
 $('notice').textContent='Looking for projects and skills on GitHub…'
 try{
  const result=await window.searchPage(q,more?remoteCursor:null)
  if(id!==requestId)return
  if(!more){
   resetView(false)
   searchSet=new Set()
  }
  const add=Discovery.index(data)
  let first
  for(const row of result.rows){
   const old=add(row)
   if(!old)data.push(row)
   const key=(old||row).key
   if(!searchSet.has(key))first??=key
   searchSet.add(key)
  }
  remoteCursor=result.next
  $('githubMore').hidden=!remoteCursor
  $('notice').textContent=searchSet.size+' unique matches for “'+q+'”. '+(result.partial?'Some skill scans were unavailable. ':'')+(remoteCursor?'Load more to continue. ':'')+'Select Explore to return.'
  data=data.slice();Archive.show(data);repoOptions();render()
  if(more&&first){page=Math.max(1,1+Math.floor(listed.findIndex(d=>d.key===first)/size));render()}
  jumpCatalog()
 }catch(e){$('notice').textContent=e.message}
 finally{if(id===requestId||!more&&requestId===id+1)$('githubMore').disabled=$('find').disabled=false}
}
