'use strict'
const $p=$('panel'),esc=x=>escapeHTML(String(x??'')),note=s=>$('message').textContent=s
const local=(k,alt)=>{try{return JSON.parse(localStorage['studio.'+k])??alt}catch{return alt}}
const keep=(k,v)=>localStorage['studio.'+k]=JSON.stringify(v)
const apiCall=(op,body={})=>request('/studio',{method:'POST',headers:{'Content-Type':'application/json','X-Skillon':'studio'},body:JSON.stringify({op,agent:agent(),...body})})
const btn=(label,act,kind='')=>`<button class="${kind}" data-action="${esc(act)}">${esc(label)}</button>`
const line=(title,sub,buttons='')=>`<div class="entry"><div class="body"><h3>${esc(title)}</h3><div class="minor">${esc(sub)}</div></div>${buttons}</div>`
const box=s=>'<div class="callout">'+esc(s)+'</div>'
const get=k=>data.find(d=>d.key===k)||CatalogPages.get(k)
const read=async d=>(await request('/read?key='+encodeURIComponent(d.key)+'&rev='+d.rev)).text

// Normalize whole words to avoid matches such as "go" inside "Google".
const stop=new Set('needs same time shared view prevent export let identify implement avoid manage handling generate process is be in to by it on of do or am us so has if was but out more then should prefer without as answer answers questions question ask asks please file files things tool tools monthly daily tracking planner an and or the at all about for from that are me my is how we our your you they using would use build building built create creating make help can could some any best find need want with into this have like app application project tool get start new user users full stack simple system solution platform please small big beginner beginners project skill skills repo repository repositories based support supports good show give people personal own online where should which also automatically able has allow allows way do does has ideas idea only just'.split(' '))
const alias={timetable:'calendar',timetables:'calendar',scheduler:'schedule',reservations:'schedule',reservation:'schedule',reserving:'schedule',calendarbooking:'schedule',book:'schedule',calendars:'calendar',inventory:'inventory',reminders:'reminder',receipts:'receipt',customers:'customer',payments:'payment',pay:'payment',checkout:'payment',shops:'shop',shopping:'shop',ecommerce:'shop',auth:'authentication',signin:'authentication',login:'authentication',signup:'authentication',postgresql:'postgres',js:'javascript',ts:'typescript',reactjs:'react',vuejs:'vue',websites:'website',sites:'website',site:'website',testing:'test',tests:'test',deploying:'deploy',deployment:'deploy',visualization:'chart',charts:'chart',graphs:'chart',analyse:'analysis',analyze:'analysis',analyzing:'analysis',emails:'email',spreadsheets:'spreadsheet',documents:'document',pdfs:'pdf',summarize:'summary',summarise:'summary',summarization:'summary',appointments:'appointment',scheduling:'schedule',booking:'schedule',bookings:'schedule',invoices:'invoice',games:'game',bots:'bot',recipes:'recipe',images:'image',models:'model',videos:'video',expenses:'expense',automation:'automate',automated:'automate',presentations:'presentation',recommendations:'recommendation',customers:'customer',tracking:'track',teaching:'teach',learning:'learn',courses:'course',writing:'write',apps:'app',ads:'advertising',managing:'management',designing:'design',designs:'design'}
function tokens(s){
 const text=String(s).toLowerCase().replace(/(?:double[- ]booking|time slots?|time table)/g,'schedule calendar').normalize('NFKC').replace(/\bnext[ .-]?js\b/g,'nextjs').replace(/\bnode[ .-]?js\b/g,'nodejs').replace(/\be[- ]commerce/g,'ecommerce').replace(/(?:online|web|clothing|grocery) store/g,'shop').replace(/storefront/g,'shop').replace(/(?:coffee|barber|retail) shop/g,'business').replace(/sign[ -]?in/g,'signin').replace(/machine learning/g,'machinelearning').replace(/artificial intelligence/g,'ai').replace(/c\+\+/g,'cpp').replace(/c#/g,'csharp').replace(/\bfront[ -]end/g,'frontend').replace(/\bback[ -]end/g,'backend')
 return [...new Set((text.match(/[\p{L}\p{N}]{2,}/gu)||[]).map(x=>Object.hasOwn(alias,x)?alias[x]:x).filter(x=>!stop.has(x)))]
}
// Keep negative lists out of the semantic query as well as the final plan.
function studioIntent(input){
 const excluded=new Set()
 const text=input.replace(/\b(?:without|except|excluding|avoid|no(?!\s+code\b)|not(?!\s+only\b)|don['’]t (?:want|use)|do not (?:want|use))\s+(?:(?:using|any|a|an)\s+)?([\w+#.-]+(?:\s*(?:,\s*(?:(?:or|and)\s+)?|\s+(?:or|and)\s+)[\w+#.-]+)*)/gi,(_,list)=>{
  const parts=list.split(/\s*(?:,\s*(?:(?:or|and)\s+)?|\s+(?:or|and)\s+)/i)
  for(let i=0;i<parts.length;i++){
   const s=parts[i].toLowerCase().replace(/\.+$/,'')
   if(i&&/^(?:with|using|use|include|add|build|make|show|need|must|but|instead|allow|support|create|export|generate|send|track|enable|keep|a|an|the|i)$/.test(s))return ' '+parts.slice(i).join(' ')
   excluded.add(s)
   for(const w of tokens(s))excluded.add(w)
  }
  return ' '
 })
 return {text,excluded}
}

// Normalize activities separately from code and framework names.
const taskWords=new Map()
for(const group of [
 'transfer send sending share sharing transferring airdrop', 'sync synchronize synchronise syncing synchronization',
 'compress shrink smaller compressing compression compressor',
 'convert converting converter conversion', 'transcribe transcribing transcription transcriber',
 'record recording recorder capture', 'control controlling', 'mirror mirroring cast',
 'resize resizing resizer', 'background backgrounds',
 'photo photos image images pictures picture jpeg jpg', 'screen display',
 'file files', 'video videos', 'alert alerts notification notifications',
 'recipe recipes', 'scan scanner scanning', 'barcode barcodes',
 'detect detection detector detecting','keyboard keyboards','chart charts plotting plot',
 'interview interviews','edit editor editing',
 'windows win10 win11','macos mac macbook osx','ios iphone ipad','computer laptop desktop pc',
 'phone mobile smartphone phones','audio sound','password passwords','ocr scanned','text texts',
 'repository repositories repos repo','skill skills','extract extraction extracting extractor','translate translation translating translator',
 'rename renaming renamer','organize organise organizing organization',
 'merge merger merging combine combining join joining','backup backups backing','folder folders directories directory','subtitle subtitles caption captions','remove remover removal removing strip','duplicate duplicates deduplication deduplicate',
 'split splitting splitter','monitor monitoring monitors',
 'generate generating generation generator','appointment appointments','book booking bookings','invoice invoices','receipt receipts','forecast forecasting forecasts','schedule scheduling scheduler schedules','track tracker tracking','pdf pdfs','document documents','format formats','expense expenses'
]){
 const [root,...rest]=group.split(' ')
 for(const w of [root,...rest])taskWords.set(w,root)
}
function taskTokens(s){
 return [...new Set((String(s).toLowerCase().replace(/\bdeduplicat(?:e|ing)\b/g,'remove duplicate').match(/[\p{L}\p{N}]{2,}/gu)||[])
 .filter(w=>!stop.has(w)||taskWords.has(w)).map(w=>taskWords.get(w)||w)
 .filter(w=>!/^(?:how|want|looking|tools|computers|agent|then|plus|finally|first|help|software|free|apps|program|open|source|please|really|solve|problem|easy|fast|github|need|recommend|suggest|someone|possible|work|works|anything|something|able|existing|best|would|can|could|should|one|way|there|between|another|without|instead|like|while|having|every|from|where|using|repo|repository|skill|tool|make|making|built|build|building|system|available|have|simple|use|used|also|just|any|that|with|into|then|does|find|about|this|when|them|than|through|because|which|really|getting|their|these|both|other|connecting|connect|device|devices|local|offline|internet|only|same|but|computer|phone)$/.test(w)))]
}
// Correct only high-confidence task words. Preserve unknown product names, paths and URLs.
const taskVocabulary='android windows linux macos iphone keyboard mouse laptop computer application website database authentication payment scheduling notifications invoice automation workflow tracking translation transcription subtitles document scanned spreadsheet duplicate background recording audio video record recording transcribe translate conversion convert compress extract remove backup recover monitoring offline download upload calendar inventory dashboard forecast detection classification'.split(' ')
function normalizeBrief(input){
 const corrections=new Map()
 const fixed=input.normalize('NFKC').replace(/https?:\/\/\S+|[\w.+/@\\:-]+/gi,(word,pos,all)=>{
  if(!/^[a-z]{6,18}$/i.test(word)||/(using|called|named|with library)\s+$/i.test(all.slice(0,pos)))return word
  const w=word.toLowerCase()
  if(taskVocabulary.includes(w)||w.endsWith('s')&&taskVocabulary.includes(w.slice(0,-1))||/ed$|ing$/.test(w))return word
  if(corrections.has(w))return corrections.get(w)
  const candidates=taskVocabulary.filter(v=>{
   if(Math.abs(w.length-v.length)>1)return false
   let i=0
   while(i<w.length&&w[i]===v[i])i++
   if(w.length===v.length)return w.slice(i+1)===v.slice(i+1)||w[i]===v[i+1]&&v[i]===w[i+1]&&w.slice(i+2)===v.slice(i+2)
   return w.length>v.length?w.slice(i+1)===v.slice(i):v.slice(i+1)===w.slice(i)
  })
  const corrected=candidates.length===1?candidates[0]:word
  corrections.set(w,corrected)
  return corrected
 })
 return fixed.replace(/\b(?:i wanna|i'd like to|im trying to|i['’]?m trying to)\b/gi,'I want to')
 .replace(/\b(?:wanna|need 2)\b/gi,'want to').replace(/\b(?:pls|plz)\b/gi,'please')
 .replace(/\b(?:without (?:an? )?internet(?: connection)?|without going online|no internet|locally only)\b/gi,'offline')
 .replace(/\b(?:speech|voice|audio)[ -]to[ -]text\b/gi,'transcribe audio')
 .replace(/\bturn (.+?) into (.{1,45}?)(?=[,.;\n]|$)/gi,(s,a,b)=>/^(?:a |my |the )?(?:phone|android|iphone|mobile|tablet)/i.test(a)?s:'convert '+a+' to '+b)
 .replace(/\b(?:back up|make a backup of)\b/gi,'backup')
 .replace(/\b(?:get rid of|delete|erase)\b/gi,'remove')
 .replace(/\b(?:make|shrink) (?:my |the )?(\w+) (?:files? )?smaller\b/gi,'compress $1 files')
 .replace(/\b(?:pull|read|recognize) text (?:from|out of) (?:a |my )?(photos?|images?|scans?)\b/gi,'OCR $1 text')
 .replace(/\b(?:and then|after that|followed by|next,?)\b(?=\s+(?:extract|send|save|convert|upload|generate|translate|transcribe|merge|compress|sync|export|record)\b)/gi,' then ')
}
function taskQuestions(input,problem){
 const s=input.toLowerCase(),q=[]
 if(problem?.control)return problem.questions
 if(/\b(?:convert|conversion|converter)\b/.test(s)&&!/\b(?:to|into|as|output|target)\s+\w+|→|->/.test(s))
  q.push(['Which format do you want as output?', 'For example, MP3 audio or an Excel spreadsheet'])
 if(/\b(?:sync|transfer|mirror|backup)\b/.test(s)&&!/\b(?:between|from|to|onto|across|android|iphone|windows|macos|linux|usb|cloud|server|drive|nas)\b/.test(s))
  q.push(['Where is the data now and where should it go?', 'For example, from Android to a Windows laptop'])
 if(/\b(?:crash\w*|not working|fails?|broken|error)\b/.test(s)&&!/\b(?:exception|traceback|error [0-9]+|when|after)\b/.test(s))
  q.push(['What happens when it fails?', 'Give the operation and error message, leaving out private details'])
 if(/\b(?:offline|on.device)\b/.test(s)&&/\b(?:machine learning|inference|model|llm|recognition|classification)\b/.test(s)&&!/\b(?:cpu|gpu|android|ios|iphone|raspberry|windows|linux|macos|browser)\b/.test(s))
  q.push(['Which device must run the model?', 'For example, an Android phone or a laptop with only a CPU'])
 return q
}

function practicalIntent(input){
 input=normalizeBrief(input)
 const {text,excluded}=studioIntent(input)
 const s=text.toLowerCase()
 if(/\b(?:build|building|develop|developing|implement|code|coding|making|create|make|design|write|debug|integrate)\b.{0,60}\b(?:app|game|website|tool|project|service|platform|bot|api|software|script|cli|plugin|extension|dashboard|system|model|library|program|pipeline|client|site|application)\b/.test(s))return null
 const phone=/\b(mobile|phone|android|iphone|ipad|ios|smartphone|tablet)\b/.test(s)
 const inputDevice=/\b(keyboard|mouse|trackpad)\b/.test(s)
 const control=phone&&inputDevice&&/\b(pc|laptop|computer|desktop|macbook|play|control|connect)\b/.test(s)&&!/\b(?:use|turn|using) (?:my |the )?(?:mobile|phone|android|iphone) (?:as|into)\b/.test(s)
 const explicit=/\b(how (?:do|can|to)|is there|looking for|i (?:want|need|would like) to|i (?:need|want) (?:a|an|software|tools?|repos?|repositories)|find (?:me )?(?:a|an|tools?|repos?|repositories|skills?)|help me|recommend|solve|unable to|cannot|can.t|not working|existing (?:tool|repo|app))\b/.test(s)
 const task=/\b(deduplicate|transfer|sync|send|record|share|compress|merge|split|convert|resize|remove|restore|control|mirror|recover|connect|backup|back up|transcribe|organize|copy|extract|edit|translate|cast|manage|detect|move|monitor|clean|rename|block|reduce|capture)\b/.test(s)
 const create=/\b(build|develop|implement|coding|create|make|making|design|write|integrate|developing|building|debug|api|sdk|cli|script|my project|working on)\b/.test(s)
 if(!control&&!explicit&&/\b(bot|dashboard|game|app|website|platform|api|project|pipeline|application|cli|service)\b/.test(s))return null
 if(!control&&(create&&!/\b(existing|ready to use)\b/.test(s)||!explicit&&!task))return null
 // A verbose, lossless PNG compression brief describes one operation, not separate file/size/format tasks.
 const losslessPng=/\bpng\b/.test(s)&&/\blossless\b/.test(s)&&/\b(?:optimi[sz]\w*|compress\w*|reduc\w*|shrink\w*)\b/.test(s)
 const rawTerms=taskTokens(s)
 const terms=(losslessPng?[...new Set(rawTerms.filter(w=>!['photo','file','size','format','dimension','dimensions'].includes(w)).map(w=>/^(?:optimi[sz]\w*|reduc\w*|shrink\w*)$/.test(w)?'compress':w))]:rawTerms).slice(0,40),questions=[]
 const android=/\bandroid\b/.test(s),apple=/\b(iphone|ios|ipad)\b/.test(s)
 if(control){
  if(!android&&!apple)questions.push(['Which phone do you use?', 'Android or iPhone'])
  if(!/\b(windows|mac|macos|linux|ubuntu|macbook)\b/.test(s))questions.push(['What runs on your computer?', 'Windows, macOS or Linux'])
  if(!excluded.has('usb')&&!/\b(usb|cable|wireless|bluetooth|wi.fi|wifi)\b/.test(s))questions.push(['Can you connect by USB or do you need wireless control?', 'USB cable or wireless only'])
 }else if(!terms.length||terms.length===1&&!task)questions.push(['What do you need the tool to do?', 'For example, merge PDF files without uploading them'])
 else if(phone&&!android&&!apple)questions.push(['Which phone do you use?', 'Android or iPhone'])
 return {raw:input.toLowerCase(),s,terms,questions,control,android,apple,excluded,losslessPng}
}

// Keep the full request and independently searchable parts. Never split formats
// from a single conversion or drop exclusions when evaluating smaller tasks.
function taskGroups(input,problem){
 const text=studioIntent(input).text
 const clean=s=>taskTokens(s).filter(w=>!/^(app|application|dashboard|website|site|web|platform|project|features?|including|develop|developing|create|creating|provide|support|allows?|users?|first|finally|plus|add|include|includes|must|need|tools|agent|different)$/.test(w))
 const full=problem?problem.terms:clean(text).slice(0,40)
 const groups=full.length?[full]:[]
 if(problem?.control||problem?.losslessPng)return groups
 const parts=text.split(/(?:->|→|[.?!]\s+)|[,;\n]+|\s+(?:and then|and|then|plus|with|including|that can|that will|followed by|as well as)\s+/i)
 // Derive search clauses for requirements often implied by the user's workflow.
 if(!problem){
  const inferred=[]
  if(/\b(?:camera|webcam|photos?|images?)\b/i.test(text)&&/\b(?:recogni|identif|detect|classif)\w*/i.test(text))inferred.push('image classification','computer vision')
  if(/\b(?:offline|on.device)\b/i.test(text)&&/\b(?:camera|model|inference|llm|classif\w*|recogni\w*)\b/i.test(text))inferred.push(/\b(?:camera|webcam|photos?|images?)\b/i.test(text)?'image model inference':'model inference')
  if(/\b(?:receipt|invoice|document)s?\b/i.test(text)&&/\b(?:scann?\w*|extract|photo|camera)\b/i.test(text))inferred.push('OCR document')
  parts.push(...inferred)
 }
 const platforms=full.filter(w=>/^(windows|macos|linux|ubuntu|ios|android)$/.test(w))
 for(const part of parts){
  const words=clean(part).filter(w=>!platforms.includes(w))
  if(words.length===1&&/^(merge|split|convert|compress|resize|edit|translate|backup|record|remove)$/.test(words[0])){
   const objects=full.filter(w=>/^(pdf|xlsx|csv|video|audio|photo|subtitle|document|mp3|mp4|png|svg)$/.test(w))
   if(objects.length===1)words.push(objects[0])
  }
  if(words.length<2||words.every(w=>/^(file|data|user|project|mobile|online|game|free|simple|custom|code|service|management|python|javascript|react)$/.test(w)))continue
  const group=[...words.slice(0,18),...platforms]
  if(!groups.some(g=>g.length===group.length&&g.every(w=>group.includes(w))))groups.push(group)
  if(groups.length===7)break
 }
 return groups
}

const families=[
 ['classification detection recognition','inference vision classifier','recognition models'],
 ['offline local','sqlite onnx tflite localfirst','offline processing'],
 ['camera photo image','opencv vision camera','image capture'],
 ['speech audio transcribe','whisper transcription speech','speech recognition'],
 ['receipt','invoice extraction ocr expense','receipt processing'],
 ['reminder','notification calendar email','reminders'],
 ['inventory stock','inventory warehouse','inventory management'],
 ['shop','shopify storefront cart payment inventory','selling online'],
 ['stripe payment razorpay paypal','billing subscription payment','taking payments'],
 ['authentication oauth password','clerk auth jwt security','account access'],
 ['website landing frontend ui interface dashboard','frontend design accessibility','interface design'],
 ['database postgres supabase mysql mongodb','database sql schema','data storage'],
 ['react nextjs','react nextjs frontend','React development'],
 ['mobile android ios','flutter kotlin swift native','mobile development'],
 ['machinelearning prediction classification','scikit pytorch tensorflow model','model training'],
 ['rag chatbot assistant','llm retrieval chat embedding','question answering'],
 ['pdf document scanned','pdf ocr extraction','reading documents'],
 ['summary','summary text nlp','summarizing text'],
 ['presentation slides','pptx powerpoint','slides'],
 ['excel csv spreadsheet','xlsx pandas spreadsheet','spreadsheet work'],
 ['analysis analytics dashboard chart','analysis pandas chart visualization','data analysis'],
 ['expense budget finance','finance budgeting accounting','managing money'],
 ['invoice accounting','invoice billing accounting','invoicing'],
 ['schedule calendar appointment','calendar scheduling','scheduling'],
 ['game gaming','unity godot game','game development'],
 ['design figma','ui ux design','visual design'],
 ['video animation','remotion ffmpeg motion','video production'],
 ['social marketing instagram','content marketing social','content marketing'],
 ['seo ranking','seo keyword search','search visibility'],
 ['automate workflow','automation workflow n8n','automation'],
 ['deploy hosting devops','docker deployment vercel','deployment'],
 ['test qa','playwright jest test','testing'],
 ['security secure','security audit','security review'],
 ['website backend api','web','web development'],
 ['resume cv','resume career','job applications'],
 ['saas','billing authentication database','SaaS essentials'],
 ['travel trip itinerary','travel maps itinerary','trip planning'],
 ['food recipe meals','recipe nutrition','food planning'],
 ['health fitness workout','fitness exercise','fitness'],
 ['education student teacher teach quiz','education course quiz','education'],
 ['scrape scraping crawler','scraping crawler playwright','web scraping'],
 ['sales leads crm','crm sales lead','sales tracking'],
 ['music audio voice','audio speech music','audio processing']
]
let indexed,docs,frequency
function indexCatalog(){
 if(indexed===data)return
 indexed=data;frequency=new Map()
 const repeated=new Map()
 for(const d of data)repeated.set(d.desc,(repeated.get(d.desc)||0)+1)
 docs=data.map(d=>{
 const title=tokens(d.name),detail=tokens([d.t===2?d.repo.split('/')[1]:'',d.topics?.join(' ')||'',repeated.get(d.desc)<4?d.desc:''].join(' '))
 const all=new Set([...title,...detail])
 for(const w of all)frequency.set(w,(frequency.get(w)||0)+1)
 return {d,title,all}
 })
}
function interpret(input){
 const {text,excluded}=studioIntent(input)
 const main=tokens(text).filter(t=>!excluded.has(t)&&!['learn','course','tutorial','examples','example','opensource','open','source','software','code','develop','developer','looking','instead'].includes(t)).slice(0,32)
 const expanded=new Map()
 for(const [trigger,related,why] of families)if(main.some(w=>trigger.split(' ').includes(w)))for(const w of tokens(related))if(!excluded.has(w)&&!main.includes(w)&&!expanded.has(w))expanded.set(w,why)
 return {main,excluded,expanded,learn:/\b(learn|beginner|tutorial|course|study)\b/i.test(text)}
}
function recommend(text,t,limit=4){
 indexCatalog()
 const {main,excluded,expanded,learn}=interpret(text)
 if(!main.length)return []
 const pool=[],blocked=new Set(docs.filter(({d})=>main.includes('shop')&&!main.includes('transfer')&&/send funds|transfer money/i.test(d.summary||'')).map(({d})=>d.slug).filter(Boolean))
 const weight=w=>Math.max(.8,Math.min(2,Math.log(1+data.length/(frequency.get(w)||1))/4))
 for(const {d,title,all} of docs){
 if(main.includes('shop')&&!main.includes('transfer')&&d.slug==='stripe-pay')continue
 if(d.t!==t||blocked.has(d.slug)||[...excluded].some(w=>all.has(w)))continue
 if(['helm','patent','astrology','astrological','natal','apify','kubernetes','production','x402'].some(x=>title.includes(x)&&!main.includes(x)))continue
 if(title.includes('static')&&main.includes('analysis')&&!main.includes('static'))continue
 if(!main.some(w=>all.has(w))&&main.length===1&&['razorpay','stripe','paypal','clerk','firebase'].includes(main[0]))continue
 if(main.includes('shop')&&!main.includes('listing')&&!main.includes('etsy')&&title.some(w=>['listing','etsy'].includes(w)))continue
 const direct=main.filter(w=>all.has(w)),related=[...expanded.keys()].filter(w=>title.includes(w))
 if(!direct.length&&!related.length)continue
 if(d.summary&&/send funds|transfer money/.test(d.summary)&&main.includes('shop')&&!main.includes('transfer'))continue
 if(d.summary&&/offered salary|employment type/.test(d.summary)&&!main.includes('employment'))continue
 if(title.some(w=>['lint','audit','migration','debug','convert'].includes(w)&&!main.includes(w))&&direct.length<2)continue
 if(main.includes('shop')&&title.includes('shop')&&['odoo','magento','woocommerce'].some(t=>title.includes(t)&&!main.includes(t)))continue
 if(!direct.length&&related.length<2&&main.length===1&&!(title.length===1&&related.length))continue
 const inTitle=direct.filter(w=>title.includes(w))
 const extraTerms=d.summary?tokens(d.summary):[]
 const overlap=main.filter(w=>extraTerms.includes(w))
 const evidence=overlap.length*3+Math.min(2,extraTerms.filter(w=>expanded.has(w)).length)
 const primary=(d.project?direct.length*2:0)+direct.reduce((s,w)=>s+(title.includes(w)?6:2.6)*weight(w),0)
 const rating=account.ratings?.[d.key]
 const quality=(d.project&&!learn?4:0)+(main.includes(d.repo.split('/')[0].toLowerCase())?2:0)+Math.log10(1+(d.stars||0))*.21+(rating?(rating.avg-3)*rating.count/(rating.count+4):0)
 const exact=main.length===title.length&&inTitle.length===main.length
 const score=(title.includes('integration')&&main.includes('payment')?5:0)+evidence+primary+Math.min(5,related.length*2.4)+(exact?6:0)+quality+Math.max(0,1-title.length*.12)+(learn&&all.has('tutorial')?1:0)
 if(!inTitle.length&&t===1&&direct.length<2&&!related.length)continue
 if(t===2&&!d.project&&!inTitle.length&&direct.length<2&&!related.length)continue
 if(t===2&&!d.project&&direct.length===0)continue
 if(t===2&&!d.project&&main.length>2&&!learn&&direct.length<2)continue
 if(t===2&&direct.length===1&&['pdf','analysis','react','document'].includes(direct[0])&&main.length>2&&!d.project&&!learn)continue
 if(t===2&&learn&&!all.has('tutorial')&&!all.has('course')&&!all.has('learn')&&!all.has('beginner')&&!all.has('beginners')&&direct.length<2)continue
 if(!direct.length&&related.length===1&&title.includes('payment')&&['doom','x402'].some(x=>title.includes(x)))continue
 if(!direct.length&&related.length===1&&title.length>3)continue
 pool.push({d,score,direct,related,title,why:direct.length?'Matches '+[...new Set([...direct,...overlap])].slice(0,5).join(', '):'Related to '+expanded.get(related[0])})
 }
 const selected=[],used=new Set(),seen=new Set(),sources=new Set()
 while(selected.length<limit){
 let winner,best=-Infinity
 for(const x of pool){
 const id=resourceId(x.d)
 if(seen.has(id))continue
 const novelty=x.direct.filter(w=>!used.has(w)).length
 const score=x.score+novelty*5-(sources.has(x.d.repo)?1.5:0)-(!novelty&&selected.length?3:0)
 if(score>best){best=score;winner=x}
 }
 if(!winner)break
 if(selected.length>1&&!winner.direct.some(w=>!used.has(w))&&winner.score<selected[0].score*.65)break
 if(selected.length&&!winner.direct.length&&selected.some(x=>x.direct.length)&&winner.related.every(w=>used.has(w)))break
 selected.push(winner)
 seen.add(resourceId(winner.d))
 sources.add(winner.d.repo);[...winner.direct,...winner.related].forEach(w=>used.add(w))
 }
 return selected
}
const rank=(q,t,n)=>recommend(q,t,n).map(x=>x.d)




const actions={};let assist=local('assist',true),analysisState=null,analysisCtrl=null
let sourceController
function stopAI(){
 sourceController?.abort()
 sourceController=null
 analysisCtrl?.abort()
 analysisCtrl=null
 round++
}
function setAI(status){
 analysisState=status
 const el=$('aiPanel')
 if(el)el.innerHTML=aiPanel()
}
function aiPanel(){
 const s=analysisState
 if(!s||!assist)return ''
 const busy=s.phase==='thinking'||s.phase==='ranking'
 return `<div class="insight ${busy?'thinking':''}">
 <div class="aiHead"><b>${busy?'<i></i> ':''}${esc(s.title)}</b> ${busy?btn('Stop','stopAI','link'):s.phase==='error'?btn('Retry','plan','link'):''}</div>
 ${s.goal?'<div>'+esc(s.goal)+'</div>':''}
 ${s.queries?'<div class="concepts">'+s.queries.map(w=>'<span>'+esc(w)+'</span>').join('')+'</div>':''}
 ${s.workflow?'<div class="workflow"><b>Test your idea</b><br>'+esc(s.workflow)+'</div>':''}
 ${s.hint?'<div class="minor">'+esc(s.hint)+'</div>':''}
 </div>`
}
let autoGithub=local('autoGithub',true),githubStatus=''
function publicKeywords(){
 if(goal==='Project recommendations')return []
 const safe=goal.replace(/\b(?:bearer|authorization|credentials?|access[ _-]?token|client[ _-]?secret)\s*[:=]?\s*\S+|\b[\w-]{30,}\b/gi,' ').replace(/\b(?:gh[pousr]_|github_pat_|sk-|AKIA)[\w-]+|\b(?:api[ _-]?key|password|secret|token)\s+(?:is\s+)?\S+/gi,' ').replace(/https?:\/\/\S+|\S+@\S+|\S*[\\/_=]\S*|\b\S*\d{5,}\S*\b|\b(?:password|secret|token|key)\s*[:=]?\s*\S+/gi,' ')
 const generic=/^(making|made|good|working|friends|school|personal|software|something|anything|create|design|digital|free|modern|smart|cool|great|awesome|company|business|client|startup|professional|website|project|really|very|want|feature|features|online|develop|using|build|basic|custom|simple|new|like|similar|web|solution|help|tool|tools|looking|best|great|user|manage|management|service|provide|include|people|platform|work|available|specific|please|technology|support|different|based|way|needs|able|well|better|easy|including|etc|useful|productivity|output|input|making|thing|stuff|need|provide|provide|local|open|source)$/
 const words=interpret(normalizeBrief(safe).replace(/\b(?:skills?|agent|agents|github|repo|repository|repositories)\b/gi,' ')).main.filter(w=>/^[\p{L}][\p{L}\p{N}]{1,29}$/u.test(w)&&!generic.test(w)&&!projectWords.some(x=>tokens(x).includes(w)))
 const tools=tokens(safe.match(/\b(?:using|built with|based on|integrate with)\s+([\w.+-]+)/i)?.[1]||'')
 return [...new Set([...tools.filter(w=>words.includes(w)),...words])]
}
async function fillGaps(ctrl){
 if(!autoGithub||ctrl.signal.aborted)return
 const words=publicKeywords()
 if(!words.length)return
 const covered=new Set(found.flatMap(({d})=>tokens([d.name,d.repo,d.summary||'',d.t===2?d.desc:'',...(d.topics||[])].join(' '))))
 const gaps=words.filter(w=>!covered.has(w))
 const required=tokens(goal.match(/\b(?:using|built with|based on|integrate with)\s+([\w.+-]+)/i)?.[1]||'')
 const toolGap=required.find(w=>gaps.includes(w))
 // Search one uncovered step using only keywords cleared for public search.
 const localTerms=new Set(taskTokens([...covered].join(' ')))
 const step=!toolGap&&!inspection&&found.length&&taskGroups(goal,practicalIntent(goal)).slice(1).find(group=>group.filter(w=>!localTerms.has(w)).length>=2)
 const stepWords=step?words.filter(w=>taskTokens(w).some(t=>step.includes(t))):[]
 const missingStep=stepWords.length>=2
 const unmatched=missingStep||!!toolGap||!found.length||gaps.length===words.length||projectPlan?.need.some(n=>!n.optional&&!n.items.length)
 const explicitSkill=/\b(?:agent skills?|skill\.md|skills? for|claude skills?|codex skills?)\b/i.test(goal)
 const kinds=filter==='both'?(projectPlan?.solution&&!explicitSkill&&found.length?[2]:[2,1]):[+filter]
 const missing=kinds.filter(t=>unmatched||!found.some(x=>x.d.t===t))
 if(!missing.length)return
 const chosen=missingStep?stepWords:toolGap?[toolGap,...words.filter(w=>w!==toolGap)]:projectPlan?.solution||gaps.length<2?words:unmatched?gaps:words
 const problem=projectPlan?.solution?practicalIntent(original):null
 if(problem&&missingStep)problem.terms=step
 const spec=problem||{...studioIntent(original),raw:original.toLowerCase(),terms:taskTokens(chosen.join(' ')),reference:true}
 if(!spec.terms.length||!GitHubMatch.queries(chosen).length)return
 const current=()=>!ctrl.signal.aborted&&round===requestId&&autoGithub
 const requestId=round,skip=new Set(found.map(x=>resourceId(x.d)))
 const messages=new Map()
 const update=(t,status)=>{
  if(!current())return
  messages.set(t,(t===1?'Skill':'Repository')+' · '+status)
  githubStatus=[...messages.values()].join('  ')
  paint()
 }
 await Promise.all(missing.map(async t=>{
  update(t,'Searching public GitHub…')
  try{
   const options={words:chosen,required:toolGap,problem:spec,skip,signal:ctrl.signal}
   const match=await (t===1?window.findStudioSkill:window.findStudioRepo)(options)
   if(!current())return
   if(!match)return update(t,'No reliable additional match found on GitHub.')
   const saved=await window.saveStudioRepo(match.items[0],ctrl.signal)
   if(!current())return
   const d=saved.row
   if(!d||skip.has(resourceId(d)))return update(t,'Already in your results.')
   skip.add(resourceId(d))
   match.items=[d]
   if(saved.added){indexed=null;CatalogJobs.invalidate();repoOptions();render()}
   if(projectPlan){
    if(problem&&!projectPlan.need.length)projectPlan.assumptions=['Check the documentation and permissions before installing.']
    match.optional=found.length>0&&!toolGap
    if(toolGap)projectPlan.need.unshift(match)
    else projectPlan.need.push(match)
    found=makeRows(projectPlan)
   }else found.push({d,direct:chosen,why:match.why})
   const status=saved.added?(saved.saved?'Saved in this browser.':'Available for this session.'):'Found in the existing catalog.'
   update(t,status)
   if(!saved.added)return
   try{
    const body=t===1?{id:d.githubId,blob:d.blob}:{id:d.githubId}
    const response=await fetch('/api/community?action=suggest',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Skillon':'community'},body:JSON.stringify(body),signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(6500)])})
    if(!response.ok||!(await response.json()).queued)throw Error('Queue unavailable')
    update(t,status+' Submitted for the next catalog check.')
   }catch{update(t,status+' Shared catalog submission unavailable.')}
  }catch{update(t,'GitHub search unavailable. Check your connection or try again later.')}
 }))
}

async function quickDiscovery(){
 const ctrl=new AbortController()
 analysisCtrl=ctrl
 try{await fillGaps(ctrl)}finally{if(analysisCtrl===ctrl)analysisCtrl=null}
}

function aiControls(){
 return `<div id="aiControls"><div><label><input type="checkbox" id="assist" ${assist?'checked':''}> Local AI</label><span id="aiHint">${assist?'Free browser matching':'Quick matches only'}</span></div><div><label><input type="checkbox" id="autoGithub" ${autoGithub?"checked":""}> Search public GitHub</label><span>When matches are missing, send selected keywords to GitHub and suggest skills and repositories for the shared catalog. Turn off for local search only.</span></div></div>`
}
action('prompt',async key=>{
 const x=found.find(x=>x.d.key===key)
 if(!x?.advice)return
 await navigator.clipboard.writeText('Use the '+x.d.name+' skill for this project: '+original.trim()+'\n\n'+x.advice.how+'\nExplain how I can verify the result.')
 note('Copied the project and suggested prompt.')
})
action('stopAI',()=>{stopAI();setAI({phase:'error',title:'Analysis stopped',hint:'Retry or switch off Local AI to search by keyword.'})})
function aiRequest(op,payload,signal){
 return request('/studio',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Skillon':'studio'},body:JSON.stringify({op,...payload})})
}
function cleanAdvice(value){
 return String(value||'').replace(/https?:\/\/\S+/gi,'[see source]').replace(/\s+/g,' ').trim()
}

let projectPlan=null,activeSemantic=null
function makeRows(plan){
 const seen=new Set(),items=[]
 for(const stage of plan.need)for(const d of stage.items){
 if(seen.has(d.key))continue
 seen.add(d.key)
 items.push({d,direct:[],why:stage.label,advice:{why:stage.why,how:stage.how}})
 }
 return items
}
function resetPlan(){githubStatus='';projectPlan=null;activeSemantic=null}
function previewStudio(idea,problem,current,start){
 // Use bundled examples and curated tools while the index and vectors load.
 const sample=data.slice(0,650)
 for(const row of data)if(row.instructions&&!sample.includes(row))sample.push(row)
 const plan=problem?solutionPlan(problem,sample,filter):makePlan(idea,sample,{},filter,account.ratings||{},inspection)
 return showEarly(plan,current,start)
}
function showEarly(plan,current,start){
 if(current()&&plan.need.some(n=>n.items.length)){
  setAI({phase:'ranking',title:'Early matches',hint:'Checking the full catalog for closer matches…',elapsed:performance.now()-start})
  $('aiPanel')?.insertAdjacentHTML('beforeend',plan.need.filter(n=>n.items.length).slice(0,3).map(stageCard).join(''))
  return true
 }
}
function checkSources(plan,idea,ctrl){
 if(ctrl.signal.aborted||plan!==projectPlan||view!==0)return
 sourceController?.abort()
 sourceController=new AbortController()
 const signal=AbortSignal.any([ctrl.signal,sourceController.signal])
 if(assist)StudioReason.compose(plan,idea,signal,stage=>{
  if(plan!==projectPlan||view!==0||signal.aborted)return
  const el=$('results')?.querySelector('[data-evidence="'+plan.need.indexOf(stage)+'"]')?.parentElement.querySelector('.first')
  if(el?.lastChild?.nodeType===3)el.lastChild.textContent=' '+stage.how
 }).catch(()=>{})
 if(!autoGithub)return
 StudioGuide.verify(plan,idea,signal,stage=>{
  if(plan!==projectPlan||view!==0||!autoGithub||ctrl.signal.aborted)return
  const el=$('results')?.querySelector('[data-evidence="'+plan.need.indexOf(stage)+'"]')
  if(el){el.textContent=stage.evidence;el.hidden=false}
 }).catch(()=>{})
}
async function analyzeIdea(){
 const requestId=round,ctrl=new AbortController(),start=performance.now()
 analysisCtrl=ctrl
 const idea=original.trim()
 const current=()=>!ctrl.signal.aborted&&round===requestId&&view===0
 setAI({phase:'thinking',title:'Checking project requirements…',hint:'Matching the different parts of your idea against the local catalog.'})
 try{
 const problem=!inspection&&practicalIntent(idea)
 const localAI=StudioReason.interpretBrief(idea,ctrl.signal)
 const associations=CatalogJobs.predict(idea).catch(()=>[])
 CatalogJobs.warm()
 await yieldCatalog()
 if(!current())return
 const early=previewStudio(idea,problem,current,start)
 await yieldCatalog()
 if(!current())return
 const model=problem?{matches:[]}:aiRequest('semantic',{idea},ctrl.signal).catch(()=>({matches:[]}))
 if(!early&&!problem?.control&&data.length>650){
  const preview=await CatalogJobs.plan(idea,{matches:[]},filter,inspection,ctrl.signal,null,true)
  if(!current())return
  showEarly(preview,current,start)
 }
 // Keep cold vector downloads warming in the background on slow connections.
 const result=await StudioReason.bounded(model,1200,{matches:[]})
 if(!current())return
 activeSemantic=result
 const baseline=StudioReason.validate(idea,null)
 const analysis=await StudioReason.bounded(localAI,80,baseline)
 const predictions=await StudioReason.bounded(associations,80,[])
 if(!current())return
 analysis.related=predictions.map(x=>x.b)
 const plan=await CatalogJobs.plan(idea,result,filter,inspection,ctrl.signal,null,false,analysis)
 if(!current())return
 if(!plan.need.some(n=>n.items.length)&&goal!==confirmedGoal&&analysis.question){
  lastGoal='';analysisState=null
  clarify([[analysis.question,'Add the missing detail or continue with assumptions']])
  return
 }
 projectPlan=StudioGuide.refine(plan,idea,account.ratings,state,stack);found=makeRows(plan)
 analysisState={phase:'done',title:'Your project plan',duration:performance.now()-start}
 paint()
 await fillGaps(ctrl)
 if(!current())return
 // A slow on-device model can add grounded steps without delaying the first results.
 if(analysis===baseline&&current()){
  const late=await StudioReason.bounded(localAI,6400,null)
  if(!current())return
  if(late?.groups.length>baseline.groups.length){
   const more=await CatalogJobs.plan(idea,result,filter,inspection,ctrl.signal,null,false,{...late,related:analysis.related})
   if(!current())return
   const seen=new Set(found.map(x=>resourceId(x.d)))
   const added=[]
   for(const stage of more.need){
    if(!stage.match)continue
    const items=stage.items.filter(d=>!seen.has(resourceId(d)))
    if(!items.length)continue
    items.forEach(d=>seen.add(resourceId(d)))
    added.push({...stage,items,optional:found.length>0||added.length>0})
   }
   if(added.length){
    plan.need.push(...added)
    found=makeRows(plan)
    paint()
   }
  }
  if(!found.length&&late?.question&&goal!==confirmedGoal){
   lastGoal='';analysisState=null;clarify([[late.question,'Add a detail or continue with assumptions']]);return
  }
 }
 checkSources(plan,idea,ctrl)
 if(!plan.solution&&!found.length&&filter==='both'&&goal!==confirmedGoal&&!plan.need.length){
 lastGoal=''
 analysisState=null
 clarify([['I couldn’t match this to the catalog. Which part do you need help with first?', 'Describe a concrete input and the output you want'],['Are there tools or techniques you want to use or avoid?', 'For example, Python without cloud services']])
 if(githubStatus)$('results').insertAdjacentHTML('afterbegin',box(githubStatus))
 }
 }catch(e){
 if(!current())return
 const problem=!inspection&&practicalIntent(idea)
 const plan=problem?solutionPlan(problem,data,filter):makePlan(idea,data,{matches:[]},filter,account.ratings||{},inspection)
 projectPlan=plan;found=makeRows(plan);analysisState={phase:'done',offline:true};paint();await fillGaps(ctrl)
 }finally{if(analysisCtrl===ctrl)analysisCtrl=null}
}
function stageCard(n,i){
 const resources=n.items.map(d=>{
 const label=d.t===1?d.name:d.repo
 const detail=d.summary||(d.t===2?d.desc:'')
 const extra=detail&&detail!==n.why?'<div class="minor source">'+esc(detail)+'</div>':''
 return `<div class="toolrow"><div class="toolinfo"><span class="kind">${d.t===1?'Skill':'Repository'}</span> ${btn(label,'read:'+d.key,'link')}<div class="minor">${esc(d.t===1?d.repo:'Read the README in Skillon')}${d.installed?' · Installed':''}</div>${extra}</div><div class="toolActions">${btn('Download ZIP','download:'+d.key)}${btn('Apps & files','releases:'+d.key)}${d.t===1?btn('Copy prompt','prompt:'+d.key,'link'):''}${stack.includes(d.key)?btn('In stack ✓','goto:5'):btn('+ Stack','add:'+d.key)}</div></div>`
 }).join('')
 return `<div class="stage"><div class="num">${String(i+1).padStart(2,'0')}</div><div class="stageBody"><h3>${esc(n.label)}</h3><p>${esc(n.why)}</p><div class="contextLine" data-evidence="${projectPlan?.need.indexOf(n)??-1}" ${n.evidence?"":"hidden"}>${esc(n.evidence)}</div>${stageContext(n)?'<div class="contextLine">'+esc(stageContext(n))+'</div>':''}<div class="first"><b>First step</b> ${esc(n.how)}</div>${resources||box('No matching resource found in this catalog.')}</div></div>`
}
function planHTML(){
 const list=projectPlan.need
 if(projectPlan.solution){
  const help=projectPlan.assumptions.map(s=>'<p>'+esc(s)+'</p>').join('')
  const actions=list.length?btn('Copy steps','share')+btn('Save checklist','roadmap'):''
  const repos=list.filter(n=>n.items[0]?.t===2),skills=list.filter(n=>n.items[0]?.t===1)
  const section=(rows,offset)=>rows.slice(0,3).map((n,i)=>stageCard(n,i+offset)).join('')+(rows.length>3?'<details><summary>Compare '+(rows.length-3)+' more matches</summary>'+rows.slice(3).map((n,i)=>stageCard(n,i+offset+3)).join('')+'</details>':'')
  return '<div class="planHeader"><div class="row summary"><h2>'+(list.length?'Tools to try':'No reliable match yet')+'</h2>'+actions+'</div>'+help+'</div>'+section(repos,0)+(skills.length?'<h2>Agent skills</h2>'+section(skills,repos.length):'')
 }
 const core=list.filter(n=>!n.optional),extras=list.filter(n=>n.optional)
 const count=found.filter(x=>x.d.t===1).length,repoCount=found.length-count
 const details=projectPlan.assumptions.map(s=>'<div>'+esc(s)+'</div>').join('')
 const filters=projectPlan.excluded.length?'<div>Excluded · '+esc(projectPlan.excluded.join(', '))+'</div>':''
 return `<div class="planHeader"><div class="row summary"><h2>${list.length?'Project requirements':'No reliable match yet'}</h2>${list.length?btn('Copy full plan','share')+btn('Save checklist','roadmap'):''}${stack.length?btn('My stack ('+stack.length+')','goto:5'):''}</div>
 <div class="minor">${analysisState.offline?'Offline rules · ':''}${core.length} core tasks · ${extras.length} optional · ${count} skills · ${repoCount} repositories</div>
 ${details||filters?'<div class="assumptions">'+details+filters+'</div>':''}
 <div class="row">${count?btn('Add core skills to stack','coreStack','primary'):''}${btn('Check for missing requirements','deeper')} </div>
 <div class="minor">Local AI checks the catalog by meaning. The deeper check uses browser AI or Qwen when enabled on a paired PC.</div>
 <div id="deeper"></div></div>${capabilityReview()}
 ${core.map(stageCard).join('')||(!extras.length?box('Describe the outcome, the people using it and one feature you need. You can also run the deeper check.'):'' )}
 ${extras.length?'<h2>Optional additions</h2><div class="minor">Include these only if they fit your scope.</div>'+extras.map((n,i)=>stageCard(n,i+core.length)).join(''):''}`
}
action('coreStack',()=>{
 const keys=projectPlan.need.filter(n=>!n.optional).flatMap(n=>n.items.filter(d=>d.t===1).map(d=>d.key))
 for(const key of keys)add(key)
 const missing=keys.filter(k=>!stack.includes(k)).length
 paint()
 note(missing?missing+' skills did not fit in the 16-item stack. Save the current stack first.':'Core skills added. Review them in My stacks before installing.')
})
action('deeper',async()=>{
 const el=$('deeper'),ctrl=new AbortController(),id=round
 analysisCtrl=ctrl
 el.innerHTML='Looking for unaddressed tasks… '+btn('Stop','cancelCheck','link')
 try{
 const idea=original.trim()
 const [r,derived]=await Promise.all([aiRequest('ideaPlan',{idea},ctrl.signal),StudioReason.interpretBrief(idea,ctrl.signal)])
 const uncovered=derived.groups.filter(words=>!projectPlan.need.some(n=>words.every(w=>taskTokens(n.label+' '+n.why).includes(w))))
 r.queries=[...new Set([...uncovered.map(g=>g.join(' ')),...r.queries])].slice(0,5)
 if(!el.isConnected||round!==id)return
 const next=[],seen=new Set(found.map(x=>resourceId(x.d)))
 const exclusions=projectPlan.excluded.map(x=>'without '+x).join(', ')
 for(const q of r.queries){
 if(!el.isConnected||round!==id)return
 const semantic=await aiRequest('semantic',{idea:q},ctrl.signal)
 if(!el.isConnected||round!==id)return
 const suggestions=await CatalogJobs.plan(idea+'. '+q+'. '+exclusions,semantic,filter,null,ctrl.signal)
 if(!el.isConnected||round!==id)return
 for(const n of suggestions.need){
 if(n.optional||projectPlan.need.some(m=>m.label===n.label)||next.some(m=>m.label==='Consider · '+n.label))continue
 const items=n.items.filter(d=>!seen.has(resourceId(d)))
 if(!items.length)continue
 items.forEach(d=>seen.add(resourceId(d)));next.push({...n,items,optional:true,label:'Consider · '+n.label})
 }
 }
 const summary=r.queries.map(cleanAdvice).join(' · ')
 projectPlan.need.push(...next);found=makeRows(projectPlan)
 paint()
 $('deeper').innerHTML=box((next.length?next.length+(next.length===1?' possible addition':' possible additions')+' moved to Optional additions. ':'No further matches found. ')+(r.browser?'Browser AI checked ':'Qwen checked ')+summary)
 }catch(e){if(el.isConnected)el.textContent=ctrl.signal.aborted?'Stopped. Your matches are unchanged.':'Deeper check unavailable. The local matches are still here.'}
 finally{if(analysisCtrl===ctrl)analysisCtrl=null}
})
action('cancelCheck',()=>stopAI())


function advice(x){
 if(!x.advice)return ''
 const copy=x.d.t===1?btn('Copy prompt','prompt:'+x.d.key,'link'):''
 return `<div class="advice"><b>Why it fits</b><p>${esc(x.advice.why)}</p><b>${x.d.t===1?'Ask your agent':'Try this first'}</b><p>${esc(x.advice.how)}</p>${copy}</div>`
}


const views={0:'Find matches',5:'My stacks',7:'Manage installed skills'}
let view=-1,goal='',epoch=0,stack=local('current',[]),savedStacks=local('stacks',[]),stackTitle='',lastGoal='',filter='both',round=0,found=[],projectWords=[],original='',pending=false

function action(name,fn){actions[name]=fn}
function showDirectory(){
 if(analysisCtrl&&!projectPlan)analysisState=null
 stopAI()
 epoch++;view=-1;$('studio').hidden=true;$('directory').hidden=false;$('launch').classList.remove('on')
}
for(const id of ['explore','installed','saved'])$(id).addEventListener('click',showDirectory)
$('launch').onclick=()=>openStudio(0)
$('plan').onclick=()=>{goal=$('query').value;openStudio(0);if(goal.trim())run('plan')}
$('maintain').onclick=()=>openStudio(7)
$('rail').innerHTML=btn('Find matches','tab:0')+btn('My stacks','tab:5')+btn('Compatibility & updates','tab:7')
$('rail').onclick=e=>{if(e.target.dataset.action)openStudio(Number(e.target.dataset.action.split(':')[1]))}
$('dest').innerHTML=$('target').innerHTML
$('dest').onchange=()=>{$('target').value=$('dest').value;$('target').onchange();if(view===7)openStudio(7);if(view===5)stackView();if(view===0&&lastGoal)paint()}
function openStudio(i,key){
 if(analysisCtrl){stopAI();if(!projectPlan)analysisState=null}
 if(key)add(key)
 epoch++;view=i;note('');$('directory').hidden=true;$('studio').hidden=false;$('dest').value=agent()
 for(const id of ['explore','installed','saved'])$(id).classList.remove('on')
 $('launch').classList.add('on')
 for(const b of $('rail').querySelectorAll('button'))b.classList.toggle('on',b.dataset.action==='tab:'+i)
 $p.innerHTML=i===0?composer():i===5?stackPage():'<h1>Manage installed skills</h1>'+review()
 if(i===7)run('diagnose')
 if(i===5)stackView()
 if(i===0&&lastGoal===goal&&lastGoal){paint();if(assist&&!analysisState)analyzeIdea()}
 window.scrollTo(0,0)
}
window.openStudio=openStudio
function add(k){if(!stack.includes(k)&&stack.length<16)stack.push(k);keep('current',stack)}
async function run(command,button){
 const [op,...rest]=command.split(':')
 const n=epoch
 if(button)button.disabled=true
 note('')
 try{await actions[op](rest.join(':'),button)}
 catch(e){if(epoch===n)note(e.message)}
 finally{if(button)button.disabled=false}
}
$p.onclick=e=>{const b=e.target.closest('button[data-action]');if(b)run(b.dataset.action,b)}
action('releases',key=>ReleaseFiles.show(get(key)))
action('download',(key,button)=>downloadResource(get(key),button))
action('stackZip',(_,button)=>skillDownloads.download(stack.map(get).filter(d=>d?.t===1),button))
action('read',key=>{const d=get(key);if(d&&data.indexOf(d)<0)data.push(d);if(!d)throw Error('This item is no longer available.');openItem(data.indexOf(d))})
action('add',key=>{add(key);note(stack.includes(key)?'In your stack · '+stack.length+' selected':'Stack limit reached · 16 items');if(view===5)stackView();if(view===0)for(const b of $p.querySelectorAll('button[data-action]'))if(b.dataset.action==='add:'+key&&stack.includes(key)){b.textContent='In stack ✓';b.dataset.action='goto:5'}})
action('goto',i=>openStudio(+i))
const skillButtons=d=>btn('Read','read:'+d.key)+btn('Add to stack','add:'+d.key)
const examples=[
 ['3D game','Making a 3D low res game for school friends'],
 ['Coaching website','Making a website for a coaching institute'],
 
 ['PDF assistant','Build a chatbot that answers questions from PDF documents.']
]
function composer(){
 return `<div id="idea"><h1>What’s your idea?</h1><p>Describe your idea, select a project folder or add an HTML file. Studio reads files locally without running them.</p>
 ${aiControls()}<div class="compose"><textarea id="goal" maxlength="1200" aria-label="Your idea" placeholder="I run a small café and want to track expenses in Excel…">${esc(goal)}</textarea>
 <div id="tags">${tagView()}</div>
 <div class="row"><input id="file" type="file" webkitdirectory multiple hidden>${btn('＋ Add folder','folder','link')}<input id="htmlFile" type="file" accept=".html,.htm,.xhtml,text/html,application/xhtml+xml" hidden>${btn('＋ Add HTML file','html','link')}<select id="kind" aria-label="Result type">${[['both','Skills & repos'],['1','Skills only'],['2','Repos only']].map(([id,title])=>'<option value="'+id+'" '+(filter===id?'selected':'')+'>'+title+'</option>').join('')}</select>${btn('Find matches →','plan','primary')}</div></div>
 <div class="row examples">Try ${examples.map(([title],i)=>btn(title,'example:'+i)).join('')}</div></div>
 <div id="results" aria-live="polite"></div>`
}
action('example',i=>{clearInspection();$('goal').value=examples[i][1];actions.plan()})
action('folder',()=>$('file').click())
action('html',()=>$('htmlFile').click())
action('detach',()=>{stopAI();resetPlan();analysisState=null;clearInspection();found=[];$('results').innerHTML='';lastGoal=''})
$p.onchange=e=>{
 if(e.target.id==='autoGithub'){autoGithub=e.target.checked;keep('autoGithub',autoGithub);if(lastGoal)run('plan');return}
 if(e.target.id==='assist'){
 assist=e.target.checked;keep('assist',assist);$('aiHint').textContent=assist?'Semantic search · Free on this PC':'Quick matches only'
 stopAI();analysisState=null
 if(lastGoal)run('plan')
 }
 if(['file','htmlFile'].includes(e.target.id))run('project:'+e.target.id)
 if(e.target.id==='kind'){filter=e.target.value;if(lastGoal)run('plan')}
}
$p.oninput=e=>{
 if(e.target.id==='goal'){confirmedGoal='';if(!lastGoal)$('results').innerHTML='';goal=e.target.value;if(goal!==lastGoal){$('results').innerHTML='';lastGoal='';stopAI();analysisState=null}}
 if(e.target.id==='stackName')stackTitle=e.target.value
}
$p.onkeydown=e=>{if(e.key==='Enter'&&e.target.classList.contains('answer')){e.preventDefault();run('refine');return}if(e.key==='Enter'&&e.target.id==='goal'&&!e.shiftKey){e.preventDefault();run('plan')}}
document.addEventListener('focusin',e=>{if(e.target.id==='goal')CatalogJobs.warm()})
function projectQuestions(input){
 const problem=practicalIntent(input)
 const targeted=taskQuestions(input,problem)
 if(problem)return targeted.length?targeted:problem.questions
 if(targeted.length)return targeted
 const s=input.toLowerCase().trim()
 const terms=interpret(s).main.filter(w=>!/^([23]d|making|nice|cool|awesome|modern|advanced|professional|smart|powerful|business|company|startup|client|friends|college|school|everyone|website|web|mobile|android|ios|desktop|ai|powered|saas|dashboard|game|automation|automate|bot|chatbot|assistant|management|design|development|developing|something|anything|stuff|better|improve|great|useful|product|service|solution|website|different|unique|really|very|awesome|innovative|productivity|professional|digital|online|businesses|better|improving|react|python|javascript|flutter|code|coding|nextjs|nodejs|tech|technology)$/.test(w))
 const has=re=>re.test(s)
 const questions=[]
 const ask=(label,hint)=>questions.push([label,hint])
 const purpose=has(/\b(track|sell|order|analy[sz]e|monitor|convert|summari[sz]e|detect|predict|schedule|book|search|teach|transcribe|compare|export|send|organize|translate|generate|edit|record|manage|process|classify|scan|pay|answer|remind|share|upload|recommend)\w*\b/)&&terms.length>=2
 if(has(/\b(game|games|platformer|rpg)\b/)){
 if(!has(/\b(2d|3d|puzzle|racing|platformer|rpg|shooter|strategy|adventure|survival|chess|arcade|horror|simulation)\b/))ask('What will players do in the game?', 'For example, race around a 3D track or solve 2D puzzles')
 if(questions.length&&!has(/browser|mobile|android|ios|pc|console|windows|webgl|unity|godot/))ask('Where should people play it?', 'Browser, phone, PC or a preferred game engine')
 }else if(has(/\b(bot|chatbot|assistant|automation|automate|workflow)\b/)&&!purpose&&terms.length<3){
 ask('What should trigger the assistant or workflow, and what should it do?', 'For example, summarize a PDF when someone uploads it')
 if(!has(/discord|telegram|slack|whatsapp|website|email|excel|sheets/))ask('Which apps or data sources should it use?', 'For example, Slack and Google Sheets')
 }else if(has(/\b(website|web site|site|landing page|homepage)\b/)&&!purpose&&terms.length<3&&!has(/portfolio|blog|shop|store|ecommerce|restaurant|academy|institute|coaching/)){
 if(!terms.length)ask('Who is the website for?', 'Describe the organization or audience')
 ask('What should visitors be able to do?', 'Browse a portfolio, book appointments or buy products')
 }else if(has(/dashboard|analytics|reporting|data analysis/)&&terms.length<2&&!purpose){
 ask('What do you want to measure or compare?', 'Monthly sales by region, for example')
 if(!has(/csv|excel|sql|api|sheets/))ask('Where does the data come from?', 'Excel, a database or an API')
 }else if(!terms.length||(!purpose&&terms.length===1&&!has(/\b(resume|portfolio|invoice|weather|calculator|blog|ecommerce|shop|attendance|booking|timer|inventory|calendar|scheduler|expense|todo)\b/))){
 ask(terms.length===1?'What should someone be able to do with “'+terms[0]+'”?':'What should someone accomplish with this project?', 'Describe one real task and the result you expect')
 if(!has(/website|mobile|android|ios|desktop|terminal|browser|web app|excel|python|react|flutter/))ask('Where will it run or what should it produce?', 'For example, a phone app, a spreadsheet or a printed guide')
 }
 return questions
}
function clarify(questions){
 $('results').innerHTML='<section class="planHeader clarify"><h2>Tell me a little more</h2><p class="minor">These details help narrow down the skills and repositories. Answer what you know.</p>'+
 questions.map(([label,hint],i)=>'<label>'+esc(label)+'<input class="answer" maxlength="240" placeholder="'+esc(hint)+'"></label>').join('')+
 '<div class="row">'+btn('Use my answers','refine','primary')+btn('Continue with assumptions','skipQuestions','link')+'</div></section>'
 $('results').querySelector('input').focus()
}
let confirmedGoal=''
action('refine',()=>{
 const answers=[...$p.querySelectorAll('.answer')].map(el=>el.value.trim()).filter(Boolean)
 if(!answers.length)throw Error('Add a detail or choose Continue with assumptions.')
 const updated=[goal==='Project recommendations'?'':goal,...answers].filter(Boolean).join('\n')
 if(updated.length>1200)throw Error('Please shorten the idea and answers to 1,200 characters.')
 $('goal').value=updated
 confirmedGoal=updated
 actions.plan()
})
action('skipQuestions',()=>{confirmedGoal=goal;actions.plan()})
action('plan',()=>{
 goal=$('goal').value.trim()
 if(!goal&&!projectWords.length)throw Error('Describe your idea or add a project folder first.')
 lastGoal=goal||'Project recommendations'
 goal=lastGoal
 $('goal').value=goal
 original=normalizeBrief(goal==='Project recommendations'?'':goal)+' '+projectWords.join(' ')
 stopAI();analysisState=null;resetPlan()
 found=[]
 let questions=inspection&&projectWords.some(t=>/HTML website|FastAPI|API endpoints|Game|Dashboard|Booking|Shopping cart|React|Django|Flask|Website|Excel|Login/.test(t))?[]:projectQuestions(original)
 if(assist&&!inspection)questions=StudioReason.question(original,questions)
 if(questions.length&&goal!==confirmedGoal){
 lastGoal=''
 clarify(questions)
 if(assist&&!inspection&&!practicalIntent(original)?.control){
  const id=round,ctrl=analysisCtrl=new AbortController()
  const untouched=()=>id===round&&!ctrl.signal.aborted&&$('results')?.querySelector('.answer')&&![...$('results').querySelectorAll('.answer')].some(e=>e.value)
  CatalogJobs.predict(original).then(matches=>{
   if(!untouched())return
   const hints=StudioReason.question(original,questions,matches.map(m=>m.b))
   if(hints[0])$('results').querySelector('.answer').placeholder=hints[0][1]
  }).catch(()=>{})
  StudioReason.interpretBrief(original,ctrl.signal).then(({question})=>{
   if(!question||!untouched()||taskQuestions(original).length)return
   const label=$('results').querySelector('.answer').parentElement
   if(label.firstChild?.nodeType===3)label.firstChild.textContent=question
  }).catch(()=>{})
 }
 return
 }
 if(!assist&&!inspection&&practicalIntent(original)){
 $('results').textContent='Checking the catalog…'
 const ctrl=analysisCtrl=new AbortController()
 CatalogJobs.plan(original,{matches:[]},filter,null,ctrl.signal).then(plan=>{
 if(ctrl.signal.aborted)return
 projectPlan=StudioGuide.refine(plan,original,account.ratings,state,stack);found=makeRows(plan);analysisState={phase:'done'};paint();fillGaps(ctrl).then(()=>checkSources(plan,original,ctrl))
 });return
 }
 if(!assist)for(const t of [1,2])if(filter==='both'||+filter===t)found.push(...recommend(original,t,12))
 paint()
 if(assist)analyzeIdea();else quickDiscovery()
})
function card(x,i){
 const d=x.d,star=d.stars==null?'':(' · ★ '+d.stars.toLocaleString()+(d.fresh?'':' cached'))
 const desc=d.summary||(d.desc&&!d.desc.startsWith('Community skill from')&&!d.desc.startsWith('Explore '+d.name)?d.desc:'')
 const rating=account.ratings?.[d.key]
 return `<div class="pick">
 <div class="minor">${i===0?'<b>Top match</b> · ':''}${esc(d.t===1?d.repo:'GitHub repository')}${star}${rating?' · '+Number(rating.avg).toFixed(1)+'/5 ('+Number(rating.count)+')':''}</div>
 <h3>${esc(d.t===1?d.name:d.repo)}</h3>
 <div class="because">${esc(x.why)}</div>${advice(x)}
 ${!x.advice&&desc&&(d.summary||d.t===2||!d.prefix||d.repo==='anthropics/skills')?'<p>'+esc(desc)+'</p>':''}
 <div class="row">${btn(d.t===1?'Review skill':'Read README','read:'+d.key,'primary')}${btn('Download ZIP','download:'+d.key)}${btn('Apps & files','releases:'+d.key)}${stack.includes(d.key)?btn('In stack ✓','goto:5'):btn('+ Stack','add:'+d.key)}${d.t===1&&d.installed?'<span class="minor">Installed</span>':''}</div></div>`
}
function paint(){
 if(view!==0||!$('results'))return
 const intent=interpret(original)
 const groups=(filter==='both'?(intent.learn?[2,1]:[1,2]):[Number(filter)])
 const columns=groups.map(t=>{
 const items=found.filter(x=>x.d.t===t)
 const visibleCount=items.filter(x=>x.advice).length||6
 return '<div><h2>'+(t===1?'Skills to install':'Repositories to explore')+'</h2>'+(items.length?items.slice(0,visibleCount).map(card).join('')+(items.length>visibleCount?'<details><summary>More matches ('+(items.length-visibleCount)+')</summary>'+items.slice(visibleCount).map((x,i)=>card(x,i+visibleCount)).join('')+'</details>':''):box('No close '+(t===1?'skill':'repository')+' match. Try a specific tool or task.'))+'</div>'
 }).join('')
 const missing=analysisState?.phase==='done'?[]:intent.main.filter(w=>!found.some(x=>x.direct.includes(w))).slice(0,3)
 const query=intent.main.filter(w=>!projectWords.some(x=>tokens(x).includes(w))).slice(0,5).join(' ')
 const publicSearch=`${filter!=='1'?'<details class="external" '+(!found.length?'open':'')+'><summary>Search more repositories on GitHub</summary><div class="minor">Only the keywords below are sent to GitHub when you search.</div><div class="row"><input id="publicQuery" aria-label="Public GitHub keywords" maxlength="140" value="'+esc(query)+'">'+btn('Search GitHub','remote','primary')+'</div><div id="live"></div></details>':''}`
 if((assist||projectPlan?.solution)&&projectPlan&&analysisState?.phase==='done'){$('results').innerHTML=(githubStatus?box(githubStatus):'')+planHTML()+publicSearch;return}
 if(assist){$('results').innerHTML='<div id="aiPanel">'+aiPanel()+'</div>';return}
 $('results').innerHTML=`${githubStatus?box(githubStatus):''}<div id="aiPanel">${aiPanel()}</div><div class="row summary"><h2>${found.length?'Your shortlist':'Try a more specific search'}</h2>${found.length?btn('Copy idea & picks','share'):''}${stack.length?btn('My stack ('+stack.length+')','goto:5'):''}</div>
 <div class="minor">${missing.length?'No direct match for '+esc(missing.join(', '))+'. ':''}${intent.excluded.size?'Excluded '+esc([...intent.excluded].join(', '))+'. ':''}${analysisState?.phase==='done'?'AI picks appear first.':'Quick results use topics, stars and community feedback.'} Review the source before installing.</div>
 <div class="${groups.length===2?'columns':'single'}">${columns}</div>
 ${filter!=='1'?'<details class="external" '+(!found.length?'open':'')+'><summary>Search more repositories on GitHub</summary><div class="minor">Only the keywords below are sent to GitHub when you search.</div><div class="row"><input id="publicQuery" aria-label="Public GitHub keywords" maxlength="140" value="'+esc(query)+'">'+btn('Search GitHub','remote','primary')+'</div><div id="live"></div></details>':''}`
}
action('remote',async()=>{
 const q=$('publicQuery').value.trim(),el=$('live')
 if(!q)throw Error('Enter keywords for the public search.')
 el.textContent='Looking for active repositories…'
 try{
 const result=await apiCall('searchRepos',{q})
 if(!el.isConnected)return
 for(const d of result.items)if(!get(d.key))data.push(d)
 indexed=null;repoOptions();render()
 const words=tokens(q),ban=interpret(original).excluded
 const list=uniqueResources(result.items).filter(d=>!found.some(x=>resourceId(d)===resourceId(x.d))).map(item=>{const d=get(item.key),all=tokens([d.repo,d.desc,...(item.topics||[])].join(' '));return {d,all,hits:words.filter(w=>all.includes(w))}}).filter(x=>x.hits.length&&![...ban].some(w=>x.all.includes(w))).sort((a,b)=>b.hits.length-a.hits.length||(b.d.stars||0)-(a.d.stars||0)).slice(0,5)
 el.innerHTML=list.map((x,i)=>card({d:x.d,why:'Matches '+x.hits.join(', ')},i)).join('')||box('No close public results. Try fewer keywords.')
 }catch(e){el.textContent='GitHub search unavailable. '+e.message}
})
action('roadmap',()=>{
 const lines=[projectPlan.solution?'# Tools to try':'# Project plan',lastGoal,...projectPlan.assumptions,'']
 for(const n of projectPlan.need){
  lines.push('## '+(n.optional?'Optional · ':'')+n.label,n.why,n.evidence||'',stageContext(n),'- [ ] '+n.how)
  for(const d of n.items)lines.push('- [ ] Review '+d.name+' https://github.com/'+d.repo+(d.t===1?'/tree/'+d.rev+'/'+(d.prefix||''):''))
  lines.push(n.items.length?'- [ ] Verify '+n.label+' on a sample and record the result.':'- [ ] Find and validate a suitable tool.','')
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}))
 a.download='skillon-plan.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
})
async function copyPlan(){
 const lines=[lastGoal,...(inspection?[projectWords.join(', ')]:[]),...projectPlan.assumptions,'']
 for(const item of projectPlan.need){
 lines.push((item.optional?'Optional · ':'')+item.label,item.why,item.evidence||'',stageContext(item),item.how)
 for(const d of item.items)lines.push((d.t===1?d.name:d.repo)+' — https://github.com/'+d.repo+(d.t===1?'/blob/'+d.rev+'/'+d.prefix.split('/').map(encodeURIComponent).join('/')+'SKILL.md':''))
 lines.push('')
 }
 await navigator.clipboard.writeText(lines.join('\n'));note('Full plan copied with project steps and GitHub links.')
}

action('share',async()=>{
 if(projectPlan&&(assist||projectPlan.solution))return copyPlan()
 const lines=[lastGoal,analysisState?.workflow||'','']
 for(const t of [1,2])for(const x of found.filter(x=>x.d.t===t&&(!analysisState?.workflow||x.advice)).slice(0,2)){
 const d=x.d
 lines.push((t===1?'Skill · '+d.name:'Repository · '+d.repo)+' — '+(x.advice?.why||x.why),...(x.advice?[x.advice.how]:[]),'https://github.com/'+d.repo+(d.t===1?'/blob/'+d.rev+'/'+d.prefix.split('/').map(encodeURIComponent).join('/')+'SKILL.md':''),'')
 }
 await navigator.clipboard.writeText(lines.join('\n'));note('Copied your idea and the top picks with GitHub links.')
})
function stackPage(){
 return `<h1>My stacks</h1><p>Keep useful skills and repositories together. Only skills are installed.</p><input id="stackName" maxlength="70" aria-label="Stack name" placeholder="Name your stack" value="${esc(stackTitle)}"><div id="stackList"></div><div class="row">${btn('Save privately','save','primary')}${btn('Download skills ZIP','stackZip')}${btn('Install skills','batch')}${btn('Publish stack','publish')}${btn('Find more','goto:0','link')}</div><h2>Saved stacks</h2><div id="personal"></div><details><summary>Community stacks</summary><div id="shared"></div></details>`
}
window.addEventListener('catalogready',()=>{queueMicrotask(()=>{if(view===5)stackView();if(view===0&&lastGoal&&$('goal')?.value.trim()===lastGoal)actions.plan()})})


async function batch(keys){
 const dest=agent(),logs=[]
 if(!pairedKey)return showPair();if(!keys.length)throw Error('Select at least one skill.')
 for(const k of keys){
 const d=get(k)
 if(!d){logs.push('Missing listing');continue}
 if(d.installedAt?.includes(dest)){logs.push(d.name+' already present');continue}
 note('Installing '+d.name+' to '+dest+'…')
 try{
 await request('/install?key='+encodeURIComponent(k)+'&rev='+d.rev+'&agent='+encodeURIComponent(dest),{method:'POST',headers:{'X-Skillon':'install'}})
 d.installedAt.push(dest);logs.push(d.name+' installed')
 }catch(e){logs.push(d.name+' · '+e.message)}
 }
 applyTargets();if(view===5)stackView();note(logs.join(' / '))
}
function dnaReport(r){
 return `<div class="callout"><span class="score">${r.score}/100</span> · Documentation coverage · approximately ${r.tokens} tokens</div>${r.tests.map(([k,ok])=>'<div class="minor">'+(ok?'✓ ':'Missing · ')+esc(k)+'</div>').join('')}${r.flags.map(x=>'<div class="warning">'+esc(x)+'</div>').join('')}<p>Declared tools · ${esc(r.tools||'Not specified')}</p>`
}
function stackView(){
 const area=$('stackList');if(!area)return
 const install=$p.querySelector('[data-action=batch]');install.hidden=!stack.some(key=>get(key)?.t===1);$p.querySelector('[data-action=stackZip]').hidden=install.hidden
 area.innerHTML=stack.map(k=>{const d=get(k);return line(d?.name||'Unavailable',d?(d.t===1?'Skill · ':'Repository · ')+d.repo+(d.installed?' · Installed':''):'Missing from catalog',(d?btn('Review','read:'+k)+btn('Download ZIP','download:'+k)+btn('Apps & files','releases:'+k):'')+btn('Remove','remove:'+k))}).join('')||box('Add a skill or repository from Find matches.')
 $('personal').innerHTML=savedStacks.map((s,i)=>line(s.title,s.keys.length+' items',btn('Load','load:'+i)+btn('Delete','delete:'+i))).join('')||'<p>Your private stacks stay in this browser.</p>'
 const shared=account.stacks||[],following=account.following||[]
 $('shared').innerHTML='<p>'+(account.shared?'Connected to the shared ratings server.':'Local server only. Configure a shared hub to reach other PCs.')+'</p>'+([...shared].sort((a,b)=>Number(following.includes(b.login))-Number(following.includes(a.login))).map(s=>line(s.title,'@'+s.login+' · '+s.keys.length+' items',btn('Customize','loadShared:'+s.key)+(s.mine?btn('Unpublish','unpublish:'+s.key):btn(following.includes(s.login)?'Unfollow':'Follow','follow:'+s.login)))).join('')||'No published stacks yet.')
}
action('remove',key=>{stack=stack.filter(k=>k!==key);keep('current',stack);stackView()})
function loadStack(s){stack=[...s.keys];keep('current',stack);stackTitle=s.title;$('stackName').value=s.title;stackView()}
action('load',i=>loadStack(savedStacks[i]))
action('loadShared',id=>loadStack(account.stacks.find(s=>s.key===id)))
action('delete',i=>{savedStacks.splice(+i,1);keep('stacks',savedStacks);stackView()})
action('batch',()=>batch(stack.filter(key=>get(key)?.t===1)))
action('save',()=>{
 const title=$('stackName').value.trim()
 if(!title||!stack.length)throw Error('Name your stack and add at least one skill.')
 savedStacks.unshift({title,keys:[...stack]});keep('stacks',savedStacks);stackView();note('Saved privately.')
})
for(const op of ['publish','follow','unpublish'])action(op,async key=>{
 if(!account.login){$('login').click();return}
 const params=new URLSearchParams({key,author:key,title:$('stackName').value})
 stack.forEach(k=>params.append('item',k))
 updateAccount(await hub(op,'&'+params));stackView();note('Community updated.')
})
let scanNumber=0,inspection=null
function clearInspection(){
 scanNumber++;inspection=null;projectWords=[];confirmedGoal=''
 if(goal==='Project recommendations')goal=$('goal').value=''
 for(const id of ['file','htmlFile'])$(id).value=''
 $('tags').innerHTML=''
}
function tagView(){
 if(!inspection)return ''
 const {label,read,skipped,partial,evidence}=inspection
 return '<div class="callout"><div class="row"><b>'+esc(label)+'</b>'+btn('Remove','detach','link')+'</div><div class="minor">'+read+(read===1?' file':' files')+' read locally · '+skipped+' skipped · '+partial+' partially read</div>'+
 (projectWords.length?'<p>'+esc(projectWords.join(' · '))+'</p><details><summary>Why these requirements?</summary>'+projectWords.map(tag=>'<div class="minor"><b>'+esc(tag)+'</b> — '+esc(evidence.get(tag).join(', '))+'</div>').join('')+'</details>':'No recognizable requirements. Describe your goal or select another file.')+'</div>'
}
const fileKinds={py:'Python',ipynb:'Jupyter',tsx:'TypeScript',ts:'TypeScript',jsx:'React',js:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',rs:'Rust',go:'Golang',java:'Java',swift:'Swift',dart:'Flutter',vue:'Vue',tf:'Terraform',cs:'dotnet',sql:'SQL',php:'PHP',rb:'Ruby',kt:'Kotlin',gd:'Godot',godot:'Godot',css:'CSS',scss:'CSS',svelte:'Svelte',cpp:'C++'}
const codePatterns=[
 ['React',/\breact(?:-dom)?\b|useState\(|useEffect\(/i],['Next.js',/\bnext(?:js|\.js|\/|["'])/i],['Vue',/\bvue\b/i],['Angular',/@angular\/core/i],['Tailwind',/tailwind(?:css)?/i],['Bootstrap',/\bbootstrap(?:\.min)?\.(?:css|js)|["']bootstrap["']/i],
 ['Express',/\bexpress\b/i],['FastAPI',/\bfastapi\b/i],['Django',/\bdjango\b/i],['Flask',/\bflask\b/i],['API endpoints',/@(?:app|router)\.(?:get|post|delete|put|patch)\(|\b(?:app|router)\.(?:get|post|delete|put|patch)\s*\(|\bfetch\s*\(/i],
 ['Postgres',/postgres(?:ql)?|psycopg/i],['SQLite',/\bsqlite3?\b/i],['Supabase',/\bsupabase\b/i],['Prisma',/\bprisma\b/i],['Firebase',/\bfirebase\b/i],['MongoDB',/\bmongodb\b|mongoose/i],['SQL database',/\bsqlalchemy\b|create table\b/i],
 ['Stripe',/\bstripe\b|stripejs/i],['Authentication',/\b(?:oauth2?|nextauth|passport|jsonwebtoken|signInWith\w+|jwt)\b/i],['Playwright',/\bplaywright\b/i],['Pytest',/\bpytest\b/i],['Pandas',/\bpandas\b/i],['Machine learning',/tensorflow|sklearn|pytorch|scikit-learn/i],
 ['Excel',/openpyxl|xlsxwriter|read_excel|to_excel/i],['CSV',/read_csv|to_csv|import csv/i],['Charts',/chart\.js|\bchartjs\b|new Chart\(|recharts|plotly|matplotlib|d3\.js/i],['Maps',/leaflet|mapbox|google\.maps|navigator\.geolocation/i],['Three.js',/three\.js|THREE\.Scene|['"]three['"]/i],['Unity',/UnityEngine/i],['Docker',/\bdocker(?:file| compose)?\b/i],['PDF',/pdfjs|pdfkit|jspdf|pypdf|pdfplumber/i],['Chatbot',/chat\.completions|chatbot/i],['RAG',/langchain.*retriev|vectorstore|llama_index/i]
]
const featurePatterns=[
 ['Booking',/\b(book (?:now|an?|your|appointment)|reservations?|appointments?|bookings?|time slots?|schedule a|timetable)\b/i],
 ['Contact form',/\b(contact( us)?|enquir\w*|inquir\w*|request a demo|get in touch)\b/i],
 ['Education',/\b(courses?|lessons?|tuition|coaching|classroom|academy|institute|school|student portal)\b/i],
 ['Attendance',/\battendance\b/i],['Student portal',/\b(student portal|student login|lms)\b/i],
 ['Shopping cart',/\b(add to (?:bag|cart|basket)|shopping cart|buy now|ecommerce|online shop|online store|checkout|cart)\b/i],
 ['Payments',/\b(pay now|payment[s]?|checkout|billing)\b/i],['Login',/\b(login|log in|sign in|sign up|register account|password|authentication)\b/i],
 ['Inventory',/\b(inventory|stock levels?)\b/i],['Invoices',/\binvoic(?:es?|ing)\b/i],['Expense tracking',/\b(expenses?|budget|personal finance)\b/i],
 ['Dashboard',/\b(dashboard|analytics|charts?)\b/i],['Search bar',/\bsearch\b/i],['Portfolio',/\bportfolio\b/i],['Weather',/\bweather\b/i],
 ['Game',/\b(game|gameplay|player score|gameover|game over)\b/i],['3D',/\b3d\b/i],['Chatbot',/\b(chatbot|chat bot|chat assistant)\b/i],
 ['Notifications',/\b(notifications?|reminders?)\b/i],['PDF',/\bpdf\b/i],['Excel',/\bxlsx?\b|\bexcel\b/i],['CSV',/\bcsv\b/i],['Maps',/\b(maps?|gps)\b/i]
]
function inspectText(name,text,mark){
 const ext=name.split('.').pop().toLowerCase()
 const match=(rules,value)=>{for(const [label,re] of rules)if(re.test(value))mark(label)}
 const features=value=>match(featurePatterns,value.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' '))
 if(fileKinds[ext])mark(fileKinds[ext])
 if(/^dockerfile|^compose\.|docker-compose/i.test(name))mark('Docker')
 if(/^readme/i.test(name)){features(text.slice(0,8000));return}
 if(/^package\.json$/i.test(name)){
 try{
 const info=JSON.parse(text)
 features(String(info.description||''))
 text=JSON.stringify(Object.keys({...info.dependencies,...info.devDependencies,...info.peerDependencies}))
 }catch{}
 }
 if(/^(?:html?|xhtml)$/i.test(ext)){
 // Template contents stay inert. Never insert project markup into the live document.
 const template=document.createElement('template')
 template.innerHTML=text
 const dom=template.content
 mark('HTML website')
 if(dom.querySelector('form,input,textarea,select'))mark('HTML forms')
 if(dom.querySelector('form[action]:not([action=""]),form[onsubmit]'))mark('Form handling')
 if(dom.querySelector('input[type=password]'))mark('Login')
 if(dom.querySelector('input[type=search],[role=search]'))mark('Search bar')
 if(dom.querySelector('script:not([type]),script[type=module],script[type="text/javascript"]'))mark('JavaScript')
 if(dom.querySelector('style,link[rel=stylesheet],[style]'))mark('CSS')
 if(dom.querySelector('canvas'))mark('Canvas graphics')
 if(dom.querySelector('img:not([alt])'))mark('Missing image alt text')
 if(dom.querySelector('body,main,div,section,header')&&!dom.querySelector('meta[name=viewport]'))mark('Missing mobile viewport')
 const labels=[]
 for(const el of dom.querySelectorAll('title,h1,h2,h3,h4,p,th,button,label,legend,form,input,select,textarea,[aria-label],meta[name=description],a[href],section[id],canvas[id]')){
 if(el.matches('title,h1,h2,h3,h4,p,th,button,label,legend,a'))labels.push(el.textContent.slice(0,240))
 for(const key of ['id','name','aria-label','placeholder','action','content','href','onclick'])labels.push(el.getAttribute(key)||'')
 if(el.matches('input[type=submit]'))labels.push(el.value)
 }
 features(labels.join(' '))
 text=Array.from(dom.querySelectorAll('script,link,style'),el=>[el.getAttribute('src'),el.getAttribute('href'),el.textContent].join(' ')).join('\n')
 }
 if(/^(jsx|tsx|vue|svelte)$/.test(ext)||/<(?:html|form|button|main|div)\b/i.test(text))mark('Website')
 if(/<(?:form|input|textarea)\b/i.test(text))mark('HTML forms')
 if(/addEventListener\s*\(\s*['"]submit|\bonsubmit\s*=|\bhandleSubmit\b/i.test(text))mark('Form handling')
 if(/\b(?:vitest|jest|unittest|cypress)\b|\b(?:it|test|describe)\s*\(/.test(text)||/\.(spec|test)\./.test(name))mark('Automated tests')
 match(codePatterns,text)
 if(!/^(css|scss|json|toml|txt|ya?ml|lock)$/.test(ext))features(text.replace(/^\s*(?:\/\/|#).*$/gm,'').replace(/\.map\s*\(/g,'('))
}
action('project',async id=>{
 const selected=[...$(id).files]
 if(!selected.length)return
 stopAI();resetPlan();analysisState=null;lastGoal='';found=[]
 clearInspection()
 const ticket=scanNumber,panel=epoch
 const current=()=>view===0&&panel===epoch&&ticket===scanNumber
 $('results').innerHTML=''
 $('tags').textContent='Reading project files locally…'
 const priority=f=>/^(index\.html?|package\.json|requirements\.txt|readme.*|main\.\w+|app\.\w+)$/i.test(f.name)?0:/\.html?$/i.test(f.name)?1:2
 const files=selected.filter(f=>f.size&&!/(^|\/)(node_modules|\.git|dist|venv|\.venv|build|vendor|coverage|__pycache__|\.next|target|out|\.cache)\//i.test(f.webkitRelativePath)&&
 !/(^\.|\.min\.|lock\.json$|^secrets?\.|^credentials?\.)/i.test(f.name)&&
 (/\.(?:html?|xhtml|js|jsx|tsx?|mjs|cjs|vue|svelte|css|scss|py|ipynb|rs|go|java|swift|dart|tf|cs|sql|php|rb|kt|cpp|gd|godot)$/i.test(f.name)||/^(readme(?:\.md|\.txt)?|package\.json|requirements\.txt|pyproject\.toml|cargo\.toml|go\.mod|composer\.json|dockerfile|(?:docker-)?compose\.ya?ml)$/i.test(f.name)))
 .sort((a,b)=>priority(a)-priority(b))
 let budget=12*1024*1024,read=0,partial=0
 const evidence=new Map()
 for(const f of files.slice(0,400)){
 if(!budget||!current())break
 const bytes=Math.min(budget,f.size,/\.x?html?$/i.test(f.name)?2*1024*1024:160*1024)
 budget-=bytes
 try{
 const text=await f.slice(0,bytes).text()
 if(!current())return
 if(!text.trim()||text.includes('\0'))continue
 const tags=new Set()
 inspectText(f.name,text,tag=>tags.add(tag))
 read++
 if(bytes<f.size)partial++
 for(const tag of tags){
 if(!evidence.has(tag))evidence.set(tag,[])
 const sources=evidence.get(tag)
 if(sources.length<3)sources.push(f.webkitRelativePath||f.name)
 }
 }catch{continue}
 }
 if(!current())return
 inspection={label:id==='htmlFile'?selected[0].name:selected[0].webkitRelativePath.split('/')[0],read,partial,skipped:selected.length-read,evidence}
 projectWords=[...evidence.keys()]
 $('tags').innerHTML=tagView()
 if(projectWords.length)actions.plan()
})


const checks=new Map()
function review(){return `<div class="row">${btn('Rescan folder','diagnose','primary')}${view===7?btn('Check tracked updates','checkAll'):btn('View version history','goto:7')}</div><div id="report"></div>`}
let reports=[]
action('pair',()=>showPair())
action('diagnose',async()=>{
 const n=epoch
 note('Inspecting '+agent()+'…')
 if(!pairedKey){$('report').innerHTML=box('Use Connect PC to inspect the selected agent folder.')+btn('Connect PC','pair','primary');note('');return}
 const r=await apiCall('doctor')
 if(n!==epoch)return
 reports=r.items;checks.clear()
 const flagged=reports.filter(x=>x.flags.length).length
 $('report').innerHTML=box(reports.length+' folders in '+agent()+' · '+flagged+' to review · ~'+reports.reduce((s,x)=>s+(x.tokens||0),0).toLocaleString()+' tokens if all instructions are loaded')+
 compatibilityHTML(r)+reports.map((d,i)=>{
 const tracked=d.repo&&d.repo!=='Local draft',catalogRev=get(d.key)?.rev
 return `<div class="entry"><div class="body"><h3>${esc(d.slug)}</h3><div class="minor">${esc(d.repo||'Untracked folder')+(tracked&&catalogRev&&catalogRev!==d.versions.at(-1)?.rev?' · Catalog revision differs. Check for updates.':'')} · ${d.tokens?'~'+d.tokens+' tokens':'Not scanned'}</div>
 ${d.tests?'<details><summary>Documentation · '+d.score+'/100</summary>'+dnaReport({...d,flags:[]})+'</details>':''}
 ${d.flags.map(x=>'<div class="warning">'+esc(x)+'</div>').join('')}
 ${view===7?d.versions.map(v=>'<div class="minor">'+esc(new Date(v.time).toLocaleString())+' · '+esc(v.rev.slice(0,10))+'</div>').join(''):''}
 <div class="row">${tracked?btn('Check for updates','check:'+i):''}${view===7&&d.versions.length>1?btn('Restore previous version','rollback:'+i):''}${view===7?btn('Find alternatives','alternatives:'+i):''}</div><div id="change${i}"></div></div></div>`
 }).join('')+(reports.length?'<p class="minor">Static checks cover instruction text and linked files. Inspect scripts and external dependencies separately. Only new tracked installs have restorable history.</p>':btn('Find skills','goto:0'))
 note('')
})
action('alternatives',i=>{
 const d=reports[i]
 $('change'+i).innerHTML=rank(d.slug,1,6).filter(x=>x.key!==d.key).slice(0,3).map(x=>line(x.name,x.repo,skillButtons(x))).join('')||box('No close matches found.')
})
action('check',async i=>{
 const n=epoch,el=$('change'+i)
 el.textContent='Checking GitHub…'
 try{
 const c=await apiCall('compare',{slug:reports[i].slug})
 if(n!==epoch||!el.isConnected)return
 checks.set(+i,c)
 el.innerHTML=c.changes.length?box(c.changes.length+' changed files · '+c.rev.slice(0,10))+'<pre>'+esc(c.changes.join('\n'))+'</pre>'+(c.tools[0]!==c.tools[1]?'<div class="warning">Declared tools changed · '+esc(c.tools.join(' → '))+'</div>':'')+'<details><summary>Preview added lines</summary><pre>'+esc(c.added.join('\n'))+'</pre></details>'+btn('Back up and update','update:'+i,'primary'):'Up to date'
 }catch(e){el.textContent=e.message}
})
action('checkAll',async()=>{const n=epoch;for(const [i,d] of reports.entries()){if(n!==epoch)break;if(d.repo&&d.repo!=='Local draft')await actions.check(i)}})
for(const op of ['update','rollback'])action(op,async i=>{
 const c=checks.get(+i)
 if(op==='update'&&c&&!skillSafety.accept([{path:'changes.txt',bytes:new TextEncoder().encode(c.added.join('\n'))},...c.changes.map(path=>({path,bytes:new Uint8Array()}))],'Update'))return
 await apiCall(op,{slug:reports[i].slug,rev:c?.rev,old:c?.old})
 await actions.diagnose();note(op==='update'?'Updated. A backup is available.':'Previous version restored.')
})





function compatibilityHTML(r){
 const pairs=r.pairs||[]
 const failed=r.items.filter(d=>!d.tests).length
 return '<div class="reviewBox"><h2>Skill compatibility</h2><p>'+esc(agent())+' · '+(r.items.length-failed)+' inspected · '+failed+' unavailable</p>'+
 (pairs.length?pairs.map(x=>'<div class="conflict"><b>'+esc(x.a)+' ↔ '+esc(x.b)+'</b><div>'+x.reasons.map(esc).join(' · ')+'</div><p>'+esc(x.fix)+'</p></div>').join(''):r.items.length-failed<2?'<p>At least two readable skills are needed for comparison.</p>':'<p>No conflicting rules, duplicate names or closely matching triggers detected.</p>')+
 '<div class="minor">Checks instructions and activation descriptions locally. Runtime behavior can still differ.</div></div>'
}
function stageContext(n){
 if(!inspection)return ''
 const patterns=[
 [/Mobile layouts/,/Missing mobile viewport|HTML website|Website|CSS/],
 [/Accessibility/,/Missing image alt text|HTML forms|HTML website/],
 [/Scheduling/,/Booking/],[/Payment/,/Payments|Stripe/],[/Product and order/,/Shopping cart/],
 [/Identity/,/Login|Authentication/],[/Spreadsheet/,/CSV|Excel/],[/Charts/,/Charts|Dashboard/],
 [/Persistent data/,/database|SQLite|Postgres|MongoDB|Supabase/],[/interface|visitor journey/,/HTML website|Website|React|Vue/],
 [/Enquiries/,/Contact form|HTML forms/],[/Inventory/,/Inventory/],[/Document extraction/,/PDF/],
 [/React/,/React/],[/Conversation/,/Chatbot/],[/map|routes/i,/Maps/]
 ]
 const tag=projectWords.find(t=>n.why.startsWith('Detected '+t+' in '))||projectWords.find(t=>patterns.some(([label,signal])=>label.test(n.label)&&signal.test(t)))
 if(!tag)return ''
 return 'Review '+inspection.evidence.get(tag).join(', ')+' · '+tag
}
function capabilityReview(){
 if(!inspection){
 const tasks=projectPlan.need.filter(n=>!n.optional)
 const hasLabel=re=>tasks.some(n=>re.test(n.label))
 const checks=[]
 const check=(re,advice)=>{if(hasLabel(re))checks.push(advice)}
 check(/Scheduling/,'Try booking the last available slot from two accounts. Only one reservation should succeed.')
 check(/Payment/,'Retry the same payment confirmation. Verify that only one order is fulfilled.')
 check(/Identity/,'Sign in as a second user and confirm that private records remain isolated.')
 check(/Answers grounded/,'Ask a question missing from the source documents. Check that the answer admits the gap and gives no invented citation.')
 check(/Spreadsheet|Charts/,'Compare a known total with the exported or plotted result after filtering empty rows.')
 check(/game loop/,'Have someone play a complete round, restart and finish again without your help.')
 check(/visitor journey/,'Try the main action on a small screen with just a keyboard. Verify that the success state is visible.')
 const unresolved=tasks.filter(n=>!n.items.length)
 return checks.length||unresolved.length?'<details class="reviewBox"><summary>How to verify your plan ('+checks.length+' checks)</summary><ul>'+checks.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+unresolved.map(n=>'<p>Still needs a resource · '+esc(n.label)+'</p>').join('')+'</details>':''
 }
 const checks=[]
 const has=tag=>inspection.evidence.has(tag)
 function gap(trigger,expected,task){
 if(!has(trigger)||expected.some(has))return
 checks.push('<li><b>'+esc(trigger)+'</b> · '+esc(inspection.evidence.get(trigger)[0])+'<br>'+esc(task)+'</li>')
 }
 gap('HTML forms',['Form handling'],'No form action or submit handler detected. Submit an invalid entry, then a valid one and verify where the data goes.')
 gap('Login',['Authentication','Firebase','Supabase'],'A login control is present. Verify that a server rejects unauthenticated access to private pages.')
 gap('Shopping cart',['Payments','Stripe'],'If customers should pay online, connect the cart to checkout and test cancellation.')
 gap('Booking',['API endpoints','Form handling'],'Check that a booking reaches persistent storage and that two people cannot reserve the same slot.')
 gap('API endpoints',['Automated tests','Pytest','Playwright'],'Test one success, a bad request and a retry for the main endpoint.')
 gap('HTML website',['Automated tests','Playwright'],'Test navigation and the main action on a narrow screen. No automated browser checks were detected.')
 for(const tag of ['Missing mobile viewport','Missing image alt text'])if(has(tag))checks.push('<li><b>'+esc(tag)+'</b> · '+inspection.evidence.get(tag).map(esc).join(', ')+'</li>')
 return '<details class="reviewBox" open><summary>Project checks ('+checks.length+')</summary><p>These checks use only the files read. Other files or a separate service may already cover them.</p>'+(checks.length?'<ul>'+checks.join('')+'</ul>':'No additional gaps detected by the current checks.')+'</details>'
}


// Home search stays on this machine. Only an explicit GitHub search sends the query outside.
let searchTimer,searchRevision=0,searchAbort
function clearMeaning(){
 clearTimeout(searchTimer)
 searchRevision++
 searchAbort?.abort()
 window.meaning=null
 $('meaningStatus').replaceChildren()
}
function searchMeaning(immediate=false){
 clearMeaning()
 const q=$('query').value.trim()
 if(!q||(!immediate&&q.split(/\s+/).length<3)||/^[\w.-]+\/[\w.-]+$/.test(q))return
 const version=searchRevision
 const status=$('meaningStatus')
 status.textContent='Finding related skills and repositories locally…'
 searchTimer=setTimeout(async()=>{
 const ctrl=searchAbort=new AbortController()
 const current=()=>version===searchRevision&&q===$('query').value.trim()
 const expanded=q.replace(/\b(?:turn|make|build|create) (?:an? )?(?:online )?(?:store|shop)\b/gi,'online shop')
 .replace(/\b(?:reserve|book) (?:a |an )?(?:time|visit|slot|session|meeting|appointment)s?\b/gi,'appointment booking')
 .replace(/\b(?:receipts?|scans?) (?:to|into|from) (?:a )?(?:spreadsheet|excel)\b/gi,'OCR receipts Excel')
 .replace(/\b(?:take|accept|collect) (?:money|cards?|credit cards?)\b/gi,'payments')
 .replace(/\b(?:talk|chat) (?:with|to) (?:my |a )?pdfs?\b/gi,'PDF chatbot retrieval')
 const result=await aiRequest('semantic',{idea:expanded},ctrl.signal).catch(()=>null)
 if(!current())return
 const fresh=[]
 const plan=await CatalogJobs.plan(expanded,result||{matches:[]},'both',null,ctrl.signal,fresh)
 if(!current())return
 const ranks=new Map()
 const put=(d,rank)=>ranks.set(d.key,Math.max(ranks.get(d.key)||0,rank))
 const intent=interpret(expanded)
 const candidates=[...recommend(expanded,1,12),...recommend(expanded,2,12)]
 const specific=new Set(intent.main.filter(x=>!['turn','convert','parents','members','clients','friends','teachers','students','making','website','tool','create','web','online','software','people','design','business','simple','build','project','good'].includes(x)))
 const overlap=d=>tokens([d.name,d.repo,d.summary||'',d.t===2?d.desc:'',...(d.topics||[])].join(' ')).filter(w=>specific.has(w)).length
 const relevant=d=>{
 const label=d.name.toLowerCase()
 if(specific.has('appointment')&&!/schedul|appoint|booking|calendar|reserv|time slot|cal.com/i.test([label,d.repo,d.summary||'',d.t===2?d.desc:''].join(' '))&&!tokens(label).some(w=>specific.has(w)))return false
 if(specific.has('schedule')&&/\bbook(s)?\b/.test(label)&&!/(booking|appointment|calendar|schedule)/.test(label))return false
 if(specific.has('receipt')&&/\b(bug|agent|decision)\b/.test(label))return false
 return ![...intent.excluded].some(w=>tokens(d.name+' '+d.repo+' '+d.desc).includes(w))
 }
 for(const {d,score,direct,exact} of fresh){
  if(!relevant(d)||!overlap(d))continue
  if(exact||direct>=Math.min(2,specific.size)&&score>=.65)put(d,(exact?150:35)+score*32)
 }
 for(const step of plan.need)for(const d of step.items)if(relevant(d))put(d,(step.optional?30:85)+Math.min(5,overlap(d))*8)
 for(const x of candidates)if(relevant(x.d)&&overlap(x.d)>0&&x.direct.some(w=>specific.has(w)))put(x.d,18+Math.min(5,overlap(x.d))*7+Math.min(10,x.score/5))
 const byKey=new Map(data.map(d=>[d.key,d]))
 for(const [key,score] of result?.matches?.[0]||[]){
 const d=byKey.get(key)
 if(!d||!relevant(d)||score<.62||(!overlap(d)&&score<.8))continue
 put(d,(ranks.get(key)||0)+score*26)
 }
 if(!current())return
 window.meaning={q,ranks}
 status.textContent=(result?'Local AI':'Local keyword expansion')+' · '+(ranks.size?'Related results included. ':'No close related matches. ')
 const exact=document.createElement('button')
 exact.textContent='Use keywords only'
 exact.onclick=()=>{clearMeaning();render()}
 status.append(exact)
 render()
 },immediate?0:310)
}
window.addEventListener('catalogready',()=>{if(window.meaning||$('meaningStatus').textContent.startsWith('Finding related'))searchMeaning(true)})
$('query').addEventListener('input',()=>searchMeaning())
$('query').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchMeaning(true)}})

let interests=local('interests',[])
if(!Array.isArray(interests))interests=[]
const panel=$('forYou')
$('personalPicks').addEventListener('click',e=>{
 const b=e.target.closest('button[data-pick]')
 if(b)openItem(Number(b.dataset.pick))
})
const editor=$('interests')
$('chooseTopics').onclick=()=>{
 $('interestList').innerHTML=topicGroups.map(([title,ids])=>'<fieldset><legend>'+esc(title)+'</legend>'+ids.map(i=>'<label><input type="checkbox" value="'+i+'" '+(interests.includes(i)?'checked':'')+'>'+esc(categories[i])+'</label>').join('')+'</fieldset>').join('')
 editor.showModal()
}
$('clearInterests').onclick=()=>editor.querySelectorAll('input').forEach(el=>el.checked=false)
$('applyInterests').onclick=()=>{
 interests=[...editor.querySelectorAll('input:checked')].map(el=>Number(el.value))
 keep('interests',interests)
 editor.close()
 render()
}
function personalize(rows){
 panel.hidden=!!($('lens').value||$('tagFilter').value||mode||only||cat||searchSet||$('query').value.trim()||$('repo').value||page>1)
 if(panel.hidden)return
 const weights=new Map(),reasons=new Map()
 function learn(id,score,reason){
 if((weights.get(id)||0)<score){weights.set(id,score);reasons.set(id,reason)}
 }
 for(const i of interests)learn(i,10,'Your interest')
 for(const d of data){
 if(!d.installed&&!state[d.key]?.saved)continue
 for(const i of resourceCategories(d).slice(0,3))learn(i,d.installed?4:5,d.installed?'Installed skills':'Saved resources')
 }
 const picks=[],used=new Set(),sources=new Set()
 const pool=!weights.size?[]:rows.filter(d=>!d.installed&&!state[d.key]?.saved).map(d=>{
 const ids=resourceCategories(d).filter(i=>weights.has(i)).sort((a,b)=>weights.get(b)-weights.get(a))
 if(!ids.length)return null
 const id=ids[0]
 const title=categoryRules[id-1].test(d.name.toLowerCase().replace(/[^a-z0-9]+/g,' '))
 const score=weights.get(id)+(title?2:0)+(d.summary?1:0)+Math.min(1.4,Math.log10((d.stars||0)+1)*.23)+(account.ratings[d.key]?.avg||0)*.15+(d.pushedAt&&Date.parse(d.pushedAt)>Date.now()-180*86400000 ? .4 : 0)
 return {d,id,score}
 }).filter(Boolean).sort((a,b)=>b.score-a.score)
 for(const varied of [true,false,null])for(const x of pool){
 if(picks.length>=3)break
 if(varied!==null&&interests.length&&!interests.includes(x.id))continue
 if(picks.includes(x)||sources.has(x.d.repo)||(varied&&used.has(x.id)))continue
 picks.push(x);sources.add(x.d.repo);used.add(x.id)
 }
 $('personalPicks').innerHTML=picks.map(({d,id})=>'<button data-pick="'+data.indexOf(d)+'"><small>'+esc(reasons.get(id))+' · '+esc(categories[id])+'</small><b>'+esc(d.name)+'</b><small>'+esc(d.t===1?'Skill':'Repository')+' · '+esc(d.repo)+'</small></button>').join('')||'<div class="minor">Choose topics to get suggestions here. Saved resources and skills installed for '+esc(agent())+' also guide your picks.</div>'
 $('chooseTopics').textContent=interests.length?'Edit interests ('+interests.length+')':'Choose interests'
}
window.personalize=personalize
render()

function reviewResource(d,review){
 const el=$('resourceReview')
 if(!review)return
 el.hidden=false
 const issues=review.flags.filter(f=>!f.startsWith('Consider moving'))
 const scriptInfo=review.scriptCount===undefined?'Package file list unavailable':review.scriptCount+' potential scripts or executables'+(review.scripts?.length?' · '+review.scripts.map(esc).join(', '):'')
 const time=d.pushedAt?'Last push '+new Date(d.pushedAt).toLocaleDateString():'Activity not checked'
 el.innerHTML='<b>Trust & maintenance</b><div class="minor">'+esc(d.repo)+' · '+(d.rev?'Revision '+esc(d.rev.slice(0,9)):'Default branch')+'</div>'+
 (d.t===1?'<p>Declared tools · '+esc(review.tools||'Not specified')+'</p><div>'+scriptInfo+'</div>':'')+
 (issues.length?issues.map(x=>'<div class="warning">'+esc(x)+'</div>').join(''):'<div>No warning patterns found in this document.</div>')+
 '<div class="minor">Static document checks only. Review scripts and permissions before use.</div><div class="row"><span class="activity">'+esc(time)+'</span><button>Check GitHub activity</button></div>'
 const button=el.querySelector('button'),activity=el.querySelector('.activity')
 button.onclick=async()=>{
 button.disabled=true
 try{
 const meta=await apiCall('maintenance',{key:d.key})
 const push=Date.parse(meta.pushed)
 activity.textContent=[meta.archived?'Archived':'Active repository',push?'Last push '+new Date(push).toLocaleDateString():'No push date',push&&Date.now()-push>365*86400000?'No push in over a year':'',meta.license?'License '+meta.license:'License unknown',Number.isFinite(meta.stars)?meta.stars.toLocaleString()+' stars':''].filter(Boolean).join(' · ')
 }catch{activity.textContent=time+' · GitHub unavailable or rate limited.'}
 finally{button.disabled=false}
 }
}
window.reviewResource=reviewResource

