importScripts('/categories.js')
onmessage=event=>postMessage(event.data.map(resourceCategories))
