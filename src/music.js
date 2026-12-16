// A soft music-box arrangement of the traditional carol "We Wish You a Merry Christmas".
const melody=[
  [67,1],[72,1],[72,.5],[74,.5],[72,.5],[71,.5],[69,1],[69,1],[69,1],
  [74,1],[74,.5],[76,.5],[74,.5],[72,.5],[71,1],[67,1],[67,1],
  [76,1],[76,.5],[77,.5],[76,.5],[74,.5],[72,1],[69,1],[67,.5],[67,.5],
  [69,1],[74,1],[71,1],[72,2],[67,1],
  [72,1],[72,1],[72,1],[71,2],[71,1],[72,1],[71,1],[69,1],[67,2],[74,1],
  [76,1],[74,.5],[72,.5],[79,1],[67,1],[67,1],[67,.5],[67,.5],
  [69,1],[74,1],[71,1],[72,3]
]
const bass=[48,41,50,43,52,45,43,48,48,43,41,43,48,45,43,48]

export function setupMusic(toast){
  const button=document.querySelector('#music')
  let context,master,timer,playing=false
  function chime(note,when,strength){
    for(const [harmonic,amp] of [[1,1],[2,.22],[3.01,.056],[4.03,.052]]) {
      const source=context.createOscillator(), envelope=context.createGain()
      source.frequency.value=440*2**((note-69)/12)*harmonic
      const duration=2.65/Math.sqrt(harmonic)
      envelope.gain.setValueAtTime(0,when)
      envelope.gain.linearRampToValueAtTime(strength*amp,when+.018)
      envelope.gain.exponentialRampToValueAtTime(.00001,when+duration)
      source.connect(envelope).connect(master)
      source.start(when)
      source.stop(when+duration)
    }
  }
  function play(){
    const beat=.54
    let next=context.currentTime+.1, index=0, count=0
    function schedule(){
      while(next<context.currentTime+.4){
        if(count%3===1) {
          const root=bass[(count-1)/3]
          chime(root,next,.052)
          chime(root+7,next+beat,.022)
          chime(root+12,next+beat*2,.021)
        }
        const [note,duration]=melody[index++]
        chime(note+12,next,.064)
        next+=duration*beat
        count+=duration
        if(index===melody.length){
          next+=beat*2
          count=index=0
        }
      }
    }
    schedule()
    timer=setInterval(schedule,150)
  }
  button.onclick=async()=>{
    if(playing){
      clearInterval(timer)
      master.gain.setTargetAtTime(0,context.currentTime,.06)
      const old=context
      setTimeout(()=>old.close(),380)
      playing=false
    }else{
      try {
        context=new AudioContext()
        await context.resume()
        master=context.createGain()
        master.connect(context.destination)
        play()
        playing=true
      }catch{return toast('此浏览器无法播放音乐')}
    }
    button.setAttribute('aria-pressed',String(playing))
    button.title=playing?'关闭音乐':'播放音乐'
    button.setAttribute('aria-label',button.title)
  }
}
