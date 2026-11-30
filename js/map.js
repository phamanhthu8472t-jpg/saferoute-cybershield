/* ==========================================================================
   SAFEROUTE CYBERSHIELD — LEAFLET INTERACTIVE MAP & LAYER CONTROLLER
   ========================================================================== */

window.SafeRouteMap = (function () {
  const DEFAULT_CENTER = [13.775, 109.223];
  const DEFAULT_ZOOM = 13;

  let map = null;
  let floodLayer = null;
  let roadQualityLayer = null;
  let sensorLayer = null;
  let routeLayer = null;
  let baseRoadLayer = null;
  let markersById = {};
  let pickModeCallback = null;

  function getFloodColor(depthCm) {
    if (depthCm > 80) return '#991b1b'; // >80cm: Deep Crimson
    if (depthCm > 40) return '#ef4444'; // 41-80cm: Red
    if (depthCm > 20) return '#f97316'; // 21-40cm: Orange
    return '#facc15';                   // 10-20cm: Yellow
  }

  function getFloodLabel(depthCm) {
    if (depthCm > 80) return 'Ngập cực sâu (Cấm đường)';
    if (depthCm > 40) return 'Ngập nguy hiểm (Cấm xe máy/gầm thấp)';
    if (depthCm > 20) return 'Ngập trung bình (Nguy cơ chết máy)';
    return 'Ngập nhẹ (Lưu thông cẩn trọng)';
  }

  function getRoadStyle(type) {
    if (type === 'landslide') return { color: '#a855f7', icon: '⛰️', label: 'Sạt lở đất đá' };
    if (type === 'tree') return { color: '#84cc16', icon: '🌳', label: 'Cây đổ chắn đường' };
    return { color: '#f59e0b', icon: '🕳️', label: 'Ổ gà / Sụt lún' };
  }

  function initMap() {
    if (map) return map;

    map = L.map('saferouteMap', {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    // OpenStreetMap tiles styled into sleek dark-navy via CSS filter (no API key watermark)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | SafeRoute CyberShield',
      maxZoom: 19
    }).addTo(map);

    baseRoadLayer = L.layerGroup().addTo(map);
    floodLayer = L.layerGroup().addTo(map);
    roadQualityLayer = L.layerGroup().addTo(map);
    sensorLayer = L.layerGroup(); // Off by default unless toggled
    routeLayer = L.layerGroup().addTo(map);

    // Render subtle base road network lines so routes & arteries are clear even if tiles load slowly
    window.SafeRouteData.ROAD_EDGES.forEach((edge) => {
      L.polyline(edge.coords, {
        color: '#334155',
        weight: 3,
        opacity: 0.45
      }).addTo(baseRoadLayer);
    });

    // Click handler for Coordinate Picking Mode
    map.on('click', (e) => {
      if (typeof pickModeCallback === 'function') {
        const cb = pickModeCallback;
        disablePickMode();
        cb(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
      }
    });

    renderSensors();
    return map;
  }

  function invalidateSize() {
    if (map) {
      setTimeout(() => map.invalidateSize(), 120);
    }
  }

  function resetView() {
    if (map) {
      map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.8 });
    }
  }

  const POPUP_OPTS = {
    autoPanPaddingTopLeft: [24, 125],
    autoPanPaddingBottomRight: [24, 160],
    maxWidth: 270
  };

  function buildPopupHtml(inc) {
    const isFlood = inc.type === 'flood';
    const badgeHtml = isFlood
      ? `<span class="alert-depth-badge" style="background:${getFloodColor(inc.depthCm)}33;color:#fff;border:1px solid ${getFloodColor(inc.depthCm)}">Mực nước: ${inc.depthCm} cm</span>`
      : `<span class="alert-depth-badge road-badge">${getRoadStyle(inc.type).icon} ${getRoadStyle(inc.type).label}</span>`;

    const photoHtml = inc.photo ? `<img class="popup-photo" src="${inc.photo}" alt="${inc.title}" />` : '';

    return `
      <div class="popup-card">
        <h4>${inc.title}</h4>
        <div class="popup-badge-row">
          ${badgeHtml}
          <span class="verified-tag">✓ Đã AI xác thực (${inc.confidence}%)</span>
        </div>
        <div class="popup-meta">
          <div><strong>Vị trí:</strong> ${inc.locationName}</div>
          <div><strong>Nguồn:</strong> ${inc.source}</div>
          <div><strong>Cập nhật:</strong> ${inc.timeLabel}</div>
          ${isFlood ? `<div><strong>Đánh giá:</strong> ${getFloodLabel(inc.depthCm)}</div>` : ''}
          ${inc.note ? `<div style="margin-top:4px;color:#94a3b8;">"${inc.note}"</div>` : ''}
        </div>
        ${photoHtml}
      </div>
    `;
  }

  function renderIncidents(incidents) {
    if (!map) return;
    floodLayer.clearLayers();
    roadQualityLayer.clearLayers();
    markersById = {};

    incidents.forEach((inc) => {
      if (inc.type === 'flood') {
        const color = getFloodColor(inc.depthCm);

        // Draw flooded road segment highlight if polyCoords exist
        if (inc.polyCoords && inc.polyCoords.length >= 2) {
          L.polyline(inc.polyCoords, {
            color,
            weight: 10,
            opacity: 0.78,
            lineCap: 'round'
          })
            .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
            .addTo(floodLayer);
        }

        // Translucent flood radius circle
        L.circle([inc.lat, inc.lng], {
          radius: Math.max(120, inc.depthCm * 2.8),
          color,
          fillColor: color,
          fillOpacity: 0.25,
          weight: 1.5
        }).addTo(floodLayer);

        // Custom cm marker
        const icon = L.divIcon({
          className: '',
          html: `<div class="custom-pin" style="width:34px;height:34px;background:${color};color:#fff;font-size:10px;font-family:var(--font-mono);">${inc.depthCm}cm</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const marker = L.marker([inc.lat, inc.lng], { icon })
          .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
          .addTo(floodLayer);

        markersById[inc.id] = marker;
      } else {
        const st = getRoadStyle(inc.type);

        if (inc.polyCoords && inc.polyCoords.length >= 2) {
          L.polyline(inc.polyCoords, {
            color: st.color,
            weight: 7,
            opacity: 0.85,
            dashArray: inc.type === 'pothole' ? '6 6' : null
          })
            .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
            .addTo(roadQualityLayer);
        }

        const icon = L.divIcon({
          className: '',
          html: `<div class="custom-pin" style="width:32px;height:32px;background:${st.color};color:#fff;">${st.icon}</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const marker = L.marker([inc.lat, inc.lng], { icon })
          .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
          .addTo(roadQualityLayer);

        markersById[inc.id] = marker;
      }
    });
  }

  function renderSensors() {
    if (!sensorLayer) return;
    sensorLayer.clearLayers();
    window.SafeRouteData.MOVING_SENSORS.forEach((s) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:14px;height:14px;border-radius:50%;background:#2dd4bf;border:2px solid #042f2e;box-shadow:0 0 12px #2dd4bf;"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      L.marker([s.lat, s.lng], { icon })
        .bindPopup(`<div class="popup-card"><h4>📡 Cảm biến xe đang chạy</h4><div class="popup-meta"><div><strong>Thiết bị:</strong> ${s.kind}</div><div><strong>Trạng thái:</strong> ${s.status}</div></div></div>`)
        .addTo(sensorLayer);
    });
  }

  function setLayerVisible(layerName, visible) {
    if (!map) return;
    const target =
      layerName === 'flood'
        ? floodLayer
        : layerName === 'road'
          ? roadQualityLayer
          : sensorLayer;

    if (!target) return;
    if (visible && !map.hasLayer(target)) {
      map.addLayer(target);
    } else if (!visible && map.hasLayer(target)) {
      map.removeLayer(target);
    }
  }

  function drawRouteComparison(originNode, destNode, comparison) {
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();

    if (!comparison || !comparison.shortest || !comparison.safe) return;

    // 1. Shortest route (Red warning dashed line)
    if (comparison.shortest.coords.length >= 2) {
      L.polyline(comparison.shortest.coords, {
        color: '#ef4444',
        weight: 6,
        opacity: 0.88,
        dashArray: '10 8'
      })
        .bindPopup(`<div class="popup-card"><h4>🔴 Tuyến ngắn nhất (Truyền thống)</h4><div class="popup-meta">Quãng đường: ${comparison.shortest.totalDistKm} km<br/>Nguy cơ: ${comparison.shortest.hazards.join(', ') || 'Thông thoáng'}</div></div>`)
        .addTo(routeLayer);
    }

    // 2. SafeRoute CyberShield route (Bright Emerald/Teal solid glowing line)
    if (comparison.safe.coords.length >= 2) {
      // Glow halo
      L.polyline(comparison.safe.coords, {
        color: '#2dd4bf',
        weight: 12,
        opacity: 0.28
      }).addTo(routeLayer);

      L.polyline(comparison.safe.coords, {
        color: '#10b981',
        weight: 6,
        opacity: 0.98
      })
        .bindPopup(`<div class="popup-card"><h4>🟢 Lộ trình an toàn SafeRoute</h4><div class="popup-meta">Quãng đường: ${comparison.safe.totalDistKm} km · ~${comparison.safe.etaMin} phút<br/>Phù hợp: ${comparison.vehicle.label}</div></div>`)
        .addTo(routeLayer);
    }

    // Origin & Destination Pins
    const startIcon = L.divIcon({
      className: '',
      html: `<div class="custom-pin" style="width:30px;height:30px;background:#0284c7;color:#fff;font-size:12px;">A</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
    const endIcon = L.divIcon({
      className: '',
      html: `<div class="custom-pin" style="width:30px;height:30px;background:#10b981;color:#fff;font-size:12px;">B</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    L.marker([originNode.lat, originNode.lng], { icon: startIcon })
      .bindPopup(`<strong>Điểm xuất phát:</strong> ${originNode.name}`)
      .addTo(routeLayer);
    L.marker([destNode.lat, destNode.lng], { icon: endIcon })
      .bindPopup(`<strong>Điểm đến:</strong> ${destNode.name}`)
      .addTo(routeLayer);

    // Fit map bounds around the two routes (respecting floating routing panel on desktop)
    const allPts = [...comparison.shortest.coords, ...comparison.safe.coords];
    if (allPts.length > 0) {
      const panelEl = document.getElementById('floatingRoutingPanel');
      const panelVisible =
        panelEl &&
        window.innerWidth > 900 &&
        panelEl.offsetParent !== null &&
        !panelEl.classList.contains('collapsed');

      map.fitBounds(L.latLngBounds(allPts), {
        paddingTopLeft: panelVisible ? [390, 95] : [60, 95],
        paddingBottomRight: [45, 165],
        maxZoom: 14
      });
    }
  }

  function focusIncident(incident) {
    if (!map || !incident) return;
    const marker = markersById[incident.id];
    if (!marker) {
      map.flyTo([incident.lat, incident.lng], 15, { duration: 0.45 });
      return;
    }
    let opened = false;
    const openOnce = () => {
      if (opened) return;
      opened = true;
      marker.openPopup();
    };
    map.once('moveend', openOnce);
    map.flyTo([incident.lat, incident.lng], 15, { duration: 0.45 });
    setTimeout(openOnce, 520);
  }

  function enablePickMode(callback) {
    pickModeCallback = callback;
    if (map) {
      map.getContainer().style.cursor = 'crosshair';
    }
  }

  function disablePickMode() {
    pickModeCallback = null;
    if (map) {
      map.getContainer().style.cursor = '';
    }
  }

  return {
    initMap,
    invalidateSize,
    resetView,
    renderIncidents,
    setLayerVisible,
    drawRouteComparison,
    focusIncident,
    enablePickMode,
    disablePickMode
  };
})();
