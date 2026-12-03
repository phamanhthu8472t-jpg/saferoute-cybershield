/* ==========================================================================
   SAFEROUTE CYBERSHIELD — UNIFIED APP CONTROLLER
   (AI Assistant, Voice vi-VN, Family Tracking, 4.5km Guest Limit & Mobile UX)
   ========================================================================== */

(function () {
  const Data = window.SafeRouteData;
  const MapCtrl = window.SafeRouteMap;

  const isMobileInit = window.innerWidth <= 900;

  // App State
  let activeSection = 'map-routing';
  let incidents = [...Data.INITIAL_INCIDENTS];
  let selectedVehicle = 'motorbike';
  let activeFilter = 'all';
  let mapInitialized = false;
  let uploadedPhotoDataUrl = null;
  let lastNewIncidentId = null;

  let isLoggedIn = false;
  let userDisplayName = '';
  let familyVisible = false;
  let voiceEnabled = false;
  let lastRouteResult = null;
  let activeRouteEdgeIds = [];
  let hasUserSelectedRoute = !isMobileInit; // On mobile, keep road hazards hidden until user chooses a route

  // Default origin/dest in Quy Nhơn
  let currentOriginId = 'cho_lon';
  let currentDestId = 'nguyen_tat_thanh';

  // Navigation & Shell Elements
  const navSidebar = document.getElementById('navSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const navItems = document.querySelectorAll('.nav-item');
  const viewOverview = document.getElementById('view-overview');
  const viewWorkspace = document.getElementById('view-workspace');
  const navAlertCount = document.getElementById('navAlertCount');
  const mobileRouteBar = document.getElementById('mobileRouteBar');

  // Floating Routing & AI Elements
  const floatingRoutingPanel = document.getElementById('floatingRoutingPanel');
  const frpHeader = document.getElementById('frpHeader');
  const btnToggleRoutingPanel = document.getElementById('btnToggleRoutingPanel');
  const quyNhonPlacesList = document.getElementById('quyNhonPlaces');
  const inputOrigin = document.getElementById('inputOrigin');
  const inputDestination = document.getElementById('inputDestination');
  const mobInputOrigin = document.getElementById('mobInputOrigin');
  const mobInputDestination = document.getElementById('mobInputDestination');
  const btnPickOriginMap = document.getElementById('btnPickOriginMap');
  const btnPickDestMap = document.getElementById('btnPickDestMap');
  const vehicleBtns = document.querySelectorAll('.vehicle-btn');
  const btnFindRoute = document.getElementById('btnFindRoute');
  const btnMobFindRoute = document.getElementById('btnMobFindRoute');
  const btnMobTogglePanel = document.getElementById('btnMobTogglePanel');

  // AI Command Elements
  const aiCommandInput = document.getElementById('aiCommandInput');
  const btnAiMic = document.getElementById('btnAiMic');
  const btnAiSend = document.getElementById('btnAiSend');
  const btnAiSample = document.getElementById('btnAiSample');

  // Route Cards
  const shortestStatusTag = document.getElementById('shortestStatusTag');
  const shortestRouteMetrics = document.getElementById('shortestRouteMetrics');
  const shortestRouteReason = document.getElementById('shortestRouteReason');
  const safeStatusTag = document.getElementById('safeStatusTag');
  const safeRouteMetrics = document.getElementById('safeRouteMetrics');
  const safeRouteReason = document.getElementById('safeRouteReason');

  // Product Feature Elements: Auth, Family, Voice, Legend Toggle
  const btnAuthModal = document.getElementById('btnAuthModal');
  const btnMobAuth = document.getElementById('btnMobAuth');
  const btnSideAuth = document.getElementById('btnSideAuth');
  const sideAuthState = document.getElementById('sideAuthState');
  const btnGuestUnlock = document.getElementById('btnGuestUnlock');
  const guestBanner = document.getElementById('guestBanner');
  const authModal = document.getElementById('authModal');
  const authTabs = document.querySelectorAll('.auth-tab');
  const authNameGroup = document.getElementById('authNameGroup');
  const btnAuthSubmit = document.getElementById('btnAuthSubmit');
  const authForm = document.getElementById('authForm');

  const btnToggleFamily = document.getElementById('btnToggleFamily');
  const btnSideFamily = document.getElementById('btnSideFamily');
  const sideFamilyState = document.getElementById('sideFamilyState');
  const familyPanel = document.getElementById('familyPanel');
  const familyList = document.getElementById('familyList');

  const btnToggleVoice = document.getElementById('btnToggleVoice');
  const btnMobVoice = document.getElementById('btnMobVoice');
  const btnMobMic = document.getElementById('btnMobMic');
  const btnSideVoice = document.getElementById('btnSideVoice');
  const sideVoiceState = document.getElementById('sideVoiceState');
  const btnStartVoiceNav = document.getElementById('btnStartVoiceNav');

  const mapLegendsDock = document.getElementById('mapLegendsDock');
  const btnToggleLegend = document.getElementById('btnToggleLegend');
  const btnCloseLegend = document.getElementById('btnCloseLegend');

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
      mapInitialized = true;
      MapCtrl.setGuestLimitVisible(!isLoggedIn);
      handleComputeRoute(false);
    } else {
      MapCtrl.invalidateSize();
    }
  }

  function switchSection(section) {
    activeSection = section;

    navItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.section === section);
    });

    if (mobileRouteBar) {
      mobileRouteBar.classList.toggle('hidden-mode', section !== 'map-routing');
    }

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

  document.getElementById('brandLogo').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('mobileBrandBtn').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('btnHeroOpenMap').addEventListener('click', () => switchSection('map-routing'));
  document.getElementById('btnHeroOpenAlerts').addEventListener('click', () => switchSection('alerts'));
  document.getElementById('btnBottomOpenMap').addEventListener('click', () => switchSection('map-routing'));

  document.getElementById('btnB2bBadge').addEventListener('click', () => {
    switchSection('overview');
    setTimeout(() => {
      const b2b = document.getElementById('b2b-section');
      if (b2b) b2b.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  });

  document.getElementById('btnSidebarQuickReport').addEventListener('click', () => {
    switchSection('alerts');
    reportForm.classList.remove('hidden');
    btnToggleDirectForm.textContent = 'Thu gọn';
    repLocationName.focus();
  });

  document.getElementById('btnSidebarCollapse').addEventListener('click', () => {
    navSidebar.classList.toggle('collapsed');
    if (mapInitialized) {
      setTimeout(() => MapCtrl.invalidateSize(), 260);
    }
  });

  document.getElementById('btnMobileMenuOpen').addEventListener('click', openMobileDrawer);
  sidebarBackdrop.addEventListener('click', closeMobileDrawer);

  // ==================== MOBILE FULL-SCREEN & ROUTING PANEL TOGGLE ====================
  function setMobilePanelVisible(visible) {
    floatingRoutingPanel.classList.toggle('mobile-hidden', !visible);
    if (btnMobTogglePanel) {
      btnMobTogglePanel.textContent = visible ? 'Ẩn bảng' : 'Bảng';
    }
  }

  if (isMobileInit) {
    // On mobile, start with floating panel hidden so the map is full-screen!
    setMobilePanelVisible(false);
    // On mobile, hide full road quality layer by default; only show route-level hazards after routing
    chkRoadLayer.checked = false;
  } else {
    chkRoadLayer.checked = true;
  }

  function toggleRoutingPanel() {
    if (window.innerWidth <= 900) {
      const isHidden = floatingRoutingPanel.classList.contains('mobile-hidden');
      setMobilePanelVisible(isHidden);
    } else {
      floatingRoutingPanel.classList.toggle('collapsed');
    }
  }

  frpHeader.addEventListener('click', (e) => {
    if (e.target.closest('#btnToggleRoutingPanel')) return;
    toggleRoutingPanel();
  });
  btnToggleRoutingPanel.addEventListener('click', toggleRoutingPanel);
  btnMobTogglePanel.addEventListener('click', () => {
    const isHidden = floatingRoutingPanel.classList.contains('mobile-hidden');
    setMobilePanelVisible(isHidden);
  });

  // ==================== PLACE INPUTS & SAFE ROUTING ====================
  function syncPlaceInputsText() {
    const origName = Data.ROAD_NODES[currentOriginId].name;
    const destName = Data.ROAD_NODES[currentDestId].name;
    inputOrigin.value = origName;
    inputDestination.value = destName;
    if (mobInputOrigin) mobInputOrigin.value = origName;
    if (mobInputDestination) mobInputDestination.value = destName;
  }

  function populatePlaceOptions() {
    quyNhonPlacesList.innerHTML = '';
    Object.values(Data.ROAD_NODES).forEach((node) => {
      const opt = document.createElement('option');
      opt.value = node.name;
      quyNhonPlacesList.appendChild(opt);
    });
    currentOriginId = 'cho_lon';
    currentDestId = 'nguyen_tat_thanh';
    syncPlaceInputsText();
  }

  [inputOrigin, inputDestination, mobInputOrigin, mobInputDestination].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener('focus', () => inp.select());
  });

  function isWithinGuestRadius(nodeId) {
    if (isLoggedIn) return true;
    const node = Data.ROAD_NODES[nodeId];
    if (!node) return true;
    const dKm = Data.haversineKm(
      Data.USER_CURRENT_POS.lat,
      Data.USER_CURRENT_POS.lng,
      node.lat,
      node.lng
    );
    return dKm <= Data.GUEST_RADIUS_METERS / 1000;
  }

  function resolveInputsAndCompute(fromMobileBar, showWarning) {
    const oVal = fromMobileBar ? mobInputOrigin.value : inputOrigin.value;
    const dVal = fromMobileBar ? mobInputDestination.value : inputDestination.value;

    const resolvedOrigin = Data.resolvePlaceInput(oVal);
    const resolvedDest = Data.resolvePlaceInput(dVal);

    if (resolvedOrigin) currentOriginId = resolvedOrigin;
    if (resolvedDest) currentDestId = resolvedDest;

    if (showWarning && (!resolvedOrigin || !resolvedDest)) {
      showToast('Chưa nhận diện được địa điểm tại Quy Nhơn — vui lòng chọn từ gợi ý hoặc chạm 📍 lên bản đồ.');
      return;
    }
    syncPlaceInputsText();
    handleComputeRoute(true, true);
  }

  inputOrigin.addEventListener('change', () => resolveInputsAndCompute(false, false));
  inputDestination.addEventListener('change', () => resolveInputsAndCompute(false, false));
  if (mobInputOrigin) {
    mobInputOrigin.addEventListener('change', () => resolveInputsAndCompute(true, false));
  }
  if (mobInputDestination) {
    mobInputDestination.addEventListener('change', () => resolveInputsAndCompute(true, false));
  }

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
      if (target === 'origin') currentOriginId = nearest.id;
      else currentDestId = nearest.id;

      syncPlaceInputsText();
      handleComputeRoute(true);
      showToast(`Đã chọn ${target === 'origin' ? 'điểm đi' : 'điểm đến'}: ${nearest.node.name}`);
    });
  }

  btnPickOriginMap.addEventListener('click', () => startRouteMapPick('origin'));
  btnPickDestMap.addEventListener('click', () => startRouteMapPick('dest'));

  // Smart Incident Layer Sync (handles Mobile Route-Only decluttering automatically!)
  function syncLayerControls() {
    const showFlood = chkFloodLayer.checked;
    const showRoadAll = chkRoadLayer.checked;
    const showSensor = chkSensorLayer.checked;

    toggleFloodLabel.classList.toggle('active', showFlood);
    toggleRoadLabel.classList.toggle('active', showRoadAll);
    toggleSensorLabel.classList.toggle('active', showSensor);

    floodLegendBox.classList.toggle('hidden', !showFlood);

    if (mapInitialized) {
      if (showRoadAll) {
        // User explicitly toggled full Road Quality layer ON
        MapCtrl.renderIncidents(incidents, null);
        MapCtrl.setLayerVisible('road', true);
        roadLegendBox.classList.remove('hidden');
      } else if (hasUserSelectedRoute && activeRouteEdgeIds.length > 0) {
        // Mobile decluttered mode: show ONLY road hazards along the user's selected route!
        MapCtrl.renderIncidents(incidents, activeRouteEdgeIds);
        const hasHazardsOnRoute = incidents.some(
          (i) => i.type !== 'flood' && i.edgeId && activeRouteEdgeIds.includes(i.edgeId)
        );
        MapCtrl.setLayerVisible('road', hasHazardsOnRoute);
        roadLegendBox.classList.toggle('hidden', !hasHazardsOnRoute);
      } else {
        MapCtrl.renderIncidents(incidents, []);
        MapCtrl.setLayerVisible('road', false);
        roadLegendBox.classList.add('hidden');
      }

      MapCtrl.setLayerVisible('flood', showFlood);
      MapCtrl.setLayerVisible('sensor', showSensor);
      MapCtrl.setLayerVisible('family', familyVisible);
    }
  }

  function handleComputeRoute(isUserAction, skipVoice) {
    if (isUserAction) {
      hasUserSelectedRoute = true;
    }
    if (currentOriginId === currentDestId) {
      showToast('Vui lòng chọn điểm xuất phát và điểm đến khác nhau.');
      return;
    }

    // Enforce 4.5km Guest Radius Limit when not logged in
    if (!isWithinGuestRadius(currentOriginId) || !isWithinGuestRadius(currentDestId)) {
      showToast('🔒 Điểm này nằm ngoài bán kính 4.5 km của Chế độ Khách. Đăng nhập miễn phí để mở khóa toàn TP. Quy Nhơn!');
      openAuthModal();
      return;
    }

    const result = Data.computeRouteComparison(currentOriginId, currentDestId, selectedVehicle, incidents);
    if (!result || !result.shortest || !result.safe) return;

    lastRouteResult = result;
    const { shortest, safe, vehicle } = result;

    // Collect edge IDs along both routes so mobile route-only road warnings appear automatically
    activeRouteEdgeIds = [...new Set([...(shortest.edgeIds || []), ...(safe.edgeIds || [])])];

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
          ? `SafeRoute đã né rốn ngập. Mực nước tối đa gặp phải: ${safe.maxDepth}cm (Trong ngưỡng ≤ ${vehicle.maxDepthCm}cm).`
          : `Lộ trình khô ráo 100%, không gặp sạt lở hay cây đổ cho ${vehicle.label}.`;
    } else {
      safeStatusTag.textContent = 'Hạn chế nghiêm trọng';
      safeStatusTag.className = 'route-tag danger';
      safeRouteReason.textContent = 'Tất cả tuyến tiếp cận đều có sự cố nặng, cần lực lượng cứu hộ hỗ trợ.';
    }

    if (mapInitialized) {
      syncLayerControls();
      MapCtrl.drawRouteComparison(
        Data.ROAD_NODES[currentOriginId],
        Data.ROAD_NODES[currentDestId],
        result
      );
    }

    if (isUserAction) {
      // Auto-show legend when user selects/computes a route
      setLegendVisible(true);
      if (voiceEnabled && !skipVoice) {
        speakCurrentRoute();
      }
    }
  }

  vehicleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      vehicleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedVehicle = btn.dataset.vehicle;
      handleComputeRoute(true);
    });
  });

  btnFindRoute.addEventListener('click', () => resolveInputsAndCompute(false, true));
  btnMobFindRoute.addEventListener('click', () => {
    resolveInputsAndCompute(true, true);
    setMobilePanelVisible(true);
  });

  chkFloodLayer.addEventListener('change', syncLayerControls);
  chkRoadLayer.addEventListener('change', syncLayerControls);
  chkSensorLayer.addEventListener('change', syncLayerControls);

  document.getElementById('btnResetMapView').addEventListener('click', () => MapCtrl.resetView());

  // ==================== VOICE NAVIGATION & BACKGROUND MODE (Web Speech API) ====================
  function speakVietnamese(text) {
    showToast(`🔊 ${text}`);
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'vi-VN';
        utter.rate = 1.02;
        window.speechSynthesis.speak(utter);
      } catch (_) {
        // Toast fallback already shown
      }
    }
  }

  function speakCurrentRoute() {
    if (!lastRouteResult || !lastRouteResult.safe) return;
    const { safe, shortest, vehicle } = lastRouteResult;
    const orig = Data.ROAD_NODES[currentOriginId].name.split('(')[0].trim();
    const dest = Data.ROAD_NODES[currentDestId].name.split('(')[0].trim();
    const firstStreets = safe.streetNames.slice(0, 3).join(', đi tiếp qua ');
    const warnText =
      shortest.hazards.length > 0
        ? `Hệ thống đã né cảnh báo ${shortest.hazards[0]}.`
        : 'Tuyến đường đang thông thoáng.';
    const msg = `Bắt đầu dẫn đường an toàn cho ${vehicle.label} từ ${orig} đến ${dest}. Quãng đường ${safe.totalDistKm} kilômét, dự kiến ${safe.etaMin} phút. Lộ trình đi qua ${firstStreets}. ${warnText}`;
    speakVietnamese(msg);
  }

  function setLegendVisible(visible) {
    if (!mapLegendsDock || !btnToggleLegend) return;
    mapLegendsDock.classList.toggle('hidden', !visible);
    btnToggleLegend.classList.toggle('hidden', visible);
  }

  btnToggleLegend.addEventListener('click', () => setLegendVisible(true));
  btnCloseLegend.addEventListener('click', () => setLegendVisible(false));

  function toggleVoiceMode() {
    voiceEnabled = !voiceEnabled;
    btnToggleVoice.classList.toggle('active', voiceEnabled);
    if (btnMobVoice) btnMobVoice.classList.toggle('active', voiceEnabled);
    if (btnSideVoice) btnSideVoice.classList.toggle('active', voiceEnabled);
    if (sideVoiceState) sideVoiceState.textContent = voiceEnabled ? 'Bật' : 'Tắt';
    btnToggleVoice.innerHTML = voiceEnabled
      ? '<span>🔊 Giọng nói: BẬT</span>'
      : '<span>🔊 Giọng nói</span>';

    if (voiceEnabled) {
      speakVietnamese('Đã bật chỉ đường giọng nói tiếng Việt và cảnh báo chạy nền tiết kiệm pin.');
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      showToast('Đã tắt chế độ đọc giọng nói.');
    }
  }

  btnToggleVoice.addEventListener('click', toggleVoiceMode);
  if (btnMobVoice) btnMobVoice.addEventListener('click', toggleVoiceMode);
  if (btnSideVoice) {
    btnSideVoice.addEventListener('click', () => {
      toggleVoiceMode();
      closeMobileDrawer();
    });
  }
  btnStartVoiceNav.addEventListener('click', () => {
    if (!voiceEnabled) {
      voiceEnabled = true;
      btnToggleVoice.classList.add('active');
      if (btnMobVoice) btnMobVoice.classList.add('active');
      if (btnSideVoice) btnSideVoice.classList.add('active');
      if (sideVoiceState) sideVoiceState.textContent = 'Bật';
      btnToggleVoice.innerHTML = '<span>🔊 Giọng nói: BẬT</span>';
    }
    speakCurrentRoute();
  });

  // ==================== SMART AI ASSISTANT COMMAND BAR ====================
  function executeAiCommand(rawText) {
    const parsed = Data.parseNaturalCommand(rawText);
    if (!parsed || (!parsed.originId && !parsed.destId && !parsed.vehicleId)) {
      showToast('Trợ lý AI chưa rõ địa điểm — hãy thử: "Xe máy từ Chợ Lớn đến Nguyễn Tất Thành"');
      return;
    }

    if (parsed.vehicleId) {
      selectedVehicle = parsed.vehicleId;
      vehicleBtns.forEach((b) => b.classList.toggle('active', b.dataset.vehicle === selectedVehicle));
    }
    if (parsed.originId) currentOriginId = parsed.originId;
    if (parsed.destId) currentDestId = parsed.destId;

    syncPlaceInputsText();
    handleComputeRoute(true, true);

    const vName = Data.VEHICLE_PROFILES[selectedVehicle].label;
    const oName = Data.ROAD_NODES[currentOriginId].name.split('(')[0].trim();
    const dName = Data.ROAD_NODES[currentDestId].name.split('(')[0].trim();
    const msg = `✨ Trợ lý AI đã thiết lập lộ trình an toàn cho ${vName} từ ${oName} đến ${dName}.`;
    if (voiceEnabled) speakVietnamese(msg);
    else showToast(msg);
  }

  btnAiSend.addEventListener('click', () => executeAiCommand(aiCommandInput.value));
  aiCommandInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeAiCommand(aiCommandInput.value);
    }
  });
  btnAiSample.addEventListener('click', () => {
    const sample = 'Tìm đường cho xe máy từ Chợ Lớn đến Nguyễn Tất Thành tránh ngập';
    aiCommandInput.value = sample;
    executeAiCommand(sample);
  });

  // Voice Recognition Mic (Web SpeechRecognition API with graceful fallback)
  function triggerMicCommand(micBtn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      const sample = 'Tìm đường cho xe máy từ Chợ Lớn đến Nguyễn Tất Thành tránh ngập';
      aiCommandInput.value = sample;
      executeAiCommand(sample);
      showToast('🎤 Đã điền & chạy lệnh mẫu (trình duyệt này không hỗ trợ thu âm trực tiếp).');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    if (micBtn) micBtn.classList.add('listening');
    showToast('🎤 Đang nghe lệnh tiếng Việt...');
    rec.onresult = (ev) => {
      const transcript = ev.results[0][0].transcript;
      aiCommandInput.value = transcript;
      executeAiCommand(transcript);
    };
    rec.onerror = () => showToast('Không nhận được âm thanh, vui lòng thử gõ lệnh.');
    rec.onend = () => {
      if (micBtn) micBtn.classList.remove('listening');
    };
    rec.start();
  }

  btnAiMic.addEventListener('click', () => triggerMicCommand(btnAiMic));
  if (btnMobMic) btnMobMic.addEventListener('click', () => triggerMicCommand(btnMobMic));

  // ==================== FAMILY TRACKING FEATURE ====================
  function renderFamilyList() {
    familyList.innerHTML = '';
    Data.FAMILY_MEMBERS.forEach((m) => {
      const card = document.createElement('div');
      card.className = `family-card ${m.status === 'warning' ? 'warn' : 'safe'}`;
      card.innerHTML = `
        <div class="family-card-top">
          <span>${m.avatar} ${m.name}</span>
          <span class="verified-tag" style="${m.status === 'warning' ? 'background:rgba(249,115,22,0.2);color:#fdba74;' : ''}">${m.status === 'warning' ? '⚠ Gần ngập' : '✓ An toàn'}</span>
        </div>
        <div class="family-card-meta">
          <div>${m.street}</div>
          <div>${m.statusText} · ${m.updated}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        ensureMapReady();
        MapCtrl.focusFamilyMember(m);
      });
      familyList.appendChild(card);
    });
  }

  function toggleFamilyMode(forceState) {
    familyVisible = typeof forceState === 'boolean' ? forceState : !familyVisible;
    btnToggleFamily.classList.toggle('active', familyVisible);
    if (btnSideFamily) btnSideFamily.classList.toggle('active', familyVisible);
    if (sideFamilyState) sideFamilyState.textContent = familyVisible ? 'Hiện' : 'Tắt';
    familyPanel.classList.toggle('hidden', !familyVisible);
    if (mapInitialized) {
      MapCtrl.setLayerVisible('family', familyVisible);
    }
  }

  btnToggleFamily.addEventListener('click', () => toggleFamilyMode());
  if (btnSideFamily) {
    btnSideFamily.addEventListener('click', () => {
      switchSection('map-routing');
      toggleFamilyMode();
    });
  }
  document.getElementById('btnCloseFamily').addEventListener('click', () => toggleFamilyMode(false));

  // ==================== AUTH MODAL & 4.5KM GUEST LIMIT ====================
  function openAuthModal() {
    authModal.classList.remove('hidden');
  }
  function closeAuthModal() {
    authModal.classList.add('hidden');
  }

  function applyLoggedInState(name) {
    isLoggedIn = true;
    userDisplayName = name || 'Thành viên';
    guestBanner.classList.add('hidden');
    btnAuthModal.classList.add('logged-in');
    btnAuthModal.innerHTML = `<span>👤 ${userDisplayName} (Toàn TP)</span>`;
    if (btnMobAuth) {
      btnMobAuth.classList.add('logged-in');
      btnMobAuth.textContent = '👤 Toàn TP';
    }
    if (btnSideAuth) btnSideAuth.classList.add('logged-in');
    if (sideAuthState) sideAuthState.textContent = 'Toàn TP';
    if (mapInitialized) {
      MapCtrl.setGuestLimitVisible(false);
    }
    closeAuthModal();
    showToast('✓ Đăng nhập thành công! Đã mở khóa phạm vi toàn TP. Quy Nhơn.');
  }

  btnAuthModal.addEventListener('click', () => {
    if (isLoggedIn) {
      showToast(`Bạn đang đăng nhập với tài khoản: ${userDisplayName} (Phạm vi toàn TP. Quy Nhơn).`);
    } else {
      openAuthModal();
    }
  });
  if (btnMobAuth) {
    btnMobAuth.addEventListener('click', () => {
      if (!isLoggedIn) openAuthModal();
      else showToast(`Tài khoản: ${userDisplayName} (Đã mở khóa toàn TP. Quy Nhơn).`);
    });
  }
  if (btnSideAuth) {
    btnSideAuth.addEventListener('click', () => {
      closeMobileDrawer();
      if (!isLoggedIn) openAuthModal();
      else showToast(`Tài khoản: ${userDisplayName} (Đã mở khóa toàn TP. Quy Nhơn).`);
    });
  }
  btnGuestUnlock.addEventListener('click', openAuthModal);
  document.getElementById('btnCloseAuthModal').addEventListener('click', closeAuthModal);

  authTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      authTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isReg = tab.dataset.authTab === 'register';
      authNameGroup.classList.toggle('hidden', !isReg);
      btnAuthSubmit.textContent = isReg ? 'Đăng ký & Mở khóa Toàn TP' : 'Đăng nhập & Mở khóa Toàn TP';
    });
  });

  authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const acc = document.getElementById('authAccount').value.trim();
    const full = document.getElementById('authFullName').value.trim();
    applyLoggedInState(full || acc.split('@')[0] || 'Thành viên');
  });

  document.getElementById('btnQuickDemoLogin').addEventListener('click', () => {
    applyLoggedInState('Minh Tuấn (Quy Nhơn)');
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
    if (depthCm > 50) return 'depth-high';
    if (depthCm >= 25) return 'depth-med';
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
        if (inc.type !== 'flood' && !chkRoadLayer.checked) {
          chkRoadLayer.checked = true;
          syncLayerControls();
        }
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
    let desc = 'Ngập nhẹ (10–25cm)';
    if (val > 50) desc = 'Ngập sâu nguy hiểm (>50cm)';
    else if (val >= 25) desc = 'Ngập vừa (25–50cm)';
    repDepthReadout.textContent = `${val} cm — ${desc}`;
  }

  repDepthRange.addEventListener('input', updateDepthReadout);

  repType.addEventListener('change', () => {
    const isFlood = repType.value === 'flood';
    repDepthGroup.classList.toggle('hidden', !isFlood);
    repSeverityGroup.classList.toggle('hidden', isFlood);
  });

  document.querySelectorAll('.quick-coord-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      repLat.value = btn.dataset.lat;
      repLng.value = btn.dataset.lng;
      if (!repLocationName.value.trim()) {
        repLocationName.value = btn.dataset.name;
      }
    });
  });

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
        ? depthCm > 50
          ? 'high'
          : depthCm >= 25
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
        cause: isFlood ? Data.URBAN_DRAINAGE_CAUSE : undefined,
        source: 'Người dân báo cáo (Crowdsourcing)',
        verified: true,
        confidence: 96,
        timeLabel: 'Vừa xong',
        note: note || 'Cảnh báo vừa được người dân gửi kèm ảnh hiện trường và xác thực bởi AI.',
        photo: uploadedPhotoDataUrl || Data.SAMPLE_PHOTOS[type],
        polyCoords: [
          [lat - 0.0014, lng - 0.0014],
          [lat + 0.0014, lng + 0.0014]
        ]
      };

      incidents.unshift(newIncident);
      lastNewIncidentId = newId;

      if (isFlood && !chkFloodLayer.checked) {
        chkFloodLayer.checked = true;
      } else if (!isFlood && !chkRoadLayer.checked) {
        chkRoadLayer.checked = true;
      }

      updateStats();
      renderAlertsList();
      handleComputeRoute(false);

      aiVerifyBox.classList.add('hidden');
      btnSubmitReport.disabled = false;
      reportForm.reset();
      repLat.value = '13.7678';
      repLng.value = '109.2223';
      updateDepthReadout();
      uploadedPhotoDataUrl = null;
      uploadPlaceholder.classList.remove('hidden');
      uploadPreviewWrap.classList.add('hidden');

      MapCtrl.focusIncident(newIncident);
      showToast('✓ AI đã xác thực báo cáo & cập nhật bản đồ + lộ trình an toàn!');
    }, 950);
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
    }, 3800);
  }

  setInterval(() => {
    const el = document.getElementById('headerActiveSensors');
    if (!el) return;
    const base = 1284;
    const jitter = Math.floor(Math.random() * 19) - 9;
    el.textContent = (base + jitter).toLocaleString('en-US');
  }, 4500);

  // ==================== INITIALIZATION ====================
  populatePlaceOptions();
  renderFamilyList();
  updateStats();
  renderAlertsList();
  updateDepthReadout();
  switchSection('map-routing');
})();
