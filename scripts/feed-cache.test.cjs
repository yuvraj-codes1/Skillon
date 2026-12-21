const test=require('node:test'),assert=require('node:assert/strict')
const create=require('../public/feed-cache.js')
const info=(...batches)=>({version:Math.max(...batches),batches})
const row={key:'a/b',repo:'a/b',categoryIds:[1]}
test('100 overlapping requests in one tab share four reads and refresh only changed groups',async()=>{
 let calls=0
 const c=create(async()=>{calls++;return [row]})
 const state=info(10,20,30,40)
 await Promise.all(Array.from({length:100},()=>c.update(state)))
 assert.equal(calls,4)
 await c.update(state)
 assert.equal(calls,4)
 await c.update(info(10,50,30,40))
 assert.equal(calls,5)
 await assert.rejects(c.update(state))
 assert.equal(c.version,50)
})
test('failed and malformed updates preserve the last complete revision and can retry',async()=>{
 let failure=false
 const c=create(async url=>{
  if(url.includes('batch=2')&&failure==='timeout')throw Error('timeout')
  return failure==='empty'?[]:[row]
 })
 const old=await c.update(info(1,2,3,4))
 for(failure of ['timeout','empty']){
  await assert.rejects(c.update(info(5,6,7,8)))
  assert.equal(c.rows,old)
  assert.equal(c.version,4)
 }
 failure=false
 await c.update(info(5,6,7,8))
 assert.equal(c.version,8)
})
