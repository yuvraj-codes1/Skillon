'use strict'
const {categories}=require('../public/categories.js')
// Each row maps to a stable category ID. Start with headliners, then rotate related topics and deeper pages.
const topics=[
 'web-development webdev','machine-learning artificial-intelligence','design design-systems','data-science data-analysis','productivity productivity-tools','programming algorithms',
 'ai-agents llm-agent','mcp mcp-server','prompt-engineering prompts','rag information-retrieval','computer-vision opencv','nlp speech-recognition','robotics iot','react vue','backend api','android flutter','desktop electron','game-development gamedev','3d animation','ui-design design-system','accessibility a11y','image-processing photography','music audio','video-editing ffmpeg','database sql','data-engineering etl','data-visualization dashboard','excel spreadsheet','devops ci-cd','docker kubernetes','cloud aws','linux cli','networking network','security privacy','authentication oauth','testing test-automation','monitoring performance','code-quality refactoring','git github','automation workflow-automation','browser-extension web-scraping','python python3','javascript typescript','java kotlin','rust golang','documentation markdown','pdf document-processing','presentation slides','writing blogging','education tutorial','science research','mathematics statistics','healthcare bioinformatics','maps gis','business erp','product-management product','project-management kanban','marketing seo','social-media social-network','crm sales','ecommerce shopify','payments stripe','finance accounting','blockchain web3','chat messaging','resume interview','legal compliance'
].map(s=>s.split(' '))
if(categories.length!==topics.length+1)throw Error('Missing repository topic')
module.exports={topics}
