import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import assert from 'node:assert/strict'

const studio=process.argv.includes('--studio')
const tablet=studio||process.argv.includes('--tablet')
const entry=studio?'src/studio.js':'src/main.js'
const mark=studio?'jincheng.png':'noel.svg'
const {output}=await build({
  configFile:false,
  mode:'standalone',
  publicDir:false,
  base:'./',
  build:{
    write:false,
    modulePreload:false,
    assetsInlineLimit:Infinity,
    rollupOptions:{input:entry,output:{inlineDynamicImports:true}}
  }
})
const scripts=output.filter(file=>file.type==='chunk')
const styles=output.filter(file=>file.fileName.endsWith('.css'))
assert.equal(scripts.length,1)
assert.equal(styles.length,1)
assert.equal(output.length,2)
const js=scripts[0].code.replace(/<\/script/gi,'<\\/script')
const logo=(studio?'data:image/png;base64,':'data:image/svg+xml;base64,')+readFileSync('public/'+mark).toString('base64')

// Only decode the chosen runtime after camera permission is granted.
const wasm='node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal'
const payload={
  'vision-loader':wasm+'.js',
  'vision-wasm':wasm+'.wasm',
  'vision-model':'public/vision/hand_landmarker.task'
}
if(tablet) {
  const basic='node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal'
  payload['vision-loader-basic']=basic+'.js'
  payload['vision-wasm-basic']=basic+'.wasm'
}
const data=Object.entries(payload).map(([id,file])=>{
  const encoded=gzipSync(readFileSync(file),{level:9}).toString('base64')
  return '<script type="application/octet-stream" id="'+id+'">'+encoded+'</script>'
}).join('\n')

const notices=['three','@fontsource/great-vibes','@fontsource/cormorant-garamond']
  .map(pkg=>readFileSync('node_modules/'+pkg+'/LICENSE','utf8')).join('\n')
const result=readFileSync(studio?'index.html':'christmas.html','utf8')
  .replaceAll('./'+mark,logo)
  .replace('</head>',()=>'<style>'+styles[0].source+'</style>\n</head>')
  .replace('<script type="module" src="/'+entry+'"></script>',()=>[
    '<div id="open-tip" style="position:fixed;inset:43% 10% auto;text-align:center;line-height:1.8">若页面无法启动，请先将 HTML 保存到本机，再使用新版 Chrome 打开，避免在微信或 QQ 内预览。</div>',
    '<script type="text/plain" id="notices">'+notices+'</script>',
    data,
    '<script type="module">'+js+'\ndocument.getElementById("open-tip").remove()</script>'
  ].join('\n'))
assert.ok(!result.includes('src="/'+entry+'"'))
assert.ok(!result.includes('./assets/'))
const template=process.argv.includes('--template')
if(!template)mkdirSync('release/html',{recursive:true})
const file=studio?'vibe-wallpaper-library.html':tablet?'christmas-tablet.html':'christmas.html'
const name=template?'public/standalone.html':'release/html/'+file
writeFileSync(name,result)
console.log(name,(Buffer.byteLength(result)/1e6).toFixed(2),'MB')
