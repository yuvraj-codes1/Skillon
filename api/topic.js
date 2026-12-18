const {topics,topicPage,page,publicSite}=require('../lib/site.cjs')
module.exports=(req,res)=>{
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 const t=topics.find(t=>t.path==='/categories/'+req.query.slug)
 res.setHeader('Content-Type','text/html; charset=utf-8')
 if(!t)return res.status(404).send(page('/404','Category not found','This category does not exist.','<a href="/categories">Browse the category directory</a>',true))
 res.setHeader('Cache-Control','public, s-maxage=3600, stale-while-revalidate=86400')
 if(!publicSite)res.setHeader('X-Robots-Tag','noindex')
 return res.status(200).send(topicPage(t))
}
