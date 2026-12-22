const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
test('archive updates independently, skips unchanged data and retains the last good snapshot',async()=>{
 let now=100000,at=1,downloads=0,broken=false
 const document={querySelector:()=>({content:'fixture/catalog'})}
 const context=vm.createContext({document,Date:class extends Date{static now(){return now}},AbortSignal,TextDecoder,performance,setTimeout,
  Discovery:require('../public/discovery.js'),$:()=>({value:'',replaceChildren(){}}),
  fetch:async(url,options)=>{
   const payload=JSON.stringify({stats:{at,topics:1},rows:[]})
   if(options.headers?.Range)return new Response(payload,{status:206})
   if(!url.startsWith('https:'))return new Response('',{status:404})
   downloads++
   return new Response(broken?'invalid':payload)
  }})
 const archive=vm.runInContext(fs.readFileSync(require.resolve('../public/archive.js'),'utf8')+'\nArchive',context)
 await archive.load()
 await new Promise(resolve=>setImmediate(resolve))
 archive.show([],archive.latest)
 now+=310000
 assert.equal(await archive.changed(),false)
 assert.equal(downloads,1)
 at++
 assert.equal(await archive.changed(),true)
 archive.show([],await archive.load(true))
 assert.equal(archive.latest.stats.at,2)
 assert.equal(downloads,2)
 now+=310000
 at++
 broken=true
 assert.equal(await archive.changed(),false)
 assert.equal(archive.latest.stats.at,2)
})
