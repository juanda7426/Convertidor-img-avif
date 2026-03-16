const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 860,
    height: 680,
    minWidth: 680,
    minHeight: 540,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: false,
    backgroundColor: '#0d0d1a',
    show: false,
    titleBarStyle: 'hidden',
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ── IPC: controles de ventana ──────────────────────────────────────────────
ipcMain.on('win-minimize', () => mainWindow.minimize());
ipcMain.on('win-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('win-close', () => mainWindow.close());

// ── IPC: selector de carpeta ───────────────────────────────────────────────
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Seleccionar carpeta de destino',
  });
  return result.canceled ? null : result.filePaths[0];
});

// ── IPC: conversión de imágenes ────────────────────────────────────────────
ipcMain.handle('convert-images', async (event, { files, outputDir, quality, effort }) => {
  const results = [];

  for (const filePath of files) {
    try {
      const nombreSinExt = path.parse(filePath).name;
      const nombreSalida  = `${nombreSinExt}.avif`;
      const rutaSalida    = path.join(outputDir, nombreSalida);

      await sharp(filePath)
        .avif({ quality: quality ?? 65, effort: effort ?? 4 })
        .toFile(rutaSalida);

      const originalSize = fs.statSync(filePath).size;
      const outputSize   = fs.statSync(rutaSalida).size;

      const result = {
        success: true,
        original: path.basename(filePath),
        output: nombreSalida,
        outputPath: rutaSalida,
        originalSize,
        outputSize,
      };
      results.push(result);
      event.sender.send('progress', { file: path.basename(filePath), success: true, ...result });
    } catch (err) {
      const result = {
        success: false,
        original: path.basename(filePath),
        error: err.message,
      };
      results.push(result);
      event.sender.send('progress', { file: path.basename(filePath), success: false, error: err.message });
    }
  }

  return results;
});

// ── IPC: abrir carpeta en el Explorador ───────────────────────────────────
ipcMain.handle('open-folder', (_, folderPath) => shell.openPath(folderPath));
