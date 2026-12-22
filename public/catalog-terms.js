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
 return {hash,words,terms}
})()
if(typeof module!=='undefined')module.exports=CatalogTerms
