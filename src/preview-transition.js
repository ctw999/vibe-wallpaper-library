// Keep the gallery in place behind the player until the cover fills the screen.
export function previewTransition(home,player){
  let motion
  function clear(){
    if(!motion)return
    for(const animation of motion.animations)animation.cancel()
    motion.cover.remove()
    motion=null
  }
  return (image,entering)=>{
    const interrupted=motion && motion.image===image
    const previous=interrupted?getComputedStyle(player).clipPath:null
    const transform=interrupted?getComputedStyle(motion.cover).transform:null
    const opacity=interrupted?getComputedStyle(motion.cover).opacity:null
    clear()
    home.hidden=false
    home.inert=entering
    player.hidden=false
    player.inert=!entering
    const finish=()=>{
      clear()
      home.hidden=entering
      player.hidden=!entering
    }
    const rect=image?.getBoundingClientRect()
    if(!rect?.width||!player.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      finish()
      return
    }
    const w=player.clientWidth,h=player.clientHeight
    const crop='inset('+[rect.top,w-rect.right,h-rect.bottom,rect.left].map(x=>x+'px').join(' ')+' round 14px)'
    const full='inset(0px 0px 0px 0px round 0px)'
    const cover=image.cloneNode()
    cover.className='preview-cover'
    player.append(cover)
    // Uniform scaling keeps the artwork square on both wide and tall screens.
    const scale=rect.width/Math.max(w,h)
    const origin='translate('+(rect.left+rect.width/2-w/2)+'px,'+(rect.top+rect.height/2-h/2)+'px) scale('+scale+')'
    const timing={duration:entering?460:340,easing:'cubic-bezier(.32,0,.18,1)',fill:'both'}
    const mask=player.animate({clipPath:[previous||(entering?crop:full),entering?full:crop]},timing)
    const zoom=cover.animate({transform:[transform||(entering?origin:'none'),entering?'none':origin]},timing)
    const fade=cover.animate(entering?
      [{opacity:opacity??1},{opacity:1,offset:.36},{opacity:0}]:
      [{opacity:opacity??0},{opacity:1,offset:.68},{opacity:1}],
      {...timing,easing:'ease-in-out'})
    motion={image,cover,animations:[mask,zoom,fade]}
    mask.onfinish=()=>{if(motion?.cover===cover)finish()}
    return true
  }
}
