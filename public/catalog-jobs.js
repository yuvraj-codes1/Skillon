'use strict'
const CatalogJobs=(()=>{
 let worker,serial=0,revision=0,view,token='',ready,timer,localRevision=0,priorRanks
 const pending=new Map()
 function run(op,args){
  if(!worker){
   worker=new Worker('/catalog-worker.js')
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
    worker=null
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
   const title=d.name.toLowerCase().replace(/[-_]/g,' ')
   return title===phrase?2:title.includes(phrase)?1:0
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
  if(!ready)return {pending:true,total:0,rows:[]}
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
 async function plan(idea,result,kind,inspection,signal){
  const count=CatalogPages.count(0,0)
  const hints=new Set()
  const local=data.filter(d=>!CatalogPages.remote.has(d))
  const ratings=account.ratings||{}
  const fallback=makePlan(idea,local,result,kind,ratings,inspection,hints)
  if(!count||signal.aborted)return fallback
  const {main,expanded,excluded}=interpret(idea)
  try{
   const neighbors=new Map()
   const lookup=new Map(local.map(d=>[d.key,d]))
   for(const group of result.matches||[])for(const [key,score] of group){
    if(score<.65||!lookup.has(key))continue
    for(const word of tokens(lookup.get(key).name)){
     if(!excluded.has(word))neighbors.set(word,(neighbors.get(word)||0)+score)
    }
   }
   const related=new Set([...expanded.keys(),...[...neighbors].filter(([,v])=>v>1.5).map(([w])=>w)])
   const found=await run('studio',{count,kind,hints,main:new Set(main),expanded:related,excluded})
   if(signal.aborted)return fallback
   const rows=found.map(x=>CatalogPages.remember(x.d))
   const scores=found.map(x=>[x.d.key,x.score])
   return makePlan(idea,local.concat(rows),{matches:[...(result.matches||[]),scores]},kind,ratings,inspection)
  }catch{
   if(!signal.aborted)githubStatus='Archive temporarily unavailable. Using local matches.'
   return fallback
  }
 }
 return {directory,download,plan,invalidate}
})()
