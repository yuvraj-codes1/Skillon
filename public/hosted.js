'use strict'
let pairedKey='',desktopModels=false,folders={},pendingInstall=null
function showPair(item=null){
 pendingInstall=item
 $('siteName').textContent=location.origin
 $('pairStatus').textContent=''
 $('manualDownload').hidden=!item
 $('pairZip').hidden=!item
 $('pairZip').onclick=()=>skillDownloads.download([item],$('pairZip'))
 $('manualDownload').onclick=()=>skillDownloads.download([item],$('manualDownload'),true)
 $('pairDialog').showModal()
}
async function bridge(payload,key=pairedKey,signal){
 if(!key){showPair();throw Error('Connect the desktop helper first.')}
 let response
 try{
 response=await fetch('http://127.0.0.1:4329/bridge',{method:'POST',credentials:'omit',signal,targetAddressSpace:'loopback',headers:{'Content-Type':'application/json','X-Skillon-Key':key},body:JSON.stringify(payload)})
 }catch(e){if(signal?.aborted)throw e;throw Error('Start the helper, allow local network access and pair this site again.')}
 const result=await response.json()
 if(!response.ok)throw Error(result.error)
 return result
}
function updateFolders(){
 for(const d of data)if(d.t===1)d.installedAt=Object.keys(folders).filter(k=>folders[k].includes(d.slug))
 $('connectPC').textContent=pairedKey?'Disconnect PC':'Connect PC'
 applyTargets()
}
$('connectPC').onclick=()=>{
 if(!pairedKey)return showPair()
 pairedKey='';desktopModels=false;folders={};updateFolders()
 if(view===7)openStudio(0)
}
$('pairNow').onclick=async()=>{
 const key=$('pairCode').value.trim()
 if(!key)return $('pairCode').focus()
 const item=pendingInstall
 try{
 const result=await bridge({op:'list'},key)
 pairedKey=key;folders=result.folders;desktopModels=result.qwen
 $('pairCode').value=''
 $('pairDialog').close()
 updateFolders()
 if(view===7)run('diagnose')
 if(item){
 await installToPC(item,agent())
 updateFolders()
 $('notice').textContent=item.name+' installed to '+agent()
 if(reader.open)$('tools').textContent=$('notice').textContent
 }
 }catch(e){if($('pairDialog').open)$('pairStatus').textContent=e.message;else alert(e.message)}
}
async function installToPC(d,agent){
 if(!pairedKey){showPair(d);throw Error('Pair your PC to install.')}
 if(!await skillDownloads.check(d))throw Error('Installation cancelled or package could not be checked.')
 const {repo,key,rev,prefix,slug,t}=d
 const result=await bridge({op:'install',agent,item:{repo,key,rev,prefix,slug,t}})
 ;(folders[agent]??=[]).push(slug)
 if(typeof StudioReason!=='undefined')StudioReason.learn(key,1,true)
 return result
}
async function cloud(url,options){
 const r=await fetch(url,options)
 if(!(r.headers.get('content-type')||'').includes('application/json'))throw Error('Server functions unavailable. Check the Vercel deployment.')
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Service unavailable.')
 return result
}
const feedCache=createFeedCache(cloud)
function yieldCatalog(){
 return globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0))
}
async function catalogWeb(onBase,knownFeed,reuseArchive){
 const archive=Archive.load(reuseArchive)
 const latest=knownFeed||cloud('/api/feed',{signal:AbortSignal.timeout(12000)}).catch(()=>null)
 let result
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch('/catalog.json',{signal:AbortSignal.timeout(25000),cache:attempt?'reload':'default'})
   if(!response.ok)throw Error('Catalog unavailable')
   result=await response.json()
   if(!Array.isArray(result.rows)||!result.rows.length)throw Error('Incomplete catalog')
   break
  }catch(e){
   if(attempt===2)throw e
   await new Promise(done=>setTimeout(done,350*(attempt+1)))
  }
 }
 if(result.topicIndex?.length===result.rows.length){
  result.rows.forEach((row,i)=>classified.set(row,result.topicIndex[i]))
  delete result.topicIndex
 }
 if(onBase){
  onBase(result.rows)
  await new Promise(resolve=>setTimeout(resolve,32))
 }
 try{
 const feed=await latest
 if(!feed)throw Error('Feed unavailable')
 await feedCache.update(feed)
 result.feed=feed
 }catch{result.feed={status:'unavailable'}}
 await yieldCatalog()
 const rows=new Map(result.rows.map(d=>[d.key,d]))
 const names=new Map(),ids=new Map()
 for(const d of rows.values())if(d.t===2){
 names.set(d.repo.toLowerCase(),d.key)
 if(d.githubId)ids.set(d.githubId,d.key)
 }
 const initial=await archive
 const applied=Archive.latest||initial
 const feed=feedCache.rows
 const overlap=CatalogTerms.overlap(applied.cold?.repoIds,feed)
 let processed=0
 for(const d of feed){
 if(++processed%512===0)await yieldCatalog()
 if(overlap.has(d.githubId))continue
 const name=d.repo.toLowerCase(),key=ids.get(d.githubId)||names.get(name)||d.key
 const prev=rows.get(key)||{}
 rows.set(key,{...prev,...d,key,fresh:Date.now()-d.checkedAt<86400000,categoryIds:[...new Set([...(prev.categoryIds||[]),...d.categoryIds])]})
 ids.set(d.githubId,key);names.set(name,key)
 }
 await yieldCatalog()
 const combined=await Archive.combine([...rows.values()],applied.rows)
 await yieldCatalog()
 const pending=combined.filter(d=>!classified.has(d))
 if(pending.length>500&&globalThis.Worker){
  let worker,timer
  try{
   worker=new Worker('/index-worker.js')
   await yieldCatalog()
   const ids=await new Promise((resolve,reject)=>{
    timer=setTimeout(reject,8000)
    worker.onerror=reject
    worker.onmessage=e=>resolve(e.data)
    worker.postMessage(pending.map(({name,slug,topics,t,summary,desc,categoryIds,c})=>({name,slug,topics,t,summary,desc,categoryIds,c})))
   })
   if(ids.length===pending.length&&ids.every(Array.isArray)){
    pending.forEach((d,i)=>classified.set(d,ids[i]))
    return {...result,rows:combined,applied}
   }
  }catch{/* Use yielding batches when workers are blocked. */}
  finally{clearTimeout(timer);worker?.terminate()}
 }
 let start=performance.now()
 for(let i=0;i<combined.length;i++){
  resourceCategories(combined[i])
  if(i%128===0&&performance.now()-start>10){
   if(globalThis.scheduler?.yield)await scheduler.yield()
   else await new Promise(resolve=>setTimeout(resolve,0))
   start=performance.now()
  }
 }
 return {...result,rows:combined,applied}
}
async function hostedRequest(url,options={}){
 const u=new URL(url,location.href)
 if(u.pathname==='/community')return cloud('/api/community'+u.search,options)
 if(u.pathname==='/repo-feed')return cloud('/api/feed',{signal:AbortSignal.timeout(12000)})
 if(u.pathname==='/install')return installToPC(get(u.searchParams.get('key')),u.searchParams.get('agent'))
 if(u.pathname==='/studio'){
 const p=JSON.parse(options.body)
 if(p.op==='semantic')return semantic(p.idea)
 if(p.op==='ideaPlan')return desktopModels?bridge(p,pairedKey,options.signal).catch(e=>{if(options.signal?.aborted)throw e;return browserPlan(p.idea)}):browserPlan(p.idea)
 if(['doctor','compare','update','rollback'].includes(p.op))return bridge(p,pairedKey,options.signal)
 }
 return webRequest(url,options)
}
