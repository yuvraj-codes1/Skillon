const {db,safe}=require('../lib/store')
const crypto=require('node:crypto')
const rnd=()=>crypto.randomBytes(32).toString('hex')
const hash=s=>crypto.createHash('sha256').update(s).digest('base64url')
const valid=k=>typeof k==='string'&&/^[\w./-]{1,400}$/.test(k)&&!Object.hasOwn(Object.prototype,k)
const cookie=(name,s,age)=>'__Host-'+name+'='+s+'; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age='+age
const env=process.env
module.exports=safe(async(req,res)=>{
 const origin='https://'+req.headers.host
 const url=new URL(req.url,origin),params=url.searchParams,action=params.get('action')
 const deny=(msg='Invalid request')=>res.status(400).json({error:msg})
 const id=env.GITHUB_CLIENT_ID
 const callback=origin+'/api/community?action=callback'
 const sid=req.cookies?.['__Host-skillon']
 if((action==='begin'||action==='callback')&&(!id||!env.GITHUB_CLIENT_SECRET)){
  return res.status(503).json({error:'Sign-in temporarily unavailable.'})
 }
 if(action==='begin'&&req.method==='GET'){

 const state=rnd(),verifier=rnd()
 await db('SET','oauth:'+state,verifier,'EX',600)
 res.setHeader('Set-Cookie',cookie('flow',state,600))
 return res.redirect(302,'https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id:id,redirect_uri:callback,state,code_challenge:hash(verifier),code_challenge_method:'S256',scope:''}))
 }
 if(action==='callback'&&req.method==='GET'){
 const state=params.get('state')
 if(!/^[a-f0-9]{64}$/.test(state||'')||state!==req.cookies?.['__Host-flow']||!params.get('code'))return deny('Sign-in cancelled or expired.')
 const verifier=await db('GETDEL','oauth:'+state)
 if(!verifier)return deny('Expired login. Please retry.')
 const auth=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({client_id:id,client_secret:env.GITHUB_CLIENT_SECRET,code:params.get('code'),redirect_uri:callback,code_verifier:verifier})})
 const {access_token}=await auth.json()
 if(!access_token)return deny('GitHub sign-in failed. Verify the OAuth app settings.')
 const profile=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+access_token}})
 const {id:uid,login}=await profile.json()
 if(!profile.ok||!uid||!login)return deny()
 const token=rnd()
 await db('SET','session:'+hash(token),JSON.stringify({uid,login}),'EX',604800)
 res.setHeader('Set-Cookie',[cookie('flow','',0),cookie('skillon',token,604800)])
 return res.redirect(303,'/')
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-skillon']!=='community')return deny()
 const session=sid?'session:'+hash(sid):null
 const user=session?JSON.parse(await db('GET',session)):null
 if(action!=='status'&&!user)return deny('Sign in to GitHub first.')
 const key=params.get('key'),uid=user?.uid
 if(action==='logout'){
 await db('DEL',session)
 res.setHeader('Set-Cookie',cookie('skillon','',0))
 return res.json({ok:true})
 }
 if(action==='vote'){
 const n=Number(params.get('value'))
 if(!valid(key)||!Number.isInteger(n)||n<0||n>5)return deny()
 await db('EVAL',"local old=tonumber(redis.call('hget',KEYS[1],ARGV[1]) or 0); local n=tonumber(ARGV[2]); local delta=0; if old==0 and n>0 then delta=1 elseif old>0 and n==0 then delta=-1 end; if n==0 then redis.call('hdel',KEYS[1],ARGV[1]) else redis.call('hset',KEYS[1],ARGV[1],n) end; redis.call('hincrby',KEYS[2],ARGV[1],n-old); redis.call('hincrby',KEYS[3],ARGV[1],delta); return 1",3,'mine:'+uid,'sums','counts',key,n)
 }else if(action==='publish'){
 const title=params.get('title')?.trim(),keys=[...new Set(params.getAll('item'))]
 if(!title||title.length>70||!keys.length||keys.length>16||!keys.every(valid))return deny()
 const record=JSON.stringify({title,keys,login:user.login,uid,key:crypto.randomUUID()})
 await db('LPUSH','stacks',record)
 await db('LTRIM','stacks',0,199)
 }else if(action==='unpublish'){
 const rows=await db('LRANGE','stacks',0,199)
 for(const raw of rows){const x=JSON.parse(raw);if(x.key===key&&x.uid===uid)await db('LREM','stacks',1,raw)}
 }else if(action==='follow'){
 const author=params.get('author')
 if(!/^[\w-]{1,39}$/.test(author||''))return deny()
 const set='following:'+uid
 await db(await db('SISMEMBER',set,author)?'SREM':'SADD',set,author)
 }else if(action!=='status')return deny()
 const fields=a=>Object.fromEntries(Array.from({length:a.length/2},(_,i)=>[a[2*i],Number(a[2*i+1])]))
 const [s,c,m,records,following]=await Promise.all([db('HGETALL','sums'),db('HGETALL','counts'),user?db('HGETALL','mine:'+uid):[],db('LRANGE','stacks',0,199),user?db('SMEMBERS','following:'+uid):[]])
 const sums=fields(s),counts=fields(c),mine=fields(m),ratings={}
 for(const [k,count] of Object.entries(counts))if(count)ratings[k]={count,avg:sums[k]/count,mine:mine[k]||0}
 const stacks=records.map(raw=>{const {uid:owner,...x}=JSON.parse(raw);return {...x,mine:uid===owner}})
 res.json({login:user?.login,ratings,shared:true,stacks,following})
})
