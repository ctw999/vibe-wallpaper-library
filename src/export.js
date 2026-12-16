import {zipSync,strToU8} from 'fflate'

export function packScenes(keys,library,source){
  if(!source.includes('<body>')||!source.includes('id="vision-model"'))throw Error('Invalid offline template')
  const files=Object.create(null)
  for(const key of keys){
    const html=source.replace('<body>',()=>'<body data-scene="'+key+'">')
      .replace('<main id="home">','<main id="home" hidden>')
    const name=library[key].name+'.html'
    if(keys.length===1)return {name,blob:new Blob([html],{type:'text/html;charset=utf-8'})}
    files[name]=strToU8(html)
  }
  // The model and WASM payloads are already compressed.
  const bytes=zipSync(files,{level:0})
  return {name:'vibe-wallpapers.zip',blob:new Blob([bytes],{type:'application/zip'})}
}

export async function downloadScenes(keys,library,source){
  if(!source){
    const response=await fetch('./standalone.html',{cache:'no-cache'})
    if(!response.ok)throw Error(response.statusText)
    source=await response.text()
  }
  const {name,blob}=packScenes(keys,library,source)
  const link=document.createElement('a')
  link.download=name
  link.href=URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
