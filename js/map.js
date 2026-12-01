/* ==========================================================================
   SAFEROUTE CYBERSHIELD — LEAFLET INTERACTIVE MAP & HYDROLOGY LAYERS
   ========================================================================== */

window.SafeRouteMap = (function () {
  const Data = window.SafeRouteData;
  const DEFAULT_CENTER = [13.769, 109.218];
  const DEFAULT_ZOOM = 13;

  let map = null;
  let baseRoadLayer = null;
  let seawallLayer = null;
  let floodLayer = null;
  let roadQualityLayer = null;
  let sensorLayer = null;
  let familyLayer = null;
  let guestLimitLayer = null;
  let routeLayer = null;
  let markersById = {};
  let familyMarkersById = {};
  let pickModeCallback = null;

  function getFloodColor(depthCm) {
    if (depthCm > 50) return '#ef4444'; // >50cm: Red / Crimson danger
    if (depthCm >= 25) return '#f97316'; // 25-50cm: Orange
    return '#facc15';                    // 10-25cm: Light yellow
  }

  function getFloodLabel(depthCm) {
    if (depthCm > 50) return 'Ngập sâu nguy hiểm (>50cm — Cấm xe máy/ô tô gầm thấp)';
    if (depthCm >= 25) return 'Ngập vừa (25–50cm — Nguy cơ chết máy)';
    return 'Ngập nông (10–25cm — Lưu thông cẩn trọng)';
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

    // OpenStreetMap tiles styled into dark-navy via CSS filter
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap | SafeRoute CyberShield',
      maxZoom: 19
    }).addTo(map);

    baseRoadLayer = L.layerGroup().addTo(map);
    seawallLayer = L.layerGroup().addTo(map);
    floodLayer = L.layerGroup().addTo(map);
    roadQualityLayer = L.layerGroup().addTo(map);
    sensorLayer = L.layerGroup();
    familyLayer = L.layerGroup();
    guestLimitLayer = L.layerGroup().addTo(map);
    routeLayer = L.layerGroup().addTo(map);

    // Subtle base road network skeleton
    Data.ROAD_EDGES.forEach((edge) => {
      L.polyline(edge.coords, {
        color: '#334155',
        weight: 2.5,
        opacity: 0.45
      }).addTo(baseRoadLayer);
    });

    // High Seawall & Lagoon Embankment Protective Lines
    renderSeawalls();
    renderSensors();
    renderFamilyMembers();

    map.on('click', (e) => {
      if (typeof pickModeCallback === 'function') {
        const cb = pickModeCallback;
        disablePickMode();
        cb(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
      }
    });

    return map;
  }

  function invalidateSize() {
    if (map) {
      setTimeout(() => map.invalidateSize(), 130);
    }
  }

  function resetView() {
    if (map) {
      map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.7 });
    }
  }

  const POPUP_OPTS = {
    autoPanPaddingTopLeft: [24, 130],
    autoPanPaddingBottomRight: [24, 165],
    maxWidth: 285
  };

  function buildPopupHtml(inc) {
    const isFlood = inc.type === 'flood';
    const color = isFlood ? getFloodColor(inc.depthCm) : getRoadStyle(inc.type).color;
    const badgeHtml = isFlood
      ? `<span class="alert-depth-badge" style="background:${color}33;color:#fff;border:1px solid ${color}">Mực nước: ${inc.depthCm} cm</span>`
      : `<span class="alert-depth-badge road-badge">${getRoadStyle(inc.type).icon} ${getRoadStyle(inc.type).label}</span>`;

    const causeHtml = isFlood
      ? `<div class="popup-cause-box"><strong>Phân loại nguyên nhân:</strong> ${inc.cause || Data.URBAN_DRAINAGE_CAUSE}</div>`
      : '';

    const photoHtml = inc.photo ? `<img class="popup-photo" src="${inc.photo}" alt="${inc.title}" />` : '';

    return `
      <div class="popup-card">
        <h4>${inc.title}</h4>
        <div class="popup-badge-row">
          ${badgeHtml}
          <span class="verified-tag">✓ Đã AI xác thực (${inc.confidence}%)</span>
        </div>
        ${causeHtml}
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

  function renderSeawalls() {
    if (!seawallLayer) return;
    seawallLayer.clearLayers();
    Data.SEAWALL_SEGMENTS.forEach((wall) => {
      // Halo glow
      L.polyline(wall.coords, {
        color: '#0ea5e9',
        weight: 10,
        opacity: 0.25,
        lineCap: 'round'
      }).addTo(seawallLayer);

      // Protective cyan seawall border
      L.polyline(wall.coords, {
        color: '#22d3ee',
        weight: 4.5,
        opacity: 0.95,
        lineCap: 'round'
      })
        .bindPopup(
          `<div class="popup-card">
            <h4>🛡️ ${wall.name}</h4>
            <div class="popup-badge-row"><span class="verified-tag">Bờ kè an toàn · Không tràn</span></div>
            <div class="popup-meta">${wall.desc}</div>
          </div>`,
          POPUP_OPTS
        )
        .addTo(seawallLayer);
    });
  }

  // Build fallback concentric block polygons when user submits a new flood report
  function buildDynamicContours(inc) {
    const { lat, lng, depthCm } = inc;
    const rings = [];
    rings.push({
      level: 'low',
      depthLabel: '10–25cm (Vùng rìa)',
      color: '#facc15',
      coords: [
        [lat - 0.0022, lng - 0.0024],
        [lat + 0.0022, lng - 0.0023],
        [lat + 0.0023, lng + 0.0024],
        [lat - 0.0021, lng + 0.0023]
      ]
    });
    if (depthCm >= 25) {
      rings.push({
        level: 'mid',
        depthLabel: '25–50cm (Ngập vừa)',
        color: '#f97316',
        coords: [
          [lat - 0.0014, lng - 0.0015],
          [lat + 0.0014, lng - 0.0014],
          [lat + 0.0015, lng + 0.0015],
          [lat - 0.0013, lng + 0.0014]
        ]
      });
    }
    if (depthCm > 50) {
      rings.push({
        level: 'high',
        depthLabel: `Tâm rốn ngập ${depthCm}cm (>50cm)`,
        color: '#ef4444',
        coords: [
          [lat - 0.0007, lng - 0.0008],
          [lat + 0.0007, lng - 0.0007],
          [lat + 0.0008, lng + 0.0008],
          [lat - 0.0007, lng + 0.0007]
        ]
      });
    }
    return rings;
  }

  // Render flood contours + road quality (supports optional routeEdgeFilter for decluttered mobile view)
  function renderIncidents(incidents, routeEdgeFilter) {
    if (!map) return;
    floodLayer.clearLayers();
    roadQualityLayer.clearLayers();
    markersById = {};

    const filterSet = Array.isArray(routeEdgeFilter) ? new Set(routeEdgeFilter) : null;

    incidents.forEach((inc) => {
      if (inc.type === 'flood') {
        const color = getFloodColor(inc.depthCm);
        const contours = inc.contours && inc.contours.length ? inc.contours : buildDynamicContours(inc);

        // Render outer -> mid -> core contour zones (terrain-hugging block polygons)
        contours.forEach((ring) => {
          const fillOp = ring.level === 'high' ? 0.44 : ring.level === 'mid' ? 0.34 : 0.24;
          L.polygon(ring.coords, {
            color: ring.color,
            fillColor: ring.color,
            fillOpacity: fillOp,
            weight: ring.level === 'high' ? 2 : 1.2
          })
            .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
            .addTo(floodLayer);
        });

        // Core depth pin at the deepest flood center
        const icon = L.divIcon({
          className: '',
          html: `<div class="custom-pin" style="width:36px;height:36px;background:${color};color:#fff;font-size:10px;font-family:var(--font-mono);">${inc.depthCm}cm</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const marker = L.marker([inc.lat, inc.lng], { icon })
          .bindPopup(buildPopupHtml(inc), POPUP_OPTS)
          .addTo(floodLayer);

        markersById[inc.id] = marker;
      } else {
        // Road quality / landslide / tree: if filterSet is passed (mobile route-only mode), only show hazards on the route
        if (filterSet && (!inc.edgeId || !filterSet.has(inc.edgeId))) {
          return;
        }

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
    Data.MOVING_SENSORS.forEach((s) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:14px;height:14px;border-radius:50%;background:#2dd4bf;border:2px solid #042f2e;box-shadow:0 0 12px #2dd4bf;"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      L.marker([s.lat, s.lng], { icon })
        .bindPopup(
          `<div class="popup-card"><h4>📡 Cảm biến xe đang chạy</h4><div class="popup-meta"><div><strong>Thiết bị:</strong> ${s.kind}</div><div><strong>Trạng thái:</strong> ${s.status}</div></div></div>`,
          POPUP_OPTS
        )
        .addTo(sensorLayer);
    });
  }

  function renderFamilyMembers() {
    if (!familyLayer) return;
    familyLayer.clearLayers();
    familyMarkersById = {};

    Data.FAMILY_MEMBERS.forEach((m) => {
      const isWarn = m.status === 'warning';
      const ringColor = isWarn ? '#f97316' : '#10b981';
      const icon = L.divIcon({
        className: '',
        html: `<div class="family-pin ${isWarn ? 'warn' : 'safe'}" style="border-color:${ringColor};">${m.avatar}</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const marker = L.marker([m.lat, m.lng], { icon })
        .bindPopup(
          `<div class="popup-card">
            <h4>${m.avatar} ${m.name}</h4>
            <div class="popup-badge-row">
              <span class="verified-tag" style="${isWarn ? 'background:rgba(249,115,22,0.2);color:#fdba74;' : ''}">${isWarn ? '⚠ Gần vùng ngập' : '✓ An toàn'}</span>
              <span class="source-tag">${m.vehicle}</span>
            </div>
            <div class="popup-meta">
              <div><strong>Vị trí:</strong> ${m.street}</div>
              <div><strong>Chi tiết:</strong> ${m.statusText}</div>
              <div><strong>Cập nhật:</strong> ${m.updated}</div>
            </div>
          </div>`,
          POPUP_OPTS
        )
        .addTo(familyLayer);

      familyMarkersById[m.id] = marker;
    });
  }

  function focusFamilyMember(member) {
    if (!map || !member) return;
    if (!map.hasLayer(familyLayer)) map.addLayer(familyLayer);
    const marker = familyMarkersById[member.id];
    map.flyTo([member.lat, member.lng], 15, { duration: 0.45 });
    if (marker) {
      setTimeout(() => marker.openPopup(), 480);
    }
  }

  function setGuestLimitVisible(isGuest) {
    if (!map || !guestLimitLayer) return;
    guestLimitLayer.clearLayers();

    const pos = Data.USER_CURRENT_POS;
    // Current user blue dot always visible
    const userIcon = L.divIcon({
      className: '',
      html: `<div class="user-gps-dot" title="Vị trí của bạn"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    L.marker([pos.lat, pos.lng], { icon: userIcon })
      .bindPopup(`<div class="popup-card"><h4>📍 Vị trí của bạn</h4><div class="popup-meta">${pos.label}</div></div>`, POPUP_OPTS)
      .addTo(guestLimitLayer);

    if (isGuest) {
      L.circle([pos.lat, pos.lng], {
        radius: Data.GUEST_RADIUS_METERS,
        color: '#f59e0b',
        fillColor: '#f59e0b',
        fillOpacity: 0.04,
        weight: 2,
        dashArray: '8 8'
      })
        .bindPopup(
          `<div class="popup-card"><h4>🔒 Giới hạn Chế độ Khách (4.5 km)</h4><div class="popup-meta">Đăng nhập miễn phí để mở khóa cảnh báo &amp; điều hướng toàn TP. Quy Nhơn.</div></div>`,
          POPUP_OPTS
        )
        .addTo(guestLimitLayer);
    }
  }

  function setLayerVisible(layerName, visible) {
    if (!map) return;
    const mapLayers = {
      flood: [floodLayer, seawallLayer],
      road: [roadQualityLayer],
      sensor: [sensorLayer],
      family: [familyLayer]
    };
    const targets = mapLayers[layerName] || [];
    targets.forEach((target) => {
      if (!target) return;
      if (visible && !map.hasLayer(target)) map.addLayer(target);
      else if (!visible && map.hasLayer(target)) map.removeLayer(target);
    });
  }

  function drawRouteComparison(originNode, destNode, comparison) {
    if (!map || !routeLayer) return;
    routeLayer.clearLayers();

    if (!comparison || !comparison.shortest || !comparison.safe) return;

    // 1. Shortest route (Red dashed warning)
    if (comparison.shortest.coords.length >= 2) {
      L.polyline(comparison.shortest.coords, {
        color: '#ef4444',
        weight: 5.5,
        opacity: 0.88,
        dashArray: '10 8'
      })
        .bindPopup(
          `<div class="popup-card"><h4>🔴 Tuyến ngắn nhất (Truyền thống)</h4><div class="popup-meta">Quãng đường: ${comparison.shortest.totalDistKm} km<br/>Nguy cơ: ${comparison.shortest.hazards.join(', ') || 'Thông thoáng'}</div></div>`,
          POPUP_OPTS
        )
        .addTo(routeLayer);
    }

    // 2. SafeRoute (Glowing emerald/teal)
    if (comparison.safe.coords.length >= 2) {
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
        .bindPopup(
          `<div class="popup-card"><h4>🟢 Lộ trình an toàn SafeRoute</h4><div class="popup-meta">Quãng đường: ${comparison.safe.totalDistKm} km · ~${comparison.safe.etaMin} phút<br/>Phù hợp: ${comparison.vehicle.label}</div></div>`,
          POPUP_OPTS
        )
        .addTo(routeLayer);
    }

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
      .bindPopup(`<strong>Điểm xuất phát:</strong> ${originNode.name}`, POPUP_OPTS)
      .addTo(routeLayer);
    L.marker([destNode.lat, destNode.lng], { icon: endIcon })
      .bindPopup(`<strong>Điểm đến:</strong> ${destNode.name}`, POPUP_OPTS)
      .addTo(routeLayer);

    const allPts = [...comparison.shortest.coords, ...comparison.safe.coords];
    if (allPts.length > 0) {
      const panelEl = document.getElementById('floatingRoutingPanel');
      const panelVisible =
        panelEl &&
        window.innerWidth > 900 &&
        panelEl.offsetParent !== null &&
        !panelEl.classList.contains('collapsed');

      map.fitBounds(L.latLngBounds(allPts), {
        paddingTopLeft: panelVisible ? [395, 105] : [60, 105],
        paddingBottomRight: [45, 175],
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
    setGuestLimitVisible,
    focusFamilyMember,
    drawRouteComparison,
    focusIncident,
    enablePickMode,
    disablePickMode
  };
})();
