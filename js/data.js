/* ==========================================================================
   SAFEROUTE CYBERSHIELD — VERIFIED INLAND QUY NHƠN DATA & HYDROLOGY ENGINE
   All coordinates verified strictly on inland Quy Nhơn roads (west of seawalls)
   ========================================================================== */

window.SafeRouteData = (function () {
  const USER_CURRENT_POS = {
    lat: 13.7678,
    lng: 109.2223,
    label: 'Vị trí hiện tại (Đường Nguyễn Tất Thành, Quy Nhơn)'
  };

  const GUEST_RADIUS_METERS = 4500; // 4.5 km limit for non-logged-in users

  const VEHICLE_PROFILES = {
    motorbike: {
      id: 'motorbike',
      label: 'Xe máy',
      maxDepthCm: 20,
      avgSpeedKmh: 28,
      description: 'An toàn ở mực nước ≤ 20cm, tránh cây đổ, sạt lở & ổ gà sâu'
    },
    sedan: {
      id: 'sedan',
      label: 'Ô tô gầm thấp',
      maxDepthCm: 25,
      avgSpeedKmh: 34,
      description: 'Ngưỡng ngập tối đa 25cm để tránh thủy kích động cơ'
    },
    rescue: {
      id: 'rescue',
      label: 'Xe cứu thương / Cứu hộ',
      maxDepthCm: 50,
      avgSpeedKmh: 45,
      description: 'Gầm cao chuyên dụng (vượt được ≤ 50cm), né ngập >50cm & đường sạt lở'
    }
  };

  function makeSvgPhoto(title, subtitle, bgTop, bgBottom, accent, motif) {
    let motifSvg = '';
    if (motif === 'flood') {
      motifSvg = `
        <rect x="0" y="135" width="400" height="85" fill="#0284c7" opacity="0.55"/>
        <path d="M0 148 Q50 138 100 148 T200 148 T300 148 T400 148" stroke="#7dd3fc" stroke-width="3" fill="none"/>
        <path d="M0 168 Q50 158 100 168 T200 168 T300 168 T400 168" stroke="#bae6fd" stroke-width="2" fill="none"/>
        <rect x="125" y="102" width="140" height="44" rx="10" fill="#e2e8f0"/>
        <rect x="145" y="84" width="85" height="26" rx="6" fill="#cbd5e1"/>
        <circle cx="155" cy="148" r="14" fill="#1e293b"/>
        <circle cx="238" cy="148" r="14" fill="#1e293b"/>
        <rect x="0" y="150" width="400" height="70" fill="#0369a1" opacity="0.48"/>
      `;
    } else if (motif === 'landslide') {
      motifSvg = `
        <polygon points="0,220 0,60 170,130 280,220" fill="#78350f"/>
        <polygon points="110,220 175,135 290,175 350,220" fill="#92400e"/>
        <circle cx="190" cy="175" r="18" fill="#57534e"/>
        <circle cx="235" cy="190" r="24" fill="#44403c"/>
        <circle cx="155" cy="198" r="15" fill="#78716c"/>
      `;
    } else if (motif === 'tree') {
      motifSvg = `
        <rect x="0" y="155" width="400" height="65" fill="#1e293b"/>
        <line x1="0" y1="185" x2="400" y2="185" stroke="#facc15" stroke-width="3" stroke-dasharray="16 12"/>
        <path d="M40 185 L290 120" stroke="#78350f" stroke-width="18" stroke-linecap="round"/>
        <circle cx="265" cy="118" r="38" fill="#15803d" opacity="0.9"/>
        <circle cx="315" cy="128" r="30" fill="#166534" opacity="0.9"/>
        <circle cx="220" cy="132" r="28" fill="#22c55e" opacity="0.75"/>
      `;
    } else {
      motifSvg = `
        <rect x="0" y="135" width="400" height="85" fill="#1e293b"/>
        <ellipse cx="200" cy="175" rx="75" ry="22" fill="#090d16" stroke="#f59e0b" stroke-width="3"/>
        <ellipse cx="200" cy="178" rx="52" ry="13" fill="#0284c7" opacity="0.5"/>
        <polygon points="85,155 100,115 115,155" fill="#f97316"/>
        <rect x="82" y="155" width="36" height="6" fill="#ea580c"/>
      `;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bgTop}"/>
          <stop offset="100%" stop-color="${bgBottom}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#g)"/>
      ${motifSvg}
      <rect x="14" y="14" width="210" height="24" rx="6" fill="rgba(6,13,31,0.78)" stroke="${accent}" stroke-width="1"/>
      <text x="24" y="30" fill="#f8fafc" font-family="sans-serif" font-size="11" font-weight="700">${title}</text>
      <rect x="14" y="186" width="255" height="22" rx="5" fill="rgba(6,13,31,0.82)"/>
      <text x="22" y="201" fill="${accent}" font-family="monospace" font-size="10" font-weight="600">${subtitle}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  const SAMPLE_PHOTOS = {
    flood: makeSvgPhoto('AI CAMERA HÀNH TRÌNH', 'NGẬP NỘI ĐÔ ~72CM · KÈ BIỂN AN TOÀN', '#0f172a', '#1e293b', '#38bdf8', 'flood'),
    landslide: makeSvgPhoto('CỘNG ĐỒNG CROWDSOURCING', 'SẠT LỞ TALUY VŨNG CHUA · XÁC THỰC', '#1c1917', '#44403c', '#c084fc', 'landslide'),
    tree: makeSvgPhoto('CAMERA XE BUÝT QUY NHƠN', 'CÂY ĐỔ AN DƯƠNG VƯƠNG · XÁC THỰC', '#0f172a', '#1e293b', '#a3e635', 'tree'),
    pothole: makeSvgPhoto('CẢM BIẾN GIA TỐC + ẢNH', 'SỤT LÚN NGÔ MÂY · ĐÃ XÁC THỰC', '#0f172a', '#334155', '#fbbf24', 'pothole')
  };

  // High Seawall & Lagoon Embankment Lines (Protective barriers preventing sea/lagoon overflow)
  const SEAWALL_SEGMENTS = [
    {
      id: 'seawall_xuan_dieu',
      name: 'Tuyến kè cao biển Xuân Diệu',
      desc: 'Đê kè bê tông cốt thép cao +3.8m ngăn triều cường & sóng biển Vịnh Quy Nhơn tràn vào phố.',
      coords: [
        [13.7538, 109.2186],
        [13.7595, 109.2225],
        [13.7642, 109.2286],
        [13.7686, 109.2368],
        [13.7706, 109.2478]
      ]
    },
    {
      id: 'seawall_dong_da',
      name: 'Tuyến kè cao Đầm Thị Nại (Đường Đống Đa)',
      desc: 'Tuyến kè ven Đầm Thị Nại ngăn nước triều đầm tràn trực tiếp vào khu dân cư Đống Đa - Chợ Đầm.',
      coords: [
        [13.7746, 109.2386],
        [13.7782, 109.2304],
        [13.7838, 109.2288],
        [13.7888, 109.2278]
      ]
    }
  ];

  // Verified Inland Road Network Nodes — TP. Quy Nhơn
  const ROAD_NODES = {
    'cho_lon': { name: 'Chợ Lớn - Bến xe Quy Nhơn (Tây Sơn)', lat: 13.7555, lng: 109.2088, hub: true },
    'vung_chua': { name: 'Khu đô thị Vũng Chua (QL1D)', lat: 13.7490, lng: 109.2032, hub: true },
    'ghenh_rang': { name: 'Khu vực Ghềnh Ráng (Hàn Mặc Tử)', lat: 13.7445, lng: 109.2110, hub: true },
    'dh_quy_nhon': { name: 'Đại học Quy Nhơn (An Dương Vương)', lat: 13.7588, lng: 109.2181, hub: true },
    'ngo_may': { name: 'Đường Ngô Mây - Tây Sơn', lat: 13.7637, lng: 109.2162, hub: false },
    'nguyen_tat_thanh': { name: 'Đường Nguyễn Tất Thành (Quảng trường)', lat: 13.7678, lng: 109.2223, hub: true },
    'benh_vien_bd': { name: 'Bệnh viện Đa khoa tỉnh Bình Định', lat: 13.7675, lng: 109.2259, hub: true },
    'tran_phu': { name: 'Đường Trần Phú - Tăng Bạt Hổ', lat: 13.7705, lng: 109.2288, hub: false },
    'hai_cang': { name: 'Khu vực Hải Cảng (Xuân Diệu Đông)', lat: 13.7736, lng: 109.2382, hub: true },
    'nguyen_thai_hoc': { name: 'Đường Nguyễn Thái Học - Ngã 5', lat: 13.7748, lng: 109.2222, hub: false },
    'san_van_dong': { name: 'Sân vận động Quy Nhơn (Lê Hồng Phong)', lat: 13.7744, lng: 109.2286, hub: true },
    'cho_dam': { name: 'Chợ Đầm - Đường Đống Đa', lat: 13.7824, lng: 109.2250, hub: true },
    'thap_doi': { name: 'Khu vực Tháp Đôi - Trần Hưng Đạo', lat: 13.7862, lng: 109.2111, hub: true },
    'hung_vuong': { name: 'Đường Hùng Vương (Nhơn Bình)', lat: 13.7885, lng: 109.1945, hub: true },
    'phu_tai': { name: 'Ngã ba Phú Tài (QL1D - Hùng Vương)', lat: 13.7936, lng: 109.1482, hub: true }
  };

  // Verified Inland Road Edges
  const ROAD_EDGES = [
    { id: 'e_pt_hv', from: 'phu_tai', to: 'hung_vuong', street: 'Đường Hùng Vương (Phú Tài - Nhơn Bình)', distKm: 5.1, coords: [[13.7936, 109.1482], [13.7912, 109.1710], [13.7885, 109.1945]] },
    { id: 'e_pt_vc', from: 'phu_tai', to: 'vung_chua', street: 'Quốc lộ 1D (Vành đai Tây Quy Nhơn)', distKm: 7.8, coords: [[13.7936, 109.1482], [13.7685, 109.1790], [13.7490, 109.2032]] },
    { id: 'e_hv_td', from: 'hung_vuong', to: 'thap_doi', street: 'Đường Hùng Vương - Trần Hưng Đạo', distKm: 1.9, coords: [[13.7885, 109.1945], [13.7875, 109.2035], [13.7862, 109.2111]] },
    { id: 'e_hv_cl', from: 'hung_vuong', to: 'cho_lon', street: 'Đường Hoàng Văn Thụ - Tây Sơn', distKm: 4.0, coords: [[13.7885, 109.1945], [13.7715, 109.2020], [13.7555, 109.2088]] },
    { id: 'e_td_cd', from: 'thap_doi', to: 'cho_dam', street: 'Đường Trần Hưng Đạo - Đống Đa', distKm: 1.6, coords: [[13.7862, 109.2111], [13.7845, 109.2180], [13.7824, 109.2250]] },
    { id: 'e_td_nth', from: 'thap_doi', to: 'nguyen_thai_hoc', street: 'Đường Trần Hưng Đạo - Nguyễn Thái Học', distKm: 1.8, coords: [[13.7862, 109.2111], [13.7802, 109.2165], [13.7748, 109.2222]] },
    { id: 'e_cd_svd', from: 'cho_dam', to: 'san_van_dong', street: 'Đường Đống Đa (Chợ Đầm - SVĐ)', distKm: 1.0, coords: [[13.7824, 109.2250], [13.7782, 109.2270], [13.7744, 109.2286]] },
    { id: 'e_cd_hc', from: 'cho_dam', to: 'hai_cang', street: 'Đường Đống Đa (Ven kè nội đô)', distKm: 1.8, coords: [[13.7824, 109.2250], [13.7778, 109.2300], [13.7736, 109.2382]] },
    { id: 'e_vc_gr', from: 'vung_chua', to: 'ghenh_rang', street: 'Đường Chế Lan Viên - Ghềnh Ráng', distKm: 1.1, coords: [[13.7490, 109.2032], [13.7465, 109.2072], [13.7445, 109.2110]] },
    { id: 'e_vc_cl', from: 'vung_chua', to: 'cho_lon', street: 'Đường Tây Sơn (KĐT Vũng Chua)', distKm: 1.0, coords: [[13.7490, 109.2032], [13.7524, 109.2060], [13.7555, 109.2088]] },
    { id: 'e_gr_dh', from: 'ghenh_rang', to: 'dh_quy_nhon', street: 'Đường Hàn Mặc Tử - An Dương Vương', distKm: 1.8, coords: [[13.7445, 109.2110], [13.7515, 109.2148], [13.7588, 109.2181]] },
    { id: 'e_cl_nm', from: 'cho_lon', to: 'ngo_may', street: 'Đường Tây Sơn - Ngô Mây', distKm: 1.2, coords: [[13.7555, 109.2088], [13.7598, 109.2125], [13.7637, 109.2162]] },
    { id: 'e_cl_dh', from: 'cho_lon', to: 'dh_quy_nhon', street: 'Đường Hoàng Văn Thụ - An Dương Vương', distKm: 1.1, coords: [[13.7555, 109.2088], [13.7572, 109.2135], [13.7588, 109.2181]] },
    { id: 'e_dh_ntt', from: 'dh_quy_nhon', to: 'nguyen_tat_thanh', street: 'Đường An Dương Vương - Nguyễn Tất Thành', distKm: 1.1, coords: [[13.7588, 109.2181], [13.7630, 109.2202], [13.7678, 109.2223]] },
    { id: 'e_nm_ntt', from: 'ngo_may', to: 'nguyen_tat_thanh', street: 'Đường Ngô Mây - Nguyễn Tất Thành', distKm: 0.8, coords: [[13.7637, 109.2162], [13.7658, 109.2192], [13.7678, 109.2223]] },
    { id: 'e_nm_nth', from: 'ngo_may', to: 'nguyen_thai_hoc', street: 'Đường Nguyễn Thái Học (Nam)', distKm: 1.4, coords: [[13.7637, 109.2162], [13.7695, 109.2192], [13.7748, 109.2222]] },
    { id: 'e_ntt_bv', from: 'nguyen_tat_thanh', to: 'benh_vien_bd', street: 'Đường Nguyễn Huệ (Nguyễn Tất Thành - BV)', distKm: 0.5, coords: [[13.7678, 109.2223], [13.7676, 109.2241], [13.7675, 109.2259]] },
    { id: 'e_ntt_nth', from: 'nguyen_tat_thanh', to: 'nguyen_thai_hoc', street: 'Đường Nguyễn Tất Thành (Bắc)', distKm: 0.8, coords: [[13.7678, 109.2223], [13.7712, 109.2222], [13.7748, 109.2222]] },
    { id: 'e_bv_tp', from: 'benh_vien_bd', to: 'tran_phu', street: 'Đường Nguyễn Huệ - Trần Phú', distKm: 0.5, coords: [[13.7675, 109.2259], [13.7690, 109.2274], [13.7705, 109.2288]] },
    { id: 'e_nth_svd', from: 'nguyen_thai_hoc', to: 'san_van_dong', street: 'Đường Lê Hồng Phong (Ngã 5 - SVĐ)', distKm: 0.7, coords: [[13.7748, 109.2222], [13.7746, 109.2254], [13.7744, 109.2286]] },
    { id: 'e_bv_svd', from: 'benh_vien_bd', to: 'san_van_dong', street: 'Đường Tăng Bạt Hổ - SVĐ Quy Nhơn', distKm: 0.8, coords: [[13.7675, 109.2259], [13.7710, 109.2272], [13.7744, 109.2286]] },
    { id: 'e_tp_svd', from: 'tran_phu', to: 'san_van_dong', street: 'Đường Tăng Bạt Hổ', distKm: 0.5, coords: [[13.7705, 109.2288], [13.7725, 109.2287], [13.7744, 109.2286]] },
    { id: 'e_tp_hc', from: 'tran_phu', to: 'hai_cang', street: 'Đường Trần Phú - Hải Cảng', distKm: 1.1, coords: [[13.7705, 109.2288], [13.7720, 109.2335], [13.7736, 109.2382]] }
  ];

  // Flood & Road Quality Incidents (100% Inland Roads with Terrain Contour Polygons)
  const URBAN_DRAINAGE_CAUSE = 'Ngập úng cục bộ do mưa lớn quá tải hệ thống thoát nước (Bờ kè biển vẫn an toàn, nước biển chưa tràn)';

  const INITIAL_INCIDENTS = [
    {
      id: 'inc_flood_1',
      layer: 'flood',
      type: 'flood',
      title: 'Rốn ngập Chợ Đầm - Đường Đống Đa',
      locationName: 'Khu vực Chợ Đầm - Đống Đa (nội đô phía tây bờ kè)',
      lat: 13.7815,
      lng: 109.2248,
      edgeId: 'e_cd_svd',
      depthCm: 76,
      severity: 'critical',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'AI Camera xe công nghệ + Cảm biến âm thanh',
      verified: true,
      confidence: 98,
      timeLabel: '2 phút trước',
      note: 'Vùng trũng nội đô thoát nước chậm khi mưa >120mm/h. Bờ kè Đống Đa vẫn an toàn ngăn đầm Thị Nại.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–25cm (Vùng rìa ô phố)',
          color: '#facc15',
          coords: [
            [13.7782, 109.2215], [13.7848, 109.2218], [13.7852, 109.2278], [13.7780, 109.2276]
          ]
        },
        {
          level: 'mid',
          depthLabel: '25–50cm (Ngập vừa)',
          color: '#f97316',
          coords: [
            [13.7795, 109.2228], [13.7838, 109.2230], [13.7840, 109.2268], [13.7794, 109.2266]
          ]
        },
        {
          level: 'high',
          depthLabel: 'Tâm rốn ngập 76cm (>50cm)',
          color: '#ef4444',
          coords: [
            [13.7806, 109.2238], [13.7828, 109.2239], [13.7829, 109.2259], [13.7805, 109.2258]
          ]
        }
      ]
    },
    {
      id: 'inc_flood_2',
      layer: 'flood',
      type: 'flood',
      title: 'Rốn ngập Ngã 5 - Sân vận động - Tăng Bạt Hổ',
      locationName: 'Đường Tăng Bạt Hổ - Lê Hồng Phong (nội đô)',
      lat: 13.7726,
      lng: 109.2268,
      edgeId: 'e_bv_svd',
      depthCm: 64,
      severity: 'high',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'Camera hành trình Xe buýt Quy Nhơn',
      verified: true,
      confidence: 97,
      timeLabel: '4 phút trước',
      note: 'Nước mưa từ triền dốc trung tâm dồn về hố ga Tăng Bạt Hổ gây ngập 64cm. Xe gầm thấp nguy cơ thủy kích.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–25cm (Vùng rìa)',
          color: '#facc15',
          coords: [
            [13.7694, 109.2238], [13.7755, 109.2238], [13.7756, 109.2298], [13.7695, 109.2298]
          ]
        },
        {
          level: 'mid',
          depthLabel: '25–50cm (Ngập vừa)',
          color: '#f97316',
          coords: [
            [13.7706, 109.2248], [13.7745, 109.2249], [13.7746, 109.2288], [13.7707, 109.2287]
          ]
        },
        {
          level: 'high',
          depthLabel: 'Tâm rốn ngập 64cm (>50cm)',
          color: '#ef4444',
          coords: [
            [13.7716, 109.2258], [13.7736, 109.2259], [13.7736, 109.2279], [13.7716, 109.2278]
          ]
        }
      ]
    },
    {
      id: 'inc_flood_3',
      layer: 'flood',
      type: 'flood',
      title: 'Rốn ngập KĐT Vũng Chua - Tây Sơn',
      locationName: 'Khu đô thị Vũng Chua - Đường Tây Sơn',
      lat: 13.7505,
      lng: 109.2044,
      edgeId: 'e_vc_cl',
      depthCm: 54,
      severity: 'high',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'Cảm biến gia tốc & Âm thanh Smartphone',
      verified: true,
      confidence: 96,
      timeLabel: '6 phút trước',
      note: 'Nước mưa từ núi Vũng Chua đổ xuống quá tải cống thoát đường Tây Sơn, ngập sâu tâm 54cm.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–25cm',
          color: '#facc15',
          coords: [
            [13.7482, 109.2016], [13.7532, 109.2018], [13.7534, 109.2072], [13.7482, 109.2070]
          ]
        },
        {
          level: 'mid',
          depthLabel: '25–50cm',
          color: '#f97316',
          coords: [
            [13.7492, 109.2026], [13.7520, 109.2028], [13.7521, 109.2060], [13.7492, 109.2059]
          ]
        },
        {
          level: 'high',
          depthLabel: 'Tâm ngập 54cm',
          color: '#ef4444',
          coords: [
            [13.7499, 109.2035], [13.7513, 109.2036], [13.7513, 109.2052], [13.7499, 109.2051]
          ]
        }
      ]
    },
    {
      id: 'inc_flood_4',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập cục bộ Đường Nguyễn Thái Học',
      locationName: 'Đường Nguyễn Thái Học (gần Nguyễn Tất Thành)',
      lat: 13.7720,
      lng: 109.2208,
      edgeId: 'e_nm_nth',
      depthCm: 36,
      severity: 'medium',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'AI Camera hành trình xe công nghệ',
      verified: true,
      confidence: 95,
      timeLabel: '8 phút trước',
      note: 'Ngập 36cm dọc lòng đường Nguyễn Thái Học; xe máy & ô tô gầm thấp nên chuyển hướng qua Nguyễn Tất Thành.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–25cm',
          color: '#facc15',
          coords: [
            [13.7696, 109.2188], [13.7744, 109.2188], [13.7744, 109.2226], [13.7696, 109.2226]
          ]
        },
        {
          level: 'mid',
          depthLabel: 'Tâm ngập 36cm (25–50cm)',
          color: '#f97316',
          coords: [
            [13.7708, 109.2196], [13.7732, 109.2196], [13.7732, 109.2218], [13.7708, 109.2218]
          ]
        }
      ]
    },
    {
      id: 'inc_flood_5',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập nội đô Khu dân cư Hải Cảng (trong bờ kè)',
      locationName: 'Đường Trần Phú Đông - Hải Cảng (phía trong kè Xuân Diệu)',
      lat: 13.7726,
      lng: 109.2355,
      edgeId: 'e_tp_hc',
      depthCm: 24,
      severity: 'medium',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'Smartphone chạy ngầm (Người dân)',
      verified: true,
      confidence: 93,
      timeLabel: '11 phút trước',
      note: 'Cửa xả bị triều cao dâng nhẹ khiến nước mưa trong khu dân cư thoát chậm (~24cm), tuyến kè Xuân Diệu vẫn an toàn.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–24cm (Vùng rìa)',
          color: '#facc15',
          coords: [
            [13.7712, 109.2330], [13.7739, 109.2330], [13.7739, 109.2378], [13.7712, 109.2378]
          ]
        }
      ]
    },
    {
      id: 'inc_flood_6',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập nhẹ Đường Hùng Vương (Nhơn Bình)',
      locationName: 'Đường Hùng Vương (TP. Quy Nhơn)',
      lat: 13.7888,
      lng: 109.1930,
      edgeId: 'e_pt_hv',
      depthCm: 18,
      severity: 'low',
      cause: URBAN_DRAINAGE_CAUSE,
      source: 'Camera hành trình Xe buýt tuyến T4',
      verified: true,
      confidence: 94,
      timeLabel: '14 phút trước',
      note: 'Ngập nông 18cm sát lề phải đường Hùng Vương, các phương tiện vẫn lưu thông an toàn.',
      photo: SAMPLE_PHOTOS.flood,
      contours: [
        {
          level: 'low',
          depthLabel: '10–18cm (An toàn lưu thông)',
          color: '#facc15',
          coords: [
            [13.7875, 109.1885], [13.7902, 109.1885], [13.7902, 109.1975], [13.7875, 109.1975]
          ]
        }
      ]
    },

    // Layer 2: Road Quality Map Incidents (100% Inland)
    {
      id: 'inc_road_1',
      layer: 'road',
      type: 'landslide',
      title: 'Sạt lở taluy Quốc lộ 1D (KĐT Vũng Chua)',
      locationName: 'Quốc lộ 1D (Sườn núi Vũng Chua)',
      lat: 13.7630,
      lng: 109.1835,
      edgeId: 'e_pt_vc',
      depthCm: null,
      severity: 'critical',
      source: 'Người dân báo cáo + AI xác thực',
      verified: true,
      confidence: 99,
      timeLabel: '3 phút trước',
      note: 'Đất đá từ taluy dương sạt xuống mặt đường QL1D đoạn qua Vũng Chua, cấm lưu thông.',
      photo: SAMPLE_PHOTOS.landslide,
      polyCoords: [[13.7660, 109.1805], [13.7600, 109.1865]]
    },
    {
      id: 'inc_road_2',
      layer: 'road',
      type: 'tree',
      title: 'Cây xanh đổ chắn đường An Dương Vương',
      locationName: 'Đường An Dương Vương (gần ĐH Quy Nhơn)',
      lat: 13.7630,
      lng: 109.2202,
      edgeId: 'e_dh_ntt',
      depthCm: null,
      severity: 'critical',
      source: 'Camera hành trình Xe công nghệ',
      verified: true,
      confidence: 98,
      timeLabel: '5 phút trước',
      note: 'Gió giật làm cây phượng đổ chắn ngang làn đường An Dương Vương hướng lên Nguyễn Tất Thành.',
      photo: SAMPLE_PHOTOS.tree,
      polyCoords: [[13.7605, 109.2189], [13.7655, 109.2214]]
    },
    {
      id: 'inc_road_3',
      layer: 'road',
      type: 'pothole',
      title: 'Sụt lún & Ổ gà sâu đường Ngô Mây',
      locationName: 'Đường Ngô Mây (đoạn gần Tây Sơn)',
      lat: 13.7615,
      lng: 109.2142,
      edgeId: 'e_cl_nm',
      depthCm: null,
      severity: 'high',
      source: 'Cảm biến gia tốc kế (38 lượt xe rung mạnh)',
      verified: true,
      confidence: 95,
      timeLabel: '9 phút trước',
      note: 'Nước xói mòn tạo hố sụt rộng ~1.2m trên đường Ngô Mây, rất nguy hiểm cho xe máy.',
      photo: SAMPLE_PHOTOS.pothole,
      polyCoords: [[13.7592, 109.2120], [13.7630, 109.2156]]
    },
    {
      id: 'inc_road_4',
      layer: 'road',
      type: 'pothole',
      title: 'Mặt đường bong tróc, ổ gà rải rác đường Trần Hưng Đạo',
      locationName: 'Đường Trần Hưng Đạo (gần Tháp Đôi)',
      lat: 13.7845,
      lng: 109.2180,
      edgeId: 'e_td_cd',
      depthCm: null,
      severity: 'medium',
      source: 'Cảm biến gia tốc Smartphone chạy ngầm',
      verified: true,
      confidence: 92,
      timeLabel: '15 phút trước',
      note: 'Ổ gà nhỏ xuất hiện sau mưa lớn, cần giảm tốc độ dưới 25km/h.',
      photo: SAMPLE_PHOTOS.pothole,
      polyCoords: [[13.7852, 109.2145], [13.7836, 109.2215]]
    }
  ];

  // 100% Inland Moving Vehicle Sensors on Quy Nhơn Streets
  const MOVING_SENSORS = [
    { lat: 13.7678, lng: 109.2223, kind: 'Xe buýt Quy Nhơn T1 (Camera + Âm thanh)', status: 'Đường Nguyễn Tất Thành: Khô ráo (0cm)' },
    { lat: 13.7658, lng: 109.2192, kind: 'Xe công nghệ (AI Dashcam)', status: 'Đường Ngô Mây hướng Nguyễn Tất Thành: An toàn' },
    { lat: 13.7862, lng: 109.2111, kind: 'Smartphone chạy ngầm (Người dân)', status: 'Tháp Đôi - Trần Hưng Đạo: Gia tốc ổn định' },
    { lat: 13.7675, lng: 109.2259, kind: 'Xe cứu thương (Cảm biến ngầm)', status: 'Cổng BVĐK Bình Định (Nguyễn Huệ): Thông thoáng' },
    { lat: 13.7572, lng: 109.2135, kind: 'Xe buýt tuyến T4 (Camera AI)', status: 'Đường Hoàng Văn Thụ: Đường khô, di chuyển tốt' },
    { lat: 13.7885, lng: 109.1945, kind: 'Smartphone chạy ngầm (Người dân)', status: 'Hùng Vương (Nhơn Bình): Ngập nhẹ mép đường 18cm' }
  ];

  // Family Tracking Demo Members (100% Inland Quy Nhơn Roads)
  const FAMILY_MEMBERS = [
    {
      id: 'fam_mom',
      name: 'Mẹ (Nguyễn Thị Lan)',
      avatar: '👩',
      vehicle: 'Xe máy',
      lat: 13.7785,
      lng: 109.2180,
      street: 'Đường Trần Hưng Đạo (gần Tháp Đôi)',
      status: 'safe',
      statusText: 'An toàn · Cách vùng ngập gần nhất 650m',
      updated: 'Vừa xong'
    },
    {
      id: 'fam_son',
      name: 'Con trai (Minh Quân)',
      avatar: '👦',
      vehicle: 'Xe đạp điện (Đi học về)',
      lat: 13.7712,
      lng: 109.2252,
      street: 'Đường Tăng Bạt Hổ (gần SVĐ Quy Nhơn)',
      status: 'warning',
      statusText: 'Cảnh báo: Đang ở gần rốn ngập 64cm! Đã gửi nhắc né đường.',
      updated: '30 giây trước'
    },
    {
      id: 'fam_dad',
      name: 'Bố (Trần Văn Hùng)',
      avatar: '👨',
      vehicle: 'Ô tô gia đình',
      lat: 13.7572,
      lng: 109.2135,
      street: 'Đường Hoàng Văn Thụ (gần Chợ Lớn)',
      status: 'safe',
      statusText: 'An toàn · Đang di chuyển lộ trình khô ráo (32 km/h)',
      updated: '1 phút trước'
    }
  ];

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findNearestEdge(lat, lng) {
    let bestEdge = ROAD_EDGES[0];
    let bestDist = Infinity;
    for (const edge of ROAD_EDGES) {
      for (const pt of edge.coords) {
        const d = haversineKm(lat, lng, pt[0], pt[1]);
        if (d < bestDist) {
          bestDist = d;
          bestEdge = edge;
        }
      }
    }
    return { edge: bestEdge, distanceKm: bestDist };
  }

  function findNearestNode(lat, lng) {
    let bestId = Object.keys(ROAD_NODES)[0];
    let bestDist = Infinity;
    for (const [id, node] of Object.entries(ROAD_NODES)) {
      const d = haversineKm(lat, lng, node.lat, node.lng);
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    return { id: bestId, node: ROAD_NODES[bestId], distanceKm: bestDist };
  }

  function normalizeVi(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function resolvePlaceInput(text) {
    const q = normalizeVi(text);
    if (!q) return null;

    for (const [id, node] of Object.entries(ROAD_NODES)) {
      const n = normalizeVi(node.name);
      if (n === q || n.includes(q) || q.includes(n)) return id;
    }

    for (const edge of ROAD_EDGES) {
      const st = normalizeVi(edge.street);
      if (st.includes(q)) return edge.from;
    }

    const aliases = [
      { keys: ['cho lon', 'ben xe', 'hoang van thu'], id: 'cho_lon' },
      { keys: ['vung chua'], id: 'vung_chua' },
      { keys: ['ghenh rang', 'han mac tu'], id: 'ghenh_rang' },
      { keys: ['dai hoc', 'dh quy nhon', 'an duong vuong'], id: 'dh_quy_nhon' },
      { keys: ['ngo may', 'tay son'], id: 'ngo_may' },
      { keys: ['nguyen tat thanh', 'quang truong'], id: 'nguyen_tat_thanh' },
      { keys: ['benh vien', 'bv', 'da khoa', 'nguyen hue'], id: 'benh_vien_bd' },
      { keys: ['tran phu', 'tang bat ho'], id: 'tran_phu' },
      { keys: ['hai cang', 'xuan dieu'], id: 'hai_cang' },
      { keys: ['nguyen thai hoc', 'nga 5', 'nga nam'], id: 'nguyen_thai_hoc' },
      { keys: ['san van dong', 'svd', 'le hong phong'], id: 'san_van_dong' },
      { keys: ['cho dam', 'dong da'], id: 'cho_dam' },
      { keys: ['thap doi', 'tran hung dao'], id: 'thap_doi' },
      { keys: ['hung vuong', 'nhon binh'], id: 'hung_vuong' },
      { keys: ['phu tai', 'kcn', 'ql1d'], id: 'phu_tai' }
    ];
    for (const a of aliases) {
      if (a.keys.some((k) => q.includes(k))) return a.id;
    }
    return null;
  }

  // Natural Language AI Command Parser (e.g. "Tìm đường cho xe máy từ Chợ Lớn đến Nguyễn Tất Thành tránh ngập")
  function parseNaturalCommand(rawText) {
    const q = normalizeVi(rawText);
    if (!q) return null;

    let vehicleId = null;
    if (q.includes('cuu thuong') || q.includes('cuu ho') || q.includes('cap cuu')) vehicleId = 'rescue';
    else if (q.includes('o to') || q.includes('xe hoi') || q.includes('gam thap')) vehicleId = 'sedan';
    else if (q.includes('xe may') || q.includes('mo to')) vehicleId = 'motorbike';

    let originId = null;
    let destId = null;

    // Extract "từ <A> đến/tới/qua <B>"
    const match = q.match(/tu\s+(.+?)\s+(?:den|toi|ra|ve)\s+(.+?)(?:\s+tranh|\s+ne|\s+khong|$)/);
    if (match) {
      originId = resolvePlaceInput(match[1]);
      destId = resolvePlaceInput(match[2]);
    } else {
      // Fallback: find any two distinct place mentions in order of appearance
      const found = [];
      const candidates = [
        'cho lon', 'vung chua', 'ghenh rang', 'dai hoc quy nhon', 'an duong vuong',
        'ngo may', 'nguyen tat thanh', 'benh vien', 'tran phu', 'hai cang',
        'nguyen thai hoc', 'san van dong', 'cho dam', 'dong da', 'thap doi',
        'hung vuong', 'phu tai'
      ];
      candidates.forEach((kw) => {
        const idx = q.indexOf(kw);
        if (idx !== -1) {
          const id = resolvePlaceInput(kw);
          if (id && !found.some((f) => f.id === id)) found.push({ idx, id });
        }
      });
      found.sort((a, b) => a.idx - b.idx);
      if (found.length >= 2) {
        originId = found[0].id;
        destId = found[1].id;
      } else if (found.length === 1) {
        destId = found[0].id;
      }
    }

    return { vehicleId, originId, destId };
  }

  function buildAdjacency() {
    const adj = {};
    for (const id of Object.keys(ROAD_NODES)) adj[id] = [];
    for (const edge of ROAD_EDGES) {
      adj[edge.from].push({ to: edge.to, edge, reverse: false });
      adj[edge.to].push({ to: edge.from, edge, reverse: true });
    }
    return adj;
  }

  function evaluateEdge(edge, incidents, vehicleId) {
    const profile = VEHICLE_PROFILES[vehicleId] || VEHICLE_PROFILES.motorbike;
    const matching = incidents.filter((inc) => inc.edgeId === edge.id);

    let maxDepthCm = 0;
    let hazardNotes = [];
    let minorNotes = [];
    let blocked = false;
    let penalty = 0;

    for (const inc of matching) {
      if (inc.type === 'flood') {
        const d = inc.depthCm || 0;
        if (d > maxDepthCm) maxDepthCm = d;
        if (d > profile.maxDepthCm) {
          blocked = true;
          penalty += 1000 + d * 10;
          hazardNotes.push(`Ngập ${d}cm (${inc.locationName})`);
        } else if (d >= 10) {
          penalty += vehicleId === 'rescue' ? d * 0.01 : d * 0.04;
          minorNotes.push(`Ngập ${d}cm (${inc.locationName})`);
        }
      } else if (inc.type === 'landslide') {
        blocked = true;
        penalty += 5000;
        hazardNotes.push(`Sạt lở đất (${inc.locationName})`);
      } else if (inc.type === 'tree') {
        blocked = true;
        penalty += 5000;
        hazardNotes.push(`Cây đổ chắn đường (${inc.locationName})`);
      } else if (inc.type === 'pothole') {
        if (inc.severity === 'critical' || (inc.severity === 'high' && vehicleId !== 'rescue')) {
          blocked = true;
          penalty += 800;
          hazardNotes.push(`Sụt lún nặng (${inc.locationName})`);
        } else {
          penalty += vehicleId === 'rescue' ? 0.35 : 1.2;
          minorNotes.push(`Ổ gà (${inc.locationName})`);
        }
      }
    }

    return { maxDepthCm, hazardNotes, minorNotes, blocked, penalty };
  }

  function runDijkstra(originId, destId, weightFn) {
    const adj = buildAdjacency();
    const dist = {};
    const prev = {};
    const visited = new Set();

    for (const id of Object.keys(ROAD_NODES)) {
      dist[id] = Infinity;
      prev[id] = null;
    }
    dist[originId] = 0;

    while (true) {
      let u = null;
      let minD = Infinity;
      for (const id of Object.keys(ROAD_NODES)) {
        if (!visited.has(id) && dist[id] < minD) {
          minD = dist[id];
          u = id;
        }
      }
      if (u === null || u === destId) break;
      visited.add(u);

      for (const item of adj[u]) {
        if (visited.has(item.to)) continue;
        const w = weightFn(item.edge);
        if (dist[u] + w < dist[item.to]) {
          dist[item.to] = dist[u] + w;
          prev[item.to] = { node: u, edge: item.edge, reverse: item.reverse };
        }
      }
    }

    if (dist[destId] === Infinity) return null;

    const edges = [];
    const coords = [];
    let curr = destId;
    while (prev[curr]) {
      edges.unshift(prev[curr]);
      curr = prev[curr].node;
    }

    edges.forEach((step, idx) => {
      const segCoords = step.reverse ? [...step.edge.coords].reverse() : step.edge.coords;
      if (idx === 0) coords.push(...segCoords);
      else coords.push(...segCoords.slice(1));
    });

    return { edges, coords };
  }

  function computeRouteComparison(originId, destId, vehicleId, incidents) {
    if (!originId || !destId || originId === destId) return null;
    const profile = VEHICLE_PROFILES[vehicleId] || VEHICLE_PROFILES.motorbike;

    const shortestPath = runDijkstra(originId, destId, (edge) => edge.distKm);
    const safePath = runDijkstra(originId, destId, (edge) => {
      const ev = evaluateEdge(edge, incidents, vehicleId);
      return edge.distKm + ev.penalty;
    });

    function summarize(path) {
      if (!path) return null;
      let totalDistKm = 0;
      let maxDepth = 0;
      let blockedCount = 0;
      const hazards = [];
      const minor = [];
      const edgeIds = [];
      const streetNames = [];

      for (const step of path.edges) {
        totalDistKm += step.edge.distKm;
        edgeIds.push(step.edge.id);
        streetNames.push(step.edge.street);
        const ev = evaluateEdge(step.edge, incidents, vehicleId);
        if (ev.maxDepthCm > maxDepth) maxDepth = ev.maxDepthCm;
        if (ev.blocked) blockedCount++;
        hazards.push(...ev.hazardNotes);
        minor.push(...ev.minorNotes);
      }

      const etaMin = Math.max(3, Math.round((totalDistKm / profile.avgSpeedKmh) * 60 + blockedCount * 12));
      return {
        coords: path.coords,
        edgeIds,
        streetNames: [...new Set(streetNames)],
        totalDistKm: Number(totalDistKm.toFixed(1)),
        etaMin,
        maxDepth,
        blockedCount,
        hazards: hazards.length > 0 ? [...new Set(hazards)] : [...new Set(minor)]
      };
    }

    return {
      vehicle: profile,
      shortest: summarize(shortestPath),
      safe: summarize(safePath)
    };
  }

  return {
    USER_CURRENT_POS,
    GUEST_RADIUS_METERS,
    URBAN_DRAINAGE_CAUSE,
    VEHICLE_PROFILES,
    SAMPLE_PHOTOS,
    SEAWALL_SEGMENTS,
    ROAD_NODES,
    ROAD_EDGES,
    INITIAL_INCIDENTS,
    MOVING_SENSORS,
    FAMILY_MEMBERS,
    haversineKm,
    findNearestEdge,
    findNearestNode,
    resolvePlaceInput,
    parseNaturalCommand,
    computeRouteComparison
  };
})();
