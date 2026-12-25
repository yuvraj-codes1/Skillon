'use strict'
const {categories,resourceCategories}=require('../public/categories.js')
const env=process.env
const base=new URL(env.SITE_URL||'https://'+(env.VERCEL_PROJECT_PRODUCTION_URL||'localhost')).origin
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const operator=env.SITE_OPERATOR||'Skillon'
const email=env.PRIVACY_EMAIL||''
const configured=!!(env.SITE_OPERATOR&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
const publicSite=configured&&base!=='https://localhost'&&base.startsWith('https://')&&(!env.VERCEL_ENV||env.VERCEL_ENV==='production')
const slug=name=>name.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const topics=categories.slice(1).map((name,i)=>({id:i+1,name,path:'/categories/'+slug(name)}))
function head(path,title,desc,hidden=false){
 const canonical=base+path
 const graph=[{'@type':'Organization','@id':base+'/#organization',name:operator,url:base,logo:base+'/icon.png'},{'@type':'WebSite','@id':base+'/#website',name:'Skillon',url:base+'/',description:'Free GitHub repository and AI agent skill finder with category search, source readers and project-specific Studio suggestions.',inLanguage:'en',publisher:{'@id':base+'/#organization'}}]
 if(path!=='/'&&!hidden)graph.push({'@type':'BreadcrumbList',itemListElement:[['Home','/'],...(path.startsWith('/categories/')?[['Categories','/categories']]:[]),[title.split(' | ')[0],path]].map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:base+url}))})
 if(!hidden)graph.push({'@type':path.startsWith('/categories')?'CollectionPage':path==='/contact'?'ContactPage':'WebPage','@id':canonical+'#page',url:canonical,name:title,description:desc,inLanguage:'en',isPartOf:{'@id':base+'/#website'}})
 const json=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')
 return '<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="'+(hidden||!publicSite?'noindex,follow':'index,follow,max-image-preview:large')+'">'+
 (hidden?'':'<link rel="canonical" href="'+esc(canonical)+'">')+
 '<link rel="icon" href="/icon.png"><link rel="stylesheet" href="/launch.css"><meta property="og:type" content="website"><meta property="og:site_name" content="Skillon"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(canonical)+'"><meta property="og:image" content="'+esc(base)+'/share.png"><meta property="og:image:alt" content="Skillon — Discover GitHub projects and AI agent skills"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'+
 (path==='/'&&env.GOOGLE_SITE_VERIFICATION?'<meta name="google-site-verification" content="'+esc(env.GOOGLE_SITE_VERIFICATION)+'">':'')+
 '<script type="application/ld+json">'+json+'</script><script defer src="/launch.js" data-ga="'+(publicSite&&/^G-[A-Z0-9]+$/.test(env.GA_MEASUREMENT_ID)?env.GA_MEASUREMENT_ID:'')+'"></script>'
}
const footer='<footer id="siteFoot"><a href="/">Skillon</a><a href="/categories">All categories</a><a href="/answers">Questions and answers</a><a href="/privacy">Privacy policy</a><a href="/dpdp">India DPDP notice</a><a href="/contact">Contact</a><button id="choices">Privacy choices</button></footer>'
function page(path,title,desc,body,hidden=false){
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head(path,title+' | Skillon',desc,hidden)+'</head><body class="reading"><main><a class="wordmark" href="/"><img src="/icon.png" width="32" height="32" alt="">Skillon</a><nav aria-label="Breadcrumb"><a href="/">Home</a> / '+(path.startsWith('/categories/')?'<a href="/categories">Categories</a> / ':'')+esc(title)+'</nav><h1>'+esc(title)+'</h1>'+body+'</main>'+footer+'</body></html>'
}
const directory=topics.map(t=>'<a href="'+t.path+'">'+esc(t.name)+'</a>').join('')
const topicRules=Object.values(require('../public/categories.js').topicsByCategory).map(rule=>new RegExp('(?:^| )(?:'+rule+')(?: |$)'))
const plain=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ')
const editorial=require('./topic-editorial.cjs')
function topicPage(t,resourcePaths={}){
 const seen=new Set()
 const rule=topicRules[t.id-1]
 const related=new Map()
 const items=require('../public/catalog.json').rows.filter(d=>resourceCategories(d).includes(t.id)).map(d=>{
  const title=plain([d.name,d.slug].join(' '))
  const score=Number(rule.test(title))*6+Number(rule.test(plain((d.topics||[]).join(' '))))*3+Number(rule.test(plain(d.summary||d.desc||'')))*2+Math.log10(1+(d.stars||0))*.45
  return {d,score}
 }).sort((a,b)=>b.score-a.score).map(x=>x.d)
 function list(type){
 const selected=[]
 for(const d of items){
 if(d.t!==type)continue
 const key=(d.slug||d.repo).toLowerCase()
 if(seen.has(key))continue
 seen.add(key);selected.push(d)
 for(const id of resourceCategories(d))if(id!==t.id&&topics[id-1])related.set(id,1+(related.get(id)||0))
 if(selected.length===8)break
 }
 return selected.length?'<h2>'+(type===1?'AI agent skills':'GitHub repositories')+'</h2><ul class="resources">'+selected.map(d=>'<li><a href="/?resource='+encodeURIComponent(d.key)+'">'+esc(d.name)+'</a> <small>'+esc(d.repo)+'</small><p>'+esc(d.summary||d.desc)+'</p>'+(Object.hasOwn(resourcePaths,d.key)?'<a href="'+esc(resourcePaths[d.key])+'">Read the resource guide</a>':'')+'</li>').join('')+'</ul>':''
 }
 const lists=list(1)+list(2)
 const links=[...related].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([id])=>topics[id-1]).map(x=>'<a href="'+x.path+'">'+esc(x.name)+'</a>').join('')
 const sample=items.find(d=>d.t===2&&d.repo.length<42)
 const desc=editorial[t.name]?.description||'Find '+t.name+' skills and GitHub repositories'+(sample?' including '+sample.repo:'')+'. Read instructions, compare tools and download ZIP files in Skillon.'
 const advice=editorial[t.name]
 const more=advice&&topics.find(item=>item.name===advice.related)
 const guidance=advice?'<h2>How to find the right '+esc(t.name)+' resource</h2><p>'+esc(advice.help)+'</p><p>Try searching for <strong>'+esc(advice.query)+'</strong> in the catalog or describe a specific requirement in Studio.'+(more?' Compare related <a href="'+more.path+'">'+esc(more.name)+'</a> tools.':'')+'</p>':''
 return page(t.path,t.name+' skills and repositories',desc,'<p>'+esc(desc)+'</p><a class="cta" href="/?topic='+t.id+'">Browse the live catalog</a>'+guidance+lists+'<p><a href="/how-skillon-ranks-resources">How are GitHub projects ranked?</a></p><h2>Explore more</h2><div class="topicLinks">'+links+'<a href="/find-skills-for-a-project">Find skills with Studio</a><a href="/choose-github-repository">Compare repositories</a><a href="/install-ai-agent-skills">Install a skill</a></div><a href="/categories">Browse all '+topics.length+' categories</a>')
}
module.exports={head,footer,topics,base,operator,email,configured,publicSite,page,directory,topicPage,esc}
