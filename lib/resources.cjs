const {esc,topics}=require('./site.cjs')
const {resourceCategories}=require('../public/categories.js')
const Discovery=require('../public/discovery.js')
const rows=require('../public/catalog.json').rows
const selected=[],seen=new Set()
for(const t of [1,2]){
 const pool=rows.filter(d=>d.t===t&&(t===1?d.summary?.length>=55:d.desc?.length>=50&&/^[ -~]+$/.test(d.desc)&&d.stars>500)&&!/(leaks|system.prompt|jailbreak|bypass|anti.slop)/i.test(d.repo+' '+d.name))
 if(t===2)pool.sort((a,b)=>b.stars-a.stars)
 for(const d of pool){
  const key=t===1?d.slug:d.repo
  if(!key||seen.has(key.toLowerCase()))continue
  seen.add(key.toLowerCase())
  const slug='resources/'+key.toLowerCase().replace(/[^a-z0-9-]+/g,'-')
  const label=t===1?d.name+' skill':d.repo
  const topic=topics[resourceCategories(d)[0]-1]
  selected.push({slug,label,topic,d})
  if(selected.length===(t===1?30:100))break
 }
}
const link=x=>'<a href="/'+x.slug+'">'+esc(x.label)+'</a>'
const links=items=>'<div class="topicLinks">'+items.map(link).join('')+'</div>'
const pages=selected.map(x=>{
 const {slug,label,topic,d}=x
 const skill=d.t===1
 const summary=(d.summary||d.desc).replace(/\s+/g,' ').trim()
 const related=selected.filter(y=>y!==x&&y.topic===topic).slice(0,4)
 const source=d.repo+(skill?'/blob/'+d.rev+'/'+d.prefix+'SKILL.md':'')
 const start=skill?'Read the instructions and check tool permissions. Try the skill on a disposable copy of a '+topic.name+' task and inspect the changes before installing it globally.':'Read the README and license. Check dependencies, then run the smallest documented example in an isolated workspace before integrating it.'
 const body='<p>'+esc(summary)+'</p><p><a href="/?resource='+encodeURIComponent(d.key)+'">Open '+esc(label)+' in Skillon to read or download</a></p>'+
 '<h2>Getting started</h2><p>'+esc(start)+'</p><p>Review the <a href="https://github.com/'+esc(source)+'">'+esc(source)+'</a> source.</p>'+
 '<h2>Project signals</h2><p>'+Number(d.stars||0).toLocaleString('en-US')+' repository stars at catalog capture. '+(d.license?'Reported license: '+esc(d.license)+'. ':'')+'Confirm current maintenance and compatibility with the author.</p>'+
 '<h2>Explore <a href="'+topic.path+'">'+esc(topic.name)+'</a></h2>'+links(related)+'<p><a href="/resource-library">All resource guides</a></p>'
 return [slug,label+' | '+topic.name,label+' — '+summary.slice(0,125),body]
})
pages.push(['resource-library','GitHub resource library','Compare selected GitHub repositories and AI agent skills, review their sources and open instructions directly in Skillon.',[1,2].map(t=>'<h2>'+(t===1?'Agent skills':'GitHub repositories')+'</h2>'+links(selected.filter(x=>x.d.t===t))).join('')])
module.exports={pages,paths:Object.fromEntries(selected.map(x=>[x.d.key,'/'+x.slug]))}
