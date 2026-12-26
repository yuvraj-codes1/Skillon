'use strict'
const ReleaseFiles=(()=>{
 const cache=new Map()
 const validRepo=s=>typeof s==='string'&&/^[-\w]+\/(?!\.{1,2}$)[\w.-]+$/.test(s)
 const segment=s=>typeof s==='string'&&s.length>0&&!/^[.]{1,2}$|[\\/\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s)
 const encode=path=>path.split('/').map(encodeURIComponent).join('/')
 function asset(repo,file){
  if(!validRepo(repo)||!segment(file?.name)||file.state!=='uploaded')return
  try{
   const u=new URL(file.browser_download_url)
   if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||
      !u.pathname.toLowerCase().startsWith('/'+repo.toLowerCase()+'/releases/download/')||
      decodeURIComponent(u.pathname.split('/').pop())!==file.name)return
   return {name:file.name,size:file.size,url:u.href}
  }catch{}
 }
 function kind(name){
  const ext=name.split('.').pop().toLowerCase()
  const platform=({apk:'Android APK',apks:'Android split APKs',xapk:'Android XAPK',aab:'Android bundle',ipa:'iOS',exe:'Windows',msi:'Windows',msix:'Windows',dmg:'macOS',pkg:'Package',deb:'Linux',rpm:'Linux',appimage:'Linux',flatpak:'Linux'})[ext]
  const adb=/(^|[^a-z])(?:adb|platform[-_ ]?tools)(?![a-z])/i.test(name)
  const os=typeof platform==='string'?platform:/windows|win32|win64|[-_.]win[-_.]/i.test(name)?'Windows':/darwin|macos|osx/i.test(name)?'macOS':/linux/i.test(name)?'Linux':''
  return [adb?'ADB tools':'',os,(!os||['zip','gz','xz','7z'].includes(ext))&&/^[a-z0-9]{1,9}$/.test(ext)?ext.toUpperCase():''].filter(Boolean).join(' · ')||'File'
 }
 function bytes(n){
  if(!Number.isFinite(n)||n<0)return ''
  for(const unit of ['B','KB','MB','GB','TB']){
   if(n<1024||unit==='TB')return Number(n.toFixed(1))+' '+unit
   n/=1024
  }
 }
 async function load(path,signal){
  const old=cache.get(path)
  if(old?.until>Date.now())return old.value
  const r=await fetch('https://api.github.com/repos/'+path,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),credentials:'omit',referrerPolicy:'no-referrer'})
  if(r.status===404&&path.endsWith('/releases/latest'))return null
  if(!r.ok)throw Error([403,429].includes(r.status)?'GitHub is limiting requests. Try again later.':r.status===404?'This public folder or repository is unavailable.':'Could not load files from GitHub.')
  const value=await r.json()
  if(cache.size>=20)cache.delete(cache.keys().next().value)
  cache.set(path,{value,until:Date.now()+300000})
  return value
 }
 function show(item){
  const repo=item?.repo
  const el=(tag,text,cls)=>{
   const node=document.createElement(tag)
   if(text)node.textContent=text
   if(cls)node.className=cls
   return node
  }
  const button=(text,click)=>{const b=el('button',text);b.type='button';b.onclick=click;return b}
  const dlg=el('dialog',null,'releaseFiles'),header=el('div',null,'rfHead'),nav=el('div',null,'rfNav'),body=el('div',null,'rfBody')
  dlg.setAttribute('aria-label','Apps and files for '+repo)
  body.setAttribute('aria-live','polite')
  const lifetime=new AbortController()
  const close=button('Close ✕',()=>dlg.close())
  header.append(el('h2','Apps & files'),close)
  const latest=button('Latest release',()=>render('latest')),versions=button('All releases',()=>render('versions')),files=button('Repo files',()=>render('files'))
  nav.append(latest,versions,files)
  dlg.append(header,el('strong',repo),el('p','Files come from the GitHub repository owner. Check the publisher and device compatibility before installing. Skillon does not scan or run downloads.'),nav,body)
  let request
  dlg.onclose=()=>{lifetime.abort();request?.abort();dlg.remove()}
  document.body.append(dlg)
  dlg.showModal()
  function row(file){
   const a=el('a',null,'rfFile'),info=el('span')
   a.href=file.url;a.target='_blank';a.rel='noopener noreferrer';a.download=file.name
   info.append(el('bdi',file.name),el('small',[kind(file.name),bytes(file.size)].filter(Boolean).join(' · ')))
   a.append(info,el('b','↓ Download'))
   // Raw text and images can open in a tab. Save small files as attachments.
   if(file.raw&&file.size<=16*1024*1024)a.onclick=async event=>{
    event.preventDefault()
    if(a.getAttribute('aria-busy')==='true')return
    a.setAttribute('aria-busy','true')
    const label=a.lastChild
    label.textContent='Saving…'
    try{
     const r=await fetch(file.raw,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([lifetime.signal,AbortSignal.timeout(30000)])})
     if(!r.ok||Number(r.headers.get('Content-Length'))>16*1024*1024)throw Error()
     const data=await r.blob()
     if(lifetime.signal.aborted)return
     const save=el('a')
     save.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
     save.download=file.name
     dlg.append(save);save.click();save.remove()
     setTimeout(()=>URL.revokeObjectURL(save.href),30000)
     label.textContent='↓ Download'
    }catch{
     a.onclick=null
     label.textContent='Open file ↗'
    }finally{a.removeAttribute('aria-busy')}
   }
   return a
  }
  function release(r){
   if(!r||r.draft)return
   const assets=(r.assets||[]).map(f=>asset(repo,f)).filter(Boolean)
   const title=[r.tag_name,r.prerelease?'Pre-release':'',r.published_at?.slice(0,10)].filter(Boolean).join(' · ')
   const list=el('div')
   list.append(el('h3',title))
   if(!assets.length)list.append(el('p','No uploaded files for this version. Try another release or Repo files.'))
   for(const f of assets)list.append(row(f))
   body.append(list)
  }
  async function render(mode,path='',page=1){
   request?.abort()
   request=new AbortController()
   const signal=request.signal
   ;[latest,versions,files].forEach((b,i)=>b.setAttribute('aria-pressed',String(['latest','versions','files'][i]===mode)))
   body.replaceChildren(el('p','Checking GitHub…'))
   dlg.scrollTop=0
   if(!validRepo(repo)){body.textContent='Repository address unavailable.';return}
   try{
    const route=mode==='latest'?'releases/latest':mode==='versions'?'releases?per_page=10&page='+page:'contents/'+encode(path)+'?ref=HEAD'
    const data=await load(repo+'/'+route,signal)
    if(signal.aborted)return
    body.replaceChildren()
    if(mode==='latest'){
     if(!data)body.append(el('p','No stable release found. Check All releases for pre-releases or browse Repo files.'))
     else release(data)
    }else if(mode==='versions'){
     if(page>1)body.append(button('← Newer releases',()=>render(mode,'',page-1)))
     if(!data.length)body.append(el('p','No releases here. You can still browse Repo files.'))
     for(const r of data)release(r)
     if(data.length===10)body.append(button('Older releases →',()=>render(mode,'',page+1)))
    }else{
     if(path)body.append(button('← Parent folder',()=>render(mode,path.split('/').slice(0,-1).join('/'))))
     body.append(el('h3','Default branch / '+path))
     const entries=data.filter(f=>segment(f.name)&&['file','dir'].includes(f.type)&&!f.submodule_git_url)
     const rank=f=>/\.(apk|apks|exe|zip|dmg|msi|appimage|deb|rpm|7z)$/i.test(f.name)?0:f.type==='dir'?1:2
     for(const f of entries.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name))){
      const full=path?path+'/'+f.name:f.name
      if(f.type==='dir'){
       const folder=button(f.name+' /',()=>render(mode,full))
       folder.className='rfFolder';body.append(folder)
      }else body.append(row({name:f.name,size:f.size,raw:'https://raw.githubusercontent.com/'+repo+'/HEAD/'+encode(full),url:'https://github.com/'+repo+'/raw/HEAD/'+encode(full)+'?download=1'}))
     }
     if(!entries.length)body.append(el('p','No files here.'))
     if(data.length>=1000)body.append(el('p','Showing the first 1,000 entries. Use Download ZIP for the full repository.'))
    }
   }catch(e){
    if(signal.aborted)return
    body.replaceChildren(el('p',e.message?.startsWith('GitHub is')||e.message?.startsWith('This public')?e.message:'Files could not be loaded. Check your connection and try again.'),button('Retry',()=>render(mode,path,page)))
   }
  }
  render('latest')
 }
 return {show,asset,kind,bytes,validRepo}
})()
if(typeof module!=='undefined')module.exports=ReleaseFiles
