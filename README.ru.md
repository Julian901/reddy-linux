<p align="center">
  <img src="docs/banner.png" alt="Reddy for Linux" width="640">
</p>

<p align="center"><a href="README.md">English</a> | <b>Русский</b></p>

<p align="center"><b>Неофициальный Linux-клиент Reddy Web: своё окно, значок в трее, сохранённый вход.</b></p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-C8102E?style=flat-square">
  <img alt="Linux" src="https://img.shields.io/badge/Linux-x86__64-blue?style=flat-square">
  <img alt="Status" src="https://img.shields.io/badge/status-unofficial-orange?style=flat-square">
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green?style=flat-square">
</p>

<p align="center"><a href="#установка">Установка</a> · <a href="#возможности">Возможности</a> · <a href="#данные-и-безопасность">Данные</a> · <a href="#сборка">Сборка</a> · <a href="#удаление">Удаление</a></p>

---

Проект не связан с разработчиками [Reddy](https://web.reddy.team/) и не является официальным клиентом.

## Установка

Файлы лежат в **[последнем релизе](https://github.com/Julian901/reddy-linux/releases/latest)**.

**Zorin / Ubuntu / Debian, x86_64**: откройте `.deb` в установщике приложений или выполните:

```bash
sudo apt install ./reddy-desktop_1.0.0_amd64.deb
```

Проверено на Zorin OS 18.1 (Ubuntu 24.04), X11. Другие дистрибутивы не проверены.

**Переносимая версия**: распакуйте `reddy-desktop-1.0.0-linux-x64.tar.gz` и запустите `./reddy`; `python3 install.py` ставит для вашего пользователя без sudo.

## Возможности

- Отдельное окно, один экземпляр; закрытие сворачивает в трей.
- Меню трея: открыть, обновить, масштаб, автозапуск (по умолчанию выключен), выход.
- Сохраняет вход, положение и размер окна.
- Диалог сохранения файлов, разрешения камеры и микрофона, трансляция окна или экрана.
- Сторонние ссылки открываются в браузере; при потере сети показывается страница восстановления.

**Ctrl+R** обновить · **Ctrl+Q** выйти · **Alt** меню. Значку трея нужен AppIndicator / StatusNotifierItem (в Zorin есть; в GNOME может понадобиться расширение).

## Данные и безопасность

Клиент открывает оригинальный сайт Reddy, своего сервера у проекта нет. Веб-контент работает в песочнице с изоляцией контекстов и без Node.js, проверка TLS включена. Профиль: `~/.config/reddy-desktop`.

**Ограничения:** сообщения, звонки и уведомления после входа ещё требуют проверки с реальным аккаунтом. Системный звук при демонстрации экрана не передаётся. После выхода уведомления не приходят. Движок Electron (`runtime-version.txt`) сам не обновляется: ставьте новые релизы.

## Сборка

Linux x86_64, Python 3, `dpkg-deb`, интернет. Node.js не нужен.

```bash
python3 build.py
```

Скачивает закреплённую официальную сборку Electron, сверяет SHA256 и кладёт `.deb`, архив и `SHA256SUMS` в `dist/`.

## Удаление

Выключите автозапуск в меню трея, затем `sudo apt remove reddy-desktop`. При установке для пользователя удалите `~/.local/share/reddy-desktop`, `~/.local/share/applications/reddy-desktop.desktop` и ярлык на рабочем столе.

## Лицензия

[MIT](LICENSE) только на исходники оболочки. Название и логотип Reddy принадлежат правообладателям. Лицензии Electron и Chromium включены в бинарные сборки.
