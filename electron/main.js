const { app, BrowserWindow, shell, nativeTheme, Menu } = require('electron');
const path = require('path');

app.setName('LifeOS');
app.setAppUserModelId('com.raphael.lifeos');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  function createWindow() {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      width: 1440,
      height: 920,
      minWidth: 900,
      minHeight: 600,
      title: 'LifeOS',
      icon: path.join(__dirname, 'icon.png'),
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0b0c' : '#e6e7e9',
      autoHideMenuBar: true,
      show: false,
      webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true }
    });
    win.once('ready-to-show', () => { win.maximize(); win.show(); });
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (/^https?:\/\//.test(url)) { e.preventDefault(); shell.openExternal(url); }
    });
    win.on('page-title-updated', (e) => e.preventDefault());
    win.loadFile(path.join(__dirname, 'index.html'));
  }

  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
