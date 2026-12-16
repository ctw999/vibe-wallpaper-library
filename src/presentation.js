// Some Android graphics drivers produce valid GL pixels but composite a black WebGL layer.
// Probe once after drawing. Only use a CPU copy if the driver needs it or the user requests it.
export function presentation(layer){
  let current,gl,ctx,pixels,rgba
  const broken=new WeakSet()
  function inspect(canvas){
    if(!/Android/i.test(navigator.userAgent))return
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    if(ext&&/Android Emulator OpenGL ES Translator/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))){
      broken.add(canvas)
      return
    }
    const sample=document.createElement('canvas')
    sample.width=sample.height=8
    const probe=sample.getContext('2d',{willReadFrequently:true})
    probe.drawImage(canvas,0,0,8,8)
    if(probe.getImageData(0,0,8,8).data.some((c,i)=>i%4!==3&&c>0))return
    const point=new Uint8Array(4)
    gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,point)
    if(point[0]+point[1]+point[2]>0)broken.add(canvas)
  }
  return (canvas,force)=>{
    if(canvas!==current){
      current=canvas
      gl=canvas.getContext(canvas.id==='green'?'webgl2':'webgl')
      inspect(canvas)
    }
    if(!force&&!broken.has(canvas)){
      layer.hidden=true
      return
    }
    const {width,height}=canvas
    if(!pixels||layer.width!==width||layer.height!==height){
      layer.width=width
      layer.height=height
      ctx=layer.getContext('2d',{alpha:false,willReadFrequently:true})
      pixels=ctx.createImageData(width,height)
      rgba=new Uint8Array(pixels.data.buffer)
    }
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    ctx.putImageData(pixels,0,0)
    layer.hidden=false
  }
}
