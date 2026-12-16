import * as T from 'three'

export const tau = Math.PI * 2
const { sin, cos, pow, sqrt } = Math
export const rand = T.MathUtils.seededRandom
const noise = () => (rand()+rand()+rand()-1.5)
const mint = [0.27, 1, .65], jade = [.025, .84, .42], pine = [.01,.44,.25]
const light = [1,.80,.45], amber = [1,.37,.045], gold = [1,.57,.14]

// Positions share one vertex shader so that each spark can leave and rejoin its own branch.
const vertexShader = `
uniform float uTime, uPixels, uSpread;
attribute vec3 aColor, aTarget;
attribute vec4 aInfo;
varying vec3 tint;
varying float kind;
void main(){
  float size=aInfo.x;
  float seed=aInfo.y;
  kind=aInfo.z;
  float t=uTime;
  float phase=t*(1.0+fract(seed)*1.8)+seed;
  float flash=pow(.5+.5*cos(phase),6.);
  float pulse=.65+.23*sin(phase*.85)+.58*flash;
  vec3 p=position;
  #ifdef SKY
    p.y=mod(p.y+5.5-t*(.05+.2*fract(seed)),11.)-5.5;
    p.x+=.14*sin(t*.6+seed)+.08*sin(t*.45+seed*.2);
  #endif
  #ifdef TREE
    float f=smoothstep(.0,.84,uSpread-.15*fract(seed*42.));
    vec3 dest=aTarget+vec3(.24*sin(phase*.47),.16*cos(phase*.52),.27*cos(phase*.47));
    p=mix(p,dest,f);
    float spin=sin(f*3.14159)*(.27+fract(seed)*.44);
    p.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xz;
    float front=(modelMatrix*vec4(p,1.)).z;
    float depth=clamp((2.6-p.y)*.2,.0,1.);
    pulse*=mix(.035+.965*smoothstep(-.1-depth*.18,.15+depth*.55,front),.66,f);
    if(kind==4.) pulse*=1.+1.25*pow(max(0.,cos(aInfo.w*53.-t*2.8)),8.);
    if(kind==3.) size*=1.+flash*.55;
    size*=mix(.92,.77,f);
  #endif
  #ifdef GROUND
    pulse*=1.-.82*uSpread;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  float pixels=size*uPixels;
  gl_PointSize=max(1.0,pixels);
  tint=aColor*pulse*min(1.,pixels);
}`
const fragmentShader = `
varying vec3 tint;
varying float kind;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float r=length(p);
  if(r>1.) discard;
  float v;
  if(kind==0.) {
    v=1.-smoothstep(.32,1.,r);
  } else if(kind==1.) {
    v=exp(-r*r*28.)+0.23*pow(1.-r,2.);
  } else if(kind==2.) {
    v=pow(1.-r,2.8);
  } else if(kind==3.) {
    float rays=exp(-min(p.x,p.y)*32.)*pow(1.-r,2.);
    v=rays*1.8+exp(-r*r*100.)+0.27*pow(1.-r,3.);
  } else {
    v=exp(-r*r*9.)+.16*pow(1.-r,2.);
  }
  gl_FragColor=vec4(tint*v,1.);
}`

function batch(type, uniforms) {
  const positions=[], colors=[], targets=[], info=[]
  function dot(x,y,z,size,color,power,kind=0,progress=0) {
    positions.push(x,y,z)
    colors.push(...color.map(c=>c*power))
    info.push(size,rand()*500,kind,progress)
    if(type==='TREE') {
      const angle = rand()*tau, radius = 1.3+pow(rand(),.65)*6.7
      targets.push(radius*cos(angle), noise()*4.3, radius*sin(angle))
    }
  }
  function build() {
    const geometry = new T.BufferGeometry()
    for(const [key,values,n] of [['position',positions,3],['aInfo',info,4],['aColor',colors,3],['aTarget',targets,3]]) {
      if(values.length) geometry.setAttribute(key,new T.Float32BufferAttribute(values,n))
    }
    const material = new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, defines:{[type]:1},
      transparent:true, depthWrite:false, depthTest:false, blending:T.AdditiveBlending
    })
    const points = new T.Points(geometry,material)
    points.frustumCulled=false
    return points
  }
  return {dot,build}
}

export function branches(uniforms) {
  const {dot,build}=batch('TREE',uniforms)
  // Each bough has a drooping spine with lighter, upward-facing sprays along it.
  for(let layer=0;layer<16;layer++){
    const depth=(layer+1)/16, count=Math.round(8+depth*19)
    for(let b=0;b<count;b++) {
      const angle=tau*(b+rand()*.56)/count+layer*2.4
      const reach=(.11+depth*2.19)*(.88+rand()*.18)
      const y=2.5-depth*5.08+noise()*.125
      const curl=noise()*.29, bright=.46+rand()*.64
      for(let i=0;i<70+depth*105;i++){
        const u=sqrt(rand()), r=u*reach
        const a=angle+curl*u+.27*noise()*(1.15-u*.56)
        const h=y+(.43+.51*depth)*pow(1-u,1.6)+noise()*(.26-.14*u)+.09*pow(u,6)
        const x=r*cos(a), z=r*sin(a)
        const k=rand(), c=k<.04?mint:k<.49?jade:pine
        dot(x,h,z,.011+rand()*.034,c,(.066+.68*u*u)*bright*(k<.04?1.9:1))
        if(rand()<.022) dot(x,h,z,.22+rand()*.6,jade,.052,2)
        if(rand()<.023){
          const hot=rand()
          dot(x,h,z,.028+rand()*.054,hot<.5?gold:light,1.68)
          dot(x,h,z,.18+rand()*.17,amber,.52,2)
          if(hot>.96) dot(x,h,z,.27+rand()*.36,light,1.9,3)
        }
      }
    }
  }
  for(let i=0;i<1800;i++) {
    const t=sqrt(rand()),a=rand()*tau,r=(.16+t*2.1)*(.87+rand()*.46)
    dot(r*cos(a),2.51-5.08*t+noise()*.25,r*sin(a),.012+rand()*.034,rand()<.5?jade:gold,1.25)
  }
  return build()
}

// A fine bundle of gold filaments, surrounded by a much wider halo of stardust.
export function garland(uniforms) {
  const {dot,build}=batch('TREE',uniforms)
  for(let i=0;i<13800;i++){
    const t=pow(rand(),.69), strand=i%5
    const a=3.85*tau*t+.25
    const wide=i<5400, spread=wide?.007:i<11000?.096:.32
    const r=.075+2.55*t+(.06+sin(t*39)*.052)*t+noise()*spread
    const h=2.54-5.32*t+sin(a*2+.3)*.043+noise()*spread+
      (strand-2)*(.023+.025*sin(t*33+strand*.25))*(.25+t)
    const x=r*cos(a),z=r*sin(a)
    dot(x,h,z,wide?.022+rand()*.024:.012+rand()*.041,rand()<.58?amber:gold,wide?.46:1.13,4,t)
    if(i%14===0) dot(x,h,z,.21+rand()*.26,amber,.074,2)
    if(i%95===0) dot(x,h,z,.09+rand()*.123,light,1.65,1)
    if(i%350===0) dot(x,h,z,.26+rand()*.25,light,2,3)
  }
  return build()
}

export function floorDust(uniforms) {
  const {dot,build}=batch('GROUND',uniforms)
  for(let i=0;i<8600;i++){
    const a=rand()*tau,ring=i<3700
    const r=ring?2.29+(i%3)*.46+.11*sin(a*3+i%3)+noise()*.072:1.05+pow(rand(),2)*6.5
    const power=(.3+rand())*(ring?.78:.64)*(.6+.4*cos(a*3+r))
    dot(r*cos(a),-2.88+noise()*(ring?.024:.14),r*sin(a),.01+rand()*.036,rand()<.9?gold:mint,power)
    if(i%36===0) dot(r*cos(a),-2.88,r*sin(a),rand()*.23+.1,gold,power*1.45,1)
  }
  return build()
}

export function snowfall(uniforms) {
  const {dot,build}=batch('SKY',uniforms)
  for(let i=0;i<3300;i++) {
    const x=noise()*2+rand()*26-13,y=rand()*11-5.5
    const color=rand()<.58?light:rand()<.6?mint:[.85,.95,1]
    const power=(.24+rand()*.94)*(Math.abs(x)<1.9?.44:1.)
    if(i<2600) dot(x,y,-6,.008+.042*rand()**3,color,power)
    else if(i<3180) dot(x,y,-6,.05+rand()*.19,color,power,1)
    else dot(x,y,-6,.08+rand()*.26,light,power,3)
  }
  return build()
}

// Continuous threads of light under the individual moving sparks.
export function filaments(uniforms) {
  const geo=new T.PlaneGeometry(1,1,900,1)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 coords;
      varying float light;
      void main(){
        float t=uv.x;
        coords=vec2(t,uv.y*2.-1.);
        float a=24.19026*t+.25;
        float r=.075+2.55*t+(.06+sin(t*39.)*.052)*t;
        float h=2.54-5.32*t+sin(a*2.+.3)*.043+coords.y*.18;
        vec4 p=modelMatrix*vec4(r*cos(a),h,r*sin(a),1.);
        light=smoothstep(-.18,.25,p.z);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float uTime, uSpread;
      varying float light;
      varying vec2 coords;
      void main(){
        float t=coords.x;
        float y=coords.y;
        float wave=.35*sin(t*35.+uTime*.36);
        float strength=light*(1.-smoothstep(0.,.45,uSpread))*smoothstep(0.,.04,t);
        float pulse=.78+.22*cos(t*53.-uTime*2.8);
        float core=exp(-abs(y-wave*.36)*28.)+.48*exp(-abs(y+wave)*42.);
        core+=.37*exp(-abs(y-.35-wave*.72)*40.);
        vec3 c=vec3(1.,.72,.26)*core*1.85+vec3(1.,.45,.058)*.46*pow(1.-abs(y),3.);
        gl_FragColor=vec4(c*pulse*strength,1.);
      }`
  })
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  return mesh
}
