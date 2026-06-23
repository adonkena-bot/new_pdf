# Collate — Windows desktop build

A small desktop app to **merge, reorder, and delete PDF pages**. This folder
wraps the web app (`src/pdf_organizer.html`) in [Electron](https://electronjs.org)
and packages it as a Windows installer (`Collate Setup 1.0.0.exe`).

The build inlines the PDF libraries into the app, so the installed program runs
**fully offline** — no internet needed once installed.

---

## The catch about building on a Mac

A Windows `.exe` has to be built **on Windows**. Building it on macOS locally is
unreliable (it needs Wine and frequently breaks). You have two good options:

1. **GitHub Actions (recommended — no Windows machine needed).** A Windows
   computer in the cloud builds the installer for you and hands you the `.exe`.
2. **A real Windows PC.** If you have access to one, build it there in two commands.

---

## Option 1 — Build in the cloud with GitHub Actions

1. Create a new repository on GitHub (private is fine).
2. Put this folder's contents in it and push:

   ```bash
   cd collate-pdf
   git init
   git add .
   git commit -m "Collate desktop app"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

3. The push triggers the **Build Windows installer** workflow automatically
   (you can also start it manually: repo → **Actions** tab → *Build Windows
   installer* → **Run workflow**).
4. When it finishes (~5 minutes), open the run and download the
   **collate-windows-installer** artifact from the **Artifacts** section. Inside
   is `Collate Setup 1.0.0.exe` — that's your installer.

That's it. No Windows machine, no toolchain on your Mac.

---

## Option 2 — Build on a Windows PC

Install [Node.js](https://nodejs.org) (LTS) first, then:

```bat
cd collate-pdf
npm install
npm run dist
```

The installer appears in `dist\Collate Setup 1.0.0.exe`.

---

## Installing and running

Double-click `Collate Setup 1.0.0.exe`. The installer lets the user pick the
install location and creates Start Menu + desktop shortcuts. Launching opens
Collate in its own window — drag pages to reorder, click to delete, drop in more
PDFs to merge, then export.

**SmartScreen note:** the installer is **not code-signed**, so the first time
anyone runs it Windows may show a blue "Windows protected your PC" screen. Click
**More info → Run anyway**. To remove that warning for wide distribution you'd
need a code-signing certificate (a paid item from a certificate authority); say
the word and I can wire signing into the build.

---

## What's in here

```
collate-pdf/
  src/pdf_organizer.html       the actual app (edit this to change the app)
  electron-main.js             opens the app in a native window
  scripts/build-html.js        downloads + inlines the PDF libraries
  assets/icon.ico              the app/installer icon
  package.json                 Electron + electron-builder config
  .github/workflows/           the cloud build (GitHub Actions)
```

To change the app itself (layout, behavior), edit `src/pdf_organizer.html` — the
same file works standalone in a browser too. Rebuild to repackage.

## Want a smaller installer?

This Electron build is rock-solid and dependency-free, but the installer is
~80 MB because it bundles its own browser engine. If you'd rather have a ~5 MB
installer, the app can be rebuilt with [Tauri](https://tauri.app) instead — just
ask and I'll set that version up.
# pdf
