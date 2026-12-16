import * as T from 'three'
import {filaments,branches, garland, floorDust, snowfall} from './particles.js'
import {skyTexture,treeStar} from './lighting.js'

export function createGreen(canvas,updatePhotos){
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
  let angle=0,elapsed=0,zoom=1,targetZoom=1,animation=0,open=false
  let width,height
  function resize(w,h,pixelRatio){
    width=w
    height=h
    const ratio=w/h
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w,h,false)
    camera.left=-5*ratio
    camera.right=5*ratio
    camera.updateProjectionMatrix()
    scaleX=Math.min(1,ratio*1.68)
    scaleY=ratio<.58?.94:1
    scene.background?.dispose()
    scene.background=skyTexture(ratio)
  }
  function frame(dt,prefs,dragging){
    elapsed+=dt
    if(!dragging) angle+=dt*.16
    animation=T.MathUtils.clamp(animation+(open?1:-1)*dt*.67,0,1)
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
    updatePhotos({angle,f,elapsed,scaleX,scaleY,zoom,width,height})
    renderer.render(scene,camera)
    return 1
  }
  function spread(next) {
    open=next
    const button=document.querySelector('#burst')
    button.setAttribute('aria-pressed',String(next))
    button.querySelector('span').textContent=next?'聚合粒子':'散开粒子'
  }
  function tap(x,y){
    if(open||(Math.abs(x-.5)<Math.min(.46,.27*zoom*height/width)&&y>.15&&y<.86))spread(!open)
  }
  return {frame,resize,tap,pose:spread,get angle(){return angle},
    drag:radians=>angle+=radians, toggle:()=>spread(!open),
    zoomBy:factor=>targetZoom=T.MathUtils.clamp(targetZoom*factor,.62,1.65)}
}
