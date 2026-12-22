'use strict'
// Keep active results and saved cards available to the existing reader and Studio.
const CatalogPages=(()=>{
 const remote=new WeakSet()
 const pages=new Map(),cards=new Map()
 let db=null,timer,request,active='',last
 function use(index){
  if(index?.count===db?.count)return
  db=index
  pages.clear()
  stop()
 }
 function stop(){
  clearTimeout(timer)
  request?.abort()
  request=null;active='';last=null
 }
 function remember(row){
  if(!row||!Number.isInteger(row.t)||![1,2].includes(row.t)||typeof row.name!=='string'||typeof row.desc!=='string'||!/^[-\w.]+\/[-\w.]+$/.test(row.repo)||!/^[-\w./]{1,400}$/.test(row.key))throw Error('Invalid catalog card')
  row.icon=row.t===1?'✧':'↗'
  remote.add(row)
  cards.set(row.key,row)
  if(cards.size>1024)cards.delete(cards.keys().next().value)
  return row
 }
 async function load(terms,start,limit,signal){
  const keys=[...new Set(terms.map(CatalogTerms.hash))].sort().slice(0,12)
  const url='/api/catalog?revision='+db.count+'&keys='+keys.join(',')+'&start='+start+'&limit='+limit
  if(pages.has(url))return pages.get(url)
  const r=await fetch(url,{signal,credentials:'omit'})
  if(!r.ok)throw Error('Archive temporarily unavailable')
  const out=await r.json()
  if(out.revision!==db.count||!Number.isInteger(out.total)||out.total<0||out.total>db.count||out.rows.length>limit)throw Error('Invalid catalog page')
  out.rows.forEach(remember)
  if(pages.size>=64)pages.delete(pages.keys().next().value)
  pages.set(url,out)
  return out
 }
 function count(topic,kind){return db?.counts?.[topic]?.[kind]||0}
 function search(local,offset,limit){
  if(!db?.count||mode||only||searchSet||+$('lens').value){stop();return {total:0,rows:[]}}
  const [tech,agent,quality,stars]=Insights.values()
  const words=CatalogTerms.words($('query').value)
  const tag=$('tagFilter').value.toLowerCase().trim(),source=$('repo').value
  const filters=[tech.toLowerCase(),agent.toLowerCase(),quality&&'q:'+quality,stars&&'s:'+stars,tag&&'tag:'+tag,source&&'source:'+source.toLowerCase(),$('lens').value==='gems'?'gems':''].filter(Boolean)
  const simple=!words.length&&!filters.length
  const terms=[cat&&'c:'+cat,type&&'t:'+type,...filters,...words].filter(Boolean)
  const total=simple?count(cat,type):0
  const start=Math.max(0,offset-local)
  const take=Math.max(0,Math.min(limit,offset+limit-local))
  const key=JSON.stringify([terms,start,take])
  if(active!==key){
   stop()
   active=key
   if(!simple||take&&start<total){
    const ctrl=new AbortController()
    request=ctrl
    timer=setTimeout(async()=>{
     try{
      const result=await load(terms,start,take,AbortSignal.any([ctrl.signal,AbortSignal.timeout(14000)]))
      if(active!==key||ctrl.signal.aborted)return
      last=result
      render()
     }catch{
      if(!ctrl.signal.aborted){
       active=''
       if(take)$('notice').textContent='Could not load older results. Retry when connected.'
      }
     }
    },words.length?230:0)
   }
  }
  return {total:last?.total??total,rows:last?.rows||[],simple,pending:!last&&!simple}
 }
 async function byKey(key){
  if(cards.has(key))return cards.get(key)
  if(!db?.count)return
  const page=await load(['key:'+key],0,1,AbortSignal.timeout(8000))
  return page.rows.find(d=>d.key===key)
 }
 async function restore(rows){
  if(!db?.count)return
  const keys=new Set(rows.map(x=>x.key))
  const wanted=Object.keys(state).filter(k=>state[k]?.saved&&!keys.has(k))
  try{
   const current=JSON.parse(localStorage['studio.current']||'[]')
   for(const k of current)if(typeof k==='string'&&!keys.has(k)&&!wanted.includes(k))wanted.push(k)
  }catch{}
  const key=new URLSearchParams(location.search).get('resource')
  if(key&&!keys.has(key))wanted.unshift(key)
  await Promise.all(Array.from({length:Math.min(3,wanted.length)},async()=>{
   while(wanted.length){
    const row=await byKey(wanted.shift()).catch(()=>null)
    if(row&&!keys.has(row.key)){keys.add(row.key);rows.push(row)}
   }
  }))
 }
 async function suggestions(q,kind,signal){
  if(!db?.count)return []
  const words=CatalogTerms.words(q)
  if(!words.length)return []
  if(kind!=='both')words.unshift('t:'+kind)
  return (await load(words,0,8,AbortSignal.any([signal,AbortSignal.timeout(2500)]))).rows
 }
 return {use,remember,search,count,byKey,restore,remote,suggestions,get:k=>cards.get(k)}
})()
