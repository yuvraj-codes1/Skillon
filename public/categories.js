'use strict'
const topicsByCategory={
'Web Development':'web|html|css|website|webapp|frontend|web development|web design',
'AI & ML':'ai|ml|llm|machine learning|deep learning|neural|artificial intelligence|gpt|transformers|inference',
'Design':'design|branding|typography|figma|illustration|artwork|logo',
'Data Science':'data science|data analysis|pandas|numpy|statistics|analytics|datasets?',
'Productivity':'productivity|notion|tasks?|meetings?|calendar|time management',
'Programming':'programming|coding|algorithms?|software development|code',
'AI Agents':'agents?|agentic|claude|codex|copilot|multiagent|openclaw|gemini cli',
'MCP & Integrations':'mcp|model context protocol|integrations?|connectors?',
'Prompt Engineering':'prompts?|prompting|context engineering',
'Search & RAG':'rag|retrieval|search|embeddings?|vector database|elasticsearch',
'Computer Vision':'computer vision|opencv|image recognition|ocr|object detection|yolo',
'Language & Speech':'nlp|speech|translation|transcription|transcribe|whisper|text to speech|language processing',
'Robotics & IoT':'robotics?|robots?|iot|arduino|raspberry pi|embedded|sensors?|mqtt|firmware',
'Frontend Frameworks':'react|nextjs|next js|vue|angular|svelte|nuxt|tailwind|astro',
'Backend & APIs':'backend|api|apis|graphql|rest|fastapi|express|django|flask|webhooks?',
'Mobile Apps':'mobile|ios|android|flutter|swiftui|react native|iphone|kotlin',
'Desktop Apps':'desktop|electron|tauri|macos|windows|winui',
'Game Development':'games?|gaming|gamedev|godot|unity|unreal|phaser|rpg',
'3D & Animation':'3d|blender|animation|animate|three js|threejs|webgl|shaders?|rendering',
'UI & UX':'ui|ux|interface|wireframes?|prototyping|design system|responsive',
'Accessibility':'accessibility|wcag|a11y|screen reader',
'Image & Photography':'images?|photography|photos?|photoshop|stable diffusion|midjourney|png|svg',
'Audio & Music':'audio|music|podcasts?|sound|voice|midi|spotify',
'Video & Editing':'video|videos|ffmpeg|remotion|after effects|youtube|subtitles?',
'Databases':'database|databases|sql|sqlite|mysql|postgresql|postgres|supabase|mongodb|redis|dynamodb|prisma',
'Data Engineering':'data engineering|etl|pipelines?|kafka|spark|warehouse|snowflake|bigquery|dbt|airflow',
'Charts & Dashboards':'charts?|graphs?|dashboard|visualization|plotly|tableau|power bi|matplotlib',
'Spreadsheets':'spreadsheets?|excel|xlsx|csv|sheets',
'DevOps & CI/CD':'devops|ci cd|github actions|jenkins|deployment|deploy|infrastructure|terraform|ansible',
'Containers':'docker|kubernetes|helm|containers?|k8s',
'Cloud Services':'cloud|aws|azure|gcp|google cloud|cloudflare|lambda|serverless|vercel',
'Linux & Terminal':'linux|terminal|command line|cli|shell|bash|powershell|unix',
'Networking':'networking|network|dns|tcp|http|proxy|vpn|nginx|tls',
'Security & Privacy':'security|privacy|cybersecurity|vulnerability|encryption|owasp|compliance|threat|secure',
'Identity & Access':'auth|authentication|oauth|authorization|login|identity|permissions|sso|jwt',
'Testing & QA':'testing|tests?|playwright|pytest|jest|qa|cypress|tdd|e2e',
'Monitoring & Performance':'performance|optimization|observability|monitoring|logs?|tracing|grafana|metrics',
'Code Quality':'debugging|debug|refactor|refactoring|code review|clean code|lint|architecture',
'Git & Collaboration':'git|github|gitlab|pull requests?|version control|commits?',
'Automation':'automation|automate|workflows?|n8n|zapier|automations',
'Browser Tools':'browser|chrome|extensions?|puppeteer|scraping|scraper|crawling|selenium',
'Python':'python|pip|jupyter|pytest|pytorch',
'JavaScript & TypeScript':'javascript|typescript|nodejs|node js|js|deno|bun',
'Java & JVM':'java|jvm|spring boot|gradle|kotlin|scala',
'Systems Programming':'rust|golang|cpp|csharp|zig|assembly|systems programming',
'Documentation':'documentation|docs|markdown|readme|technical writing',
'Documents & PDFs':'pdf|documents?|docx|word|latex|ebooks?',
'Presentations':'presentations?|pptx|slides?|powerpoint|pitch deck',
'Writing & Publishing':'writing|writer|copywriting|blog|books?|publishing|editing|articles?',
'Education & Tutorials':'education|learn|learning|teaching|courses?|tutorials?|beginners|school|students?|lessons?|training',
'Research & Science':'research|science|scientific|papers?|physics|chemistry|academic|citations?',
'Math & Statistics':'math|mathematics|statistics|probability|algebra|calculus|statistical',
'Health & Biology':'health|medical|healthcare|clinical|biology|genomics|bioinformatics|fitness|medicine',
'Maps & Travel':'maps?|geospatial|gps|gis|travel|geocoding|location|routing',
'Business & Operations':'business|operations|enterprise|strategy|erp|inventory|supply chain|odoo',
'Product Management':'product|roadmap|requirements|product management|prd|user stories',
'Project Management':'project management|planning|jira|kanban|agile|scrum|asana|trello|linear',
'Marketing & SEO':'marketing|seo|ads|advertising|campaigns?|brand|growth|keywords',
'Social Media':'social media|instagram|tiktok|linkedin|twitter|reddit|facebook|social posts',
'Sales & CRM':'sales|crm|hubspot|salesforce|leads?|prospecting|outreach',
'E-commerce':'ecommerce|e commerce|shopify|storefront|shopping|woocommerce|cart|checkout|online store',
'Payments & Billing':'payments?|stripe|paypal|billing|invoicing|invoices?|subscriptions?',
'Finance & Accounting':'finance|financial|accounting|budget|expenses?|trading|stocks?|investing|investment|banking|tax',
'Blockchain & Web3':'blockchain|ethereum|crypto|web3|solidity|bitcoin|solana|defi',
'Communication':'email|slack|discord|telegram|messaging|whatsapp|notifications?|chat|gmail',
'Careers & Recruiting':'resume|cv|job|career|interviews?|recruiting|hiring|recruitment',
'Legal & Policy':'legal|contracts?|law|regulation|policy|policies|gdpr|license'
}
const categories=['All categories',...Object.keys(topicsByCategory)]
const categoryRules=Object.values(topicsByCategory).map(x=>new RegExp('(?:^| )(?:'+x+')(?: |$)'))
const classified=new WeakMap()
function resourceCategories(d){
 if(classified.has(d))return classified.get(d)
 const plain=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,' ')
 const title=plain([d.name,d.slug,...(d.topics||[])].join(' '))
 const detail=plain(d.t===2?d.desc||'':d.summary||'')
 const ids=[...new Set(d.categoryIds||[])]
 for(const text of [title,detail])for(const [i,re] of categoryRules.entries())if(re.test(text)&&!ids.includes(i+1))ids.push(i+1)
 if(!ids.length)ids.push(d.c||6)
 classified.set(d,ids)
 return ids
}
function categoryNames(d){return resourceCategories(d).map(i=>categories[i]).join(', ')}
const topicGroups=[
 ['AI & automation',[7,2,8,9,10,11,12,13,40]],
 ['Apps & websites',[1,14,15,16,17,18,41,21]],
 ['Design & media',[3,20,19,22,23,24]],
 ['Programming',[6,42,43,44,45,36,38,39,46]],
 ['Data & analytics',[4,25,26,27,28,52]],
 ['Infrastructure & security',[29,30,31,32,33,34,35,37]],
 ['Work & communication',[5,47,48,49,56,57,65,66]],
 ['Business & commerce',[55,58,59,60,61,62,63,64,67]],
 ['Learning & research',[50,51,53,54]]
]
function jumpCatalog(){
 $('catalogResults').focus({preventScroll:true})
 $('catalogResults').scrollIntoView({block:'start'})
}
function setupTopicSearch(index){
 const field=$('topicSearch'),group=$('topicGroup'),status=$('topicStatus')
 const groups=[...index.querySelectorAll('.topicGroup')]
 const plain=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const aliases={1:'websites',2:'ai ml',7:'ai assistants',18:'game dev videogames',19:'3d modeling',21:'screen readers',34:'cyber security',43:'js ts node',61:'online shopping ecommerce store'}
 const names=categories.map((name,i)=>plain([name,topicsByCategory[name],aliases[i]].join(' ')))
 topicGroups.forEach(([name],i)=>group.add(new Option(name,i)))
 let recent=[]
 try{
 const ids=JSON.parse(localStorage.getItem('skillon.recentCategories')||'[]')
 if(Array.isArray(ids))recent=ids.filter(i=>Number.isInteger(i)&&i>0&&i<categories.length).slice(0,3)
 }catch{}
 function shortcuts(){
 const row=$('recentTopics')
 row.replaceChildren()
 if(recent.length)row.append('Recent')
 for(const i of recent){
 const b=document.createElement('button')
 b.textContent=categories[i]
 b.onclick=()=>index.querySelector('[data-topic="'+i+'"]').click()
 row.append(b)
 }
 }
 function filterTopics(){
 const query=plain(field.value),parts=query.split(' ')
 const filtering=!!field.value.trim()||group.value!==''
 let count=0
 groups.forEach((section,j)=>{
 const title=plain(topicGroups[j][0])
 let shown=0
 for(const b of section.querySelectorAll('[data-topic]')){
 const text=names[+b.dataset.topic]
 const matches=parts.every(w=>text.split(' ').some(t=>/^(ai|ml|ui|ux|js|ts|ar|vr|qa)$/.test(w)?t===w:t.startsWith(w)))||query===title
 b.hidden=(group.value!==''&&+group.value!==j)||!matches
 if(!b.hidden)shown++
 }
 section.hidden=!shown
 count+=shown
 })
 $('recentTopics').hidden=filtering||!recent.length
 $('clearTopics').hidden=!filtering
 status.textContent=!filtering?'':count?count+' '+(count===1?'category':'categories'):'No categories found. Try another tool or group.'
 if(filtering&&index.getBoundingClientRect().top<0)index.scrollIntoView()
 }
 function reset(){field.value='';group.value='';filterTopics()}
 field.oninput=group.onchange=filterTopics
 $('clearTopics').onclick=()=>{reset();field.focus()}
 field.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();reset()}
 if(e.key==='Enter'||e.key==='ArrowDown'){
 e.preventDefault()
 const options=[...index.querySelectorAll('.topicGroup button:not([hidden])')]
 const best=options.find(b=>plain(categories[b.dataset.topic])===plain(field.value))||options[0]
 if(best)e.key==='Enter'?best.click():best.focus()
 }
 }
 document.addEventListener('keydown',e=>{
 if(e.altKey&&e.code==='KeyC'&&!$('directory').hidden&&!document.querySelector('dialog[open]')){
 e.preventDefault();index.scrollIntoView();field.focus({preventScroll:true});field.select()
 }
 })
 shortcuts();filterTopics()
 return i=>{
 if(i){
 recent=[i,...recent.filter(x=>x!==i)].slice(0,3)
 try{localStorage.setItem('skillon.recentCategories',JSON.stringify(recent))}catch{}
 shortcuts()
 filterTopics()
 return
 }
 reset()
 }
}
function categoryPicker(rows,includeArchive=false,facets){
 const totals=[0,0,0],counts=categories.map(()=>0)
 for(const d of rows){
 const ids=resourceCategories(d)
 if(!cat||ids.includes(cat)){totals[0]++;totals[d.t]++}
 if(type&&type!==d.t)continue
 counts[0]++
 for(const id of ids)counts[id]++
 }
 if(facets){
  for(let i=0;i<3;i++)totals[i]+=facets.totals[i]
  for(let i=0;i<counts.length;i++)counts[i]+=facets.counts[i]
 }
 if(includeArchive){
 for(let i=0;i<3;i++)totals[i]+=CatalogPages.count(cat,i)
 for(let i=0;i<counts.length;i++)counts[i]+=CatalogPages.count(i,type)
 }
 const tabs=$('tabs'),index=$('filters')
 function choice(name,action){
 const b=document.createElement('button')
 b.type='button'
 b.setAttribute('aria-label',name)
 b.append(name,document.createElement('span'))
 b.onclick=action
 return b
 }
 if(!tabs.children.length){
 types.forEach((label,i)=>tabs.append(choice(label,()=>{
 type=i
 page=1
 if(searchSet&&i!==1)searchSet=null
 render()
 if(matchMedia('(max-width: 850px)').matches)jumpCatalog()
 })))
 index.innerHTML=`<div id="topicTools">
 <div class="topicHead"><h2>Categories</h2><button id="jumpResults">View results ↓</button></div>
 <div class="topicSearchBox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg><input type="search" id="topicSearch" aria-label="Find a category or tool" aria-keyshortcuts="Alt+C" title="Find a category or tool (Alt+C)" placeholder="Find a category or tool" autocomplete="off"></div>
 <select id="topicGroup" aria-label="Filter category groups"><option value="">All 9 groups</option></select>
 <div class="topicFeedback"><span id="topicStatus" role="status"></span><button id="clearTopics" hidden>Reset</button></div>
 </div><div id="recentTopics"></div>`
 $('jumpResults').onclick=jumpCatalog
 const categoryButton=i=>{
 const b=choice(categories[i],()=>{
 cat=i;page=1;selectTopic(i);render()
 if(matchMedia('(max-width: 850px)').matches||$('catalogResults').getBoundingClientRect().top < -100)jumpCatalog()
 })
 b.dataset.topic=i
 return b
 }
 index.append(categoryButton(0))
 for(const [label,ids] of topicGroups){
 const group=document.createElement('div')
 group.className='topicGroup'
 const heading=document.createElement('h3')
 heading.textContent=label
 group.append(heading,...ids.map(categoryButton))
 index.append(group)
 }
 const selectTopic=setupTopicSearch(index)
 index.resetTopics=()=>selectTopic(0)
 $('backTopics').onclick=()=>{index.scrollIntoView();$('topicSearch').focus({preventScroll:true})}
 }
 function update(b,on,count){
 b.classList.toggle('on',on)
 b.setAttribute('aria-pressed',String(on))
 b.lastElementChild.textContent=count.toLocaleString()
 }
 Array.from(tabs.children).forEach((b,i)=>update(b,i===type,totals[i]))
 for(const b of index.querySelectorAll('[data-topic]')){
 const i=+b.dataset.topic
 update(b,i===cat,counts[i])
 }
 $('activeTopic').hidden=!cat
 $('activeTopic').textContent=cat?categories[cat]+' ×':''
 $('activeTopic').onclick=()=>{cat=0;render()}
}
if(typeof module!=='undefined'&&module.exports)module.exports={categories,resourceCategories,topicsByCategory,topicGroups}
