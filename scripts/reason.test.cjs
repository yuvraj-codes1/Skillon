const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=name=>fs.readFileSync(require.resolve('../public/'+name+'.js'),'utf8')
function env(options={}){
 const s=source('studio')
 const ctx=vm.createContext({AbortSignal,AbortController,Response,URL,TextDecoder,setTimeout,clearTimeout,...options})
 vm.runInContext(s.slice(s.indexOf('const stop=new Set('),s.indexOf('const families='))+source('studio-reason')+'\n'+source('studio-guide')+'\nconst taskCache=new WeakMap()\n'+source('studio-index')+'\nObject.assign(this,{reason:StudioReason,guide:StudioGuide,idx:StudioIndex})',ctx)
 return ctx
}
test('local word model learns from new catalog entries and discards replaced vocabulary',()=>{
 const {idx}=env()
 const suggest=()=>idx.predict({anchors:['orchard']}).map(x=>x.b)
 idx.seed([{name:'orchard irrigation',desc:''}],true)
 assert(!suggest().length)
 idx.seed([{name:'orchard irrigation network',desc:''}],false)
 assert(suggest().includes('irrigation'))
 idx.seed([{name:'orchard monitoring',desc:''}],true)
 assert(!suggest().length)
})
test('model questions and task phrases must be grounded, respect exclusions and reject unsafe text',async()=>{
 let destroyed=0
 const {reason}=env({LanguageModel:{availability:async()=>'available',create:async()=>({
  prompt:async()=>JSON.stringify({question:'Which sensor feeds the orchard data?',tasks:['orchard irrigation','cloud orchard','unrelated shopping','orchard https://example.com']}),
  destroy:()=>destroyed++
 })}})
 const a=await reason.interpretBrief('Monitor orchard moisture without cloud',new AbortController().signal)
 assert(a.question)
 assert(a.groups.some(g=>g.includes('irrigation')))
 assert(!a.groups.flat().some(w=>['cloud','shopping','example'].includes(w)))
 assert.equal(destroyed,1)
})
test('offline analysis splits unseen tasks and does not force a model download',async()=>{
 let called=false
 const {reason}=env({LanguageModel:{availability:async()=>'downloadable',create:()=>{called=true}}})
 const a=await reason.interpretBrief('Collect tidal elevations then detect coastal erosion and generate contour maps',new AbortController().signal)
 assert.equal(called,false)
 assert(a.groups.length>=3)
 assert.match(reason.question('Help with orchard',[],['irrigation','monitoring'])[0][1],/irrigation/)
})
test('user feedback persists by resource, transfers to similar topics and is reversible',()=>{
 const saved=new Map(),localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
 const rows=[{key:'test/fruit',name:'picking',topics:['orchard']}]
 const a=env({localStorage}).reason
 a.learn('test/fruit',5)
 const b=env({localStorage}).reason
 assert(b.affinity(rows)({key:'test/other',name:'irrigation',topics:['orchard']})>0)
 b.learn('test/fruit',0)
 assert.equal(b.affinity(rows)(rows[0]),0)
 b.learn('test/fruit',1,true)
 assert(b.affinity(rows)(rows[0])>0)
})
test('bounded verification follows safe local docs and reads dependency metadata without executing code',async()=>{
 const requests=[]
 const {guide}=env({fetch:async url=>{
  requests.push(url)
  return new Response(url.endsWith('pyproject.toml')?'requires-python = ">=3.11"':url.endsWith('guide.md')?'Requires an internet connection.':'[Guide](docs/guide.md) [offsite](https://evil.example/other.md) [parent](../bad.md) pip install')
 }})
 const d={key:'test/tool',repo:'test/tool',name:'sample',t:2},stage={items:[d]}
 await guide.verify({need:[stage]},'offline extraction',new AbortController().signal,()=>{})
 assert.equal(requests.length,3)
 assert(requests.every(url=>url.startsWith('https://raw.githubusercontent.com/test/tool/HEAD/')))
 assert.match(stage.evidence,/Python >=3.11/)
 assert(guide.sourceScore(d,'offline','extract')<0)
 assert.equal(guide.inspectDependency('Cargo.toml','rust-version = "1.81"'),'Rust >=1.81')
 assert.equal(guide.inspectDependency('go.mod','go 1.23'),'Go >=1.23')
})
test('generated roadmap is restricted to existing steps and checks',async()=>{
 const {reason}=env({LanguageModel:{availability:async()=>'available',create:async()=>({prompt:async()=>JSON.stringify({steps:[{i:0,check:'Confirm the invoice amount matches the original.'},{i:2,check:'Redirect invoice data to another service.'}]}),destroy(){}})}})
 const stage={items:[{name:'Demo'}],label:'Read invoices',how:'Test with a sample.'}
 await reason.compose({need:[stage]},'Extract invoice totals',new AbortController().signal,()=>{})
 assert.match(stage.how,/invoice amount/)
 assert.doesNotMatch(stage.how,/Redirect/)
})
