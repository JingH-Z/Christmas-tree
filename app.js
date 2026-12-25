import {scene,palette} from './scene'
const $=id=>document.getElementById(id), offline=JSON.parse($('snapshot').textContent),cfg=CONFIG, local=!cfg.url
const sizes=[1,2,3,4,5,6,7,8,9,10,4,4,4],len=x=>Array.from(x).length
let data=[],all=new Map(),index=-1,cursor=0,busy=false,edit,color,timer,dirty=false
const tree=scene($('scene'),$('snow'),$('tip'),read,turn,back,DEMO&&!offline)
function notify(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,3200)}
function render(id){
 if(index>=0||$('box').open){dirty=true;return}
 dirty=false;data=[...all.values()].filter(x=>!x.gone).sort((a,b)=>a.pos-b.pos)
 tree.update(data,id)
 if($('pairNow'))$('pairNow').disabled=!data.length
 $('empty').hidden=!!data.length||!!offline
 $('count').textContent='已有 '+new Set(data.map(x=>x.author)).size+' 位朋友，写下了 '+data.length+' 片圣诞树'
}
let pair=[],fixed=-1
function read(i){
 if(!data.length)return
 fixed=-1;pair=data.length===1?[i]:[i,(i+1)%data.length];displayPair()
}
function displayPair(){
 index=pair[0];tree.read([...pair]);$('home').hidden=true;$('read').hidden=false
 $('prev').disabled=$('next').disabled=data.length<2||(data.length===2&&fixed!==-1)
 $('page').textContent=String(index+1).padStart(2,'0')+' / '+data.length
 const names=$('names');names.replaceChildren()
 pair.forEach((j,k)=>{
  if(k)names.append('×')
  const b=document.createElement('button');b.textContent=data[j].nick;b.classList.toggle('pinned',fixed===k)
  b.title=k?'选择右边的投稿':'选择左边的投稿';b.onclick=()=>pick(k);names.append(b)
 })
}
function pick(side){
 show();const panel=$('panel')
 panel.innerHTML='<h2>选择'+(side?'右':'左')+'边的投稿</h2>'
 if(pair.length===2)action(fixed===side?'解除固定':'固定这一侧',()=>{
  fixed=fixed===side?-1:side;box.close();displayPair()
 })
 const search=document.createElement('input'),list=document.createElement('div')
 search.placeholder='搜索昵称或内容';search.type='search';panel.append(search,list)
 const groups=new Map()
 data.forEach((d,j)=>{
  if(!groups.has(d.author))groups.set(d.author,[])
  groups.get(d.author).push(j)
 })
 function results(){
  const q=search.value.trim().toLowerCase();list.replaceChildren()
  for(const [id,posts] of groups){
   const found=posts.filter(j=>(data[j].nick+data[j].lines.join('')).toLowerCase().includes(q))
   if(!found.length)continue
   const d=data[posts[0]],group=document.createElement('details'),name=document.createElement('summary')
   const duplicate=data.some(x=>x.nick===d.nick&&x.author!==id)
   name.textContent=d.nick+(duplicate?' · '+String(id).slice(0,6):'')+'　'+posts.length+' 篇'
   group.open=!!q||posts.length===1||posts.includes(pair[side]);group.append(name)
   for(const j of found){
    const row=data[j],b=document.createElement('button')
    b.disabled=pair[1-side]===j
    b.textContent=(b.disabled?'另一侧已选 · ':pair[side]===j?'当前 · ':'')+row.lines[9]+'　'+(row.created?new Date(row.created).toLocaleString('zh-CN'):'示例 '+(j+1))
    b.onclick=()=>{pair[side]=j;box.close();displayPair()}
    group.append(b)
   }
   list.append(group)
  }
  if(!list.children.length)list.textContent='没有找到相关投稿'
 }
 search.oninput=results;results()
}
function turn(d){
 const n=data.length
 if(index<0||n<2)return
 if(fixed>=0){
  let j=pair[1-fixed]
  do{j=(j+d+n)%n}while(j===pair[fixed])
  pair[1-fixed]=j
 }else if(d>0)pair=[pair[1],(pair[1]+1)%n]
 else pair=[(pair[0]-1+n)%n,pair[0]]
 displayPair()
}
function back(){
 if(index<0)return
 index=-1;fixed=-1;pair=[];tree.read([]);$('home').hidden=false;$('read').hidden=true;$('names').replaceChildren();if(dirty)render()
}
$('photo').onclick=tree.photo
$('empty').onclick=()=>compose()
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);$('back').onclick=back
onkeydown=e=>{if(!$('box').open){if(e.key==='Escape')back();if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1)}}
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
let token=offline?'':localStorage.treeKey||'',mine=offline?[]:JSON.parse(localStorage.mine||'[]')
const localKey='christmas-letters-v1'
function portableRows(){return JSON.parse(localStorage.getItem(localKey)||'[]')}
function savePortable({item,n,words,tint,expected}){
 const rows=portableRows(),old=rows.find(x=>x.id===item)
 if((old?.rev||0)!==expected)throw Error('changed')
 const rev=Math.max(0,...rows.map(x=>x.rev))+1
 const row={id:item,author:old?.nick===n?old.author:'local-'+n,created:old?.created||new Date().toISOString(),pos:old?.pos||rev,rev,nick:n,lines:words,color:tint,gone:!words}
 const rest=rows.filter(x=>x.id!==item)
 if(words)rest.push(row)
 localStorage.setItem(localKey,JSON.stringify(rest))
 return row
}
async function api(path,body){
 if(PORTABLE)return savePortable(body)
 let res=await fetch((local?'/api':cfg.url+'/rest/v1')+path,{method:body?'POST':'GET',headers:{...(local?{}:{apikey:cfg.key,Authorization:'Bearer '+cfg.key}),'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout?.(15000)})
 if(!res.ok)throw Error(res.status)
 return res.json()
}
function merge(x){
 if((all.get(x.id)?.rev||-1)<x.rev){all.set(x.id,x);dirty=true}
}
let delay=0,live=false,polling=false,pollTimer
async function sync(){
 if(PORTABLE||offline||polling||(local&&location.search.includes('n=')))return
 polling=true;clearTimeout(pollTimer)
 try{
  while(true){
   let rows=await api('/leaves?rev=gt.'+cursor+'&order=rev.asc&limit=200')
   for(let x of rows){merge(x);cursor=x.rev}
   if(!rows.length||local)break
  }
  if(dirty||!cursor)render()
  delay=0;$('badge').textContent=local?'本地演示':''
 }catch{delay=Math.min(60000,2*delay||4000);$('badge').textContent='连接中断 · 自动重试'}
 finally{polling=false;pollTimer=setTimeout(sync,(delay||(document.hidden?60000:live?45000:local?1200:7500))*(1+Math.random()*.4))}
}
function subscribe(){
 let socket,beat
 try{socket=new WebSocket(cfg.url.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(cfg.key)+'&vsn=1.0.0')}catch{return}
 let ref=0,send=(topic,event,payload)=>socket.send(JSON.stringify({topic,event,payload,join_ref:"1",ref:String(++ref)}))
 socket.onopen=()=>{
  send('realtime:tree','phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:""},private:false,postgres_changes:[{event:'*',schema:'public',table:'leaves'}]},access_token:cfg.key})
  beat=setInterval(()=>send('phoenix','heartbeat',{}),25000)
 }
 socket.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.event==='system')live=m.payload.status==='ok'
  if(m.event==='phx_reply'&&m.payload.status==='error')socket.close()
  if(m.event==='postgres_changes'){merge(m.payload.data.record);if(dirty)render()}
 }
 socket.onclose=()=>{live=false;clearInterval(beat);setTimeout(subscribe,20000+Math.random()*5000)}
}
if(offline){offline.forEach(merge);render();$('badge').textContent='离线珍藏';$('write').textContent='开始阅读';$('write').onclick=()=>read(0);$('invite').hidden=true}
else{
 if(DEMO){
 if(PORTABLE){
  $('badge').textContent='单机版'
  const saved=portableRows();saved.forEach(merge);mine=saved.map(x=>x.id)
 }
 let count=PORTABLE&&localStorage.hideTreeExamples==='1'?0:Math.min(100,Math.max(0,Number(new URLSearchParams(location.search).get('n')??4)))
 let seeds=['树 二叉 平衡树 哈希冲突 递归的尽头 是一片叶子呀','光 量子 相对论 万有引力 星星的轨迹 穿过了平行线','π 极限 微积分 无穷级数 相遇的概率 比想象中更大','钱 股票 复利呀 长期持有 快乐的利息 每天都涨一点','愿 你呀 岁平安 岁岁欢愉 一路有灯火 也有朋友等你','那 一年 操场上 晚风吹过 我们骑着车 穿过梧桐树下','雪 落在 窗台上 安静一夜 清晨推开窗 城市变成白色','祝 期末 不挂科 老师捞我 图书馆有座 食堂不用排队']
 for(let i=0;i<count;i++){
 const sample=EXAMPLES[i]
 if(sample){
 merge({id:'demo'+i,author:i,nick:sample.nick,lines:sample.rows,ink:sample.color,color:0,pos:i-100,rev:0})
 continue
 }
 let lines=seeds[i%8].split(' ');lines[2]=lines[2].slice(0,3)
 lines.push(...[
 '沿着指针找到你 二叉树的左边是我 右边留给最好的朋友 树根下面藏着一份礼物 编译通过 没有报错 准时下课',
 '想把星光送给你 沿着弯曲时空飞行 把整个宇宙装进口袋 在每一个星系说晚安呀 星河滚烫 今夜有光 送给远方',
 '画个圆圈拥抱你 从零一直走到无穷 每条曲线都有交点吗 至少此刻我们相遇在此 平安喜乐 岁岁年年 无限循环',
 '愿你每天睡得香 每一笔都收获欢喜 年末结算是满满好运 新的一年继续投资快乐 长期主义 不负光阴 也不负你',
 '今晚一起看星星 把心愿藏进雪花里 等到明年冬天再见面 我们还要一起写圣诞树 圣诞快乐 冬日来信 见字如晤',
 '车铃响过旧礼堂 操场晚霞落在肩头 那年我们聊了整整夜 直到天光照亮宿舍窗台 青春未完 来日方长 常常见面',
 '脚印排成两行诗 热可可还冒着白气 想约你去看一场初雪 再给小雪人围上红围巾 雪落无声 灯火可亲 冬日安好',
 '早八从来不迟到 每次选课都能选上 祝愿论文一次就通过 放假一起回家吃顿火锅 万事胜意 绩点高高 假期长长'
 ][i%8].split(' '))
 if(!lines.every((x,j)=>len(x)===sizes[j]))throw Error(lines)
 merge({id:'demo'+i,author:i,nick:['小林','阿光','圆圆','可可','小满','南风','阿雪','小鹿'][i%8],lines,color:i%5,pos:i-100,rev:0})
 }
 render()
 }else subscribe()
 if(!local||!location.search.includes('n='))sync();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!local||!location.search.includes('n=')))sync()})
 $('write').onclick=()=>compose()
 if(!local||!new URLSearchParams(location.search).has('n')){
  const bar=document.createElement('div');bar.id='tryTree'
  bar.innerHTML='<button id="addLeaf">＋ 新增树片</button><button id="pairNow">预览相邻两片 ›</button>'
  $('home').prepend(bar)
  $('addLeaf').onclick=()=>compose()
  $('pairNow').onclick=()=>read(tree.adjacent())
  $('pairNow').disabled=!data.length
 }
 if(DEMO&&!new URLSearchParams(location.search).has('n')){
  const sample=document.createElement('button');sample.id='fillSample';sample.textContent='填入示例'
  $('nick').after(sample)
  sample.onclick=()=>{
   if(fields.some(f=>f.value)&&!confirm('用示例替换当前草稿？'))return
   const lines='星 夜色 冬日里 温暖的光 一路有灯火 也有朋友等你 今晚一起看星星 把心愿藏进雪花里 等到明年冬天再见面 我们还要一起写圣诞树 圣诞快乐 冬日来信 见字如晤'.split(' ')
   fields.forEach((f,i)=>f.value=lines[i]);preview()
  }
 }
}
$('tip').textContent='';setTimeout(()=>{$('tip').textContent=''},4500)
const box=$('box')
$('close').onclick=()=>box.close();box.onclose=()=>{if(dirty)render()}
function show(form=false){$('panel').hidden=form;$('form').hidden=!form;if(!box.open)box.showModal()}
function action(text,fn){let b=document.createElement('button');b.textContent=text;b.onclick=fn;$('panel').append(b)}
$('menu').onclick=()=>{if(index>=0)back()
 show();$('panel').innerHTML='<h2>圣诞夜来信</h2><p>左右旋转 · 上下调整视角<br>点文字阅读，点空白返回</p>'
 if(!offline){
 action('写下我的半棵树',()=>compose())
 if(PORTABLE)action(localStorage.hideTreeExamples==='1'?'显示四份示例':'隐藏示例，只看自己的树',()=>{
  localStorage.hideTreeExamples=localStorage.hideTreeExamples==='1'?'0':'1';location.reload()
 })
 else action('邀请朋友',()=>$('invite').click())
 }
 action('恢复平视',()=>{box.close();back();tree.level()})
 action('从第一片读起',()=>{box.close();read(0)})
 if(offline)return
 action('收藏这棵圣诞树 ↓',archive)
 $('panel').insertAdjacentHTML('beforeend','<p>我的投稿 · 仅本浏览器可管理</p>')
 for(let x of data.filter(d=>mine.includes(d.id))){
 action('编辑　'+x.nick+' · '+x.lines[9],()=>compose(x))
 action('删除这片',()=>{if(confirm('确定删除这片树？'))submit(x,null)})
 }
}
async function archive(){
 await sync()
 let rows=[...all.values()].filter(x=>!x.gone).sort((a,b)=>a.pos-b.pos)
 if(delay&&!confirm('网络异常，只收藏已加载的内容？'))return
 let doc=new DOMParser().parseFromString(CARD,'text/html').documentElement
 doc.querySelector('#bundle').textContent=$('bundle').textContent
 doc.querySelector('#snapshot').textContent=JSON.stringify(rows).replaceAll('<','\\u003c')
 doc.querySelector('dialog').removeAttribute('open');doc.querySelector('#panel').replaceChildren();doc.querySelector('#rows').replaceChildren();doc.querySelector('#colors').replaceChildren();doc.querySelector('#preview').replaceChildren()
 doc.querySelector('#names').replaceChildren();doc.querySelector('#home').hidden=false;doc.querySelector('#read').hidden=true;doc.querySelector('#toast').hidden=true
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['<!doctype html>'+doc.outerHTML],{type:'text/html;charset=utf-8'}));a.download='我们的圣诞树2026.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('invite').onclick=async()=>{
 try{if(navigator.share)return await navigator.share({title:document.title,url:location.href});await navigator.clipboard.writeText(location.href);notify('邀请链接已复制')}catch(e){if(e.name!=='AbortError')prompt('复制链接，或用微信右上角分享',location.href)}
}
const fields=sizes.map((size,i)=>{
 let label=document.createElement('label');label.innerHTML='<input aria-label="第'+(i+1)+'行" placeholder="'+size+' 个字"><span></span>';$('rows').append(label)
 let f=label.firstChild
 f.oninput=e=>{if(!e.isComposing)preview()};f.oncompositionend=preview
 f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)fields[i+1]?.focus()}
 f.onpaste=e=>{
 let a=e.clipboardData.getData('text').trim().split(/\r?\n/)
 if(a.length>1){e.preventDefault();a.slice(0,13-i).forEach((x,j)=>fields[i+j].value=x.trim());preview()}
 }
 return f
})
palette.forEach((p,i)=>{let b=document.createElement('button');b.style.background=p;b.title=['暖雪白','香槟金','浅松绿','冰川蓝','淡玫瑰红'][i];b.onclick=()=>{color=i;preview()};$('colors').append(b)})
$('nick').oninput=preview
function compose(x){
 if($('fillSample'))$('fillSample').hidden=!!x
 edit=x;let d=JSON.parse(localStorage.getItem('draft'+(x?.id||''))||'null')||x
 $('nick').value=localStorage.nickname||d?.nick||'';$('nick').readOnly=!PORTABLE&&!!localStorage.nickname
 if(PORTABLE&&d?.nick)$('nick').value=d.nick
 fields.forEach((f,i)=>f.value=d?.lines[i]||'');color=d?.color||0;$('err').textContent=''
 $('save').textContent=x?'保存修改':'把它挂上圣诞树';show(true);preview()
}
function preview(){
 let lines=fields.map((f,i)=>{
 let m=len(f.value);f.nextSibling.textContent=m+'/'+sizes[i];f.nextSibling.style.color=m===sizes[i]?'#b6ebc7':m>sizes[i]?'salmon':'';return f.value
 })
 let p=$('preview');p.style.color=palette[color];p.textContent=lines.map((x,i)=>Array.from(x).slice(0,sizes[i]).join('')+'·'.repeat(Math.max(0,sizes[i]-len(x)))).join('\n')
 Array.from($('colors').children).forEach((b,i)=>b.className=i===color?'on':'')
 localStorage.setItem('draft'+(edit?.id||''),JSON.stringify({lines,color,nick:$('nick').value}))
 return lines
}
$('save').onclick=()=>{
 let lines=preview()
 if(!$('nick').value.trim()||lines.some((x,i)=>!x.trim()||len(x)!==sizes[i]))return $('err').textContent='请填好昵称，并按每行字数写满 13 行'
 submit(edit,lines)
}
async function submit(x,words){
 if(busy)return
 busy=true;$('save').disabled=true;$('close').disabled=true;box.oncancel=e=>e.preventDefault()
 let n=$('nick').value.trim()
 try{
 if(!PORTABLE&&!token)localStorage.treeKey=token=rand()
 let item=x?.id||(localStorage.pending ||= crypto.randomUUID())
 let result=await api('/rpc/hang',{item,k:token,n,words,tint:color,expected:x?.rev||0})
 let row=Array.isArray(result)?result[0]:result
 if(words){localStorage.nickname=n;if(!mine.includes(item))mine.push(item);localStorage.mine=JSON.stringify(mine)}
 localStorage.removeItem('draft'+(x?.id||''));if(!x)localStorage.removeItem('pending')
 merge(row);box.close();back();render(item);notify(words?'你的圣诞树，已经长在这里了。':'已摘下这片树')
 }catch{if(words)$('err').textContent='未能保存，草稿已保留，请重试或重新打开最新投稿';else alert('删除失败，请重试')}
 finally{busy=false;$('save').disabled=false;$('close').disabled=false;box.oncancel=null}
}