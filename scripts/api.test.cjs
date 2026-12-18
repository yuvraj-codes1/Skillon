const test=require('node:test')
const assert=require('node:assert/strict')
const {checkRoutes,checkFiles}=require('./check-api.cjs')
const community=require('../api/community')
const refresh=require('../api/refresh/[batch]')
const feed=require('../api/feed')
const topic=require('../api/topic')
async function invoke(fn,req){
 const headers={}
 const res={headers,code:200,setHeader:(k,v)=>{headers[k]=v},status(n){this.code=n;return this},end(){},json(body){this.body=body},send(body){this.body=body}}
 await fn({headers:{host:'example.org'},method:'GET',query:{},...req},res)
 return res
}
test('missing routes or copied credentials stop a production build',()=>{
 checkRoutes()
 assert.throws(()=>checkRoutes('missing-api'),/Missing API route/)
 assert.throws(()=>checkFiles(['api'],{CRON_SECRET:'Sign-in temporarily unavailable.'}),/Possible private credential/)
})
test('private refresh rejects missing credentials, malformed batches and unsupported methods',async()=>{
 process.env.CRON_SECRET='test-fixture-only'
 assert.equal((await invoke(refresh,{query:{batch:'0'}})).code,401)
 assert.equal((await invoke(refresh,{query:{batch:'01'}})).code,400)
 assert.equal((await invoke(refresh,{method:'POST'})).code,405)
})
test('public routes allow reads and reject writes',async()=>{
 for(const handler of [feed,topic])assert.equal((await invoke(handler,{method:'POST'})).code,405)
 assert.equal((await invoke(topic,{query:{slug:'game-development'}})).code,200)
 assert.equal((await invoke(feed,{query:{batch:'9'}})).code,400)
})
test('sign-in fails closed without credentials and anonymous clients cannot vote',async()=>{
 delete process.env.GITHUB_CLIENT_SECRET
 const login=await invoke(community,{url:'/?action=begin'})
 assert.equal(login.code,503)
 assert.equal(login.headers['Cache-Control'],'no-store')
 assert(!JSON.stringify(login.body).includes('CLIENT_SECRET'))
 const vote=await invoke(community,{method:'POST',url:'/?action=vote',headers:{host:'example.org',origin:'https://example.org','x-skillon':'community'}})
 assert.equal(vote.code,400)
})
