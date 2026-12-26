'use strict'
window.webRequest=(()=>{
 const additions=new Map(),snapshots=new Map()
 try{for(const d of JSON.parse(localStorage.getItem('skillon.public')||'[]'))additions.set(d.key,d)}catch{}
 const safeRepo=s=>/^[\w-]+\/[\w.-]+$/.test(s)&&!s.endsWith('/..')&&!s.endsWith('/.')
 const persist=()=>{try{localStorage.setItem('skillon.public',JSON.stringify([...additions.values()].slice(-500)))}catch{}}
 async function github(path,signal){
 const response=await fetch('https://api.github.com/'+path,{signal})
 if(!response.ok)throw Error('GitHub returned '+response.status+'. Please try again later.')
 return response.json()
 }
 function digest(value){return 'skill-'+Array.from(new TextEncoder().encode(value),v=>v.toString(16).padStart(2,'0')).join('')}
 'use strict'
const normalize=s=>s.toLowerCase().replace(/[-_\s]+/g,'-')
const identity=d=>d.t===1?'skill:'+normalize(d.slug||d.key):'repo:'+d.repo.toLowerCase().replace(/\.git$/,'')
const terms=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])
function discovery({catalog,library,extra,snapshots,safeRepo,digest,category,save,fetchJSON}){
 const recent=new Map()
 async function search({q,kind,avoid=[]}){
 if(!['1','2','both'].includes(kind)||typeof q!=='string'||!/^([\p{L}\p{N}]{2,30} ){0,3}[\p{L}\p{N}]{2,30}$/u.test(q)||!Array.isArray(avoid))throw Error('Invalid discovery request')
 const key=JSON.stringify([q,kind,avoid])
 const previous=recent.get(key)
 if(previous&&previous.until>Date.now())return previous.task.then(result=>({...result,added:[]}))
 const task=run(q,kind,avoid).catch(e=>{recent.delete(key);throw e})
 recent.set(key,{task,until:Date.now()+600000})
 if(recent.size>100)recent.delete(recent.keys().next().value)
 return task
 }
 async function run(q,kind,avoid){
 const words=[...terms(q)]
 const excluded=new Set(avoid.flatMap(w=>[...terms(String(w))]))
 const signal=AbortSignal.timeout(12500)
 const api=path=>fetchJSON(path,signal)
 const blocked=s=>[...terms(s)].some(w=>excluded.has(w))
 const hits=s=>{const tokens=terms(s);return words.filter(w=>tokens.has(w)).length}
 const find=async suffix=>{
 const query=q+suffix+' in:name,description,topics archived:false fork:false'
 const {items}=await api('search/repositories?per_page=60&q='+encodeURIComponent(query))
 return items.filter(r=>safeRepo(r.full_name)&&!r.archived&&!r.fork&&!r.private&&!r.disabled&&r.size>0).map(r=>{
 const name=r.full_name.split('/')[1],text=[name,r.description,...(r.topics||[])].join(' ')
 const rank=hits(name)*3+hits(text)*2+Math.min(2,Math.log10(1+(r.stargazers_count||0))*.5)+(r.description?1:0)
 return {r,text,rank}
 }).filter(({text})=>hits(text)===words.length&&!blocked(text)).sort((a,b)=>b.rank-a.rank)
 }
 const results=await Promise.allSettled([kind==='1'?null:find(''),kind==='2'?null:find(' skill')])
 let partial=results.some(x=>x.status==='rejected')
 if(!results.some(x=>x.value))throw Error('GitHub search is unavailable')
 const repos=(results[0].value||[]).filter(({r})=>r.description&&!/\b(awesome|collection of skills)\b/i.test(r.name+' '+r.description)).slice(0,18).map(({r})=>({
 key:r.full_name,repo:r.full_name,githubId:r.id,t:2,icon:'↗',name:r.name.replace(/[-_]/g,' '),desc:r.description.slice(0,220),topics:r.topics||[],stars:r.stargazers_count,fresh:true
 }))
 const candidates=(results[1].value||[]).filter(({r})=>r.size<100000&&r.full_name.toLowerCase()!=='anthropics/skills').slice(0,7)
 const scans=await Promise.allSettled(candidates.map(async({r})=>{
 const repo=r.full_name
 const snap=snapshots.get(repo)||await api('repos/'+repo+'/git/trees/HEAD?recursive=1')
 if(snap.truncated||!(/^[a-f0-9]{40}$/.test(snap.sha)))return []
 return snap.tree.flatMap(f=>{
 if(f.type!=='blob'||f.mode!=='100644'||!/(^|\/)SKILL\.md$/.test(f.path)||!f.size||f.size>500000)return []
 const prefix=f.path.slice(0,-8),slug=prefix.split('/').at(-2)||r.name
 if(!/^[a-z0-9][a-z0-9_-]{0,99}$/i.test(slug)||/^(nul|aux|prn|con|com\d|lpt\d)$/i.test(slug)||blocked(prefix+slug)||!hits(slug))return []
 const files=snap.tree.filter(x=>x.type!=='tree'&&x.path.startsWith(prefix))
 if(files.length>180||files.some(x=>!['100644','100755'].includes(x.mode))||files.reduce((n,x)=>n+x.size,0)>30000000)return []
 return [{snap,d:{key:digest(repo.toLowerCase()+'/'+prefix),repo,t:1,slug,prefix,rev:snap.sha,icon:'✧',name:slug.replace(/[-_]/g,' '),desc:(r.description||slug).slice(0,180),stars:r.stargazers_count,fresh:true}}]
 }).sort((a,b)=>hits(b.d.slug)-hits(a.d.slug)).slice(0,6)
 }))
 partial ||= scans.some(x=>x.status==='rejected')
 const known=new Map(catalog().map(d=>[identity(d),d])),items=[],added=[]
 const hashes=new Set(catalog().map(d=>d.blob).filter(Boolean))
 for(const [repo,snap] of snapshots)for(const f of snap.tree)if(/(^|\/)SKILL\.md$/.test(f.path)&&extra.has(digest(repo.toLowerCase()+'/'+f.path.slice(0,-8))))hashes.add(f.sha)
 for(const {d,snap} of [...scans.flatMap(r=>r.value||[]),...repos.map(d=>({d}))]){
 const id=identity(d)
 if(items.some(x=>identity(x)===id)||items.filter(x=>x.t===d.t).length>=18)continue
 if(known.has(id)){
 const old=known.get(id)
 if(old.repo.toLowerCase()===d.repo.toLowerCase())items.push(old)
 continue
 }
 d.discoveryQuery=q
 d.c=category(d.name+' '+d.desc)
 if(snap){
 const hash=snap.tree.find(f=>f.path===d.prefix+'SKILL.md').sha
 if(hashes.has(hash)||snapshots.has(d.repo)&&snapshots.get(d.repo).sha!==snap.sha)continue
 d.blob=hash;hashes.add(hash)
 snapshots.set(d.repo,snap)
 extra.set(d.key,d)
 }else library.set(d.key,d)
 items.push(d);added.push(d.key)
 }
 if(added.length)save()
 return {items,added,partial}
 }
 return search
}

 function dna(text){
 const header=text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1]||''
 const tests=[
 ['Name in metadata',/^name:\s*\S/m.test(header)],['Trigger or description',/^description:\s*\S/m.test(header)],
 ['Structured headings',/^##? /m.test(text)],['Actionable steps',/^\s*(?:\d+[.)]|[-*])\s+/m.test(text)],
 ['Example or code block',/\x60{3}|\bexample\b/i.test(text)],['Verification guidance',/\b(test|verify|validation|validate|check|expected)\w*\b/i.test(text)],
 ['Failure handling',/\b(error|fail|troubleshoot|retry|fallback)\w*\b/i.test(text)],['Boundaries',/\b(avoid|never|do not|must not|limitations|constraints)\b/i.test(text)]]
 const flags=[]
 if(/(curl|wget).*\|\s*(?:sh|bash)|invoke-expression|rm\s+-rf|remove-item.+recurse/i.test(text))flags.push('Review commands that download, execute or delete files')
 if(/(?:api[_ -]?key|password|secret|access.token|\.env\b)/i.test(text))flags.push('Check how credentials are handled')
 if(/ignore (?:all )?(?:prior|previous) instructions/i.test(text))flags.push('Instruction override language')
 if(text.length>16000)flags.push('Consider moving long references into separate files')
 const tools=header.match(/^allowed-tools:[ \t]*([^\n]*(?:\n[ \t]+-[ \t]+[^\n]+)*)/m)?.[1]?.trim()||''
 if(/\b(?:bash|shell|powershell|exec|write|edit|webfetch|websearch)\b/i.test(tools))flags.push('Declared tools include command execution, editing or network access. Check the exact list.')
 if(/\b(?:sudo |run as administrator|disable (?:antivirus|firewall)|bypass (?:approval|permissions))\b/i.test(text))flags.push('Review references to elevated privileges or bypassing controls')
 return {score:Math.round(tests.filter(x=>x[1]).length*100/tests.length),tests,flags,tokens:Math.ceil(text.length/4),tools}
}

 // Resolve by GitHub ID and normalized name before persisting the winning row.
 window.saveStudioRepo=async(d,signal)=>{
  signal.throwIfAborted()
  const archived=CatalogTerms.overlap(Archive.latest?.cold?.repoIds,[d])
  if(d.t===1){
   const count=Archive.latest?.cold?.count||0
   if(count&&(await CatalogJobs.duplicateSkills([d],count)).length){
    const old=await CatalogPages.byKey(d.key).catch(()=>null)
    return {row:old||null,saved:false}
   }
   d.checkedArchive=count
   d.installedAt=[]
   signal.throwIfAborted()
  }else if(archived.has(d.githubId)){
   const old=await CatalogPages.byKey(d.key).catch(()=>null)
   return {row:old||CatalogPages.remember(d),saved:false}
  }
  const old=Discovery.index([...data,...additions.values()])(d)
  if(old)return {row:old,saved:false}
  additions.set(d.key,d)
  persist()
  data.push(d)
  let stored=false
  try{stored=JSON.parse(localStorage.getItem('skillon.public')||'[]').some(x=>x.key===d.key&&x.t===d.t)}catch{}
  return {row:d,saved:stored,added:true}
 }
 window.findStudioSkill=args=>GitHubMatch.findSkill({...args,fetchJSON:github})
 window.findStudioRepo=args=>GitHubMatch.find({...args,fetchJSON:github})


 const publicSearch=discovery({catalog:()=>data,extra:additions,library:additions,snapshots,safeRepo,digest,category:()=>6,save:persist,fetchJSON:github})
 // Continue through narrower creation windows when GitHub's 1,000-hit ceiling is reached.
 window.searchPage=async(q,cursor)=>{
  if(!q||q.length>160)throw Error('Enter a shorter GitHub search.')
  const direct=safeRepo(q)
  const signal=AbortSignal.timeout(20000)
  const page=cursor?.page||1
  const ranges=cursor?.ranges?.map(r=>[...r])||[[Date.UTC(2007,0,1),Date.now()]]
  const [start,end]=ranges[0],iso=t=>new Date(t).toISOString().slice(0,19)+'Z'
  const query=q+' fork:false archived:false'+(cursor?.split?' created:'+iso(start)+'..'+iso(end):'')
  const result=direct?{items:[await github('repos/'+q,signal)],total_count:1}:await github('search/repositories?per_page=50&sort=stars&order=desc&page='+page+'&q='+encodeURIComponent(query),signal)
  let split=!!cursor?.split,nextPage=page+1
  if(page*50>=Math.min(1000,result.total_count)||!result.items.length){
   ranges.shift();nextPage=1
   if(result.total_count>1000&&end-start>=2000){
    const mid=Math.floor((start+end)/2000)*1000
    ranges.unshift([mid+1000,end],[start,mid]);split=true
   }
  }
  const rows=[],known=Discovery.index([...data,...additions.values()])
  function include(d){
   const old=known(d)
   if(!old)additions.set(d.key,d)
   rows.push(old||d)
  }
  const projects=result.items.filter(r=>safeRepo(r.full_name)&&!r.archived&&!r.fork&&!r.disabled&&!r.private&&r.size>0)
  for(const r of projects)include({t:2,repo:r.full_name,key:r.full_name,githubId:r.id,name:r.name,icon:'↗',c:6,desc:(r.description||r.name).slice(0,240),topics:r.topics||[],stars:r.stargazers_count,forks:r.forks_count,pushedAt:r.pushed_at,fresh:true})
  const scans=await Promise.allSettled(projects.filter(r=>direct||/skill|claude-code|codex/i.test([r.name,r.description,...r.topics||[]].join(' '))).slice(0,4).map(async r=>{
   const repo=r.full_name
   const snap=await github('repos/'+repo+'/git/trees/HEAD?recursive=1',signal)
   if(snap.truncated||!/^[a-f0-9]{40}$/.test(snap.sha))throw Error('Incomplete tree')
   for(const f of snap.tree){
    if(f.mode!=='100644'||!/^([\w-]+\/)*SKILL\.md$/.test(f.path)||!f.size||f.size>500000)continue
    const prefix=f.path.slice(0,-8),slug=prefix.split('/').at(-2)||r.name
    const key=digest(repo.toLowerCase()+'/'+prefix)
    if(!/^[a-z0-9][\w-]{0,99}$/i.test(slug)||key.length>400||/^(nul|aux|prn|con|com\d|lpt\d)$/i.test(slug))continue
    include({key,t:1,repo,prefix,slug,blob:f.sha,rev:snap.sha,name:slug.replace(/[-_]/g,' '),desc:(r.description||'Community skill').slice(0,240),topics:r.topics||[],stars:r.stargazers_count,icon:'✧',c:6})
   }
  }))
  persist()
  return {rows,next:!direct&&ranges.length?{q,ranges,page:nextPage,split}:null,partial:scans.some(s=>s.status==='rejected')}
 }
 return async(url,options={})=>{
 const {pathname,searchParams:params}=new URL(url,location.href)
 if(pathname==='/catalog'){
 const result=await catalogWeb(options.onBase,options.knownFeed,options.reuseArchive)
 // A search started during refresh can contribute new rows until it finishes.
 while(document.querySelector('dialog[open]')||$('find').disabled)await new Promise(resolve=>setTimeout(resolve,300))
 if(!additions.size)return result
 const rows=new Map(result.rows.map(d=>[d.key,d]))
 const add=Discovery.index(result.rows)
 const archived=CatalogTerms.overlap(result.applied?.cold?.repoIds,[...additions.values()])
 const count=result.applied?.cold?.count||0
 const skills=count?[...additions.values()].filter(d=>d.t===1&&d.checkedArchive!==count):[]
 const duplicates=new Set()
 if(skills.length){
  try{
   for(const k of await CatalogJobs.duplicateSkills(skills,count))duplicates.add(k)
   for(const d of skills)if(duplicates.has(d.key))additions.delete(d.key);else d.checkedArchive=count
   persist()
  }catch{for(const d of skills)duplicates.add(d.key)}
 }
 for(const [k,d] of additions)if(!duplicates.has(k)&&!rows.has(k)&&!(d.t===2&&archived.has(d.githubId))&&!add(d))rows.set(k,d)
 return {...result,rows:[...rows.values()]}
 }
 
 if(pathname==='/studio'){
 const p=JSON.parse(options.body)
 
 if(p.op==='discoverMatches')return publicSearch(p)
 if(p.op==='searchRepos')return publicSearch({q:p.q.toLowerCase().match(/[\p{L}\p{N}]{2,30}/gu)?.slice(0,4).join(' ')||'',kind:'2'})
 if(p.op==='maintenance'){
 const d=data.find(d=>d.key===p.key)
 const m=await github('repos/'+d.repo)
 return {pushed:m.pushed_at,archived:m.archived,license:m.license?.spdx_id,stars:m.stargazers_count}
 }
 }
 if(pathname==='/read'){
 const d=data.find(d=>d.key===params.get('key'))
 if(!d||!safeRepo(d.repo))throw Error('Unknown repository')
 const file=params.get('file')||(d.t===1?d.prefix+'SKILL.md':'README.md')
 const path=file.split('/').map(encodeURIComponent).join('/')
 let response=await fetch('https://raw.githubusercontent.com/'+d.repo+'/'+(d.t===1?d.rev:'HEAD')+'/'+path)
 if(!response.ok&&d.t===2&&file==='README.md'){
 const m=await github('repos/'+d.repo+'/readme')
 response=await fetch(m.download_url)
 }
 if(!response.ok)throw Error('GitHub returned '+response.status)
 const text=await response.text()
 return {file,text,review:params.get('file')?null:dna(text)}
 }
 throw Error('This action is only available in Skillon Desktop.')
 }
})()
