const browserApp=()=>document.getElementById('tiles')?'流光壁纸浏览器版':'圣诞树浏览器版'
export const embedded=/MicroMessenger|QQ\/|Weibo|; wv\)/i.test(navigator.userAgent)
export const localFile=['content:','file:'].includes(location.protocol)

export function explain(title, message, allowFile=false) {
  const panel=document.querySelector('#help')
  document.querySelector('#help-title').textContent=title
  document.querySelector('#help-message').textContent=message
  document.querySelector('#single-picker').hidden=!allowFile
  document.querySelector('#dismiss').onclick=()=>panel.close()
  if (!panel.open) panel.showModal()
}

export function cameraHelp(error,stage) {
  if(stage==='model') return explain('手势识别未能加载',
    '摄像头已关闭。请用新版 Chrome 打开完整的单文件 HTML，再试一次。仍可使用触控互动。')
  if(stage==='playback') return explain('没有收到摄像头画面',
    '请关闭正在使用相机的其他应用，回到此页面再点「开启手势」。')
  if(error?.name==='NotReadableError'||error?.name==='NotFoundError') {
    return explain('摄像头不可用','请确认平板的相机访问开关已打开，并关闭正在使用相机的其他应用。')
  }
  if(embedded) return explain('请用浏览器打开',
    '当前应用的预览窗口可能限制了摄像头。请把 HTML 保存到平板，在文件管理器中选择用 Chrome 打开。\n如果本地文件仍受限，可用配套的「'+browserApp()+'」打开。')
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||location.protocol==='content:') {
    return explain('当前打开方式限制了摄像头',
      '请使用配套的「'+browserApp()+'」在平板本机打开，或使用 HTTPS 网页。局域网普通 HTTP 地址无法使用实时手势。')
  }
  explain('未获得相机权限',
    '请允许浏览器使用相机，并检查浏览器中此页面的相机权限，再点「开启手势」。'+
    (localFile?'\n如果本地文件不弹出授权框，请改用配套的「'+browserApp()+'」。':''))
}
