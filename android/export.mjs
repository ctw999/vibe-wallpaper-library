// Bake the website's exact point clouds and GLSL into assets. No JS engine runs on the tablet.
import {writeFileSync as save, mkdirSync} from 'node:fs'
import {branches,garland,snowfall,floorDust,filaments} from '../src/particles.js'
const dir='build/assets/'
mkdirSync(dir,{recursive:true})
const uniforms='uniform mat4 modelMatrix, mvp;\nuniform float uTime,uPixels,uSpread;\n'
const points={branches,garland,snowfall,floorDust}
for(const [name,make] of Object.entries(points)){
  const {material,geometry}=make({})
  const attrs=geometry.attributes
  const data=new Float32Array(attrs.position.count*13)
  for(let i=0;i<attrs.position.count;i++){
    let j=i*13
    for(const attr of [attrs.position,attrs.aColor,attrs.aInfo,attrs.aTarget]){
      if(!attr) break
      data.set(attr.array.subarray(i*attr.itemSize,(i+1)*attr.itemSize),j)
      j+=attr.itemSize
    }
  }
  save(dir+name+'.bin',data)
  save(dir+name+'.vert','#define '+Object.keys(material.defines)[0]+'\nattribute vec3 position;\n'+uniforms+
    material.vertexShader.replace('uniform float uTime, uPixels, uSpread;','')
      .replace('projectionMatrix*modelViewMatrix','mvp'))
  save(dir+'points.frag','precision highp float;\n'+material.fragmentShader)
}
const {material}=filaments({})
save(dir+'silk.vert','attribute vec2 uv;\nuniform mat4 modelMatrix,mvp;\n'+
  material.vertexShader.replace('projectionMatrix*viewMatrix*p','mvp*vec4(r*cos(a),h,r*sin(a),1.)'))
save(dir+'silk.frag','precision highp float;\n'+material.fragmentShader)
import './night.mjs'
