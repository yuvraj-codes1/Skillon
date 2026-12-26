'use strict'
const fs=require('node:fs')
const {head,topicPage,base,publicSite,topics,footer,page}=require('./lib/site.cjs')
const {privacy,dpdp,contactPage}=require('./lib/notices.cjs')
const out='dist/'
fs.cpSync('public',out,{recursive:true})
function save(path,text){fs.writeFileSync(out+path,text)}
const answers=require('./lib/answers.cjs')
const guidesData=[...require('./lib/guides.cjs'),...answers.pages]
const guideLinks='<h2>Practical guides</h2><div class="topicLinks">'+guidesData.map(([slug,title])=>'<a href="/'+slug+'">'+title+'</a>').join('')+'</div>'
// Category HTML is served by the API project. All pages load this same frontend asset.
const ga=publicSite&&/^G-[A-Z0-9]+$/.test(process.env.GA_MEASUREMENT_ID)?process.env.GA_MEASUREMENT_ID:''
save('launch.js',fs.readFileSync('public/launch.js','utf8').replace('/*GA_DEFAULT*/',JSON.stringify(ga)+' || '))
const {topicGroups}=require('./public/categories.js')
const examples=[
 'Connect a coding agent to a tool with MCP, build a retrieval pipeline for a document library or automate a recurring task.',
 'Choose a frontend framework for a website, a backend API for a mobile app or a game engine for a multiplayer prototype.',
 'Compare UI design workflows, 3D animation tools, image editors and audio processing libraries.',
 'Find Python packages, JavaScript and TypeScript projects, testing tools and code review skills for your development workflow.',
 'Move CSV data into a database, check a spreadsheet or build a dashboard with charts.',
 'Deploy a container, automate a CI/CD pipeline, monitor an API or manage access to an application.',
 'Turn meeting notes into a project plan, extract text from a PDF or prepare a slide deck.',
 'Explore ecommerce projects, payment integrations, marketing automation and technical SEO tools.',
 'Study an algorithm, prepare a lesson or reproduce a statistical analysis with open-source tools.'
]
const grouped=topicGroups.map(([label,ids],i)=>'<h2>'+label.replaceAll('&','&amp;')+'</h2><p>'+examples[i]+'</p><div class="topicLinks">'+ids.map(id=>topics[id-1]).map(t=>'<a href="'+t.path+'">'+t.name.replaceAll('&','&amp;')+'</a>').join('')+'</div>').join('')
const resources=require('./lib/resources.cjs')
fs.mkdirSync(out+'resources',{recursive:true})
save('guide-links.js','window.resourceLinks='+JSON.stringify(resources.paths))
const pages=[...resources.pages,
 ...guidesData.map(([slug,title,desc,body])=>[slug,title,desc,body+guideLinks]),
 ['categories','Browse GitHub categories','Explore 67 categories of AI skills and GitHub repositories, from game development and web design to data analysis and automation.','<p>Choose a category to compare agent skills and repositories. Open the live catalog for filters, ratings and more results.</p>'+grouped+guideLinks],
 ['privacy','Privacy policy','How Skillon handles browser settings, project files, GitHub login, analytics, ratings, retention and your privacy choices.',privacy],
 ['dpdp','India DPDP notice','How to contact Skillon about access, correction, erasure, nomination, consent withdrawal and grievances under India’s DPDP framework.',dpdp],
 ['contact','Contact Skillon','Get help with Skillon, correct a listing, or send a privacy request or grievance to the site operator.',contactPage],
 ['404','Page not found','The requested Skillon page could not be found.','<p>Try searching the <a href="/">catalog</a> or browsing <a href="/categories">all categories</a>.</p>',true]
]
for(const [slug,title,desc,body,hide] of pages)save(slug+'.html',page('/'+slug,title,desc,body,hide))
const links=topics.filter(x=>[1,2,7,18,25,42,40,34].includes(x.id)).map(t=>'<a href="'+t.path+'">'+t.name.replaceAll('&','&amp;')+'</a>').join('')
const guides='<div id="browseGuides"><a href="/resource-library">Browse 100 resource guides →</a>'+answers.intro+'<h2>GitHub projects and AI agent skills by topic</h2><p>Browse open-source tools, read instructions, compare community ratings and build a stack for Claude Code, Codex or Gemini CLI. In Studio, describe an idea or inspect project files locally to match tools to your next task.</p><div class="topicLinks">'+links+'<a href="/categories">All '+topics.length+' categories</a></div>'+guideLinks+'<img src="/cover.webp" width="600" height="315" loading="lazy" decoding="async" alt="Skillon catalog for finding GitHub projects and agent skills"></div>'
// Compute the static topic index once per build instead of on every visitor's device.
const {resourceCategories}=require('./public/categories.js')
const catalog=JSON.parse(fs.readFileSync('public/catalog.json','utf8'))
const starter=require('./public/solution-tools.json')
catalog.rows.push(...starter)
catalog.topicIndex=catalog.rows.map(resourceCategories)
const catalogBytes=JSON.stringify(catalog)
const catalogURL='/catalog.json?v='+require('node:crypto').createHash('sha256').update(catalogBytes).digest('hex').slice(0,16)
save('catalog.json',catalogBytes)
save('hosted.js',fs.readFileSync('public/hosted.js','utf8').replace("fetch('/catalog.json'","fetch('"+catalogURL+"'"))
const initial=catalog.rows.slice().sort((a,b)=>(b.stars||0)-(a.stars||0)).slice(0,48)
const html=fs.readFileSync('public/index.html','utf8')
 .replace(/let data=\[.*?\],mode=false/,()=> 'let data='+JSON.stringify(initial.concat(starter.filter(d=>!initial.includes(d)))).replaceAll('<','\\u003c')+',mode=false')
 .replace('<meta charset="utf-8">','<meta charset="utf-8"><link rel="preload" href="'+catalogURL+'" as="fetch" crossorigin>')
 .replace(/<title>[^<]+<\/title>/,()=>head('/','GitHub Repository & AI Agent Skill Finder | Skillon','Find GitHub repositories and AI agent skills for free. Search by task, compare GitHub stars, read SKILL.md and use Studio for project-specific recommendations.'))
 .replace('<svg id="land"','<svg aria-hidden="true" id="land"')
 .replace('<svg width="36"','<svg aria-hidden="true" width="36"')
 .replace('<svg width="23"','<svg aria-hidden="true" width="23"')
 .replace('What do you want to build?','Find GitHub repositories and AI agent skills')
 .replace('Describe your idea in Studio or search the catalog directly.','Search public GitHub projects and AI agent skills for free. Browse by category and GitHub stars, or describe your project in Studio for task-specific recommendations.')
 .replace('Next page →</button></div></div></main>',()=> 'Next page →</button></div></div>'+guides+'</main>'+footer)
 .replace("location.assign('/api/community?action=begin')","if(confirm('Sign in with GitHub? Skillon uses your username and ID for ratings, follows and published stacks. Your username appears on public stacks. Continue only if you are 18 or older and agree to this use. See Privacy policy and India DPDP notice below.'))location.assign('/api/community?action=begin')")
let asset=0
const secured=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,source)=>{
 const name='app-'+(++asset)+'.js'
 save(name,source)
 return '<script src="/'+name+'"></script>'
})
if(asset!==2||/\son\w+="/.test(secured))throw Error('Unexpected inline script or handler')
save('index.html',secured)
// Keep the worker's token normalization identical to Studio without loading the UI.
const studio=fs.readFileSync('public/studio.js','utf8')
const language=studio.slice(studio.indexOf('const stop=new Set('),studio.indexOf('const families='))
if(!language.includes('function tokens('))throw Error('Missing Studio token definitions')
save('catalog-language.js',language+studio.slice(studio.indexOf('const families='),studio.indexOf('let indexed,docs'))+studio.slice(studio.indexOf('function interpret('),studio.indexOf('function recommend(')))
save('studio.js',fs.readFileSync('public/studio.js','utf8').replace("local('autoGithub',true)","local('autoGithubConsentV1',local('autoGithub',true))").replace("keep('autoGithub',autoGithub)","keep('autoGithubConsentV1',autoGithub)").replaceAll('<h1>','<h2 class="studioHeading">').replaceAll('</h1>','</h2>'))
fs.appendFileSync(out+'studio.css','\n#panel .studioHeading{font-size:clamp(30px,4vw,48px);margin:0 0 12px;line-height:1.12;letter-spacing:-1.3px}\n')
const paths=['/',...pages.filter(x=>!x[4]).map(x=>'/'+x[0]),...topics.map(t=>t.path)]
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>'<url><loc>'+base+p+'</loc></url>').join('\n')+'\n</urlset>')
save('robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\n'+(publicSite?'Sitemap: '+base+'/sitemap.xml\n':''))
if(!publicSite)console.warn('Preview mode: indexing disabled. Configure SITE_URL, SITE_OPERATOR and PRIVACY_EMAIL in production.')
console.log('Rendered',pages.length+1,'pages and',topics.length,'static category routes')
const owner=process.env.VERCEL_GIT_REPO_OWNER,project=process.env.VERCEL_GIT_REPO_SLUG
const repository=process.env.DISCOVERY_REPO||(owner&&project?owner+'/'+project:'')
if(/^[\w-]+\/[\w.-]+$/.test(repository)){
 save('index.html',secured.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="skillon-archive" content="'+repository+'">'))
}

fs.mkdirSync(out+'categories',{recursive:true})
for(const topic of topics)save(topic.path.slice(1)+'.html',topicPage(topic,resources.paths))


// Fail the build if a published page loses its metadata or becomes orphaned.
const titles=new Set(),descriptions=new Set(),pageLinks=new Map()
for(const path of paths){
 const html=fs.readFileSync(out+(path==='/'?'index':path.slice(1))+'.html','utf8')
 const rawHead=html.match(/^<!doctype html>\s*<html\b[^>]*>\s*<head>([\s\S]*?)<\/head>\s*<body\b/i)?.[1]
 if(!rawHead||!/<\/body>\s*<\/html>\s*$/i.test(html))throw Error('Missing explicit document structure for '+path)
 if(path==='/'&&process.env.GOOGLE_SITE_VERIFICATION){
  const tag='<meta name="google-site-verification" content="'+process.env.GOOGLE_SITE_VERIFICATION+'">'
  if(!rawHead.includes(tag)||html.split('name="google-site-verification"').length!==2)throw Error('Expected exactly one Google verification tag inside the homepage head')
 }
 const title=html.match(/<title>([^<]+)<\/title>/)?.[1]
 const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1]
 if(!title||!desc||titles.has(title)||descriptions.has(desc)||
    (html.match(/<h1\b/g)||[]).length!==1||!html.includes('rel="canonical" href="'+base+path+'"')||
    !html.includes('name="robots" content="'+(publicSite?'index,':'noindex,')))throw Error('Invalid search metadata for '+path)
 titles.add(title)
 descriptions.add(desc)
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
 if(!graph['@graph'].some(x=>x['@id']===base+path+'#page'))throw Error('Missing structured data for '+path)
 pageLinks.set(path,[...html.matchAll(/<a\b[^>]* href="(\/[^"?#]*)/g)].map(m=>m[1]))
}
const reachable=new Set(['/'])
for(const path of reachable)for(const link of pageLinks.get(path)||[])if(pageLinks.has(link))reachable.add(link)
if(reachable.size!==paths.length)throw Error('Unlinked sitemap pages: '+paths.filter(p=>!reachable.has(p)).join(', '))
console.log('Verified metadata and internal links for',paths.length,'pages')
