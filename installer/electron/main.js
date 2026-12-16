// 魔都世界桌面壳：启动加载公开版最新内容（实时更新），壳本身走 electron-updater。
const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');

const GAME_URL = 'https://kuadeng520-tech.github.io/city/';

// WebGL 游戏：确保 GPU 加速开启
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 900,
    fullscreen: true, // 打开直接全屏，无白条
    autoHideMenuBar: true,
    backgroundColor: '#0a1628',
    // 隐藏白色系统标题栏：深蓝覆盖条+冰青窗口符号，与游戏深蓝黄昏一致；
    // 最小化/最大化/关闭仍可用（Window Controls Overlay），不占游戏画面顶部白条。
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0a1628', symbolColor: '#aee9ff', height: 36 },
    webPreferences: { contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.js') },
  });
  // 在线时正常校验更新缓存；离线/连不上时保留上次缓存（不清光），
  // 先重试一次走缓存/Service Worker，仍失败才显示离线页（资产缓存不丢）。
  let retried = false;
  win.webContents.setUserAgent(win.webContents.getUserAgent() + ' ModuWorldApp/electron');
  win.loadURL(GAME_URL);
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return; // -3 = 已取消，不处理
    if (!retried) {
      retried = true;
      setTimeout(() => win.loadURL(GAME_URL), 1500);
    } else {
      win.loadFile(path.join(__dirname, 'offline.html'));
    }
  });
  // F11 切换全屏/窗口（Esc 留给游戏设置，不拦截）
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  // 不清缓存：在线更新、离线兜底，资产缓存保留
  createWindow();
  // 壳自动更新：走 github.io 通用更新源（不用 VPN、和开网页一样），
  // latest.yml/latest-linux.yml 与安装包同在 downloads/ 镜像目录。
  // 自动检查+自动下载，下载完系统通知提示重启，重启生效；不用手动重下。
  // 游戏内容更新不在此列：重启拉公开版即最新。
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.setFeedURL({ provider: 'generic', url: 'https://kuadeng520-tech.github.io/downloads/' });
      autoUpdater.autoDownload = true;
      autoUpdater.autoInstallOnAppQuit = true;
      const check = () => autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      check();
      setInterval(check, 4 * 60 * 60 * 1000); // 每 4 小时再查一次
    } catch (e) { /* 更新失败不挡游戏 */ }
  }
});

ipcMain.on('modu-exit', () => app.quit());
app.on('window-all-closed', () => app.quit());
