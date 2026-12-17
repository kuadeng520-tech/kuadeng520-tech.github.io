// 魔都世界桌面壳（全量包）：资源打进壳，首次启动秒进；更新只下变化。
// - 游戏本体仍加载公开版最新内容（小文件，在线校验）；连不上时用壳内快照兜底。
// - 资产请求按带内容哈希的 basename 拦截，改走本地 bundle 服务直供，不下载；
//   新版换内容的文件名随之变化、不在清单内，走网络只下变化部分，下完进游戏增量缓存。
// - 壳本身走 electron-updater（GitHub Releases + blockmap 差分，只下变化块）。
const { app, BrowserWindow, shell, ipcMain, session } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');

const GAME_URL = 'https://kuadeng520-tech.github.io/city/';

// WebGL 游戏：确保 GPU 加速开启
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

// ---- 本地 bundle 服务（127.0.0.1 随机端口，CORS 全开，支持 Range）----
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.ktx2': 'image/ktx2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.hdr': 'application/octet-stream',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function bundleDir() {
  const candidates = [
    process.resourcesPath && path.join(process.resourcesPath, 'bundle'),
    path.join(__dirname, '..', 'bundle-staging'), // 开发时
    path.join(__dirname, 'bundle'),
  ].filter(Boolean);
  return candidates.find((d) => fs.existsSync(path.join(d, 'bundle-manifest.json'))) || null;
}

let bundleFiles = {}; // basename -> bundle/assets 下相对路径
let localBase = null; // http://127.0.0.1:<port>

function startLocalServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
        const filePath = path.normalize(path.join(dir, urlPath));
        if (!filePath.startsWith(dir) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
          return res.end();
        }
        const size = fs.statSync(filePath).size;
        const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        const headers = {
          'Content-Type': type,
          'Access-Control-Allow-Origin': '*',
          'Accept-Ranges': 'bytes',
          // 资产名带内容哈希可长缓存；游戏快照文件不长缓存
          'Cache-Control': urlPath.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        };
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
        if (range && (range[1] || range[2])) {
          const start = range[1] ? parseInt(range[1], 10) : Math.max(0, size - parseInt(range[2], 10));
          const end = range[1] && range[2] ? Math.min(parseInt(range[2], 10), size - 1) : size - 1;
          if (start > end || start >= size) {
            res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` });
            return res.end();
          }
          res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
          if (req.method === 'HEAD') return res.end();
          return fs.createReadStream(filePath, { start, end }).pipe(res);
        }
        res.writeHead(200, { ...headers, 'Content-Length': size });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(filePath).pipe(res);
      } catch (e) {
        res.writeHead(500, { 'Access-Control-Allow-Origin': '*' });
        res.end();
      }
    });
    server.on('error', () => resolve(null));
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}

async function setupBundle() {
  const dir = bundleDir();
  if (!dir) return; // 无 bundle（开发环境）：全部走网络，与旧壳一致
  try {
    bundleFiles = JSON.parse(fs.readFileSync(path.join(dir, 'bundle-manifest.json'), 'utf8')).files || {};
  } catch (e) { bundleFiles = {}; }
  localBase = await startLocalServer(dir);
  if (!localBase || !Object.keys(bundleFiles).length) return;
  // 拦截资产请求：basename 在清单内 -> 本地直供；不在 -> 网络（只下变化）
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    try {
      if (details.resourceType === 'mainFrame' || details.url.startsWith(localBase)) return callback({});
      const base = decodeURIComponent(new URL(details.url).pathname.split('/').pop() || '');
      const rel = bundleFiles[base];
      if (rel) return callback({ redirectURL: `${localBase}/assets/${rel.split('/').map(encodeURIComponent).join('/')}` });
    } catch (e) { /* 解析失败走网络 */ }
    callback({});
  });
}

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
  // 在线时加载公开版最新内容；资产本地直供，首次不下大包。
  // 离线/连不上：先重试一次走缓存，仍失败用壳内游戏快照（资源本地），
  // 快照也没有才显示离线页。注意快照是本地源，存档与在线源分开，仅兜底。
  let retried = false;
  win.webContents.setUserAgent(win.webContents.getUserAgent() + ' ModuWorldApp/electron');
  win.loadURL(GAME_URL);
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return; // -3 = 已取消，不处理
    if (validatedURL && localBase && validatedURL.startsWith(localBase)) {
      win.loadFile(path.join(__dirname, 'offline.html'));
    } else if (!retried) {
      retried = true;
      setTimeout(() => win.loadURL(GAME_URL), 1500);
    } else if (localBase) {
      win.loadURL(`${localBase}/game/index.html`);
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

app.whenReady().then(async () => {
  // 不清缓存：在线更新、离线兜底，资产缓存保留
  await setupBundle();
  createWindow();
  // 壳自动更新：GitHub Releases（全量包超 Git 100MB 上限，不能再镜像进站点仓 git；
  // blockmap 差分下载，更新只下变化块）。自动检查+下载，重启生效。
  // 游戏内容/资产更新不在此列：重启拉公开版 + 只下变化资产。
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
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
