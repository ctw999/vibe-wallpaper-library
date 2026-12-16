import {embedded,cameraHelp} from './browser.js'
import './style.css'
import {setupPhotos} from './photos.js'
import {setupCamera} from './gesture.js'
import {setupMusic} from './music.js'
import * as T from 'three'
import {filaments,branches, garland, floorDust, snowfall} from './particles.js'
import {skyTexture,treeStar} from './lighting.js'

const $=selector=>document.querySelector(selector)
const canvas=$('#scene')
const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'})
const camera=new T.OrthographicCamera(-5,5,5,-5,.1,60)
camera.position.z=25
const scene=new T.Scene()
const uniforms={uPixels:{value:90},uTime:{value:0},uSpread:{value:0}}
const world=new T.Group(), tree=branches(uniforms), ribbon=garland(uniforms)
const ground=floorDust(uniforms), star=treeStar()
scene.add(world,snowfall(uniforms))
world.add(tree,ribbon,ground,star)
ribbon.add(filaments(uniforms))
ground.rotation.x=.125
let scaleX,scaleY
function resize(){
  const ratio=innerWidth/innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3100000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.left=-5*ratio
  camera.right=5*ratio
  camera.updateProjectionMatrix()
  scaleX=Math.min(1,ratio*1.76)
  scaleY=innerWidth<=680&&innerHeight>580?.91:1
  scene.background?.dispose()
  scene.background=skyTexture(ratio)
}
resize()
window.addEventListener('resize',resize)

let isOpen=false, zoom=1, angle=0, targetZoom=1, elapsed=0, animation=0
let toastTimer
function toast(text){
  const tip=$('#toast')
  tip.textContent=text
  tip.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>tip.classList.remove('visible'),3200)
}

function spread(next) {
  isOpen=next
  $('#burst').setAttribute('aria-pressed',String(next))
  $('#burst span').textContent=next?'聚合粒子':'散开粒子'
}
$('#burst').onclick=()=>spread(!isOpen)

const pointers=new Map()
let moved=false, distance=0, startX,startY
const gap=()=>{
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
const zoomBy=factor=>targetZoom=T.MathUtils.clamp(targetZoom*factor,.62,1.65)
canvas.onpointerdown=e=>{
  if(e.button!==0) return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e)
  if(pointers.size===1) {
    moved=false
    startX=e.x
    startY=e.y
  } else {
    moved=true
    distance=gap()
  }
}
canvas.onpointermove=e=>{
  const last=pointers.get(e.pointerId)
  if(!last)return
  pointers.set(e.pointerId,e)
  if(pointers.size>1){
    const next=gap()
    if(distance>0) zoomBy(next/distance)
    distance=next
  } else {
    if(Math.hypot(e.x-startX,e.y-startY)>5) moved=true
    angle+=(e.x-last.x)*.009
  }
}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||moved)return
  const x=Math.abs(e.x-innerWidth/2), y=(e.y/innerHeight-.5)*10
  if(isOpen || (Math.abs(y)<3.2*scaleY*zoom && x<innerHeight*.1*scaleX*zoom*(1.56+.37*y/zoom))) spread(!isOpen)
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  zoomBy(Math.exp(-e.deltaY*.0013))
},{passive:false})
if(matchMedia('(pointer:coarse)').matches) $('#zoomHint').textContent='双指缩放'

const fullscreen=$('#screen')
function updateScreenButton(){
  const active=!!document.fullscreenElement||document.body.classList.contains('immersive')
  fullscreen.title=active?'退出全屏':'进入全屏'
  fullscreen.setAttribute('aria-label',fullscreen.title)
  fullscreen.querySelector('path').setAttribute('d',active?
    'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5')
}
function exitImmersive(){
  if(!document.body.classList.contains('immersive')) return
  $('#toast').classList.remove('visible')
  document.body.classList.remove('immersive')
  updateScreenButton()
}
fullscreen.onclick=async()=>{
  if(document.body.classList.contains('immersive')) return exitImmersive()
  if(document.fullscreenElement) return document.exitFullscreen()
  try {
    await document.documentElement.requestFullscreen()
  } catch {
    document.body.classList.add('immersive')
    updateScreenButton()
    toast('无法进入全屏，已隐藏控件。点击右上角可恢复')
  }
}
document.onfullscreenchange=updateScreenButton
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') exitImmersive()
})

const updatePhotos=setupPhotos(toast,()=>angle)
setupCamera(spread,toast,cameraHelp)
if(embedded) toast('应用内预览可能限制相机和选图，请保存后用浏览器打开')
setupMusic(toast)
let lastTime=performance.now()
function frame(now) {
  const dt=Math.min(.075,(now-lastTime)/1000)
  lastTime=now
  elapsed+=dt
  if(!pointers.size) angle+=dt*.16
  animation=T.MathUtils.clamp(animation+(isOpen?1:-1)*dt*.67,0,1)
  const f=T.MathUtils.smoothstep(animation,0,1)
  zoom=T.MathUtils.damp(zoom,targetZoom,9,dt)
  uniforms.uSpread.value=animation
  uniforms.uPixels.value=canvas.height*.1*zoom
  uniforms.uTime.value=elapsed
  world.scale.set(scaleX*zoom,scaleY*zoom,zoom)
  tree.rotation.y=angle
  ribbon.rotation.y=angle+elapsed*.087
  ground.rotation.y=elapsed*.06
  star.scale.setScalar((2.18+.065*Math.sin(elapsed*2.3))*(1-f))
  star.material.opacity=1-f
  updatePhotos({angle,f,elapsed,scaleX,scaleY,zoom})
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
