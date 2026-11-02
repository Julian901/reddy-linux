#!/usr/bin/env python3
"""Build Linux amd64 packages with a verified, pinned Electron runtime."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tarfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--runtime', type=Path, help='Reuse an already verified Electron runtime directory')
args = parser.parse_args()
if platform.machine() not in ('x86_64', 'amd64'):
    raise SystemExit('This build currently supports Linux x86_64 only.')
version = json.loads((ROOT / 'package.json').read_text())['version']
electron_version = (ROOT / 'runtime-version.txt').read_text().strip()
build = ROOT / 'build'
dist = ROOT / 'dist'
build.mkdir(exist_ok=True)
dist.mkdir(exist_ok=True)
runtime = args.runtime.resolve() if args.runtime else build / 'runtime'
if not args.runtime:
    name = f'electron-{electron_version}-linux-x64.zip'
    base = f'https://github.com/electron/electron/releases/download/{electron_version}/'
    sums = urllib.request.urlopen(base + 'SHASUMS256.txt').read().decode()
    expected = next(line.split()[0] for line in sums.splitlines() if line.split()[-1].lstrip('*') == name)
    archive = build / name
    if not archive.exists():
        print(f'Downloading Electron {electron_version}', flush=True)
        urllib.request.urlretrieve(base + name, archive)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
        raise SystemExit('Electron checksum mismatch; delete the cached archive and retry.')
    runtime.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        z.extractall(runtime)
        for entry in z.infolist():
            mode = entry.external_attr >> 16
            if mode:
                os.chmod(runtime / entry.filename, mode & ~0o022)
if (runtime / 'version').read_text().strip().lstrip('v') != electron_version.lstrip('v'):
    raise SystemExit('Runtime version does not match runtime-version.txt')
portable = build / f'reddy-desktop-{version}-linux-x64'
if portable.exists():
    shutil.rmtree(portable)
portable.mkdir()
for name in ('main.cjs', 'package.json', 'offline.html', 'icon.png', 'reddy', 'runtime-version.txt', 'install.py', 'README.md', 'LICENSE'):
    shutil.copy2(ROOT / name, portable / name)
shutil.copytree(runtime, portable / 'runtime')
(portable / 'reddy').chmod(0o755)
tar_path = dist / f'{portable.name}.tar.gz'
with tarfile.open(tar_path, 'w:gz') as tar:
    tar.add(portable, arcname=portable.name)
stage = build / 'deb'
if stage.exists():
    shutil.rmtree(stage)
appdir = stage / 'opt/reddy-desktop'
appdir.parent.mkdir(parents=True)
shutil.copytree(portable, appdir)
(appdir / 'runtime/chrome-sandbox').chmod(0o4755)
control = stage / 'DEBIAN'
control.mkdir()
size = sum(p.stat().st_size for p in appdir.rglob('*') if p.is_file()) // 1024
(control / 'control').write_text(f'''Package: reddy-desktop
Version: {version}
Architecture: amd64
Maintainer: Julian901 <Julian901@users.noreply.github.com>
Section: net
Priority: optional
Homepage: https://github.com/Julian901/reddy-linux
Installed-Size: {size}
Depends: libc6 (>= 2.35), libnss3, libnspr4, libatk1.0-0t64 | libatk1.0-0, libatk-bridge2.0-0t64 | libatk-bridge2.0-0, libcups2t64 | libcups2, libgtk-3-0t64 | libgtk-3-0, libgbm1, libasound2t64 | libasound2, libx11-6, libxcomposite1, libxdamage1, libxext6, libxfixes3, libxrandr2, libxcb1, libxkbcommon0, libglib2.0-0t64 | libglib2.0-0, libdbus-1-3, libcairo2, libpango-1.0-0, libexpat1, libudev1
Description: Unofficial Reddy Web desktop client for Linux
 Isolated desktop wrapper for web.reddy.team with system tray integration,
 persistent login, downloads and optional autostart.
''')
applications = stage / 'usr/share/applications'
applications.mkdir(parents=True)
(applications / 'reddy-desktop.desktop').write_text('''[Desktop Entry]
Version=1.0
Type=Application
Name=Reddy
Comment=Unofficial Reddy desktop client
Exec=/opt/reddy-desktop/reddy %U
Icon=reddy-desktop
Terminal=false
Categories=Network;InstantMessaging;Chat;
StartupNotify=true
StartupWMClass=reddy-desktop
''')
icons = stage / 'usr/share/icons/hicolor/512x512/apps'
icons.mkdir(parents=True)
shutil.copy2(ROOT / 'icon.png', icons / 'reddy-desktop.png')
deb_path = dist / f'reddy-desktop_{version}_amd64.deb'
subprocess.run(['dpkg-deb', '--root-owner-group', '-Zxz', '-z3', '--build', str(stage), str(deb_path)], check=True)
artifacts = [deb_path, tar_path]
(dist / 'SHA256SUMS').write_text(''.join(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n' for p in artifacts))
for p in artifacts:
    print(f'{p.name}: {p.stat().st_size // 1024 // 1024} MiB')
