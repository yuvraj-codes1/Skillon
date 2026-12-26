'use strict'
importScripts('/catalog-terms.js','/categories.js','/discovery.js','/insights.js','/catalog-language.js','/studio-index.js','/engine.js')
const types=['All resources','AI Agent Skills','Repositories']
const root='https://raw.githubusercontent.com/yuvraj-codes1/Skillon/skillon-data/blocks/'
const blocks=new Map(),inflight=new Map()
let manifest,last
const cache=typeof caches==='undefined'?null:caches.open('skillon-verified-pages-v1').catch(()=>null)
async function read(url){
 const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(20000)})
 if(!r.ok)throw Error('Catalog unavailable')
 return r
}
const manifests=new Map()
function matchesRevision(m,count){
 return m?.v===1&&m.count===count&&Array.isArray(m.blocks)&&m.blocks.length*256===count
}
// GitHub's branch CDN can briefly serve different revisions for two files.
// Pin reads to a matching immutable commit during that window.
let commits,checkedAt=0
async function pinned(count){
 if(!commits||Date.now()-checkedAt>120000){
  checkedAt=Date.now()
  commits=read('https://api.github.com/repos/yuvraj-codes1/Skillon/commits?sha=skillon-data&per_page=3').then(r=>r.json())
 }
 for(const {sha} of await commits){
  if(!/^[a-f0-9]{40}$/.test(sha))continue
  const base=root.replace('/skillon-data/','/'+sha+'/')
  const m=await (await read(base+'index.json')).json()
  if(matchesRevision(m,count))return {...m,base}
 }
 throw Error('Archive changed')
}
async function index(count){
 if(manifest?.count===count)return manifest
 if(!manifests.has(count)){
  const request=(async()=>{
   const m=await (await read(root+'index.json?size='+count)).json()
   manifest=matchesRevision(m,count)?{...m,base:root}:await pinned(count)
   return manifest
  })().finally(()=>manifests.delete(count))
  manifests.set(count,request)
 }
 return manifests.get(count)
}
async function verified(m,path,sha,isPage){
 try{return await decode(await read((m.base||root)+path),sha,isPage)}
 catch(error){
  if(m.base&&m.base!==root)throw error
  const fixed=await pinned(m.count)
  if(fixed.ids!==m.ids)throw error
  m.base=fixed.base
  return decode(await read(m.base+path),sha,isPage)
 }
}
async function decode(r,sha,isPage=true){
 const bytes=await r.arrayBuffer()
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')!==sha)throw Error('Bad catalog block')
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const records=await new Response(stream).json()
 if(isPage&&records.length!==256)throw Error('Missing rows')
 return {records,bytes}
}
async function page(m,n){
 const sha=m.blocks[n]
 if(!/^[0-9a-f]{64}$/.test(sha))throw Error('Invalid revision')
 if(blocks.has(sha))return blocks.get(sha)
 if(inflight.has(sha))return inflight.get(sha)
 const job=(async()=>{
  const url=root+'page-'+n+'.gz?v='+sha
  const store=await cache
  const hit=await store?.match(url).catch(()=>null)
  let result=hit&&await decode(hit,sha).catch(()=>null)
  if(!result){
   result=await verified(m,url.slice(root.length),sha,true)
   await store?.put(url,new Response(result.bytes)).catch(()=>{})
  }
  if(blocks.size>=96)blocks.delete(blocks.keys().next().value)
  blocks.set(sha,result.records)
  return result.records
 })()
 inflight.set(sha,job)
 try{return await job}finally{inflight.delete(sha)}
}
let generation=0
async function scan(m,visit,current){
 let next=0
 await Promise.all(Array.from({length:6},async()=>{
  while(next<m.blocks.length&&current()){
   const n=next++,rows=await page(m,n)
   if(!current())return
   for(let i=0;i<rows.length;i++)visit(rows[i],256*n+i)
   if(n%8===0)await new Promise(r=>setTimeout(r,0))
  }
 }))
}
function matches(d,q){
 const [tech,agent,minimum,stars]=q.filters
 if(q.source&&d.repo!==q.source||q.tag&&!d.topics?.includes(q.tag))return false
 if(q.words.length&&!q.ranks.has(d.key)){
  const text=[d.name,d.repo,d.key,d.desc,d.summary,(d.topics||[]).join(' '),categoryNames(d),types[d.t]].join(' ').toLowerCase().replace(/[-_]/g,' ')
  if(!q.words.every(w=>text.includes(w)))return false
 }
 if(stars&&!(d.stars>=+stars)||minimum&&Discovery.quality(d,q.now)<+minimum)return false
 if(tech&&!Insights.signals(d).words.has(tech.toLowerCase())||agent&&!Insights.signals(d).names.includes(agent))return false
 if(q.lens==='gems'&&!(d.t===2&&d.stars>0&&d.stars<50&&Discovery.quality(d,q.now)>=45))return false
 if(+q.lens&&!(d.gains?.[q.lens]>0&&q.now-d.checkedAt<2*Discovery.day))return false
 return true
}
function weight(d,q){
 if(q.lens)return +q.lens?d.gains[q.lens]:Discovery.quality(d,q.now)
 if(q.sort===4)return d.name
 if(q.sort===1)return d.stars||0
 if(q.sort===2||q.sort===3)return q.ratings.get(d.key)||0
 if(q.semantic)return q.ranks.get(d.key)||0
 if(!q.words.length)return 0
 return CatalogTerms.relevance(d,q.words.join(' '))
}
function compare(a,b){return typeof a==='string'?a.localeCompare(b):b-a}
async function select(q,current){
 if(last?.id===q.id)return last
 const result={id:q.id,rows:[],totals:[0,0,0],counts:categories.map(()=>0)}
 if(!q.count)return result
 const m=await index(q.count)
 await scan(m,(d,id)=>{
  if(!matches(d,q))return
  const ids=resourceCategories(d)
  const ok=!q.cat||ids.includes(q.cat)
  if(ok){result.totals[0]++;result.totals[d.t]++}
  if(q.type&&q.type!==d.t)return
  result.counts[0]++
  for(const i of ids)result.counts[i]++
  if(ok)result.rows.push([id,weight(d,q)])
 },current)
 if(!current())throw Error('Superseded')
 result.rows.sort((a,b)=>compare(a[1],b[1])||a[0]-b[0])
 last=result
 return result
}
// Merge two already ordered runs. Negative slots reference the local list.
function merge(local,remote,start,end){
 let i=0,j=0
 const slots=[]
 for(let pos=0;pos<end&&(i<local.length||j<remote.length);pos++){
  const slot=j===remote.length||i<local.length&&compare(local[i],remote[j][1])<=0?~i++:remote[j++][0]
  if(pos>=start)slots.push(slot)
 }
 return slots
}
// If the local page already clears a star threshold, rows below it
// cannot appear in the merged page. Facet counts still use the full manifest.
async function topDirectory(q,keys,end,current){
 if(q.sort!==1||q.semantic||q.words.length||q.source||q.tag||q.lens||q.filters.some(Boolean))return
 const threshold=[10000,1000,100].find(n=>keys[end-1]>=n)
 if(!threshold||q.count<=8192)return
 const m=await index(q.count)
 if(!m.terms||!m.counts)return
 const tag=CatalogTerms.hash('s:'+threshold)
 const ids=(await StudioIndex.bucket(m,parseInt(tag,36)%512)).get(tag)||[]
 const queue=[...new Set(ids.map(id=>id>>>8))]
 if(queue.length>m.blocks.length*.75)return
 const rows=[]
 await Promise.all(Array.from({length:4},async()=>{
  while(queue.length&&current()){
   const n=queue.shift(),items=await page(m,n)
   items.forEach((d,i)=>{
    if(d.stars>=threshold&&(!q.type||d.t===q.type)&&(!q.cat||resourceCategories(d).includes(q.cat)))rows.push([n*256+i,d.stars])
   })
  }
 }))
 if(!current())throw Error('Superseded')
 rows.sort((a,b)=>b[1]-a[1]||a[0]-b[0])
 return {rows,totals:m.counts[q.cat],counts:m.counts.map(row=>row[q.type]),total:m.counts[q.cat][q.type]}
}
async function directory({q,offset,size,keys}){
 const rev=++generation
 const current=()=>rev===generation
 const top=await topDirectory(q,keys,offset+size,current).catch(()=>null)
 if(!current())throw Error('Superseded')
 const result=top||await select(q,current)
 const order=merge(keys,result.rows,offset,offset+size)
 const m=await index(q.count)
 const slots=await Promise.all(order.map(async id=>id<0?id:(await page(m,id>>>8))[id%256]))
 return {slots,counts:result.counts,totals:result.totals,total:result.total??result.rows.length}
}
function line(cells){
 return cells.map(v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')+'\r\n'
}
function csv(d){
 return line([types[d.t],d.name,d.repo,d.t===1?d.prefix+'SKILL.md':'README',categoryNames(d),'https://github.com/'+d.repo+(d.t===1?'/blob/'+d.rev+'/'+d.prefix+'SKILL.md':'')])
}
let exporting=[]
function begin(){exporting=[]}
function append(rows){for(const row of rows)exporting.push(csv(row))}
async function download({q,keys}){
 const local=exporting
 exporting=[]
 if(local.length!==keys.length)throw Error('Incomplete export')
 // Unfiltered exports can be streamed in storage order without sorting or retaining archive rows.
 if(!q.sort&&!q.lens&&!q.semantic&&!q.words.length&&!q.source&&!q.tag&&!q.filters.some(Boolean)){
  const parts=['\ufeff',line(['Type','Name','Repository','Path','Category','URL']),new Blob(local)]
  if(q.count){
   const m=await index(q.count)
   for(let n=0;n<m.blocks.length;n+=6){
    const group=await Promise.all(m.blocks.slice(n,n+6).map((_,i)=>page(m,n+i)))
    for(const rows of group)parts.push(new Blob(rows.filter(d=>(!q.type||q.type===d.t)&&(!q.cat||resourceCategories(d).includes(q.cat))).map(csv)))
   }
  }
  return new Blob(parts,{type:'text/csv;charset=utf-8'})
 }
 const result=await select(q,()=>true)
 const parts=['\ufeff',line(['Type','Name','Repository','Path','Category','URL'])]
 const archive=[]
 // Serialize each block once even for alphabetical sorts spanning many blocks.
 if(result.rows.length){
  const m=await index(q.count)
  const needed=new Uint8Array(m.count)
  for(const [id] of result.rows)needed[id]=1
  await scan(m,(d,id)=>{if(needed[id])archive[id]=csv(d)},()=>true)
 }
 let buffer=''
 for(const id of merge(keys,result.rows,0,keys.length+result.rows.length)){
  buffer+=id<0?local[~id]:archive[id]
  if(id>=0)archive[id]=null
  if(buffer.length>262144){parts.push(new Blob([buffer]));buffer=''}
 }
 parts.push(buffer)
 return new Blob(parts,{type:'text/csv;charset=utf-8'})
}
// One posting per distinct word per resource. Keep the in-memory index bounded
// to the active directory, with archived terms retained only while pages are hot.
let activeRows=[],postings=new Map(),seedSize=0
const terms=new WeakMap(),rounds={plan:0,search:0}
function labels(d){
 if(!terms.has(d))terms.set(d,tokens([d.name,d.slug,d.repo.split('/').pop(),...(d.topics||[])].join(' ')))
 return terms.get(d)
}
const desktopModels=false
let data
function seed({reset,rows}){
 if(typeof StudioIndex!=='undefined'){
  StudioIndex.seed(rows,reset)
  vectorTask=null
 }
 if(reset){activeRows=[];postings=new Map();seedSize=0}
 data=activeRows
 for(const d of rows){
  activeRows.push(d);seedSize++
  for(const w of labels(d)){
   if(!postings.has(w))postings.set(w,[])
   postings.get(w).push(d)
  }
 }
}
async function studio({channel='plan',count,main,expanded,excluded,hints,kind,groups}){
 const rev=++rounds[channel],current=()=>rev===rounds[channel]
 const tasks=groups?.length?taskPool(groups,kind):null
 if(tasks)for(const d of StudioIndex.candidates(groups))tasks.visit(d,true)
 const best=[[],[],[]],named=[],local=new Set(),freq=new Map()
 for(const w of [...main,...expanded]){
  const list=postings.get(w)||[]
  freq.set(w,list.length)
  for(const d of list)local.add(d)
 }
 function consider(d,isLocal){
  if(kind!=='both'&&d.t!==+kind)return
  const title=labels(d)
  const tool=!isLocal&&hints.has((d.slug||d.repo).toLowerCase())
  let direct=0,related=0
  for(const word of title){
   if(excluded.has(word))return
   if(main.has(word))direct++
   else if(expanded.has(word))related++
  }
  if(!direct&&!related&&!tool)return
  const detail=tokens([d.summary,d.desc,d.capabilities].join(' '))
  if(detail.some(w=>excluded.has(w)))return
  const evidence=detail.filter(w=>main.has(w)).length
  const name=tokens(d.slug||d.name)
  const exact=!!name.length&&name.length===main.size&&name.every(w=>main.has(w))
  const rank=direct*5+related+evidence*.6+direct/Math.max(1,title.length)+Discovery.quality(d)*.003+(exact?10:0)
  const item={d,rank,local:isLocal,direct,exact,score:Math.min(.95,.42+direct*.18+related*.04+evidence*.035+(exact?.24:0))}
  if(tool)named.push(item)
  else{
   const list=best[d.t]
   list.push(item)
   if(list.length>=640){list.sort(compareRank);list.length=320}
  }
 }
 function compareRank(a,b){return b.rank-a.rank||a.d.key.localeCompare(b.d.key)}
 if(count){
  const m=await index(count)
  await StudioIndex.search(m,groups||[],main,hints,d=>{
   for(const w of labels(d))if(freq.has(w))freq.set(w,freq.get(w)+1)
   tasks?.visit(d,false)
   consider(d,false)
  },current)
 }
 if(!current())throw Error('Superseded')
 for(const d of local)consider(d,true)
 // Recompute specificity from this snapshot even when the vector model hasn't changed.
 for(const list of best)for(const item of list){
  let boost=0
  for(const w of labels(item.d))if(main.has(w))boost+=Math.min(1,Math.log((1+seedSize+count)/(1+freq.get(w)))/8)
  item.rank+=boost*2
  item.score=Math.min(.98,item.score+boost*.085)
 }
 return named.concat(...best.map(list=>list.sort(compareRank).slice(0,80))).map(x=>x.local?{...x,d:{key:x.d.key}}:x).concat(tasks?.results()||[])
}
// Shortlist on the worker so scanning descriptions never blocks the input field.
const taskCache=new WeakMap()
function taskPool(groups,kind){
 const pools=groups.map(()=>[[],[],[]])
 function visit(d,local){
  if(kind!=='both'&&+kind!==d.t)return
  let words=taskCache.get(d)
  if(!words){
   const fields=d.t===1?[d.name,d.slug,d.summary||d.desc]:[d.name,d.repo,d.summary,d.desc,d.capabilities,...(d.topics||[])]
   words=new Set(taskTokens(fields.join(' ')))
   taskCache.set(d,words)
  }
  for(let i=0;i<groups.length;i++){
   const terms=groups[i],pool=pools[i][d.t]
   let hits=0
   for(const t of terms)if(words.has(t))hits++
   if(!hits||hits===1&&terms.length>1&&!terms.includes(d.name.toLowerCase())&&!d.instructions)continue
   pool.push({d:local?{key:d.key}:d,local,task:true,score:hits*10+Number(!!d.instructions)*3+Math.log10(1+(d.stars||0))})
   if(pool.length>=240){pool.sort(compare);pool.length=120}
  }
 }
 function compare(a,b){return b.score-a.score||a.d.key.localeCompare(b.d.key)}
 function results(){
  const unique=new Map()
  for(const pool of pools.flat())for(const x of pool.sort(compare).slice(0,groups.length===1?160:64))unique.set(x.d.key,x)
  return [...unique.values()]
 }
 return {visit,results}
}
async function solve({terms,groups=[terms],count,kind}){
 const rev=++rounds.plan,active=()=>rev===rounds.plan
 const {visit,results}=taskPool(groups,kind)
 for(const d of StudioIndex.candidates(groups))visit(d,true)
 if(count)await StudioIndex.search(await index(count),groups,[],[],d=>visit(d,false),active)
 if(!active())throw Error('Superseded')
 return results()
}

// The archived catalog stores sorted 12-byte fingerprints of every alias.
let archivedIDs
async function duplicateSkills({rows,count}){
 if(!count||!rows.length)return []
 const m=await index(count)
 if(!/^[a-f0-9]{64}$/.test(m.ids))throw Error('Missing identities')
 if(archivedIDs?.sha!==m.ids){
  const bytes=await (await read((m.base||root)+'identities.gz?v='+m.ids)).arrayBuffer()
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==m.ids)throw Error('Bad identities')
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const ids=new Uint8Array(await new Response(stream).arrayBuffer())
  if(ids.length%12)throw Error('Incomplete identities')
  archivedIDs={sha:m.ids,ids}
 }
 const {ids}=archivedIDs,duplicates=[]
 for(const row of rows)for(const alias of Discovery.aliases(row)){
  const key=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(alias)))
  let low=0,high=ids.length/12,found=false
  while(low<high){
   const mid=(low+high)>>>1
   let cmp=0
   for(let i=0;i<12&&!cmp;i++)cmp=key[i]-ids[mid*12+i]
   if(cmp===0){found=true;break}
   if(cmp<0)high=mid
   else low=mid+1
  }
  if(found){duplicates.push(row.key);break}
 }
 return duplicates
}

onmessage=async({data:{id,op,args}})=>{
 try{postMessage({id,result:await ({predict:args=>StudioIndex.predict(args),preload:async()=>{await loadVectors();return true},vectors:idea=>semantic(idea),directory,studio,solve,duplicateSkills,seed,begin,append,download})[op](args)})}
 catch{postMessage({id,error:true})}
}
