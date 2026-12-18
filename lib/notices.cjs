const {operator,email,configured,esc}=require('./site.cjs')
const contact=configured?'<strong>'+esc(operator)+'</strong> · Privacy and grievance contact <a href="mailto:'+esc(email)+'">'+esc(email)+'</a>':'<strong>Preview only. Operator and grievance contact must be configured before launch.</strong>'
const date='<p>Last revised 19 December 2026</p><p>'+contact+'</p>'
const privacy=date+`
<p>This notice covers Skillon’s public website, Studio and optional desktop connection. You can browse resources without creating an account.</p>
<h2>What we use and why</h2>
<ul>
<li><b>Website delivery.</b> Vercel receives network and request information such as IP address, browser information, requested paths and timing to serve and protect the site. These details may appear in operational logs.</li>
<li><b>Preferences.</b> Your browser stores bookmarks, interests, recent categories, destination, search settings, private ratings, discoveries and private stacks. They help personalize results and persist until removed or browser storage is cleared.</li>
<li><b>Project files.</b> Studio reads selected files locally. Browser matching uses local labels and your description. When paired, the local helper may receive the description and labels for AI processing and return skill names, instruction checks and version information. It can write to agent folders at your direction. Disconnect and close the helper to revoke access. Removing site data does not uninstall files.</li>
<li><b>GitHub.</b> Loading the public catalog from GitHub, downloading repository archives, opening documentation, checking activity and installing skills contact GitHub. Explicit public searches send search text. Turning on automatic public search sends keywords from your idea. Do not submit secrets. The catalog includes public repository metadata and owner names. Contact us about an incorrect listing.</li>
<li><b>GitHub sign-in.</b> We use your GitHub ID and username for authentication, ratings, follows and stacks. We use the OAuth token to fetch your identity and do not save that token in our database. Temporary login state expires in ten minutes. The session cookie and server session last up to seven days unless you sign out sooner.</li>
<li><b>Community.</b> Upstash Redis stores votes linked to account IDs and follow preferences. Other visitors see aggregate scores. Published stacks expose your username, title and selected resource identifiers. Avoid personal or confidential titles. Unpublish a stack, remove a vote, unfollow an author or request erasure. We keep up to 200 recent shared stacks. Account preferences and votes stay until removed, no longer required or subject to a legal retention obligation.</li>
<li><b>Contact.</b> The contact link opens your email app. You decide whether to send a message. We use your email address and message to respond and manage your request. We aim to delete closed correspondence within 90 days unless needed for an outstanding matter or legal obligation.</li>
<li><b>Optional analytics.</b> If enabled by the operator and accepted by you, Google Analytics receives a page view, page title, path, device and network data and can store a browser identifier. We omit query strings from the configured page view and disable advertising personalization. We do not send your project files, account ID or contact message as analytics events. Declining has no effect on browsing. Use Privacy choices to change your decision.</li>
</ul>
<h2>Security and recovery</h2>
<p>To limit spam, we use temporary counters keyed by a server-generated digest of your network address or account ID. These expire within ten minutes. Repeated stack submissions are identified for ten minutes. Encrypted daily recovery copies of community ratings, follows and published stacks are held in a private GitHub Actions repository for up to seven days. They exclude login sessions, OAuth credentials and project files. Requests for deletion apply to active data. Backup copies age out, and we check for deletions before restoring.</p>
<h2>Sharing and retention</h2>
<p>Providers may process data outside India. Provider logs and backup copies follow service settings and applicable legal requirements. We do not sell personal information. Only publish information you intend others to see. Public information may be copied outside our control.</p>
<h2>Your choices</h2>
<p>Use Privacy choices to disable analytics or erase local settings. Sign out to end your session. You can revoke OAuth authorization in GitHub settings. Signing out does not remove published content. <a href="/contact?topic=delete">Request deletion of your Skillon account data</a>. For access, correction, erasure, withdrawal or a complaint, use the <a href="/contact">contact page</a> or email above. See the <a href="/dpdp">India DPDP notice</a> for more details.</p>
<p>Account features, publication and analytics consent are intended for adults aged 18 and over. If a child’s data has been submitted, a parent or guardian can contact us for removal.</p>`
const dpdp=date+`
<p>This notice explains how Skillon handles personal data under India’s Digital Personal Data Protection Act, 2023 and Digital Personal Data Protection Rules, 2025. The provisions have phased commencement. We accept the requests below even while provisions are being introduced.</p>
<h2>Data Fiduciary and purposes</h2><p>The operator identified above determines how Skillon uses data. You can browse without signing in.</p>
<ul><li>IP and request details deliver and secure pages. Browser preferences and saved resources customize your catalog.</li><li>GitHub ID, username and session identifiers support sign-in. Votes and follow choices support community ratings and subscriptions. Publishing makes your username, stack name and resource list public.</li><li>Email and message content let us answer your request.</li><li>Optional analytics uses browser identifiers and page activity to measure visits. Project analysis runs in your browser or paired PC. Public searches send your chosen text or keywords to GitHub.</li></ul>
<p>See our <a href="/privacy">privacy policy</a> for retention, service providers, transfers and optional features. Please do not provide another person’s data without authority.</p>
<h2>Withdraw consent</h2>
<p>Open Privacy choices to decline analytics, turn off Search public GitHub in Studio, disconnect your PC, unpublish a stack or sign out of GitHub. You may also withdraw consent through <a href="/contact?topic=privacy">a privacy request</a> or email. Withdrawal applies going forward. A feature may stop if its required processing is withdrawn.</p>
<h2>Access, correction, erasure and nomination</h2>
<p>Use <a href="/contact?topic=privacy">the privacy email link</a> to ask for a summary of processing and sharing, to correct, complete, update or erase information, or to record or change a nomination for death or incapacity. Identify the relevant account or listing and the action requested. We may verify account control or authority before acting. Never send passwords, access tokens or identity documents by email. We will explain if records must be kept by law.</p>
<p><a href="/contact?topic=delete">Request account deletion by email</a>. We may need to verify your request. Your GitHub account is separate. See the privacy policy for the seven-day backup window.</p><h2>Grievance redressal</h2>
<p>Use the <a href="/contact?topic=grievance">grievance email link</a> to reach the contact above. We aim to respond within 30 days and to address grievances within 90 days. Please use our grievance process first. If unresolved, you may approach the Data Protection Board of India under applicable provisions when available.</p>
<h2>Children and guardians</h2>
<p>Do not use account features, publish content or consent to analytics if you are under 18. Parents, lawful guardians and authorized nominees can email the operator for assistance.</p>
<p>Official texts include the <a href="https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf">DPDP Act</a> and the <a href="https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf">DPDP Rules</a>.</p>`
const contactPage=configured?
 '<p>Contact '+esc(operator)+' for support, listing corrections, privacy requests or grievances.</p>'+
 '<p><a class="cta" id="emailSupport" href="mailto:'+esc(email)+'?subject=Skillon%20support">Contact us</a></p>'+
 '<p>This opens your email app. If you use webmail, copy the address below.</p>'+
 '<div class="contactAddress"><strong id="supportEmail">'+esc(email)+'</strong> <button id="copyEmail" hidden>Copy email</button></div><p role="status" id="copyStatus"></p>'+
 '<p>Describe your request without sending passwords, access tokens, identity documents or private code.</p>':
 '<p>'+contact+'</p>'
module.exports={privacy,dpdp,contactPage}
