const {db,safe}=require('../lib/store')
const {topics}=require('../lib/feed.cjs')
module.exports=safe(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 const b=req.query.batch
 res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=300')
 if(b===undefined){
 const a=await db('HGETALL','feed:dates')
 const dates=a.filter((_,i)=>i%2).map(Number)
 const checked=dates.filter(x=>x>Date.now()-86400000).length
 return res.json({version:Math.max(0,...dates),checked,total:topics.length,status:checked===topics.length?'current':'active'})
 }
 if(typeof b!=='string'||!/^[0-3]$/.test(b))return res.status(400).end()
 const keys=topics.flatMap((_,i)=>i%4===Number(b)?['feed:'+i+':0','feed:'+i+':1']:[])
 const chunks=await db('MGET',...keys)
 res.json(chunks.filter(Boolean).flatMap(chunk=>JSON.parse(chunk)))
})
