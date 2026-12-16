import * as T from 'three'
import {rand, tau} from './particles.js'

function paint(width, height, draw) {
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')
  draw(ctx)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

function glow(ctx,x,y,rx,ry,colors) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(rx,ry)
  const f=ctx.createRadialGradient(0,0,0,0,0,1)
  colors.forEach(([offset,color])=>f.addColorStop(offset,color))
  ctx.fillStyle=f
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

export function skyTexture(ratio) {
  const height=1200, width=Math.round(height*ratio)
  return paint(width,height,ctx=>{
    ctx.fillStyle='#01080b'
    ctx.fillRect(0,0,width,height)
    ctx.translate(width/2,height/2)
    ctx.globalCompositeOperation='lighter'
    glow(ctx,0,60,1120,800,[[0,'#001d18'],[.52,'#000d0a'],[1,'#0000']])
    glow(ctx,0,136,580,570,[[0,'#002e1b'],[.37,'#001e12'],[.7,'#000b08'],[1,'#0000']])
    glow(ctx,0,345,840,95,[[0,'#1e3819'],[.34,'#112216'],[1,'#0000']])
    // Distant out-of-focus lights and mist along the horizon.
    for (let i=0;i<340;i++) {
      const x=(rand()-.5)*width
      const y=i<165?(rand()-.5)*height:345+(rand()-.5)*180
      const r=i<165?3+rand()**3*40:6+rand()*26
      const warm=rand()<.63
      ctx.globalAlpha=(.04+rand()*.21)*(i<165?1:.62)
      glow(ctx,x,y,r,r,[[0,warm?'#ffb547':'#38edab'],[.29,warm?'#efac51a1':'#43d89767'],[1,'#0000']])
    }
    ctx.globalAlpha=1
    glow(ctx,0,352,440,9,[[0,'#ffca6c7a'],[1,'#0000']])
  })
}

export function treeStar() {
  const map=paint(768,768,ctx=>{
    ctx.translate(384,384)
    glow(ctx,0,0,380,380,[[0,'#fff3bb'],[.21,'#ffbb4588'],[.53,'#ff9f2728'],[1,'#ffa73300']])
    ctx.save()
    for(let i=0;i<34;i++){
      ctx.rotate(2.4)
      glow(ctx,0,0,90+rand()*230,1+rand()*6,[[0,'#ffe794a0'],[1,'#ffdd6a00']])
    }
    for(const angle of [0,Math.PI/2]) {
      ctx.rotate(angle)
      glow(ctx,0,0,380,5,[[0,'#fff'],[.35,'#ffdd6b88'],[1,'#ffc33c00']])
    }
    ctx.restore()
    const vertex=i=>{
      const a=i*tau/10, r=i%2?45:104
      return [r*Math.sin(a),-r*Math.cos(a)]
    }
    for(let i=0;i<10;i++) {
      const p=vertex(i),q=vertex(i+1)
      const grad=ctx.createLinearGradient(0,0,...(i%2?q:p))
      grad.addColorStop(0,'#fffde1')
      grad.addColorStop(.47,i%2?'#ffc03a':'#fff9b4')
      grad.addColorStop(1,i%2?'#d77a06':'#fff1a4')
      ctx.fillStyle=grad
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.lineTo(...p)
      ctx.lineTo(...q)
      ctx.fill()
      ctx.strokeStyle='#fff7ae'
      ctx.lineWidth=2.5
      ctx.stroke()
    }
    glow(ctx,0,0,52,52,[[0,'white'],[1,'#fff39900']])
  })
  const star=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
  star.position.set(0,2.78,.1)
  star.renderOrder=10
  return star
}
