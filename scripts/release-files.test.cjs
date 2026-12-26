const test=require('node:test'),assert=require('node:assert/strict')
const {kind,bytes,asset,validRepo}=require('../public/release-files')
test('release assets stay with their publisher and retain their file name',()=>{
 const repo='example/project'
 const file={name:'test app.apk',state:'uploaded',browser_download_url:'https://github.com/example/project/releases/download/v2/test%20app.apk'}
 assert.equal(asset(repo,file).url,file.browser_download_url)
 for(const url of ['https://fake.example/a.apk','https://github.com/another/project/releases/download/v1/test%20app.apk',file.browser_download_url+'x','javascript:alert(1)'])assert.equal(asset(repo,{...file,browser_download_url:url}),undefined)
 assert(!asset(repo,{...file,state:'starter'}))
 assert(!validRepo('example/..'))
 assert(!validRepo('example/project?next='))
})
test('distinguish Android, ADB, desktop and ordinary release assets',()=>{
 assert.equal(kind('mobile.apk'),'Android APK')
 assert.equal(kind('platform-tools-windows.zip'),'ADB tools · Windows · ZIP')
 assert.equal(kind('adb.zip'),'ADB tools · ZIP')
 assert.equal(kind('desktop.dmg'),'macOS')
 assert.equal(kind('guide.pdf'),'PDF')
 assert.equal(bytes(1572864),'1.5 MB')
})
