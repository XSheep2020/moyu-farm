const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('pipeline', {
  onToggleDisguise: (cb) => {
    const handler = () => cb()
    ipcRenderer.on('toggle-disguise', handler)
    return () => ipcRenderer.removeListener('toggle-disguise', handler)
  },
  setTitle: (title) => ipcRenderer.send('set-title', title),
  ping: (payload) => ipcRenderer.send('notify', payload),
})
