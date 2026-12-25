require('node:fs').mkdirSync('.tools',{recursive:true})
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
const url='http://127.0.0.1:3015/'
{process.env.DEMO_FILE='.tools/check'+Date.now()+'.json';require('./server.cjs')}
;(async()=>{
const browser=await chromium.launch({channel:'msedge'}),a=await browser.newPage({viewport:{width:960,height:720}}),b=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true})
try{
for(let p of [a,b]){
 p.on('pageerror',e=>console.error(e.message))
 p.setDefaultTimeout(5000)
 await p.goto(url)
}
await b.waitForTimeout(1500)
for(let [p,name] of [[a,'desktop'],[b,'mobile']])await p.screenshot({path:name+'.png'})
let lines='星 夜色 冬日里 温暖的光 一路有灯火 也有朋友等你 今晚一起看星星 把心愿藏进雪花里 等到明年冬天再见面 我们还要一起写圣诞树 圣诞快乐 冬日来信 见字如晤'.split(' ')
async function post(p,n){
 await p.click('#menu');await p.locator('#panel').getByText('写下我的半棵树').click()
 if(n)await p.fill('#nick',n)
 for(let i=0;i<13;i++)await p.locator('label input').nth(i).fill(lines[i])
 await p.click('#save');await p.waitForSelector('#box',{state:'hidden'})
}
{
 await b.click('#menu')
 let sample=b.waitForEvent('download')
 await b.getByText('收藏这棵圣诞树').click()
 await (await sample).saveAs('Christmas-2026.html')
 await b.click('#close')
}
let old=await b.textContent('#count');console.log(old)
await post(a,'验收甲')
await b.waitForFunction(old=>document.querySelector('#count').textContent!==old,old,{timeout:25000})
console.log('synced',await b.textContent('#count'))
await Promise.all([post(a),post(b,'验收乙')])
await b.waitForTimeout(3000);await a.reload();await a.waitForTimeout(1200)
console.log('after',await a.textContent('#count'),await b.textContent('#count'))
await a.click('#menu');await a.getByText('从第一片读起').click()
 await a.locator('#names button').first().click()
 let author=a.locator('details').filter({hasText:'验收甲'})
 assert.equal(await author.locator('button').count(),2);await author.locator('summary').click();await author.locator('button').first().click()
 await a.locator('#names button').last().click();await author.locator('summary').click();await author.locator('button').last().click()
 assert.equal(await a.textContent('#names'),'验收甲×验收甲')
 await a.keyboard.press('Escape')
 await b.click('#menu');await b.getByText('从第一片读起').click();await b.waitForTimeout(1200);await b.screenshot({path:'read.png'})
await b.keyboard.press('ArrowRight');console.log(await b.textContent('#page'));await b.keyboard.press('Escape')
await a.click('#menu');await a.getByText('编辑',{exact:false}).first().click();await a.locator('label input').first().fill('冬');await a.click('#save');await a.waitForSelector('#box',{state:'hidden'})
 await a.click('#menu');a.once('dialog',d=>d.accept());await a.getByText('删除这片').first().click();await a.waitForSelector('#box',{state:'hidden'})
 await a.click('#menu');let dl=a.waitForEvent('download');await a.getByText('收藏这棵圣诞树').click();await (await dl).saveAs('test.offline.html')
await a.context().setOffline(true);await a.goto(require('url').pathToFileURL(require('path').resolve('test.offline.html')).href);await a.click('#menu');await a.getByText('从第一片读起').click();await a.waitForTimeout(1200);await a.screenshot({path:'offline.png'});console.log('offline',await a.textContent('#page'))
for(let i of [1,2,3,4,20,50]){
 await b.goto(url+'?n='+i);await b.waitForTimeout(1400);await b.screenshot({path:'tree'+i+'.png'})
 assert((await b.textContent('#count')).endsWith(' '+i+' 片圣诞树'))
 if(i===2){
  let session=await b.context().newCDPSession(b)
  async function touch(type,x){await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:435}]:[]})}
  await b.click('#menu');await b.getByText('从第一片读起').click();await b.waitForSelector('#read',{state:'visible'})
  await touch('touchStart',280);await touch('touchMove',110);await touch('touchEnd')
  assert.equal(await b.textContent('#page'),'02 / 2')
  await b.click('#back');await b.waitForTimeout(500);await touch('touchStart',110);await touch('touchMove',220);await touch('touchEnd')
  assert(await b.isVisible('#home'))
 }
}
}finally{await browser.close()}
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})