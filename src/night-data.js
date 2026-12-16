// Identical geometry for WebGL and Android GLES. Distances are in tenths of the image height.
export function nightData(){
  const data={}
  let seed=16027
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {PI,sin,cos,pow,sqrt}=Math, tau=PI*2, noise=()=>rand()+rand()+rand()-1.5
  function write(name,array) {
    data[name]=new Float32Array(array)
  }
  const points=[]
  const white=[1,.92,.78], rose=[1,.39,.35], gold=[1,.69,.3], red=[1,.06,.09]
  function dot(x,y,z,size,color,power,type=0) {
    points.push(x,y,z,...color.map(v=>power*v),size,rand()*100,type,0)
  }
  const polar=(a,r,y,...rest)=>dot(r*sin(a),y,r*cos(a),...rest)

  // Distant stars, drifting ice and glitter on the floor.
  for(let i=0;i<2450;i++){
    dot(rand()*26-13,rand()*10-5,-3,i<320?.035+rand()*.094:.007+.025*rand(),
      rand()<.45?[.56,.76,1]:white,.12+rand()*.75,i<320?2:1)
  }
  for(let i=0;i<4700;i++) {
    const a=rand()*tau, r=1.4+rand()*.92+.27*noise()
    dot(r*sin(a),-2.85+.255*cos(a)*r/2+.04*noise(),3,rand()*.033+.008,rand()<.5?rose:gold,.13+.43*rand(),3)
  }
  // 3-D facets of the fir, luminous dust, lamps and flares.
  for(let layer=0;layer<18;layer++) {
    const d=(layer+1)/18
    const count=Math.round(8+20*d)
    for(let b=0;b<count;b++) {
      const theta=(b+rand())*tau/count+layer, radius=(.11+d*1.98)*(.89+.15*rand())
      const h=3.46-d*5.93+noise()*.136, curl=noise()*.48
      const shade=.38+.63*rand()
      for(let j=0;j<55+126*d;j++) {
        const u=pow(rand(),.46), r=radius*u, a=theta+curl*u+.21*noise()
        const y=h+(.33+.51*d)*pow(1-u,1.58)+noise()*(.28-.16*u)+.07*u**4
        const k=rand()
        const c=k<.29?red:k<.48?rose:k<.8?[1,.69,.48]:[.72,.68,.96]
        polar(a,r,y,.012+rand()*.033,c,shade*(.054+.43*u**2)*(k>.94?2:1))
        if(rand()<.022) polar(a,r,y,.18+.38*rand(),rose,.115,2)
        if(rand()<.036){
          const hot=rand()
          polar(a,r,y,.025+rand()*.052,hot<.25?gold:white,1.75)
          polar(a,r,y,.19+rand()*.31,hot<.45?rose:gold,.55,2)
          if(hot>.905) polar(a,r,y,.18+rand()*.38,white,1.75,4)
        }
      }
    }
  }
  for(let layer=1;layer<8;layer++) {
    const depth=(layer+.28)/8
    const n=4+layer
    const offset=rand()*tau
    for(let i=0;i<n*18;i++) {
      const a=i*tau/(n*18)+offset
      const y=3.44-5.78*depth-(.10+.17*depth)*sin(PI*i/18)**2
      polar(a,.125+depth*2.02,y,.023+depth*.025,white,.76+rand()*.35)
    }
  }
  write('fir',points)
  points.length=0
  // Spread the ornaments evenly over the entire circumference.
  for(let i=0;i<226;i++) {
    const a=i*2.399963+.28*noise(), t=sqrt((i+.75)/227)
    const c=i%5===0?[.88,.89,1]:i%2?[1,.72,.32]:[1,.105,.125]
    polar(a,.1+t*(1.96+noise()*.08),3.49-t*5.85+noise()*.15,
      (.063+t*.12)*(.64+rand()*.77),c,1,5)
  }
  write('ornaments',points)

  // Each spark has a 3D launch direction, life, hue mix, flicker seed and an ordered trail.
  const sparks=[]
  for(let i=0;i<230;i++){
    const phi=i*2.3999632+noise()*.19, z=(i+.5)/115-1
    const k=rand(), r=sqrt(1-z*z)*(k<.16?.48+.12*rand():.79+.25*rand())
    const life=.67+.33*rand(), color=rand(), seed=rand()
    for(let j=0;j<42;j++) sparks.push(sin(phi)*r,cos(phi)*r,z,life,color,seed,j/41)
  }
  write('sparks',sparks)
  return data
}
