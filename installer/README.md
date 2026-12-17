# 魔都世界安装包套壳（Windows / 安卓 / Linux）

状态：V1.2.1 **全量包**（资源打进壳、首次秒进、更新只下变化），三端打包发布中（安卓首跑遇 Maven 429 限流，重触发）。installer 推到站点仓 `kuadeng520-tech.github.io` 的 `installer/`（只有壳代码，不含游戏源码/密钥；资源构建时从资产仓 pin 拉取，不进 git），Actions 三端打包，产物发本仓 Releases 公开下载，Electron 壳自动更新查同一 Releases（blockmap 差分）。

## 方案结论（GitHub 开源候选核对后）

| 候选 | 覆盖 | 引擎 | 更新 | 结论 |
|---|---|---|---|---|
| **Electron + electron-builder**（MIT） | Windows / Linux | 自带 Chromium，WebGL 一致、帧率最稳 | electron-updater + GitHub Releases；内容走公开版实时更新 | **桌面端采用** |
| **Capacitor**（MIT，Ionic） | 安卓（iOS 后续） | 系统 WebView | 内容走公开版实时更新；壳更新发新 APK | **安卓端采用** |
| Tauri 2（MIT/Apache-2.0） | Win/Linux/安卓一套 | 系统 WebView，Linux 是 WebKitGTK | 官方 updater 插件，更新须签名 | 备选：包小，但 Linux WebKitGTK 跑 Three.js 帧率/兼容风险大 |
| PWA/TWA | 安卓 | Chrome | 实时 | 备选：最轻，但不是真安装包体验 |

不选 Tauri 做主方案的原因：魔都世界是 Three.js 重 WebGL 游戏，Electron 自带 Chromium 与主人真机浏览器同引擎；Tauri 在 Linux 用 WebKitGTK，WebGL 性能和兼容性不可控。包体积大（Electron 壳约 80–150MB）对一款资产本身数百 MB 的游戏可接受。

## 全量包与更新只下变化（V1.2.0）

资源来源：资产仓 `kuadeng520-tech/city-unbound-assets` pin `a7375e4463ef53f3a446cd869c8f7d7c196e4f86` 的 `assets/`（约 355MB），构建时由 Actions 拉取打进壳，不进 installer git。`scripts/prepare-bundle.mjs` 生成 `bundle-manifest.json`（basename → 相对路径；同名不同内容列 ambiguous 不拦截）。

1. **首次秒进**：游戏资源文件名带内容哈希，basename 即内容身份。桌面壳用本地 127.0.0.1 服务 + 请求拦截按 basename 本地直供（`extraResources: bundle/`）；安卓把 bundle 放进 `www/bundle`，`patch_android.py` 包装 WebViewClient 按 basename 从 APK 内直供（API 26+，低版本走网络）。游戏本体仍加载公开版 `https://kuadeng520-tech.github.io/city/` 最新小文件；桌面端另带构建时游戏快照作离线兜底（本地源存档与在线源分开，仅兜底）。
2. **更新只下变化**：新版换了内容的资产文件名随之变化、不在清单内，走网络只下载变化文件，下完进游戏既有增量缓存；未变化资产继续本地直供。桌面壳本身 electron-updater 走 GitHub Releases + blockmap 差分，只下变化块；安卓游戏内容更新不依赖换 APK，壳/资源包大更新才发新 APK。
3. **体积与分发**：全量包单文件超 Git 100MB 上限，安装包本体只发 Releases，不再镜像进站点仓 `downloads/`（镜像只留 SHA256SUMS/latest.yml/blockmap 等小文件），下载页链接须指向 Releases。

## 目录

- `electron/`：Windows（NSIS）+ Linux（AppImage/deb）壳，含本地 bundle 服务、资产拦截、差分自动更新、全屏、GPU 加速开关。
- `scripts/`：`prepare-bundle.mjs`（资产 → bundle + 清单）、`fetch-game-snapshot.mjs`（公开版游戏壳快照，离线兜底）。
- `capacitor/`：安卓壳，横屏、全屏、远程入口。
- `.github/workflows/build-installers.yml`：GitHub Actions 免费 runner 三端打包（本机无 Rust/Android/Windows 交叉工具链，云端打）。
- `tauri/`：备选骨架配置，未启用。

## 正式打包顺序（9 号完整接完后）

1. 9 号四件（ground/quays/vegetation/huangpu）完整接入，推公开 V1.1.0，验 live，同步源码 `modu-world` 与资产仓。
2. 把本目录推到站点仓 `installer/`，GitHub Actions 手动触发 `build-installers`（或 push installer 路径自动触发）；Actions 免费 runner 拉资产 pin、三端打包、发 Releases。
3. 产出：Windows `魔都世界-Setup.exe`、Linux `魔都世界.AppImage` + `.deb`、安卓 `魔都世界.apk`，发 GitHub Releases，公开版网页放下载入口。
4. 主人真机各装一遍验收：启动进游戏、帧率、横屏、更新提示。

## 免费与签名说明

- 全部开源免费，不花钱。Windows 未签名安装包会弹 SmartScreen「未知发布者」，点「仍要运行」可装；代码签名证书要花钱，暂不买。
- 安卓先出 debug 签名 APK 可直接侧载安装；以后上架再用公司资质 + 正式 keystore（keystore 必须主人自己保管，丢了无法覆盖更新）。
- Linux AppImage 下载后加可执行权限即可运行。
