// 魔都世界桌面壳：启动加载公开版最新内容（实时更新），壳本身走 electron-updater。
const { app, BrowserWindow, shell, session } = require('electron');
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
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  // 每次启动拉最新公开版，禁用缓存避免旧版残留
  win.loadURL(GAME_URL, { extraHeaders: 'Cache-Control: no-cache\n' });
  win.webContents.on('did-fail-load', () => {
    win.loadFile(path.join(__dirname, 'offline.html'));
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

app.whenReady().then(async () => {
  try { await session.defaultSession.clearCache(); } catch (e) { /* 清缓存失败不挡游戏 */ }
  createWindow();
  // 壳自动更新：查 GitHub Releases，下载后重启生效（开发环境跳过）
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.checkForUpdatesAndNotify();
    } catch (e) { /* 更新失败不挡游戏 */ }
  }
});

app.on('window-all-closed', () => app.quit());
