const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage()
 const requests=[]
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.setDefaultTimeout(6000)
 await p.context().setOffline(true)
 await p.goto(require('url').pathToFileURL(require('path').resolve('Christmas.html')).href)
 await p.waitForFunction(()=>document.querySelector('#title').naturalWidth>0)
 await p.click('#menu');await p.getByText('隐藏示例',{exact:false}).click()
 await p.waitForFunction(()=>document.querySelector('#count').innerText.includes('0 片'))
 for(const nick of ['小雪','冬冬']){
 await p.click('#addLeaf');await p.fill('#nick',nick);await p.click('#fillSample');await p.click('#save')
 await p.waitForSelector('#box',{state:'hidden'})
 }
 await p.reload()
 assert.match(await p.textContent('#count'),/2 位朋友.*2 片/)
 await p.click('#pairNow');let first=await p.textContent('#names')
 await p.click('#next');assert.notEqual(await p.textContent('#names'),first)
 await p.click('#back');await p.click('#menu')
 const download=p.waitForEvent('download')
 await p.getByText('收藏这棵圣诞树').click()
 assert((await download).suggestedFilename().endsWith('.html'))
 assert.deepEqual(requests,[])
 console.log('Offline file passed: two posts, reload, pairing, export, zero HTTP requests')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
