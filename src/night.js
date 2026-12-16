import {nightData} from './night-data.js'

// Reuse the native scene's GLSL verbatim, including the displacement of individual grains.
const source=import.meta.glob('../android/assets/night/*',{eager:true,query:'?raw',import:'default'})
const clamp=x=>Math.max(0,Math.min(1,x))
const comets=[0xff2950,0xffb533,0xbfdfff]
const hues=[0xffb954,0xff6b86,0x92c6ff,0x5ef1db,0xff9252,0xd9a0ff]
const accents=[0xfff0b1,0xffdb89,0xfffaff,0xffb795,0xff5a68,0xaccbff]
const rgb=c=>[(c>>>16)/255,(c>>8&255)/255,(c&255)/255]

function pipeline(gl){
  const programs=new Map()
  function shader(name,type){
    const stage=gl.createShader(type)
    gl.shaderSource(stage,source['../android/assets/night/'+name])
    gl.compileShader(stage)
    if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(name+' '+gl.getShaderInfoLog(stage))
    return stage
  }
  for(const name of ['sky','fir','ribbon','dust','sparks','trail','flare']){
    const program=gl.createProgram()
    for(const stage of [shader(name+'.vert',gl.VERTEX_SHADER),shader((name==='trail'?'sparks':name)+'.frag',gl.FRAGMENT_SHADER)]){
      gl.attachShader(program,stage)
      gl.deleteShader(stage)
    }
    gl.bindAttribLocation(program,0,['fir','sparks'].includes(name)?'position':'uv')
    gl.bindAttribLocation(program,1,'aColor')
    gl.bindAttribLocation(program,2,'aInfo')
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    const uniforms=[]
    for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
      const {name,type}=gl.getActiveUniform(program,i)
      const loc=gl.getUniformLocation(program,name)
      uniforms.push([name,type,loc])
    }
    programs.set(name,{program,uniforms})
  }
  function buffer(data,layout,primitive=gl.POINTS){
    const id=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,id)
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    const stride=layout.reduce((sum,a)=>sum+a,0)
    return (mode=primitive,count=data.length/stride)=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,id)
      let offset=0
      for(let i=0;i<3;i++){
        const width=layout[i]
        if(width){
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i,width,gl.FLOAT,false,stride*4,offset*4)
          offset+=width
        }else gl.disableVertexAttribArray(i)
      }
      gl.drawArrays(mode,0,count)
    }
  }
  function use(name,values){
    const {program,uniforms}=programs.get(name)
    gl.useProgram(program)
    for(const [key,type,location] of uniforms){
      const v=values[key]
      if(type===gl.FLOAT)gl.uniform1f(location,v)
      else if(type===gl.FLOAT_VEC2)gl.uniform2fv(location,v)
      else gl.uniform3fv(location,v)
    }
  }
  return {buffer,use}
}

export function createNight(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'})
  if(!gl)throw Error('WebGL unavailable')
  const {buffer,use}=pipeline(gl)
  const geometry=nightData()
  const fir=buffer(geometry.fir,[3,3,4])
  const ornaments=buffer(geometry.ornaments,[3,3,4])
  const sparks=buffer(geometry.sparks,[3,0,4])
  const quad=buffer(new Float32Array([0,0,1,0,0,1,1,1]),[2],gl.TRIANGLE_STRIP)
  const uv=new Float32Array(901*4)
  for(let i=0;i<=900;i++)uv.set([i/900,0,i/900,1],4*i)
  const band=buffer(uv,[2],gl.TRIANGLE_STRIP)
  const stream=new Float32Array(2048*2)
  for(let i=0;i<2048;i++)stream.set([i/2047,Math.random()],2*i)
  const tail=buffer(stream,[2])
  const grains=new Float32Array(38400*2)
  for(let i=0;i<grains.length;i+=4){
    const seed=Math.random()
    grains.set([i/2,seed,i/2+1,seed],i)
  }
  const dust=buffer(grains,[2])
  let intro,t=0,angle=0,arrival,side=1,lastHue=0,slot=0
  const flights=Array(14).fill(null)
  const base={fit:1}
  function draw(name,mesh,values={},...args){
    use(name,{...base,...values})
    mesh(...args)
  }
  function glow(x,y,radius,color,power,star=0){
    draw('flare',quad,{center:[x,y],radius,hue:rgb(color),power,star})
  }
  function comet(x,y,age,kind,color){
    draw('trail',tail,{center:[x,y],age,kind,hue:rgb(color)})
  }
  function replay(opening=true){
    intro=opening?0:15
    arrival=opening?11.78:-1.96
    flights.fill(null)
  }
  function launch(x,y,radius,age){
    lastHue=(lastHue+1+Math.floor(Math.random()*5))%6
    flights[slot]={x,y,radius,age,color:lastHue,style:Math.floor(Math.random()*6)}
    slot=(slot+1)%flights.length
  }
  function tap(x,y){
    if(intro<12.78)return replay(false)
    launch(x*2-1,Math.min(4.45,Math.max(-3.3,5-y*10)),.65+Math.random()*.28,-.24)
  }
  function firework(f){
    const {age,y,color,style}=f
    if(age<=-1||age>=2.7)return
    const x=f.x*5*base.aspect
    const radius=f.radius*Math.min(1.83,1.49*base.aspect)
    if(age<.48){
      comet(x,y,age,0,0xffcb79)
      if(age<0){
        const u=1+age
        glow(x+.14*Math.sin(u*3.14),y-(6+y)*(1-u)*(1-.43*u),.5,0xffc974,.77)
      }
    }
    if(age<=0)return
    if(age<.75)glow(x,y,.94*radius,hues[color],1.34*Math.exp(-6*age))
    draw('sparks',sparks,{center:[x,y],age,style,radius,hue:rgb(hues[color]),accent:rgb(accents[color])})
  }
  function opening(){
    if(intro<3.67){
      const u=Math.min(1,intro/3.31)
      comets.forEach((color,i)=>{
        const start=1.84+i*2.094395
        const a=start-2.14*u-6.75*u*u,r=3.44*(1-u)
        comet(start,0,intro,1,color)
        glow(Math.cos(a)*r*Math.min(1.55,base.aspect),Math.sin(a)*r,1.05,color,1.22*clamp((3.53-intro)*5))
      })
    }
    if(intro>3.86){
      if(intro<5.19)draw('dust',dust,{lines:1},gl.LINES,8000)
      draw('dust',dust,{lines:0})
    }
    if(intro>3.12&&intro<5.14){
      const age=intro-3.86
      const charge=clamp((intro-3.12)*5)*(1-clamp(age*2.8))
      const flash=Math.exp(-Math.abs(age-.10)*(age<.10?18:5.8))
      glow(0,0,3.6+4*flash,0xffbd73,charge*.91+flash*3.25)
      glow(0,0,1.3+1.9*flash,0xffe4bf,charge*.66+flash*1.54)
    }
  }
  const add=()=>gl.blendFunc(gl.ONE,gl.ONE)
  function frame(dt,prefs){
    t=(t+dt)%3600
    intro=Math.min(15,intro+dt)
    angle=(angle+dt*.145)%(Math.PI*2)
    const aspect=canvas.width/canvas.height
    Object.assign(base,{t,intro,angle,aspect,pixels:canvas.height*.1,reveal:clamp((intro-8.48)/2.43)})
    for(const f of flights)if(f&&f.age<3)f.age+=dt
    arrival-=dt
    while(arrival<=0){
      side=-side
      const y=(aspect<1?1.84:1.05)+Math.random()*1.86
      launch(side*(.53+.19*Math.random()),y,.79+.29*Math.random(),-1-arrival)
      if(Math.random()<.31)launch(side*.805,y-1.7,.47,-1.35-arrival)
      arrival+=[1.42,1.04,.69][prefs.density]*(.85+.27*Math.random())
    }
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.disable(gl.BLEND)
    draw('sky',quad)
    gl.enable(gl.BLEND)
    add()
    for(const f of flights)if(f)firework(f)
    draw('fir',fir)
    if(intro>8.48){
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      draw('fir',ornaments)
    }
    if(intro>10.46){
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      draw('ribbon',band,{unwind:clamp((intro-10.46)/2.06)*1.08})
      add()
      glow(0,3.77,1.42,0xffb348,clamp((intro-10.46)*2.2)*(.98+.09*Math.sin(t*2)),1)
    }
    if(intro<11.2){add();opening()}
    return clamp((intro-11.55)*.72)
  }
  function pose(open){
    if(!open){
      // Rejoin the opening at the floating dust, without replaying the initial comets.
      if(intro>8.5||intro<4.6){
        replay()
        intro=5.96
        arrival-=intro
      }
      return '握拳 · 星尘聚成树'
    }
    if(intro<12.78)replay(false)
    for(let i=0;i<6;i++)launch((i%2?1:-1)*(.41+.32*Math.random()),1+Math.random()*2.3,.65+Math.random()*.33,-.25-.15*i)
    return '张开手掌 · 烟花齐放'
  }
  return {replay,tap,pose,frame,drag:dx=>angle+=dx}
}
