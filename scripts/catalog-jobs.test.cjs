const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=f=>fs.readFileSync(path.join(__dirname,'..','public',f+'.js'),'utf8')
function worker(){
 const ctx=vm.createContext({onmessage:null,importScripts(){},Blob,Response,AbortSignal,crypto:globalThis.crypto,DecompressionStream,setTimeout,fetch:async()=>{throw Error('offline')}})
 for(const name of ['categories','discovery','insights','catalog-worker'])vm.runInContext(source(name),ctx)
 return ctx
}
const query={count:256,words:[],filters:['','','',''],ranks:new Map(),ratings:new Map(),now:Date.now(),type:0,cat:0,lens:''}
const example={key:'test/alpha',repo:'test/alpha',name:'Alpha',t:2,desc:'An example',topics:['python'],stars:50,checkedAt:query.now,gains:{1:12,7:18,30:25}}
test('global sort merges ties and page boundaries for every ordering',async()=>{
 const w=worker()
 w.index=async()=>({count:256,blocks:['a']})
 w.page=async()=>[example]
 w.scan=async(m,visit)=>visit(example,0)
 let id=0
 for(const [sort,lens,keys] of [[1,'',[99,50,3]],[2,'',[5,4,2]],[3,'',[5,4,2]],[4,'',['A','Alpha','Beta']],[0,'1',[16,12,5]],[0,'7',[22,18,5]],[0,'30',[26,25,2]],[0,'quality',[100,100,0]]]){
  const q={...query,id:++id,sort,lens,ratings:new Map([[example.key,4]])}
  const args={q,keys,offset:0,size:2}
  const a=await w.directory(args),b=await w.directory({...args,offset:2})
  assert.deepEqual(Array.from(a.slots),[-1,-2])
  assert.equal(b.slots[0].key,example.key)
  assert.equal(b.slots[1],-3)
 }
})
test('archive filtering honors trend age, categories, technology and search words',()=>{
 const w=worker()
 assert(w.matches(example,{...query,words:['alpha'],filters:['Python','','','']}))
 assert(!w.matches(example,{...query,filters:['Rust','','','']}))
 assert(!w.matches(example,{...query,tag:'go'}))
 assert(!w.matches(example,{...query,lens:'7',now:query.now+3*86400000}))
 assert(!w.matches(example,{...query,source:'other/repo'}))
})
test('export preserves CSV quoting, prevents formulas and rejects incomplete snapshots',async()=>{
 const w=worker()
 assert.equal(w.line(['=cmd','x"y','a,b']),'"\'=cmd","x""y","a,b"\r\n')
 w.begin()
 w.append([example])
 await assert.rejects(w.download({q:query,keys:[0]}),/offline/)
 w.begin()
 await assert.rejects(w.download({q:query,keys:[0]}),/Incomplete/)
})
