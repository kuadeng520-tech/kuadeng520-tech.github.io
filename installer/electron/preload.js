// 应用标记：游戏据此在 app 内隐藏下载按键（网页保留）
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('__MODU_APP__', 'electron');
