// ==UserScript==
// @name         WME Live Map Link
// @namespace    https://github.com/Autotourist/WME-Live-Map-Link
// @author       Autotourist
// @version      2026.12.13.3
// @license      GPL-3.0-or-later
// @description  Adds Live Map, Navigation Point, and Google Maps link buttons (with one-click copy) in the WME properties panel for selected places, Google Places, segments, nodes, house numbers, URs, and MPs.
// @match        https://www.waze.com/*/editor*
// @match        https://www.waze.com/editor*
// @match        https://beta.waze.com/*/editor*
// @match        https://beta.waze.com/editor*
// @exclude      https://www.waze.com/*user/*editor/*
// @grant        unsafeWindow
// @icon         data:image/svg+xml;charset=utf-8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%231e88e5'/><text x='32' y='34' dominant-baseline='central' text-anchor='middle' fill='white' font-family='sans-serif' font-size='34' font-weight='bold'>Ат</text></svg>
// ==/UserScript==

/* global getWmeSdk */

(function () {
    'use strict';

    const WRAP_ID = 'wme-live-map-link-wrap';
    const LIVE_BTN_ID = 'wme-live-map-link-btn';
    const LIVE_COPY_ID = 'wme-live-map-copy-btn';
    const APP_ROW_ID = 'wme-app-link-row';
    const APP_BTN_ID = 'wme-app-link-btn';
    const APP_COPY_ID = 'wme-app-copy-btn';
    const STORAGE_ENABLED_KEY = 'wme_live_map_link_enabled';

    const ORIGIN_SHIFT = 20037508.342789244;
    const isRu = (navigator.language || navigator.userLanguage || 'en').toLowerCase().startsWith('ru');

    const L = isRu ? {
        tabName: 'Live Map Link',
        title: 'WME Live Map Link',
        toggleLabel: 'Показывать кнопки ссылок в панели',
        liveText: 'Waze Live Map ↗',
        liveTitle: 'Открыть карточку места / объект на Waze Live Map',
        googleText: 'Google Maps ↗',
        googleTitle: 'Открыть место на Google Картах',
        appText: '📍 Точка подъезда ↗',
        appTitle: 'Открыть точку подъезда (главную точку доступа) на Waze Live Map',
        copyTitle: 'Копировать ссылку в буфер обмена',
        copied: '✓',
        moreScripts: 'Другие скрипты от Autotourist ↗',
        profileUrl: 'https://greasyfork.org/ru/users/1670546-autotourist'
    } : {
        tabName: 'Live Map Link',
        title: 'WME Live Map Link',
        toggleLabel: 'Show link buttons in properties panel',
        liveText: 'Waze Live Map ↗',
        liveTitle: 'Open place card / object on Waze Live Map',
        googleText: 'Google Maps ↗',
        googleTitle: 'Open place on Google Maps',
        appText: '📍 Navigation Point ↗',
        appTitle: 'Open arrival / primary navigation point on Waze Live Map',
        copyTitle: 'Copy link to clipboard',
        copied: '✓',
        moreScripts: 'More scripts by Autotourist ↗',
        profileUrl: 'https://greasyfork.org/en/users/1670546-autotourist'
    };

    const COLORS = {
        waze: { bg: '#0099ff', hover: '#0077cc' },
        google: { bg: '#34a853', hover: '#2d8e47' },
        app: { bg: '#16a085', hover: '#12876f' }
    };

    let sdk = null;
    let observer = null;
    let updateTimer = null;
    let isEnabled = loadEnabledState();

    function loadEnabledState() {
        try {
            const saved = localStorage.getItem(STORAGE_ENABLED_KEY);
            if (saved !== null) return saved === 'true';
        } catch (e) {}
        return true;
    }

    function saveEnabledState(val) {
        try {
            localStorage.setItem(STORAGE_ENABLED_KEY, String(val));
        } catch (e) {}
    }

    async function init() {
        await unsafeWindow.SDK_INITIALIZED;
        sdk = getWmeSdk({
            scriptId: 'wme-live-map-link',
            scriptName: 'WME Live Map Link'
        });
        await sdk.Events.once({ eventName: 'wme-ready' });

        await setupSidebarTab();

        sdk.Events.on({
            eventName: 'wme-selection-changed',
            eventHandler: scheduleUpdate
        });

        startPanelObserver();
        scheduleUpdate();
    }

    async function setupSidebarTab() {
        if (!sdk?.Sidebar || typeof sdk.Sidebar.registerScriptTab !== 'function') return;

        const { tabLabel, tabPane } = await sdk.Sidebar.registerScriptTab();
        tabLabel.innerText = L.tabName;
        tabLabel.title = L.title;

        const wrap = document.createElement('div');
        Object.assign(wrap.style, {
            padding: '10px 6px',
            fontSize: '12px',
            color: '#3d3d3d',
            fontFamily: 'sans-serif'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            fontWeight: '700',
            fontSize: '13px',
            marginBottom: '10px',
            paddingBottom: '6px',
            borderBottom: '1px solid #e0e0e0'
        });
        header.textContent = L.title;
        wrap.appendChild(header);

        const toggleRow = document.createElement('label');
        Object.assign(toggleRow.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px',
            background: '#f8f9fa',
            border: '1px solid #e4e6e8',
            borderRadius: '6px',
            cursor: 'pointer',
            userSelect: 'none',
            fontWeight: '500'
        });

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = 'wme-live-map-link-toggle';
        checkbox.checked = isEnabled;
        checkbox.style.margin = '0';
        checkbox.style.cursor = 'pointer';

        checkbox.addEventListener('change', () => {
            isEnabled = checkbox.checked;
            saveEnabledState(isEnabled);
            if (isEnabled) {
                scheduleUpdate();
            } else {
                const existingWrap = document.getElementById(WRAP_ID);
                if (existingWrap) existingWrap.remove();
            }
        });

        const labelText = document.createElement('span');
        labelText.textContent = L.toggleLabel;

        toggleRow.appendChild(checkbox);
        toggleRow.appendChild(labelText);
        wrap.appendChild(toggleRow);

        const footer = document.createElement('div');
        Object.assign(footer.style, {
            marginTop: '14px',
            paddingTop: '10px',
            borderTop: '1px solid #e0e0e0',
            textAlign: 'center',
            fontSize: '11.5px'
        });

        const authorLink = document.createElement('a');
        authorLink.href = L.profileUrl;
        authorLink.target = '_blank';
        authorLink.rel = 'noopener noreferrer';
        authorLink.textContent = L.moreScripts;
        Object.assign(authorLink.style, {
            color: '#1e88e5',
            textDecoration: 'none',
            fontWeight: '500'
        });
        authorLink.addEventListener('mouseenter', () => { authorLink.style.textDecoration = 'underline'; });
        authorLink.addEventListener('mouseleave', () => { authorLink.style.textDecoration = 'none'; });

        footer.appendChild(authorLink);
        wrap.appendChild(footer);
        tabPane.appendChild(wrap);
    }

    function startPanelObserver() {
        const root = document.getElementById('sidebar') || document.getElementById('edit-panel') || document.body;
        if (!root) {
            setTimeout(startPanelObserver, 500);
            return;
        }
        if (observer) observer.disconnect();
        observer = new MutationObserver(() => {
            if (!isEnabled) return;
            const wrap = document.getElementById(WRAP_ID);
            if (!wrap || wrap.offsetParent === null) {
                scheduleUpdate();
            }
        });
        observer.observe(root, { childList: true, subtree: true });
    }

    function scheduleUpdate() {
        if (updateTimer) clearTimeout(updateTimer);
        updateTimer = setTimeout(updateButtons, 120);
    }

    function epsg3857ToLonLat(x, y) {
        const lon = (x / ORIGIN_SHIFT) * 180;
        let lat = (y / ORIGIN_SHIFT) * 180;
        lat = (180 / Math.PI) * (2 * Math.atan(Math.exp((lat * Math.PI) / 180)) - Math.PI / 2);
        return { lat, lon };
    }

    function extractLonLatFromGeometry(geom) {
        if (!geom) return null;

        // GeoJSON (WME SDK / geoJSONGeometry)
        if (geom.type === 'Point' && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
            return { lon: geom.coordinates[0], lat: geom.coordinates[1] };
        }
        if (geom.type === 'Polygon' && Array.isArray(geom.coordinates) && Array.isArray(geom.coordinates[0])) {
            const ring = geom.coordinates[0];
            if (ring.length === 0) return null;
            let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
            for (const [x, y] of ring) {
                if (x < minLon) minLon = x;
                if (x > maxLon) maxLon = x;
                if (y < minLat) minLat = y;
                if (y > maxLat) maxLat = y;
            }
            return { lat: (minLat + maxLat) / 2, lon: (minLon + maxLon) / 2 };
        }
        if (geom.type === 'LineString' && Array.isArray(geom.coordinates) && geom.coordinates.length >= 2) {
            const coords = geom.coordinates;
            let totalLen = 0;
            const segLens = [];
            for (let i = 0; i < coords.length - 1; i++) {
                const len = Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1]);
                segLens.push(len);
                totalLen += len;
            }
            let target = totalLen / 2;
            for (let i = 0; i < segLens.length; i++) {
                if (target <= segLens[i] || i === segLens.length - 1) {
                    const ratio = segLens[i] > 0 ? target / segLens[i] : 0;
                    const lon = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * ratio;
                    const lat = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * ratio;
                    return { lat, lon };
                }
                target -= segLens[i];
            }
        }

        // OpenLayers Geometry / point objects (W.model fallback)
        if (typeof geom.x === 'number' && typeof geom.y === 'number') {
            if (Math.abs(geom.x) <= 180 && Math.abs(geom.y) <= 90) {
                return { lon: geom.x, lat: geom.y };
            }
            return epsg3857ToLonLat(geom.x, geom.y);
        }
        if (typeof geom.lon === 'number' && typeof geom.lat === 'number') {
            return { lon: geom.lon, lat: geom.lat };
        }
        if (typeof geom.getCentroid === 'function') {
            const c = geom.getCentroid();
            if (c && typeof c.x === 'number' && typeof c.y === 'number') {
                if (Math.abs(c.x) <= 180 && Math.abs(c.y) <= 90) {
                    return { lon: c.x, lat: c.y };
                }
                return epsg3857ToLonLat(c.x, c.y);
            }
        }

        return null;
    }

    function getPrimaryNavigationPoint(sdkVenue, nativeVenue) {
        let points = [];

        if (Array.isArray(sdkVenue?.navigationPoints) && sdkVenue.navigationPoints.length > 0) {
            points = sdkVenue.navigationPoints;
        } else if (Array.isArray(sdkVenue?.entryExitPoints) && sdkVenue.entryExitPoints.length > 0) {
            points = sdkVenue.entryExitPoints;
        } else if (Array.isArray(nativeVenue?.attributes?.entryExitPoints) && nativeVenue.attributes.entryExitPoints.length > 0) {
            points = nativeVenue.attributes.entryExitPoints;
        } else if (typeof nativeVenue?.getNavigationPoints === 'function') {
            const np = nativeVenue.getNavigationPoints();
            if (Array.isArray(np) && np.length > 0) points = np;
        }

        if (points.length === 0) return null;

        const isPrimary = (p) => Boolean(p?.isPrimary ?? p?.primary ?? p?.attributes?.primary);
        const isEntry = (p) => Boolean(p?.isEntry ?? p?.entry ?? p?.attributes?.entry);

        const chosen =
            points.find((p) => isPrimary(p) && isEntry(p)) ||
            points.find((p) => isPrimary(p)) ||
            points.find((p) => isEntry(p)) ||
            points[0];

        const ptGeom = chosen?.point || chosen?.geometry || chosen?._point || chosen?.attributes?.point || chosen;
        return extractLonLatFromGeometry(ptGeom);
    }

    function getSelectedTarget() {
        const W = unsafeWindow.W;

        // 1. Проверяем выделение через WME SDK
        const selection = sdk.Editing.getSelection();
        if (selection && Array.isArray(selection.ids) && selection.ids.length > 0) {
            const id = selection.ids[0];
            const type = selection.objectType;

            if (type === 'venue') {
                const venue = sdk.DataModel.Venues.getById({ venueId: id });
                const nativeVenue = W?.model?.venues?.getObjectById?.(id) || null;
                const coords = extractLonLatFromGeometry(venue?.geometry);
                if (!coords) return null;

                const navPoint = getPrimaryNavigationPoint(venue, nativeVenue);
                const isSavedVenue = typeof id === 'string' && /^\d+\.\d+\.\d+$/.test(id);

                return {
                    ...(isSavedVenue ? { venueId: id } : {}),
                    lat: coords.lat,
                    lon: coords.lon,
                    appLat: navPoint ? navPoint.lat : coords.lat,
                    appLon: navPoint ? navPoint.lon : coords.lon
                };
            }

            if (type === 'segment') {
                const seg = sdk.DataModel.Segments.getById({ segmentId: id });
                return extractLonLatFromGeometry(seg?.geometry);
            }

            if (type === 'node') {
                const node = sdk.DataModel.Nodes.getById({ nodeId: id });
                return extractLonLatFromGeometry(node?.geometry);
            }

            if (type === 'houseNumber') {
                const hn = sdk.DataModel.HouseNumbers?.getById?.({ houseNumberId: id });
                const coords = extractLonLatFromGeometry(hn?.geometry);
                if (coords) return coords;
            }

            if (type === 'mapUpdateRequest' || type === 'updateRequest') {
                const ur = sdk.DataModel.MapUpdateRequests?.getById?.({ mapUpdateRequestId: id });
                const coords = extractLonLatFromGeometry(ur?.geometry);
                if (coords) return coords;
            }

            if (type === 'mapProblem' || type === 'problem') {
                const mp = sdk.DataModel.MapProblems?.getById?.({ mapProblemId: id });
                const coords = extractLonLatFromGeometry(mp?.geometry);
                if (coords) return coords;
            }
        }

        // 2. Резервная проверка через W.selectionManager (Google Places, UR, MP, номера домов и др.)
        if (W?.selectionManager?.getSelectedDataModelObjects) {
            const selectedModels = W.selectionManager.getSelectedDataModelObjects();
            if (Array.isArray(selectedModels) && selectedModels.length > 0) {
                const obj = selectedModels[0];
                const geom = obj?.attributes?.geoJSONGeometry || obj?.getOLGeometry?.() || obj?.geometry || obj?.attributes?.geometry;
                const coords = extractLonLatFromGeometry(geom);
                if (coords) {
                    const objId = obj?.attributes?.id || obj?.id;

                    if (obj?.type === 'googlePlace') {
                        return {
                            isGooglePlace: true,
                            googlePlaceId: typeof objId === 'string' ? objId : null,
                            lat: coords.lat,
                            lon: coords.lon
                        };
                    }

                    if (obj?.type === 'venue') {
                        const navPoint = getPrimaryNavigationPoint(null, obj);
                        const isSavedVenue = typeof objId === 'string' && /^\d+\.\d+\.\d+$/.test(objId);
                        return {
                            ...(isSavedVenue ? { venueId: objId } : {}),
                            lat: coords.lat,
                            lon: coords.lon,
                            appLat: navPoint ? navPoint.lat : coords.lat,
                            appLon: navPoint ? navPoint.lon : coords.lon
                        };
                    }
                    return coords;
                }
            }
        }

        // 3. Проверка открытого UR / MP
        const openUR = W?.mapUpdateRequestsController?.selectedModel || W?.problemsController?.selectedProblem;
        if (openUR) {
            const geom = openUR.getOLGeometry?.() || openUR.geometry || openUR.attributes?.geometry;
            const coords = extractLonLatFromGeometry(geom);
            if (coords) return coords;
        }

        return null;
    }

    function buildPrimaryUrl(target) {
        if (target.isGooglePlace) {
            const query = `${target.lat.toFixed(6)},${target.lon.toFixed(6)}`;
            if (target.googlePlaceId) {
                return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&query_place_id=${encodeURIComponent(target.googlePlaceId)}`;
            }
            return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
        }
        if (target.venueId) {
            return `https://www.waze.com/live-map/directions?to=place.w.${encodeURIComponent(target.venueId)}`;
        }
        return `https://www.waze.com/live-map/directions?to=ll.${target.lat.toFixed(6)}%2C${target.lon.toFixed(6)}`;
    }

    function buildAppUrl(target) {
        const lat = target.appLat ?? target.lat;
        const lon = target.appLon ?? target.lon;
        return `https://www.waze.com/live-map/directions?navigate=yes&to=ll.${lat.toFixed(6)}%2C${lon.toFixed(6)}`;
    }

    async function copyText(text, btn) {
        try {
            await navigator.clipboard.writeText(text);
        } catch (e) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
        }
        if (btn._copyTimer) clearTimeout(btn._copyTimer);
        btn.textContent = L.copied;
        btn.style.backgroundColor = '#1e8e3e';
        btn.style.color = '#ffffff';
        btn._copyTimer = setTimeout(() => {
            btn.textContent = '📋';
            btn.style.backgroundColor = '#e8eaed';
            btn.style.color = '#333333';
            btn._copyTimer = null;
        }, 1200);
    }

    function createRow(rowId, btnId, copyId, url, text, title, bgColor, hoverColor) {
        const row = document.createElement('div');
        if (rowId) row.id = rowId;
        Object.assign(row.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            width: '100%'
        });

        const link = document.createElement('a');
        link.id = btnId;
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = text;
        link.title = title;
        link.dataset.bgColor = bgColor;
        link.dataset.hoverColor = hoverColor;

        Object.assign(link.style, {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: '1',
            padding: '5px 10px',
            backgroundColor: bgColor,
            color: '#ffffff',
            borderRadius: '14px',
            fontSize: '12px',
            fontWeight: '600',
            lineHeight: '1.35',
            textDecoration: 'none',
            cursor: 'pointer',
            boxSizing: 'border-box',
            whiteSpace: 'nowrap'
        });

        link.addEventListener('mouseenter', () => { link.style.backgroundColor = link.dataset.hoverColor; });
        link.addEventListener('mouseleave', () => { link.style.backgroundColor = link.dataset.bgColor; });

        const copyBtn = document.createElement('button');
        copyBtn.id = copyId;
        copyBtn.type = 'button';
        copyBtn.textContent = '📋';
        copyBtn.title = L.copyTitle;
        copyBtn.dataset.url = url;

        Object.assign(copyBtn.style, {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '30px',
            height: '26px',
            padding: '0',
            backgroundColor: '#e8eaed',
            color: '#333333',
            border: '1px solid #d0d4d9',
            borderRadius: '13px',
            fontSize: '12px',
            cursor: 'pointer',
            flexShrink: '0',
            transition: 'background-color 0.15s'
        });

        copyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            copyText(copyBtn.dataset.url, copyBtn);
        });

        row.appendChild(link);
        row.appendChild(copyBtn);
        return row;
    }

    function createLinkBlock(target, primaryUrl, appUrl) {
        const wrap = document.createElement('div');
        wrap.id = WRAP_ID;
        Object.assign(wrap.style, {
            padding: '6px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
            borderBottom: '1px solid #e8eaed',
            backgroundColor: '#f8f9fa'
        });

        const isGoogle = Boolean(target.isGooglePlace);
        const primaryColors = isGoogle ? COLORS.google : COLORS.waze;
        const primaryText = isGoogle ? L.googleText : L.liveText;
        const primaryTitle = isGoogle ? L.googleTitle : L.liveTitle;

        wrap.appendChild(createRow(null, LIVE_BTN_ID, LIVE_COPY_ID, primaryUrl, primaryText, primaryTitle, primaryColors.bg, primaryColors.hover));

        const appRow = createRow(APP_ROW_ID, APP_BTN_ID, APP_COPY_ID, appUrl, L.appText, L.appTitle, COLORS.app.bg, COLORS.app.hover);
        appRow.style.display = isGoogle ? 'none' : 'flex';
        wrap.appendChild(appRow);

        return wrap;
    }

    function findTargetContainer() {
        const editPanel = document.getElementById('edit-panel');
        if (editPanel && editPanel.offsetParent !== null) {
            return editPanel;
        }
        const urOrMpPanel = document.querySelector('#panel-container .map-update-request-panel, #panel-container .problem-details, .ur-details, .mp-details');
        if (urOrMpPanel) return urOrMpPanel;

        return editPanel;
    }

    function updateButtons() {
        const existingWrap = document.getElementById(WRAP_ID);
        if (!isEnabled) {
            if (existingWrap) existingWrap.remove();
            return;
        }

        const liveBtn = document.getElementById(LIVE_BTN_ID);
        const liveCopy = document.getElementById(LIVE_COPY_ID);
        const appRow = document.getElementById(APP_ROW_ID);
        const appBtn = document.getElementById(APP_BTN_ID);
        const appCopy = document.getElementById(APP_COPY_ID);

        const target = getSelectedTarget();
        if (!target) {
            if (existingWrap) existingWrap.remove();
            return;
        }

        const primaryUrl = buildPrimaryUrl(target);
        const appUrl = buildAppUrl(target);
        const isGoogle = Boolean(target.isGooglePlace);

        if (existingWrap && existingWrap.offsetParent !== null && liveBtn && appBtn && liveCopy && appCopy && appRow) {
            const primaryColors = isGoogle ? COLORS.google : COLORS.waze;
            liveBtn.href = primaryUrl;
            liveBtn.textContent = isGoogle ? L.googleText : L.liveText;
            liveBtn.title = isGoogle ? L.googleTitle : L.liveTitle;
            liveBtn.dataset.bgColor = primaryColors.bg;
            liveBtn.dataset.hoverColor = primaryColors.hover;
            liveBtn.style.backgroundColor = primaryColors.bg;
            liveCopy.dataset.url = primaryUrl;

            appRow.style.display = isGoogle ? 'none' : 'flex';
            appBtn.href = appUrl;
            appCopy.dataset.url = appUrl;
            return;
        }

        if (existingWrap) existingWrap.remove();

        const container = findTargetContainer();
        if (!container) return;

        const block = createLinkBlock(target, primaryUrl, appUrl);
        const headerEl = container.querySelector('wz-section-header, wz-header, .edit-panel-header, .selection-header, [class*="panel-header"]');
        if (headerEl && headerEl.parentNode) {
            headerEl.parentNode.insertBefore(block, headerEl.nextSibling);
        } else {
            container.prepend(block);
        }
    }

    init();
})();
