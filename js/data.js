/* ==========================================================================
   SAFEROUTE CYBERSHIELD — QUY NHƠN DATA, ROAD NETWORK & SAFE-ROUTING ENGINE
   ========================================================================== */

window.SafeRouteData = (function () {
  // Vehicle profiles & physical clearance limits
  const VEHICLE_PROFILES = {
    motorbike: {
      id: 'motorbike',
      label: 'Xe máy',
      maxDepthCm: 20,
      avgSpeedKmh: 28,
      avoidRoadTypes: ['landslide', 'tree', 'pothole_high'],
      description: 'An toàn ở mực nước ≤ 20cm, tránh cây đổ, sạt lở & ổ gà sâu'
    },
    sedan: {
      id: 'sedan',
      label: 'Ô tô gầm thấp',
      maxDepthCm: 25,
      avgSpeedKmh: 34,
      avoidRoadTypes: ['landslide', 'tree', 'pothole_high'],
      description: 'Ngưỡng ngập tối đa 25cm để tránh thủy kích động cơ'
    },
    rescue: {
      id: 'rescue',
      label: 'Xe cứu thương / Cứu hộ',
      maxDepthCm: 50,
      avgSpeedKmh: 45,
      avoidRoadTypes: ['landslide', 'tree'],
      description: 'Gầm cao chuyên dụng (vượt được ≤ 50cm), né ngập >50cm & đường sạt lở'
    }
  };

  // SVG Sample Photos (Self-contained data URLs so they always load offline/online)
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
      <rect x="14" y="14" width="185" height="24" rx="6" fill="rgba(6,13,31,0.78)" stroke="${accent}" stroke-width="1"/>
      <text x="24" y="30" fill="#f8fafc" font-family="sans-serif" font-size="11" font-weight="700">${title}</text>
      <rect x="14" y="186" width="235" height="22" rx="5" fill="rgba(6,13,31,0.82)"/>
      <text x="22" y="201" fill="${accent}" font-family="monospace" font-size="10" font-weight="600">${subtitle}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  const SAMPLE_PHOTOS = {
    flood: makeSvgPhoto('AI CAMERA HÀNH TRÌNH', 'ĐO NGẬP: ~68CM · ĐÃ XÁC THỰC', '#0f172a', '#1e293b', '#38bdf8', 'flood'),
    landslide: makeSvgPhoto('CỘNG ĐỒNG CROWDSOURCING', 'SẠT LỞ ĐÈO CÙ MÔNG · XÁC THỰC', '#1c1917', '#44403c', '#c084fc', 'landslide'),
    tree: makeSvgPhoto('CAMERA XE BUÝT QUY NHƠN', 'CÂY ĐỔ CHẮN LÀN · ĐÃ XÁC THỰC', '#0f172a', '#1e293b', '#a3e635', 'tree'),
    pothole: makeSvgPhoto('CẢM BIẾN GIA TỐC + ẢNH', 'SỤT LÚN / Ổ GÀ · ĐÃ XÁC THỰC', '#0f172a', '#334155', '#fbbf24', 'pothole')
  };

  // Road Network Nodes — TP. Quy Nhơn (Bình Định)
  const ROAD_NODES = {
    'phu_tai': { name: 'Ngã ba Phú Tài (Quốc lộ 1D)', lat: 13.7640, lng: 109.1805, hub: true },
    'ghenh_rang': { name: 'Khu vực Ghềnh Ráng - Đèo Cù Mông', lat: 13.7435, lng: 109.2085, hub: true },
    'ben_xe_qn': { name: 'Bến xe Quy Nhơn (Đường Tây Sơn)', lat: 13.7575, lng: 109.2058, hub: true },
    'tay_son': { name: 'Nút giao Tây Sơn - Nguyễn Thái Học', lat: 13.7632, lng: 109.2118, hub: false },
    'dh_quy_nhon': { name: 'Đại học Quy Nhơn (An Dương Vương)', lat: 13.7588, lng: 109.2188, hub: true },
    'tram_cuu_hoa_qn': { name: 'Trạm Cứu hỏa Quy Nhơn (Trần Phú)', lat: 13.7695, lng: 109.2202, hub: true },
    'quang_truong': { name: 'Quảng trường Nguyễn Tất Thành', lat: 13.7675, lng: 109.2268, hub: true },
    'nga_nam': { name: 'Ngã 5 Đống Đa - Nguyễn Tất Thành', lat: 13.7720, lng: 109.2225, hub: false },
    'benh_vien_bd': { name: 'Bệnh viện Đa khoa tỉnh Bình Định', lat: 13.7728, lng: 109.2295, hub: true },
    'xuan_dieu': { name: 'Đường Xuân Diệu (Ven biển Trung tâm)', lat: 13.7735, lng: 109.2355, hub: false },
    'le_hong_phong': { name: 'Ngã tư Lê Hồng Phong - Trần Hưng Đạo', lat: 13.7772, lng: 109.2262, hub: false },
    'hung_vuong': { name: 'Đường Hùng Vương (Khu vực Nhơn Bình)', lat: 13.7885, lng: 109.2120, hub: false },
    'thap_doi': { name: 'Khu vực Tháp Đôi - Trần Hưng Đạo', lat: 13.7868, lng: 109.2240, hub: false },
    'dong_da': { name: 'Khu vực Đống Đa - Hải Cảng', lat: 13.7845, lng: 109.2385, hub: true },
    'cau_thi_nai': { name: 'Đầu Cầu Thị Nại (Võ Nguyên Giáp)', lat: 13.7975, lng: 109.2425, hub: true }
  };

  // Bidirectional Road Edges connecting Quy Nhơn intersections
  const ROAD_EDGES = [
    { id: 'e_pt_gr', from: 'phu_tai', to: 'ghenh_rang', street: 'Quốc lộ 1D (đoạn Đèo Cù Mông)', distKm: 4.2, coords: [[13.7640, 109.1805], [13.7520, 109.1935], [13.7435, 109.2085]] },
    { id: 'e_pt_bx', from: 'phu_tai', to: 'ben_xe_qn', street: 'Quốc lộ 1D - Tây Sơn', distKm: 2.9, coords: [[13.7640, 109.1805], [13.7605, 109.1930], [13.7575, 109.2058]] },
    { id: 'e_pt_hv', from: 'phu_tai', to: 'hung_vuong', street: 'Đường Hùng Vương (Tây - Bắc)', distKm: 4.4, coords: [[13.7640, 109.1805], [13.7765, 109.1960], [13.7885, 109.2120]] },
    { id: 'e_gr_dh', from: 'ghenh_rang', to: 'dh_quy_nhon', street: 'Đường Hàn Mặc Tử - An Dương Vương', distKm: 2.2, coords: [[13.7435, 109.2085], [13.7510, 109.2142], [13.7588, 109.2188]] },
    { id: 'e_bx_ts', from: 'ben_xe_qn', to: 'tay_son', street: 'Đường Tây Sơn', distKm: 0.9, coords: [[13.7575, 109.2058], [13.7604, 109.2088], [13.7632, 109.2118]] },
    { id: 'e_bx_hv', from: 'ben_xe_qn', to: 'hung_vuong', street: 'Đường Hoàng Văn Thụ - Hùng Vương', distKm: 3.6, coords: [[13.7575, 109.2058], [13.7730, 109.2075], [13.7885, 109.2120]] },
    { id: 'e_ts_dh', from: 'tay_son', to: 'dh_quy_nhon', street: 'Đường Ngô Mây - Nguyễn Thái Học', distKm: 1.1, coords: [[13.7632, 109.2118], [13.7608, 109.2152], [13.7588, 109.2188]] },
    { id: 'e_ts_tch', from: 'tay_son', to: 'tram_cuu_hoa_qn', street: 'Đường Nguyễn Thái Học - Trần Phú', distKm: 1.1, coords: [[13.7632, 109.2118], [13.7664, 109.2160], [13.7695, 109.2202]] },
    { id: 'e_dh_qt', from: 'dh_quy_nhon', to: 'quang_truong', street: 'Đường An Dương Vương', distKm: 1.4, coords: [[13.7588, 109.2188], [13.7632, 109.2230], [13.7675, 109.2268]] },
    { id: 'e_tch_qt', from: 'tram_cuu_hoa_qn', to: 'quang_truong', street: 'Đường Nguyễn Tất Thành (Trung tâm)', distKm: 0.9, coords: [[13.7695, 109.2202], [13.7685, 109.2235], [13.7675, 109.2268]] },
    { id: 'e_tch_n5', from: 'tram_cuu_hoa_qn', to: 'nga_nam', street: 'Đường Trần Phú - Ngã 5', distKm: 0.5, coords: [[13.7695, 109.2202], [13.7708, 109.2214], [13.7720, 109.2225]] },
    { id: 'e_qt_xd', from: 'quang_truong', to: 'xuan_dieu', street: 'Đường Xuân Diệu (Ven biển)', distKm: 1.2, coords: [[13.7675, 109.2268], [13.7705, 109.2315], [13.7735, 109.2355]] },
    { id: 'e_n5_bv', from: 'nga_nam', to: 'benh_vien_bd', street: 'Đường Nguyễn Huệ (đoạn Ngã 5 - BV)', distKm: 0.9, coords: [[13.7720, 109.2225], [13.7724, 109.2260], [13.7728, 109.2295]] },
    { id: 'e_n5_lhp', from: 'nga_nam', to: 'le_hong_phong', street: 'Đường Trần Hưng Đạo (Ngã 5)', distKm: 0.7, coords: [[13.7720, 109.2225], [13.7746, 109.2244], [13.7772, 109.2262]] },
    { id: 'e_lhp_bv', from: 'le_hong_phong', to: 'benh_vien_bd', street: 'Đường Lê Hồng Phong - Nguyễn Huệ', distKm: 0.6, coords: [[13.7772, 109.2262], [13.7750, 109.2278], [13.7728, 109.2295]] },
    { id: 'e_xd_bv', from: 'xuan_dieu', to: 'benh_vien_bd', street: 'Đường Nguyễn Huệ (đoạn ven biển)', distKm: 0.8, coords: [[13.7735, 109.2355], [13.7731, 109.2325], [13.7728, 109.2295]] },
    { id: 'e_xd_dd', from: 'xuan_dieu', to: 'dong_da', street: 'Đường Xuân Diệu - Đống Đa', distKm: 1.5, coords: [[13.7735, 109.2355], [13.7792, 109.2372], [13.7845, 109.2385]] },
    { id: 'e_hv_td', from: 'hung_vuong', to: 'thap_doi', street: 'Đường Hùng Vương - Trần Hưng Đạo', distKm: 1.4, coords: [[13.7885, 109.2120], [13.7878, 109.2180], [13.7868, 109.2240]] },
    { id: 'e_td_lhp', from: 'thap_doi', to: 'le_hong_phong', street: 'Đường Trần Hưng Đạo (Tháp Đôi)', distKm: 1.1, coords: [[13.7868, 109.2240], [13.7820, 109.2252], [13.7772, 109.2262]] },
    { id: 'e_td_dd', from: 'thap_doi', to: 'dong_da', street: 'Đường Đống Đa', distKm: 1.8, coords: [[13.7868, 109.2240], [13.7858, 109.2312], [13.7845, 109.2385]] },
    { id: 'e_dd_ctn', from: 'dong_da', to: 'cau_thi_nai', street: 'Đường Đống Đa - Cầu Thị Nại', distKm: 1.6, coords: [[13.7845, 109.2385], [13.7912, 109.2408], [13.7975, 109.2425]] },
    { id: 'e_hv_ctn', from: 'hung_vuong', to: 'cau_thi_nai', street: 'Đường Võ Nguyên Giáp (Nhơn Bình)', distKm: 3.5, coords: [[13.7885, 109.2120], [13.7945, 109.2275], [13.7975, 109.2425]] }
  ];

  // Initial Flood & Road Quality Incidents in TP. Quy Nhơn
  const INITIAL_INCIDENTS = [
    {
      id: 'inc_flood_1',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập cực sâu Khu vực Đống Đa - Cảng Quy Nhơn',
      locationName: 'Đường Đống Đa - Võ Nguyên Giáp (Hải Cảng)',
      lat: 13.7912,
      lng: 109.2408,
      edgeId: 'e_dd_ctn',
      depthCm: 85,
      severity: 'critical',
      source: 'AI Camera xe công nghệ + Cảm biến âm thanh',
      verified: true,
      confidence: 98,
      timeLabel: '2 phút trước',
      note: 'Triều cường đầm Thị Nại kết hợp mưa bão làm ngập sâu 85cm. Cấm phương tiện thông thường.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7865, 109.2392], [13.7955, 109.2418]]
    },
    {
      id: 'inc_flood_2',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập nặng Đường Nguyễn Huệ (gần Ngã 5 Đống Đa)',
      locationName: 'Đường Nguyễn Huệ (TP. Quy Nhơn)',
      lat: 13.7724,
      lng: 109.2260,
      edgeId: 'e_n5_bv',
      depthCm: 68,
      severity: 'high',
      source: 'Camera hành trình Xe buýt Quy Nhơn',
      verified: true,
      confidence: 97,
      timeLabel: '4 phút trước',
      note: 'Đo qua bánh xe buýt & phổ âm nước bắn: 68cm. Gây nguy cơ thủy kích cho xe cấp cứu gầm thấp.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7721, 109.2232], [13.7727, 109.2286]]
    },
    {
      id: 'inc_flood_3',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập cục bộ Đường Xuân Diệu - Hải Cảng',
      locationName: 'Đường Xuân Diệu (khu vực Đống Đa)',
      lat: 13.7792,
      lng: 109.2372,
      edgeId: 'e_xd_dd',
      depthCm: 46,
      severity: 'high',
      source: 'Cảm biến gia tốc & Âm thanh Smartphone',
      verified: true,
      confidence: 95,
      timeLabel: '6 phút trước',
      note: 'Sóng biển tràn kè kết hợp nước thoát chậm gây ngập 46cm, xe máy không nên đi qua.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7755, 109.2362], [13.7828, 109.2380]]
    },
    {
      id: 'inc_flood_4',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập vừa Đường Nguyễn Thái Học - Trần Phú',
      locationName: 'Đường Nguyễn Thái Học (Lê Hồng Phong)',
      lat: 13.7664,
      lng: 109.2160,
      edgeId: 'e_ts_tch',
      depthCm: 36,
      severity: 'medium',
      source: 'AI Camera hành trình xe công nghệ',
      verified: true,
      confidence: 96,
      timeLabel: '8 phút trước',
      note: 'Mực nước 36cm: xe máy & ô tô gầm thấp cần né tránh; xe cứu hộ gầm cao đi qua được.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7642, 109.2130], [13.7685, 109.2188]]
    },
    {
      id: 'inc_flood_5',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập nhẹ Đường Xuân Diệu (Quảng trường trung tâm)',
      locationName: 'Đường Xuân Diệu (gần Quảng trường Nguyễn Tất Thành)',
      lat: 13.7705,
      lng: 109.2315,
      edgeId: 'e_qt_xd',
      depthCm: 19,
      severity: 'low',
      source: 'Smartphone chạy ngầm (Người dân)',
      verified: true,
      confidence: 93,
      timeLabel: '12 phút trước',
      note: 'Nước ngập mặt đường 19cm, phương tiện lưu thông chậm vẫn an toàn.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7684, 109.2282], [13.7726, 109.2342]]
    },
    {
      id: 'inc_flood_6',
      layer: 'flood',
      type: 'flood',
      title: 'Ngập nhẹ Đường Hùng Vương (đoạn Nhơn Bình)',
      locationName: 'Đường Hùng Vương (TP. Quy Nhơn)',
      lat: 13.7730,
      lng: 109.2075,
      edgeId: 'e_bx_hv',
      depthCm: 16,
      severity: 'low',
      source: 'Camera hành trình Xe buýt tuyến T4',
      verified: true,
      confidence: 94,
      timeLabel: '14 phút trước',
      note: 'Ngập nông 16cm ở mép đường phải, tuyến tránh an toàn cho xe máy và ô tô.',
      photo: SAMPLE_PHOTOS.flood,
      polyCoords: [[13.7645, 109.2065], [13.7810, 109.2098]]
    },

    // Layer 2: Road Quality Map Incidents (Landslide, Fallen Tree, Pothole/Subsidence)
    {
      id: 'inc_road_1',
      layer: 'road',
      type: 'landslide',
      title: 'Sạt lở đất đá Quốc lộ 1D - Đèo Cù Mông',
      locationName: 'Quốc lộ 1D (Khu vực Ghềnh Ráng - Đèo Cù Mông)',
      lat: 13.7520,
      lng: 109.1935,
      edgeId: 'e_pt_gr',
      depthCm: null,
      severity: 'critical',
      source: 'Người dân báo cáo + AI xác thực',
      verified: true,
      confidence: 99,
      timeLabel: '3 phút trước',
      note: 'Đất đá từ taluy dương trượt xuống chiếm trọn 2 làn xe trên QL1D, cấm lưu thông.',
      photo: SAMPLE_PHOTOS.landslide,
      polyCoords: [[13.7555, 109.1885], [13.7485, 109.1995]]
    },
    {
      id: 'inc_road_2',
      layer: 'road',
      type: 'tree',
      title: 'Cây xanh bật gốc đổ chắn đường An Dương Vương',
      locationName: 'Đường An Dương Vương (gần ĐH Quy Nhơn)',
      lat: 13.7632,
      lng: 109.2230,
      edgeId: 'e_dh_qt',
      depthCm: null,
      severity: 'critical',
      source: 'Camera hành trình Xe công nghệ',
      verified: true,
      confidence: 98,
      timeLabel: '5 phút trước',
      note: 'Gió bão quật ngã cây lớn chắn ngang làn hướng về Quảng trường Nguyễn Tất Thành.',
      photo: SAMPLE_PHOTOS.tree,
      polyCoords: [[13.7608, 109.2205], [13.7656, 109.2250]]
    },
    {
      id: 'inc_road_3',
      layer: 'road',
      type: 'pothole',
      title: 'Sụt lún & Ổ gà sâu đường Ngô Mây',
      locationName: 'Đường Ngô Mây - Nguyễn Thái Học',
      lat: 13.7608,
      lng: 109.2152,
      edgeId: 'e_ts_dh',
      depthCm: null,
      severity: 'high',
      source: 'Cảm biến gia tốc kế (38 lượt xe rung mạnh)',
      verified: true,
      confidence: 95,
      timeLabel: '10 phút trước',
      note: 'Mặt đường bị xói mòn tạo hố sụt lún rộng, nguy hiểm cho xe máy khi trời mưa.',
      photo: SAMPLE_PHOTOS.pothole,
      polyCoords: [[13.7622, 109.2130], [13.7595, 109.2175]]
    },
    {
      id: 'inc_road_4',
      layer: 'road',
      type: 'pothole',
      title: 'Mặt đường bong tróc, ổ gà rải rác đường Tây Sơn',
      locationName: 'Đường Tây Sơn (gần Bến xe Quy Nhơn)',
      lat: 13.7604,
      lng: 109.2088,
      edgeId: 'e_bx_ts',
      depthCm: null,
      severity: 'medium',
      source: 'Cảm biến gia tốc Smartphone chạy ngầm',
      verified: true,
      confidence: 92,
      timeLabel: '16 phút trước',
      note: 'Xe lưu thông qua được nhưng cần giảm tốc độ dưới 25km/h.',
      photo: SAMPLE_PHOTOS.pothole,
      polyCoords: [[13.7585, 109.2068], [13.7622, 109.2108]]
    }
  ];

  // Live moving vehicles acting as background sensors in Quy Nhơn
  const MOVING_SENSORS = [
    { lat: 13.7685, lng: 109.2235, kind: 'Xe buýt Quy Nhơn T1 (Camera + Âm thanh)', status: 'Đường Nguyễn Tất Thành: Khô ráo (0cm)' },
    { lat: 13.7755, lng: 109.2270, kind: 'Xe công nghệ (AI Dashcam)', status: 'Lê Hồng Phong thông thoáng, xe cứu hộ đi được' },
    { lat: 13.7875, lng: 109.2215, kind: 'Smartphone chạy ngầm (Người dân)', status: 'Khu vực Tháp Đôi: Gia tốc ổn định' },
    { lat: 13.7712, lng: 109.2330, kind: 'Xe công nghệ (AI Dashcam)', status: 'Mực nước Xuân Diệu: 19cm' },
    { lat: 13.7895, lng: 109.2185, kind: 'Xe buýt tuyến T4 (Cảm biến ngầm)', status: 'Đường Hùng Vương - Võ Nguyên Giáp thông thoáng' },
    { lat: 13.7592, lng: 109.1995, kind: 'Smartphone chạy ngầm (Người dân)', status: 'QL1D hướng Bến xe Quy Nhơn: An toàn' }
  ];

  // Utility: Distance in km between two lat/lng points (Haversine)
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

  // Find closest edge to an arbitrary [lat, lng] (used when user submits a custom report)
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

  // Find closest road node to an arbitrary [lat, lng] (used when tapping map for routing)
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

  // Normalize Vietnamese text for flexible address lookup
  function normalizeVi(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  // Resolve typed Quy Nhơn address or landmark into a ROAD_NODES key
  function resolvePlaceInput(text) {
    const q = normalizeVi(text);
    if (!q) return null;

    // 1. Exact or substring match against ROAD_NODES names
    for (const [id, node] of Object.entries(ROAD_NODES)) {
      const n = normalizeVi(node.name);
      if (n === q || n.includes(q) || q.includes(n)) return id;
    }

    // 2. Match against ROAD_EDGES street names -> return nearest endpoint
    for (const edge of ROAD_EDGES) {
      const st = normalizeVi(edge.street);
      if (st.includes(q)) return edge.from;
    }

    // 3. Keyword aliases for common Quy Nhơn locations
    const aliases = [
      { keys: ['ben xe', 'hoang van thu'], id: 'ben_xe_qn' },
      { keys: ['benh vien', 'bv', 'da khoa', 'nguyen hue'], id: 'benh_vien_bd' },
      { keys: ['dai hoc', 'dh quy nhon', 'an duong vuong'], id: 'dh_quy_nhon' },
      { keys: ['quang truong', 'nguyen tat thanh'], id: 'quang_truong' },
      { keys: ['ghenh rang', 'cu mong', 'han mac tu', 'ql1d'], id: 'ghenh_rang' },
      { keys: ['phu tai', 'kcn'], id: 'phu_tai' },
      { keys: ['cuu hoa', 'tran phu'], id: 'tram_cuu_hoa_qn' },
      { keys: ['dong da', 'hai cang', 'cang quy nhon'], id: 'dong_da' },
      { keys: ['thi nai', 'vo nguyen giap'], id: 'cau_thi_nai' },
      { keys: ['xuan dieu', 'bien'], id: 'xuan_dieu' },
      { keys: ['hung vuong', 'nhon binh'], id: 'hung_vuong' },
      { keys: ['thap doi', 'tran hung dao'], id: 'thap_doi' },
      { keys: ['tay son', 'ngo may', 'nguyen thai hoc'], id: 'tay_son' },
      { keys: ['le hong phong'], id: 'le_hong_phong' },
      { keys: ['nga 5', 'nga nam'], id: 'nga_nam' }
    ];
    for (const a of aliases) {
      if (a.keys.some((k) => q.includes(k))) return a.id;
    }
    return null;
  }

  // Build adjacency list from ROAD_EDGES
  function buildAdjacency() {
    const adj = {};
    for (const id of Object.keys(ROAD_NODES)) adj[id] = [];
    for (const edge of ROAD_EDGES) {
      adj[edge.from].push({ to: edge.to, edge, reverse: false });
      adj[edge.to].push({ to: edge.from, edge, reverse: true });
    }
    return adj;
  }

  // Evaluate edge safety given current incidents and chosen vehicle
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

  // Dijkstra helper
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
      if (idx === 0) {
        coords.push(...segCoords);
      } else {
        coords.push(...segCoords.slice(1));
      }
    });

    return { edges, coords };
  }

  // Compute both Shortest (Traditional) and SafeRoute (Vehicle-aware)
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

      for (const step of path.edges) {
        totalDistKm += step.edge.distKm;
        const ev = evaluateEdge(step.edge, incidents, vehicleId);
        if (ev.maxDepthCm > maxDepth) maxDepth = ev.maxDepthCm;
        if (ev.blocked) blockedCount++;
        hazards.push(...ev.hazardNotes);
        minor.push(...ev.minorNotes);
      }

      const etaMin = Math.max(3, Math.round((totalDistKm / profile.avgSpeedKmh) * 60 + blockedCount * 12));
      return {
        coords: path.coords,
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
    VEHICLE_PROFILES,
    SAMPLE_PHOTOS,
    ROAD_NODES,
    ROAD_EDGES,
    INITIAL_INCIDENTS,
    MOVING_SENSORS,
    findNearestEdge,
    findNearestNode,
    resolvePlaceInput,
    computeRouteComparison
  };
})();
