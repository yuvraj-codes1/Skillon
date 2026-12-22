'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
function check(dir){
 const {rows,stats,cold}=JSON.parse(fs.readFileSync(path.join(dir,'catalog-extra.json')))
 assert.equal(rows.length+cold.count,stats.total)
 assert(rows.length&&rows.length<16256)
 if(!cold.count)return
 const root=path.join(dir,'blocks')
 const db=JSON.parse(fs.readFileSync(path.join(root,'index.json')))
 assert.equal(db.blocks.length*256,cold.count)
 assert.equal(cold.repoIds,require('./coverage.cjs')(dir,db),'Invalid feed exclusion list')
 assert.deepEqual(db.counts,cold.counts)
 assert.equal(db.counts[0][0],db.count)
 assert.equal(db.counts[0][1],db.skills)
 const verify=(name,sha)=>assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,name+'.gz'))).digest('hex'),sha,name)
 verify('identities',db.ids)
 db.blocks.forEach((sha,i)=>verify('page-'+i,sha))
 for(const [i,sha] of Object.entries(db.terms))verify('terms-'+i,sha)
 console.log('Catalog validated',rows.length,'recent',cold.count,'indexed')
}
if(require.main===module)check(process.argv[2])
module.exports=check
