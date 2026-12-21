'use strict'
const answers=[
 ['What is Skillon?', 'Skillon is a free GitHub repository and AI agent skill finder. Search by task, compare resources across 67 categories, or describe a project in Studio to get a shortlist of tools and instructions.'],
 ['What is the difference between an agent skill and a GitHub repository?', 'An agent skill is a folder of instructions built around a SKILL.md file. A repository is a project that can contain source code, examples, documentation and several skills. Choose a skill to teach an agent a workflow, or a repository when you need the underlying code.'],
 ['How do I find skills for Claude Code, Codex or Gemini CLI?', 'Search for a task such as “review a React component”, select AI agent skills and read the instructions. Check the tools and permissions the skill expects before choosing your installation target. A skill that depends on one agent’s tools may need changes for another.'],
 ['Can I download a GitHub repository without leaving Skillon?', 'Choose Download ZIP on a repository card to get the files from its default branch. This snapshot omits Git history. For a single skill, use its own download button to get the smaller folder with its supporting files.'],
 ['Do I need a GitHub account?', 'You can browse, download and save resources locally without signing in. Sign in with GitHub to share community ratings, publish stacks or follow other contributors.'],
 ['Does Studio upload my project files?', 'Studio inspects supported project files and HTML locally in your browser. Optional public GitHub search sends search terms to GitHub. Leave that option off when working with confidential project names or keywords.'],
 ['Does Skillon list every project on GitHub?', 'No. Scheduled discovery samples public projects and checks for duplicates. Search GitHub from Skillon for a missing repository using its owner and name. Star counts are snapshots and can differ from GitHub.']
]
const html=answers.map(([q,a])=>'<section><h3>'+q+'</h3><p>'+a+'</p></section>').join('')
module.exports={intro:'<h2>How Skillon works</h2>'+html.slice(0,html.indexOf('</section>')+10)+'<a href="/answers">Read all questions and answers</a>',
 pages:[
 ['answers','GitHub skills and repository FAQ','Learn how to find agent skills for Claude Code, Codex and Gemini CLI, download ZIP files and use Skillon Studio with local projects.',html+'<p><a href="/how-skillon-ranks-resources">How Skillon finds and ranks resources</a></p>'],
 ['how-skillon-ranks-resources','How Skillon finds and ranks GitHub projects','Understand GitHub stars, quality scores, trending repositories, duplicate detection and community ratings before choosing an AI skill or project.',
 `<p>Skillon combines a bundled catalog with scheduled searches of public GitHub projects. Different views answer different questions. A new tool may be useful even if it has few stars.</p>
 <h2>Which filter should I use?</h2>
 <dl><dt><strong>Quality score</strong></dt><dd>For a first review, this score combines recent activity, stars, forks, description length, license information and documentation signals. It does not test the code or certify that it is safe.</dd>
 <dt><strong>Hidden gems</strong></dt><dd>Find smaller repositories with 1 to 49 stars and a quality score of at least 45. Check the setup instructions before deciding whether the project fits.</dd>
 <dt><strong>Trending</strong></dt><dd>Compare positive star gains over 1, 7 or 30 days. A repository needs samples at both ends of the period. A missing result can mean there is too little history.</dd>
 <dt><strong>Community ratings</strong></dt><dd>These reflect Skillon users’ opinions. A local rating stays in the current browser unless you rate while signed in.</dd></dl>
 <h2>Why are there fewer skills than files on GitHub?</h2>
 <p>A repository can contain several copies of the same skill. Skillon checks identifiers and file content where available and groups similar names. This can also group different projects that use the same name. Search by owner and repository to narrow the results.</p>
 <h2>Where can I check the source?</h2>
 <p>Compare the <a href="https://github.com/yuvraj-codes1/Skillon/blob/main/public/discovery.js">scoring rules</a> with the <a href="https://github.com/yuvraj-codes1/Skillon/actions/workflows/discover.yml">discovery runs</a>. The catalog may show an earlier snapshot if GitHub is unavailable. Use <a href="/contact">Contact</a> to report an incorrect listing.</p>`]
 ]}
