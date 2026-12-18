'use strict'
const fs=require('node:fs')
const {head,topicPage,base,publicSite,topics,footer,directory,page}=require('./lib/site.cjs')
const {privacy,dpdp,contactPage}=require('./lib/notices.cjs')
const out='dist/'
fs.cpSync('public',out,{recursive:true})
function save(path,text){fs.writeFileSync(out+path,text)}
const pages=[
 ['categories','Browse GitHub categories','Explore 67 categories of AI skills and GitHub repositories, from game development and web design to data analysis and automation.','<p>Choose a category to compare agent skills and repositories. Open the live catalog for filters, ratings and more results.</p><div class="topicLinks">'+directory+'</div>'],
 ['privacy','Privacy policy','How Skillon handles browser settings, project files, GitHub login, analytics, ratings, retention and your privacy choices.',privacy],
 ['dpdp','India DPDP notice','How to contact Skillon about access, correction, erasure, nomination, consent withdrawal and grievances under India’s DPDP framework.',dpdp],
 ['contact','Contact Skillon','Get help with Skillon, correct a listing, or send a privacy request or grievance to the site operator.',contactPage],
 ['404','Page not found','The requested Skillon page could not be found.','<p>Try searching the <a href="/">catalog</a> or browsing <a href="/categories">all categories</a>.</p>',true]
]
for(const [slug,title,desc,body,hide] of pages)save(slug+'.html',page('/'+slug,title,desc,body,hide))
const links=topics.filter(x=>[1,2,7,18,25,42,40,34].includes(x.id)).map(t=>'<a href="'+t.path+'">'+t.name.replaceAll('&','&amp;')+'</a>').join('')
const guides='<div id="browseGuides"><h2>GitHub projects and AI agent skills by topic</h2><p>Browse open-source tools, read instructions, compare community ratings and build a stack for Claude Code, Codex or Gemini CLI. In Studio, describe an idea or inspect project files locally to match tools to your next task.</p><div class="topicLinks">'+links+'<a href="/categories">All '+topics.length+' categories</a></div><img src="/cover.webp" width="600" height="315" loading="lazy" decoding="async" alt="Skillon catalog for finding GitHub projects and agent skills"></div>'
const html=fs.readFileSync('public/index.html','utf8')
 .replace('<meta charset="utf-8">','<meta charset="utf-8"><link rel="preload" href="/catalog.json" as="fetch" crossorigin>')
 .replace(/<title>[^<]+<\/title>/,()=>head('/','Skillon | GitHub repositories and AI agent skills','Find GitHub repositories and agent skills for Claude Code, Codex and Gemini CLI. Search by task, inspect project files and compare tools in Skillon Studio.'))
 .replace('<svg id="land"','<svg aria-hidden="true" id="land"')
 .replace('<svg width="36"','<svg aria-hidden="true" width="36"')
 .replace('<svg width="23"','<svg aria-hidden="true" width="23"')
 .replace('What do you want to build?','Find GitHub skills and tools')
 .replace('Next page →</button></div></div></main>',()=> 'Next page →</button></div></div>'+guides+'</main>'+footer)
 .replace("location.assign('/api/community?action=begin')","if(confirm('Sign in with GitHub? Skillon uses your username and ID for ratings, follows and published stacks. Your username appears on public stacks. Continue only if you are 18 or older and agree to this use. See Privacy policy and India DPDP notice below.'))location.assign('/api/community?action=begin')")
 .replace('data=result.rows;updateFolders();','data=result.rows;updateFolders();queueMicrotask(openDeepLink);')
 .replace('let feedVersion=0',String.raw`let deepOpened=false
 function openDeepLink(){
 if(deepOpened)return
 deepOpened=true
 const args=new URLSearchParams(location.search),topic=Number(args.get('topic')),key=args.get('resource')
 if(Number.isInteger(topic)&&topic>0&&topic<categories.length){cat=topic;render();jumpCatalog()}
 if(key){const index=data.findIndex(d=>d.key===key);if(index>=0)openItem(index)}
 }
 let feedVersion=0`)
let asset=0
const secured=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,source)=>{
 const name='app-'+(++asset)+'.js'
 save(name,source)
 return '<script src="/'+name+'"></script>'
})
if(asset!==2||/\son\w+="/.test(secured))throw Error('Unexpected inline script or handler')
save('index.html',secured)
save('studio.js',fs.readFileSync('public/studio.js','utf8').replace("local('autoGithub',true)","local('autoGithubConsentV1',false)").replace("keep('autoGithub',autoGithub)","keep('autoGithubConsentV1',autoGithub)").replaceAll('<h1>','<h2 class="studioHeading">').replaceAll('</h1>','</h2>'))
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
for(const topic of topics)save(topic.path.slice(1)+'.html',topicPage(topic))

