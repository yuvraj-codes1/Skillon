const {test}=require('node:test')
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const source=name=>fs.readFileSync(require.resolve('../public/'+name+'.js'),'utf8')
const app=source('studio')
const ctx=vm.createContext({resourceId:d=>d.key,AbortSignal,Response,TextDecoder,URL})
vm.runInContext(app.slice(app.indexOf('const stop=new Set('),app.indexOf('let indexed,docs'))+source('planner')+source('studio-guide')+'\nthis.guide=StudioGuide',ctx)
test('informal phrasing, spelling, negative requirements and tool names',()=>{
 const q=ctx.normalizeBrief('I wanna trasncribe audio on Windwos using SynthBox without cloud')
 assert.match(q,/I want to transcribe audio on windows using SynthBox/)
 assert(ctx.studioIntent(q).excluded.has('cloud'))
 assert(ctx.practicalIntent('I want to make PDF files smaller').terms.includes('compress'))
 assert.equal(ctx.normalizeBrief('https://example.com/trasncribe'),'https://example.com/trasncribe')
})
test('targeted clarification when device, output or failure details are missing',()=>{
 for(const text of ['Convert a PDF','Sync my folders','My editor crashes','Offline machine learning model'])assert(ctx.taskQuestions(text).length)
 for(const text of ['Convert a PDF to text','Sync folders between laptops','Offline model on Android'])assert.equal(ctx.taskQuestions(text).length,0)
})
test('complex offline project covers input, inference, evaluation and persistence',()=>{
 const idea='Build an Android camera app to identify objects offline and store history'
 const plan=ctx.makePlan(idea,[],{},'both')
 const labels=plan.need.map(n=>n.label).join(' ')
 for(const key of ['Capture','Validate','offline','Local data'])assert(labels.includes(key),labels)
 assert(ctx.taskGroups(idea).some(g=>g.includes('inference')&&g.includes('photo')))
})
test('separate actions keep their shared format and exclude negative requests',()=>{
 const groups=ctx.taskGroups('Merge and compress PDFs without cloud',ctx.practicalIntent('Merge and compress PDFs without cloud'))
 for(const action of ['merge','compress'])assert(groups.some(g=>g.length===2&&g.includes(action)&&g.includes('pdf')))
 assert(!groups.flat().includes('cloud'))
})
const item=(name,description)=>({key:name,name,t:2,repo:'sample/'+name,desc:description})
test('personal ratings, saves and aggregated feedback only reorder eligible tools',()=>{
 const a=item('first','Merge PDF files'),b=item('second','Merge PDF files'),x=item('wrong','Translate videos')
 const problem=ctx.practicalIntent('Merge PDFs')
 const plan=ctx.solutionPlan(problem,[a,b,x],'both')
 ctx.guide.refine(plan,problem.raw,{second:{avg:5,count:10}},{first:{rating:1},second:{saved:true},wrong:{rating:5}},[])
 assert.equal(plan.need[0].items[0].key,'second')
 assert.equal(plan.need.length,2)
 assert.equal(plan.need[0].optional,false)
})
test('documentation checks fetch only public paths and flag hardware, offline, cost and runtime issues',async()=>{
 const urls=[]
 ctx.fetch=async url=>{
  urls.push(url)
  return new Response(url.endsWith('package.json')?'{"engines":{"node":">=22"}}':'Transcribe recordings. Requires an internet connection. GPU required. Paid plan required. npm install')
 }
 const stage={items:[item('audio','Transcribe audio')]}
 await ctx.guide.verify({need:[stage]},'Transcribe audio offline using Node 18 CPU only private-token',new AbortController().signal,()=>{})
 for(const re of [/offline use/,/paid plan/,/GPU/,/version conflict/])assert.match(stage.evidence,re)
 assert.equal(urls.length,2)
 assert(urls.every(u=>u.startsWith('https://raw.githubusercontent.com/sample/audio/HEAD/')&&!u.includes('private')))
 assert.equal(ctx.guide.paths({...stage.items[0],repo:'bad/../../file'}).length,0)
})
test('cancelling stops skill file processing and roadmap links ordered steps',async()=>{
 const ctrl=new AbortController()
 const skill={...item('speech',''),t:1,rev:'main',prefix:'skills/a/'}
 assert(ctx.guide.paths(skill)[0].endsWith('skills/a/SKILL.md'))
 ctrl.abort()
 await ctx.guide.verify({need:[{items:[skill]}]},'speech',ctrl.signal,()=>assert.fail())
 const plan={solution:true,need:['source','target'].map(name=>({items:[item(name,'')],order:1,how:'Try a sample.'}))}
 ctx.guide.refine(plan,'record then transcribe for a beginner')
 assert.match(plan.need[1].how,/output from source/)
})
