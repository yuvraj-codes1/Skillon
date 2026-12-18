const tls=require('node:tls')
const host=new URL(process.argv[2]||process.env.SITE_URL||'https://localhost').hostname
if(host==='localhost')throw Error('Usage: node check-tls.cjs https://your-site.example')
function check(hybrid){
 return new Promise(resolve=>{
 const opts={host,servername:host,port:443,rejectUnauthorized:true,minVersion:hybrid?'TLSv1.3':'TLSv1.2',ALPNProtocols:['h2','http/1.1']}
 if(hybrid)opts.ecdhCurve='X25519MLKEM768'
 const s=tls.connect(opts,()=>{
 const cert=s.getPeerX509Certificate(),pk=cert.publicKey
 const curve=pk.asymmetricKeyDetails?.namedCurve
 console.log(host,s.getProtocol(),hybrid?'X25519MLKEM768 only':'normal negotiation',pk.asymmetricKeyType,curve||pk.asymmetricKeyDetails?.modulusLength,'expires',cert.validTo)
 if(curve!=='secp384r1'){console.warn('Leaf public key is not P-384 on this connection.');process.exitCode=2}
 s.end();resolve()
 })
 s.setTimeout(12000,()=>s.destroy(Error('TLS timeout')))
 s.on('error',e=>{console.error(e.message);process.exitCode=1;resolve()})
 })
}
;(async()=>{await check(false);await check(true)})().catch(e=>{console.error('Hybrid probe unavailable. Use Node 24+ with OpenSSL 3.5+.',e.message);process.exitCode=1})
