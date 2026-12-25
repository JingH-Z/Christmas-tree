const fs=require('fs'),es=require('esbuild')
let cfg={}
const portable=process.argv.includes('--portable')
if(portable&&process.argv.includes('--cloud'))throw Error('Choose one build target')
if(process.argv.includes('--cloud')){
 const env=process.loadEnvFile('site/.env')
 const get=s=>Object.entries(process.env).find(([k])=>k.endsWith('SUPABASE_'+s))?.[1]
 cfg={url:get('URL'),key:get('ANON_KEY')}
 if(!cfg.key||!cfg.url)throw Error('missing public configuration')
}
let js=es.buildSync({entryPoints:['app.js'],nodePaths:['.tools/node_modules'],loader:{'.png':'dataurl','.webp':'dataurl'},bundle:true,write:false,minify:true,target:'es2020',define:{PORTABLE:JSON.stringify(portable),DEMO:JSON.stringify(!cfg.url),EXAMPLES:cfg.url?'[]':fs.readFileSync('reference/example.json','utf8'),CARD:JSON.stringify(fs.readFileSync("card.html","utf8")),CONFIG:JSON.stringify(cfg)}}).outputFiles[0].text
const out=cfg.url?'site/dist':'dist'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(portable?'Christmas.html':out+'/index.html',fs.readFileSync('card.html','utf8').replace('/*bundle*/',()=>js.replace(/<\/script/gi,'<\\/script')))