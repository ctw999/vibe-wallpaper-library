# Vibe Wallpaper Library · 流光壁纸

使用 Node.js 22.12+ 和 npm，在项目根目录运行 `npm ci` 安装依赖。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动 Web 画廊。修改壁纸后重启开发服务以重新生成导出模板 |
| `npm run build` | 生成可部署的 dist 目录，部署时保留 standalone.html |
| `npm run preview` | 本地检查生产构建 |
| `npm run build:html` | 生成离线画廊 `release/html/vibe-wallpaper-library.html` |
| `npm run build:apk` | 编译并验证原生壁纸，生成 `release/apk/vibe-wallpaper-library.apk` |
| `npm run clean` | 删除 dist、release、Android 构建目录、导出模板和复制的 WASM。先另存需要保留的安装包，停止开发服务后再清理 |
| `npm run release` | 测试并生成离线画廊、原生 APK 和浏览器版 APK |

点击封面预览，点击预览右上角下载图标导出当前作品。画廊卡片左上角可勾选，右上角爱心用于收藏。勾选一张下载 HTML，勾选两张及以上下载 ZIP。切换收藏筛选会保留选择。离线文件包含共用播放器、手势模型及资源，直接播放选定作品，不包含用户照片。

## 新增壁纸

Web 在 `src/studio.js` 的 library 注册封面和说明，并接入画布、渲染及交互。Android 使用原生 OpenGL，需在 android/src/noel/tree 中实现渲染与壁纸服务，在 MainActivity.Design、预览、资源及 AndroidManifest.xml 中接入。共享粒子数据可通过 android/export.mjs 生成。打包命令会重新生成数据并编译已接入的壁纸。

[28 秒安卓模拟器录屏](./docs/media/流光壁纸演示.mp4) · [网页版画廊](./docs/media/网页版画廊.png) · [漫天星尘](./docs/media/漫天星尘.png) · [三色螺旋](./docs/media/三色螺旋.png)

## 两版共同的开场

打开「极光焰夜」后，三道星轨在约 3.3 秒时汇聚。约 3.9 秒时从中心爆发出 38,400 颗星尘和 4,000 道光丝。漫天粒子分层飘动，约 6.4 秒开始收束为红、金、银三股螺旋。约 8.5 秒起树身自下而上逐渐成形，然后依次亮起树顶星、红金彩带和祝福。约 13 秒起两侧烟花持续绽放。轻触可跳过片头，也可点击「重播开场」。动画时长会受设备性能影响。

## 使用 HTML

用支持 WebGL 2 的新版 Chrome 打开，点击封面进入预览。收藏、开场、帧率、触控和祝福设置在浏览器允许时保存到当前站点。照片和摄像头画面都在本机处理。照片仅保留至本次页面关闭或刷新，分享原文件时不会附带照片。可选浏览器入口每次使用临时本机地址，收藏和偏好可能不会跨次保留。

- **流光圣诞树**。点击树身或控制栏切换形态，左右拖动旋转，滚轮或双指缩放。一次最多加入 12 张照片，点照片可放大或移除。开启手势后，张开手掌散开，握拳聚合。
- **极光焰夜**。轻触夜空追加烟花，左右滑动旋转。开启手势后，张开手掌触发一组烟花，握拳让星尘再次聚成树。
- **相机与音乐**。点击「开启手势」并授权，识别时不显示相机画面。关闭手势、返回画廊或切到后台会停止相机。右上角可开启音乐、进入全屏。全屏时轻触画面可唤出退出按钮。

- **显示兼容**。如果能看到标题和按钮，但预览区黑屏，可在「壁纸设置」中开启「黑屏兼容模式」。此模式会额外复制渲染帧，如果设备发热可调低帧率。

## 构建

使用 Node.js 20.19+ 或 22.12+。首次安装执行 `npm ci`。开发时运行 `npm run dev`。运行 `npm run build:html` 只打包单文件画廊，运行 `npm run release` 会测试手势、打包同版 HTML、签名校验安卓壁纸和可选浏览器入口，并核对内置文件与release/html 中的 HTML 完全一致。后续两个主版本一起更新，极光场景共用 `src/night-data.js` 和 `android/assets/night/` 中的 GLSL。

旧的单树网页入口保留在 `christmas.html`，可用 `npm run share` 和 `npm run tablet` 分别生成 `release/html/christmas.html` 和 `release/html/christmas-tablet.html`。
 
## GitHub 与 EdgeOne Pages

将源代码推送到 GitHub 后，在 EdgeOne Pages 中关联 `ctw999/vibe-wallpaper-library`，生产分支选 `main`，项目根目录选仓库根目录。使用 Node.js 22.12+，安装命令为 `npm ci`，构建命令为 `npm run build`，输出目录为 `dist`。无需 Android SDK 或签名文件。请保留仓库中 android/res 和 android/assets 的源资源，Web 画廊也会引用它们。

部署整个 dist 目录。上线后检查首页、预览和离线导出，确认 standalone.html 可下载。不要将构建产物或签名密钥提交到 Git。

## 测试与部署

`npm test` 使用模拟关键点验证手势判定与连续帧过滤。`npm run build` 生成可静态托管的 `dist/`，可用 `npm run preview` 本地预览。请通过 localhost 或 HTTPS 访问，以便浏览器允许摄像头授权。

相机视频与照片在浏览器内处理，页面不上传这些数据。手势组件仅在开启时加载。模型来自 [MediaPipe Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，文件保存在 `public/vision/`。Vite 启动时自动复制匹配版本的 WebAssembly 文件。

## 安卓动态壁纸 · 流光壁纸 2.1

安装 `release/apk/vibe-wallpaper-library.apk`，需要支持动态壁纸和 OpenGL ES 2.0 的 Android 9 或更新版本。它沿用旧版 `流光圣诞树.apk` 的包名 `noel.tree` 和本机签名。已装旧版可直接覆盖安装，保留壁纸照片。请勿先卸载。

1. 打开「流光壁纸」，点击方形封面进入预览。点击封面右上角的爱心可收藏。系统允许读取当前动态壁纸信息时，主屏正在使用的款式会标注「使用中」。
2. 在预览中点击右上角查看全屏，使用系统返回手势退出全屏。点击底部调节图标打开设置，更改会自动保存。
3. 点击「设为动态壁纸」，在系统预览里确认并选择主屏幕。如果系统只能打开壁纸列表，请按封面名称选择。锁屏选项和桌面触控转发取决于设备系统及启动器。

### 两款壁纸

- **流光圣诞树**。左右拖动旋转，轻触树身让翡翠绿与金色粒子散开，再次点击会聚合。「选择照片」通过系统文件选择器选取最多 12 张照片，应用只在私有目录保留裁剪后的副本。「管理照片」可重新选择或清空。设置到锁屏时，其他人也可能看到照片。
- **极光焰夜**。开场约 13 秒，汇聚、爆发、漂浮、聚成螺旋后，红金圣诞树和祝福逐渐显现。轻触可跳过开场，之后轻触夜空追加烟花，左右拖动旋转。烟花实时生成，持续交替发射，不会回到片头。预览可重播开场，设置中可调节烟花密度或关闭自动开场。系统确认页直接展示烟花，实际应用时会为底部图标留出空间。

全局设置可调整 20、30 或 60 帧上限（默认 30 帧），开关圣诞祝福和桌面互动。关闭应用后，系统继续通过 WallpaperService 管理壁纸。壁纸不可见时暂停连续绘制，重新可见时继续。系统重建壁纸引擎时可能再次播放开场。两款壁纸均离线运行，无需摄像头，无背景音乐。

[画廊截图](./docs/media/gallery.png) · [极光焰夜截图](./docs/media/aurora.png)

### 重新生成 APK

构建环境需要 JDK 17、Android SDK Platform 34 和 Build Tools 34.0.0。安装 npm 依赖后如需只生成安卓壁纸，在项目根目录执行 `npm run build:apk`。脚本会导出翡翠树的粒子与着色器，并由 `android/night.mjs` 生成新款粒子数据，再编译、签名和校验 APK。非 macOS 环境请设置 `NOEL_JAVA_HOME` 和 `ANDROID_HOME`。

签名密钥和密码保存在本地 `android/.signing/`，已加入 Git 忽略列表。若要后续覆盖安装，请妥善保留该目录，只分发 APK。

## 安卓平板浏览器版

从微信或 QQ 收到文件后，先保存到平板，避免直接在聊天窗口预览。

- 只看动画或选照片，可以用新版 Chrome 打开 `release/html/vibe-wallpaper-library.html`。主按钮直接使用原生多选框，部分安卓文件提供器不返回 MIME 类型时也会尝试解码。长边超过 1920 像素的照片会在浏览器内缩小以减少内存占用。刷新或关闭页面会清空照片。
- 如果本地文件以 `content://` 打开，浏览器可能不提供实时相机。需要手势时，可将同一个单文件部署到 HTTPS，也可以安装并打开 `release/apk/vibe-wallpaper-browser.apk`（Android 9+）。它已内置平板版 HTML，优先通过 Chrome 打开，否则尝试系统默认浏览器。点「开启手势」后，按提示给浏览器和当前页面授权。相机不会出现在画面中。
- 浏览器入口和动态壁纸是两个独立应用。入口使用网络权限在本机 127.0.0.1 临时接收浏览器的页面请求，只返回内置 HTML。传输完成即退出，未访问约 90 秒后超时，不对局域网开放。重新加载请再次点应用图标，旧地址会失效。相机和相册操作在浏览器中完成。
- 重新生成画廊使用 `npm run build:html`。如需重建可选浏览器入口，在准备好安卓 SDK 和签名文件后运行 `./android/browser/build.sh`，脚本会校验内置 HTML 和release/html 中的文件内容是否一致。

已在安卓平板模拟器的 Chrome 验证两款动画和显示兼容路径，在桌面离线 Chrome 用虚拟摄像头验证模型启动、关闭与照片操作。小米 HyperOS 上的浏览器授权及硬件表现需在真机上确认。
