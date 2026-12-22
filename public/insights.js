'use strict'
const Insights=(()=>{
 const agents=['Claude','Codex','Gemini','Cursor','Copilot','Windsurf']
 const tech=['Python','React','TypeScript','JavaScript','Docker','Node','Vue','Rust','Godot','Unity','Next','Postgres','Flutter','Kubernetes','Django','Swift','Laravel']
 const cache=new WeakMap()
 function signals(d){
  if(cache.has(d))return cache.get(d)
  const text=[d.name,d.repo,d.prefix,d.summary,d.desc,...(d.topics||[])].join(' ').toLowerCase()
  const words=new Set(text.split(/[^a-z0-9]+/))
  const names=agents.filter(a=>words.has(a.toLowerCase()))
  const result={names,words}
  cache.set(d,result)
  return result
 }
 function explain(d){
  const names=signals(d).names
  const labels=[d.stars&&'stars',d.pushedAt&&'activity date',d.desc&&'description',d.license&&'license',d.forks&&'forks',d.documented&&'documentation'].filter(Boolean)
  return '<details class="evidence"><summary>Quality '+Discovery.quality(d)+'/100 · '+(names.join(', ')||'Agent fit unknown')+'</summary><p>Signals available: '+(labels.join(', ')||'none')+'. Missing metadata earns no points. Popularity and activity contribute up to 25 each, description and documentation 15 each, license and forks 10 each.</p><p>'+(names.length?'Agent names appear in source metadata. ':'No explicit agent match. ')+(d.t===1?'Check SKILL.md for required tools. ':'Check the README for runtime requirements. ')+'Compatibility is inferred, not tested.</p></details>'
 }
 function correction(q){
  if(!/^[a-z]{4,16}$/.test(q))return ''
  const options=tech.concat(agents)
  if(options.some(x=>x.toLowerCase()===q))return ''
  const completion=options.filter(x=>x.toLowerCase().startsWith(q))
  if(completion.length===1)return completion[0]
  for(const label of options){
   const a=label.toLowerCase()
   if(a===q)return ''
   let i=0
   while(i<a.length&&a[i]===q[i])i++
   if(a.slice(i+1)===q.slice(i+1)||a.slice(i)===q.slice(i+1)||a.slice(i+1)===q.slice(i)||a[i]===q[i+1]&&a[i+1]===q[i]&&a.slice(i+2)===q.slice(i+2))return label
  }
  return ''
 }
 function controls(){
  const root=document.getElementById('refine')
  for(const [key,label,list] of [['technology','Any technology',tech],['agentHint','Any agent',agents],['minimum','Any quality',[40,60,80]],['minStars','Any star count',[100,1000,10000]]]){
   const select=document.createElement('select')
   select.id=key
   select.setAttribute('aria-label',label)
   select.add(new Option(label,''))
   for(const value of list)select.add(new Option(value+(typeof value==='number'?(key==='minimum'?'+ quality':'+ stars'):''),value))
   select.onchange=()=>render()
   root.append(select)
  }
 }
 function filter(items,q){
  const [tech,agent,quality,stars]=values()
  const hint=document.getElementById('correction'),suggestion=correction(q)
  hint.hidden=!suggestion
  hint.textContent='Try '+suggestion
  hint.onclick=()=>{const field=document.getElementById('query');field.value=suggestion;field.dispatchEvent(new Event('input',{bubbles:true}))}
  if(!tech&&!agent&&!quality&&!stars)return items
  return items.filter(d=>(!stars||d.stars>=+stars)&&(!quality||Discovery.quality(d)>=+quality)&&(!tech||signals(d).words.has(tech.toLowerCase()))&&(!agent||signals(d).names.includes(agent)))
 }
 const selects=()=>Array.from(document.querySelectorAll('#refine select'))
 const values=()=>selects().map(s=>s.value)
 return {explain,controls,filter,values,reset:()=>selects().forEach(s=>s.selectedIndex=0),signals,correction}
})()
if(typeof module!=='undefined')module.exports=Insights

