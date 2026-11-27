const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const { initDatabase, closeDatabase } = require('./database');
const { setupIpcHandlers } = require('./ipc-handlers');

const isDev = process.env.NODE_ENV === 'development';

app.setName('Small Point');
Menu.setApplicationMenu(null);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    title: 'Small Point - POS',
    autoHideMenuBar: true,
    titleBarStyle: 'hiddenInset'
  });

  // Cargar la app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Inicializar la base de datos
  initDatabase();
  
  // Configurar handlers IPC para la base de datos
  setupIpcHandlers();
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Cerrar la base de datos antes de salir
  closeDatabase();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  closeDatabase();
});

// IPC handlers para funcionalidades nativas
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('print-receipt', async (event, data) => {
  // Funcionalidad para imprimir recibos
  // Se puede expandir según la impresora
  return { success: true };
});
