const fs=require('fs'),http=require('http'),crypto=require('crypto')
const file=process.env.DEMO_FILE||'demo.json',rows=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):[]
http.createServer(async(req,res)=>{
 try{
 let url=new URL(req.url,'http://localhost')
 if(url.pathname==='/'){res.setHeader('content-type','text/html;charset=utf-8');return res.end(fs.readFileSync('dist/index.html'))}
 res.setHeader('content-type','application/json')
 if(url.pathname==='/api/leaves')return res.end(JSON.stringify(rows.filter(x=>x.rev>Number(url.searchParams.get('rev').slice(3))).sort((a,b)=>a.rev-b.rev)))
 if(url.pathname!='/api/rpc/hang'||req.method!=='POST')throw Error()
 let body='';req.setEncoding('utf8');for await(let chunk of req){body+=chunk;if(body.length>5000)throw Error()}
 let {k,item,n,words,tint,expected}=JSON.parse(body),author=crypto.createHash('sha256').update(k).digest('hex')
 let r=rows.find(x=>x.id===item),rev=1+Math.max(0,...rows.map(x=>x.rev))
 if(!/^[a-f0-9]{64}$/.test(k)||!/^[-a-f0-9]{36}$/.test(item))throw Error()
 if(r&&r.author!==author)throw Error()
 if(r&&JSON.stringify(words)===JSON.stringify(r.lines)&&n===r.nick&&tint===r.color)return res.end(JSON.stringify(r))
 if((r?.rev||0)!==expected||r?.gone||(!r&&!words))throw Error()
 if(words&&(!Array.isArray(words)||words.length!==13||words.some((x,i)=>!x.trim()||Array.from(x).length!==(i<10?i+1:4))||!n.trim()||n.length>16||![0,1,2,3,4].includes(tint)))throw Error()
 if(!r){r={id:item,author,pos:rev,created:new Date()};rows.push(r)}
 Object.assign(r,{lines:words,nick:words?n:null,color:tint,rev,gone:!words})
 fs.writeFileSync(file,JSON.stringify(rows));res.end(JSON.stringify(r))
 }catch{res.writeHead(400);res.end('{}')}
}).listen(Number(process.env.TREE_LOCAL_PORT||3015),'127.0.0.1')