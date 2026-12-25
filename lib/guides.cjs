'use strict'
const guides=[
 ['search-github-repositories-and-skills','How to search GitHub repositories and AI agent skills','Search GitHub tools by task, technology, category or repository name. Learn when to use Skillon catalog filters, live GitHub search and Studio.',
 `<p>To find a GitHub repository or AI agent skill for a task, open <a href="/">Skillon</a> and type a short description or tool name in Search catalog. Matching catalog results are ordered by GitHub repository stars by default. Browse repositories for source code, or skills for instructions an agent can follow.</p>
 <h2>Search the catalog step by step</h2>
 <ol><li>Enter a short topic or task, such as <strong>Python CSV</strong> or <strong>React component</strong>.</li><li>Choose <strong>Repositories</strong> for software projects or <strong>AI Agent Skills</strong> for agent workflows.</li><li>Use a category such as <a href="/categories/python">Python</a> or <a href="/categories/web-development">Web Development</a>, a technology filter or minimum stars to narrow results.</li><li>Open <strong>Start reading</strong> or <strong>View skill</strong> to inspect the README or SKILL.md before downloading.</li></ol>
 <h2>What if the repository is missing?</h2>
 <p>Catalog discovery is not a complete index of GitHub. If you know the repository name, enter its owner/repository identifier and select <strong>Search GitHub</strong>. For example, enter <code>oxipng/oxipng</code> when looking for the PNG optimizer. Always check its current upstream <a href="https://github.com/oxipng/oxipng">repository</a> for usage and format support.</p>
 <h2>How to compare search results</h2>
 <p>Use Most GitHub stars to compare popularity. For a new or specialized tool, try Quality score or Hidden gems; Trending measures recent star gains rather than total stars. Check maintenance, documentation, license and the smallest reproducible example. See <a href="/how-skillon-ranks-resources">how ranking works</a>.</p>
 <h2>When a short keyword is not enough</h2>
 <p>For requirements with several constraints, use <a href="/find-skills-for-a-project">Skillon Studio</a>. For instance, state “I need a free lossless optimizer to reduce PNG image file size without changing format or dimensions.” A task-specific recommendation should be evaluated against those constraints, not simply chosen for having the most stars.</p>
 <p>After you find a suitable resource, follow the <a href="/choose-github-repository">repository evaluation guide</a> or <a href="/install-ai-agent-skills">agent skill installation guide</a>.</p>
 <a class="cta" href="/">Search the live catalog</a>`],
 ['install-ai-agent-skills','How to install an AI agent skill from GitHub','Find a SKILL.md file, inspect supporting files and choose between a ZIP download and a local installation for Claude Code, Codex or Gemini CLI.',
 `<p>A skill gives an agent instructions for a specific task. Its entry point is usually a file called <code>SKILL.md</code>. The folder can also contain templates, scripts and examples that the instructions refer to.</p>
 <h2>Choose a skill for one task</h2>
 <p>For example, to improve the layout of a landing page, start with <a href="/?resource=frontend-design">Frontend Design</a>. Open <strong>View skill</strong> and read when it should run. Compare that with a broader <a href="/categories/ui-and-ux">UI and UX skill</a> if your goal is to evaluate a design.</p>
 <h2>Choose what to download</h2>
 <ul><li><strong>Download ZIP</strong> keeps the skill folder and its supporting files together. Extract the archive before use.</li>
 <li><strong>SKILL.md only</strong> is useful for reading the instructions. If they mention a script or template, download the complete folder instead.</li>
 <li><strong>Connect PC</strong> lets a paired desktop helper write to the selected installation target. Choose your agent before installing and check the folder shown on screen.</li></ul>
 <h2>Check the installation</h2>
 <p>Review scripts and requested permissions before running anything. A missing warning does not guarantee safety. Check that SKILL.md sits directly in the skill folder, reopen your agent and try a small example in a disposable project. If the agent cannot find the skill, check for an extra nested folder left by ZIP extraction.</p>
 <a class="cta" href="/categories/ai-agents">Find AI agent skills</a>`],
 ['choose-github-repository','How to choose a GitHub repository for your project','Compare GitHub projects by use case, setup, activity, documentation and license. Follow a practical example for a small 3D game.',
 `<p>Start with a sentence that describes what must work. For a school game, try “Four friends can play a low-resolution 3D game on older laptops.” That gives you a way to test each candidate.</p>
 <h2>Separate the engine from the examples</h2>
 <p>Open <a href="/categories/game-development">Game Development</a> and choose repositories. An engine can provide the runtime, a demo can teach you how multiplayer works, and an asset tool can simplify a model. Compare projects that do the same job.</p>
 <h2>Read the README before downloading</h2>
 <ol><li>Check supported operating systems, hardware requirements and installation steps. Can everyone run the project?</li>
 <li>Compare the example with your goal. A networked demo with two players teaches more about your problem than a polished single-player screenshot.</li>
 <li>Look for maintained releases and instructions that match the version you plan to use. Stars show interest but cannot tell you whether the setup works.</li>
 <li>Read the license for the code and any bundled art or audio before redistributing your game.</li></ol>
 <h2>Build a small test</h2>
 <p>Use <strong>Start reading</strong> to inspect a repository in Skillon. Save two candidates and test the same scene on the slowest laptop. Check frame rate, input delay and whether two players can join. Keep the simplest option that passes.</p>
 <a class="cta" href="/categories/3d-and-animation">Compare 3D tools</a>`],
 ['find-skills-for-a-project','How to find skills and repositories with Skillon Studio','Turn a project idea, HTML file or local folder into a shortlist of GitHub tools. Try a coaching website example and check the recommendations.',
 `<p>Use Studio when you know what you want to build but are unsure which tools you need. Give it the audience, the outcome, the technology you already use and any constraints.</p>
 <h2>Try a concrete project brief</h2>
 <blockquote>Build a mobile-friendly website for a coaching institute using HTML and CSS. Students need to compare courses, view a timetable and send an enquiry. Keep hosting free and avoid online payments.</blockquote>
 <p>Open <a href="/">Skillon</a>, select <strong>Studio</strong>, paste the brief and choose <strong>Find matches</strong>. Answer any follow-up questions. If a feature is optional, say so in the brief.</p>
 <h2>Use an existing project</h2>
 <p>Select <strong>Add HTML file</strong> for a single page or <strong>Add folder</strong> for a project. Check the detected requirements before searching. Files are inspected locally. Turn off public GitHub search if you want to keep idea keywords out of external searches.</p>
 <h2>Review the shortlist</h2>
 <p>For this example, start with <a href="/categories/web-development">web development</a> for course pages and <a href="/categories/accessibility">accessibility</a> for form labels and keyboard navigation. A booking service is only necessary if visitors must reserve a slot. Save one resource per task and try the enquiry form on a phone before adding more tools.</p>`]
]
module.exports=guides
