require('node:fs').mkdirSync('.tools',{recursive:true})
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
process.env.DEMO_FILE='.tools/motion.json';require('./server.cjs')
;(async()=>{
const browser=await chromium.launch({channel:'msedge'})
const p=await browser.newPage({viewport:{width:960,height:540},hasTouch:true})
p.on('pageerror',e=>console.error(e.message))
await p.goto('http://127.0.0.1:3015/?n=4')
await p.waitForFunction(()=>window.treeState?.().ready)
const state=()=>p.evaluate(()=>treeState()),wait=t=>p.waitForTimeout(t)
async function move(x,y,end,bottom,steps=18,hold=0){
 await p.mouse.move(x,y);await p.mouse.down()
 for(let i=1;i<=steps;i++){await p.mouse.move(x+(end-x)*i/steps,y+(bottom-y)*i/steps);await wait(14)}
 if(hold)await wait(hold)
 await p.mouse.up()
}
await p.evaluate(()=>{
 const b=document.createElement('canvas');b.width=960;b.height=540
 const c=b.getContext('2d'),canvas=document.querySelector('#scene'),title=document.querySelector('#title')
 let finger
 onpointerdown=e=>finger=e;onpointermove=e=>{if(finger)finger=e};onpointerup=()=>finger=null
 const stream=b.captureStream(30),chunks=[],rec=new MediaRecorder(stream,{videoBitsPerSecond:3600000})
 rec.ondataavailable=e=>chunks.push(e.data)
 const done=new Promise(resolve=>rec.onstop=resolve)
 function draw(){
  c.fillStyle='#020f18';c.fillRect(0,0,960,540);c.drawImage(title,370,5,220,52)
  let r=canvas.getBoundingClientRect();c.drawImage(canvas,r.left,r.top,r.width,r.height)
  if(finger){c.beginPath();c.arc(finger.x,finger.y,12,0,Math.PI*2);c.fillStyle='#ffe9bb88';c.fill()}
  let s=treeState();c.fillStyle='#f5deb2';c.textAlign='center';c.font='15px KaiTi,serif'
  c.fillText((finger?'拖动中':Math.abs(s.velocity)>.075?'惯性减速':'自动旋转')+'　·　俯角 '+Math.round(s.pitch*180/Math.PI)+'°',480,513)
  if(rec.state==='recording')requestAnimationFrame(draw)
 }
 rec.start();draw()
 window.finish=async()=>{rec.stop();await done;return new Promise(resolve=>{let f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(chunks))})}
})
await wait(800)
await move(768,325,288,243,26)
let s=await state();console.log('forward',s);assert.equal(s.direction,1)
await wait(1450)
await move(211,230,794,230,18)
s=await state();console.log('reverse',s);assert(s.direction===-1&&s.velocity<0)
await wait(2450)
s=await state();console.log('coast',s);assert(Math.abs(s.velocity+Math.PI/55)<.02)
await move(460,400,460,90,14,240)
s=await state();assert(s.direction===-1&&s.pitch===Math.PI/4)
await wait(600);await move(360,190,515,314,20,420)
s=await state();assert(Math.abs(s.velocity)<.03)
await wait(1200)
fs.writeFileSync('rotation-final.webm',Buffer.from(await p.evaluate(()=>finish()),'base64'))
await move(820,185,820,485);assert.equal((await state()).pitch,0)
await p.mouse.move(470,270);await p.mouse.wheel(0,-210);await wait(500);assert((await state()).zoom>1.1)
const cd=await p.context().newCDPSession(p)
const touch=(type,pts)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((x,id)=>({x,y:275,id}))})
await touch('touchStart',[310,650]);await touch('touchMove',[410,550]);await wait(200);await touch('touchEnd',[]);await wait(500)
s=await state();console.log('pinch',s);assert(s.zoom<1&&s.pair.length===0)
await p.mouse.dblclick(50,240);assert.equal((await state()).pair.length,0)
for(let a=0;a<360;a+=5){await p.evaluate(v=>viewTree(v*Math.PI/180,.45),a);await wait(45);assert.equal((await state()).angles.length,4)}
await browser.close()
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})