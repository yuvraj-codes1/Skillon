const {db,safe}=require('../../lib/store')
const {topics,query,ingest}=require('../../lib/feed.cjs')
module.exports=safe(async(req,res)=>{
 const batch=Number(req.query.batch),secret=process.env.CRON_SECRET
 if(!secret||req.headers.authorization!=='Bearer '+secret||!Number.isInteger(batch)||batch<0||batch>=4)return res.status(401).end()
 const token=process.env.GITHUB_REPO_TOKEN
 const day=Math.floor(Date.now()/86400000),completed=[],failed=[],start=Date.now()
 for(let i=batch;i<topics.length;i+=4){
 if(Date.now()-start>220000)break
 if(Number(await db('HGET','feed:dates',String(i)))>day*86400000)continue
 const r=await fetch(query(i,day%2),{headers:token?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(16000)})
 if(!r.ok){failed.push(i);if([403,429].includes(r.status))break;continue}
 const {items,incomplete_results}=await r.json()
 if(!items||incomplete_results){failed.push(i);continue}
 const rows=new Map()
 ingest(rows,i,items)
 if(rows.size){
 await db('SET','feed:'+i+':'+day%2,JSON.stringify([...rows.values()].slice(0,65)))
 await db('HSET','feed:dates',String(i),Date.now())
 completed.push(i)
 }
 if(i+4<topics.length)await new Promise(resolve=>setTimeout(resolve,token?2150:6400))
 }
 res.status(failed.length?503:200).json({completed,failed})
})
