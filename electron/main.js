// Electron main process: shows the static Next.js export (`out/`) in a window
// and installs new versions published as GitHub releases.

const { app, BrowserWindow, dialog, nativeTheme, protocol, shell } = require("electron");
const { readFile, stat } = require("node:fs/promises");
const path = require("node:path");
const { autoUpdater } = require("electron-updater");

// The pages are served from app://planified/… rather than file://, so that
// absolute paths (/_next/…, /calendrier) resolve, and localStorage (all the
// user's data) belongs to one fixed origin that survives updates.
const SCHEME = "app";
const ORIGIN = `${SCHEME}://planified`;
const OUT_DIR = path.join(__dirname, "..", "out");

const UPDATE_CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", // RSC payloads for client-side navigation
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

async function isFile(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

/** The file in `out/` for a URL, like a static host would: /calendrier → calendrier.html. */
async function resolveFile(url) {
  let rel;
  try {
    rel = decodeURIComponent(new URL(url).pathname);
  } catch {
    return null;
  }
  const base = path.join(OUT_DIR, rel);
  if (base !== OUT_DIR && !base.startsWith(OUT_DIR + path.sep)) return null;
  for (const file of [base, `${base}.html`, path.join(base, "index.html")]) {
    if (await isFile(file)) return file;
  }
  // The router prefetches "<route>/__next.a.b.txt", but `next build` on Windows
  // writes that file as "<route>/__next.a/b.txt" (it joins with "\" not "/").
  const name = path.basename(base);
  if (name.startsWith("__next.") && name.endsWith(".txt")) {
    const nested = `__next.${name.slice(7, -4).replaceAll(".", path.sep)}.txt`;
    const file = path.join(path.dirname(base), nested);
    if (await isFile(file)) return file;
  }
  return null;
}

async function serve(request) {
  const file = await resolveFile(request.url);
  const status = file ? 200 : 404;
  const target = file ?? path.join(OUT_DIR, "404.html");
  const type = MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream";
  return new Response(await readFile(target), { status, headers: { "content-type": type } });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 520,
    show: false,
    title: "Planified",
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#151518" : "#fafafb",
  });
  win.once("ready-to-show", () => win.show());

  // Links to websites open in the browser, never inside the app.
  const openOutside = (url) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(`${ORIGIN}/`)) return;
    event.preventDefault();
    openOutside(url);
  });

  win.loadURL(`${ORIGIN}/`);
  return win;
}

/** GitHub release notes (HTML) as plain text for the update dialog. */
function plainNotes(notes) {
  const html = Array.isArray(notes) ? notes.map((n) => n.note ?? "").join("\n") : (notes ?? "");
  const text = html
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.length > 600 ? `${text.slice(0, 600)}…` : text;
}

/**
 * Checks GitHub for a newer release at launch and every few hours, downloads it
 * in the background, then offers to restart. "Plus tard" installs it on quit.
 */
function setupAutoUpdates() {
  if (!app.isPackaged) return; // `npm start` runs from source: nothing to update

  autoUpdater.on("error", (err) => console.error("[mise à jour]", err?.message ?? err));

  let timer;
  autoUpdater.on("update-downloaded", async (info) => {
    clearInterval(timer);
    const notes = plainNotes(info.releaseNotes);
    const options = {
      type: "info",
      title: "Mise à jour disponible",
      message: `Planified ${info.version} est prête à être installée.`,
      detail:
        (notes ? `Nouveautés :\n${notes}\n\n` : "") +
        "Planified va redémarrer, tes données sont conservées. Avec « Plus tard », la mise à jour s'installe à la prochaine fermeture.",
      buttons: ["Redémarrer et installer", "Plus tard"],
      defaultId: 0,
      cancelId: 1,
      noLink: true,
    };
    const win = BrowserWindow.getAllWindows()[0];
    const { response } = win ? await dialog.showMessageBox(win, options) : await dialog.showMessageBox(options);
    if (response === 0) autoUpdater.quitAndInstall(true, true);
  });

  const check = () => autoUpdater.checkForUpdates().catch(() => {}); // failures go to "error"
  check();
  timer = setInterval(check, UPDATE_CHECK_EVERY_MS);
}

// One instance only: a second launch focuses the open window (two windows would
// overwrite each other's data in localStorage).
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    protocol.handle(SCHEME, serve);
    createWindow();
    setupAutoUpdates();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
