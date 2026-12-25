'use strict'
// Hand-written guidance for common discovery tasks. Keep the other topics' existing descriptions.
module.exports={
 'Web Development':{
  description:'Find GitHub web development repositories and AI agent skills for HTML, CSS, frontend and backend projects. Compare tools before building a website.',
  help:'For a website, separate the interface, data storage and deployment tasks. Start with a framework or static-site example that supports your existing language. Look for responsive layouts, accessible form labels and clear setup instructions.',
  query:'responsive HTML CSS website',
  related:'Frontend Frameworks'
 },
 'AI Agents':{
  description:'Find AI agent skills and GitHub projects for Claude Code, Codex and Gemini CLI. Review SKILL.md instructions, permissions and installation targets.',
  help:'Choose a skill for a specific workflow, such as reviewing a pull request or writing documentation, rather than installing an entire collection. Open the SKILL.md and inspect its supporting files. Check agent compatibility and run the first task in a disposable project.',
  query:'code review',
  related:'MCP & Integrations'
 },
 'AI & ML':{
  description:'Find GitHub artificial intelligence and machine learning projects and agent skills. Compare model, inference, training and evaluation tools.',
  help:'Decide whether you need to train a model, run an existing model locally or call a hosted API. Check hardware and memory requirements, model licenses and reproducible examples. A high star count is not evidence of accuracy on your own data.',
  query:'local inference',
  related:'Data Science'
 },
 'MCP & Integrations':{
  description:'Discover Model Context Protocol (MCP) tools, integrations and GitHub repositories. Check supported clients, permissions and setup instructions.',
  help:'An MCP server exposes tools or resources to compatible clients; a skill provides instructions for using an agent. Check which client and transport the server supports, which credentials it needs and what data it can access. Use sample data until you understand its permissions.',
  query:'MCP server',
  related:'AI Agents'
 },
 'Python':{
  description:'Find Python GitHub repositories and AI agent skills for automation, data analysis and application development. Compare documentation and dependencies.',
  help:'Search for the task rather than just the language, then choose Repositories for runnable projects or AI Agent Skills for agent workflows. Check the supported Python version, dependency list, license and an example that runs with your environment.',
  query:'Python CSV',
  related:'Data Science'
 },
 'Game Development':{
  description:'Explore GitHub game development repositories and agent skills for game engines, 2D and 3D projects, multiplayer examples and asset workflows.',
  help:'Choose an engine that suits the target device, then look separately for multiplayer networking and asset examples. Check the engine version and whether sample assets can be redistributed. Test a small playable scene on the slowest device first.',
  query:'multiplayer game',
  related:'3D & Animation'
 },
 'Image & Photography':{
  description:'Find GitHub projects and AI agent skills for image processing, PNG compression, photography and graphics. Compare formats, licenses and tools.',
  help:'Specify whether the goal is resizing, changing format or reducing file size without losing pixels. For a PNG that must stay a PNG with unchanged dimensions, look for a lossless PNG optimizer and compare file size and decoded pixels before replacing the original.',
  query:'lossless PNG optimizer',
  related:'Design'
 },
 'Documents & PDFs':{
  description:'Find GitHub repositories and AI agent skills for PDFs, documents, extraction, merging and conversion. Compare local tools and supported formats.',
  help:'A scanned PDF may need OCR; a text PDF may only need extraction or page manipulation. State whether the documents must stay offline and whether layout, images or searchable text must be preserved. Test with a non-sensitive sample.',
  query:'merge PDF offline',
  related:'Documentation'
 },
 'DevOps & CI/CD':{
  description:'Discover GitHub DevOps projects and AI agent skills for automated builds, testing, deployment and CI/CD pipelines. Review permissions and examples.',
  help:'Start with the hosting provider and build language you already use. Check how the workflow handles secrets, permissions, failed builds and rollbacks. Test in a preview environment before connecting a workflow to production.',
  query:'GitHub Actions deployment',
  related:'Containers'
 },
 'Frontend Frameworks':{
  description:'Find React, Vue, Svelte and other frontend framework repositories and AI agent skills on GitHub. Compare component examples and setup requirements.',
  help:'Choose resources that match your framework version and build tool. Look for a small runnable component, clear dependency instructions, accessibility practices and tests. Avoid changing frameworks simply because another repository has more stars.',
  query:'React component',
  related:'Web Development'
 }
}
