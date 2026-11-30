/* ==========================================================================
   SAFEROUTE CYBERSHIELD — LEFT SIDEBAR & UNIFIED MAP/ROUTING CONTROLLER
   ========================================================================== */

(function () {
  const Data = window.SafeRouteData;
  const MapCtrl = window.SafeRouteMap;

  // App State — Default screen is Mục 1: 'map-routing'
  let activeSection = 'map-routing'; // 'map-routing' | 'alerts' | 'overview'
  let incidents = [...Data.INITIAL_INCIDENTS];
  let selectedVehicle = 'motorbike';
  let activeFilter = 'all';
  let mapInitialized = false;
  let uploadedPhotoDataUrl = null;
  let lastNewIncidentId = null;

  // Current origin/dest node keys
  let currentOriginId = 'ben_xe_qn';
  let currentDestId = 'benh_vien_bd';

  // Navigation & Shell Elements
  const navSidebar = document.getElementById('navSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const navItems = document.querySelectorAll('.nav-item');
  const viewOverview = document.getElementById('view-overview');
  const viewWorkspace = document.getElementById('view-workspace');
  const navAlertCount = document.getElementById('navAlertCount');

  // Floating Safe Routing Panel Elements (in Mục 1)
  const floatingRoutingPanel = document.getElementById('floatingRoutingPanel');
  const frpHeader = document.getElementById('frpHeader');
  const btnToggleRoutingPanel = document.getElementById('btnToggleRoutingPanel');
  const quyNhonPlacesList = document.getElementById('quyNhonPlaces');
  const inputOrigin = document.getElementById('inputOrigin');
  const inputDestination = document.getElementById('inputDestination');
  const btnPickOriginMap = document.getElementById('btnPickOriginMap');
  const btnPickDestMap = document.getElementById('btnPickDestMap');
  const vehicleBtns = document.querySelectorAll('.vehicle-btn');
  const btnFindRoute = document.getElementById('btnFindRoute');

  const shortestStatusTag = document.getElementById('shortestStatusTag');
  const shortestRouteMetrics = document.getElementById('shortestRouteMetrics');
  const shortestRouteReason = document.getElementById('shortestRouteReason');
  const safeStatusTag = document.getElementById('safeStatusTag');
  const safeRouteMetrics = document.getElementById('safeRouteMetrics');
  const safeRouteReason = document.getElementById('safeRouteReason');

  // Alerts & Layer Elements
  const alertsList = document.getElementById('alertsList');
  const filterChips = document.querySelectorAll('.filter-chip');
  const statFloodCount = document.getElementById('statFloodCount');
  const statRoadCount = document.getElementById('statRoadCount');
  const statVerifiedCount = document.getElementById('statVerifiedCount');

  const chkFloodLayer = document.getElementById('chkFloodLayer');
  const chkRoadLayer = document.getElementById('chkRoadLayer');
  const chkSensorLayer = document.getElementById('chkSensorLayer');
  const toggleFloodLabel = document.getElementById('toggleFloodLabel');
  const toggleRoadLabel = document.getElementById('toggleRoadLabel');
  const toggleSensorLabel = document.getElementById('toggleSensorLabel');
  const floodLegendBox = document.getElementById('floodLegendBox');
  const roadLegendBox = document.getElementById('roadLegendBox');

  // Direct Report Form Elements (in Mục 2)
  const reportForm = document.getElementById('reportForm');
  const btnToggleDirectForm = document.getElementById('btnToggleDirectForm');
  const repType = document.getElementById('repType');
  const repLocationName = document.getElementById('repLocationName');
  const repDepthGroup = document.getElementById('repDepthGroup');
  const repDepthRange = document.getElementById('repDepthRange');
  const repDepthReadout = document.getElementById('repDepthReadout');
  const repSeverityGroup = document.getElementById('repSeverityGroup');
  const repSeveritySelect = document.getElementById('repSeveritySelect');
  const repLat = document.getElementById('repLat');
  const repLng = document.getElementById('repLng');
  const repNote = document.getElementById('repNote');
  const repPhotoInput = document.getElementById('repPhotoInput');
  const uploadZone = document.getElementById('uploadZone');
  const uploadPlaceholder = document.getElementById('uploadPlaceholder');
  const uploadPreviewWrap = document.getElementById('uploadPreviewWrap');
  const uploadPreviewImg = document.getElementById('uploadPreviewImg');
  const uploadFileName = document.getElementById('uploadFileName');
  const aiVerifyBox = document.getElementById('aiVerifyBox');
  const btnSubmitReport = document.getElementById('btnSubmitReport');
  const mapPickBanner = document.getElementById('mapPickBanner');
  const mapPickBannerText = document.getElementById('mapPickBannerText');

  // ==================== SIDEBAR NAVIGATION & VIEW SWITCHING ====================
  function openMobileDrawer() {
    navSidebar.classList.add('mobile-open');
    sidebarBackdrop.classList.remove('hidden');
  }

  function closeMobileDrawer() {
    navSidebar.classList.remove('mobile-open');
    sidebarBackdrop.classList.add('hidden');
  }

  function ensureMapReady() {
    if (!mapInitialized) {
      MapCtrl.initMap();
      MapCtrl.renderIncidents(incidents);
      mapInitialized = true;
      handleComputeRoute();
    } else {
      MapCtrl.invalidateSize();
    }
  }

  function switchSection(section) {
    activeSection = section;

    navItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.section === section);
    });

    if (section === 'overview') {
      viewOverview.classList.add('active');
      viewWorkspace.classList.remove('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      viewOverview.classList.remove('active');
      viewWorkspace.classList.add('active');
      viewWorkspace.dataset.mode = section; // 'map-routing' | 'alerts'
      ensureMapReady();
    }

    closeMobileDrawer();
  }

  navItems.forEach((item) => {
    item.addEventListener('click', () => switchSection(item.dataset.section));
  });

  // Brand & Overview CTAs
  document.getElementById('brandLogo').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('mobileBrandBtn').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('btnHeroOpenMap').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('btnHeroOpenAlerts').addEventListener('click', () => switchSection('alerts'));
  document.getElementById('btnBottomOpenMap').addEventListener('click', () => switchSection('map-routing'));

  document.getElementById('btnSidebarQuickReport').addEventListener('click', () => {
    switchSection('alerts');
    reportForm.classList.remove('hidden');
    btnToggleDirectForm.textContent = 'Thu gọn';
    repLocationName.focus();
  });

  // Desktop Sidebar Collapse / Expand
  document.getElementById('btnSidebarCollapse').addEventListener('click', () => {
    navSidebar.classList.toggle('collapsed');
    if (mapInitialized) {
      setTimeout(() => MapCtrl.invalidateSize(), 260);
    }
  });

  // Mobile Drawer Open / Close
  document.getElementById('btnMobileMenuOpen').addEventListener('click', openMobileDrawer);
  sidebarBackdrop.addEventListener('click', closeMobileDrawer);

  // ==================== FLOATING ROUTING PANEL (MỤC 1) ====================
  function toggleRoutingPanel(forceState) {
    if (typeof forceState === 'boolean') {
      floatingRoutingPanel.classList.toggle('collapsed', forceState);
    } else {
      floatingRoutingPanel.classList.toggle('collapsed');
    }
  }

  frpHeader.addEventListener('click', (e) => {
    if (e.target.closest('#btnToggleRoutingPanel')) return;
    toggleRoutingPanel();
  });
  btnToggleRoutingPanel.addEventListener('click', () => toggleRoutingPanel());

  function populatePlaceOptions() {
    quyNhonPlacesList.innerHTML = '';
    Object.values(Data.ROAD_NODES).forEach((node) => {
      const opt = document.createElement('option');
      opt.value = node.name;
      quyNhonPlacesList.appendChild(opt);
    });

    // Default demo route in Quy Nhơn: Bến xe Quy Nhơn -> BVĐK tỉnh Bình Định
    currentOriginId = 'ben_xe_qn';
    currentDestId = 'benh_vien_bd';
    inputOrigin.value = Data.ROAD_NODES[currentOriginId].name;
    inputDestination.value = Data.ROAD_NODES[currentDestId].name;
  }

  // Select text on focus so user can easily type or see all datalist places
  [inputOrigin, inputDestination].forEach((inp) => {
    inp.addEventListener('focus', () => inp.select());
  });

  function resolveInputsAndCompute(showWarning) {
    const resolvedOrigin = Data.resolvePlaceInput(inputOrigin.value);
    const resolvedDest = Data.resolvePlaceInput(inputDestination.value);

    if (resolvedOrigin) currentOriginId = resolvedOrigin;
    if (resolvedDest) currentDestId = resolvedDest;

    if (showWarning && (!resolvedOrigin || !resolvedDest)) {
      showToast('Chưa nhận diện được địa điểm tại Quy Nhơn — vui lòng chọn từ gợi ý hoặc chạm 📍 lên bản đồ.');
      return;
    }
    handleComputeRoute();
  }

  inputOrigin.addEventListener('change', () => resolveInputsAndCompute(false));
  inputDestination.addEventListener('change', () => resolveInputsAndCompute(false));

  // Tap map to pick Origin or Destination
  function startRouteMapPick(target) {
    ensureMapReady();
    btnPickOriginMap.classList.toggle('picking', target === 'origin');
    btnPickDestMap.classList.toggle('picking', target === 'dest');
    mapPickBannerText.textContent =
      target === 'origin'
        ? '📍 Chạm vào bản đồ TP. Quy Nhơn để chọn ĐIỂM XUẤT PHÁT'
        : '📍 Chạm vào bản đồ TP. Quy Nhơn để chọn ĐIỂM ĐẾN';
    mapPickBanner.classList.remove('hidden');

    MapCtrl.enablePickMode((lat, lng) => {
      mapPickBanner.classList.add('hidden');
      btnPickOriginMap.classList.remove('picking');
      btnPickDestMap.classList.remove('picking');

      const nearest = Data.findNearestNode(lat, lng);
      if (target === 'origin') {
        currentOriginId = nearest.id;
        inputOrigin.value = `${nearest.node.name}`;
      } else {
        currentDestId = nearest.id;
        inputDestination.value = `${nearest.node.name}`;
      }
      handleComputeRoute();
      showToast(`Đã chọn ${target === 'origin' ? 'điểm xuất phát' : 'điểm đến'}: ${nearest.node.name}`);
    });
  }

  btnPickOriginMap.addEventListener('click', () => startRouteMapPick('origin'));
  btnPickDestMap.addEventListener('click', () => startRouteMapPick('dest'));

  function handleComputeRoute() {
    if (currentOriginId === currentDestId) {
      showToast('Vui lòng chọn điểm xuất phát và điểm đến khác nhau.');
      return;
    }

    const result = Data.computeRouteComparison(currentOriginId, currentDestId, selectedVehicle, incidents);
    if (!result || !result.shortest || !result.safe) return;

    const { shortest, safe, vehicle } = result;

    shortestRouteMetrics.textContent = `${shortest.totalDistKm} km · ~${shortest.etaMin} phút`;
    if (shortest.blockedCount > 0 || shortest.hazards.length > 0) {
      shortestStatusTag.textContent = shortest.blockedCount > 0 ? 'Cảnh báo đỏ' : 'Rủi ro nhẹ';
      shortestStatusTag.className = 'route-tag danger';
      shortestRouteReason.textContent = `Nguy cơ: ${shortest.hazards.slice(0, 2).join(' + ')} (Vượt ngưỡng ${vehicle.label})`;
    } else {
      shortestStatusTag.textContent = 'Không có sự cố';
      shortestStatusTag.className = 'route-tag safe';
      shortestRouteReason.textContent = 'Tuyến ngắn nhất hiện chưa ghi nhận điểm ngập sâu hay sạt lở.';
    }

    safeRouteMetrics.textContent = `${safe.totalDistKm} km · ~${safe.etaMin} phút`;
    if (safe.blockedCount === 0) {
      safeStatusTag.textContent = 'An toàn tối ưu';
      safeStatusTag.className = 'route-tag safe';
      safeRouteReason.textContent =
        safe.maxDepth > 0
          ? `SafeRoute đã né điểm nguy hiểm. Mực nước tối đa gặp phải: ${safe.maxDepth}cm (Trong ngưỡng ≤ ${vehicle.maxDepthCm}cm).`
          : `Lộ trình khô ráo 100%, không gặp sạt lở hay cây đổ cho ${vehicle.label}.`;
    } else {
      safeStatusTag.textContent = 'Hạn chế nghiêm trọng';
      safeStatusTag.className = 'route-tag danger';
      safeRouteReason.textContent = 'Tất cả tuyến tiếp cận đều có sự cố nặng, cần lực lượng cứu hộ chuyên dụng hỗ trợ.';
    }

    if (mapInitialized) {
      MapCtrl.drawRouteComparison(
        Data.ROAD_NODES[currentOriginId],
        Data.ROAD_NODES[currentDestId],
        result
      );
    }
  }

  vehicleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      vehicleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedVehicle = btn.dataset.vehicle;
      handleComputeRoute();
    });
  });

  btnFindRoute.addEventListener('click', () => resolveInputsAndCompute(true));

  // ==================== LAYER TOGGLES ====================
  function syncLayerControls() {
    const showFlood = chkFloodLayer.checked;
    const showRoad = chkRoadLayer.checked;
    const showSensor = chkSensorLayer.checked;

    toggleFloodLabel.classList.toggle('active', showFlood);
    toggleRoadLabel.classList.toggle('active', showRoad);
    toggleSensorLabel.classList.toggle('active', showSensor);

    floodLegendBox.classList.toggle('hidden', !showFlood);
    roadLegendBox.classList.toggle('hidden', !showRoad);

    MapCtrl.setLayerVisible('flood', showFlood);
    MapCtrl.setLayerVisible('road', showRoad);
    MapCtrl.setLayerVisible('sensor', showSensor);
  }

  chkFloodLayer.addEventListener('change', syncLayerControls);
  chkRoadLayer.addEventListener('change', syncLayerControls);
  chkSensorLayer.addEventListener('change', syncLayerControls);

  document.getElementById('btnResetMapView').addEventListener('click', () => {
    MapCtrl.resetView();
  });

  // ==================== ALERTS FEED & STATS (MỤC 2) ====================
  function updateStats() {
    const floodCount = incidents.filter((i) => i.type === 'flood').length;
    const roadCount = incidents.filter((i) => i.type !== 'flood').length;
    const verifiedCount = incidents.filter((i) => i.verified).length;

    statFloodCount.textContent = floodCount;
    statRoadCount.textContent = roadCount;
    statVerifiedCount.textContent = verifiedCount;
    if (navAlertCount) navAlertCount.textContent = incidents.length;
  }

  function getDepthBadgeClass(depthCm) {
    if (depthCm > 80) return 'depth-crit';
    if (depthCm > 40) return 'depth-high';
    if (depthCm > 20) return 'depth-med';
    return 'depth-low';
  }

  function getRoadTypeLabel(type) {
    if (type === 'landslide') return '⛰️ Sạt lở đất';
    if (type === 'tree') return '🌳 Cây đổ';
    return '🕳️ Ổ gà / Sụt lún';
  }

  function renderAlertsList() {
    const filtered = incidents.filter((inc) => {
      if (activeFilter === 'flood') return inc.type === 'flood';
      if (activeFilter === 'road') return inc.type !== 'flood';
      return true;
    });

    alertsList.innerHTML = '';

    filtered.forEach((inc) => {
      const card = document.createElement('div');
      card.className = 'alert-item' + (inc.id === lastNewIncidentId ? ' is-new' : '');

      const badgeHtml =
        inc.type === 'flood'
          ? `<span class="alert-depth-badge ${getDepthBadgeClass(inc.depthCm)}">Ngập ${inc.depthCm} cm</span>`
          : `<span class="alert-depth-badge road-badge">${getRoadTypeLabel(inc.type)}</span>`;

      card.innerHTML = `
        <div class="alert-top">
          <span class="alert-title">${inc.title}</span>
          ${badgeHtml}
        </div>
        <div class="alert-meta">
          <span class="source-tag">${inc.source}</span>
          <span class="verified-tag">✓ Đã AI xác thực (${inc.confidence}%)</span>
          <span>· ${inc.timeLabel}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        ensureMapReady();
        MapCtrl.focusIncident(inc);
        if (window.innerWidth <= 900) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });

      alertsList.appendChild(card);
    });
  }

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeFilter = chip.dataset.filter;
      renderAlertsList();
    });
  });

  // ==================== DIRECT FIELD REPORT FORM (MỤC 2) ====================
  btnToggleDirectForm.addEventListener('click', () => {
    const collapsed = reportForm.classList.toggle('hidden');
    btnToggleDirectForm.textContent = collapsed ? 'Mở form' : 'Thu gọn';
  });

  function updateDepthReadout() {
    const val = Number(repDepthRange.value);
    let desc = 'Ngập nhẹ';
    if (val > 80) desc = 'Cực kỳ nguy hiểm — Cấm mọi xe thường';
    else if (val > 40) desc = 'Nguy hiểm xe máy & ô tô';
    else if (val > 20) desc = 'Nguy cơ chết máy xe gầm thấp';
    repDepthReadout.textContent = `${val} cm — ${desc}`;
  }

  repDepthRange.addEventListener('input', updateDepthReadout);

  repType.addEventListener('change', () => {
    const isFlood = repType.value === 'flood';
    repDepthGroup.classList.toggle('hidden', !isFlood);
    repSeverityGroup.classList.toggle('hidden', isFlood);
  });

  // Quick coordinate presets (Quy Nhơn)
  document.querySelectorAll('.quick-coord-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      repLat.value = btn.dataset.lat;
      repLng.value = btn.dataset.lng;
      if (!repLocationName.value.trim()) {
        repLocationName.value = btn.dataset.name;
      }
    });
  });

  // Pick coordinate directly on Leaflet map for incident report
  document.getElementById('btnPickOnMap').addEventListener('click', () => {
    ensureMapReady();
    mapPickBannerText.textContent = '📍 Nhấp vào một vị trí bất kỳ trên bản đồ để lấy tọa độ báo cáo sự cố';
    mapPickBanner.classList.remove('hidden');
    if (window.innerWidth <= 900) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    MapCtrl.enablePickMode((lat, lng) => {
      mapPickBanner.classList.add('hidden');
      repLat.value = lat;
      repLng.value = lng;
      const nearest = Data.findNearestEdge(lat, lng);
      if (nearest && nearest.edge && !repLocationName.value.trim()) {
        repLocationName.value = nearest.edge.street;
      }
      showToast(`Đã chọn tọa độ: ${lat}, ${lng}`);
    });
  });

  document.getElementById('btnCancelPickMap').addEventListener('click', () => {
    MapCtrl.disablePickMode();
    mapPickBanner.classList.add('hidden');
    btnPickOriginMap.classList.remove('picking');
    btnPickDestMap.classList.remove('picking');
  });

  // Photo Upload & Sample Photo
  uploadZone.addEventListener('click', () => repPhotoInput.click());
  repPhotoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      uploadedPhotoDataUrl = ev.target.result;
      uploadPreviewImg.src = uploadedPhotoDataUrl;
      uploadFileName.textContent = file.name;
      uploadPlaceholder.classList.add('hidden');
      uploadPreviewWrap.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btnUseSamplePhoto').addEventListener('click', () => {
    const typeKey = repType.value;
    uploadedPhotoDataUrl = Data.SAMPLE_PHOTOS[typeKey] || Data.SAMPLE_PHOTOS.flood;
    uploadPreviewImg.src = uploadedPhotoDataUrl;
    uploadFileName.textContent = `hien-truong-${typeKey}-gps.jpg`;
    uploadPlaceholder.classList.add('hidden');
    uploadPreviewWrap.classList.remove('hidden');
  });

  // Submit Report -> AI Verification Simulation -> Live Map & Route Update
  reportForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = repType.value;
    const locationName = repLocationName.value.trim();
    const lat = parseFloat(repLat.value);
    const lng = parseFloat(repLng.value);
    const note = repNote.value.trim();

    if (!locationName || Number.isNaN(lat) || Number.isNaN(lng)) {
      showToast('Vui lòng nhập đầy đủ tên tuyến đường và tọa độ hợp lệ.');
      return;
    }

    aiVerifyBox.classList.remove('hidden');
    btnSubmitReport.disabled = true;

    setTimeout(() => {
      const nearest = Data.findNearestEdge(lat, lng);
      const attachedEdgeId = nearest && nearest.distanceKm <= 1.5 ? nearest.edge.id : null;
      const isFlood = type === 'flood';
      const depthCm = isFlood ? Number(repDepthRange.value) : null;
      const severity = isFlood
        ? depthCm > 80
          ? 'critical'
          : depthCm > 40
            ? 'high'
            : depthCm > 20
              ? 'medium'
              : 'low'
        : repSeveritySelect.value;

      const titlePrefix = isFlood
        ? `Ngập ${depthCm}cm tại `
        : type === 'landslide'
          ? 'Sạt lở đất tại '
          : type === 'tree'
            ? 'Cây đổ chắn đường tại '
            : 'Ổ gà / Sụt lún tại ';

      const newId = 'inc_user_' + Date.now();
      const newIncident = {
        id: newId,
        layer: isFlood ? 'flood' : 'road',
        type,
        title: titlePrefix + locationName,
        locationName,
        lat,
        lng,
        edgeId: attachedEdgeId,
        depthCm,
        severity,
        source: 'Người dân báo cáo (Crowdsourcing)',
        verified: true,
        confidence: 96,
        timeLabel: 'Vừa xong',
        note: note || 'Cảnh báo vừa được người dân gửi kèm ảnh hiện trường và xác thực bởi AI.',
        photo: uploadedPhotoDataUrl || Data.SAMPLE_PHOTOS[type],
        polyCoords: [
          [lat - 0.0018, lng - 0.0018],
          [lat + 0.0018, lng + 0.0018]
        ]
      };

      incidents.unshift(newIncident);
      lastNewIncidentId = newId;

      if (isFlood && !chkFloodLayer.checked) {
        chkFloodLayer.checked = true;
      } else if (!isFlood && !chkRoadLayer.checked) {
        chkRoadLayer.checked = true;
      }
      syncLayerControls();

      updateStats();
      renderAlertsList();
      MapCtrl.renderIncidents(incidents);
      handleComputeRoute();

      aiVerifyBox.classList.add('hidden');
      btnSubmitReport.disabled = false;
      reportForm.reset();
      repLat.value = '13.7675';
      repLng.value = '109.2268';
      updateDepthReadout();
      uploadedPhotoDataUrl = null;
      uploadPlaceholder.classList.remove('hidden');
      uploadPreviewWrap.classList.add('hidden');

      MapCtrl.focusIncident(newIncident);
      showToast('✓ AI đã xác thực báo cáo & cập nhật bản đồ + lộ trình an toàn!');
    }, 1000);
  });

  // ==================== TOAST HELPER ====================
  function showToast(msg) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s ease';
      setTimeout(() => el.remove(), 300);
    }, 3600);
  }

  // Subtle live sensor counter ticker
  setInterval(() => {
    const el = document.getElementById('headerActiveSensors');
    if (!el) return;
    const base = 1284;
    const jitter = Math.floor(Math.random() * 19) - 9;
    el.textContent = (base + jitter).toLocaleString('en-US');
  }, 4500);

  // ==================== INITIALIZATION (DEFAULT: MỤC 1 MAP + ROUTING) ====================
  populatePlaceOptions();
  updateStats();
  renderAlertsList();
  updateDepthReadout();
  switchSection('map-routing');
})();
