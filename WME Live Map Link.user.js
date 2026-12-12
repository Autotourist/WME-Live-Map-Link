// ==UserScript==
// @name         WME Live Map Link
// @namespace    https://github.com/Autotourist/WME-Live-Map-Link
// @author       Autotourist
// @version      2026.12.12.7
// @license      GPL-3.0-or-later
// @description  Adds Live Map and Navigation Point link buttons (with one-click copy) in the WME properties panel for selected places, segments, nodes, house numbers, URs, and MPs.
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
    const APP_BTN_ID = 'wme-app-link-btn';
    const APP_COPY_ID = 'wme-app-copy-btn';

    const ORIGIN_SHIFT = 20037508.342789244;
    const isRu = (navigator.language || navigator.userLanguage || 'en').toLowerCase().startsWith('ru');

    const L = isRu ? {
        liveText: 'Waze Live Map ↗',
        liveTitle: 'Открыть карточку места / объект на Waze Live Map',
        appText: '📍 Точка подъезда ↗',
        appTitle: 'Открыть точку подъезда (главную точку доступа) на Waze Live Map',
        copyTitle: 'Копировать ссылку в буфер обмена',
        copied: '✓'
    } : {
        liveText: 'Waze Live Map ↗',
        liveTitle: 'Open place card / object on Waze Live Map',
        appText: '📍 Navigation Point ↗',
        appTitle: 'Open arrival / primary navigation point on Waze Live Map',
        copyTitle: 'Copy link to clipboard',
        copied: '✓'
    };

    let sdk = null;
    let observer = null;
    let updateTimer = null;

    async function init() {
        await unsafeWindow.SDK_INITIALIZED;
        sdk = getWmeSdk({
            scriptId: 'wme-live-map-link',
            scriptName: 'WME Live Map Link'
        });
        await sdk.Events.once({ eventName: 'wme-ready' });

        sdk.Events.on({
            eventName: 'wme-selection-changed',
            eventHandler: scheduleUpdate
        });

        startPanelObserver();
        scheduleUpdate();
    }

    function startPanelObserver() {
        const root = document.getElementById('sidebar') || document.getElementById('edit-panel') || document.body;
        if (!root) {
            setTimeout(startPanelObserver, 500);
            return;
        }
        if (observer) observer.disconnect();
        observer = new MutationObserver(() => {
            if (!document.getElementById(LIVE_BTN_ID)) {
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

        // GeoJSON (WME SDK)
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

        // 2. Резервная проверка через W.selectionManager (для UR, MP, номеров домов и др.)
        if (W?.selectionManager?.getSelectedDataModelObjects) {
            const selectedModels = W.selectionManager.getSelectedDataModelObjects();
            if (Array.isArray(selectedModels) && selectedModels.length > 0) {
                const obj = selectedModels[0];
                const geom = obj?.getOLGeometry?.() || obj?.geometry || obj?.attributes?.geometry;
                const coords = extractLonLatFromGeometry(geom);
                if (coords) {
                    const objId = obj?.attributes?.id;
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

    function buildLiveMapUrl(target) {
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
        const orig = btn.textContent;
        const origBg = btn.style.backgroundColor;
        btn.textContent = L.copied;
        btn.style.backgroundColor = '#1e8e3e';
        btn.style.color = '#ffffff';
        setTimeout(() => {
            btn.textContent = orig;
            btn.style.backgroundColor = origBg;
            btn.style.color = '#333333';
        }, 1200);
    }

    function createRow(btnId, copyId, url, text, title, bgColor, hoverColor) {
        const row = document.createElement('div');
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

        link.addEventListener('mouseenter', () => { link.style.backgroundColor = hoverColor; });
        link.addEventListener('mouseleave', () => { link.style.backgroundColor = bgColor; });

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

    function createLinkBlock(liveUrl, appUrl) {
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

        wrap.appendChild(createRow(LIVE_BTN_ID, LIVE_COPY_ID, liveUrl, L.liveText, L.liveTitle, '#0099ff', '#0077cc'));
        wrap.appendChild(createRow(APP_BTN_ID, APP_COPY_ID, appUrl, L.appText, L.appTitle, '#16a085', '#12876f'));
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
        const liveBtn = document.getElementById(LIVE_BTN_ID);
        const liveCopy = document.getElementById(LIVE_COPY_ID);
        const appBtn = document.getElementById(APP_BTN_ID);
        const appCopy = document.getElementById(APP_COPY_ID);

        const target = getSelectedTarget();
        if (!target) {
            if (existingWrap) existingWrap.remove();
            return;
        }

        const liveUrl = buildLiveMapUrl(target);
        const appUrl = buildAppUrl(target);

        if (liveBtn && appBtn && liveCopy && appCopy) {
            liveBtn.href = liveUrl;
            liveCopy.dataset.url = liveUrl;
            appBtn.href = appUrl;
            appCopy.dataset.url = appUrl;
            return;
        }

        const container = findTargetContainer();
        if (!container) return;

        const block = createLinkBlock(liveUrl, appUrl);
        const headerEl = container.querySelector('wz-header, .edit-panel-header, .selection-header, .header, [class*="panel-header"]');
        if (headerEl && headerEl.parentNode) {
            headerEl.parentNode.insertBefore(block, headerEl.nextSibling);
        } else {
            container.prepend(block);
        }
    }

    init();
})();