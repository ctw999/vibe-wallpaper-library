import './studio.css'
import {previewTransition} from './preview-transition.js'
import {downloadScenes} from './export.js'

const standalone=document.body.dataset.scene
const offlineSource=!standalone && document.getElementById('vision-model')
  ? '<!doctype html>\n'+document.documentElement.outerHTML : null
import {presentation} from './presentation.js'
import greenCover from '../android/res/drawable-nodpi/tree.png'
import nightCover from '../android/res/drawable-nodpi/night.png'
import greeting from '../android/assets/title.png'
import {createNight} from './night.js'
import {createGreen} from './green.js'
import {setupPhotos} from './photos.js'
import {setupMusic} from './music.js'
import {setupCamera} from './gesture.js'
import {cameraHelp,embedded,explain} from './browser.js'

const $=id=>document.getElementById(id)
const library={
  green:{name:'流光圣诞树',cover:greenCover,subtitle:'翡翠流光  ·  照片互动',hint:'轻触树身散开或聚合  ·  左右滑动旋转'},
  night:{name:'极光焰夜',cover:nightCover,subtitle:'红金彩带  ·  持续烟花',hint:'轻触夜空放烟花  ·  左右滑动旋转'}
}
const vectors=import.meta.glob('../android/res/drawable/ic_*.xml',{eager:true,query:'?raw',import:'default'})
const icons={
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  music:'M9 17V6l11-2v11M9 9l11-2M9 17.5a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M20 15.5a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0',
  hand:'M7.5 12V5.7a1.5 1.5 0 0 1 3 0V11 3.7a1.5 1.5 0 1 1 3 0V11 5a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6.2c0 4.6-2.8 7.3-7 7.3-3.2 0-4.7-1.4-6.2-3.7l-3.1-5a1.65 1.65 0 0 1 2.6-2L7.5 13Z',
  star:'M10 4c.8 5.8 2.2 7.2 8 8-5.8.8-7.2 2.2-8 8-.8-5.8-2.2-7.2-8-8 5.8-.8 7.2-2.2 8-8ZM18 2v6m-3-3h6m-2 11v5m-2.5-2.5h5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5'
}
for(const [path,xml] of Object.entries(vectors)){
  icons[path.split('ic_').pop().split('.')[0]]=xml.match(/pathData="([^"]+)"/)[1]
}
function icon(name){
  const fill=name==='play'||name==='liked'
  return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" '+
    (fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.8"')+
    '><path d="'+icons[name]+'"/></svg>'
}
for(const i of document.querySelectorAll('[data-icon]'))i.outerHTML=icon(i.dataset.icon)
$('greeting').src=greeting

const prefs={compat:false,fps:30,greeting:true,touch:true,opening:true,density:1,green:false,night:false}
const prefKey='noel.gallery.v2'
try{
  const saved=JSON.parse(localStorage.getItem(prefKey)||'{}')
  for(const k of Object.keys(prefs)){
    if(typeof prefs[k]==='boolean'&&typeof saved[k]==='boolean')prefs[k]=saved[k]
    if((k==='fps'?[20,30,60]:k==='density'?[0,1,2]:[]).includes(saved[k]))prefs[k]=saved[k]
  }
}catch{}
function save(){try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}}
let toastTimer
function toast(message){
  $('toast').textContent=message
  $('toast').classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)
}
const selected=new Set()
let exporting=false
function updateExport(){
  const n=selected.size
  $('export').disabled=exporting||!n
  $('download').disabled=exporting
  $('export').textContent=exporting?'导出中…':n?(n===1?'HTML':'ZIP')+' · '+n:'导出'
}
async function saveScenes(keys){
  if(exporting||!keys.length)return
  exporting=true
  updateExport()
  try{
    toast('正在准备离线文件…')
    await downloadScenes(keys,library,offlineSource)
    toast('已请求下载，请查看浏览器下载记录')
  }catch(error){
    console.error(error)
    toast('导出失败，请刷新页面后重试')
  }finally{
    exporting=false
    updateExport()
  }
}
$('all').querySelector('b').textContent=Object.keys(library).length
$('export').onclick=()=>saveScenes([...selected])
$('download').onclick=()=>saveScenes([active])
let favorites=false
function refresh(){
  let n=0
  for(const [key,d] of Object.entries(library)){
    const liked=prefs[key],card=$('card-'+key)
    if(liked)n++
    card.hidden=favorites&&!liked
    const like=card.querySelector('.like')
    like.innerHTML=icon(liked?'liked':'heart')
    like.setAttribute('aria-label',(liked?'取消收藏':'收藏')+d.name)
    like.setAttribute('aria-pressed',liked)
  }
  $('empty').hidden=!favorites||n>0
  $('favorites').querySelector('b').textContent=n
  $('all').setAttribute('aria-pressed',!favorites)
  $('favorites').setAttribute('aria-pressed',favorites)
}
for(const [key,d] of Object.entries(library)){
  const card=document.createElement('article')
  card.id='card-'+key
  card.innerHTML='<button class="cover"><img alt="" draggable="false"><span class="tile-caption">'+
    '<span><strong>'+d.name+'</strong><small>'+d.subtitle+'</small></span><span class="play">'+icon('play')+
    '</span></span></button><button class="round like"></button>'
  card.querySelector('img').src=d.cover
  card.querySelector('.cover').onclick=()=>{
    try{history.pushState({fromGallery:true},'','#'+key);route()}
    catch{location.hash=key}
  }
  card.querySelector('.like').onclick=()=>{prefs[key]=!prefs[key];save();refresh()}
  const pick=document.createElement('input')
  pick.type='checkbox'
  pick.className='pick'
  pick.title='选择导出'+d.name
  pick.setAttribute('aria-label',pick.title)
  pick.onchange=()=>{
    if(pick.checked)selected.add(key)
    else selected.delete(key)
    updateExport()
  }
  card.append(pick)
  $('tiles').append(card)
}
let filterAnimation
function switchFilter(next){
  if(next===favorites)return
  filterAnimation?.cancel()
  favorites=next
  refresh()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const panel=$('empty').hidden?$('tiles'):$('empty')
  filterAnimation=panel.animate([
    {opacity:.45,transform:'translateX('+(next?12:-12)+'px)'},
    {opacity:1,transform:'translateX(0)'}
  ],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'})
}
$('all').onclick=$('browse').onclick=()=>switchFilter(false)
$('favorites').onclick=()=>switchFilter(true)
refresh()
function syncOptions(){
  for(const btn of document.querySelectorAll('[data-value]')){
    btn.setAttribute('aria-pressed',prefs[btn.parentNode.dataset.key]===Number(btn.dataset.value))
  }
  for(const input of $('options').querySelectorAll('input'))input.checked=prefs[input.name]
}
for(const btn of document.querySelectorAll('[data-value]')){
  btn.onclick=()=>{prefs[btn.parentNode.dataset.key]=Number(btn.dataset.value);save();syncOptions()}
}
for(const input of $('options').querySelectorAll('input')){
  input.onchange=()=>{prefs[input.name]=input.checked;save()}
}
$('settings').onclick=$('adjust').onclick=()=>{
  $('nightOptions').hidden=active!=='night'
  $('optionsTitle').textContent=active==='night'?'极光焰夜设置':'壁纸设置'
  syncOptions()
  $('options').showModal()
}
$('dismissOptions').onclick=$('done').onclick=()=>$('options').close()
$('options').onclick=e=>{if(e.target!==$('options'))return
  const bounds=e.target.getBoundingClientRect()
  if(e.x<bounds.left||e.x>bounds.right||e.y<bounds.top||e.y>bounds.bottom)e.target.close()}

const showFrame=presentation($('bridge'))
const controllers={},pointers=new Map(),stage=$('stage'),title=$('greeting')
let active='',engine,raf,last=0,next=0,moved,startX,startY,scroll=0
const photos=setupPhotos(toast,()=>controllers.green?.angle||0)
const stopCamera=setupCamera(open=>engine?.pose(open),toast,cameraHelp,
  ()=>active==='night'?'张开手掌放烟花 · 握拳聚成树':'张开手掌散开 · 握拳聚合')
setupMusic(toast)
$('burst').onclick=()=>engine.toggle()
$('replay').onclick=()=>engine.replay()
function resize(){
  if(!engine)return
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  const scale=Math.min(devicePixelRatio,2,Math.sqrt(3100000/(w*h)))
  if(active==='night'){
    $('night').width=Math.round(w*scale)
    $('night').height=Math.round(h*scale)
    title.style.width=Math.min(h*.766,w*1.26)+'px'
    title.style.top='88.7%'
  }else{
    engine.resize(w,h,scale)
    title.style.width=Math.min(h*.84,w*.9)+'px'
    title.style.top='11.6%'
  }
  next=0
}
new ResizeObserver(resize).observe(stage)
function frame(now){
  if(now>=next-1.5){
    const dt=last?Math.min(.12,(now-last)/1000):0
    const reveal=engine.frame(dt,prefs,pointers.size>0)
    showFrame($(active),prefs.compat)
    title.hidden=!prefs.greeting||reveal===0
    if(!title.hidden){
      title.style.clipPath=active==='night'?'inset(0 '+Math.max(18,100-100*reveal)+'% 0 18%)':'none'
    }
    last=now
    next=Math.max(next+1000/prefs.fps,now+500/prefs.fps)
  }
  raf=requestAnimationFrame(frame)
}
const transition=previewTransition($('home'),$('player'))
function route(){
  const key=standalone||location.hash.slice(1)
  if(active===key)return
  const previous=active
  if(!active)scroll=scrollY
  stopCamera()
  $('bridge').hidden=true
  cancelAnimationFrame(raf)
  pointers.clear()
  $('toast').classList.remove('visible')
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
  if(immersive())full(false)
  active=Object.hasOwn(library,key)?key:''
  if(!active){
    $('home').hidden=false
    scrollTo(0,scroll)
  }
  const card=previous&&active?null:$('card-'+(active||previous))
  const moving=transition(standalone?null:card?.querySelector('img'),!!active)
  engine=null
  if(!active){
    if($('music').getAttribute('aria-pressed')==='true')$('music').click()
    document.title='金城壁纸'
    return
  }
  const night=active==='night',scene=library[active]
  $('name').textContent=scene.name
  $('hint').textContent=scene.hint
  document.title=scene.name+' · 金城壁纸'
  for(const id of ['green','photos','burst','add'])$(id).hidden=night
  $('night').hidden=$('replay').hidden=!night
  if(moving&&!controllers[active]){
    // Submit the cover animation before compiling the first WebGL scene.
    $('player').inert=true
    raf=requestAnimationFrame(()=>{raf=requestAnimationFrame(startScene)})
  }else startScene()
}
function startScene(){
  $('player').inert=false
  const night=active==='night'
  try{
    engine=controllers[active]??=night?createNight($('night')):createGreen($('green'),photos)
    if(night)engine.replay(prefs.opening)
    title.hidden=true
    last=next=0
    resize()
    frame(performance.now())
  }catch(error){
    console.error(error)
    if(standalone)return explain('无法启动动态预览','请使用支持 WebGL 2 的新版浏览器并开启硬件加速。')
    location.hash=''
    window.addEventListener('hashchange',()=>explain('无法启动动态预览','请在支持 WebGL 2 的新版浏览器中打开文件，并开启硬件加速。'),{once:true})
  }
}
function back(){
  if(immersive())return full(false)
  if(standalone)return
  if(history.state?.fromGallery)history.back()
  else location.hash=''
}
$('back').onclick=back
window.addEventListener('hashchange',route)
window.addEventListener('popstate',route)
document.addEventListener('visibilitychange',()=>{last=next=0;if(document.hidden)stopCamera()})
let hideTimer
function showExit(){
  document.body.classList.add('show-exit')
  clearTimeout(hideTimer)
  hideTimer=setTimeout(()=>document.body.classList.remove('show-exit'),2300)
}
function immersive(){return document.body.classList.contains('immersive')}
function syncFull(on){
  document.body.classList.toggle('immersive',on)
  $('screen').innerHTML=icon(on?'shrink':'expand')
  $('screen').title=on?'退出全屏':'全屏预览'
  $('screen').setAttribute('aria-label',$('screen').title)
  if(on)showExit()
  resize()
}
async function full(on){
  syncFull(on)
  try{
    if(on)await document.documentElement.requestFullscreen()
    else if(document.fullscreenElement)await document.exitFullscreen()
  }catch{if(on)toast('已隐藏控件，轻触后可点右上角退出')}
}
$('screen').onclick=()=>full(!immersive())
document.onfullscreenchange=()=>syncFull(!!document.fullscreenElement)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&active&&!document.querySelector('dialog[open]')&&!document.fullscreenElement)back()
})
const gap=()=>{
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
let distance=0
for(const canvas of [$('green'),$('night')]){
  canvas.onpointerdown=e=>{
    if(immersive())showExit()
    if(!prefs.touch||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,e)
    if(pointers.size===1){moved=false;startX=e.x;startY=e.y}
    else{moved=true;distance=gap()}
  }
  canvas.onpointermove=e=>{
    if(immersive()&&e.pointerType==='mouse')showExit()
    const before=pointers.get(e.pointerId)
    if(!before)return
    pointers.set(e.pointerId,e)
    if(pointers.size>1){
      const current=gap()
      if(distance>0)engine.zoomBy?.(current/distance)
      distance=current
    }else{
      if(Math.hypot(e.x-startX,e.y-startY)>6)moved=true
      if(moved)engine.drag((e.x-before.x)*6/Math.min(canvas.clientWidth,canvas.clientHeight))
    }
  }
  canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)||moved)return
    engine.tap(e.offsetX/canvas.clientWidth,e.offsetY/canvas.clientHeight)
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    if(prefs.touch)engine.zoomBy?.(Math.exp(-e.deltaY*.0013))
  }
}
route()
if(standalone){
  $('home').remove()
  $('back').remove()
  $('download').remove()
}
if(embedded)toast('应用内预览可能限制相机和选图，请保存后用浏览器打开')
