(()=>{
 const $id=id=>document.getElementById(id)
 const primary=document.querySelector('link[rel="canonical"]')
 const ga=primary&&new URL(primary.href).origin===location.origin?(document.currentScript.dataset.ga|| /*GA_DEFAULT*/ ''):'',preference='skillon.analytics.v1'
 const dialog=document.createElement('dialog')
 dialog.id='privacyOptions'
 dialog.innerHTML='<h2>Privacy choices</h2><p>Essential storage keeps preferences, saved lists and sign-in working.</p>'+(ga?'<p>Allow Google Analytics to count page views and collect browser and device information? Choose Allow only if you are at least 18. You can change this later.</p><button data-consent="no">Decline</button> <button data-consent="yes">Allow analytics</button>':'<p>Optional analytics is off on this site.</p>')+'<p><a href="/privacy">Read the privacy policy</a> · <a href="/dpdp">India DPDP notice</a> · <a href="/contact?topic=delete">Request account deletion</a></p><button id="eraseLocal">Clear local Skillon data</button> <button id="closePrivacy">Close</button>'
 document.body.append(dialog)
 $id('choices').onclick=()=>dialog.showModal()
 $id('closePrivacy').onclick=()=>dialog.close()
 function clearGA(){
 if(ga)window['ga-disable-'+ga]=true
 for(const kv of document.cookie.split(';')){
 const k=kv.trim().split('=')[0]
 if(/^_ga($|_)/.test(k))document.cookie=k+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'
 }
 }
 $id('eraseLocal').onclick=()=>{
 if(!confirm('Delete this browser’s Skillon preferences, bookmarks, private ratings and stacks? Server data and installed files will remain.'))return
 for(const k of Object.keys(localStorage))if(/^(skillon\.|studio\.|skillScout$|skillTarget$)/.test(k))localStorage.removeItem(k)
 clearGA();location.replace(location.pathname)
 }
 const getConsent=()=>{try{return localStorage.getItem(preference)}catch{return 'no'}}
 const enable=()=>{
 window['ga-disable-'+ga]=false
 window.dataLayer=window.dataLayer||[]
 function gtag(){window.dataLayer.push(arguments)}
 gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
 gtag('js',new Date())
 gtag('config',ga,{cookie_domain:'none',cookie_expires:15552000,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:'',send_page_view:true})
 const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ga;document.head.append(s)
 }
 if(ga){
 const choice=getConsent()
 if(choice==='yes'&&location.pathname!=='/contact')enable()
 if(!choice){
 const banner=document.createElement('aside')
 banner.id='consentPrompt'
 banner.innerHTML='<p>Allow optional Google Analytics page views? Only choose Allow if you are 18 or older. <a href="/privacy">Privacy policy</a></p><button data-consent="no">Decline</button><button data-consent="yes">Allow analytics</button>'
 document.body.append(banner)
 }
 document.querySelectorAll('[data-consent]').forEach(b=>b.onclick=()=>{
 const answer=b.dataset.consent
 try{localStorage.setItem(preference,answer)}catch{return}
 if(answer==='no')clearGA()
 $id('consentPrompt')?.remove()
 dialog.close()
 if(answer==='no'&&window.dataLayer)location.reload()
 else if(answer==='yes'&&!window.dataLayer&&location.pathname!=='/contact')enable()
 })
 }
 const link=$id('emailSupport')
 if(link){
 const address=$id('supportEmail').textContent
 const topic=new URLSearchParams(location.search).get('topic')
 const subjects=new Map([['privacy','Privacy request'],['grievance','Grievance'],['listing','Listing correction'],['delete','Account deletion request']])
 if(subjects.has(topic))link.href='mailto:'+address+'?subject='+encodeURIComponent('Skillon - '+subjects.get(topic))
 if(topic==='delete'){
  const title=document.querySelector('h1')
  title.textContent='Request account deletion'
  const info=document.createElement('p')
  info.textContent='Send a request to delete your Skillon ratings, follows, published stacks and active sessions. Include your GitHub username only. We may ask you to verify account ownership. This does not delete your GitHub account. Never send passwords, codes or tokens.'
  title.after(info)
  link.textContent='Open deletion request in email'
  link.href+='&body='+encodeURIComponent('Please delete my Skillon account data. My GitHub username is @')
  const reminder=document.createElement('p')
  reminder.textContent='Send the draft to submit your request. If you use webmail, copy the address and use the subject Skillon account deletion. To remove saved items on this device, open Privacy choices and clear local data.'
  link.parentNode.after(reminder)
 }
 const button=$id('copyEmail')
 button.hidden=false
 button.onclick=async()=>{
 try{await navigator.clipboard.writeText(address);$id('copyStatus').textContent='Email address copied.'}
 catch{$id('copyStatus').textContent='Select the email address above and copy it manually.'}
 }
 }
})()
