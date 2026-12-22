'use strict'
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto')
const {hash,terms}=require('../public/catalog-terms')
const {resourceCategories}=require('../public/categories')
const {aliases,quality}=require('../public/discovery')
const PAGE=256,BUCKETS=512
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
function partitions(dir){
 const root=path.join(dir,'blocks')
 fs.mkdirSync(root,{recursive:true})
 const manifest=path.join(root,'index.json')
 const db=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest)):{v:1,count:0,skills:0,blocks:[],terms:{},counts:Array.from({length:68},()=>[0,0,0])}
 const file=name=>path.join(root,name+'.gz')
 function read(name,sha){
  const b=fs.readFileSync(file(name))
  if(digest(b)!==sha)throw Error('Damaged partition '+name)
  return z.gunzipSync(b)
 }
 function put(name,bytes){
  const b=z.gzipSync(bytes,{level:4})
  if(b.length>64000000)throw Error('Partition too large')
  fs.writeFileSync(file(name),b)
  return digest(b)
 }
 // Fixed-width fingerprints keep historical duplicate checks independent of object count.
 const known=db.ids?read('identities',db.ids):Buffer.alloc(0)
 function contains(d){
  return aliases(d).some(a=>{
   const key=Buffer.from(digest(a).slice(0,24),'hex')
   let lo=0,hi=known.length/12
   while(lo<hi){
    const mid=(lo+hi)>>>1,c=known.compare(key,0,12,mid*12,mid*12+12)
    if(c===0)return true
    if(c<0)lo=mid+1
    else hi=mid
   }
   return false
  })
 }
 function append(rows){
  if(!rows.length)return db
  if(rows.length%PAGE)throw Error('Incomplete partition')
  const additions=new Map(),ids=[]
  for(let first=0;first<rows.length;first+=PAGE){
   const chunk=rows.slice(first,first+PAGE)
   db.blocks.push(put('page-'+db.blocks.length,JSON.stringify(chunk)))
   for(const d of chunk){
    const id=db.count++
    if(d.t===1)db.skills++
    for(const a of aliases(d))ids.push(Buffer.from(digest(a).slice(0,24),'hex'))
    const tags=terms(d)
    tags.add('t:'+d.t)
    for(const i of [0,...resourceCategories(d)]){
     db.counts[i][0]++;db.counts[i][d.t]++
     if(i)tags.add('c:'+i)
    }
    for(const n of [40,60,80])if(quality(d)>=n)tags.add('q:'+n)
    for(const n of [100,1000,10000])if(d.stars>=n)tags.add('s:'+n)
    if(d.t===2&&d.stars>0&&d.stars<50&&quality(d)>=45)tags.add('gems')
    for(const k of new Set([...tags].map(hash))){
     const bucket=parseInt(k,36)%BUCKETS
     if(!additions.has(bucket))additions.set(bucket,new Map())
     const changes=additions.get(bucket)
     if(!changes.has(k))changes.set(k,[])
     changes.get(k).push(id)
    }
   }
  }
  // Each posting list is sorted, so the API can intersect it without reading cards.
  for(const [n,changes] of additions){
   const name='terms-'+n
   const postings=new Map(db.terms[n]?JSON.parse(read(name,db.terms[n])):[])
   for(const [k,list] of changes)postings.set(k,(postings.get(k)||[]).concat(list))
   db.terms[n]=put(name,JSON.stringify([...postings]))
  }
  ids.sort(Buffer.compare)
  const merged=Buffer.alloc(known.length+ids.length*12)
  let i=0,j=0,p=0
  while(i<known.length||j<ids.length){
   if(j===ids.length||i<known.length&&known.compare(ids[j],0,12,i,i+12)<0){
    known.copy(merged,p,i,i+12);i+=12
   }else ids[j++].copy(merged,p)
   p+=12
  }
  db.ids=put('identities',merged)
  fs.writeFileSync(manifest,JSON.stringify(db))
  return db
 }
 return {db,contains,append}
}
module.exports={partitions,PAGE}
