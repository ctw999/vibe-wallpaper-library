import {explain,embedded} from './browser.js'

const levels=[.48,.65,.83,.33,.73,.56,.9,.42,.81,.59,.71,.88]
const limit=levels.length

export function setupPhotos(toast,getAngle) {
  const images=[]
  const input=document.querySelector('#files')
  const dialog=document.querySelector('#viewer')
  const preview=document.querySelector('#preview')
  let current
  const single=document.querySelector('#single')
  const help=document.querySelector('#help')
  let timer,loading=false
  function cancelTimer(){clearTimeout(timer)}
  function pickerHelp(){
    explain('没有打开相册？',
      '可以试试「从文件选择」，一次选一张。若仍没有弹出选择器，请保存 HTML 后用 Chrome 打开，或使用配套的浏览器入口。',true)
  }
  window.addEventListener('blur',cancelTimer)
  document.addEventListener('visibilitychange',cancelTimer)
  for(const field of [input,single]){
    field.addEventListener('click',e=>{
      if(loading||images.length>=limit) {
        e.preventDefault()
        return toast(loading?'正在读取照片，请稍候':'已放满 12 张照片，点开照片可移除')
      }
      // The tap hits an actual native file input, including on Android WebViews.
      cancelTimer()
      if(field===input)timer=setTimeout(pickerHelp,2300)
    })
    field.addEventListener('cancel',()=>{
      cancelTimer()
      if(embedded && field===input) pickerHelp()
    })
    field.addEventListener('change',async()=>{
      cancelTimer()
      const files=Array.from(field.files)
      field.value=''
      if(!files.length) return
      if(help.open) help.close()
      loading=true
      try{await addPhotos(files)}finally{loading=false}
    })
  }
  function remove(photo){
    URL.revokeObjectURL(photo.url)
    photo.button.remove()
    images.splice(images.indexOf(photo),1)
  }
  document.querySelector('#close').onclick=()=>dialog.close()
  document.querySelector('#remove').onclick=()=>{
    dialog.close()
    remove(current)
  }
  dialog.addEventListener('click',e=>{
    if(e.target===dialog)dialog.close()
  })
  dialog.onclose=()=>preview.removeAttribute('src')

  async function addPhotos(files){
    const room=limit-images.length
    let added=0
    for(const file of files.slice(0,room)){
      let url
      const img=new Image()
      try {
        // Android's document provider can return an empty MIME type.
        url=URL.createObjectURL(file)
        img.src=url
        await img.decode()
        const ratio=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight))
        if(ratio<1){
          const thumb=document.createElement('canvas')
          thumb.width=Math.max(1,Math.round(img.naturalWidth*ratio))
          thumb.height=Math.max(1,Math.round(img.naturalHeight*ratio))
          thumb.getContext('2d').drawImage(img,0,0,thumb.width,thumb.height)
          const blob=await new Promise(resolve=>thumb.toBlob(resolve,'image/webp',.92))
          thumb.width=thumb.height=1
          if(blob){
            URL.revokeObjectURL(url)
            url=URL.createObjectURL(blob)
            img.src=url
          }
        }
      } catch {if(url)URL.revokeObjectURL(url);continue}
      const button=document.createElement('button')
      button.className='photo'
      img.alt='查看照片 '+file.name
      button.append(img)
      const level=levels.find(value=>!images.some(photo=>photo.level===value))
      if(!level) {URL.revokeObjectURL(url);break}
      const photo={button,url,phase:getAngle()+added*2.4,level}
      button.onclick=()=>{
        current=photo
        preview.src=url
        dialog.showModal()
      }
      images.push(photo)
      document.querySelector('#photos').append(button)
      added++
    }
    if(!added)explain('无法读取照片','请选择本机保存的 JPG、PNG 或 WebP 图片。',true)
    else if(files.length>room)toast('最多展示 12 张照片，点击照片可查看或移除')
    else toast('已添加 '+added+' 张照片，点击查看大图')
  }
  return ({angle,f,elapsed,scaleX,scaleY,zoom,width=innerWidth,height=innerHeight})=>{
    if(!images.length)return
    const w=width,h=height
    const cols=Math.min(images.length,w<h?3:4,Math.ceil(Math.sqrt(images.length*w/h)))
    const rows=Math.ceil(images.length/cols)
    const size=Math.min(w*.79/cols,h*.58/rows,w*.32,h*.28)
    images.forEach(({button,phase,level},i)=>{
      const theta=angle-phase
      const front=Math.cos(theta)
      const r=level*2.24
      const x=w/2+Math.sin(theta)*r*scaleX*zoom*h/10
      const y=h/2-(2.52-5.13*level)*scaleY*zoom*h/10
      const row=Math.floor(i/cols)
      const rowCount=Math.min(cols,images.length-row*cols)
      const gx=w/2+(i%cols-(rowCount-1)/2)*size*1.11
      const gy=h*.51+(row-(rows-1)/2)*size*1.13+Math.sin(elapsed+i*4)*5
      const width=h*.086*scaleX*zoom*(1-f)+size*f
      const tilt=Math.sin(i*37+.9)*(9-5*f)
      const opacity=f+(1-f)*Math.max(0,Math.min(1,(front+.15)*3))
      button.style.cssText='width:'+width+'px;height:'+width+'px;opacity:'+opacity+
        ';pointer-events:'+(opacity<.3?'none':'auto')+';transform:translate(-50%,-50%) translate('+
        (x*(1-f)+gx*f)+'px,'+(y*(1-f)+gy*f)+'px) rotate('+tilt+'deg)'
    })
  }
}
