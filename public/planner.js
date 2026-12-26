'use strict'
// Each step describes a deliverable. Names below are lookup hints, never fabricated results.
function makePlan(idea,rows,semantic,kind,ratings={},inspection=null,hintsOut=null){
 const {text:positive,excluded}=studioIntent(idea)
 const text=positive.toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ')
 const has=re=>re.test(text)
 const website=has(/\b(web\s*(site|page|app)s?|site|landing page|web development|online portal|web portal|web platform|frontend|front end)\b/)
 const game=has(/\b(games?|gaming|gamedev|godot|unity|unreal engine|platformer|rpg)\b/)
 const education=has(/\b(coaching|institute|academy|classes|tutoring|tuition|education|courses?|school|teachers?|students?)\b/)&&(!game||website)
 const app=has(/\b(app|application|platform|software|saas|portal|system|dashboard)\b/)
 const shop=has(/\b(e ?commerce|online store|online shop|web shop|checkout|shopping cart|storefront)\b/)
 const need=[],assumptions=[],tags=[]
 const skills=new Map(),repos=new Map(),scores=new Map(),byKey=new Map()
 for(const list of semantic.matches||[])for(const [k,score] of list)scores.set(k,Math.max(score,scores.get(k)||0))
 for(const d of rows){
 if(kind!=='both'&&d.t!==+kind)continue
 const name=(d.slug||d.repo).toLowerCase()
 if(excluded.size){
 const words=(name+' '+d.repo+' '+(d.summary||'')+' '+(d.t===2?d.desc:'')).toLowerCase().split(/[^a-z0-9.]+/)
 const tags=tokens(d.name+' '+(d.topics||[]).join(' '))
 if([...excluded].some(w=>words.includes(w)||tags.includes(w)||name.includes(w+'-')||name.includes('/'+w)))continue
 }
 byKey.set(d.key,d)
 if(d.t===2)repos.set(name,d)
 else{
 if(!skills.has(name))skills.set(name,[])
 skills.get(name).push(d)
 }
 }
 const quality=d=>(scores.get(d.key)||0)*10+Math.min(1,(ratings[d.key]?.count||0)/8)*(ratings[d.key]?.avg||0)*.2+(d.summary?1.6:0)+(d.project?1:0)+Math.log10(1+(d.stars||0))*.12+(ratings[d.key]?.avg||0)*.1+(typeof StudioGuide==='undefined'?0:StudioGuide.preferences(d,ratings,typeof state==='undefined'?{}:state,typeof stack==='undefined'?[]:stack))
 function add(label,skillHints,repoHints,why,how,optional=false){
 if(need.some(n=>n.label===label))return
 if(hintsOut)for(const k of (skillHints+" "+repoHints).split(" "))if(k)hintsOut.add(k.toLowerCase())
 const candidates=[]
 for(const [type,hints] of [[1,skillHints],[2,repoHints]]){
 if(kind!=='both'&&type!==+kind)continue
 const choices=hints.split(' ').filter(Boolean).flatMap((k,i)=>{
 const matches=type===1?skills.get(k):[repos.get(k)].filter(Boolean)
 return (matches||[]).map(d=>({d,rank:quality(d)-i*9}))
 }).sort((a,b)=>b.rank-a.rank)
 const picked=choices.find(c=>!need.some(n=>n.items.some(d=>resourceId(d)===resourceId(c.d))))
 if(picked)candidates.push(picked.d)
 }
 if(!candidates.length&&(optional||kind!=='both'||(skillHints+' '+repoHints).split(' ').some(h=>need.some(n=>n.items.some(d=>h===(d.slug||d.repo.toLowerCase()))))))return
 need.push({label,items:candidates,why,how,optional})
 }
 if(game){
 const dim=has(/\b3\s*d\b|three dimensional/),pix=has(/low\s*res|pixel|retro|8 bit|16 bit|ps1|psx/),poly=has(/low\s*poly/)
 const web=has(/browser|webgl|three\.?js|web game|html website/),multi=has(/multiplayer|co op|play together|online game|networked|pvp/)
 const engine=has(/\bunity\b/)?'Unity':has(/unreal/)?'Unreal':web?'Web':has(/godot/)||!excluded.has('godot')?'Godot':''
 tags.push(dim?'3D game':'Game',...(pix?['Low resolution']:[]))
 if(engine==='Godot'&&!has(/godot/))assumptions.push('Godot is the suggested starting engine. Specify a different engine in your idea to change it.')
 const friends=has(/friends|classmates/)
 if(friends&&!multi&&!excluded.has('multiplayer'))assumptions.push('Sharing a playable build with friends is included. Online multiplayer is optional.')
 add('Define the game loop','game-design game-development','','A small playable loop lets you test the idea before making all the art.',friends?'Write a one-minute challenge for classmates with one objective, one obstacle and a restart button. Ask a friend to play without instructions.':'Describe the win condition, controls and restart flow. Build a single playable encounter first.')
 const spec={
 Godot:[dim?'godot-3d-essentials 3d-games':has(/2d/)?'godot-2d-movement 2d-games':'godot-nodes-scenes godot-gdscript','godotengine/godot-demo-projects godotengine/godot'],
 Unity:['unity-developer unity-csharp-scripting',''],Unreal:['unreal-blueprints unreal-cpp-gameplay',''],Web:[dim?'threejs-fundamentals threejs-scene-setup':'web-games develop-web-game','']
 }[engine]||['game-development','']
 add('Prototype the '+(dim?'3D ':'')+'scene',...spec,'Start with the camera and a controllable player so movement feels right.',dim?'Use a floor, three box obstacles and a camera. Walk the player around them and check that the camera never loses the player.':'Build one room with a start and finish. Test movement before adding visual effects.')
 if(pix)add('Set the pixel resolution',engine==='Godot'?'godot-shaders game-art':'game-art threejs-postprocessing',engine==='Godot'?'godotengine/godot-docs':'','A low-resolution look depends on the render target and texture filtering. A low polygon count alone will not create it.','Try a 320 × 180 internal render target and scale it up by whole numbers with nearest-neighbor filtering. Compare moving edges and text at 640 × 360.')
 if(dim||pix)add('Create readable game assets',pix?'blender-pixel-art-style game-art':poly?'blender-lowpoly-style game-art':'game-art create-game-assets','','Simple silhouettes and consistent textures make objects recognizable during play.','Make one player model and one prop. Compare their silhouettes at the actual game resolution before making a full asset library.')
 if(dim&&engine==='Godot')add('Movement and collisions','godot-physics godot-gdscript','','A 3D character needs predictable movement and collision boundaries.','Add collision shapes to the player and floor. Test corners, ramps, falling and respawning.')
 if((poly||pix&&dim)&&!excluded.has('blender'))add('Low-poly art direction','blender-lowpoly-style','','Use this if you also want simple geometry. It is separate from pixel resolution.','Try flat shading on a single prop and compare it with the textured version.',!poly)
 add('Controls and HUD',engine==='Unity'?'unity-input-system game-ui-ux':'game-ui-ux godot-ui-control','','Players need to understand the controls and read the score.','Keep the HUD legible at the smallest target size. Show the movement keys and allow a quick restart.')
 if((multi||friends)&&!excluded.has('multiplayer'))add('Multiplayer sessions',engine==='Godot'?'godot-multiplayer multiplayer':'multiplayer','','Only needed if friends should play in the same session.','Start with two local clients. Verify both agree on player positions, score and what happens when one disconnects.',!multi)
 add('Test frame rate','gamedev-performance-optimization','','Graphics settings alone do not guarantee smooth play.','Measure frame time on the slowest target device. Compare one busy scene before and after changing shadows and draw distance.')
 add('Share a playable build',engine==='Godot'?'godot-export':engine==='Unity'?'unity-build-pipeline':engine==='Unreal'?'unreal-packaging':'web-games',engine==='Godot'?'godotengine/godot':'','Friends should be able to run the game without an editor.','Pick the target platform, export a test build and open it on a second device. Verify startup, controls, sound and restart.')
 }
 if((website||shop)&&!(inspection&&game)){
 tags.push(education?'Education website':shop?'Storefront':'Website')
 if(education&&!has(/portal|login|payment|dashboard|lms|account/))assumptions.push('This plan starts with a public institute website. Logins, online courses and payments are optional.')
 const template=education&&!has(/react|next\.?js|wordpress|vue|angular/)?'themefisher/educenter-hugo':''
 if(!inspection||education) add(education?'Course catalogue and navigation':'Plan the main page','landing-page-design frontend-design',template||(shop?'vercel/commerce':has(/\bastro\b/)?'withastro/astro':''),education?'Students and parents need to compare courses and find the right batch.':'A clear page structure connects the main offer to one action.',education?'Create Home, Courses, Faculty, Batch timings and Contact pages. Prototype one course with subject, eligibility, duration, fee information and a demo-class link.':'Sketch the first screen, main benefits and call to action. Test whether a new visitor knows what to do next.')
 if(education)add('Course and faculty copy','landing-page-copy copywriting','','Visitors need specifics to decide whether a programme suits them.','Draft one course description, a sample timetable and a faculty profile. Mark unknown dates, prices and results for verification.')
 add('Build the interface','frontend-design web-design-guidelines',has(/tailwind/)?'themesberg/flowbite':'','A consistent interface keeps the main action easy to find.',education?'Build reusable course cards, a faculty section, a batch list and a visible enquiry button. Use real institute information.':'Build a reusable navigation bar, content cards and one primary action. Include empty and loading states.')
 add('Mobile layouts','responsive-design web-design-guidelines',has(/learn|beginner|tutorial|basics|css|html/)?'mdn/learning-area':'','Visitors should be able to use the site on a phone.',education?'Test at 360, 768 and 1280 pixels. Turn wide timetables into stacked batch cards and keep phone and enquiry links easy to tap.':'Test small phones, tablets and desktop widths. Fix overflowing text and undersized controls.')
 if(education||has(/enquir|inquir|contact|lead|admission/))add('Enquiries and demo requests','form-cro multi-step-form-design','formbricks/formbricks','A short form helps prospective customers reach the right person.',education?'Ask for a contact method, preferred course and batch. Connect the form to an inbox or backend, then verify a test enquiry arrives exactly once.':'Make a minimal contact form, connect a submission handler and test empty, invalid and valid entries.')
 if(education||has(/local seo|local business|google maps|near me/))add('Local discovery','local-seo-manager local-seo-audit-checklist','','Nearby visitors need accurate location, hours and contact details.','Use the same verified institute name, address, phone and opening hours across the contact page and business listing. Add directions.',!has(/seo|location|maps|local search/))
 add('Accessibility','accessibility-compliance accessibility-auditor','','Keyboard and screen-reader users need working navigation and forms.','Label inputs and errors, verify focus order and check text contrast on the main page.')
 add('Test the visitor journey','webapp-testing','microsoft/playwright','Check the most important path before publishing.',education?'Test opening a course on mobile, selecting a batch, submitting a demo request and seeing confirmation.':'Automate the main navigation and primary action on mobile and desktop. Verify the result after submission.')
 if(!inspection||has(/publish|deploy|hosting/))add('Publish the site','deployment-procedures deploy-to-vercel','','A working preview helps catch broken links and configuration errors.','Build a preview on a static host or the selected framework host. Check links, form delivery, HTTPS and domain settings before launch.')
 if(education&&!has(/public only|public site only/)&&!['portal','lms','login','accounts'].some(w=>excluded.has(w)))add('Student learning portal',has(/login|role|account/)?'':'auth-implementation-patterns','frappe/lms','A learning platform is useful for private lessons, progress and assessments.','Only add this if students need accounts. Pilot one course with teacher and learner roles.',!has(/portal|lms|online lessons|student login|quiz|assessment/))
 }

 if(inspection){
 const detected=tag=>inspection.evidence.has(tag)
 assumptions.push('Based on '+inspection.read+' local files. These suggestions describe features to review, not a guarantee that anything is missing.')
 const review=(tag,label,skill,how)=>{
 if(detected(tag))add(label,skill,'','Detected '+tag+' in '+inspection.evidence.get(tag)[0]+'.',how)
 }
 review('HTML forms','Validate form submissions','html-form-submit-intent form-cro','Check each field label and required value. Submit with Enter and verify both error and success messages.')
 if(website)review('JavaScript','Review browser interactions','javascript-pro javascript-testing-patterns','Try the main interaction twice. Check for duplicate listeners, stale state and errors in the browser console.')
 else review('JavaScript','Review JavaScript logic','javascript-testing-patterns javascript-pro','Run a test with one valid input and one malformed input. Check asynchronous error handling.')
 review('SQLite','Check SQLite storage','sqlite-development','Exercise the main query against a temporary database. Check constraints and how duplicate records are handled.')
 review('TypeScript','Check TypeScript boundaries','typescript-expert typescript-pro','Check the types of inputs and API responses, including missing values.')
 review('Tailwind','Review utility styles','tailwind-patterns tailwind-design-system','Check responsive classes at the smallest and largest supported widths.')
 review('Vue','Review Vue components','vue-patterns','Trace props and events through the main interaction. Check loading and error states.')
 review('Python','Review Python modules','python-patterns python-pro','Trace a sample input through the entry point and add a test for the first transformation.')
 review('FastAPI','Validate FastAPI routes','fastapi-patterns fastapi-pro','Test a successful request and a missing required field against a local route.')
 review('Django','Review Django views','django-patterns django-pro','Trace the main URL to its view and check permissions and form validation.')
 review('Express','Check request handling','nodejs-backend-patterns','Verify middleware order, input validation and error responses on a sample route.')
 review('API endpoints','Review API contracts','api-design-principles api-patterns','Compare the request and response shapes on both sides. Handle unavailable endpoints and invalid requests.')
 review('Pytest','Exercise Python edge cases','pytest-skill pytest-coverage','Add a regression case using a fixture and run it with the existing suite.')
 review('Three.js','Review the 3D scene','threejs-fundamentals','Check camera sizing and frame rate after a resize and clean up unused materials.')
 review('MongoDB','Review document storage','mongodb','Check a sample document against the data used by the main query.')
 review('Docker','Verify the container build','docker-patterns docker-expert','Check the runtime dependencies and confirm the application starts with the documented configuration.')
 for(const n of need){
 if(n.label==='Accessibility'&&detected('Missing image alt text'))n.how='At least one image has no alt attribute. Describe informative images and use an empty alt attribute on decorative ones. Then check keyboard navigation.'
 if(n.label==='Mobile layouts'&&detected('Missing mobile viewport'))n.how='Check the viewport meta tag in the HTML head. Set width=device-width and initial-scale=1, then test at 360 pixels.'
 if(n.label==='Build the interface')n.how='Review the existing page structure. Check heading order, navigation and focus states before changing the layout.'
 }
 }

 const visualInput=has(/\b(camera|webcam|photos?|images?|video frames?)\b/)
 const recognize=has(/\b(recogni[sz]\w*|identif\w*|classif\w*|detect\w*|predict\w*)\b/)
 const offline=has(/\b(offline|on device|local only|without internet)\b/)
 const model=recognize&&visualInput||has(/\b(?:inference|neural network|machine learning|llm|model training)\b/)
 if(visualInput&&recognize){
  add('Capture and prepare images','computer-vision opencv','opencv/opencv','The model needs inputs with consistent dimensions, orientation and color.','Test a sample image, a rotated photo and a low-light capture. Confirm preprocessing matches the model input.')
  add('Validate the recognition model','machine-learning-engineer ml-engineer','pytorch/vision tensorflow/models','Check how the model handles unfamiliar subjects before using its output.','Keep separate test examples for each label. Measure false matches and let the app show an uncertain result.')
 }
 if(offline&&model)add('Run inference offline','onnx-runtime tensorflow-lite','microsoft/onnxruntime tensorflow/tensorflow','Inference must run within the target device’s memory and processing limits.','Try a small compatible model with networking disabled. Measure startup time, peak memory and prediction quality on the target device.')
 if(offline&&(app||website)&&has(/\b(save|store|records?|history|database|sync|data)\b/))
  add('Local data and recovery','sqlite-development indexeddb','sqlite/sqlite dexie/dexie.js','Work must survive closing the application without a connection.','Save a test record in local storage, restart offline and read it back. Check what happens when two copies change.')
 if(has(/\b(?:transcri\w*|speech to text)\b/))
  add('Speech transcription','audio-transcriber speech-to-text','openai/whisper ggml-org/whisper.cpp','The next step needs a transcript in the expected language and format.','Use a short audio sample with a known transcript. Verify timing, names and background noise before processing long recordings.')
 const requirements=[
 [/\b(?:telegram)\b.*(?:alert|bot|notify|message)|\bbot\b.*telegram/,'Telegram bot','telegram-bot-builder telegram-bot-messaging','python-telegram-bot/python-telegram-bot','Deliver updates to the right conversation.','Use a private test chat. Send one sample alert, then check that a retry does not duplicate it.'],
 [/\b(?:opencv|object detection|computer vision|image recognition)\b/,'Computer vision','opencv','opencv/opencv spmallick/learnopencv','A frame pipeline lets you test detection independently of the camera.','Run the detector on one labelled frame. Compare misses and false positives before measuring live frame rate.'],
 [/\b(?:resize|crop|compress|exif|watermark|resizing|thumbnail)\w*\b.*\b(?:jpeg|png|photos?|images?)\b|\b(?:jpeg|png|photos?|images?)\b.*\b(?:resize|crop|compress|exif|watermark|resizing|thumbnail)\w*\b/,'Image processing','image-processing image-optimization',has(/\bpython\b/)?'python-pillow/pillow':'imagemagick/imagemagick','Batch edits should preserve the originals and produce consistent output.',has(/\bexif\b/)?'Resize a copy, strip EXIF metadata and verify orientation, dimensions and the absence of GPS tags.':'Process one copy and compare the dimensions and quality before running a batch.'],
 [/\b(?:barcodes?|qr codes?)\b/,'Code scanning','barcode-scanner qr-code-scanner',has(/flutter/)?'juliansteenbakker/mobile_scanner':'zxing/zxing','A scan should resolve to the right record.','Scan a known code, an unknown code and a duplicate. Check the result for each.'],
 [/\b(?:recipes?|meal plan\w*|grocery list)\b/,'Recipes and ingredients','recipe-manager meal-planning','mealie-recipes/mealie tandoorrecipes/recipes','Ingredient quantities need consistent units before combining recipes.','Scale two recipes to the same serving count. Combine matching ingredients and verify the shopping list by hand.'],

 [/\b(transcrib(?:e|ing)|whisper|transcription|speech to text|audio to text)\b/,'Audio transcription','multimodal-whisper transcribe audio-transcriber','openai/whisper','A transcript provides text you can search, edit or turn into captions.','Transcribe one short recording. Check names and timing against the audio before processing a full recording.'],
 [/\bdiscord\b.*\bbot\b|\bbot\b.*\bdiscord\b/,'Discord bot','discord-bot-architect','','The bot needs a defined set of commands and events.','Try one command in a private test server and verify that it only responds in the intended channel.'],
 [/\breact\b(?! native)|next\.?js/,'React component architecture','react-best-practices react-patterns','','Make the interface reusable and avoid unnecessary data loading.','Split the primary screen into components and test loading, empty and error states.'],
 [/resume|\bcv\b/,'Build the résumé','resume-section-builder resume-formatter','amruthpillai/reactive-resume','Use one data structure for editing and exporting a résumé.','Create one experience entry with role, dates and outcomes. Check the PDF and onscreen rendering.'],
 [/job description|resume.*job|match.*cv/,'Match job requirements','job-description-analyzer resume-tailor','','Separate job requirements from information the candidate actually provided.','Compare a sample vacancy and résumé. List supported skills and flag missing evidence without inventing experience.'],
 [/weather|temperature forecast/,'Weather data','openweather-api-automation','','The forecast view needs a reliable source of local observations.','Test a city lookup and show the timestamp, units and unavailable-data state. Check the provider’s access requirements.'],
 [/food delivery|restaurant order|delivery app/,'Orders and fulfilment','database-schema-designer','medusajs/medusa','Every order needs a consistent state from checkout to delivery.','Model the menu, cart, order and courier. Check that cancelled orders cannot be dispatched.'],
 [/food delivery|live location|driver tracking/,'Delivery map','google-maps-automation','organicmaps/organicmaps','Route display and location updates are distinct from checkout.','Prototype a route with simulated coordinates. Test location permission denial and stale positions.'],
 [/firebase/,'Firebase integration','firebase-basics firebase','','Connect the application to the requested backend.','Create a development project, define data access rules and verify two users cannot access each other’s private records.'],
 [/search bar|semantic search|search engine|vector search/,'Search relevance','hybrid-search-implementation similarity-search-patterns','','Users may describe a concept without typing the exact title.','Prepare ten queries with expected matches. Compare keyword and semantic retrieval and inspect false positives.'],

 [/booking|reserv|appointment|time slot|scheduling|calendar|timetable/,'Scheduling and availability','scheduler-and-booking-design gws-calendar','calcom/cal.com','Prevent conflicting bookings while keeping the schedule visible.','Define time slots and capacity. Try two simultaneous reservations for the last place and confirm that only one succeeds.'],
 [/attendance/,'Attendance records','attendance database-schema-designer','','Keep attendance separate from bookings.','Define a unique student and session pair. Test a cancellation, a no-show and a corrected attendance record.'],
 [/excel|spreadsheet|xlsx|csv/,'Spreadsheet workflow',has(/analy|expense|charts/)?'excel-analysis xlsx':'excel-automation xlsx','pandas-dev/pandas','Create repeatable reports from structured records.','Create a sample month with ten rows. Export dates and values, then compare totals in Excel with the source records.'],
 [/expense|budget|personal finance/,'Expense tracking','expense-accounting','actualbudget/actual','Organize spending categories and totals.','Import a sample week, categorize one refund and check that totals reconcile.'],
 [/\bcharts?\b|dashboard|visuali[sz]ation/,'Charts and reporting','data-visualization scientific-visualization excel-analysis','plotly/plotly.py streamlit/streamlit','Make changes and trends easy to see.','Choose one measure and plot it by month. Verify filters and the empty state.'],
 [/invoice|invoicing/,'Invoicing','payment-accounting','invoiceninja/invoiceninja','Track issued bills separately from received payments.','Test a draft invoice, a partial payment and the outstanding balance.'],
 [/stripe|payments?|checkout|razorpay|billing|subscriptions?/,'Payment integration',has(/stripe/)?'stripe-integration stripe-integration-expert':'payment-integration',has(/razorpay/)?'razorpay/razorpay-node':has(/subscription/)?'stripe-samples/subscription-use-cases':'stripe-samples/checkout-one-time-payments','A payment flow needs clear success, cancellation and failure states.','Use a sandbox transaction. Verify order status on the server and test duplicate confirmations.'],
 [/shopping|ecommerce|e commerce|online shop|storefront|\bcart\b|online store/,'Product and order management','database-schema-designer','medusajs/medusa','A store needs products, baskets and consistent order records.','Prototype a cart with two products. Check stock levels and totals when a quantity changes.'],
 [/\blogin\b|sign in|sign up|authenticat|oauth|user accounts?|\broles?\b|permissions/,'Identity and access','auth-implementation-patterns clerk-auth',has(/clerk/)?'clerk/nextjs-auth-starter-template':'supabase/supabase','Keep private features limited to the right users.','Define the roles and test that each can only see and change its own permitted records.'],
 [/database|postgres|supabase|sql\b/,'Persistent data',has(/sqlite/)?'sqlite-development sqlite':'database-schema-designer supabase-postgres-best-practices',has(/mysql|sqlite|offline/)?'':'supabase/supabase','Reliable storage needs explicit relationships and constraints.','Sketch the core records, then test inserts, edits and duplicate rejection with sample data.'],
 [/chatbot|chat bot|chat assistant|conversational/,'Conversation design','chatbot-flow-design','open-webui/open-webui','A chat interface needs to handle unclear or unsupported questions.','Write three realistic questions, a follow-up and a case where the system should ask for clarification.'],
 [/pdf|scanned|ocr/,'Document extraction',has(/scanned|ocr/)?'ocr-web-service-automation pdf':'pdf convert-pdf-to-md','','Source text and page numbers need to survive extraction.','Extract one page with a table and check it against the original. Flag scans that require OCR.'],
 [/\brag\b|retrieval|knowledge base|ask.*document|questions.*pdf|chat.*pdf|citations/,'Answers grounded in documents','rag-implementation rag-architect rag-engineer','mintplex-labs/anything-llm langchain-ai/langchain','Retrieval lets answers refer back to the relevant passage.','Index two documents. Ask one question with a known source and one without. Require a citation or an explicit no-answer response.'],
 [/android|flutter|\bios\b|mobile app|react native/,'Mobile application',has(/flutter/)?'flutter-expert':has(/react native/)?'react-native-architecture':has(/\bios\b/)?'mobile-ios-design ios-developer':has(/android/)?'mobile-android-design android-dev':'mobile-design mobile-developer',has(/flutter/)?'flutter/samples':has(/react native/)?'expo/expo':has(/android/)?'android/nowinandroid':'','Mobile screens and navigation need device testing.','Create a single end-to-end flow and test it on the smallest supported screen and with a slow connection.'],
 [/remind\b|reminders?|notifications?|sms\b|twilio/,'Notifications','notification-reminder-hub twilio-communications','','Reminders need a trigger and a way to avoid duplicate sends.','Test a reminder on a sample account. Cancel the event and verify that no stale notification is sent.'],
 [/workflows?|automat(e|ing|ion)/,'Workflow automation','workflow-automation n8n-workflow-patterns','n8n-io/n8n','Repeated steps can be connected to a trigger.','Run one sample record through the workflow twice. Confirm it does not create duplicate results.'],
 [/machine learning|classifier|prediction|classification/,'Machine learning','machine-learning-engineer ml-engineer','microsoft/ml-for-beginners','Establish whether a model improves on a simple baseline.','Hold out examples for testing, choose a metric and compare errors against the baseline.'],
 [/video (?:production|editing|creation|generation)|(?:make|create|generate|edit) (?:a |short )*videos?|motion graphics/,'Video production','remotion-best-practices video-generation','remotion-dev/remotion','Plan scenes and timing before rendering.','Make a five-second preview and check aspect ratio, text size and transitions.'],
 [/social media|instagram|linkedin posts/,'Social content','social-media-manager social-content','gitroomhq/postiz-app','A publishing plan connects each post to an audience.','Draft a week of posts. Preview platform-specific formats without publishing.'],
 [/\bmap\b|navigation app|gps|travel planner/,'Maps and routes',has(/offline/)?'':'google-maps-automation','organicmaps/organicmaps nextcloud/maps','Show locations and help users plan routes.','Try two known points and verify the route and fallback for an unknown location.'],
 [/inventory|stock levels/,'Inventory management','inventory-stock-reconciliation inventory-demand-planning','','Keep stock changes traceable.','Record a receipt, sale and return. Compare the expected and actual balance.']
 ]
 for(const [re,...args] of requirements)if(has(re))add(...args)
 if(app&&!game&&!website&&need.length>=2&&has(/web based|browser based/)){
 if(!has(/database|postgres|supabase|sql\b/)&&!excluded.has('database'))add('Data model','database-schema-designer','','Connect the main records before implementing features.','Define identifiers, relationships and constraints. Check that a repeated request does not duplicate records.',true)
 add('Integration testing','webapp-testing unit-testing-test-generate','microsoft/playwright','Verify the features work together.','Run one successful workflow, an invalid request and a retry. Confirm the saved results.',true)
 }
 if(game||website||shop)assumptions.push('These are skills you can use to build the project. You do not need to install every one.')
 const words=s=>tokens(s).filter(w=>!['create','make','friends','school','institute','coaching','making','students','parents','teachers','basic','simple','let','learn','project','something','requires','want','looking','instead','work','who','person','same','need'].includes(w))
 const direct=words(text),handled=new Set(need.flatMap(n=>n.items.map(resourceId)))
 const unused=direct.filter(w=>!need.some(n=>words([n.label,n.why,n.how,...n.items.map(d=>d.name+' '+d.repo+' '+d.summary)].join(' ')).includes(w)))
 // Rare tool names can be lost from the nearest neighbours of a long brief.
 // Recover exact title matches and simple general-purpose skills for those tools.
 const exact=new Set()
 for(const w of unused){
 if(w.length<3||/^(new|free|fast|source|business|content|personal|dashboard|website|track|media|online|game|service|data|management|shop|mobile|design|making|simple|team|automation|code|project|work|help|user|assistant|local|web|education|cloud|system|digital|audio|video|social|building|development)$/.test(w))continue
 for(const suffix of ['','-expert','-developer','-development','-patterns','-best-practices','-specialist']){
 for(const d of skills.get(w+suffix)||[]){
 exact.add(d.key)
 if(!scores.has(d.key))scores.set(d.key,.56)
 }
 }
 }
 // Recover named repositories and multi-term title matches even without embeddings.
 const terms=new Set(unused.filter(w=>w.length>=4&&!/^(create|build|tool|website|free|data|app|user|system|platform|online|project|mobile|simple|design|application|support|with|using|from|that)$/.test(w)))
 if(terms.size)for(const d of byKey.values()){
  const name=d.repo.split('/').pop().toLowerCase()
  const named=d.t===2&&terms.has(name)&&!/^(python|typescript|javascript|interviews?|desktop|account|email|monthly|file|files|offline|mobile|phone|laptop|photos?|excel|website|friends|school|data|video|app)$/.test(name)&&!/^(docs|examples|course|tutorial|awesome|server|client|website|game|search|model|dashboard)$/.test(name)
  if(!named&&(terms.size<2||new Set(d.name.toLowerCase().split(/[^a-z0-9]+/).filter(w=>terms.has(w))).size<2))continue
  if(named)exact.add(d.key)
  scores.set(d.key,Math.max(scores.get(d.key)||0,named?.85:.69))
 }
 const extra=[],seen=new Set()
 for(const [k,similarity] of scores){
 if(similarity<.54&&!exact.has(k))continue
 const d=byKey.get(k)
 if(!d||handled.has(resourceId(d)))continue
 const title=tokens(d.name+' '+(d.topics||[]).join(' '))
 const generic=/^(answering|stream|metadata|clips?|sales|monthly|file|csv|remove|live|interviews?|alerts?|photos?|desktop|apis?|daily|monthly|using|simple|getting|want|users?|shop|track|scanning|scan|offline|making|process|custom|personal|ai|management|website|web|game|3d|2d|site|system|delivery|shared|chat|review|tool|data|export|design|school|education|institute|schedule|document|payment|service|online|code|mobile|development|analysis|software|business|build|local|cloud|automate|personal|open|source|test|summary|design|client|team|content|digital|platform|learn|project|new|fast|free)$/
 const anchors=direct.filter(w=>title.includes(w)&&!generic.test(w))
 if(!anchors.length)continue
 if(handled.size&&direct.includes("pdf")&&!title.includes("pdf")&&!tokens(d.desc).includes("pdf")&&anchors.every(w=>/^(chatbot|citations?|answering)$/.test(w)))continue
 // A single shared tag is not enough to add an unrelated project to an existing plan.
 if(handled.size&&!exact.has(k)&&anchors.length<Math.min(3,terms.size))continue
 if(anchors.length===1&&!exact.has(k)&&(handled.size||terms.size>1))continue
 if(anchors.length===1&&exact.has(k)&&/^(budget|track|invoice|convert|dashboard|image|expense|chat|model|tools|control|report|schedule)$/.test(anchors[0]))continue
 if(anchors.length===1&&/^(desktop|interviews?|account|accounts|monthly|personal|friends|school|laptop|phone|photos?|files?|csv|using|making|tool|tools|with|want|live|online|automatic|existing|cli|users?|project|based|local|simple)$/.test(anchors[0]))continue
 if(anchors.length===1&&/^(python|javascript|typescript|java|rust|react|flutter|android|ios)$/.test(anchors[0])&&direct.length>2)continue
 // A tool tailored to another platform isn't a general match for a shared task.
 if(title.some(t=>['odoo','azure','aws','gcp','apify','shopify','wordpress','github','salesforce','magento','woocommerce','blender','youtube','slack','discord','twilio','notion','telegram','figma','android','ios','stripe','firebase','supabase','react','vue','flutter','unity','godot','unreal'].includes(t)&&!direct.includes(t)))continue
 if(title.some(t=>['audit','debug','migration','scraper','voiceover','reframe','summary','generation','recovery','monitoring','hardening','review','marketing','automation','security'].includes(t)&&!direct.includes(t))&&anchors.length===1)continue
 const novel=anchors.filter(w=>unused.includes(w))
 if(handled.size&&!novel.length)continue
 const coverage=anchors.length/Math.max(1,title.length)
 if(anchors.length===1&&coverage<.3&&similarity<.77)continue
 if(anchors.length===1&&similarity<.63&&coverage<.5)continue
 if(handled.size&&similarity<.65&&anchors.length===1&&!exact.has(k))continue
 const evidence=tokens(d.summary||(d.t===2?d.desc:''))
 const overlap=direct.filter(w=>evidence.includes(w)&&!generic.test(w)).length
 const score=similarity+(exact.has(k)?.06:0)+coverage*.16+anchors.length*.12+overlap*.04+quality(d)*.006
 extra.push({d,score,anchors:novel.length?novel:anchors})
 }
 extra.sort((a,b)=>b.score-a.score)
 const covered=[new Set(),new Set(),new Set()]
 for(const {d,anchors} of extra){
 const key=resourceId(d)
 if(seen.has(key)||anchors.every(w=>covered[d.t].has(w)))continue
 seen.add(key)
 anchors.forEach(w=>covered[d.t].add(w))
 const label=anchors.join(' · ')
 const context=d.summary||(d.t===2?d.desc:'')
 const step=need.find(n=>n.label==='Explore '+label)
 if(step){step.items.push(d);step.why='These catalog entries match '+label+'. Check their documentation for compatibility with your project.';continue}
 need.push({label:'Explore '+label,optional:handled.size>0,items:[d],why:context||'The catalog title matches '+label+'. Review the instructions for your use case.',how:'Try the smallest documented example for '+label+' on one sample input. Compare its output with the expected result before integrating it.'})
 }
 return {need,tags,assumptions,excluded:[...excluded]}
}


function solutionPlan(problem,rows,kind){
 const {s,control,android,apple,terms,excluded}=problem
 const plan={solution:true,need:[],tags:[],assumptions:[],excluded:[...excluded]}
 const add=(d,label,why,how)=>plan.need.push({label,why,how,items:[d],optional:!!plan.need.length})
 if(control){
  plan.specific=true
  if(apple){
   plan.assumptions.push('scrcpy requires Android. I could not verify a compatible iPhone or iPad tool for forwarding laptop input. Check whether the game supports a keyboard or controller paired directly with your device.')
   return plan
  }
  if(!android)plan.assumptions.push('Assuming Android. This method does not work on an iPhone.')
  const d=rows.find(d=>d.repo.toLowerCase()==='genymobile/scrcpy'&&d.t===2)
  if(!d||kind==='1'||excluded.has('scrcpy')||excluded.has('android')){
   plan.assumptions.push(kind==='1'?'Select repositories to see device-control software.':'No compatible input tool could be verified with these constraints.')
   return plan
  }
  const wireless=/wireless|wi.fi|wifi/.test(s)||excluded.has('usb')&&!/usb debugging/.test(problem.raw)
  if(/bluetooth/.test(s)&&!/usb|wi.fi|wifi/.test(s)||wireless&&/no (?:usb )?debugging|without (?:usb )?debugging/.test(problem.raw||'')){
   plan.assumptions.push('I could not verify a tool for this connection. scrcpy needs USB for OTG or an authorized debugging connection for wireless control.')
   return plan
  }
  plan.assumptions.push('Check whether your game allows external controls and supports keyboard and mouse input. This does not convert touch controls into keys.')
  add(d,'Control Android with your computer keyboard and mouse',
   'scrcpy can forward physical keyboard and mouse input from Windows, macOS or Linux to Android.',
   wireless?'Install scrcpy from the official release instructions. On a trusted network, pair Android 11 or later using wireless debugging and adb. Run scrcpy --keyboard=uhid --mouse=uhid and test typing in Notes. Disable wireless debugging afterwards.':'Install scrcpy using the official release instructions. Connect the unlocked phone with a USB data cable and run scrcpy --otg on the computer. Test typing in Notes before opening the game. OTG keeps the display on the phone and needs no USB debugging.')
  return plan
 }
 const platforms=[['windows','win32'],['macos','mac'],['linux','ubuntu'],['android'],['ios','iphone']]
 const wanted=platforms.filter(group=>group.some(w=>terms.includes(taskWords.get(w)||w)))
 const topic=terms.filter(w=>!platforms.flat().includes(w))
 const formats=topic.filter(w=>/^(png|webp|svg|gif|tiff|heic|avif|pdf|epub|xlsx|csv|docx|pptx|json|xml|mp3|mp4|mkv|flac|wav|mov|m4a|webm|srt|vtt)$/.test(w))
 const actions=topic.filter(w=>/^(transfer|sync|record|compress|merge|split|convert|resize|remove|restore|mirror|backup|transcribe|organize|extract|edit|translate|detect|monitor|rename|ocr|scan)$/.test(w))
 const ranked=[]
 for(const d of rows){
  if(kind!=='both'&&+kind!==d.t)continue
  const name=(d.t===1?[d.name,d.slug]:[d.name,d.repo,...(d.topics||[])]).join(' ').toLowerCase()
  const desc=(d.t===1?[d.summary||d.desc]:[d.summary,d.desc,d.capabilities]).join(' ').toLowerCase()
  if(/\b(cracked|keygen|warez|repack|acrobat-pro-\w+-pdf-workspace)\b/.test(name+' '+desc))continue
  // Some archive entries only carry the parent collection's description.
  if(d.t===1&&!d.summary&&/\b(?:\d+|collection of|set of|bundle of)\b.{0,32}\bskills\b/.test(desc)&&!topic.some(w=>taskTokens(name).includes(w)))continue
  const evidence=new Set(taskTokens(name+' '+desc)),title=new Set(taskTokens(name))
  // An incidental topic or a mention deep in a long skill description is weak evidence.
  const lead=new Set(taskTokens([d.name,d.slug,d.capabilities,desc.slice(0,180)].join(' ')))
  if(d.t===1&&!topic.some(w=>title.has(w))){
   const intro=taskTokens(desc.slice(0,110))
   if(topic.filter(w=>intro.includes(w)).length<Math.min(2,topic.length))continue
  }
  if(actions.length&&!actions.some(w=>lead.has(w))&&d.instructions)continue
  if(actions.includes('transcribe')&&!lead.has('transcribe')&&!lead.has('speech')&&!topic.includes('music'))continue
  if([...excluded].some(w=>evidence.has(taskWords.get(w)||w)||tokens(name).includes(w)))continue
  if(/offline|without internet/.test(problem.raw)&&/cloud.only|requires internet|online.only/.test(desc))continue
  const supported=platforms.filter(g=>g.some(w=>evidence.has(w)))
  if(wanted.length&&supported.length&&wanted.some(g=>!supported.includes(g))&&!/cross.platform|multi.platform/.test(desc))continue
  if(formats.length&&actions.includes('compress')&&/optimi[sz]/.test(name+' '+desc))evidence.add('compress')
  if(problem.losslessPng){
   // Oxipng's official README confirms lossless PNG compression; its catalog description omits the word.
   if(d.t===2&&d.repo.toLowerCase()==='oxipng/oxipng')evidence.add('lossless')
   else if(!/\blossless\b/.test(desc)||!/\bpng\b/.test(desc))continue
  }
  const hit=topic.filter(w=>evidence.has(w))
  const named=!problem.reference&&topic.length===1&&topic.includes(d.name.toLowerCase())
  if(formats.some(w=>!evidence.has(w)&&!name.includes(w)))continue
  if(!named&&topic.length>1&&hit.length<2)continue
  if(problem.reference&&topic.includes('inference')&&!hit.includes('inference'))continue
  if(problem.reference&&topic.includes('classification')&&!hit.includes('classification'))continue
  if(problem.reference&&topic.includes('camera')&&!hit.some(w=>/^(camera|vision|photo|detect|recognition)$/.test(w)))continue
  if(problem.reference&&topic.some(w=>/^(unity|godot|unreal|flutter|angular|django|vue|nextjs|rails|laravel|swift|kotlin|rust|spring|fastapi)$/.test(w)&&!evidence.has(w)))continue
  // A short task often has just one word distinguishing two different uses.
  if(!named&&actions.length&&topic.length<=4&&topic.some(w=>!hit.includes(w)&&!/^(file|document|format|size|script|automatically|quickly|free|multiple)$/.test(w)))continue
  if(!named&&actions.some(w=>!hit.includes(w)))continue
  if(!named&&topic.some(w=>/^(duplicate|password|background|noise|lossless|subtitles?|screen|audio|video|photo|invoice|receipt)$/.test(w)&&!hit.includes(w)))continue
  if(!named&&topic.includes('ocr')&&!hit.includes('ocr'))continue
  if(!named&&(hit.length<Math.min(2,topic.length)||!hit.length||hit.length/topic.length<.5))continue
  if(!named&&/\b(awesome|tutorial|examples|course|roadmap|interview.questions)\b/.test(name))continue
  const offline=/offline|without internet/.test(problem.raw)&&/\boffline\b|without internet/i.test(desc+' '+name)
  const score=hit.filter(w=>lead.has(w)).length*2+Number(offline)*4+hit.length*6+hit.filter(w=>title.has(w)).length*1.5+Number(named)*8+
   Math.min(2,Math.log10(1+(d.stars||0))*.4)+wanted.filter(g=>supported.includes(g)).length*2+
   (d.instructions?6:0)-(/\b(sdk|framework|library|wrapper|plugin)\b/.test(name+' '+desc)?4:0)
  ranked.push({d,score,hit,offline,platformGap:wanted.some(g=>!supported.includes(g))})
 }
 ranked.sort((a,b)=>b.score-a.score||a.d.key.localeCompare(b.d.key))
 const seen=new Set()
 const best=new Map(),names=new Set()
 for(const {d,score,hit,offline,platformGap} of ranked){
  if(!best.has(d.t))best.set(d.t,score)
  if(score<best.get(d.t)*.68)continue
  const name=d.t+' '+(d.slug||d.repo.split('/').pop()).toLowerCase()
  if(names.has(name))continue
  names.add(name)
  if(plan.need.filter(n=>n.items[0].t===d.t).length>=10)continue
  const id=resourceId(d)
  if(seen.has(id))continue
  seen.add(id)
  const subject=hit.join(' · ')
  const check=topic.filter(w=>!hit.includes(w))
  if(platformGap)check.push('platform support')
  if(/offline|without internet/.test(problem.raw)&&!offline)check.push('offline use')
  add(d,d.name,d.capabilities||(d.summary||d.desc||'').slice(0,250)||'The catalog title or topics match your request.',
    d.instructions||(d.t===1?'Review SKILL.md and its required permissions. Give your agent a small example for '+subject+' and check the result before using real data.':'Check the README for installation and a '+subject+' example. Test it with sample data before using the original.'))
  const stage=plan.need.at(-1)
  stage.match={score,group:topic.join(' ')}
  stage.evidence='Matched '+subject+(offline?' · offline':'')+(check.length?' · Confirm in the docs: '+check.join(', '):'')
 }
 if(!plan.need.length)plan.assumptions.push('No close match in the current catalog. Add the device, input format or exact error to narrow the search.')
 else if(wanted.length||/offline/.test(problem.raw))plan.assumptions.push('Check the project documentation for your OS version and connection requirements before installing.')
 return plan
}

// Rank whole-task matches first, then give each distinct subtask its own shortlist.
function expandPlan(plan,idea,problem,groups,rows,kind){
 if(problem?.control)return
 const seen=new Set(plan.need.flatMap(n=>n.items.map(resourceId)))
 const parsed=problem||{...studioIntent(idea),raw:idea.toLowerCase(),reference:true}
 const constraints=taskTokens(parsed.text||parsed.s).filter(w=>/^(unity|godot|unreal|flutter|angular|django|vue|nextjs|rails|laravel|swift|kotlin|rust|spring|fastapi)$/.test(w))
 const extra=[]
 for(let i=problem?1:0;i<groups.length;i++){
  const terms=groups[i]
  if(terms.length<2)continue
  const candidates=solutionPlan({...parsed,terms:[...new Set([...terms,...constraints])]},rows,kind)
  const counts=[0,0,0]
  for(const stage of candidates.need){
   const d=stage.items[0],id=resourceId(d)
   if(seen.has(id)||counts[d.t]>=(i===0?5:3))continue
   seen.add(id)
   counts[d.t]++
   stage.optional=!!plan.need.length||counts[d.t]>1
   stage.order=counts[d.t]
   stage.label=(d.t===1?'Agent skill':problem?'For this step':'Reference project')+' · '+d.name
   extra.push(stage)
  }
 }
 if(extra.length){
  if(problem&&!plan.need.length){
   plan.assumptions=plan.assumptions.filter(s=>!s.startsWith('No close match'))
   plan.assumptions.push('These tools cover separate parts of your request. Check the output of each step before passing it to the next.')
  }
  extra.sort((a,b)=>a.order-b.order)
  plan.need.push(...extra)
 }
 if(problem){
  plan.need.sort((a,b)=>Number(a.items[0].t===1)-Number(b.items[0].t===1))
  if(plan.need.length)plan.need[0].optional=false
 }
 const requested=groups[0]||[]
 for(const n of plan.need){
  if(n.evidence)continue
  const words=new Set(taskTokens(n.items.map(d=>[d.name,d.summary,d.desc,...(d.topics||[])].join(' ')).join(' ')))
  const hits=requested.filter(w=>words.has(w))
  if(hits.length)n.evidence='Matched '+hits.join(' · ')
 }
}
