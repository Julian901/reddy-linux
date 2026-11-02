#!/usr/bin/env python3
"""Install for the current user; no sudo or system changes required."""
import os
from pathlib import Path
import shutil
import subprocess

source = Path(__file__).resolve().parent
home = Path.home()
target = home / '.local/share/reddy-desktop'
target.parent.mkdir(parents=True, exist_ok=True)
if source != target:
    shutil.copytree(source, target, dirs_exist_ok=True)
(target / 'reddy').chmod(0o755)
apps = home / '.local/share/applications'
apps.mkdir(parents=True, exist_ok=True)
entry = f'''[Desktop Entry]
Version=1.0
Type=Application
Name=Reddy
Comment=Корпоративный мессенджер Reddy
Exec="{target}/reddy" %U
Icon={target}/icon.png
Terminal=false
Categories=Network;InstantMessaging;Chat;
StartupNotify=true
StartupWMClass=reddy-desktop
'''
desktop_file = apps / 'reddy-desktop.desktop'
desktop_file.write_text(entry)
desktop_file.chmod(0o755)
try:
    desktop = Path(subprocess.check_output(['xdg-user-dir', 'DESKTOP'], text=True).strip())
except (FileNotFoundError, subprocess.CalledProcessError):
    desktop = home / 'Desktop'
desktop.mkdir(parents=True, exist_ok=True)
shortcut = desktop / 'Reddy.desktop'
shortcut.write_text(entry)
shortcut.chmod(0o755)
subprocess.run(['gio', 'set', str(shortcut), 'metadata::trusted', 'true'], check=False)
if shutil.which('update-desktop-database'):
    subprocess.run(['update-desktop-database', str(apps)], check=False)
print(f'Установлено: {target}\nЯрлык: {shortcut}')
