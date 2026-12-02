# Beamer for Stream Deck

![Beamer for Stream Deck: unofficial buttons to pause crossing and come home](docs/media/cover.png)

Stream Deck buttons for [Beamer](https://github.com/kalkman-code/beamer), the keyboard-and-mouse
sharing app.

> An unofficial, community plugin. It is not made by or affiliated with Kalkman Code, Beamer's author.

| Button | What it does |
|---|---|
| **Pause crossing** | Pauses or resumes crossing at this machine's edges. The key turns amber while paused and follows changes made from Beamer's tray. |
| **Come home** | The escape hatch. Brings this machine's keyboard and mouse back from whichever machine they're on, even if that machine has crossing paused, then centres the pointer on the main display. Centring can be turned off in the button's settings. |

## Requirements

- Windows 10 or 11, Stream Deck 7.1 or later.
- **A Beamer build with control commands.** Stock Beamer 1.5.9 has no way for other apps to
  control it. The [`feature/control-commands`](https://github.com/incompletebiped/beamer/tree/feature/control-commands)
  branch of [incompletebiped/beamer](https://github.com/incompletebiped/beamer) adds a few commands
  to the local pipe Beamer already opens (`\\.\pipe\Beamer.Receiver.<session>`). Only your user
  account on this machine can reach that pipe. With stock Beamer the keys show **Update Beamer**.
  The same branch adds **Press Esc three times to come home** (Crossing → Way home). Only the
  machine with the Stream Deck needs it.

## Install

1. Build the patched Beamer from the fork's `win_app` folder: `python -m venv .venv`,
   `.venv\Scripts\pip install -r requirements-win.txt`, then
   `.venv\Scripts\python -m PyInstaller --clean --noconfirm --distpath dist --workpath build build.spec`.
2. Quit Beamer from its tray, keep a copy of `%LOCALAPPDATA%\Beamer\Beamer.exe`, replace it with
   the new `dist\Beamer.exe`, and start Beamer. Your pairing and settings are kept. A Beamer update
   replaces it with stock Beamer again.
3. Double-click `com.incompletebiped.beamer.streamDeckPlugin` from this repo's releases (or build it
   with `npm run pack`), then drag the buttons from the **Beamer** category onto keys.

## How it talks to Beamer

One line of JSON in, one line of JSON back:

```json
{"command": "toggle_pause"}
{"ok": true, "version": "1.5.9", "paused": true, "redirecting": false, "on": null}
```

Commands: `status`, `pause`, `resume`, `toggle_pause`, `come_home`, `center_home`.

## Develop

```sh
npm install
npm run build         # bundles to com.incompletebiped.beamer.sdPlugin/bin
npx streamdeck link com.incompletebiped.beamer.sdPlugin   # once: installs the dev plugin into Stream Deck
npm run watch         # rebuild and restart the plugin on save
npm run validate
npm run pack          # dist/com.incompletebiped.beamer.streamDeckPlugin
```

Set `BEAMER_PIPE=<name>` to point the client at a different pipe for testing.
