const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron')
const path = require('path')

const DEV_URL = process.env.VITE_DEV_SERVER_URL
const TOGGLE_DISGUISE = 'toggle-disguise'
const TOGGLE_VISIBILITY = 'toggle-visibility'

let win = null

function createWindow() {
  win = new BrowserWindow({
    width: 1040,
    height: 680,
    minWidth: 860,
    minHeight: 560,
    title: 'Pipeline Monitor — prod-cluster-03',
    backgroundColor: '#0d1117',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: true,
    },
  })

  win.removeMenu()

  if (DEV_URL) {
    win.loadURL(DEV_URL)
    // Vite 可能还没起来，加载失败就重试，省掉 wait-on 依赖
    win.webContents.on('did-fail-load', (_e, code) => {
      if (code !== -3) setTimeout(() => win && win.loadURL(DEV_URL), 600)
    })
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  win.on('closed', () => {
    win = null
  })
}

// 伪装用的窗口标题，由渲染进程按当前视图同步过来
ipcMain.on('set-title', (_e, title) => {
  if (win && typeof title === 'string') win.setTitle(title)
})

ipcMain.on('notify', (_e, payload) => {
  if (!win || !payload) return
  // 只在窗口不可见时打扰用户，避免在伪装状态下弹窗穿帮
  if (win.isVisible() && win.isFocused()) return
  try {
    win.flashFrame(true)
  } catch {
    /* ignore */
  }
})

app.whenReady().then(() => {
  createWindow()

  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (win) win.webContents.send(TOGGLE_DISGUISE)
  })

  globalShortcut.register('CommandOrControl+Shift+X', () => {
    if (!win) return
    if (win.isVisible()) {
      win.hide()
    } else {
      win.show()
      win.focus()
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

// 单实例：像正经办公软件一样，重复启动只聚焦已有窗口
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return
    if (!win.isVisible()) win.show()
    if (win.isMinimized()) win.restore()
    win.focus()
  })
}
