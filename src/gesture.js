// Compare the four fingers with the palm. Ignoring the thumb lets either hand work.
export function classify(points) {
  if(!points || points.length!==21) return null
  const dist=(a,b)=>Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y)
  const palm=dist(0,9)
  if(palm<.018) return null
  let straight=0, folded=0
  for(const tip of [8,12,16,20]){
    const joint=tip-2, base=tip-3
    const reach=dist(tip,0)-dist(joint,0)
    const bend=dist(base,tip)/(dist(base,joint)+dist(joint,tip))
    if(reach>.15*palm && bend>.86) straight++
    if(reach<.03*palm && dist(tip,0)<palm*1.34) folded++
  }
  if(straight>=3 && !folded) return 'open'
  if(folded>=3 && !straight) return 'fist'
  return null
}

// Require a sustained signal. Holding a pose should not override subsequent manual toggles.
export function poseFilter() {
  let previous=null, count=0, active=null
  return pose=>{
    count=pose===previous ? count+1 : 1
    previous=pose
    if(count<(pose?3:5)||active===pose) return
    active=pose
    return pose
  }
}

async function unpack(id) {
  const encoded=document.getElementById(id).textContent
  let compressed
  if(Uint8Array.fromBase64) compressed=Uint8Array.fromBase64(encoded)
  else {
    const raw=atob(encoded)
    compressed=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++) compressed[i]=raw.charCodeAt(i)
  }
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function visionAssets(resolver) {
  if(import.meta.env.MODE==='standalone') {
    const simd=await resolver.isSimdSupported()
    const suffix=!simd && document.getElementById('vision-wasm-basic')?'-basic':''
    const loader=await unpack('vision-loader'+suffix)
    const wasm=await unpack('vision-wasm'+suffix)
    const modelAssetBuffer=await unpack('vision-model')
    const runtime={
      wasmLoaderPath:URL.createObjectURL(new Blob([loader],{type:'text/javascript'})),
      wasmBinaryPath:URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
    }
    return {runtime,model:{modelAssetBuffer},release(){
      URL.revokeObjectURL(runtime.wasmLoaderPath)
      URL.revokeObjectURL(runtime.wasmBinaryPath)
    }}
  }
  const path=new URL(import.meta.env.BASE_URL+'vision/',document.baseURI)
  return {
    runtime:await resolver.forVisionTasks(path+'wasm'),
    model:{modelAssetPath:path+'hand_landmarker.task'}
  }
}

async function openCamera(){
  const capture=video=>navigator.mediaDevices.getUserMedia({audio:false,video})
  try {
    return await capture({facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:20}})
  } catch(error) {
    if(!['OverconstrainedError','TypeError','NotFoundError'].includes(error.name))throw error
    return capture(true)
  }
}

export function setupCamera(spread, toast, cameraHelp, instructions=()=> '张开手掌散开 · 握拳聚合') {
  // Use a detached video as the frame source. No camera preview is rendered.
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  video.autoplay=true
  const label=document.querySelector('#status')
  const button=document.querySelector('#gesture')
  let session=0, stream, model, raf, startupTimer
  function stop() {
    session++
    clearTimeout(startupTimer)
    cancelAnimationFrame(raf)
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    video.srcObject=null
    model?.close()
    model=null
    label.hidden=true
    button.setAttribute('aria-pressed','false')
    button.querySelector('span').textContent='开启手势'
  }

  async function start() {
    if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return cameraHelp()
    const id=++session
    label.hidden=false
    label.textContent='等待摄像头授权…'
    button.setAttribute('aria-pressed','true')
    button.querySelector('span').textContent='关闭手势'
    let stage='permission'
    function timeout(delay) {
      clearTimeout(startupTimer)
      startupTimer=setTimeout(()=>{
        if(id!==session) return
        stop()
        cameraHelp(null,stage)
      },delay)
    }
    try {
      timeout(45000)
      const input=await openCamera()
      if(id!==session) return input.getTracks().forEach(track=>track.stop())
      stage='playback'
      timeout(12000)
      stream=input
      stream.getVideoTracks()[0].onended=()=>{if(id===session) stop()}
      video.srcObject=input
      await video.play()
      if(id!==session) return
      stage='model'
      timeout(30000)
      label.textContent='正在加载手势识别…'
      const {FilesetResolver,HandLandmarker}=await import('@mediapipe/tasks-vision')
      const assets=await visionAssets(FilesetResolver)
      let detector
      try {
        if(id!==session) return
        detector=await HandLandmarker.createFromOptions(assets.runtime,{
          baseOptions:{...assets.model,delegate:'CPU'},
          runningMode:'VIDEO',numHands:1,
          minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55
        })
      } finally {
        assets.release?.()
      }
      if(id!==session) return detector.close()
      clearTimeout(startupTimer)
      model=detector
      const filter=poseFilter()
      let lastVideo=-1, lastFrame=0
      label.textContent=instructions()
      function detect(now) {
        if(id!==session) return
        if(video.readyState>=2 && video.currentTime!==lastVideo && now-lastFrame>70){
          lastVideo=video.currentTime
          lastFrame=now
          try {
            const hand=model.detectForVideo(video,now).landmarks[0]
            const pose=filter(classify(hand))
            if(pose==='open'||pose==='fist') {
              const message=spread(pose==='open')
              label.textContent=message||(pose==='open'?'张开手掌 · 已散开':'握拳 · 已聚合')
            } else if(pose===null) label.textContent=instructions()
          } catch {
            stop()
            toast('手势识别已中断，请重新开启')
            return
          }
        }
        raf=requestAnimationFrame(detect)
      }
      raf=requestAnimationFrame(detect)
    } catch(error) {
      if(id!==session) return
      stop()
      cameraHelp(error,stage)
    }
  }
  button.onclick=()=>label.hidden?start():stop()
  window.addEventListener('pagehide',stop)
  return stop
}
