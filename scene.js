import A from './reference/assets/half-A.webp'
import B from './reference/assets/half-B.webp'
import star from './reference/assets/star.png'
import title from './reference/assets/title.png'

export const palette=['#ffebc8','#f6cf86','#d2eac1','#bcdef9','#ffbdbd']
const pi=Math.PI,tau=2*pi,rad=pi/180,{sin,cos,abs}=Math
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const font='KaiTi,STKaiti,"Kaiti SC",serif'
const delta=a=>Math.atan2(sin(a),cos(a))
const images=[A,B,star,title].map(src=>{let img=new Image();img.src=src;return img})
const masks=[]
function prepare(){
 for(let img of images.slice(0,2)){
  const b=document.createElement('canvas');b.width=812;b.height=1310
  const ctx=b.getContext('2d');ctx.drawImage(img,0,0,812,1310)
  const rgba=ctx.getImageData(0,0,812,1310).data
  const mask=new Uint8Array(812*1310)
  for(let j=0;j<mask.length;j++)mask[j]=rgba[j*4+3]
  masks.push(mask)
 }
}
function artIndex(id){return Array.from(id).reduce((s,ch)=>s+ch.charCodeAt(0),1)%2}
function letters(c,d,left){
 const ink=d.ink||palette[d.color]||palette[0]
 c.fillStyle=c.strokeStyle=ink;c.lineWidth=1.35;c.lineJoin='round'
 c.font='41.7px '+font;c.textAlign='center';c.textBaseline='middle'
 d.lines.forEach((row,i)=>{
  const chars=Array.from(row),y=i<10?180+66.5*i:967+77*(i-10)
  chars.forEach((ch,j)=>{
   const x=(left?-1:1)*(36+42.7*(left?chars.length-j-1:j))
   c.strokeText(ch,x,y,42);c.fillText(ch,x,y,42)
  })
 })
}
function paint(c,l,cp,sp){
 const {x,z,g,o}=l
 if(abs(x*g)<.00001)return
 c.save()
 c.transform(x*g,z*sp*g,0,cp,0,0)
 c.drawImage(images[o.art],0,0,812,1310)
 if(x<0)c.scale(-1,1)
 letters(c,o.data,x<0)
 c.restore()
}
// At any fixed screen X the ray depth order is sin(theta)/abs(cos(theta)).
// Sorting by sin alone gives the same order on each side of the common spine.
function render(c,layers,p,angle,reading){
 const cp=cos(p),sp=sin(p)
 let queue=layers.map(l=>({z:l.z,l}))
 if(layers.length&&!reading){
  let prev
  for(let i=0;i<=360;i++){
   const t=i/360,a=angle+t*tau*3.8+.45
   const r=115+590*Math.pow(t,.85),z=sin(a),x=r*cos(a),v=111+t*750,y=v*cp+z*r*sp
   if(prev&&abs(x)>r*.69){
    const width=clamp((abs(x)/r-.69)*4,0,1)*(4+4*t)
    queue.push({z,x,y,prev,width})
   }
   prev=[x,y]
  }
 }
 c.lineCap='round'
 for(const q of queue.sort((a,b)=>a.z-b.z)){
  if(q.l){paint(c,q.l,cp,sp);continue}
  c.beginPath();c.moveTo(...q.prev);c.lineTo(q.x,q.y)
  c.strokeStyle='#d8a65c';c.lineWidth=q.width+.12;c.stroke()
  c.strokeStyle='#ffebbc';c.lineWidth=q.width*.58+.08;c.stroke()
 }
 if(!layers.length)return
 if(reading&&layers.length===2){
  const curves=[
   [-240,208,-368,224,-294,259,-155,271],[230,188,350,191,297,219,182,235],
   [-298,343,-583,390,-536,431,-333,460],[289,343,471,386,584,431,410,460],
   [-401,541,-683,581,-632,624,-448,658],[492,510,676,558,646,586,353,608],
   [516,652,772,705,665,799,325,827],[-484,768,-740,902,372,814,319,996],
   [319,996,263,1133,428,1136,294,1213]]
  for(const [i,path] of curves.entries()){
   const [x,y,a,b,d,e,f,g]=path
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,f,g)
   const gradient=c.createLinearGradient(x,y,f,g)
   for(const [pos,col] of [[0,'#fff3cd'],[.5,'#d79c40'],[1,'#ffeba8']])gradient.addColorStop(pos,col)
   c.strokeStyle=gradient;c.lineWidth=i===8?3.5:6;c.stroke()
   c.lineWidth=2.3;c.strokeStyle='#ffedc6';c.stroke()
  }
 }
 c.drawImage(images[2],-74.5,53*cp-61.5,149,123)
 for(let [x,y,r] of [[-147,92,14],[126,62,13],[-512,316,16],[420,277,10],[-741,757,14],[586,511,15],[466,955,16],[-478,956,13],[740,637,8],[-256,175,8]]){
  c.fillStyle='#ffedc4'
  c.beginPath();c.moveTo(x,y-r*1.28)
  for(let k=0;k<4;k++){
   const a=k*pi/2
   c.quadraticCurveTo(x,y,x+r*cos(a),y+1.28*r*sin(a))
  }
  c.fill()
  for(let i=1;i<4;i++){c.beginPath();c.arc(x+32*sin(x+i),y+29*cos(y+i),i*.65,0,tau);c.fill()}
 }
}
export function scene(canvas,snow,tip,select,turn,back,dev){
 const c=canvas.getContext('2d'),pointers=new Map(),box=document.querySelector('#box')
 document.querySelector('#title').src=title
 let w,h,u,dpr,origin,items=[],hits=[],yaw=143*rad,pitch=15*rad,zoom=1,targetZoom=1
 let pair=[],direction=1,velocity=0,last=0,ready=false,drag=null,pinch,flight=null
 const speed=reduced?0:tau/110
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(3,Math.max(1.5,devicePixelRatio))
  canvas.width=w*dpr;canvas.height=h*dpr
 }
 new ResizeObserver(resize).observe(canvas);resize()
 Promise.all([...images.map(img=>img.decode()),document.fonts.load('42px '+font,'冬雪')]).then(()=>{prepare();ready=true})
 const layer=(o,a,g=1)=>({o,a,x:cos(a),z:sin(a),g})
 function model(ids=pair){
  return ids.length?ids.map((i,k)=>layer(items[i],k?0:pi)):items.map(o=>layer(o,yaw+o.offset,o.g))
 }
 function pose(ids){return {ls:model(ids),p:ids.length?0:pitch,angle:ids.length?0:yaw,zoom:ids.length?1:zoom}}
 function frame(ms){
  let end=pose(pair)
  if(!flight)return end
  let t=clamp((ms-flight.time)/520,0,1)
  if(t>=1){flight=null;return end}
  t=t*t*(3-2*t)
  const start=flight.start,mix=(a,b)=>a+(b-a)*t
  const ls=[],before=new Map(start.ls.map(l=>[l.o,l]))
  for(const l of end.ls){
   const s=before.get(l.o);before.delete(l.o)
   ls.push(s?layer(l.o,s.a+delta(l.a-s.a)*t,mix(s.g,l.g)):layer(l.o,l.a+(l.x<0?-1:1)*(1-t)*pi/2,l.g*t))
  }
  for(const s of before.values())ls.push(layer(s.o,s.a,s.g*(1-t)))
  return {ls,p:mix(start.p,end.p),angle:start.angle+delta(end.angle-start.angle)*t,zoom:mix(start.zoom,end.zoom)}
 }
 function tick(ms){
  requestAnimationFrame(tick)
  if(!ready||ms-last<(drag||flight||abs(velocity)>.1?12:28))return
  const dt=clamp((ms-last)/1000,0,.08);last=ms
  if(!pair.length&&!box.open&&!flight){
   if(!pointers.size){
    const base=speed*direction,decay=Math.exp(-dt/.3)
    yaw+=base*dt+(velocity-base)*.3*(1-decay)
    velocity=base+(velocity-base)*decay
   }
   zoom+=(targetZoom-zoom)*(1-Math.exp(-dt*14))
  }else velocity=0
  for(const o of items){
   const e=reduced?1:1-Math.exp(-dt*5)
   o.offset+=delta(o.target-o.offset)*e;o.g+=(1-o.g)*e
  }
  const {ls,p,angle,zoom:scale}=frame(ms)
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  u=Math.min(w/1580,h/1310)*scale
  origin=h/2-u*640
  c.translate(w/2,origin);c.scale(u,u)
  hits=ls.sort((a,b)=>a.z-b.z).map(l=>({...l,cp:cos(p),sp:sin(p)}))
  if(!ls.length){
   c.drawImage(images[2],-74,450,149,123);c.textAlign='center';c.fillStyle='#ffedce';c.font='52px '+font;c.fillText('等你写下第一片雪',0,675)
  }else render(c,ls,p,angle,pair.length&&!flight)
 }
 requestAnimationFrame(tick)
 function hit(e){
  let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-w/2)/u,y=(e.clientY-b.top-origin)/u
  for(let i=hits.length-1;i>=0;i--){
   const l=hits[i],r=x/(l.x*l.g),v=(y-r*l.g*l.z*l.sp)/l.cp
   if(r>=0&&r<812&&v>=0&&v<1310&&masks[l.o.art][Math.floor(v)*812+Math.floor(r)]>30)return l.o
  }
 }
 function distance(){
  const [a,b]=pointers.values()
  return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
 }
 function start(e,moved=false){
  return {x:e.x,y:e.y,a:yaw,b:pitch,moved,ignore:moved,history:[[e.timeStamp,e.x]],extreme:e.x,dir:0}
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
  velocity=0;tip.textContent=''
  if(pointers.size===1){drag=start(e);targetZoom=zoom}
  else{drag.ignore=drag.moved=true;pinch={d:distance(),zoom}}
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId)){
   if(!pair.length&&!drag&&e.pointerType==='mouse')tip.textContent=hit(e)?.data.nick||''
   return
  }
  pointers.set(e.pointerId,e)
  if(pointers.size>1){
   if(!pair.length)targetZoom=clamp(pinch.zoom*distance()/pinch.d,.68,1.65)
   return
  }
  let d=drag,x=e.x-d.x,y=e.y-d.y
  if(Math.hypot(x,y)>5)d.moved=true
  if(!d.moved||pair.length)return
  yaw=d.a-x*130*rad/w;pitch=clamp(d.b-y*78*rad/h,0,pi/4)
  if(abs(e.x-d.extreme)>7&&abs(x)>Math.min(18,abs(y)*.18)){
   d.dir=Math.sign(d.extreme-e.x);d.extreme=e.x
  }
  if(d.dir*(e.x-d.extreme)<0)d.extreme=e.x
  d.history.push([e.timeStamp,e.x])
  while(d.history.length>2&&d.history[1][0]<e.timeStamp-80)d.history.shift()
 }
 function release(e,cancel=false){
  if(!pointers.delete(e.pointerId))return
  if(pointers.size){drag=start([...pointers.values()][0],true);return}
  const d=drag;drag=null
  if(cancel||d.ignore)return
  let dx=e.x-d.x
  if(d.moved){
   if(pair.length){if(abs(dx)>36&&abs(dx)>abs(e.y-d.y))turn(dx<0?1:-1);return}
   if(d.dir){
    direction=d.dir
    const [t,x]=d.history[0],elapsed=e.timeStamp-t
    const v=(x-e.x)*130*rad*1000/w/Math.max(12,elapsed)
    if(!reduced&&e.timeStamp-d.history.at(-1)[0]<80)velocity=direction*clamp(direction*v,0,4)
   }
  }else{
   const o=hit(e)
   if(pair.length){if(!o)back()}
   else if(o)select(items.indexOf(o))
  }
 }
 canvas.onpointerup=e=>release(e)
 canvas.onpointercancel=e=>release(e,true)
 canvas.onpointerleave=()=>tip.textContent=''
 canvas.onwheel=e=>{e.preventDefault();if(!pair.length)targetZoom=clamp(targetZoom*Math.exp(-e.deltaY*.001),.68,1.65)}
 if(dev){
  window.viewTree=(a,b)=>{yaw=a;pitch=clamp(b,0,pi/4);velocity=0;return model().map(l=>l.a)}
  window.treeState=()=>({yaw,pitch,velocity,direction,zoom,pair,ready,angles:model().map(l=>l.a)})
 }
 return {
  adjacent(){
   if(items.length<2)return 0
   const step=tau/items.length
   const i=Math.round((yaw-pi/2)/step-.5)
   return (i%items.length+items.length)%items.length
  },
  level(){pitch=0;zoom=targetZoom=1},
  read(ids){
   const now=performance.now()
   flight=reduced?null:{start:frame(now),time:now}
   pair=ids;velocity=0;tip.textContent=''
  },
  update(data){
   const old=new Map(items.map(o=>[o.data.id,o]))
   items=data.map((d,i)=>{
    const target=-tau*i/data.length,o=old.get(d.id)
    if(o){o.target=target;o.data=d;return o}
    return {data:d,art:artIndex(d.id),target,offset:target,g:old.size&&!reduced?0:1}
   })
  },
  photo(){
   if(!ready||!pair.length)return
   const b=document.createElement('canvas');b.width=2560;b.height=1440
   const ctx=b.getContext('2d');ctx.fillStyle='#020f18';ctx.fillRect(0,0,2560,1440)
   ctx.drawImage(images[3],1000,22,560,120)
   ctx.save();ctx.translate(1280,157);ctx.scale(.87,.87);render(ctx,model(),0,0,true);ctx.restore()
   ctx.font='bold 46px '+font;ctx.textAlign='center';ctx.fillStyle='#ffebc8'
   ctx.fillText(pair.map(i=>items[i].data.nick).join('　×　'),1280,1360,2010)
   b.toBlob(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='圣诞合照.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)})
  }
 }
}