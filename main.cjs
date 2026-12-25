'use strict';
const { app, BrowserWindow, WebContentsView, Menu, Tray, nativeImage, session, shell, dialog, desktopCapturer, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const URL_HOME = 'https://web.reddy.team/';
const smoke = process.env.REDDY_SMOKE_TEST;
app.setName('Reddy');
app.setPath('userData', smoke ? path.join(smoke, 'profile') : path.join(app.getPath('appData'), 'reddy-desktop'));
app.setDesktopName('reddy-desktop.desktop');
let win, view, tray, quitting = false, saveTimer;
const configFile = path.join(app.getPath('userData'), 'settings.json');
let config = { width: 1280, height: 850, closeToTray: true };
try { Object.assign(config, JSON.parse(fs.readFileSync(configFile, 'utf8'))); } catch {}
function save() {
  fs.mkdirSync(path.dirname(configFile), { recursive: true });
  fs.writeFileSync(configFile, JSON.stringify(config, null, 2), { mode: 0o600 });
}
let maximizeOnShow = false;
function show() {
  if (!win) return;
  win.show();
  if (win.isMinimized()) win.restore();
  if (maximizeOnShow) { maximizeOnShow = false; win.maximize(); }
  win.focus();
}
function trusted(url) { try { return new URL(url).origin === new URL(URL_HOME).origin; } catch { return false; } }
function external(url) {
  try { if (['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(url).protocol)) shell.openExternal(url).catch(console.error); } catch {}
}
const autostartFile = path.join(app.getPath('home'), '.config/autostart/reddy-desktop.desktop');
function toggleAutostart(enabled) {
  const launcher = path.join(__dirname, 'reddy');
  fs.mkdirSync(path.dirname(autostartFile), { recursive: true });
  if (enabled) fs.writeFileSync(autostartFile, `[Desktop Entry]\nType=Application\nName=Reddy\nExec="${launcher}" --hidden\nIcon=${path.join(__dirname, 'icon.png')}\nStartupWMClass=reddy-desktop\nX-GNOME-Autostart-enabled=true\n`);
  else if (fs.existsSync(autostartFile)) fs.unlinkSync(autostartFile);
  menus();
}
function reload() { view.webContents.loadURL(URL_HOME).catch(console.error); }
function menus() {
  const actions = [
    { label: 'Открыть Reddy', click: show },
    { label: 'Свернуть в трей', click: () => win.hide() },
    { type: 'separator' },
    { label: 'Обновить', accelerator: 'CmdOrCtrl+R', click: reload },
    { label: 'Масштаб', submenu: [{ role: 'zoomIn', label: 'Увеличить' }, { role: 'zoomOut', label: 'Уменьшить' }, { role: 'resetZoom', label: '100%' }] },
    { label: 'Открыть папку загрузок', click: () => shell.openPath(app.getPath('downloads')) },
    { type: 'separator' },
    { label: 'Запускать при входе в систему', type: 'checkbox', checked: fs.existsSync(autostartFile), click: item => {
      try { toggleAutostart(item.checked); } catch (e) { dialog.showErrorBox('Reddy', e.message); }
    } },
    { label: 'При закрытии сворачивать в трей', type: 'checkbox', checked: config.closeToTray, click: item => { config.closeToTray = item.checked; save(); menus(); } },
    { type: 'separator' },
    { label: 'О приложении', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Reddy для Linux', message: 'Reddy для Linux', detail: `Независимая локальная оболочка веб-версии web.reddy.team.\nВерсия ${app.getVersion()} · Electron ${process.versions.electron}\n\nCtrl+R — обновить\nCtrl+Q — выйти\nAlt — меню приложения\n\nВход и сообщения обрабатывает сервис Reddy.` }) },
    { label: 'Выйти', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
  ];
  tray.setContextMenu(Menu.buildFromTemplate(actions));
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Reddy', submenu: actions }, { label: 'Правка', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] }, { label: 'Окно', submenu: [{ role: 'togglefullscreen', label: 'Полный экран' }] }]));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', show);
  app.on('activate', show);
  app.on('before-quit', () => { quitting = true; });
  app.whenReady().then(async () => {
    const icon = path.join(__dirname, 'icon.png');
    const ses = session.fromPartition('persist:reddy');
    ses.setPermissionCheckHandler((contents, permission, origin) => trusted(origin) && ['notifications', 'media', 'fullscreen', 'display-capture'].includes(permission));
    ses.setPermissionRequestHandler(async (contents, permission, callback, details) => {
      if (!trusted(details.requestingUrl || contents.getURL())) return callback(false);
      if (['notifications', 'fullscreen'].includes(permission)) return callback(true);
      if (permission !== 'media') return callback(false);
      const answer = await dialog.showMessageBox(win, { type: 'question', title: 'Разрешение Reddy', message: 'Разрешить доступ к камере или микрофону?', detail: `Веб-версия Reddy запрашивает: ${(details.mediaTypes || []).join(', ') || 'аудио / видео'}.`, buttons: ['Разрешить', 'Отмена'], defaultId: 1, cancelId: 1 });
      callback(answer.response === 0);
    });
    ses.setDisplayMediaRequestHandler(async (request, callback) => {
      if (!trusted(request.frame.url)) return callback({});
      try {
        const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
        const choice = await dialog.showMessageBox(win, { title: 'Демонстрация экрана', message: 'Выберите экран или окно для трансляции', buttons: ['Отмена', ...sources.map(s => s.name)], defaultId: 0, cancelId: 0, noLink: true });
        callback(choice.response > 0 ? { video: sources[choice.response - 1] } : {});
      } catch { callback({}); }
    });
    const area = screen.getPrimaryDisplay().workArea;
    const bounds = { width: Math.min(config.width, area.width), height: Math.min(config.height, area.height) };
    if (Number.isFinite(config.x) && Number.isFinite(config.y) && screen.getAllDisplays().some(d => config.x >= d.workArea.x && config.y >= d.workArea.y && config.x + 120 < d.workArea.x + d.workArea.width && config.y + 80 < d.workArea.y + d.workArea.height)) Object.assign(bounds, { x: config.x, y: config.y });
    win = new BrowserWindow({ ...bounds, title: 'Reddy', icon, minWidth: 720, minHeight: 520, show: false, autoHideMenuBar: true, backgroundColor: '#f7f7fa', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    view = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
    win.contentView.addChildView(view);
    const resize = () => { const [width, height] = win.getContentSize(); view.setBounds({ x: 0, y: 0, width, height }); };
    resize();
    win.on('resize', resize);
    for (const event of ['resize', 'move', 'maximize', 'unmaximize']) win.on(event, () => {
      clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (win.isDestroyed()) return; Object.assign(config, win.getNormalBounds(), { maximized: win.isMaximized() }); save(); }, 300);
    });
    win.on('close', event => { if (!quitting && config.closeToTray && tray && !tray.isDestroyed()) { event.preventDefault(); win.hide(); } });
    win.on('closed', () => app.quit());
    view.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
    // will-redirect приходит и для вложенных фреймов: их редиректы не должны открывать внешний браузер
    for (const event of ['will-navigate', 'will-redirect']) view.webContents.on(event, (e, url) => { if (e.isMainFrame !== false && !trusted(url)) { e.preventDefault(); external(url); } });
    view.webContents.on('page-title-updated', (e, title) => { win.setTitle(title || 'Reddy'); tray.setToolTip(title || 'Reddy'); });
    view.webContents.on('render-process-gone', () => showError());
    let showingError = false;
    function showError() { if (showingError) return; showingError = true; view.webContents.loadFile(path.join(__dirname, 'offline.html')).catch(console.error); }
    view.webContents.on('did-start-navigation', (event, url, isInPlace, isMainFrame) => { if (isMainFrame && trusted(url)) showingError = false; });
    view.webContents.on('did-fail-load', (event, code, description, url, isMainFrame) => { if (isMainFrame && code !== -3 && trusted(url)) showError(); });
    view.webContents.on('will-navigate', (e, url) => { if (url === 'https://web.reddy.team/?retry') { e.preventDefault(); showingError = false; reload(); } });
    ses.on('will-download', (event, item) => {
      item.once('done', (e, state) => { if (state === 'interrupted') dialog.showMessageBox(win, { type: 'error', message: 'Не удалось загрузить файл', detail: 'Проверьте соединение и повторите загрузку.' }); });
    });
    tray = new Tray(nativeImage.createFromPath(icon).resize({ width: 24, height: 24 }));
    tray.setToolTip('Reddy');
    tray.on('click', show);
    menus();
    maximizeOnShow = Boolean(config.maximized); // maximize() показывает окно, поэтому при запуске с --hidden его нельзя вызывать сразу
    if (!process.argv.includes('--hidden')) show();
    await view.webContents.loadURL(URL_HOME).catch(console.error);
    if (smoke) {
      setTimeout(async () => {
        try {
          const state = await view.webContents.executeJavaScript(`({title:document.title,url:location.href,text:document.body.innerText.slice(0,1600),node:typeof process,notification:Notification.permission})`);
          const image = await view.webContents.capturePage(); fs.writeFileSync(path.join(smoke, 'screenshot.png'), image.toPNG());
          win.close(); state.closeHides = !win.isDestroyed() && !win.isVisible(); show(); state.reopens = win.isVisible(); state.tray = !tray.isDestroyed();
          state.sandboxed = view.webContents.getLastWebPreferences().sandbox;
          fs.writeFileSync(path.join(smoke, 'result.json'), JSON.stringify(state, null, 2));
        } catch (e) { fs.writeFileSync(path.join(smoke, 'error.txt'), e.stack); }
        app.quit();
      }, 9000);
    }
  }).catch(e => { console.error(e); app.quit(); });
}
