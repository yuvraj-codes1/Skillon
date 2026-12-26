const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=f=>fs.readFileSync(path.join(__dirname,'..','public',f+'.js'),'utf8')
function worker(){
 const ctx=vm.createContext({onmessage:null,importScripts(){},Blob,Response,AbortSignal,crypto:globalThis.crypto,DecompressionStream,setTimeout,fetch:async()=>{throw Error('offline')}})
 for(const name of ['catalog-terms','categories','discovery','insights','studio-index','engine','catalog-worker'])vm.runInContext(source(name),ctx)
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
test('search and Studio rank new terms, update specificity and discard replaced snapshots',async()=>{
 const w=worker()
 const studioSource=source('studio')
 vm.runInContext(studioSource.slice(studioSource.indexOf('const stop=new Set('),studioSource.indexOf('const families=')),w)
 const row=name=>({...example,key:'test/'+name,repo:'test/'+name,name,topics:[]})
 const ask=(channel,words,excluded=[],count=0)=>w.studio({channel,kind:'both',count,main:new Set(words),expanded:new Set(),excluded:new Set(excluded),hints:new Set()})
 w.seed({reset:true,rows:[row('telemetry')]})
 assert.equal((await ask('search',['quasarflux'])).length,0)
 w.seed({reset:false,rows:[row('quasarflux'),row('quasarflux-azure'),...Array.from({length:100},(_,i)=>row('telemetry-'+i))]})
 for(const channel of ['search','plan']){
  const found=await ask(channel,['quasarflux','telemetry'],['azure'])
  assert.equal(found[0].d.key,'test/quasarflux')
  assert(!found.some(x=>x.d.key.includes('azure')))
  assert.equal((await ask(channel,['quasarflux']))[0].exact,true)
 }
 w.seed({reset:true,rows:[row('telemetry')]})
 assert.equal((await ask('plan',['quasarflux'])).length,0)
 w.index=async()=>({count:256})
 w.scan=async(m,visit)=>visit(row('quasarflux'))
 const [search,plan]=await Promise.all(['search','plan'].map(ch=>ask(ch,['quasarflux'],[],256)))
 for(const list of [search,plan])assert.equal(list[0].d.key,'test/quasarflux')
})
test('exact names, prefixes, partial titles and topics outrank incidental mentions',()=>{
 const w=worker(),q={...query,words:['python']}
 const ranks=['python','python-tools','learn-python','alpha','beta'].map((name,i)=>w.weight({...example,name,topics:i===4?[]:['python']},q))
 assert.deepEqual(ranks,[4,3,2,1,0])
})

test('default star sort merges matching hot and cold records across pages',async()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8')
 const chosen=html.match(/<select id="sort"[^>]*>(.*?)<\/select>/s)[1]
 assert.match(chosen,/<option>Featured<\/option><option selected>Most GitHub stars<\/option>/)
 const w=worker()
 const row=(key,stars,t=2,name='Python tooling')=>({...example,key:'test/'+key,repo:'test/'+key,name,stars,t})
 const rows=[row('low',8),row('hotter',900),row('skill',1200,1),row('other',7000,2,'Unrelated project')]
 rows[3].topics=[]
 w.index=async()=>({count:256,blocks:['a']})
 w.page=async()=>rows
 w.scan=async(m,visit)=>rows.forEach(visit)
 const initial={...query,sort:1}
 let id=10
 for(const filter of [{},{words:['python']},{cat:42},{words:['python'],type:2},{words:['python'],type:1}]){
  const q={...initial,...filter,id:++id}
  const keys=[1500,100,0],args={q,keys,offset:0,size:2}
  const first=await w.directory(args)
  const second=await w.directory({...args,offset:2,size:8})
  const visible=[...first.slots,...second.slots].map(d=>typeof d==='number'?keys[~d]:d.stars)
  assert.deepEqual(visible,visible.slice().sort((a,b)=>b-a))
  if(filter.words)assert(!visible.includes(7000))
  if(filter.type===2)assert(!visible.includes(1200))
  if(filter.type===1)assert(!visible.includes(900))
 }
})

test('regular public GitHub search requests stars descending, without changing Studio discovery',()=>{
 const js=source('web')
 const regular=js.slice(js.indexOf('window.searchPage='))
 assert.match(regular,/search\/repositories\?per_page=50&sort=stars&order=desc&page=/)
 const studio=js.slice(0,js.indexOf('window.searchPage='))
 assert(!studio.includes('sort=stars&order=desc'))
})
test('large star-sorted pages skip irrelevant archive blocks and keep exact totals',async()=>{
 const w=worker(),reads=[]
 vm.runInContext("this.idx=StudioIndex;this.terms=CatalogTerms",w)
 const count=256*401
 const manifest={count,blocks:Array(401),terms:{},counts:[[count,0,count]]}
 w.index=async()=>manifest
 const hash=w.terms.hash('s:1000')
 w.idx.bucket=async()=>new Map([[hash,[256*400]]])
 w.page=async(m,n)=>{reads.push(n);return [{...example,stars:3000}]}
 const result=await w.directory({q:{...query,id:3,count,sort:1},keys:[2000,1200],offset:0,size:2})
 assert.equal(result.total,count)
 assert.equal(result.slots[0].stars,3000)
 assert.equal(result.slots[1],-1)
 assert(reads.length>0&&reads.every(n=>n===400))
})
test('incremental task postings prefer the new matching description and reset cleanly',async()=>{
 const w=worker(),s=source('studio')
 vm.runInContext(s.slice(s.indexOf('const stop=new Set('),s.indexOf('const families=')),w)
 const run=()=>w.solve({kind:'both',terms:['narwhal','transcribe'],count:0})
 w.seed({reset:true,rows:[example]})
 assert.equal((await run()).length,0)
 w.seed({reset:false,rows:[{...example,key:'whale',desc:'Transcribing narwhal calls'}]})
 assert.equal((await run())[0].d.key,'whale')
 w.seed({reset:true,rows:[example]})
 assert.equal((await run()).length,0)
})
test('a discovery rollover uses a matching immutable revision and shares simultaneous index reads',async()=>{
 const w=worker(),sha='a'.repeat(40),calls=[]
 w.fetch=async url=>{
  calls.push(url)
  if(url.includes('api.github.com'))return Response.json([{sha}])
  return Response.json(url.includes(sha)?{v:1,count:512,blocks:['a','b']}:{v:1,count:256,blocks:['a']})
 }
 const [a,b]=await Promise.all([w.index(512),w.index(512)])
 assert.equal(a,b)
 assert.equal(a.count,512)
 assert(a.base.includes(sha))
 assert.equal(calls.length,3)
})
