// 应用标记：游戏据此在 app 内隐藏下载按键（网页保留）
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('__MODU_APP__', 'electron');
// 真退出桥：游戏 app 内点「退出游戏」调用，关窗退出应用
contextBridge.exposeInMainWorld('__MODU_EXIT__', () => ipcRenderer.send('modu-exit'));
