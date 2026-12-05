// ============================================================================
// 童樂港灣 v5.0 PWA — 核心應用引擎 (GitHub Pages + iOS Standalone 深度優化)
// ============================================================================
(function () {
  "use strict";

  const { DISTRICTS_BY_REGION, REGION_OF_DISTRICT, VENUES } = window.HK_PLAY_DATA;
  const {
    ITINERARIES,
    CYCLING_ROUTES,
    LIBRARY_STORYTIMES,
    MTR_LIFT_GUIDE,
    NURSING_MALLS,
    PACKING_LISTS,
    OFFICIAL_LINKS
  } = window.HK_PLAY_EXTRAS;
  const VENUE_MAP = Object.fromEntries(VENUES.map(v => [v.id, v]));

  // Sort MTR stations longest-first so "荃灣西站" matches before "荃灣站"
  const MTR_SORTED = [...MTR_LIFT_GUIDE].sort((a, b) => b.station.length - a.station.length);

  const STORAGE_SAVED = "hk_kids_play_saved_v2";
  const STORAGE_NOTES = "hk_kids_play_notes_v3";
  const STORAGE_PACK = "hk_kids_play_pack_v3";
  const STORAGE_CUSTOM_PACK = "hk_kids_play_custom_pack_v4";
  const STORAGE_THEME = "hk_kids_play_theme_v2";
  const STORAGE_WEATHER = "hk_kids_play_hko_v3";

  // ---------------- Environment Detection ----------------
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOSInApp = isIOS && (/CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram|Line|MicroMessenger|WhatsApp/i.test(ua) || !/Safari/i.test(ua));

  // ---------------- Safe Storage Helpers ----------------
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  // ---------------- State ----------------
  const state = {
    tab: "explore",        // explore | routes | tools | saved
    routeSub: "itinerary", // itinerary | cycling | maint
    toolSub: "story",      // story | mtr | pack | nursing | links

    search: "",
    category: "all",
    freeOnly: false,
    avoidMaint: false,
    tags: new Set(),
    region: "all",
    district: "all",
    strollerMin: "all",
    sort: "free_first",
    viewMode: "grid",
    userLoc: null,

    routeRegion: "all",
    bikeRegion: "all",
    storyRegion: "all",
    mtrSearch: "",
    mtrLine: "all",
    nursingRegion: "all",
    packMode: "basic",

    savedIds: new Set((readJSON(STORAGE_SAVED, null) || readJSON("hk_kids_play_saved_v1", [])).filter(id => Boolean(VENUE_MAP[id]))),
    notes: readJSON(STORAGE_NOTES, {}),
    packChecked: readJSON(STORAGE_PACK, {}),
    customPack: readJSON(STORAGE_CUSTOM_PACK, {}),

    deferredPrompt: null,
    waitingSW: null
  };

  function persistAllUserData() {
    writeJSON(STORAGE_SAVED, [...state.savedIds]);
    writeJSON(STORAGE_NOTES, state.notes);
    writeJSON(STORAGE_PACK, state.packChecked);
    writeJSON(STORAGE_CUSTOM_PACK, state.customPack);
  }

  // ---------------- Match MTR Station Lift Guide from Venue MTR String ----------------
  function findMatchedMtrLifts(mtrText) {
    if (!mtrText) return [];
    const matched = [];
    const seen = new Set();
    let remaining = String(mtrText);
    for (const m of MTR_SORTED) {
      if (remaining.includes(m.station) && !seen.has(m.station)) {
        seen.add(m.station);
        matched.push(m);
        remaining = remaining.replaceAll(m.station, " ");
      }
      if (matched.length >= 2) break;
    }
    return matched;
  }

  // ---------------- URL Hash Shared Shortlist (#list=id1,id2) ----------------
  function checkSharedListHash() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#list=([a-zA-Z0-9,_-]+)$/);
    if (!match) return;
    const ids = match[1].split(",").filter(id => Boolean(VENUE_MAP[id]));
    if (ids.length > 0) {
      ids.forEach(id => state.savedIds.add(id));
      persistAllUserData();
      if (history.replaceState) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setTimeout(() => {
        switchTab("saved");
        showToast(`已匯入分享的 ${ids.length} 個放電地點到你的清單！`);
      }, 300);
    }
  }

  // ---------------- Hong Kong Live Date & Maintenance Engine ----------------
  function getHKNow() {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Hong_Kong",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false,
        weekday: "short"
      }).formatToParts(now);
      const get = (t) => parts.find(p => p.type === t)?.value;
      const year = Number(get("year"));
      const month = Number(get("month"));
      const day = Number(get("day"));
      const hour = Number(get("hour"));
      const wkMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const weekday = wkMap[get("weekday")] ?? now.getDay();
      const weekOfMonth = Math.ceil(day / 7);
      const isoDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return { year, month, day, hour, weekday, weekOfMonth, isoDate };
    } catch {
      const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
      return {
        year: y, month: m, day: d, hour: now.getHours(),
        weekday: now.getDay(), weekOfMonth: Math.ceil(d / 7),
        isoDate: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
      };
    }
  }

  const HK_NOW = getHKNow();

  function getTodayStatus(v) {
    if (v.closedRange && HK_NOW.isoDate >= v.closedRange.from && HK_NOW.isoDate <= v.closedRange.to) {
      return { type: "closed", label: v.closedRange.reason || "臨時暫停開放" };
    }
    if (v.maintRule) {
      const r = v.maintRule;
      if (r.day === HK_NOW.weekday && r.weeks.includes(HK_NOW.weekOfMonth)) {
        return {
          type: "maint_today",
          label: `今日例行保養（${String(r.start).padStart(2, "0")}:00–${String(r.end).padStart(2, "0")}:00，公眾假期順延）`
        };
      }
    }
    return null;
  }

  // ---------------- Live HKO Open Data Weather Banner ----------------
  function fetchHKOWeather() {
    if (!navigator.onLine || !/^https?:$/.test(window.location.protocol)) return;

    const cached = readJSON(STORAGE_WEATHER, null);
    if (cached && Date.now() - cached.ts < 20 * 60 * 1000) {
      renderWeatherBar(cached.data);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    Promise.all([
      fetch("https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc", { signal: controller.signal }).then(r => r.json()),
      fetch("https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=tc", { signal: controller.signal }).then(r => r.json()).catch(() => ({}))
    ]).then(([rhr, warns]) => {
      clearTimeout(timer);
      const temps = rhr?.temperature?.data || [];
      const hkoTemp = (temps.find(t => t.place === "香港天文台") || temps[0])?.value;
      const humidity = rhr?.humidity?.data?.[0]?.value;
      const uv = rhr?.uvindex?.data?.[0]?.value;
      const rainList = rhr?.rainfall?.data || [];
      const maxRain = rainList.reduce((acc, x) => Math.max(acc, Number(x.max) || 0), 0);
      const activeWarns = Object.values(warns || {}).map(w => w?.name).filter(Boolean);

      if (typeof hkoTemp === "number") {
        const data = { temp: hkoTemp, humidity, uv, maxRain, activeWarns };
        writeJSON(STORAGE_WEATHER, { ts: Date.now(), data });
        renderWeatherBar(data);
      }
    }).catch(() => {
      clearTimeout(timer);
    });
  }

  function renderWeatherBar(w) {
    const bar = document.getElementById("weather-bar");
    if (!bar || !w) return;
    const isRainOrWarn = w.maxRain >= 1 || w.activeWarns.some(n => /暴雨|雷暴|熱帶氣旋|烈風|風球/.test(n));
    const isVeryHot = w.temp >= 32 || (w.uv && w.uv >= 7) || w.activeWarns.some(n => /酷熱/.test(n));
    const recommendIndoor = isRainOrWarn || isVeryHot;

    bar.classList.remove("hidden");
    bar.classList.toggle("is-alert", recommendIndoor);

    const warnBadge = w.activeWarns.length
      ? `<span class="badge badge-warn">${esc(w.activeWarns.slice(0, 2).join("・"))}</span>`
      : "";
    const statusText = isRainOrWarn
      ? `香港天文台實況 <strong>${w.temp}°C</strong>（錄得降雨／警告），建議轉戰免費冷氣室內場！`
      : isVeryHot
        ? `香港天文台實況 <strong>${w.temp}°C</strong>${w.uv ? `・紫外線 ${w.uv}` : ""}，戶外偏曬建議揀冷氣室內或樹蔭場！`
        : `香港天文台實況 <strong>${w.temp}°C</strong>${w.humidity ? `・濕度 ${w.humidity}%` : ""}，好天氣適合去免費共融公園／踩親子單車！`;

    bar.innerHTML = `
      <div class="weather-left">
        ${warnBadge}
        <span>${statusText}</span>
      </div>
      <button type="button" id="btn-weather-quick" class="weather-action">
        ${recommendIndoor ? "一鍵睇免費室內" : "一鍵睇免費公園"}
      </button>
    `;

    document.getElementById("btn-weather-quick").addEventListener("click", () => {
      state.freeOnly = true;
      state.tags.clear();
      if (recommendIndoor) {
        state.category = "all";
        state.tags.add("rainy");
      } else {
        state.category = "park";
      }
      syncControls();
      renderVenues();
      showToast(recommendIndoor ? "已切換至免費冷氣室內好去處！" : "已切換至免費戶外公園及共融遊樂場！");
    });
  }

  // ---------------- Distance Helpers ----------------
  function calcDistanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getVenueDistance(v) {
    if (!state.userLoc || typeof v.lat !== "number" || typeof v.lng !== "number") return null;
    return calcDistanceKm(state.userLoc.lat, state.userLoc.lng, v.lat, v.lng);
  }

  function formatDist(km) {
    if (km === null) return "";
    return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
  }

  function findNearbyFreeVenues(v, maxKm = 2.0, limit = 3) {
    if (typeof v.lat !== "number") return [];
    return VENUES
      .filter(other => other.id !== v.id && other.costType === "free" && typeof other.lat === "number")
      .map(other => ({ venue: other, dist: calcDistanceKm(v.lat, v.lng, other.lat, other.lng) }))
      .filter(x => x.dist <= maxKm)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, limit);
  }

  function findRainyPlanB(v) {
    if (v.env === "室內" || typeof v.lat !== "number") return null;
    const candidates = VENUES
      .filter(other => other.id !== v.id && other.costType === "free" && other.env.includes("室內") && getTodayStatus(other) === null && typeof other.lat === "number")
      .map(other => ({ venue: other, dist: calcDistanceKm(v.lat, v.lng, other.lat, other.lng) }))
      .filter(x => x.dist <= 3.5)
      .sort((a, b) => a.dist - b.dist);
    return candidates[0] || null;
  }

  // ---------------- Theme & Status Bar Sync ----------------
  function applyTheme(mode) {
    const root = document.documentElement;
    if (mode === "light" || mode === "dark") {
      root.setAttribute("data-theme", mode);
      try { localStorage.setItem(STORAGE_THEME, mode); } catch {}
    } else {
      root.removeAttribute("data-theme");
      try { localStorage.removeItem(STORAGE_THEME); } catch {}
    }
    const isDark = mode === "dark" || (!mode && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const metaTheme = document.getElementById("meta-theme-color");
    if (metaTheme) metaTheme.setAttribute("content", isDark ? "#11141a" : "#faf7f2");
    const themeBtn = document.getElementById("btn-theme");
    if (themeBtn) {
      themeBtn.setAttribute("aria-label", isDark ? "切換至淺色模式" : "切換至深色模式");
      themeBtn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_THEME); } catch {}
    applyTheme(saved);
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (!document.documentElement.getAttribute("data-theme")) applyTheme(null);
    });
  }

  // ---------------- iOS-Safe Modal Scroll Lock ----------------
  let lockedScrollY = 0;
  let openModalCount = 0;

  function lockBodyScroll() {
    if (openModalCount === 0) {
      lockedScrollY = window.scrollY || window.pageYOffset || 0;
      document.body.style.position = "fixed";
      document.body.style.top = `-${lockedScrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
    }
    openModalCount++;
  }

  function unlockBodyScroll() {
    openModalCount = Math.max(0, openModalCount - 1);
    if (openModalCount === 0) {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, lockedScrollY);
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains("hidden")) return;
    el.classList.remove("hidden");
    lockBodyScroll();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("hidden")) return;
    el.classList.add("hidden");
    unlockBodyScroll();
  }

  function closeAllModals() {
    ["detail-modal", "picker-modal", "district-modal", "lcsd-modal", "install-modal", "import-modal"].forEach(closeModal);
  }

  // ---------------- Inline SVG Icons ----------------
  const ICONS = {
    pin: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    train: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/></svg>`,
    stroller: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="19" r="2"/><circle cx="17" cy="19" r="2"/><path d="M2 5h3l2.2 9.5a2 2 0 0 0 2 1.5h7.3a2 2 0 0 0 1.9-1.4L20 9H6.2"/><path d="M14 9V5a4 4 0 0 1 4 4"/></svg>`,
    heart: (filled) => `<svg class="ico" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    clock: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    phone: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z"/></svg>`,
    external: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
    alert: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    share: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
    close: `<svg class="ico ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    sun: `<svg class="ico ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    moon: `<svg class="ico ico-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
  };

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function getStrollerInfo(level) {
    if (level === 3) return { label: "BB車極方便", short: "BB車極方便", cls: "badge-sky" };
    if (level === 2) return { label: "BB車尚可", short: "BB車尚可", cls: "badge-warn" };
    return { label: "不建議BB車", short: "不建議BB車", cls: "badge-error" };
  }

  function getCostInfo(v) {
    if (v.costType === "free") return { label: "免費 FREE", cls: "badge-free" };
    if (v.costType === "low") return { label: v.costLabel, cls: "badge-low" };
    return { label: v.costLabel, cls: "badge-paid" };
  }

  function googleMapsUrl(v) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.name + " " + v.address + " 香港")}`;
  }

  function appleMapsUrl(v) {
    if (typeof v.lat === "number" && typeof v.lng === "number") {
      return `https://maps.apple.com/?q=${encodeURIComponent(v.name)}&ll=${v.lat},${v.lng}`;
    }
    return `https://maps.apple.com/?q=${encodeURIComponent(v.name + " " + v.address)}`;
  }

  // ---------------- Tab Navigation ----------------
  function switchTab(tabName) {
    state.tab = tabName;
    ["explore", "routes", "tools", "saved"].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== tabName);
    });
    document.querySelectorAll("[data-tab-btn]").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-tab-btn") === tabName);
    });
    if (tabName === "routes") renderRoutesTab();
    if (tabName === "tools") renderToolsTab();
    if (tabName === "saved") renderSavedTab();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchRouteSub(sub) {
    state.routeSub = sub;
    ["itinerary", "cycling", "maint"].forEach(s => {
      document.getElementById(`route-sub-${s}`).classList.toggle("hidden", s !== sub);
    });
    document.querySelectorAll("[data-route-sub]").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-route-sub") === sub);
    });
    renderRoutesTab();
  }

  function switchToolSub(sub) {
    state.toolSub = sub;
    ["story", "mtr", "pack", "nursing", "links"].forEach(s => {
      document.getElementById(`tool-sub-${s}`).classList.toggle("hidden", s !== sub);
    });
    document.querySelectorAll("[data-tool-sub]").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-tool-sub") === sub);
    });
    renderToolsTab();
  }

  // ---------------- Badges & Summary ----------------
  function updateBadges() {
    const cnt = state.savedIds.size;
    const deskBadge = document.getElementById("desktop-saved-badge");
    const mobBadge = document.getElementById("mobile-saved-badge");
    if (deskBadge) deskBadge.textContent = cnt;
    if (mobBadge) {
      mobBadge.textContent = cnt;
      mobBadge.classList.toggle("hidden", cnt === 0);
    }
  }

  function renderSummary() {
    const total = VENUES.length;
    const free = VENUES.filter(v => v.costType === "free").length;
    const pct = Math.round((free / total) * 100);
    const maintToday = VENUES.filter(v => getTodayStatus(v)?.type === "maint_today").length;

    document.getElementById("summary-copy").innerHTML =
      `全港 18 區 <strong>${total}</strong> 個場地・<strong>${free} 個全免（${pct}%）</strong>` +
      (maintToday > 0 ? ` · 今日 ${maintToday} 館上午例行保養` : ` · 今日康文署大致正常開放`);
    updateBadges();
  }

  // ---------------- TAB 1: Explore Venues ----------------
  function getFilteredVenues() {
    const q = state.search.trim().toLowerCase();
    const list = VENUES.filter(v => {
      if (state.freeOnly && v.costType !== "free") return false;
      if (state.category !== "all" && v.category !== state.category) return false;
      if (state.region !== "all" && v.region !== state.region) return false;
      if (state.district !== "all" && v.district !== state.district) return false;
      if (state.strollerMin !== "all" && v.strollerLevel < Number(state.strollerMin)) return false;
      if (state.avoidMaint && getTodayStatus(v) !== null) return false;
      for (const tag of state.tags) {
        if (!v.tags.includes(tag)) return false;
      }
      if (q) {
        const hay = [
          v.name, v.district, v.region, v.address, v.categoryLabel,
          v.theme || "", v.mtr, v.bus, v.strollerNote,
          ...(v.highlights || [])
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const costRank = { free: 0, low: 1, paid: 2 };
    list.sort((a, b) => {
      if (state.sort === "free_first") {
        const stA = getTodayStatus(a) ? 1 : 0;
        const stB = getTodayStatus(b) ? 1 : 0;
        if (stA !== stB) return stA - stB;
        if (costRank[a.costType] !== costRank[b.costType]) return costRank[a.costType] - costRank[b.costType];
        if (Boolean(b.recommended) !== Boolean(a.recommended)) return (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0);
        if (state.userLoc) return (getVenueDistance(a) ?? 999) - (getVenueDistance(b) ?? 999);
        if (b.strollerLevel !== a.strollerLevel) return b.strollerLevel - a.strollerLevel;
        return (b.areaSqm || 0) - (a.areaSqm || 0);
      }
      if (state.sort === "distance") return (getVenueDistance(a) ?? 999) - (getVenueDistance(b) ?? 999);
      if (state.sort === "stroller_first") {
        if (b.strollerLevel !== a.strollerLevel) return b.strollerLevel - a.strollerLevel;
        if (costRank[a.costType] !== costRank[b.costType]) return costRank[a.costType] - costRank[b.costType];
        return (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0);
      }
      if (state.sort === "area_desc") return (b.areaSqm || 0) - (a.areaSqm || 0);
      if (state.sort === "district_asc") {
        const cmp = a.district.localeCompare(b.district, "zh-Hant-HK");
        return cmp !== 0 ? cmp : costRank[a.costType] - costRank[b.costType];
      }
      return 0;
    });

    // When showing default homepage "all" + "free_first" (without GPS), interleave top free recommended categories
    // so users immediately see a balanced mix of LCSD Blue, Park Green, Mall Amber, and Museum Cyan!
    if (state.sort === "free_first" && state.category === "all" && !state.userLoc && !q) {
      const catOrder = ["lcsd", "park", "mall_free", "museum"];
      const buckets = Object.fromEntries(catOrder.map(c => [c, []]));
      const rest = [];
      for (const v of list) {
        if (v.costType === "free" && v.recommended && !getTodayStatus(v) && buckets[v.category]) {
          buckets[v.category].push(v);
        } else {
          rest.push(v);
        }
      }
      const interleaved = [];
      let added = true;
      while (added) {
        added = false;
        for (const c of catOrder) {
          if (buckets[c].length) {
            interleaved.push(buckets[c].shift());
            added = true;
          }
        }
      }
      return [...interleaved, ...rest];
    }

    return list;
  }

  function populateDistrictSelect() {
    const sel = document.getElementById("filter-district");
    const current = state.district;
    sel.innerHTML = `<option value="all">全部 18 區</option>`;
    const regions = state.region === "all" ? Object.keys(DISTRICTS_BY_REGION) : [state.region];
    regions.forEach(reg => {
      const grp = document.createElement("optgroup");
      grp.label = reg;
      DISTRICTS_BY_REGION[reg].forEach(d => {
        const cnt = VENUES.filter(v => v.district === d).length;
        const opt = document.createElement("option");
        opt.value = d;
        opt.textContent = `${d}（${cnt}）`;
        grp.appendChild(opt);
      });
      sel.appendChild(grp);
    });
    sel.value = [...sel.options].some(o => o.value === current) ? current : "all";
    if (sel.value === "all") state.district = "all";
  }

  function renderCard(v) {
    const cost = getCostInfo(v);
    const stroller = getStrollerInfo(v.strollerLevel);
    const isSaved = state.savedIds.has(v.id);
    const hasNote = Boolean(state.notes[v.id]);
    const isFree = v.costType === "free";
    const status = getTodayStatus(v);
    const dist = getVenueDistance(v);

    if (state.viewMode === "compact") {
      return `
        <article data-venue-id="${esc(v.id)}" class="card card-compact cat-${esc(v.category)}">
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;">
            <div class="badges">
              <span class="badge ${cost.cls}">${esc(cost.label)}</span>
              <span class="badge badge-cat-${esc(v.category)}">${esc(v.district)}</span>
              <span class="badge ${stroller.cls}">${esc(stroller.short)}</span>
              ${hasNote ? `<span class="badge badge-primary">有筆記</span>` : ""}
              ${dist !== null ? `<span class="badge badge-primary">距 ${formatDist(dist)}</span>` : ""}
              ${status ? `<span class="badge ${status.type === "closed" ? "badge-error" : "badge-warn"}">${status.type === "closed" ? "暫停開放" : "今日保養"}</span>` : ""}
            </div>
            <h3 class="card-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(v.name)}</h3>
            <div style="font-size:12px;color:var(--fg-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ICONS.train} ${esc(v.mtr)}</div>
          </div>
          <button type="button" data-save-btn="${esc(v.id)}" aria-label="${isSaved ? "移除收藏" : "加入清單"}" class="save-btn ${isSaved ? "saved" : ""}">
            ${ICONS.heart(isSaved)}
          </button>
        </article>
      `;
    }

    const firstFreeAlt = (v.freeAltIds && v.freeAltIds.length) ? VENUE_MAP[v.freeAltIds[0]] : null;

    return `
      <article data-venue-id="${esc(v.id)}" class="card cat-${esc(v.category)}">
        <div style="display:flex;flex-direction:column;gap:9px;min-width:0;">
          <div class="card-top">
            <div class="badges">
              <span class="badge ${cost.cls}">${esc(cost.label)}</span>
              <span class="badge badge-cat-${esc(v.category)}">${esc(v.categoryLabel)}</span>
              ${v.recommended ? `<span class="badge badge-primary">人氣推介</span>` : ""}
              ${hasNote ? `<span class="badge badge-primary">有筆記</span>` : ""}
              ${dist !== null ? `<span class="badge badge-primary">距 ${formatDist(dist)}</span>` : ""}
            </div>
            <button type="button" data-save-btn="${esc(v.id)}" aria-label="${isSaved ? "移除收藏" : "加入清單"}" class="save-btn ${isSaved ? "saved" : ""}">
              ${ICONS.heart(isSaved)}
            </button>
          </div>

          <div>
            <h3 class="card-title">${esc(v.name)}</h3>
            <div class="card-meta">
              <span>${ICONS.pin} <strong>${esc(v.district)}</strong></span>
              <span>·</span>
              <span>${esc(v.env)}</span>
              <span>·</span>
              <span>${esc(v.ageLabel)}</span>
              ${v.areaSqm ? `<span>·</span><span>${v.areaSqm >= 1000 ? (v.areaSqm / 1000).toFixed(1) + "k ㎡" : v.areaSqm + " ㎡"}</span>` : ""}
            </div>
          </div>

          ${status ? `
            <div class="alert-box ${status.type === "closed" ? "danger" : "warn"}">
              ${ICONS.alert}<span><strong>${status.type === "closed" ? "翻新暫停：" : "防摸門釘提醒："}</strong>${esc(status.label)}</span>
            </div>
          ` : ""}

          ${v.theme ? `
            <div class="theme-bar">
              <span><strong>主題：</strong>${esc(v.theme)}</span>
              ${v.capacity ? `<span style="color:var(--fg-muted);">限額 ${v.capacity} 人</span>` : ""}
            </div>
          ` : ""}

          <ul class="bullet-list">
            ${v.highlights.slice(0, 2).map(h => `<li><span class="bullet-dot">·</span><span>${esc(h)}</span></li>`).join("")}
          </ul>

          ${firstFreeAlt ? `
            <div class="free-alt-nudge">
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>免費替代：</strong>${esc(firstFreeAlt.name)}</span>
              <button type="button" data-open-alt="${esc(firstFreeAlt.id)}" style="font-size:12px;font-weight:700;color:var(--success);flex-shrink:0;text-decoration:underline;">睇免費場 →</button>
            </div>
          ` : ""}
        </div>

        <div class="card-footer">
          <div class="transport-line">
            <span class="transport-icon">${ICONS.train}</span>
            <span>${esc(v.mtr)}</span>
          </div>
          <div class="footer-bottom">
            <div class="badges">
              <span class="badge ${stroller.cls}">${ICONS.stroller} ${esc(stroller.label)}</span>
              ${v.nursingRoom ? `<span class="badge badge-muted">育嬰／換片</span>` : ""}
            </div>
            <span class="more-cta">詳情 →</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderVenues() {
    const list = getFilteredVenues();
    const container = document.getElementById("venues-container");
    const empty = document.getElementById("empty-state");
    const freeCount = list.filter(v => v.costType === "free").length;

    document.getElementById("results-count").textContent = `顯示 ${list.length} 個好去處（${freeCount} 個全免）`;
    document.getElementById("btn-clear-search").classList.toggle("hidden", !state.search);

    const hasFilters = Boolean(
      state.search || state.category !== "all" || state.freeOnly || state.avoidMaint ||
      state.tags.size > 0 || state.region !== "all" || state.district !== "all" || state.strollerMin !== "all"
    );
    document.getElementById("btn-reset-all").classList.toggle("hidden", !hasFilters);

    if (list.length === 0) {
      container.innerHTML = "";
      container.classList.add("hidden");
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    container.classList.remove("hidden");
    container.classList.toggle("is-compact", state.viewMode === "compact");
    container.innerHTML = list.map(renderCard).join("");

    container.querySelectorAll("[data-venue-id]").forEach(card => {
      card.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-save-btn]");
        if (saveBtn) {
          e.stopPropagation();
          toggleSave(saveBtn.getAttribute("data-save-btn"));
          return;
        }
        const altBtn = e.target.closest("[data-open-alt]");
        if (altBtn) {
          e.stopPropagation();
          openDetailModal(altBtn.getAttribute("data-open-alt"));
          return;
        }
        openDetailModal(card.getAttribute("data-venue-id"));
      });
    });
  }

  function syncControls() {
    const btnFree = document.getElementById("btn-free-only");
    btnFree.setAttribute("aria-pressed", String(state.freeOnly));
    btnFree.classList.toggle("active-success", state.freeOnly);

    const btnNear = document.getElementById("btn-near-me");
    btnNear.classList.toggle("active-primary", Boolean(state.userLoc));
    btnNear.querySelector("span").textContent = state.userLoc ? "已按距離" : "附近";

    document.querySelectorAll("[data-cat]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-cat") === state.category);
    });
    document.querySelectorAll("[data-tag]").forEach(btn => {
      btn.classList.toggle("is-tag-active", state.tags.has(btn.getAttribute("data-tag")));
    });

    document.getElementById("btn-avoid-maint").classList.toggle("is-tag-active", state.avoidMaint);
    document.getElementById("filter-region").value = state.region;
    populateDistrictSelect();
    document.getElementById("filter-stroller").value = state.strollerMin;
    document.getElementById("filter-sort").value = state.sort;
    document.getElementById("search-input").value = state.search;
    document.getElementById("btn-clear-search").classList.toggle("hidden", !state.search);

    document.getElementById("view-grid-btn").classList.toggle("active", state.viewMode === "grid");
    document.getElementById("view-compact-btn").classList.toggle("active", state.viewMode === "compact");

    const distLabel = document.getElementById("btn-district-label");
    if (distLabel) distLabel.textContent = state.district !== "all" ? state.district : "18區";
  }

  // ---------------- TAB 2: Free Itineraries, Cycling Routes & Maintenance Calendar ----------------
  function renderRoutesTab() {
    if (state.routeSub === "itinerary") renderItineraries();
    if (state.routeSub === "cycling") renderCyclingRoutes();
    if (state.routeSub === "maint") renderMaintCalendar();
  }

  function renderItineraries() {
    document.querySelectorAll("[data-route-region]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-route-region") === state.routeRegion);
    });

    const filtered = ITINERARIES.filter(r => state.routeRegion === "all" || r.region === state.routeRegion);
    const box = document.getElementById("routes-container");

    box.innerHTML = filtered.map(r => {
      const maintStops = r.steps
        .map(s => VENUE_MAP[s.venueId])
        .filter(v => v && getTodayStatus(v) !== null);
      return `
        <article class="route-card">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="badges">
              <span class="badge badge-free">${esc(r.budget)}</span>
              <span class="badge badge-muted">${esc(r.region)}</span>
              <span class="badge badge-muted">${esc(r.duration)}</span>
              <span class="badge badge-sky">BB車極方便</span>
              ${maintStops.length ? `<span class="badge badge-warn">今日有 ${maintStops.length} 站保養／翻新</span>` : ""}
            </div>
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:700;line-height:1.35;">${esc(r.title)}</h3>
              <p style="margin:4px 0 0;font-size:12.5px;color:var(--fg-muted);">${esc(r.summary)}</p>
            </div>
            <div class="route-timeline">
              ${r.steps.map(s => {
                const v = VENUE_MAP[s.venueId];
                const st = v ? getTodayStatus(v) : null;
                return `
                  <div class="route-step">
                    <div class="route-step-head">
                      <span class="route-time">${esc(s.time)}</span>
                      <button type="button" class="route-venue-link" data-open-venue="${esc(s.venueId)}">${esc(v ? v.name : s.venueId)} →</button>
                      ${st ? `<span class="badge badge-warn" style="font-size:11px;">${st.type === "closed" ? "翻新中" : "今日保養"}</span>` : ""}
                    </div>
                    <div class="route-step-tip">${esc(s.tip)}</div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
          <div class="action-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);">
            <button type="button" class="btn btn-primary" data-save-route="${esc(r.id)}" style="min-height:36px;font-size:12.5px;">整條路線加入清單</button>
            <button type="button" class="btn" data-share-route="${esc(r.id)}" style="min-height:36px;font-size:12.5px;">${ICONS.share} 分享行程</button>
          </div>
        </article>
      `;
    }).join("");

    box.querySelectorAll("[data-open-venue]").forEach(btn => {
      btn.addEventListener("click", () => openDetailModal(btn.getAttribute("data-open-venue")));
    });
    box.querySelectorAll("[data-save-route]").forEach(btn => {
      btn.addEventListener("click", () => {
        const route = ITINERARIES.find(x => x.id === btn.getAttribute("data-save-route"));
        if (!route) return;
        route.steps.forEach(s => { if (VENUE_MAP[s.venueId]) state.savedIds.add(s.venueId); });
        persistAllUserData();
        updateBadges();
        renderVenues();
        showToast(`已將「${route.title}」全部 ${route.steps.length} 個地點加入清單！`);
      });
    });
    box.querySelectorAll("[data-share-route]").forEach(btn => {
      btn.addEventListener("click", () => {
        const route = ITINERARIES.find(x => x.id === btn.getAttribute("data-share-route"));
        if (!route) return;
        const txt = `【${route.title}】\n預算：${route.budget}｜需時：${route.duration}\n\n` +
          route.steps.map((s, i) => {
            const v = VENUE_MAP[s.venueId];
            return `${i + 1}. ${s.time} ${v ? v.name : ""}\n   交通：${v ? v.mtr : ""}\n   貼士：${s.tip}`;
          }).join("\n\n");
        shareOrCopy(route.title, txt);
      });
    });
  }

  function renderCyclingRoutes() {
    document.querySelectorAll("[data-bike-region]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-bike-region") === state.bikeRegion);
    });

    const list = CYCLING_ROUTES.filter(b => state.bikeRegion === "all" || b.region === state.bikeRegion);
    const box = document.getElementById("cycling-container");

    box.innerHTML = list.map(b => {
      const linkedVenues = (b.venueIds || []).map(id => VENUE_MAP[id]).filter(Boolean);
      return `
        <article class="route-card">
          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="badges">
              <span class="badge ${esc(b.levelCls)}">${esc(b.level)}</span>
              <span class="badge badge-muted">${esc(b.region)}</span>
              <span class="badge badge-muted">${esc(b.ages)}</span>
            </div>
            <h3 style="margin:0;font-size:16px;font-weight:700;line-height:1.35;">${esc(b.title)}</h3>
            <div class="bike-meta-grid">
              <div><strong>距離：</strong>${esc(b.distance)}</div>
              <div><strong>預計需時：</strong>${esc(b.duration)}</div>
            </div>
            <div style="font-size:12.5px;display:flex;flex-direction:column;gap:5px;line-height:1.5;">
              <div><strong>🚇 交通起終點：</strong>${esc(b.mtr)}</div>
              <div><strong>🚲 租車／自備：</strong>${esc(b.rental)}</div>
              <div><strong>🍼 補給與洗手間：</strong>${esc(b.supply)}</div>
              <div class="detail-section" style="padding:8px 10px;font-size:12px;"><strong>實戰貼士：</strong>${esc(b.tip)}</div>
            </div>
            ${linkedVenues.length ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${linkedVenues.map(v => `<button type="button" class="badge badge-primary" style="cursor:pointer;padding:4px 9px;" data-open-venue="${esc(v.id)}">睇場地：${esc(v.shortName || v.name)} →</button>`).join("")}
              </div>
            ` : ""}
          </div>
          <div class="action-row" style="padding-top:8px;border-top:1px solid var(--border-subtle);">
            <button type="button" class="btn" data-share-bike="${esc(b.id)}" style="min-height:36px;font-size:12.5px;">${ICONS.share} 分享單車路線給家人</button>
          </div>
        </article>
      `;
    }).join("");

    box.querySelectorAll("[data-open-venue]").forEach(btn => {
      btn.addEventListener("click", () => openDetailModal(btn.getAttribute("data-open-venue")));
    });
    box.querySelectorAll("[data-share-bike]").forEach(btn => {
      btn.addEventListener("click", () => {
        const b = CYCLING_ROUTES.find(x => x.id === btn.getAttribute("data-share-bike"));
        if (!b) return;
        const txt = `【親子單車路線：${b.title}】\n難度：${b.level}｜距離：${b.distance}｜年齡：${b.ages}\n交通：${b.mtr}\n租車：${b.rental}\n補給：${b.supply}\n貼士：${b.tip}`;
        shareOrCopy(b.title, txt);
      });
    });
  }

  function renderMaintCalendar() {
    const wkNames = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
    const sub = document.getElementById("maint-week-subtitle");
    sub.textContent = `今日（香港時間）：${HK_NOW.month}月${HK_NOW.day}日（${wkNames[HK_NOW.weekday]}・本月第 ${HK_NOW.weekOfMonth} 週），亮燈卡片代表今日上午保養`;

    const groups = [
      { key: "13-1", title: "每月第 1、3 個星期一上午", weeks: [1, 3], day: 1 },
      { key: "24-1", title: "每月第 2、4 個星期一上午", weeks: [2, 4], day: 1 },
      { key: "13-2", title: "每月第 1、3 個星期二上午", weeks: [1, 3], day: 2 },
      { key: "24-2", title: "每月第 2、4 個星期二上午", weeks: [2, 4], day: 2 },
      { key: "13-3", title: "每月第 1、3 個星期三上午", weeks: [1, 3], day: 3 },
      { key: "24-3", title: "每月第 2、4 個星期三上午", weeks: [2, 4], day: 3 },
      { key: "13-4", title: "每月第 1、3 個星期四上午", weeks: [1, 3], day: 4 },
      { key: "24-4", title: "每月第 2、4 個星期四上午", weeks: [2, 4], day: 4 }
    ];

    const mGrid = document.getElementById("maint-calendar-grid");
    mGrid.innerHTML = groups.map(g => {
      const venues = VENUES.filter(v => v.category === "lcsd" && v.maintRule && v.maintRule.day === g.day && v.maintRule.weeks[0] === g.weeks[0]);
      if (!venues.length) return "";
      const isToday = g.day === HK_NOW.weekday && g.weeks.includes(HK_NOW.weekOfMonth);
      return `
        <div class="maint-card ${isToday ? "is-today" : ""}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong>${esc(g.title)}</strong>
            ${isToday ? `<span class="badge badge-warn">今日保養中</span>` : `<span style="color:var(--fg-muted);font-size:11.5px;">${venues.length} 館</span>`}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;">
            ${venues.map(v => `<button type="button" data-maint-open="${esc(v.id)}" class="badge badge-muted" style="cursor:pointer;">${esc(v.shortName || v.name)}</button>`).join("")}
          </div>
        </div>
      `;
    }).join("");

    mGrid.querySelectorAll("[data-maint-open]").forEach(btn => {
      btn.addEventListener("click", () => openDetailModal(btn.getAttribute("data-maint-open")));
    });
  }

  // ---------------- TAB 3: Parenting Toolbox ----------------
  function renderToolsTab() {
    if (state.toolSub === "story") renderStorytimes();
    if (state.toolSub === "mtr") renderMtrLiftGuide();
    if (state.toolSub === "pack") renderPackingList();
    if (state.toolSub === "nursing") renderNursingMalls();
    if (state.toolSub === "links") renderOfficialLinks();
  }

  function renderStorytimes() {
    document.querySelectorAll("[data-story-region]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-story-region") === state.storyRegion);
    });
    const list = LIBRARY_STORYTIMES.filter(s => state.storyRegion === "all" || s.region === state.storyRegion);
    const grid = document.getElementById("story-grid");

    grid.innerHTML = list.map(s => {
      const paired = s.venueId ? VENUE_MAP[s.venueId] : null;
      return `
        <div class="detail-section">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px;">
            <strong style="font-size:14.5px;">${esc(s.name)}</strong>
            <span class="badge badge-free" style="flex-shrink:0;">全免</span>
          </div>
          <div class="badges">
            <span class="badge badge-muted">${esc(s.district)}</span>
            <span class="badge badge-primary">${esc(s.lang)}</span>
            <span class="badge badge-muted">${esc(s.ages)}</span>
          </div>
          <div style="font-size:12.5px;color:var(--fg);"><strong>🕒 常規時間：</strong>${esc(s.schedule)}</div>
          <div style="font-size:12px;color:var(--primary);font-weight:600;">${ICONS.train} ${esc(s.mtr)}</div>
          <div style="font-size:12px;color:var(--fg-muted);">${esc(s.note)}</div>
          ${paired ? `
            <div style="margin-top:2px;">
              <button type="button" data-open-venue="${esc(paired.id)}" class="btn btn-success-soft" style="min-height:32px;font-size:12px;width:100%;">順遊配對場地：${esc(paired.shortName || paired.name)} →</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-open-venue]").forEach(btn => {
      btn.addEventListener("click", () => openDetailModal(btn.getAttribute("data-open-venue")));
    });
  }

  function renderMtrLiftGuide() {
    document.querySelectorAll("[data-mtr-line]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-mtr-line") === state.mtrLine);
    });
    const q = state.mtrSearch.trim().toLowerCase();
    const list = MTR_LIFT_GUIDE.filter(m => {
      if (state.mtrLine !== "all" && m.line !== state.mtrLine) return false;
      if (q) {
        const hay = `${m.station} ${m.line} ${m.lifts} ${m.trap} ${m.carTip}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grid = document.getElementById("mtr-lifts-grid");
    if (list.length === 0) {
      grid.innerHTML = `<div class="detail-section" style="grid-column:1/-1;text-align:center;color:var(--fg-muted);">找不到相符港鐵站，試試輸入簡短站名（如「尖沙咀」「天后」「啟德」）。</div>`;
      return;
    }

    grid.innerHTML = list.map(m => {
      const hasWarn = m.trap.includes("🚨") || m.trap.includes("⚠️") || m.lifts.includes("無升降機");
      const telHref = m.phone ? `tel:${m.phone.replace(/\s+/g, "")}` : "";
      return `
        <div class="mtr-lift-card ${hasWarn ? "has-warning" : ""}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="font-size:15px;">🚇 ${esc(m.station)}</strong>
            <div class="badges">
              <span class="badge badge-muted">${esc(m.line)}</span>
              ${hasWarn ? `<span class="badge badge-warn">BB車留意</span>` : `<span class="badge badge-free">好推</span>`}
            </div>
          </div>
          <div><strong>✅ 升降機／平路出口：</strong>${esc(m.lifts)}</div>
          <div style="color:${hasWarn ? "var(--warning)" : "var(--fg-muted)"};line-height:1.45;"><strong>實戰備忘：</strong>${esc(m.trap)}</div>
          <div style="font-size:12px;color:var(--fg-muted);display:flex;flex-wrap:wrap;gap:6px 12px;">
            <span><strong>月台：</strong>${esc(m.carTip)}</span>
            <span><strong>無障礙廁所：</strong>${esc(m.toilet)}</span>
          </div>
          ${m.phone ? `<div><a href="${telHref}" class="text-link-btn" style="padding:0;font-size:12px;">📞 致電車站查詢升降機狀況（${esc(m.phone)}）</a></div>` : ""}
        </div>
      `;
    }).join("");
  }

  function renderPackingList() {
    document.querySelectorAll("[data-pack]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-pack") === state.packMode);
    });
    const listObj = PACKING_LISTS[state.packMode] || PACKING_LISTS.basic;
    const customItems = state.customPack[state.packMode] || [];
    const allItems = [
      ...listObj.items.map((txt, idx) => ({ key: `d_${idx}`, txt, isCustom: false, cIdx: -1 })),
      ...customItems.map((txt, idx) => ({ key: `c_${idx}`, txt, isCustom: true, cIdx: idx }))
    ];
    const checkedMap = state.packChecked[state.packMode] || {};
    document.getElementById("packing-title").textContent = listObj.title;

    let doneCount = 0;
    const itemsHtml = allItems.map(item => {
      const checked = Boolean(checkedMap[item.key]);
      if (checked) doneCount++;
      return `
        <label class="check-row ${checked ? "checked" : ""}">
          <input type="checkbox" data-pack-key="${esc(item.key)}" ${checked ? "checked" : ""} />
          <span style="flex:1;">${esc(item.txt)}${item.isCustom ? ` <span class="badge badge-primary" style="font-size:10.5px;margin-left:4px;">自訂</span>` : ""}</span>
          ${item.isCustom ? `<button type="button" class="check-del-btn" data-del-custom="${item.cIdx}" aria-label="刪除自訂物品">刪除</button>` : ""}
        </label>
      `;
    }).join("");

    document.getElementById("packing-items").innerHTML = itemsHtml;
    document.getElementById("packing-progress-text").textContent = `${doneCount} / ${allItems.length} 項已準備`;
    document.getElementById("packing-progress-bar").style.width = `${allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0}%`;

    document.querySelectorAll("[data-pack-key]").forEach(cb => {
      cb.addEventListener("change", () => {
        const key = cb.getAttribute("data-pack-key");
        if (!state.packChecked[state.packMode]) state.packChecked[state.packMode] = {};
        state.packChecked[state.packMode][key] = cb.checked;
        persistAllUserData();
        renderPackingList();
      });
    });

    document.querySelectorAll("[data-del-custom]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const idx = Number(btn.getAttribute("data-del-custom"));
        if (!state.customPack[state.packMode]) return;
        state.customPack[state.packMode].splice(idx, 1);
        // Re-index custom checks cleanly for this mode
        if (state.packChecked[state.packMode]) {
          Object.keys(state.packChecked[state.packMode]).forEach(k => {
            if (k.startsWith("c_")) delete state.packChecked[state.packMode][k];
          });
        }
        persistAllUserData();
        renderPackingList();
        showToast("已刪除自訂執袋物品");
      });
    });
  }

  function addCustomPackItem() {
    const input = document.getElementById("pack-custom-input");
    const txt = (input.value || "").trim();
    if (!txt) return;
    if (!Array.isArray(state.customPack[state.packMode])) state.customPack[state.packMode] = [];
    state.customPack[state.packMode].push(txt);
    input.value = "";
    persistAllUserData();
    renderPackingList();
    showToast(`已新增「${txt}」到本清單！`);
  }

  function renderNursingMalls() {
    document.querySelectorAll("[data-nursing-region]").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-nursing-region") === state.nursingRegion);
    });
    const malls = NURSING_MALLS.filter(m => state.nursingRegion === "all" || m.region === state.nursingRegion);
    document.getElementById("nursing-malls-grid").innerHTML = malls.map(m => `
      <div class="detail-section">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:14.5px;">${esc(m.name)}</strong>
          <span class="badge badge-muted">${esc(m.district)}</span>
        </div>
        <div style="font-size:12px;color:var(--primary);font-weight:600;">${ICONS.train} ${esc(m.mtr)}</div>
        <div class="badges" style="margin-top:2px;">
          ${m.features.map(f => `<span class="badge badge-free">${esc(f)}</span>`).join("")}
        </div>
        <div style="font-size:12px;color:var(--fg-muted);">${esc(m.note)}</div>
      </div>
    `).join("");
  }

  function renderOfficialLinks() {
    document.getElementById("official-links-grid").innerHTML = OFFICIAL_LINKS.map(l => `
      <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" class="detail-section" style="transition:border-color 0.15s;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <strong style="font-size:14px;color:var(--fg);">${esc(l.title)}</strong>
          <span class="badge ${l.tag === "家長救急" ? "badge-error" : "badge-primary"}">${esc(l.tag)}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-muted);display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span>${esc(l.desc)}</span>
          <span style="color:var(--primary);flex-shrink:0;">${ICONS.external}</span>
        </div>
      </a>
    `).join("");
  }

  // ---------------- TAB 4: My Saved Shortlist & Parent Notes (Zero Bloat!) ----------------
  function renderSavedTab() {
    const saved = VENUES.filter(v => state.savedIds.has(v.id));
    const savedBox = document.getElementById("saved-list-container");
    const savedActions = document.getElementById("saved-list-actions");

    if (saved.length === 0) {
      savedBox.innerHTML = `<div class="detail-section" style="text-align:center;color:var(--fg-muted);">暫未收藏地點。於「探索」點擊心形圖示，或於「行程」整條路線加入清單！</div>`;
      savedActions.classList.add("hidden");
    } else {
      savedActions.classList.remove("hidden");
      savedBox.innerHTML = saved.map(v => {
        const cost = getCostInfo(v);
        const stroller = getStrollerInfo(v.strollerLevel);
        const st = getTodayStatus(v);
        const lifts = findMatchedMtrLifts(v.mtr);
        const liftSummary = lifts.length ? `🚇 ${lifts[0].station}：${lifts[0].lifts}` : "";
        return `
          <div class="detail-section" style="gap:6px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
              <div data-sv-open="${esc(v.id)}" style="cursor:pointer;min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;">
                <div class="badges">
                  <span class="badge ${cost.cls}">${esc(cost.label)}</span>
                  <span class="badge badge-muted">${esc(v.district)}</span>
                  <span class="badge ${stroller.cls}">${esc(stroller.short)}</span>
                  ${st ? `<span class="badge ${st.type === "closed" ? "badge-error" : "badge-warn"}">${st.type === "closed" ? "翻新暫停" : "今日上午保養"}</span>` : ""}
                </div>
                <div style="font-weight:700;font-size:14.5px;">${esc(v.name)}</div>
                <div style="font-size:12px;color:var(--fg-muted);">${esc(v.mtr)}</div>
                ${liftSummary ? `<div style="font-size:11.5px;color:var(--primary);font-weight:600;">${esc(liftSummary)}</div>` : ""}
              </div>
              <button type="button" data-sv-remove="${esc(v.id)}" class="text-link-btn" style="color:var(--error);flex-shrink:0;">移除</button>
            </div>
          </div>
        `;
      }).join("");
    }

    // Saved Private Notes List
    const noteEntries = Object.entries(state.notes)
      .filter(([id, txt]) => Boolean(VENUE_MAP[id]) && String(txt || "").trim().length > 0);
    const notesBox = document.getElementById("saved-notes-list");

    if (noteEntries.length === 0) {
      notesBox.innerHTML = `<div class="detail-section" style="text-align:center;color:var(--fg-muted);">未有私人筆記。打開任何場地詳情頁最底部的「我的親子實測筆記」，即可記錄泊車、攞籌或餐廳貼士。</div>`;
    } else {
      notesBox.innerHTML = noteEntries.map(([id, txt]) => {
        const v = VENUE_MAP[id];
        return `
          <div class="detail-section" style="cursor:pointer;" data-sv-open="${esc(v.id)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <strong style="font-size:14px;">${esc(v.name)}</strong>
              <span class="badge badge-muted">${esc(v.district)}</span>
            </div>
            <div style="font-size:12.5px;color:var(--fg-muted);white-space:pre-wrap;">${esc(txt)}</div>
          </div>
        `;
      }).join("");
    }

    document.querySelectorAll("[data-sv-open]").forEach(el => {
      el.addEventListener("click", () => openDetailModal(el.getAttribute("data-sv-open")));
    });
    document.querySelectorAll("[data-sv-remove]").forEach(btn => {
      btn.addEventListener("click", () => {
        toggleSave(btn.getAttribute("data-sv-remove"));
        renderSavedTab();
      });
    });
  }

  // ---------------- Venue Detail Modal (with Auto MTR Lift Hints, Nearby Combos, Rainy Plan B & Notes) ----------------
  function openDetailModal(id) {
    const v = VENUE_MAP[id];
    if (!v) return;
    const cost = getCostInfo(v);
    const stroller = getStrollerInfo(v.strollerLevel);
    const isSaved = state.savedIds.has(v.id);
    const status = getTodayStatus(v);
    const dist = getVenueDistance(v);
    const freeAlts = (v.freeAltIds || []).map(aid => VENUE_MAP[aid]).filter(Boolean);
    const nearbyCombos = findNearbyFreeVenues(v, 2.0, 3);
    const rainyPlanB = findRainyPlanB(v);
    const matchedLifts = findMatchedMtrLifts(v.mtr);
    const noteVal = state.notes[v.id] || "";
    const telHref = v.phone ? `tel:${v.phone.replace(/\s+/g, "")}` : "";

    document.getElementById("detail-body").innerHTML = `
      <div class="modal-header">
        <div style="min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div class="badges">
            <span class="badge ${cost.cls}">${esc(cost.label)}</span>
            <span class="badge badge-cat-${esc(v.category)}">${esc(v.categoryLabel)}</span>
            <span class="badge badge-muted">${esc(v.region)} · ${esc(v.district)}</span>
            ${dist !== null ? `<span class="badge badge-primary">距你 ${formatDist(dist)}</span>` : ""}
          </div>
          <h3 id="detail-title" style="margin:0;font-size:18px;font-weight:800;line-height:1.3;">${esc(v.name)}</h3>
          <div style="font-size:12.5px;color:var(--fg-muted);">${ICONS.pin} ${esc(v.address)}</div>
        </div>
        <button type="button" class="close-btn" data-close-modal="detail-modal" aria-label="關閉">${ICONS.close}</button>
      </div>

      <div class="modal-stack">
        ${status ? `
          <div class="alert-box ${status.type === "closed" ? "danger" : "warn"}">
            ${ICONS.alert}<span><strong>${status.type === "closed" ? "暫停開放中：" : "今日保養日提示："}</strong>${esc(status.label)}</span>
          </div>
        ` : ""}

        ${v.notice && !status ? `<div class="alert-box warn">${ICONS.alert}<span>${esc(v.notice)}</span></div>` : ""}

        <!-- Save & Share Quick Action Strip -->
        <div class="action-row" style="padding-top:0;">
          <button type="button" id="detail-save-btn" class="btn ${isSaved ? "btn-danger-soft" : "btn-primary"}">
            ${ICONS.heart(isSaved)} ${isSaved ? "已收藏在清單" : "加入週末清單"}
          </button>
          <button type="button" id="detail-share-top" class="btn">
            ${ICONS.share} 分享給家人
          </button>
        </div>

        <div class="facts-grid">
          <div class="fact-box"><div class="fact-label">收費</div><div class="fact-value">${esc(v.costLabel)}</div></div>
          <div class="fact-box"><div class="fact-label">適合年齡</div><div class="fact-value">${esc(v.ageLabel)}</div></div>
          <div class="fact-box"><div class="fact-label">環境</div><div class="fact-value">${esc(v.env)}</div></div>
          <div class="fact-box"><div class="fact-label">${v.areaSqm ? "參考面積" : "育嬰配套"}</div><div class="fact-value">${v.areaSqm ? (v.areaSqm >= 1000 ? (v.areaSqm / 1000).toFixed(1) + "k ㎡" : v.areaSqm + " ㎡") : (v.nursingRoom ? "設育嬰室" : "鄰近商場")}</div></div>
        </div>

        <div class="detail-section">
          <div style="font-weight:700;">好玩亮點與設施</div>
          <ul class="bullet-list" style="color:var(--fg);">
            ${v.theme ? `<li><span class="bullet-dot">·</span><span><strong>設計主題：</strong>${esc(v.theme)}</span></li>` : ""}
            ${v.highlights.map(h => `<li><span class="bullet-dot">·</span><span>${esc(h)}</span></li>`).join("")}
          </ul>
        </div>

        ${freeAlts.length > 0 ? `
          <div class="detail-section free-highlight">
            <div style="font-weight:700;color:var(--success);">免費平替推介（省錢又好玩！）</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${freeAlts.map(a => `<button type="button" data-jump-venue="${esc(a.id)}" class="btn btn-success-soft" style="min-height:34px;font-size:12px;">${esc(a.name)} →</button>`).join("")}
            </div>
          </div>
        ` : ""}

        <div class="detail-section stroller-${v.strollerLevel}">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="display:inline-flex;align-items:center;gap:5px;">${ICONS.stroller} BB車友善評級：${esc(stroller.label)}</strong>
            <span class="badge badge-muted">${v.nursingRoom ? "設育嬰室／換片板" : "建議鄰近商場換片"}</span>
          </div>
          <div style="font-size:13px;line-height:1.55;">${esc(v.strollerNote)}</div>
        </div>

        <div class="detail-section">
          <div style="font-weight:700;display:flex;align-items:center;gap:5px;">${ICONS.train} 交通攻略</div>
          <div><strong>港鐵／輕鐵／渡輪：</strong>${esc(v.mtr)}</div>
          <div><strong>巴士／小巴：</strong>${esc(v.bus)}</div>
          <div><strong>泊車參考：</strong>${esc(v.parking)}</div>

          ${matchedLifts.length ? matchedLifts.map(m => {
            const hasWarn = m.trap.includes("🚨") || m.trap.includes("⚠️") || m.lifts.includes("無升降機");
            return `
              <div class="mtr-inline-hint ${hasWarn ? "has-warning" : ""}">
                <div><strong>🚇 ${esc(m.station)} BB車升降機出口：</strong>${esc(m.lifts)}</div>
                <div style="color:${hasWarn ? "var(--warning)" : "var(--fg-muted)"};">${esc(m.trap)}</div>
              </div>
            `;
          }).join("") : ""}

          <div class="action-row" style="margin-top:4px;">
            ${isIOS ? `<a href="${appleMapsUrl(v)}" target="_blank" rel="noopener noreferrer" class="btn">Apple 地圖導航 ${ICONS.external}</a>` : ""}
            <a href="${googleMapsUrl(v)}" target="_blank" rel="noopener noreferrer" class="btn">Google Maps 路線 ${ICONS.external}</a>
          </div>
        </div>

        ${rainyPlanB ? `
          <div class="detail-section">
            <div style="font-weight:700;">突然落雨？最近免費室內 Plan B</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span style="font-size:12.5px;">${esc(rainyPlanB.venue.name)}（距此約 ${formatDist(rainyPlanB.dist)}）</span>
              <button type="button" data-jump-venue="${esc(rainyPlanB.venue.id)}" class="btn btn-success-soft" style="min-height:32px;font-size:12px;">即睇室內場 →</button>
            </div>
          </div>
        ` : ""}

        ${nearbyCombos.length > 0 ? `
          <div class="detail-section">
            <div style="font-weight:700;">附近 2 公里內順遊（全免費！）</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${nearbyCombos.map(x => `<button type="button" data-jump-venue="${esc(x.venue.id)}" class="badge badge-muted" style="cursor:pointer;padding:5px 9px;">${esc(x.venue.name)} · ${formatDist(x.dist)} →</button>`).join("")}
            </div>
          </div>
        ` : ""}

        <div class="detail-section">
          <div style="font-weight:700;display:flex;align-items:center;gap:5px;">${ICONS.clock} 開放時間與入場須知</div>
          <div><strong>費用：</strong>${esc(v.priceDetail)}</div>
          <div><strong>開放時間：</strong>${esc(v.hours)}</div>
          ${v.admission ? `<div><strong>入場方式：</strong>${esc(v.admission)}${v.capacity ? `（限額 ${v.capacity} 人）` : ""}</div>` : ""}
          ${v.maintDay ? `<div style="color:var(--warning);font-weight:600;"><strong>定期保養日：</strong>${esc(v.maintDay)}（遇公眾假期順延至下一工作日）</div>` : ""}
          ${v.phone ? `<div style="margin-top:4px;"><a href="${telHref}" class="btn" style="min-height:36px;width:100%;">${ICONS.phone} 致電場地查詢（${esc(v.phone)}）</a></div>` : ""}
        </div>

        <!-- Private Parent Note -->
        <div class="detail-section">
          <div style="font-weight:700;">我的親子實測筆記（僅保存在你的手機）</div>
          <textarea id="detail-note-input" class="note-textarea" placeholder="記下攞籌時間、泊車位、邊間餐廳近、冷氣凍唔凍...">${esc(noteVal)}</textarea>
          <button type="button" id="detail-save-note" class="btn" style="min-height:34px;font-size:12px;">儲存筆記</button>
        </div>
      </div>
    `;

    openModal("detail-modal");

    document.getElementById("detail-save-btn").addEventListener("click", () => {
      toggleSave(v.id);
      openDetailModal(v.id);
    });
    document.getElementById("detail-share-top").addEventListener("click", () => {
      shareOrCopy(v.name, formatShareText(v));
    });
    document.getElementById("detail-save-note").addEventListener("click", () => {
      const txt = document.getElementById("detail-note-input").value.trim();
      if (txt) state.notes[v.id] = txt;
      else delete state.notes[v.id];
      persistAllUserData();
      renderVenues();
      if (state.tab === "saved") renderSavedTab();
      showToast(txt ? "已儲存你的親子實測筆記！" : "已清除該場地筆記");
    });
    document.querySelectorAll("[data-jump-venue]").forEach(btn => {
      btn.addEventListener("click", () => openDetailModal(btn.getAttribute("data-jump-venue")));
    });
    document.querySelectorAll("#detail-body [data-close-modal]").forEach(btn => {
      btn.addEventListener("click", () => closeModal("detail-modal"));
    });
  }

  function formatShareText(v) {
    const stroller = getStrollerInfo(v.strollerLevel);
    const lifts = findMatchedMtrLifts(v.mtr);
    const liftLine = lifts.length ? `港鐵升降機出口（${lifts[0].station}）：${lifts[0].lifts}` : null;
    return [
      `【${v.name}】(${v.district} · ${v.costLabel})`,
      `地址：${v.address}`,
      `交通：${v.mtr}`,
      liftLine,
      `BB車：${stroller.label} — ${v.strollerNote}`,
      v.maintDay ? `保養日提醒：${v.maintDay}` : `時間：${v.hours}`,
      `地圖：${googleMapsUrl(v)}`
    ].filter(Boolean).join("\n");
  }

  function toggleSave(id) {
    if (state.savedIds.has(id)) {
      state.savedIds.delete(id);
      showToast("已從週末清單移除");
    } else {
      state.savedIds.add(id);
      showToast("已加入週末放電清單");
    }
    persistAllUserData();
    updateBadges();
    renderVenues();
    if (state.tab === "saved") renderSavedTab();
  }

  // ---------------- Web Share API + iOS Clipboard Fallback ----------------
  function shareOrCopy(title, text) {
    if (navigator.share) {
      navigator.share({ title, text }).catch((err) => {
        if (err && err.name !== "AbortError") copyText(text, "已複製資料，可直接貼到 WhatsApp！");
      });
      return;
    }
    copyText(text, "已複製資料，可直接貼到 WhatsApp！");
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => iosFallbackCopy(text, successMsg));
    } else {
      iosFallbackCopy(text, successMsg);
    }
  }

  function iosFallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.contentEditable = "true";
    ta.readOnly = false;
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.setSelectionRange(0, text.length);
    try {
      const ok = document.execCommand("copy");
      showToast(ok ? successMsg : "請長按選取並手動複製");
    } catch {
      showToast("請手動複製內容");
    }
    document.body.removeChild(ta);
  }

  // ---------------- 18-District Modal ----------------
  function openDistrictModal() {
    const groups = [
      { name: "香港島", list: DISTRICTS_BY_REGION["香港島"] },
      { name: "九龍", list: DISTRICTS_BY_REGION["九龍"] },
      { name: "新界東", list: DISTRICTS_BY_REGION["新界東"] },
      { name: "新界西及離島", list: [...DISTRICTS_BY_REGION["新界西"], ...DISTRICTS_BY_REGION["離島"]] }
    ];
    const grid = document.getElementById("district-modal-grid");
    grid.innerHTML = groups.map(g => `
      <div class="district-group">
        <div class="district-group-title">${esc(g.name)}</div>
        <div class="district-pills">
          ${g.list.map(d => {
            const all = VENUES.filter(v => v.district === d);
            const free = all.filter(v => v.costType === "free").length;
            const active = state.district === d;
            return `
              <button type="button" data-pick-district="${esc(d)}" class="district-item ${active ? "active" : ""}">
                <span>${esc(d)}</span>
                <span class="badge ${active ? "badge-muted" : "badge-free"}" style="${active ? "background:rgba(255,255,255,0.22);color:inherit;border:none;" : ""}">${free}/${all.length}</span>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `).join("");

    grid.querySelectorAll("[data-pick-district]").forEach(btn => {
      btn.addEventListener("click", () => {
        const d = btn.getAttribute("data-pick-district");
        if (state.district === d) {
          state.district = "all";
          state.region = "all";
        } else {
          state.district = d;
          state.region = REGION_OF_DISTRICT[d];
        }
        syncControls();
        renderVenues();
        closeModal("district-modal");
      });
    });

    openModal("district-modal");
  }

  // ---------------- Smart Outing Picker ----------------
  function runPicker() {
    const weather = document.getElementById("pick-weather").value;
    const budget = document.getElementById("pick-budget").value;
    const age = document.getElementById("pick-age").value;
    const strollerMin = Number(document.getElementById("pick-stroller").value);
    const region = document.getElementById("pick-region").value;
    const targetAge = { toddler: "0-3", kindy: "4-6", primary: "6-9" }[age];

    const pool = VENUES.filter(v => {
      if (getTodayStatus(v) !== null) return false;
      if (weather === "rain" && !v.env.includes("室內")) return false;
      if (budget === "free" && v.costType !== "free") return false;
      if (budget === "free_low" && v.costType === "paid") return false;
      if (!v.ages.includes(targetAge)) return false;
      if (v.strollerLevel < strollerMin) return false;
      if (region !== "all" && v.region !== region) return false;
      return true;
    });

    pool.sort((a, b) => {
      const distBonusA = state.userLoc ? Math.max(0, 20 - (getVenueDistance(a) ?? 20)) : 0;
      const distBonusB = state.userLoc ? Math.max(0, 20 - (getVenueDistance(b) ?? 20)) : 0;
      const sA = (a.costType === "free" ? 45 : a.costType === "low" ? 22 : 0) + (a.recommended ? 22 : 0) + a.strollerLevel * 5 + distBonusA + Math.random() * 18;
      const sB = (b.costType === "free" ? 45 : b.costType === "low" ? 22 : 0) + (b.recommended ? 22 : 0) + b.strollerLevel * 5 + distBonusB + Math.random() * 18;
      return sB - sA;
    });

    const picks = pool.slice(0, 3);
    const box = document.getElementById("picker-results");
    if (picks.length === 0) {
      box.innerHTML = `<div class="detail-section" style="text-align:center;color:var(--fg-muted);">暫無完全符合條件的開放場地，試試放寬區域或預算再推薦！</div>`;
      return;
    }

    box.innerHTML = picks.map((v, idx) => {
      const cost = getCostInfo(v);
      const stroller = getStrollerInfo(v.strollerLevel);
      const dist = getVenueDistance(v);
      return `
        <div data-pick-open="${esc(v.id)}" class="detail-section" style="cursor:pointer;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <div class="badges">
              <span class="step-num" style="width:20px;height:20px;font-size:11px;">${idx + 1}</span>
              <span class="badge ${cost.cls}">${esc(cost.label)}</span>
              <span class="badge badge-muted">${esc(v.district)} · ${esc(v.env)}</span>
              ${dist !== null ? `<span class="badge badge-primary">${formatDist(dist)}</span>` : ""}
            </div>
            <span class="badge ${stroller.cls}">${esc(stroller.short)}</span>
          </div>
          <div style="font-weight:700;font-size:14.5px;">${esc(v.name)}</div>
          <div style="font-size:12.5px;color:var(--fg-muted);">${esc(v.highlights[0])}</div>
          <div style="font-size:12px;">${ICONS.train} ${esc(v.mtr)}</div>
        </div>
      `;
    }).join("");

    box.querySelectorAll("[data-pick-open]").forEach(el => {
      el.addEventListener("click", () => {
        closeModal("picker-modal");
        openDetailModal(el.getAttribute("data-pick-open"));
      });
    });
  }

  // ---------------- GPS Geolocation ----------------
  function requestNearMe() {
    if (state.userLoc) {
      state.userLoc = null;
      if (state.sort === "distance") state.sort = "free_first";
      syncControls();
      renderVenues();
      showToast("已取消距離定位");
      return;
    }
    if (!navigator.geolocation) {
      showToast("你的瀏覽器不支援 GPS 定位");
      return;
    }
    showToast("正在獲取你的位置...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        state.sort = "distance";
        syncControls();
        renderVenues();
        showToast("已按距離由近至遠排列！");
      },
      (err) => {
        if (err && err.code === 1) {
          showToast("未允許定位權限（請在系統設定允許 Safari 位置權限）");
        } else {
          showToast("暫時未能取得位置，請改用「18區」篩選");
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 180000 }
    );
  }

  // ---------------- Install Guide & Service Worker ----------------
  function setupInstallUX() {
    const installBtn = document.getElementById("btn-install");
    if (isStandalone && installBtn) installBtn.classList.add("hidden");

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      if (installBtn) installBtn.classList.remove("hidden");
    });

    window.addEventListener("appinstalled", () => {
      state.deferredPrompt = null;
      if (installBtn) installBtn.classList.add("hidden");
      closeModal("install-modal");
      showToast("已成功安裝到主畫面！");
    });
  }

  function openInstallModal() {
    const content = document.getElementById("install-modal-content");
    if (state.deferredPrompt) {
      content.innerHTML = `
        <div class="detail-section stroller-3">
          <strong>可直接一鍵安裝為手機 App</strong>
          <div>安裝後可從主畫面全螢幕開啟，並支援離線查閱全港 ${VENUES.length} 個放電場地、單車路線、圖書館故事時間及港鐵升降機出口。</div>
        </div>
        <button type="button" id="btn-trigger-native-install" class="btn btn-primary" style="width:100%;">立即安裝到主畫面</button>
      `;
      openModal("install-modal");
      document.getElementById("btn-trigger-native-install").addEventListener("click", async () => {
        if (!state.deferredPrompt) return;
        state.deferredPrompt.prompt();
        await state.deferredPrompt.userChoice;
        state.deferredPrompt = null;
      });
      return;
    }

    if (isIOSInApp) {
      content.innerHTML = `
        <div class="alert-box danger">
          ${ICONS.alert}<span><strong>偵測到你正在 App 內置瀏覽器開啟（如 WhatsApp／IG／Chrome）！</strong><br>iOS 限制必須使用 <strong>Safari</strong> 先可以加到主畫面當 App 用。</span>
        </div>
        <div class="step-card"><span class="step-num">1</span><div>點選畫面右下角或右上角的 <strong>「在 Safari 開啟」</strong>（或複製網址貼到 Safari）。</div></div>
        <div class="step-card"><span class="step-num">2</span><div>在 Safari 點底部 <strong>分享按鈕（方格向上箭頭）</strong>。</div></div>
        <div class="step-card"><span class="step-num">3</span><div>向下滑點選 <strong>「加入主畫面」→「加入」</strong> 即可全螢幕使用！</div></div>
        <button type="button" id="btn-copy-url-safari" class="btn btn-primary" style="width:100%;">複製本頁網址（貼去 Safari 開啟）</button>
      `;
      openModal("install-modal");
      document.getElementById("btn-copy-url-safari").addEventListener("click", () => {
        copyText(window.location.href, "已複製網址，請貼到 Safari 開啟！");
      });
      return;
    }

    content.innerHTML = `
      <div class="detail-section stroller-3">
        <strong>iPhone / iPad（Safari）加入主畫面 3 步曲</strong>
        <div>加入後會以專屬圖示出現在桌面，支援全螢幕、防縮放、離線查閱（地鐵都睇到港鐵升降機出口及場地）。</div>
      </div>
      <div class="step-card"><span class="step-num">1</span><div>確認你正使用 <strong>Safari</strong> 開啟本頁，點選螢幕底部工具列的 <strong>分享按鈕</strong>（${ICONS.share} 方格向上箭頭）。</div></div>
      <div class="step-card"><span class="step-num">2</span><div>在選單向下滑，點選 <strong>「加入主畫面」(Add to Home Screen)</strong>。</div></div>
      <div class="step-card"><span class="step-num">3</span><div>確認名稱為「<strong>童樂港灣</strong>」後點右上角 <strong>「加入」</strong> 即完成！</div></div>
      <div class="detail-section" style="font-size:12px;color:var(--fg-muted);">
        <strong>Android Chrome 用戶：</strong>點右上角「⋮」選單 →「安裝應用程式」或「加到主畫面」。
      </div>
    `;
    openModal("install-modal");
  }

  function registerSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(window.location.protocol)) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((reg) => {
      function promptUpdate(worker) {
        state.waitingSW = worker;
        document.getElementById("update-banner").classList.remove("hidden");
      }
      if (reg.waiting) promptUpdate(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) promptUpdate(nw);
        });
      });
    }).catch(() => {});

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }

  // ---------------- Toast ----------------
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  // ---------------- Event Wiring ----------------
  function resetAll() {
    state.search = "";
    state.category = "all";
    state.freeOnly = false;
    state.avoidMaint = false;
    state.tags.clear();
    state.region = "all";
    state.district = "all";
    state.strollerMin = "all";
    state.sort = state.userLoc ? "distance" : "free_first";
    syncControls();
    renderVenues();
  }

  function bindEvents() {
    // 4-Tab switching (Desktop + Mobile)
    document.querySelectorAll("[data-tab-btn]").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab-btn")));
    });

    // Sub-tabs inside Routes & Tools
    document.querySelectorAll("[data-route-sub]").forEach(btn => {
      btn.addEventListener("click", () => switchRouteSub(btn.getAttribute("data-route-sub")));
    });
    document.querySelectorAll("[data-tool-sub]").forEach(btn => {
      btn.addEventListener("click", () => switchToolSub(btn.getAttribute("data-tool-sub")));
    });

    // Hero 4 Colorful Quick-Action Tiles
    document.getElementById("qa-rainy").addEventListener("click", () => {
      state.freeOnly = true;
      state.category = "all";
      state.tags.clear();
      state.tags.add("rainy");
      syncControls();
      renderVenues();
      document.getElementById("venues-container").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("已篩選：全港免費冷氣室內場地！");
    });
    document.getElementById("qa-parks").addEventListener("click", () => {
      state.freeOnly = true;
      state.category = "park";
      state.tags.clear();
      syncControls();
      renderVenues();
      document.getElementById("venues-container").scrollIntoView({ behavior: "smooth", block: "start" });
      showToast("已篩選：全港免費公園與共融遊樂場！");
    });
    document.getElementById("qa-cycling").addEventListener("click", () => {
      switchTab("routes");
      switchRouteSub("cycling");
    });
    document.getElementById("qa-mtr").addEventListener("click", () => {
      switchTab("tools");
      switchToolSub("mtr");
    });

    // Explore controls
    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderVenues();
    });
    document.getElementById("btn-clear-search").addEventListener("click", () => {
      state.search = "";
      document.getElementById("search-input").value = "";
      renderVenues();
    });
    document.getElementById("btn-free-only").addEventListener("click", () => {
      state.freeOnly = !state.freeOnly;
      syncControls();
      renderVenues();
    });
    document.getElementById("btn-near-me").addEventListener("click", requestNearMe);
    document.getElementById("btn-open-districts").addEventListener("click", openDistrictModal);
    document.getElementById("btn-mobile-filters").addEventListener("click", (e) => {
      const sec = document.getElementById("secondary-filters");
      const closed = sec.classList.toggle("mobile-filters-closed");
      e.currentTarget.setAttribute("aria-expanded", String(!closed));
    });

    document.querySelectorAll("[data-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.category = btn.getAttribute("data-cat");
        if (state.category === "paid") state.freeOnly = false;
        syncControls();
        renderVenues();
      });
    });
    document.querySelectorAll("[data-tag]").forEach(btn => {
      btn.addEventListener("click", () => {
        const tag = btn.getAttribute("data-tag");
        if (state.tags.has(tag)) state.tags.delete(tag);
        else state.tags.add(tag);
        syncControls();
        renderVenues();
      });
    });
    document.getElementById("btn-avoid-maint").addEventListener("click", () => {
      state.avoidMaint = !state.avoidMaint;
      syncControls();
      renderVenues();
    });

    document.getElementById("filter-region").addEventListener("change", (e) => {
      state.region = e.target.value;
      state.district = "all";
      syncControls();
      renderVenues();
    });
    document.getElementById("filter-district").addEventListener("change", (e) => {
      state.district = e.target.value;
      if (state.district !== "all") state.region = REGION_OF_DISTRICT[state.district];
      syncControls();
      renderVenues();
    });
    document.getElementById("filter-stroller").addEventListener("change", (e) => {
      state.strollerMin = e.target.value;
      renderVenues();
    });
    document.getElementById("filter-sort").addEventListener("change", (e) => {
      const val = e.target.value;
      if (val === "distance" && !state.userLoc) {
        requestNearMe();
        return;
      }
      state.sort = val;
      renderVenues();
    });

    document.getElementById("btn-reset-all").addEventListener("click", resetAll);
    document.getElementById("btn-empty-reset").addEventListener("click", resetAll);
    document.getElementById("view-grid-btn").addEventListener("click", () => {
      state.viewMode = "grid";
      syncControls();
      renderVenues();
    });
    document.getElementById("view-compact-btn").addEventListener("click", () => {
      state.viewMode = "compact";
      syncControls();
      renderVenues();
    });

    // Routes Tab filters
    document.querySelectorAll("[data-route-region]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.routeRegion = btn.getAttribute("data-route-region");
        renderItineraries();
      });
    });
    document.querySelectorAll("[data-bike-region]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.bikeRegion = btn.getAttribute("data-bike-region");
        renderCyclingRoutes();
      });
    });

    // Tools Tab controls
    document.querySelectorAll("[data-story-region]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.storyRegion = btn.getAttribute("data-story-region");
        renderStorytimes();
      });
    });
    document.getElementById("mtr-search-input").addEventListener("input", (e) => {
      state.mtrSearch = e.target.value;
      renderMtrLiftGuide();
    });
    document.querySelectorAll("[data-mtr-line]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.mtrLine = btn.getAttribute("data-mtr-line");
        renderMtrLiftGuide();
      });
    });
    document.querySelectorAll("[data-pack]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.packMode = btn.getAttribute("data-pack");
        renderPackingList();
      });
    });
    document.getElementById("btn-reset-checklist").addEventListener("click", () => {
      state.packChecked[state.packMode] = {};
      persistAllUserData();
      renderPackingList();
      showToast("已重設本清單勾選狀態");
    });
    document.getElementById("btn-add-pack-item").addEventListener("click", addCustomPackItem);
    document.getElementById("pack-custom-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addCustomPackItem();
      }
    });
    document.querySelectorAll("[data-nursing-region]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.nursingRegion = btn.getAttribute("data-nursing-region");
        renderNursingMalls();
      });
    });

    // Saved Tab actions
    document.getElementById("btn-share-shortlist").addEventListener("click", () => {
      const saved = VENUES.filter(v => state.savedIds.has(v.id));
      const url = `${window.location.origin}${window.location.pathname}#list=${saved.map(v => v.id).join(",")}`;
      const text = "【週末親子放電清單】\n\n" +
        saved.map((v, i) => `${i + 1}. ${formatShareText(v)}`).join("\n\n") +
        `\n\n直接打開我的清單：${url}`;
      shareOrCopy("週末親子放電清單", text);
    });
    document.getElementById("btn-copy-list-link").addEventListener("click", () => {
      const url = `${window.location.origin}${window.location.pathname}#list=${[...state.savedIds].join(",")}`;
      copyText(url, "已複製清單連結（家人打開即可匯入）！");
    });
    document.getElementById("btn-clear-saved").addEventListener("click", () => {
      state.savedIds.clear();
      persistAllUserData();
      updateBadges();
      renderVenues();
      renderSavedTab();
      showToast("已清空放電清單");
    });

    document.getElementById("btn-export-backup").addEventListener("click", () => {
      const payload = JSON.stringify({
        saved: [...state.savedIds],
        notes: state.notes,
        customPack: state.customPack
      });
      copyText(payload, "已複製完整備份碼，可貼到備忘錄或 WhatsApp 自己儲存！");
    });
    document.getElementById("btn-import-backup").addEventListener("click", () => {
      document.getElementById("import-textarea").value = "";
      openModal("import-modal");
    });
    document.getElementById("btn-confirm-import").addEventListener("click", () => {
      const raw = document.getElementById("import-textarea").value.trim();
      if (!raw) {
        showToast("請先貼上備份碼");
        return;
      }
      try {
        const obj = JSON.parse(raw);
        let importedCount = 0;
        if (Array.isArray(obj.saved)) {
          obj.saved.forEach(id => { if (VENUE_MAP[id]) { state.savedIds.add(id); importedCount++; } });
        }
        if (obj.notes && typeof obj.notes === "object") {
          Object.entries(obj.notes).forEach(([k, v]) => {
            if (VENUE_MAP[k] && typeof v === "string" && v.trim()) {
              state.notes[k] = v.trim();
              importedCount++;
            }
          });
        }
        if (obj.customPack && typeof obj.customPack === "object") {
          Object.entries(obj.customPack).forEach(([mode, arr]) => {
            if (PACKING_LISTS[mode] && Array.isArray(arr)) {
              const prev = new Set(state.customPack[mode] || []);
              arr.forEach(item => { if (typeof item === "string" && item.trim()) prev.add(item.trim()); });
              state.customPack[mode] = [...prev];
              importedCount++;
            }
          });
        }
        persistAllUserData();
        updateBadges();
        renderVenues();
        renderSavedTab();
        closeModal("import-modal");
        showToast(`還原成功！已合併 ${importedCount} 項個人紀錄`);
      } catch {
        showToast("備份碼格式不正確，請確認已完整複製 JSON");
      }
    });

    // Header & Modal controls
    document.getElementById("btn-theme").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const isDark = cur === "dark" || (!cur && window.matchMedia("(prefers-color-scheme: dark)").matches);
      applyTheme(isDark ? "light" : "dark");
    });

    document.getElementById("btn-install").addEventListener("click", openInstallModal);
    document.getElementById("btn-open-lcsd-guide").addEventListener("click", () => openModal("lcsd-modal"));
    document.getElementById("btn-open-picker").addEventListener("click", () => {
      openModal("picker-modal");
      runPicker();
    });
    document.getElementById("btn-run-picker").addEventListener("click", runPicker);
    document.getElementById("btn-clear-district-modal").addEventListener("click", () => {
      state.district = "all";
      state.region = "all";
      syncControls();
      renderVenues();
      closeModal("district-modal");
    });

    document.getElementById("btn-apply-update").addEventListener("click", () => {
      if (state.waitingSW) state.waitingSW.postMessage({ type: "SKIP_WAITING" });
      else window.location.reload();
    });

    document.querySelectorAll("[data-close-modal]").forEach(btn => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });
    document.querySelectorAll(".modal-backdrop").forEach(bd => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) closeModal(bd.id);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
  }

  // ---------------- Boot ----------------
  initTheme();
  populateDistrictSelect();
  renderSummary();
  syncControls();
  renderVenues();
  bindEvents();
  setupInstallUX();
  checkSharedListHash();
  fetchHKOWeather();
  registerSW();
})();
