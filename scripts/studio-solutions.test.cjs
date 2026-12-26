const test=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const source=name=>fs.readFileSync(require.resolve('../public/'+name+'.js'),'utf8')
const studio=source('studio'),ctx=vm.createContext({resourceId:d=>d.key})
vm.runInContext(studio.slice(studio.indexOf('const stop=new Set('),studio.indexOf('const families='))+source('planner'),ctx)
const tools=require('../public/solution-tools.json')
const solve=(idea,rows=tools)=>ctx.solutionPlan(ctx.practicalIntent(idea),rows,'both')
const phone='I want to connect my mobile to the laptop keyboard and mouse so I can play game on my mobile by using keyboard and mouse'
test('distinguish playing from developing and ask for device details',()=>{
 assert.equal(ctx.practicalIntent(phone).questions.length,3)
 assert.equal(ctx.practicalIntent('I want to build a mobile game with keyboard controls'),null)
 assert.equal(ctx.practicalIntent('Create a mobile app to send files to a laptop'),null)
 const wired=solve(phone+' Android Windows USB')
 assert.equal(wired.need[0].items[0].repo,'Genymobile/scrcpy')
 assert.match(wired.need[0].how,/--otg/)
 assert.match(solve(phone+' Android Windows wireless').need[0].how,/uhid/)
 for(const detail of ['iPhone Windows USB','Android Windows bluetooth only','Android Windows USB without scrcpy'])assert.equal(solve(phone+' '+detail).need.length,0)
})
test('rank by requested action and reject unsupported outcomes',()=>{
 for(const [q,repo] of [
  ['Send files from Android to Windows without internet','localsend/localsend'],
  ['Merge PDF files offline','Stirling-Tools/Stirling-PDF'],
  ['Compress videos on Linux','HandBrake/HandBrake'],
  ['I want to remove background noise from audio','audacity/audacity'],
  ['Record my screen and audio','obsproject/obs-studio'],
  ['Sync folders between computers','syncthing/syncthing']
 ])assert.equal(solve(q).need[0]?.items[0].repo,repo,q)
 assert.equal(solve('I need a tool to remove wallpaper from a submarine').need.length,0)
})
test('newly discovered projects match from their descriptions without a named rule',()=>{
 const rows=['A tool to merge subtitle files','A tool to edit subtitle files'].map((desc,i)=>({desc,t:2,key:String(i),name:'Example',repo:'example/'+i,stars:i*100000}))
 assert.equal(solve('Merge subtitle files',rows).need[0].items[0].key,'0')
})
test('multiple exclusions never become requirements',()=>{
 const req=ctx.makePlan('Build a budget tracker with bank accounts, no login or payments',tools,{},'both')
 assert(!req.need.some(n=>/Identity|Payment/.test(n.label)))
 const p=ctx.makePlan('Flutter app using SQLite without Firebase or Supabase',tools,{},'both')
 assert(!p.need.some(n=>n.label.includes('Firebase')))
 assert(p.excluded.includes('supabase'))
})
test('seed tools have unique real repository identities',()=>{
 const names=new Set(require('../public/catalog.json').rows.filter(d=>d.t===2).map(d=>d.repo.toLowerCase()))
 for(const d of tools){
  assert(d.githubId&&d.repo===d.key&&d.instructions&&d.capabilities)
  assert.equal(names.has(d.repo.toLowerCase()),false)
  names.add(d.repo.toLowerCase())
 }
})
test('a repository named after a framework still needs project evidence',()=>{
 const req={...ctx.practicalIntent('I need a multiplayer Unity game'),reference:true}
 const rows=['A DVR client','Multiplayer game networking for Unity'].map((desc,i)=>({desc,t:2,key:String(i),name:'unity',repo:'example'+i+'/unity'}))
 assert.deepEqual(Array.from(ctx.solutionPlan(req,rows,'both').need,n=>n.items[0].key),['1'])
})
test('format-sensitive fallback avoids file actions for the wrong media',()=>{
 const rows=tools.concat({key:'ex/png',name:'oxipng',repo:'ex/png',desc:'Multithreaded PNG optimizer written in Rust',t:2})
 const found=solve('I want to compress PNG files',rows)
 assert.deepEqual(Array.from(found.need,n=>n.items[0].key),['ex/png'])
})

test('detailed lossless PNG optimization keeps format and losslessness as requirements',()=>{
 const rows=[
  {key:'oxipng/oxipng',name:'oxipng',repo:'oxipng/oxipng',desc:'Multithreaded PNG optimizer written in Rust',topics:['image-compression','png-optimization','png'],t:2,stars:4402},
  {key:'ex/lossy',name:'png compressor',repo:'ex/lossy',desc:'Lossy PNG image compressor',t:2,stars:100000},
  {key:'ex/jpeg',name:'jpeg optimizer',repo:'ex/jpeg',desc:'Lossless JPEG image compressor',t:2,stars:100000},
  {key:'ex/game-card',name:'game card texture tool',repo:'ex/game-card',desc:'Compress video game character textures with lossless options',topics:['png','texture-compression'],t:2,stars:100000},
  {key:'ex/verified',name:'png optimizer',repo:'ex/verified',desc:'Lossless PNG compression optimizer',t:2,stars:20}
 ]
 const brief='I need a free lossless optimizer to reduce PNG image file size without changing image format or dimensions.'
 const intent=ctx.practicalIntent(brief)
 assert.deepEqual(Array.from(intent.terms),['lossless','compress','png'])
 const result=solve(brief,rows).need.flatMap(n=>n.items.map(d=>d.key))
 assert(result.includes('oxipng/oxipng'))
 assert(result.includes('ex/verified'))
 assert(!result.includes('ex/lossy')&&!result.includes('ex/jpeg')&&!result.includes('ex/game-card'))
 assert(!(solve(brief+' without oxipng',rows).need.some(n=>n.items[0].key==='oxipng/oxipng')))
 assert.equal(solve('I need to compress WebP files',rows).need.length,0)
})

const row=(key,desc,t=2)=>({key,name:key,repo:'demo/'+key,desc,t,stars:1})
function multi(q,rows,kind='both'){
 const problem=ctx.practicalIntent(q)
 const plan=problem?ctx.solutionPlan(problem,rows,kind):ctx.makePlan(q,rows,{},kind)
 ctx.expandPlan(plan,q,problem,ctx.taskGroups(q,problem),rows,kind)
 return plan.need.flatMap(n=>Array.from(n.items,d=>d.key))
}
test('action and object constraints outrank popular wrong solutions',()=>{
 const rows=[row('clean','Remove duplicate photos on Windows'),row('wrong','Remove photo backgrounds on Windows'),row('mac','Remove duplicate photos for Mac')]
 rows[1].stars=90000
 assert.deepEqual(Array.from(multi('Remove duplicate photos on Windows',rows)),['clean'])
})
test('separate steps retain their own tools, exclusions and agent skills',()=>{
 const q='Record my screen and transcribe audio without cloud'
 const rows=[row('rec','Record the screen'),row('speech','Transcribe audio'),row('agent','Audio transcription',1),row('online','Cloud audio transcription'),row('other','Make slides',1)]
 rows.at(-1).topics=['transcribe','audio']
 assert.deepEqual(Array.from(multi(q,rows)),['rec','speech','agent'])
 assert.deepEqual(Array.from(multi(q,rows,'1')),['agent'])
 assert.deepEqual(Array.from(multi(q,rows,'2')),['rec','speech'])
})
test('unfamiliar project components are covered even with a named framework match',()=>{
 const rows=[row('weather','Weather forecasting'),row('air','Air quality monitoring'),row('bad','Weather forecasts using Firebase')]
 const result=multi('Build a website with weather forecasting and air quality monitoring without Firebase',rows)
 assert(result.includes('weather')&&result.includes('air')&&!result.includes('bad'))
 assert.equal(result.length,new Set(result).size)
})
test('alternatives beyond four preserve why and first steps',()=>{
 const rows=Array.from({length:7},(_,i)=>row('alternative'+i,'Merge subtitles offline'))
 const result=solve('Merge subtitles offline',rows)
 assert.equal(result.need.length,7)
 assert(result.need.every(n=>n.evidence.includes('subtitle')&&n.how&&n.why))
})
test('a skill cannot borrow its sibling’s task from the collection description',()=>{
 const desc='13 Claude Code skills for video production (transcribe / translate / dub / subtitles)'
 const rows=[row('auditing-paper-trades',desc,1),row('translate-subtitles',desc,1)]
 assert.deepEqual(Array.from(multi('Translate subtitles offline',rows)),['translate-subtitles'])
})
test('short requests keep distinguishing context even when the action and object match',()=>{
 const rows=[row('wall','Remove wallpaper on Linux desktops')]
 assert.equal(solve('I need a tool to remove wallpaper from a submarine',rows).need.length,0)
})
