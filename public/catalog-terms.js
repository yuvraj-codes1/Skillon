'use strict'
// Shared normalization for the offline builder and directory search.
const CatalogTerms=(()=>{
 function hash(s){
  let h=2166136261
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
 }
 const words=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
 function terms(d){
  const t=new Set(words([d.name,d.slug,d.repo,d.desc,d.summary,...(d.topics||[])].join(' ')))
  for(const tag of d.topics||[])t.add('tag:'+tag)
  t.add('source:'+d.repo.toLowerCase())
  t.add('key:'+d.key)
  return t
 }
 // Intersect a sorted stream with just the ids present in the category feed.
 function overlap(encoded,feed){
  const hits=new Set()
  if(!encoded)return hits
  const wanted=new Set(feed.map(d=>d.githubId)),bytes=atob(encoded)
  let id=0,unit=1
  for(let i=0;i<bytes.length;i++){
   const b=bytes.charCodeAt(i)
   id+=(b&127)*unit
   if(b&128)unit*=128
   else{
    if(wanted.has(id))hits.add(id)
    unit=1
   }
  }
  return hits
 }
 function relevance(d,phrase){
  const clean=s=>s.toLowerCase().replace(/[-_]/g,' ')
  const name=clean(d.name)
  if(name===phrase||clean(d.slug||(d.t===2?d.repo.split('/').pop():''))===phrase)return 4
  if(name.startsWith(phrase+' '))return 3
  if(name.includes(phrase))return 2
  return d.topics?.some(t=>clean(t)===phrase)?1:0
 }
 return {hash,words,terms,overlap,relevance}
})()
if(typeof module!=='undefined')module.exports=CatalogTerms
