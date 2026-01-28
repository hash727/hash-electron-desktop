import { app, BrowserWindow, desktopCapturer, ipcMain } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// Add this at the very top of your main process file
// const { app } = require('electron');
app.disableHardwareAcceleration(); 

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null
let studio: BrowserWindow | null
let floatignWebCam: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    width: 600,
    height: 600,
    minHeight: 600,
    minWidth: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: false,
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: true,
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })


  studio = new BrowserWindow({
    width: 400,
    height: 300,
    minHeight: 70,
    maxHeight: 400,
    minWidth: 300,
    maxWidth: 400,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: true,
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: true,
      preload: path.join(__dirname, 'preload.mjs'),
    },
    
  })

// Add this to ensure the window registers mouse movements
studio.setIgnoreMouseEvents(false);

// In your createWindow function
studio.webContents.on('console-message', (event, level, message, line, sourceId) => {
  console.log(`[Studio Log]: ${message}`);
});

  floatignWebCam = new BrowserWindow({
    width: 400,
    height: 200,
    minHeight: 70,
    maxHeight: 400,
    minWidth: 300,
    maxWidth: 400,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: true,
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: true,
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  win.setAlwaysOnTop(true, 'screen-saver', 1)

  studio.setVisibleOnAllWorkspaces(true, {visibleOnFullScreen:true})
  studio.setAlwaysOnTop(true, 'screen-saver')

  floatignWebCam.setVisibleOnAllWorkspaces(true, {visibleOnFullScreen:true})
  floatignWebCam.setAlwaysOnTop(true, 'screen-saver',2)



  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  studio.webContents.on('did-finish-load', () => {
    studio?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  console.log(import.meta.env.VITE_APP_URL)
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
    studio.loadURL(`${import.meta.env.VITE_APP_URL}/studio.html`)
    floatignWebCam.loadURL(`${import.meta.env.VITE_APP_URL}/webcam.html`)

  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
    studio.loadFile(path.join(RENDERER_DIST, 'studio.html'))
    floatignWebCam.loadFile(path.join(RENDERER_DIST, 'webcam.html'))

  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
    studio = null
    floatignWebCam = null
  }
})

ipcMain.on('closeApp', () => {
  if(process.platform !== 'darwin'){
    app.quit()
    win = null
    studio = null
    floatignWebCam = null
  }
})

ipcMain.handle("getSources", async () => {
  return await desktopCapturer.getSources({
    thumbnailSize: { height: 100, width: 150 },
    fetchWindowIcons: true,
    types: ['window', 'screen']
  })
})

ipcMain.on("media-sources", (_, payload) => {
  console.log('EVENT:📸 media sources', payload)
  studio?.webContents.send("profile-received", payload)

})

ipcMain.on('resize-studio', (_, payload) => {
  console.log('EVNET: 🎬 resize studio', payload)
  if(payload.shrink){
    studio?.setSize(400, 100)
  }
  if(!payload.shrink){
    studio?.setSize(400, 250)
  }
})

ipcMain.on('hide-plugin', (_, payload) => {
  console.log('EVENT:Hide Plugin 🔌', payload)
  win?.webContents.send('hide-plugin', payload)
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

// Add this BEFORE app.whenReady()
app.commandLine.appendSwitch('disable-features', 'WebRtcAllowWgcScreenCapturer');


app.whenReady().then(createWindow)
