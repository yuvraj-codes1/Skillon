'use strict'
const {categories}=require('../public/categories.js')
// Each row maps to a stable category ID. Start with headliners, then rotate related topics and deeper pages.
const topics=[
 'web-development webdev','machine-learning artificial-intelligence','design design-systems','data-science data-analysis','productivity productivity-tools','programming algorithms',
 'ai-agents llm-agent','mcp mcp-server','prompt-engineering prompts','rag information-retrieval','computer-vision opencv','nlp speech-recognition','robotics iot','react vue','backend api','android flutter','desktop electron','game-development gamedev','3d animation','ui-design design-system','accessibility a11y','image-processing photography','music audio','video-editing ffmpeg','database sql','data-engineering etl','data-visualization dashboard','excel spreadsheet','devops ci-cd','docker kubernetes','cloud aws','linux cli','networking network','security privacy','authentication oauth','testing test-automation','monitoring performance','code-quality refactoring','git github','automation workflow-automation','browser-extension web-scraping','python python3','javascript typescript','java kotlin','rust golang','documentation markdown','pdf document-processing','presentation slides','writing blogging','education tutorial','science research','mathematics statistics','healthcare bioinformatics','maps gis','business erp','product-management product','project-management kanban','marketing seo','social-media social-network','crm sales','ecommerce shopify','payments stripe','finance accounting','blockchain web3','chat messaging','resume interview','legal compliance'
].map(s=>s.split(' '))
if(categories.length!==topics.length+1)throw Error('Missing repository topic')
const day=86400000
function query(index,turn){
 const topic=topics[index][turn%2]
 const page=turn%4===2?2:1
 const recent=turn%4===3?' pushed:>='+new Date(Date.now()-180*day).toISOString().slice(0,10):''
 return 'https://api.github.com/search/repositories?per_page=100&sort=stars&order=desc&page='+page+'&q='+encodeURIComponent('topic:'+topic+' stars:>=50 archived:false fork:false'+recent)
}
async function collect(index,turn){
 const response=await fetch(query(index,turn),{signal:AbortSignal.timeout(22000),redirect:'error'})
 const wait=Math.max(0,Number(response.headers.get('retry-after'))*1000,Number(response.headers.get('x-ratelimit-reset'))*1000-Date.now()+2500)
 if(!response.ok){
 const error=new Error('GitHub '+response.status)
 error.delay=[403,429].includes(response.status)?Math.max(30000,wait):60000
 throw error
 }
 const result=await response.json()
 if(!Array.isArray(result.items)||result.incomplete_results)throw Error('Incomplete GitHub results')
 return {rows:result.items,delay:response.headers.get('x-ratelimit-remaining')==='0'?Math.max(wait,10000):9500}
}
module.exports={topics,collect,query}

const {resourceCategories}=require('../public/categories.js')
const canonical=repo=>repo.toLowerCase().replace(/\.git$/,'')
function mergeRepo(library,d){
 const name=canonical(d.repo)
 const byId=d.githubId&&[...library.values()].find(x=>x.githubId===d.githubId)
 const old=byId||library.get(d.key)||[...library.values()].find(x=>canonical(x.repo)===name)
 const key=old?.key||d.key
 const row={...old,...d,key,categoryIds:[...new Set([...(d.categoryIds||[]),...(old?.categoryIds||[])])]}
 if(old?.project){row.name=old.name;row.desc=old.desc}
 if(!d.fresh&&old?.checkedAt)row.stars=old.stars
 if(byId&&canonical(byId.repo)!==name){
 for(const x of library.values())if(x.key!==key&&canonical(x.repo)===name)library.delete(x.key)
 }
 library.set(key,row)
 return !old
}
function ingest(library,index,records){
 let added=0,updated=0
 const quality=r=>Math.log10(r.stargazers_count)+Math.min(.5,Math.log10(1+(r.forks_count||0))*.1)+(Date.parse(r.pushed_at)>Date.now()-365*day ? .55 : 0)+(r.license?.spdx_id&&r.license.spdx_id!=='NOASSERTION' ? .2 : 0)
 const valid=records.filter(r=>/^[\w-]+\/[\w.-]+$/.test(r.full_name)&&Number.isSafeInteger(r.id)&&r.name&&r.description?.trim().length>=12&&r.size>0&&r.stargazers_count>=50&&!r.disabled&&!r.private&&!r.archived&&!r.fork&&!r.mirror_url&&Date.parse(r.pushed_at)>Date.now()-900*day)
 valid.sort((a,b)=>quality(b)-quality(a))
 for(const r of valid){
 const d={key:r.full_name,repo:r.full_name,githubId:r.id,t:2,icon:'↗',name:r.name.replace(/[-_]/g,' '),desc:r.description.slice(0,240),topics:r.topics||[],stars:r.stargazers_count,fresh:true,checkedAt:Date.now(),pushedAt:r.pushed_at,categoryIds:[index+1],c:index+1}
 if(mergeRepo(library,d))added++;else updated++
 }
 return {added,updated}
}
function start({library,state,save,refresh}){
 let lastIndex=0
 state.history??={}
 function schedule(delay){
 state.next=Date.now()+delay
 setTimeout(tick,delay).unref()
 }
 async function tick(){
 let delay=9500
 try{
 const counts=categories.map(()=>0)
 for(const d of library.values())for(const n of resourceCategories(d))counts[n]++
 const pending=topics.map((_,i)=>({i,...state.history[i]})).sort((a,b)=>(a.at||0)-(b.at||0)||counts[a.i+1]-counts[b.i+1])
 const {i,at=0,turn=0}=pending.find(x=>x.i!==state.failedCategory&&(!x.at||x.at<=Date.now()-day))||pending[0]
 if(Date.now()<at+day){state.status='current';schedule(at+day-Date.now()+1000);return}
 state.status='searching'
 state.category=categories[i+1]
 const result=await collect(i,turn)
 const {added,updated}=ingest(library,i,result.rows)
 state.history[i]={at:Date.now(),turn:turn+1,added,updated}
 state.version=Date.now()
 state.status='active'
 state.failures=0
 delete state.failedCategory
 state.added=(state.added||0)+added
 delay=result.delay
 if(Date.now()-lastIndex>120000||pending[1].at>Date.now()-day){lastIndex=Date.now();setImmediate(refresh)}
 }catch(e){
 state.status=/403|429/.test(e.message)?'limited':'retry'
 if(state.status==='retry')state.failedCategory=categories.indexOf(state.category)-1
 state.failures=(state.failures||0)+1
 delay=Math.max(e.delay||0,state.status==='limited'?30000:Math.min(900000,30000*2**Math.min(5,state.failures-1)))
 console.warn('Repository discovery:',e.message)
 }
 schedule(delay)
 try{save()}catch(e){console.warn('Repository cache:',e.message)}
 }
 schedule(Math.min(3600000,Math.max(8000,(state.next||0)-Date.now())))
}
function status(state){
 return {status:state.status,category:state.category,total:topics.length,checked:Object.values(state.history||{}).filter(x=>x.at>Date.now()-day).length,next:state.next,version:state.version||0,added:state.added||0}
}
Object.assign(module.exports,{mergeRepo,ingest,start,status})

