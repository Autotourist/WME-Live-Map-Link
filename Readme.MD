# WME Live Map Link

**Language / Язык:** [English](#english) | [Русский](#русский)

## 🇬🇧 English

[![Install from Greasy Fork](https://img.shields.io/badge/Install%20from-Greasy%20Fork-670000?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://greasyfork.org/en/scripts/610468-wme-live-map-link)

**WME Live Map Link** is a lightweight userscript for **Waze Map Editor (WME)** that adds quick buttons to open or copy **Waze Live Map** and **Google Maps** links directly from the selected object's properties panel.

It is designed for editors who need to share a location with regular Waze users in chats, forums, or support discussions without sending them into the WME interface, as well as quickly inspect Google Places directly on Google Maps.

| Example in the WME interface | Example in Waze Live Map | WME for Google Place |
| :---: | :---: | :---: |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png" alt="Example in the WME interface" width="260"></a> | <a href="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML_LM.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML_LM.png" alt="Example in Waze Live Map" width="260"></a> | <a href="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML_GM.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML_GM.png" alt="WME for Google Place" width="260"></a> |

| Example in the WME interface |
| :---: |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png" alt="Example in the WME interface" width="400"></a> |

### Key Features

- **Full Place Card Link (`Waze Live Map ↗`):** For saved Places (Venues), generates a direct link (`place.w.<ID>`) that opens the complete place card on Waze Live Map with its name, address, details, and pin. For unsaved places, segments, nodes, house numbers, URs, and MPs, it opens the exact coordinates.

- **Arrival / Navigation Point Link (`📍 Navigation Point ↗`):** Automatically finds the **primary navigation (entry) point** of a selected Place and creates a direct arrival link to that point. If a place has no navigation points, it falls back to the object's coordinates.

- **Google Places Layer Support (`Google Maps ↗`):** When selecting a place from the **Google Places** layer (available to eligible editors), the main button automatically switches to a green **Google Maps ↗** button linking directly to the place card on Google Maps via its `place_id`, while the Navigation Point button is automatically hidden.

- **One-Click Copy (`📋`):** Dedicated copy buttons next to the links copy the URL straight to your clipboard with instant visual confirmation (`✓`).

- **Wide Object Support:** Works with **Places (Venues)**, **Google Places**, **Segments**, **Nodes**, **House Numbers**, **Update Requests (UR)**, and **Map Problems (MP)**.

- **Clean Integration:** Appears directly at the top of the WME object properties panel—no extra sidebar tabs or clutter.

- **Bilingual Interface:** Automatically switches between **Russian** (if your browser language is Russian) and **English** (for all other languages).

### Installation

1. Install a userscript manager extension in your browser:

- **Chrome / Edge / Brave:** [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)

- **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) or [Violentmonkey](https://violentmonkey.github.io/)

2. Install the script directly from [**Greasy Fork**](https://greasyfork.org/en/scripts/610468-wme-live-map-link) (or open the `WME Live Map Link.user.js` file in this repository and click **Raw**).

3. Confirm the installation in your userscript manager and reload **Waze Map Editor**.

### How to Use

1. Select any **Place**, **Google Place**, **Segment**, **Node**, **House Number**, **UR**, or **MP** in Waze Map Editor.

2. The link buttons will automatically appear at the top of the properties panel:

- **Waze Live Map ↗** — opens the place card or location on Waze Live Map in a new tab.

- **📍 Navigation Point ↗** — opens the primary arrival/navigation point on Waze Live Map in a new tab.

- **Google Maps ↗** *(for Google Places)* — opens the selected Google Place directly on Google Maps in a new tab.

3. Click the **📋** button next to any link to copy the URL to your clipboard and paste it into any chat or discussion.

### ⚠️ Note on `429 Too Many Requests`

Waze Live Map servers apply strict rate limiting per IP address. The script itself does **not** make any background network requests, but opening many Live Map tabs in a row can trigger a temporary `429 Too Many Requests` error.

- **How to avoid it:**
  - Avoid opening multiple Live Map links rapidly one after another.
  - If you only need to share a link in a chat or forum, use the **📋 Copy** button instead of opening the page in a new tab first.
- **What to do if you get `429`:**
  - Wait **10–30 minutes** without refreshing the error tab (refreshing may reset the cooldown timer).

### Author & License

- **Author:** Autotourist

- **License:** [GPL-3.0-or-later](https://www.gnu.org/licenses/gpl-3.0.html)

## 🇷🇺 Русский

[![Установить с Greasy Fork](https://img.shields.io/badge/Установить%20с-Greasy%20Fork-670000?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://greasyfork.org/ru/scripts/610468-wme-live-map-link)

**WME Live Map Link** — это лёгкий пользовательский скрипт для **Waze Map Editor (WME)**, который добавляет в панель свойств выбранного объекта кнопки для быстрого открытия и копирования ссылок на **Waze Live Map** и **Google Карты**.

Скрипт удобен в обсуждениях с обычными пользователями, когда нужно показать конкретное место на живой карте, не отправляя человека в интерфейс редактора WME, а также упрощает работу со слоем мест Google.

| Пример в интерфейсе WME |
| :---: |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Live-Map-Link/main/WME_LML.png" alt="Пример в интерфейсе WME" width="400"></a> |

### Основные возможности

- **Ссылка на карточку места (`Waze Live Map ↗`):** для сохранённых мест (Places) формирует прямую ссылку (`place.w.<ID>`), по которой на Waze Live Map открывается полноценная карточка места со всеми данными и булавкой. Для несохранённых мест, сегментов, узлов, номеров домов, UR и MP открывается точка по координатам.

- **Ссылка на точку подъезда (`📍 Точка подъезда ↗`):** автоматически находит **главную точку доступа (въезда)** выбранного места и строит ссылку именно на неё. Если у места нет точек доступа, используются координаты самого объекта.

- **Поддержка слоя мест Google (`Google Maps ↗`):** при выборе места со слоя **Google Places** (для редакторов с доступом к этому слою) основная кнопка автоматически меняется на зелёную **Google Maps ↗** с прямой ссылкой на карточку места по его `place_id`, а кнопка точки подъезда скрывается.

- **Копирование в один клик (`📋`):** рядом с каждой кнопкой есть мини-кнопка копирования ссылки в буфер обмена с мгновенным подтверждением (`✓`).

- **Поддержка разных объектов:** работает для **мест (Places)**, **мест Google (Google Places)**, **сегментов**, **узлов**, **номеров домов**, **пользовательских запросов (UR)** и **ошибок карты (MP)**.

- **Аккуратная интеграция:** кнопки появляются прямо в верхней части панели свойств выбранного объекта и не занимают отдельную вкладку в боковом меню.

- **Двуязычный интерфейс:** автоматически отображается на **русском языке** (если браузер на русском) или на **английском** (для всех остальных языков).

### Установка

1. Установите в браузер расширение для запуска пользовательских скриптов:

- **Chrome / Edge / Яндекс.Браузер / Brave:** [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/)

- **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) или [Violentmonkey](https://violentmonkey.github.io/)

2. Установите скрипт напрямую с [**Greasy Fork**](https://greasyfork.org/ru/scripts/610468-wme-live-map-link) (или откройте файл `WME Live Map Link.user.js` в этом репозитории и нажмите **Raw**).

3. Подтвердите установку в расширении и обновите страницу **Waze Map Editor**.

### Как пользоваться

1. Выделите на карте WME любое **место**, **место Google**, **сегмент**, **узел**, **номер дома**, **UR** или **MP**.

2. В верхней части панели свойств появятся кнопки со ссылками:

- **Waze Live Map ↗** — открывает карточку места или точку на Waze Live Map в новой вкладке.

- **📍 Точка подъезда ↗** — открывает главную точку доступа (подъезда) на Waze Live Map в новой вкладке.

- **Google Maps ↗** *(для мест Google)* — открывает выбранное место напрямую на Google Картах в новой вкладке.

3. Нажмите **📋** рядом с нужной кнопкой, чтобы скопировать ссылку в буфер обмена и вставить её в чат или обсуждение.

### ⚠️ Предупреждение об ошибке `429 Too Many Requests`

На серверах Waze Live Map действует жёсткое ограничение по частоте запросов с одного IP-адреса. Сам скрипт **не делает** фоновых сетевых запросов, но быстрое открытие нескольких вкладок Live Map подряд может вызвать временную ошибку `429 Too Many Requests`.

- **Как избежать:**
  - Не открывайте много ссылок на Live Map подряд за короткое время.
  - Если нужно просто отправить ссылку в чат или на форум, пользуйтесь кнопкой **📋 Копировать**, не открывая саму страницу в новой вкладке.
- **Что делать, если ошибка уже появилась:**
  - Подождите **10–30 минут**, не обновляя вкладку с ошибкой (повторные обновления могут сбрасывать таймер блокировки).

### Автор и лицензия

- **Автор:** Autotourist

- **Лицензия:** [GPL-3.0-or-later](https://www.gnu.org/licenses/gpl-3.0.html)
