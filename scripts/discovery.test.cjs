'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {index,quality,growth,candidate}=require('../public/discovery')
const {run,queries,skills}=require('./discover.cjs')
const project={id:9000012345,full_name:'fixture-9001/sample-skills',name:'sample-skills',size:100,description:'A practical guide to testing a small development project and setting up the environment',topics:['example-topic'],stargazers_count:21,license:{spdx_id:'MIT'},pushed_at:new Date().toISOString()}
const tree={sha:'a'.repeat(40),tree:[{path:'skills/example-9001/SKILL.md',type:'blob',mode:'100644',sha:'b'.repeat(40),size:1200}]}
test('accept maintained low-star projects, reject weak, forked or archived results',()=>{
 const d=candidate(project)
 assert(quality(d)>=45)
 for(const changes of [{description:''},{fork:true},{archived:true},{stargazers_count:0},{private:true},{pushed_at:'2001-01-01'}])assert.equal(candidate({...project,...changes}),undefined)
})
test('description clipping never emits a partial surrogate pair',()=>{
 const crossing='x'.repeat(239)+'\u{1F682}'
 assert.equal(candidate({...project,description:crossing}).desc,'x'.repeat(239))
 const fitting='x'.repeat(238)+'\u{1F682}'
 assert.equal(candidate({...project,description:fitting}).desc,fitting)
})
test('identity includes repository ID, canonical name, normalized skill slug, file hash and path',()=>{
 const d=candidate(project),s=skills(d,tree)[0],add=index([d,s])
 assert.equal(add({...d,repo:'renamed/project'}),d)
 assert.equal(add({...d,repo:d.repo.toUpperCase(),githubId:3}),d)
 assert.equal(add({...s,repo:'someone/repo',slug:'EXAMPLE_9001',blob:'c'}),s)
 assert.equal(add({...s,repo:'someone/repo',slug:'different'}),s)
 assert.equal(add({...s,slug:'different',blob:'c'}),s)
 assert.equal(add({...s,slug:'different',blob:'c',prefix:'other/'}),undefined)
})
test('reject truncated trees, links, traversal, oversized files and invalid hashes',()=>{
 const d=candidate(project)
 assert.deepEqual(skills(d,{...tree,truncated:true}),[])
 for(const patch of [{mode:'120000'},{size:999999},{path:'../x/SKILL.md'},{sha:'HEAD'}])
  assert.deepEqual(skills(d,{...tree,tree:[{...tree.tree[0],...patch}]}),[])
})
test('trends never invent missing periods or use stale samples',()=>{
 assert.deepEqual(growth([[1,1],[24,10],[30,20],[31,25]],31),{1:5,7:15,30:24})
 assert.deepEqual(growth([[1,1],[31,25]],31),{30:24})
 assert.deepEqual(growth([[1,1],[31,25]],34),{})
})
test('rotating search includes discovered topics and low-star ranges',()=>{
 const state={turn:0,queue:['new-topic']}
 const first=queries(state,20)
 assert(first.some(q=>q.includes('new-topic')))
 assert(first.some(q=>q.includes('stars:1..49')))
 state.turn++
 assert.notDeepEqual(queries(state,20),first)
})
test('repeat runs preserve IDs, update stars, advance pages and survive outages',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'skillon-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=path.join(dir,'catalog-extra.json')
 const calls=[]
 const skillDesc='x'.repeat(239)+'\u{1F682}'
 let stars=21
 async function api(url){
  calls.push(url)
  if(url.startsWith('search/'))return {items:[{...project,stargazers_count:stars}],total_count:300}
  if(url.includes('/trees/'))return tree
  if(url.includes('/blobs/'))return {encoding:'base64',content:Buffer.from('description: '+skillDesc).toString('base64')}
  throw Error('Unexpected request')
 }
 assert.equal((await run(dir,api,true)).added,2)
 const archived=JSON.parse(fs.readFileSync(file,'utf8'))
 const skill=archived.rows.find(r=>r.t===1)
 assert.equal(skill.desc,'x'.repeat(239))
 skill.desc='x'.repeat(239)+'\uD83D'
 fs.writeFileSync(file,JSON.stringify(archived))
 stars++
 assert.equal((await run(dir,api,true)).added,0)
 assert(calls.some(x=>x.includes('page=2&')))
 const before=fs.readFileSync(file,'utf8')
 assert(JSON.parse(before).rows.every(r=>r.stars===stars))
 assert.equal(JSON.parse(before).rows.find(r=>r.t===1).desc,'x'.repeat(239))
 await assert.rejects(run(dir,async()=>null,true))
 assert.equal(fs.readFileSync(file,'utf8'),before)
})
test('shipped additions do not duplicate packaged resources',()=>{
 const add=index(require('../public/catalog.json').rows)
 for(const d of require('../public/catalog-extra.json').rows)assert.equal(add(d),undefined,d.key)
})
