'use strict'
// A revision is committed only after every changed batch has loaded.
function createFeedCache(read){
 let current={version:0,rows:[],parts:[]}
 const pending=new Map()
 async function update(info){
  if(!Number.isSafeInteger(info?.version)||info.version<0)throw Error('Missing feed version')
  if(info.version<current.version)throw Error('Older feed')
  if(info.version===current.version)return current.rows
  const versions=info.batches||Array(4).fill(info.version)
  if(!Array.isArray(versions)||versions.length!==4||!versions.every(n=>Number.isSafeInteger(n)&&n>=0)||Math.max(...versions)!==info.version)throw Error('Invalid feed versions')
  const parts=await Promise.all(versions.map(async(version,i)=>{
   const old=current.parts[i]
   if(old?.version===version)return old
   if(old&&old.version>version)throw Error('Older batch')
   const url='/api/feed?batch='+i+'&v='+version
   if(!pending.has(url))pending.set(url,read(url,{signal:AbortSignal.timeout(25000)}).finally(()=>pending.delete(url)))
   const rows=await pending.get(url)
   if(!Array.isArray(rows)||(!rows.length&&version&&info.batches)||rows.some(d=>!d||typeof d.repo!=='string'||typeof d.key!=='string'||!Array.isArray(d.categoryIds)))throw Error('Invalid feed batch')
   return {version,rows}
  }))
  if(info.version>current.version)current={version:info.version,parts,rows:parts.flatMap(p=>p.rows).sort((a,b)=>a.checkedAt-b.checkedAt)}
  return current.rows
 }
 return {update,get rows(){return current.rows},get version(){return current.version}}
}
if(typeof module!=='undefined')module.exports=createFeedCache
