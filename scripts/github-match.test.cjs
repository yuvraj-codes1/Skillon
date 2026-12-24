'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const {drain}=require('./studio-queue.cjs')
const source=n=>fs.readFileSync(require.resolve('../public/'+n+'.js'),'utf8')
function matcher(){
 const ctx=vm.createContext({AbortSignal,resourceId:d=>d.key,Discovery:require('../public/discovery')})
 const studio=source('studio')
 vm.runInContext(studio.slice(studio.indexOf('const stop=new Set('),studio.indexOf('const families='))+source('planner')+source('github-match')+';this.find=GitHubMatch.find',ctx)
 return ctx
}
const good={id:51,name:'sprocket',full_name:'example/sprocket',description:'Merge subtitle files locally from a folder.',size:22,stargazers_count:100,pushed_at:new Date().toISOString()}
test('search ranks action evidence before popularity and shares duplicate requests',async()=>{
 const m=matcher(),calls=[]
 const fetchJSON=async path=>{calls.push(path);return {items:[{...good,id:1,full_name:'other/top',name:'top',description:'View subtitle files locally',stargazers_count:100000},{...good,archived:true},good,good]}}
 const args={words:['merge','subtitle','files'],problem:m.practicalIntent('Merge subtitle files'),skip:new Set(),signal:new AbortController().signal,fetchJSON}
 const [a,b]=await Promise.all([m.find(args),m.find(args)])
 assert.equal(calls.length,1)
 for(const n of [a,b]){assert.equal(n.items.length,1);assert.equal(n.items[0].githubId,51)}
 assert.equal(await m.find({...args,skip:new Set(['example/sprocket'])}),undefined)
 assert.equal(await m.find({...args,required:'missingtool'}),undefined)
})
test('cancellation prevents stale saves and a failed lookup can retry',async()=>{
 const m=matcher(),args={words:['sprocket'],problem:m.practicalIntent('Find a tool for merging subtitles'),skip:new Set(),signal:AbortSignal.abort(),fetchJSON:async()=>({items:[good]})}
 await assert.rejects(m.find(args))
 const other={...args,words:['testrepo'],signal:new AbortController().signal}
 await assert.rejects(m.find({...other,fetchJSON:async()=>{throw Error('rate limit')}}))
 assert.equal((await m.find(other)).items[0].githubId,51)
})
test('only verified IDs reach discovery and transient failures stay pending',async()=>{
 const accepted=[]
 const ids=await drain(async path=>{
  if(path==='repositories/52')throw Error('offline')
  if(path==='repositories/53')return null
  return good
 },r=>accepted.push(r.id),async()=>({ids:[51,51,52,53,54]}))
 assert.deepEqual(accepted,[51]);assert.deepEqual(ids,[51,53])
 await assert.rejects(drain(()=>{},()=>{},async()=>({ids:['wrong']})))
})
