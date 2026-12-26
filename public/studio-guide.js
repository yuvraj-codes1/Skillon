'use strict'
// Only public repository paths leave the browser. Documentation is untrusted text.
const StudioGuide=(()=>{
 const cache=new Map()
 function preferences(d,community={},mine={},stack=[]){
  const r=community[d.key]||{},own=mine[d.key]||{}
  const rating=r.mine||own.rating||0
  const crowd=(r.avg?Math.max(-2,Math.min(2,r.avg-3)):0)*Math.min(1,(r.count||0)/5)
  const personal=rating?(rating-3)*.55:stack.includes(d.key)||own.saved ? .65:0
  const age=(Date.now()-Date.parse(d.pushedAt))/86400000
  return crowd*.45+personal+(d.documented||d.instructions? .5:0)+(age<365?.45:age>1095?-.55:0)
 }
 function compatibility(text,idea){
  const notes=[]
  const offline=/offline|on.device|no cloud|without (?:internet|cloud)/i.test(idea)
  const cloud=/\b(?:requires? (?:an? )?(?:active )?internet connection|cloud.only|online.only|requires? (?:an? )?(?:openai|anthropic|google) api key)\b/i.test(text)
  if(cloud)notes.push(offline?'Possible conflict with offline use. Check the network or API key requirement.':'Check the network or API key requirement.')
  if(/\b(?:paid (?:plan|subscription) required|requires? (?:a )?paid (?:account|plan|subscription)|billing required)\b/i.test(text))
   notes.push('Check the paid plan requirement before choosing this option.')
  if(/\b(?:requires? (?:an? )?(?:nvidia gpu|cuda)|cuda required|gpu required)\b/i.test(text))
   notes.push('Check GPU requirements'+(/cpu.only|no gpu|without (?:a )?gpu/i.test(idea)?' against your CPU-only setup.':'.'))
  const runtime=text.match(/\b(?:node(?:\.js)?|python|java|rust|go|ruby)\s*(?:>=|≥|requires?|version|v)\s*\d{1,2}(?:\.\d+){0,2}\+?/i)
  if(runtime)notes.push('Check the runtime version ('+runtime[0]+').')
  const platform=text.match(/\b(windows|android|macos|linux|ios)[ -]only\b/i)?.[1]
  if(platform){
   const target=idea.toLowerCase().match(/\b(windows|android|macos|linux|ios)\b/)?.[1]
   notes.push((target&&target!==platform.toLowerCase()?'Possible platform conflict. ':'')+'Listed for '+platform+' only.')
  }
  const requested=idea.match(/\b(node(?:\.js)?|python|java)\s*v?(\d{1,2})\b/i)
  const min=text.match(/\b(node(?:\.js)?|python|java)\s*>=\s*(\d{1,2})\b/i)
  if(requested&&min&&requested[1].split('.')[0].toLowerCase()===min[1].split('.')[0].toLowerCase()&&Number(requested[2])<Number(min[2]))
   notes.push('Possible version conflict with '+requested[0]+'.')
  return [...new Set(notes)]
 }
 function roadmap(plan,idea){
  const main=plan.need.filter(n=>!n.optional&&n.items.length)
  const start=/\b(beginner|new to|no coding|no code|first time)\b/i.test(idea)
  const via=/\b(?:using|built with|based on)\s+(python|typescript|javascript|react|flutter|godot|unity|rust|docker|django|fastapi|next\.?js)\b/i.exec(idea)?.[1]
  let previous
  for(const stage of main){
   if(!stage.baseHow)stage.baseHow=stage.how
   const steps=[stage.baseHow]
   if(!previous&&start)steps.unshift('Start with the documented sample and keep a copy of its expected output.')
   if(!previous&&via)steps.push('Check that the sample runs in your '+via+' environment before integrating it.')
   if(previous&&plan.solution&&stage.order===1&&/\bthen\b|→|->/.test(idea))
    steps.push('Use a sample output from '+previous.items[0].name+' as input here. Confirm the file format first.')
   if(previous&&!plan.solution)
    steps.push('After '+previous.label+', test both steps together on one example.')
   stage.how=steps.join(' ')
   previous=stage
  }
 }
 function refine(plan,idea,community,mine,stack){
  if(!plan.need.length)return plan
  const learned=typeof StudioReason==='undefined'?()=>0:StudioReason.affinity(typeof data==='undefined'?[]:data)
  const byStep=new Map()
  // Learn topic preferences from existing explicit feedback in this browser.
  // Weak signals can break ties within a task, never qualify an unrelated item.
  const interests=new Map()
  for(const stage of plan.need)for(const d of stage.items){
   const stars=community?.[d.key]?.mine||mine?.[d.key]?.rating
   const weight=stars?stars-3:mine?.[d.key]?.saved||stack?.includes(d.key)?1:0
   if(weight)for(const tag of d.topics||[])interests.set(tag,(interests.get(tag)||0)+weight)
  }
  for(const stage of plan.need){
   const d=stage.items[0]
   if(!d)continue
   const constraints=[...new Set(stage.items.flatMap(item=>compatibility([item.desc,item.summary,item.capabilities].join(' '),idea)))]
   const affinity=Math.max(-.5,Math.min(.5,(d.topics||[]).reduce((n,w)=>n+(interests.get(w)||0)*.08,0)))
   if(constraints.length)stage.evidence=[stage.evidence,...constraints].filter(Boolean).join(' · ')
   if(!stage.match)continue
   const key=d.t+' '+stage.match.group
   if(!byStep.has(key))byStep.set(key,[])
   byStep.get(key).push({stage,index:plan.need.indexOf(stage),rank:stage.match.score+affinity+learned(d)+sourceScore(d,idea,stage.match.group)+preferences(d,community,mine,stack)-constraints.filter(t=>/conflict|paid plan|CPU-only/.test(t)).length*6})
  }
  for(const group of byStep.values()){
   const slots=group.map(({index,stage})=>({index,optional:stage.optional,order:stage.order}))
   group.sort((a,b)=>b.rank-a.rank)
   slots.forEach(({index,optional,order},i)=>{plan.need[index]=Object.assign(group[i].stage,{optional,order})})
  }
  roadmap(plan,idea)
  if(typeof StudioReason!=='undefined')StudioReason.roadmap(plan,idea)
  return plan
 }
 function paths(d){
  if(!/^[a-z0-9_-]+\/[a-z0-9_.-]+$/i.test(d.repo)||d.repo.includes('..'))return []
  const prefix=d.prefix||''
  if(d.t===1&&(!/^[a-z0-9_. /-]*$/i.test(prefix)||prefix.includes('..')||!/^[a-z0-9_.-]+$/i.test(d.rev||'')))return []
  const base='https://raw.githubusercontent.com/'+d.repo+'/'+(d.t===1?d.rev:'HEAD')+'/'
  return d.t===1?[base+prefix.split('/').map(encodeURIComponent).join('/')+'SKILL.md']:[base+'README.md']
 }
 async function sample(url,signal){
  if(cache.has(url)&&Date.now()-cache.get(url).at<1800000)return cache.get(url).text
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
  if(!response.ok||!response.body)return ''
  const reader=response.body.getReader(),decoder=new TextDecoder()
  let text=''
  try{
   while(text.length<24000){
    const {value,done}=await reader.read()
    if(done)break
    text+=decoder.decode(value.subarray(0,24000-text.length),{stream:true})
   }
  }finally{reader.cancel().catch(()=>{})}
  if(cache.size>=32)cache.delete(cache.keys().next().value)
  cache.set(url,{text,at:Date.now()})
  return text
 }
 const reports=new Map()
 function identity(d){return d.key+'@'+(d.blob||d.pushedAt||d.rev||'HEAD')}
 function inspectDependency(file,text){
  if(!text)return ''
  if(file==='package.json'){
   try{
    const m=JSON.parse(text),node=m.engines?.node
    const packages=Object.keys({...m.dependencies,...m.peerDependencies}).filter(x=>/^[\w@./-]+$/.test(x)).slice(0,60)
    return ['Node.js',typeof node==='string'&&/^[v0-9.*x <>=|~^-]{1,42}$/.test(node)?node:'',...packages].join(' ')
   }catch{return ''}
  }
  const rules={
   'pyproject.toml':/requires-python\s*=\s*["']([^"']+)/i,
   'requirements.txt':/^([a-z][\w-]*)/gim,
   'Cargo.toml':/rust-version\s*=\s*["']([\d.]+)/i,
   'go.mod':/^go\s+([\d.]+)/m,
   'pom.xml':/<(?:java.version|maven.compiler.release)>([\d.]+)/i,
   'Gemfile':/ruby\s+["']([\d.]+)/i
  }
  const re=rules[file]
  if(!re)return ''
  if(re.global)return (text.match(re)||[]).slice(0,60).join(' ')
  const version=text.match(re)?.[1]?.replace(/\s/g,'')
  const runtime={'pyproject.toml':'Python','Cargo.toml':'Rust','go.mod':'Go','pom.xml':'Java','Gemfile':'Ruby'}[file]
  if(!version||!/^[\d.,~^<>=!*]{1,36}$/.test(version))return ''
  return runtime+' '+(file==='pyproject.toml'?version:'>='+version)
 }
 function links(text,d){
  const result=new Set()
  for(const [,path] of text.matchAll(/\]\((?:\.\/)?((?:docs?\/|references\/)?[\w.-]+\.md)(?:#[\w-]*)?\)/ig)){
   if(!path.includes('..')&&!/^(?:README|SKILL|LICENSE|CONTRIBUTING|CODE_OF_CONDUCT|CHANGELOG)\.md$/i.test(path))result.add(path)
  }
  if(d.t===2)for(const [pattern,file] of [
   [/\bpackage\.json|npm (?:ci|install)|node\.js/i,'package.json'],
   [/pyproject\.toml|pip install|poetry install|\buv sync\b/i,'pyproject.toml'],
   [/requirements\.txt/i,'requirements.txt'],[/cargo (?:build|install)|Cargo.toml/i,'Cargo.toml'],
   [/\bgo (?:get|install|mod)\b/i,'go.mod'],[/mvn |pom\.xml/i,'pom.xml'],[/bundle install|Gemfile/i,'Gemfile']
  ])if(pattern.test(text))result.add(file)
  return [...result].sort((a,b)=>Number(a.endsWith('.md'))-Number(b.endsWith('.md'))).slice(0,3)
 }
 function sourceScore(d,idea,group){
  const report=reports.get(identity(d))
  if(!report||Date.now()-report.at>1800000)return 0
  const warnings=compatibility(report.text,idea)
  const hits=taskTokens(group).filter(w=>report.words.has(w))
  return Math.min(2,hits.length*.6)-warnings.filter(s=>/conflict|paid plan|CPU-only/.test(s)).length*7
 }
 async function verify(plan,idea,signal,update){
  const seen=new Set(),jobs=[]
  for(const stage of plan.need)for(const d of stage.items){
   const url=paths(d)[0]
   if(!url||seen.has(url)||jobs.length===10)continue
   seen.add(url)
   jobs.push({stage,d,url})
  }
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(8500)])
  const words=taskTokens(studioIntent(idea).text)
  let budget=12
  async function next(){
   while(jobs.length&&!deadline.aborted){
    const {stage,d,url}=jobs.shift()
    try{
     const text=await sample(url,deadline)
     if(!text||deadline.aborted)continue
     const sections=[text],checked=[],notes=[]
     for(const path of links(text,d)){
      if(budget<=0||deadline.aborted)break
      budget--
      const source=await sample(new URL(path,url).href,deadline).catch(()=>'')
      if(!source)continue
      const detail=path.endsWith('.md')?source:inspectDependency(path,source)
      if(!detail)continue
      checked.push(path)
      sections.push(detail)
      if(path==='package.json'){
       const node=detail.match(/^Node\.js ([v0-9.*x<>=|~^-]+)/)?.[1]
       if(node)notes.push('package.json lists Node.js '+node+'.')
      }
     }
     if(deadline.aborted)continue
     const combined=sections.join('\n'),vocabulary=new Set(taskTokens(combined))
     const hits=words.filter(w=>vocabulary.has(w)).slice(0,5)
     if(reports.size>=60)reports.delete(reports.keys().next().value)
     reports.set(identity(d),{text:combined,words:vocabulary,at:Date.now()})
     notes.push(...compatibility(combined,idea))
     if(hits.length)notes.unshift('Mentions '+hits.join(', ')+'.')
     if(checked.length)notes.push('Also checked '+checked.join(', ')+'.')
     if(!notes.length)continue
     stage.evidence=[stage.evidence,d.name+' ('+(d.t===1?'SKILL.md':'README')+') '+notes.join(' ')].filter(Boolean).join(' · ')
     update(stage)
    }catch{/* Documentation is optional. Keep catalog evidence on a missing file. */}
   }
  }
  await Promise.all([next(),next(),next()])
 }
 return {compatibility,preferences,paths,refine,verify,links,inspectDependency,sourceScore}
})()
