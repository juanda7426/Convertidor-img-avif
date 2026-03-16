const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Window controls
  minimize: ()           => ipcRenderer.send('win-minimize'),
  maximize: ()           => ipcRenderer.send('win-maximize'),
  close:    ()           => ipcRenderer.send('win-close'),

  // File path helper for Electron 31+
  getFilePath: (file)    => webUtils.getPathForFile(file),


  // Folder picker
  selectFolder: ()       => ipcRenderer.invoke('select-folder'),

  // Conversion
  convertImages: (data)  => ipcRenderer.invoke('convert-images', data),
  onProgress: (cb)       => ipcRenderer.on('progress', (_, data) => cb(data)),

  // Open folder in Explorer
  openFolder: (p)        => ipcRenderer.invoke('open-folder', p),
});
