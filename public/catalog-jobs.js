'use strict'
const CatalogJobs=(()=>{
 let worker,serial=0,revision=0,view,token='',ready,timer,localRevision=0,priorRanks
 const pending=new Map()
 function run(op,args){
  if(!worker){
   worker=new Worker('/catalog-worker.js?v=studio2')
   worker.onmessage=({data:{id,result,error}})=>{
    const task=pending.get(id)
    if(!task)return
    pending.delete(id)
    if(error)task.reject(Error('Archive unavailable'))
    else task.resolve(result)
   }
   worker.onerror=()=>{
    for(const p of pending.values())p.reject(Error('Worker failed'))
    pending.clear()
    worker?.terminate()
    worker=null;seeded=null
   }
  }
  return new Promise((resolve,reject)=>{
   const id=++serial
   pending.set(id,{resolve,reject})
   worker.postMessage({id,op,args})
  })
 }
 function invalidate(){localRevision++;token='';ready=null;clearTimeout(timer)}
 function weights(rows,q){
  const phrase=q.words.join(' ')
  return rows.map(d=>{
   if(q.lens)return +q.lens?d.gains[q.lens]:Discovery.quality(d,q.now)
   if(q.sort===4)return d.name
   if(q.sort===1)return d.stars||0
   if(q.sort===2||q.sort===3)return q.ratings.get(d.key)||0
   if(q.semantic)return q.ranks.get(d.key)||0
   if(!phrase)return 0
   return CatalogTerms.relevance(d,phrase)
  })
 }
 function directory(items,offset,limit,words,matches,signature){
  const count=only||mode||searchSet?0:CatalogPages.count(0,0)
  const sort=$('sort').selectedIndex,lens=$('lens').value
  const ratings=new Map()
  if(sort===2||sort===3){
   const privateRating=sort===2&&!account.login
   for(const [k,v] of Object.entries(privateRating?state:account.ratings||{})){
    const n=privateRating?v.rating:sort===2?v.mine:v.avg
    if(n)ratings.set(k,n)
   }
  }
  if(matches!==priorRanks){priorRanks=matches;invalidate()}
  const key=JSON.stringify([signature,localRevision,count,items.length,Array.from(ratings)])
  const q={count,words:words.filter(Boolean),source:$('repo').value,filters:Insights.values(),tag:$('tagFilter').value.trim().toLowerCase(),cat,type,sort,lens,ratings,ranks:matches||new Map(),semantic:!!matches,now:Date.now()}
  if(view?.key!==key)revision++
  q.id=revision
  view={key,q,items}
  const next=key+':'+offset
  const advanced=count&&(lens||sort||q.words.length||q.source||q.tag||q.filters.some(Boolean)||matches)
  if(!advanced){
   token='';clearTimeout(timer);ready=null
   return CatalogPages.search(items.length,offset,limit)
  }
  if(next!==token){
   clearTimeout(timer)
   token=next;ready=null
   timer=setTimeout(async()=>{
    try{
     const result=await run('directory',{q,keys:weights(items,q),offset,size:limit})
     if(token!==next||q.id!==revision)return
     for(const d of result.slots)if(typeof d==='object')CatalogPages.remember(d)
     ready=result
     render()
    }catch{
     if(token===next){
      token=''
      $('notice').textContent='Full catalog temporarily unavailable. Showing local results.'
     }
    }
   },q.words.length?150:0)
  }
  if(!ready){
   const simple=!lens&&!q.words.length&&!q.source&&!q.tag&&!q.filters.some(Boolean)&&!matches
   return {pending:true,total:simple?CatalogPages.count(cat,type):0,simple,rows:[]}
  }
  const visible=ready.slots.map(i=>typeof i==='number'?items[~i]:i)
  return {total:ready.total,visible,rows:visible.filter(d=>CatalogPages.remote.has(d)),facets:ready}
 }
 async function download(){
  const button=$('exportList')
  if(button.disabled||!view)return
  button.disabled=true
  try{
   if(!only&&!mode&&!searchSet&&!await Archive.settled())throw Error('Catalog still offline')
   const {q,items}=view
   const local=[]
   const keys=weights(items,q)
   await run('begin',null)
   for(let i=0;i<items.length;i++){
    const d=items[i]
    local.push({t:d.t,name:d.name,repo:d.repo,prefix:d.prefix,rev:d.rev,categoryIds:resourceCategories(d)})
    if(local.length===1024)await run('append',local.splice(0))
   }
   if(local.length)await run('append',local)
   const file=await run('download',{q,keys})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(file);a.download='Skillon.csv';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{$('notice').textContent='Export could not finish. Please retry when connected.'}
  finally{button.disabled=false}
 }
 // Index only public catalog fields. Rebuild whenever discovery replaces the snapshot.
 const memo=new Map()
 let seeded
 function prepare(snapshot){
  if(seeded?.size===snapshot.length&&snapshot.every((d,i)=>seeded.snapshot[i]===d))return seeded.job
  const before=seeded
  const append=before&&before.size<snapshot.length&&before.snapshot.every((d,i)=>snapshot[i]===d)
  const entry=seeded={snapshot,size:snapshot.length}
  memo.clear()
  entry.job=(async()=>{
   if(append)await before.job
   for(let start=append?before.size:0;start<entry.size;start+=1024){
    if(entry!==seeded)throw Error('Catalog changed')
    const rows=snapshot.slice(start,start+1024).map(({key,name,slug,repo,t,topics,desc,summary,stars,capabilities,instructions})=>({key,name,slug,repo,t,topics,desc,summary,stars,capabilities,instructions}))
    await run('seed',{reset:start===0,rows})
    await yieldCatalog()
   }
   if(entry!==seeded)throw Error('Catalog changed')
  })().catch(e=>{if(entry===seeded)seeded=null;throw e})
  return entry.job
 }
 async function cached(op,args,signature){
  const version=seeded
  const key=JSON.stringify([op,signature])
  if(memo.has(key))return structuredClone(memo.get(key))
  const rows=await run(op,args)
  if(version===seeded){
   if(memo.size>=16)memo.delete(memo.keys().next().value)
   memo.set(key,structuredClone(rows))
  }
  return rows
 }
 async function vectors(idea){
  await prepare(data.filter(d=>!CatalogPages.remote.has(d)))
  return cached('vectors',idea,idea)
 }
 async function predict(idea){
  const {text,excluded}=studioIntent(idea)
  const args={anchors:taskTokens(text).slice(0,18),blocked:[...excluded]}
  await prepare(data.filter(d=>!CatalogPages.remote.has(d)))
  return cached('predict',args,args)
 }
 async function plan(idea,result,kind,inspection,signal,relatedMatches,localOnly=false,reason=null){
  const count=localOnly?0:CatalogPages.count(0,0)
  const hints=new Set()
  const local=data.filter(d=>!CatalogPages.remote.has(d))
  const ratings=account.ratings||{}
  const problem=!inspection&&!relatedMatches&&practicalIntent(idea)
  const groups=relatedMatches?[]:taskGroups(idea,problem)
  if(reason&&!relatedMatches)StudioReason.merge(groups,reason,problem,idea)
  const complete=(rows,semantic)=>{
   const plan=problem?solutionPlan(problem,rows,kind):makePlan(idea,rows,semantic,kind,ratings,inspection)
   if(!relatedMatches)expandPlan(plan,idea,problem,groups,rows,kind)
   return plan
  }
  const fallback=()=>complete(local,result)
  if(problem?.control||!local.length||signal.aborted)return fallback()
  const {main,expanded,excluded}=interpret(idea)
  try{
   const job=prepare(local)
   const lookup=new Map(local.map(d=>[d.key,d]))
   const picks=new Set(),neighbors=new Map()
   for(const group of result.matches||[])for(const [key,score] of group){
    if(!lookup.has(key))continue
    picks.add(lookup.get(key))
    if(score<.65)continue
    for(const word of tokens(lookup.get(key).name)){
     if(!excluded.has(word))neighbors.set(word,(neighbors.get(word)||0)+score)
    }
   }
   if(!problem){
    // Collect explicit requirement hints without scanning the full catalog twice.
    makePlan(idea,[],{},kind,ratings,inspection,hints)
    for(const d of local)if(hints.has((d.slug||d.repo).toLowerCase()))picks.add(d)
   }
   const related=new Set([...expanded.keys(),...[...neighbors].filter(([,v])=>v>1.5).map(([w])=>w)])
   for(const word of reason?.related||[])if(!excluded.has(word))related.add(word)
   await job
   if(signal.aborted)return {need:[]}
   const signature=[count,kind,groups,main,[...related],[...excluded],[...hints],!!relatedMatches]
   const found=problem?await cached('solve',{terms:problem.terms,groups,count,kind},signature):await cached('studio',{channel:relatedMatches?'search':'plan',count,kind,groups,hints,main:new Set(main),expanded:related,excluded},signature)
   if(signal.aborted)return {need:[]}
   for(const x of found){
    x.d=x.local?lookup.get(x.d.key):CatalogPages.remember(x.d)
    if(x.d&&!x.task)picks.add(x.d)
   }
   if(problem)return complete(found.map(x=>x.d).filter(Boolean),result)
   if(relatedMatches)relatedMatches.push(...found.filter(x=>x.d&&x.direct))
   const scores=found.filter(x=>x.d&&!x.task).map(x=>[x.d.key,x.score])
   const plan=makePlan(idea,[...picks],{matches:[...(result.matches||[]),scores]},kind,ratings,inspection)
   if(!relatedMatches)expandPlan(plan,idea,null,groups,found.map(x=>x.d).filter(Boolean),kind)
   return plan
  }catch{
   if(signal.aborted)return {need:[]}
   githubStatus='Archive temporarily unavailable. Using local matches.'
   return fallback()
  }
 }
 function warm(){
  if(assist)run('preload',null).catch(()=>{})
  if(data.length)prepare(data.filter(d=>!CatalogPages.remote.has(d))).catch(()=>{})
 }
 const duplicateSkills=(rows,count)=>run('duplicateSkills',{rows,count})
 return {predict,version:()=>localRevision,vectors,directory,download,plan,invalidate,warm,duplicateSkills}
})()
