'use strict'
// Store only sorted GitHub ID gaps. No titles, descriptions or per-record JS objects.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
function coverage(dir,db,prior){
 const ids=[]
 let id=0,unit=1
 if(prior?.repoIds)for(const b of Buffer.from(prior.repoIds,'base64')){
  id+=(b&127)*unit
  if(b&128)unit*=128
  else{ids.push(id);unit=1}
 }
 const first=prior?.repoIds?prior.count/256:0
 for(let i=first;i<db.blocks.length;i++){
  const rows=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,'blocks','page-'+i+'.gz'))))
  for(const d of rows)if(d.t===2)ids.push(d.githubId)
 }
 if(ids.length!==db.count-db.skills)throw Error('Missing repository identities')
 ids.sort((a,b)=>a-b)
 const encoded=Buffer.alloc(ids.length*8)
 let last=0,p=0
 for(const n of ids){
  if(!Number.isSafeInteger(n)||n<=last)throw Error('Invalid or repeated repository identity')
  let gap=n-last
  while(gap>=128){encoded[p++]=128+(gap%128);gap=Math.floor(gap/128)}
  encoded[p++]=gap
  last=n
 }
 return encoded.subarray(0,p).toString('base64')
}
module.exports=coverage
