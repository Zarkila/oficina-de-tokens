/** Uma janela vazia no Electron, para o teste abrir o Foundry no mesmo motor do Iluminura. */
const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => { const j = new BrowserWindow({ width: 1500, height: 950, useContentSize: true, webPreferences: { nodeIntegration: false, contextIsolation: true } }); void j.loadURL('about:blank'); });
app.on('window-all-closed', () => app.quit());
