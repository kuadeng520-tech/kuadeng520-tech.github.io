# 魔都世界安装包套壳（Windows / 安卓 / Linux）

状态：9 号已完整接入并推公开 V1.1.2，**正式打包**。installer 推到站点仓 `kuadeng520-tech.github.io` 的 `installer/`（只有壳代码，不含游戏源码/密钥），Actions 三端打包，产物发本仓 Releases 公开下载，Electron 壳自动更新查同一 Releases。

## 方案结论（GitHub 开源候选核对后）

| 候选 | 覆盖 | 引擎 | 更新 | 结论 |
|---|---|---|---|---|
| **Electron + electron-builder**（MIT） | Windows / Linux | 自带 Chromium，WebGL 一致、帧率最稳 | electron-updater + GitHub Releases；内容走公开版实时更新 | **桌面端采用** |
| **Capacitor**（MIT，Ionic） | 安卓（iOS 后续） | 系统 WebView | 内容走公开版实时更新；壳更新发新 APK | **安卓端采用** |
| Tauri 2（MIT/Apache-2.0） | Win/Linux/安卓一套 | 系统 WebView，Linux 是 WebKitGTK | 官方 updater 插件，更新须签名 | 备选：包小，但 Linux WebKitGTK 跑 Three.js 帧率/兼容风险大 |
| PWA/TWA | 安卓 | Chrome | 实时 | 备选：最轻，但不是真安装包体验 |

不选 Tauri 做主方案的原因：魔都世界是 Three.js 重 WebGL 游戏，Electron 自带 Chromium 与主人真机浏览器同引擎；Tauri 在 Linux 用 WebKitGTK，WebGL 性能和兼容性不可控。包体积大（Electron 壳约 80–150MB）对一款资产本身数百 MB 的游戏可接受。

## 实时更新怎么实现（两层）

1. **游戏内容层（实时）**：壳启动直接加载公开版 `https://kuadeng520-tech.github.io/city/`，每次推公开新版，玩家下次启动就是新版，不用重装。资产仍按游戏既有全量下载流程从资产仓 CDN 拉，未下载好不进游戏的规矩不变。
2. **壳层（低频）**：Electron 用 electron-updater 查 GitHub Releases，有新壳自动下载、重启生效；安卓壳有变化时发新 APK，游戏内容更新不依赖换 APK。

这样安装包只装壳（不塞 488MB dist + 801MiB 资产），更新不用每次下几百 MB。若以后要离线完整包，再把 dist 资产打进壳，代价是每次更新下大包——默认不做。

## 目录

- `electron/`：Windows（NSIS）+ Linux（AppImage/deb）壳，含自动更新、全屏、GPU 加速开关。
- `capacitor/`：安卓壳，横屏、全屏、远程入口。
- `.github/workflows/build-installers.yml`：GitHub Actions 免费 runner 三端打包（本机无 Rust/Android/Windows 交叉工具链，云端打）。
- `tauri/`：备选骨架配置，未启用。

## 正式打包顺序（9 号完整接完后）

1. 9 号四件（ground/quays/vegetation/huangpu）完整接入，推公开 V1.1.0，验 live，同步源码 `modu-world` 与资产仓。
2. 把本目录推到源码仓（或独立仓），GitHub Actions 手动触发 `build-installers`。
3. 产出：Windows `魔都世界-Setup.exe`、Linux `魔都世界.AppImage` + `.deb`、安卓 `魔都世界.apk`，发 GitHub Releases，公开版网页放下载入口。
4. 主人真机各装一遍验收：启动进游戏、帧率、横屏、更新提示。

## 免费与签名说明

- 全部开源免费，不花钱。Windows 未签名安装包会弹 SmartScreen「未知发布者」，点「仍要运行」可装；代码签名证书要花钱，暂不买。
- 安卓先出 debug 签名 APK 可直接侧载安装；以后上架再用公司资质 + 正式 keystore（keystore 必须主人自己保管，丢了无法覆盖更新）。
- Linux AppImage 下载后加可执行权限即可运行。
