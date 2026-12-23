<p align="center">
  <img src="docs/banner.png" alt="Reddy for Linux" width="640">
</p>

<p align="center"><b>English</b> | <a href="README.ru.md">Русский</a></p>

<p align="center"><b>Unofficial Linux client for Reddy Web: its own window, tray icon, persistent login.</b></p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-C8102E?style=flat-square">
  <img alt="Linux" src="https://img.shields.io/badge/Linux-x86__64-blue?style=flat-square">
  <img alt="Status" src="https://img.shields.io/badge/status-unofficial-orange?style=flat-square">
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green?style=flat-square">
</p>

<p align="center"><a href="#install">Install</a> · <a href="#features">Features</a> · <a href="#data-and-security">Privacy</a> · <a href="#build">Build</a> · <a href="#uninstall">Uninstall</a></p>

---

This project is not affiliated with the developers of [Reddy](https://web.reddy.team/) and is not an official client.

## Install

Get the files from the **[latest release](https://github.com/Julian901/reddy-linux/releases/latest)**.

**Zorin / Ubuntu / Debian, x86_64**: open the `.deb` in your software installer, or:

```bash
sudo apt install ./reddy-desktop_1.0.0_amd64.deb
```

Tested on Zorin OS 18.1 (Ubuntu 24.04), X11. Other distributions are untested.

**Portable**: unpack `reddy-desktop-1.0.0-linux-x64.tar.gz` and run `./reddy`; `python3 install.py` installs it for your user without sudo.

## Features

- Separate single-instance window; closing it hides to the tray.
- Tray menu: open, reload, zoom, autostart (off by default), quit.
- Keeps login, window position and size.
- Save dialog, camera and microphone permissions, window or screen sharing.
- External links open in your browser; a recovery page appears when offline.

**Ctrl+R** reload · **Ctrl+Q** quit · **Alt** app menu. The tray icon needs AppIndicator / StatusNotifierItem (built into Zorin; GNOME may need an extension).

## Data and security

The client opens the original Reddy site; the project has no server of its own. Web content runs sandboxed with context isolation, without Node.js, and TLS checks stay on. Profile: `~/.config/reddy-desktop`.

**Limitations:** messages, calls and notifications after login still need testing with a real account. System audio is not shared with the screen. No notifications after you quit. The Electron engine (`runtime-version.txt`) does not update itself: install new releases.

## Build

Linux x86_64, Python 3, `dpkg-deb`, internet. No Node.js.

```bash
python3 build.py
```

Downloads the pinned official Electron build, verifies SHA256 and puts the `.deb`, archive and `SHA256SUMS` into `dist/`.

## Uninstall

Turn autostart off in the tray menu, then `sudo apt remove reddy-desktop`. For a user install delete `~/.local/share/reddy-desktop`, `~/.local/share/applications/reddy-desktop.desktop` and the desktop shortcut.

## License

[MIT](LICENSE) for the wrapper sources only. The Reddy name and logo belong to their owners. Electron and Chromium licenses ship inside the binaries.
