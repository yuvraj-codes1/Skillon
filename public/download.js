'use strict'
// Build a standard, uncompressed UTF-8 ZIP in memory. No third-party scripts or upload.
const skillDownloads=(()=>{
 const encoder=new TextEncoder()
 const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
  return n
 })
 function archive(files){
  const chunks=[],directory=[]
  let offset=0
  for(const {path,bytes} of files){
   const name=encoder.encode(path)
   let crc=-1
   for(const byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255]
   const header=new DataView(new ArrayBuffer(30))
   header.setUint32(0,0x04034b50,true)
   header.setUint16(4,20,true)
   header.setUint16(6,0x800,true)
   header.setUint16(12,33,true)
   header.setUint32(14,~crc,true)
   header.setUint32(18,bytes.length,true)
   header.setUint32(22,bytes.length,true)
   header.setUint16(26,name.length,true)
   const entry=new DataView(new ArrayBuffer(46))
   entry.setUint32(0,0x02014b50,true)
   entry.setUint16(4,20,true)
   new Uint8Array(entry.buffer,6).set(new Uint8Array(header.buffer,4))
   entry.setUint32(42,offset,true)
   chunks.push(header,name,bytes)
   directory.push(entry,name)
   offset+=30+name.length+bytes.length
  }
  const end=new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,files.length,true)
  end.setUint16(10,files.length,true)
  end.setUint32(12,directory.reduce((n,x)=>n+x.byteLength,0),true)
  end.setUint32(16,offset,true)
  return new Blob([...chunks,...directory,end],{type:'application/zip'})
 }
 function save(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 function safe(path){
  return path.length<=500&&path.split('/').every(x=>x&&!/[. ]$|[\x00-\x1f\\:*?"<>|]|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x))
 }
 async function download(items,button,markdown=false,install=false){
  const label=button.textContent
  const status=button.closest('dialog')?.querySelector('[role=status]')||($('studio').hidden?$('notice'):$('message'))
  button.disabled=true
  button.textContent='Preparing…'
  status.textContent=''
  const ctrl=new AbortController()
  const timer=setTimeout(()=>ctrl.abort(),90000)
  try{
   if(!items.length)throw Error('Choose a skill first.')
   const trees=new Map(),paths=new Set(),jobs=[]
   let size=0
   async function load(url){
    const r=await fetch(url,{signal:ctrl.signal,credentials:'omit'})
    if(!r.ok)throw Error([403,429].includes(r.status)?'GitHub request limit reached. Try later.':'GitHub returned '+r.status+'. Check the source or retry.')
    return r
   }
   for(const d of items){
    if(!d||d.t!==1||!/^[-\w]+\/[\w.-]+$/.test(d.repo)||!/^[a-f0-9]{40}$/i.test(d.rev)||!safe(d.slug)||d.slug.includes('/'))throw Error('Invalid skill source.')
    const prefix=d.prefix||''
    if(prefix&&(!prefix.endsWith('/')||!safe(prefix.slice(0,-1))))throw Error('Invalid skill folder.')
    const source=d.repo+'/'+d.rev
    let files=[{path:prefix+'SKILL.md',mode:'100644'}]
    if(!markdown){
     if(!trees.has(source)){
      const tree=await (await load('https://api.github.com/repos/'+d.repo+'/git/trees/'+d.rev+'?recursive=1')).json()
      if(tree.truncated||!Array.isArray(tree.tree))throw Error('GitHub returned an incomplete folder.')
      trees.set(source,tree.tree)
     }
     files=trees.get(source).filter(f=>f.type!=='tree'&&f.path.startsWith(prefix))
     if(!files.some(f=>f.path===prefix+'SKILL.md'))throw Error('SKILL.md was missing at this revision.')
    }
    for(const f of files){
     const path=d.slug+'/'+f.path.slice(prefix.length),id=path.normalize('NFC').toLowerCase()
     if(!safe(path)||paths.has(id)||!['100644','100755'].includes(f.mode))throw Error('The folder contains an unsafe path, duplicate name or link.')
     paths.add(id)
     size+=f.size||0
     if(size>30000000||jobs.length>=180)throw Error('The selection exceeds 180 files or 30 MB.')
     jobs.push({path,size:f.size,url:'https://raw.githubusercontent.com/'+source+'/'+f.path.split('/').map(encodeURIComponent).join('/')})
    }
   }
   let next=0,done=0,total=0
   async function worker(){
    while(next<jobs.length){
     const job=jobs[next++]
     job.bytes=new Uint8Array(await (await load(job.url)).arrayBuffer())
     total+=job.bytes.length
     if(total>30000000||job.size!=null&&job.size!==job.bytes.length)throw Error('File size check failed.')
     button.textContent=++done+' / '+jobs.length
    }
   }
   await Promise.all(Array.from({length:Math.min(5,jobs.length)},worker))
   if(!skillSafety.accept(jobs,install?'Install':'Download')){
    status.textContent='Cancelled after safety review.'
    return false
   }
   if(install)return true
   const name=markdown?'SKILL.md':items.length===1?items[0].slug+'.zip':'Skillon-stack.zip'
   save(markdown?new Blob([jobs[0].bytes],{type:'text/markdown'}):archive(jobs),name)
   status.textContent='Download requested · '+name
  }catch(e){
   const reason=ctrl.signal.aborted?'Download timed out.':e.message
   ctrl.abort()
   status.textContent=reason+(markdown?'':' Try SKILL.md only in View skill.')
   if(!install&&!markdown&&items.length===1&&items[0]){
    const fallback=document.createElement('button')
    fallback.textContent='Download SKILL.md only'
    fallback.onclick=()=>download(items,fallback,true)
    status.append(' ',fallback)
   }
  }finally{
   clearTimeout(timer)
   button.disabled=false
   button.textContent=label
  }
 }
 return {download,check:async d=>download([d],document.createElement('button'),false,true)}
})()

// Hand the default branch archive to the browser's download manager. Keeping
// the response in a separate frame also keeps error pages out of the reader.
function downloadResource(item,button){
 if(item?.t===1)return skillDownloads.download([item],button)
 const status=button.closest('#reader')?$('downloadStatus'):$('studio').hidden?$('notice'):$('message')
 if(item?.t!==2||!/^[-\w]+\/[\w.-]+$/.test(item.repo)||/^\.{1,2}$/.test(item.repo.split('/')[1])){
  status.textContent='This repository address is unavailable.'
  return
 }
 const frame=document.createElement('iframe')
 frame.hidden=true
 frame.title='Repository ZIP download'
 frame.referrerPolicy='no-referrer'
 frame.src='https://codeload.github.com/'+item.repo+'/zip/HEAD'
 const label=button.textContent
 const notice='ZIP requested for '+item.repo+'. Check your browser downloads.'
 status.textContent=notice
 button.textContent='Requesting ZIP…'
 button.disabled=true
 frame.onload=()=>{
  if(status.textContent===notice)status.textContent='No ZIP received for '+item.repo+'. Check that the repository is public and has files, then retry.'
  frame.remove()
 }
 document.body.append(frame)
 setTimeout(()=>{button.textContent=label;button.disabled=false},2200)
 setTimeout(()=>frame.remove(),600000)
}
