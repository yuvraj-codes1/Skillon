'use strict'
const fs=require('node:fs')
const path=require('node:path')
const routes=['community.js','feed.js','topic.js','refresh/[batch].js']
function checkRoutes(base='api'){
 for(const name of routes){
  const file=path.join(base,name)
  if(!fs.existsSync(file)||!fs.readFileSync(file,'utf8').trim())throw Error('Missing API route: '+name)
 }
}
function checkFiles(dirs,env=process.env){
 const keys=['GITHUB_CLIENT_SECRET','GITHUB_REPO_TOKEN','CRON_SECRET','UPSTASH_REDIS_REST_TOKEN','KV_REST_API_TOKEN','UPSTASH_REDIS_REST_URL','KV_REST_API_URL']
 const secrets=keys.map(key=>env[key]).filter(value=>value&&value.length>=12)
 for(const dir of dirs)for(const name of fs.readdirSync(dir,{recursive:true})){
  const file=path.join(dir,name)
  if(!fs.statSync(file).isFile())continue
  const bytes=fs.readFileSync(file)
  if(/^(?:\.env(?:\..*)?|.*\.(?:pem|key|p12|pfx))$/i.test(path.basename(file))||
     secrets.some(value=>bytes.includes(value))||
     /(?:gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{40,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/.test(bytes.toString('latin1'))){
   throw Error('Possible private credential in '+file+'; build stopped.')
  }
 }
}
module.exports={checkRoutes,checkFiles}
