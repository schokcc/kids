// ============================================================================
// 童樂港灣 PWA — 核心邏輯 (GitHub Pages + iOS Standalone 深度優化版)
// ============================================================================
(function () {
  "use strict";

  const { DISTRICTS_BY_REGION, REGION_OF_DISTRICT, VENUES } = window.HK_PLAY_DATA;
  const VENUE_MAP = Object.fromEntries(VENUES.map(v => [v.id, v]));

  const STORAGE_SAVED = "hk_kids_play_saved_v2";
  const STORAGE_THEME = "hk_kids_play_theme_v2";

  // ---------------- Environment Detection (iOS PWA critical) ----------------
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOSInApp = isIOS && (/CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram|Line|MicroMessenger|WhatsApp/i.test(ua) || !/Safari/i.test(ua));

  // ---------------- App State ----------------
  const state = {
    search: "",
    category: "all",       // all | lcsd | park | mall_free | museum | paid
    freeOnly: false,
    avoidMaint: false,
    tags: new Set(),       // rainy | stroller_best | near_mtr | toddler | primary | water_sand | nursing
    region: "all",
    district: "all",
    strollerMin: "all",
    sort: "free_first",    // free_first | distance | stroller_first | area_desc | district_asc
    viewMode: "grid",      // grid | compact
    userLoc: null,         // { lat, lng }
    savedIds: new Set(loadSaved()),
    deferredPrompt: null,
    waitingSW: null
  };

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED) || localStorage.getItem("hk_kids_play_saved_v1");
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(id => Boolean(VENUE_MAP[id])) : [];
    } catch { return []; }
  }

  function persistSaved() {
    try { localStorage.setItem(STORAGE_SAVED, JSON.stringify([...state.savedIds])); } catch {}
  }

  // Check URL hash for shared shortlist (#list=id1,id2)
  function checkSharedListHash() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#list=([a-zA-Z0-9,_-]+)$/);
    if (!match) return;
    const ids = match[1].split(",").filter(id => Boolean(VENUE_MAP[id]));
    if (ids.length > 0) {
      ids.forEach(id => state.savedIds.add(id));
      persistSaved();
      // Clean hash without triggering navigation jump
      if (history.replaceState) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setTimeout(() => {
        showToast(`已匯入分享的 ${ids.length} 個放電地點到你的清單！`);
        openSavedModal();
      }, 350);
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

  // ---------------- Distance Calculation (Haversine) ----------------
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

  // ---------------- Theme & Status Bar Sync (iOS) ----------------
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
    if (metaTheme) metaTheme.setAttribute("content", isDark ? "#0e1413" : "#f6f8f7");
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
    ["detail-modal", "picker-modal", "saved-modal", "district-modal", "lcsd-modal", "install-modal"].forEach(closeModal);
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
    if (level === 3) return { label: "BB車極方便", short: "BB車極方便", cls: "badge-free" };
    if (level === 2) return { label: "BB車尚可", short: "BB車尚可", cls: "badge-warn" };
    return { label: "不建議BB車", short: "不建議BB車", cls: "badge-error" };
  }

  function getCostInfo(v) {
    if (v.costType === "free") return { label: "免費 FREE", cls: "badge-free" };
    if (v.costType === "low") return { label: v.costLabel, cls: "badge-low" };
    return { label: v.costLabel, cls: "badge-paid" };
  }

  function googleMapsUrl(v) {
    if (typeof v.lat === "number" && typeof v.lng === "number") {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.name + " " + v.address)}&query_place_id=&center=${v.lat},${v.lng}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.name + " " + v.address + " 香港")}`;
  }

  function appleMapsUrl(v) {
    if (typeof v.lat === "number" && typeof v.lng === "number") {
      return `https://maps.apple.com/?q=${encodeURIComponent(v.name)}&ll=${v.lat},${v.lng}`;
    }
    return `https://maps.apple.com/?q=${encodeURIComponent(v.name + " " + v.address)}`;
  }

  // ---------------- Filtering & Sorting ----------------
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
      // Closed/maint venues nudged lower in default sort
      if (state.sort === "free_first") {
        const stA = getTodayStatus(a) ? 1 : 0;
        const stB = getTodayStatus(b) ? 1 : 0;
        if (stA !== stB) return stA - stB;
        if (costRank[a.costType] !== costRank[b.costType]) return costRank[a.costType] - costRank[b.costType];
        if (Boolean(b.recommended) !== Boolean(a.recommended)) return (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0);
        if (state.userLoc) {
          return (getVenueDistance(a) ?? 999) - (getVenueDistance(b) ?? 999);
        }
        if (b.strollerLevel !== a.strollerLevel) return b.strollerLevel - a.strollerLevel;
        return (b.areaSqm || 0) - (a.areaSqm || 0);
      }
      if (state.sort === "distance") {
        return (getVenueDistance(a) ?? 999) - (getVenueDistance(b) ?? 999);
      }
      if (state.sort === "stroller_first") {
        if (b.strollerLevel !== a.strollerLevel) return b.strollerLevel - a.strollerLevel;
        if (costRank[a.costType] !== costRank[b.costType]) return costRank[a.costType] - costRank[b.costType];
        return (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0);
      }
      if (state.sort === "area_desc") {
        return (b.areaSqm || 0) - (a.areaSqm || 0);
      }
      if (state.sort === "district_asc") {
        const cmp = a.district.localeCompare(b.district, "zh-Hant-HK");
        return cmp !== 0 ? cmp : costRank[a.costType] - costRank[b.costType];
      }
      return 0;
    });
    return list;
  }

  // ---------------- Renderers ----------------
  function renderSummary() {
    const total = VENUES.length;
    const free = VENUES.filter(v => v.costType === "free").length;
    const pct = Math.round((free / total) * 100);
    const maintToday = VENUES.filter(v => getTodayStatus(v)?.type === "maint_today").length;

    const summaryCopy = document.getElementById("summary-copy");
    summaryCopy.innerHTML = `收錄全港 18 區 <strong>${total}</strong> 個場地，<strong>${free} 個全免（${pct}%）</strong>` +
      (maintToday > 0 ? ` · 今日 ${maintToday} 個場館上午例行保養` : ` · 今日康文署大致正常開放`);

    document.getElementById("saved-count-badge").textContent = state.savedIds.size;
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
    const isFree = v.costType === "free";
    const status = getTodayStatus(v);
    const dist = getVenueDistance(v);

    if (state.viewMode === "compact") {
      return `
        <article data-venue-id="${esc(v.id)}" class="card card-compact ${isFree ? "is-free" : ""}">
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;">
            <div class="badges">
              <span class="badge ${cost.cls}">${esc(cost.label)}</span>
              <span class="badge badge-muted">${esc(v.district)}</span>
              <span class="badge ${stroller.cls}">${esc(stroller.short)}</span>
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
      <article data-venue-id="${esc(v.id)}" class="card ${isFree ? "is-free" : ""}">
        <div style="display:flex;flex-direction:column;gap:9px;">
          <div class="card-top">
            <div class="badges">
              <span class="badge ${cost.cls}">${esc(cost.label)}</span>
              <span class="badge badge-muted">${esc(v.categoryLabel)}</span>
              ${v.recommended ? `<span class="badge badge-primary">人氣推介</span>` : ""}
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

    const btnAvoid = document.getElementById("btn-avoid-maint");
    btnAvoid.classList.toggle("is-tag-active", state.avoidMaint);

    document.getElementById("filter-region").value = state.region;
    populateDistrictSelect();
    document.getElementById("filter-stroller").value = state.strollerMin;
    document.getElementById("filter-sort").value = state.sort;
    document.getElementById("search-input").value = state.search;

    document.getElementById("view-grid-btn").classList.toggle("active", state.viewMode === "grid");
    document.getElementById("view-compact-btn").classList.toggle("active", state.viewMode === "compact");

    // District button label
    const distLabel = document.getElementById("btn-district-label");
    if (distLabel) distLabel.textContent = state.district !== "all" ? state.district : "18區";
  }

  function renderAll() {
    renderSummary();
    renderVenues();
  }

  // ---------------- Detail Modal ----------------
  function openDetailModal(id) {
    const v = VENUE_MAP[id];
    if (!v) return;
    const cost = getCostInfo(v);
    const stroller = getStrollerInfo(v.strollerLevel);
    const isSaved = state.savedIds.has(v.id);
    const status = getTodayStatus(v);
    const dist = getVenueDistance(v);
    const freeAlts = (v.freeAltIds || []).map(aid => VENUE_MAP[aid]).filter(Boolean);

    const telHref = v.phone ? `tel:${v.phone.replace(/\s+/g, "")}` : "";

    document.getElementById("detail-body").innerHTML = `
      <div class="modal-header">
        <div style="min-width:0;display:flex;flex-direction:column;gap:6px;">
          <div class="badges">
            <span class="badge ${cost.cls}">${esc(cost.label)}</span>
            <span class="badge badge-muted">${esc(v.categoryLabel)}</span>
            <span class="badge badge-muted">${esc(v.region)} · ${esc(v.district)}</span>
            ${dist !== null ? `<span class="badge badge-primary">距你 ${formatDist(dist)}</span>` : ""}
          </div>
          <h3 id="detail-title" style="margin:0;font-size:18px;font-weight:700;line-height:1.3;">${esc(v.name)}</h3>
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

        ${v.notice && !status ? `
          <div class="alert-box warn">${ICONS.alert}<span>${esc(v.notice)}</span></div>
        ` : ""}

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
          <div class="detail-section stroller-3">
            <div style="font-weight:700;color:var(--success);">免費平替推介（省錢又好玩！）</div>
            <div style="font-size:12.5px;color:var(--fg-muted);">不想每次都付昂貴入場費？附近有這些免費高質選擇：</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;">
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
          <div class="action-row" style="margin-top:4px;">
            ${isIOS ? `<a href="${appleMapsUrl(v)}" target="_blank" rel="noopener noreferrer" class="btn">Apple 地圖導航 ${ICONS.external}</a>` : ""}
            <a href="${googleMapsUrl(v)}" target="_blank" rel="noopener noreferrer" class="btn">Google Maps 路線 ${ICONS.external}</a>
          </div>
        </div>

        <div class="detail-section">
          <div style="font-weight:700;display:flex;align-items:center;gap:5px;">${ICONS.clock} 開放時間與入場須知</div>
          <div><strong>費用：</strong>${esc(v.priceDetail)}</div>
          <div><strong>開放時間：</strong>${esc(v.hours)}</div>
          ${v.admission ? `<div><strong>入場方式：</strong>${esc(v.admission)}${v.capacity ? `（限額 ${v.capacity} 人）` : ""}</div>` : ""}
          ${v.maintDay ? `<div style="color:var(--warning);font-weight:600;"><strong>定期保養日：</strong>${esc(v.maintDay)}（遇公眾假期順延至下一工作日）</div>` : ""}
          ${v.phone ? `
            <div style="margin-top:4px;">
              <a href="${telHref}" class="btn" style="min-height:36px;width:100%;">
                ${ICONS.phone} 致電場地查詢（${esc(v.phone)}）
              </a>
            </div>
          ` : ""}
        </div>

        <div class="action-row">
          <button type="button" id="detail-save-btn" class="btn ${isSaved ? "btn-danger-soft" : "btn-primary"}">
            ${ICONS.heart(isSaved)} ${isSaved ? "已加入清單" : "加入放電清單"}
          </button>
          <button type="button" id="detail-share-btn" class="btn">
            ${ICONS.share} 分享給家人／WhatsApp
          </button>
        </div>
      </div>
    `;

    openModal("detail-modal");

    document.getElementById("detail-save-btn").addEventListener("click", () => {
      toggleSave(v.id);
      openDetailModal(v.id);
    });
    document.getElementById("detail-share-btn").addEventListener("click", () => {
      shareOrCopy(v.name, formatShareText(v));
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
    return [
      `【${v.name}】(${v.district} · ${v.costLabel})`,
      `地址：${v.address}`,
      `交通：${v.mtr}`,
      `BB車：${stroller.label} — ${v.strollerNote}`,
      v.maintDay ? `保養日提醒：${v.maintDay}` : `時間：${v.hours}`,
      `地圖：${googleMapsUrl(v)}`
    ].join("\n");
  }

  // ---------------- Web Share API (iOS Native) + iOS Clipboard Fallback ----------------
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

  // ---------------- Saved Shortlist & URL Link Backup ----------------
  function toggleSave(id) {
    if (state.savedIds.has(id)) {
      state.savedIds.delete(id);
      showToast("已從放電清單移除");
    } else {
      state.savedIds.add(id);
      showToast("已加入週末放電清單");
    }
    persistSaved();
    renderSummary();
    renderVenues();
  }

  function openSavedModal() {
    const body = document.getElementById("saved-list-body");
    const actions = document.getElementById("saved-actions");
    const saved = VENUES.filter(v => state.savedIds.has(v.id));

    if (saved.length === 0) {
      body.innerHTML = `<div style="padding:28px 12px;text-align:center;color:var(--fg-muted);font-size:13px;">你暫時未收藏任何地點。點擊場地卡片右上角愛心，即可建立週末放電清單！</div>`;
      actions.classList.add("hidden");
    } else {
      actions.classList.remove("hidden");
      body.innerHTML = saved.map(v => {
        const cost = getCostInfo(v);
        const stroller = getStrollerInfo(v.strollerLevel);
        return `
          <div class="detail-section" style="flex-direction:row;align-items:center;justify-content:space-between;gap:10px;">
            <div data-saved-open="${esc(v.id)}" style="cursor:pointer;min-width:0;flex:1;display:flex;flex-direction:column;gap:4px;">
              <div class="badges">
                <span class="badge ${cost.cls}">${esc(cost.label)}</span>
                <span class="badge badge-muted">${esc(v.district)}</span>
                <span class="badge ${stroller.cls}">${esc(stroller.short)}</span>
              </div>
              <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(v.name)}</div>
              <div style="font-size:12px;color:var(--fg-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(v.mtr)}</div>
            </div>
            <button type="button" data-saved-remove="${esc(v.id)}" class="text-link-btn" style="color:var(--error);flex-shrink:0;">移除</button>
          </div>
        `;
      }).join("");

      body.querySelectorAll("[data-saved-open]").forEach(el => {
        el.addEventListener("click", () => {
          closeModal("saved-modal");
          openDetailModal(el.getAttribute("data-saved-open"));
        });
      });
      body.querySelectorAll("[data-saved-remove]").forEach(btn => {
        btn.addEventListener("click", () => {
          toggleSave(btn.getAttribute("data-saved-remove"));
          openSavedModal();
        });
      });
    }
    openModal("saved-modal");
  }

  // ---------------- 18-District Picker Modal ----------------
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
        renderAll();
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

  // ---------------- iOS / Android Install Guide Modal ----------------
  function setupInstallUX() {
    const installBtn = document.getElementById("btn-install");
    // Hide install button if already launched from Home Screen
    if (isStandalone && installBtn) {
      installBtn.classList.add("hidden");
    }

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
          <div>安裝後可從主畫面全螢幕開啟，並支援離線查閱全港 ${VENUES.length} 個放電場地及保養日。</div>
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

    // Standard iOS Safari or Desktop/Android manual guide
    content.innerHTML = `
      <div class="detail-section stroller-3">
        <strong>iPhone / iPad（Safari）加入主畫面 3 步曲</strong>
        <div>加入後會以專屬圖示出現在桌面，支援全螢幕、防縮放、離線查閱（地鐵都睇到）。</div>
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

  // ---------------- Service Worker Registration & Live Update Banner ----------------
  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    if (!/^https?:$/.test(window.location.protocol)) return;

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
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            promptUpdate(nw);
          }
        });
      });
    }).catch(() => {});

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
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
    renderAll();
  }

  function bindEvents() {
    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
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

    // Header & Banner modals
    document.getElementById("btn-open-picker").addEventListener("click", () => {
      openModal("picker-modal");
      runPicker();
    });
    document.getElementById("btn-run-picker").addEventListener("click", runPicker);
    document.getElementById("btn-open-saved").addEventListener("click", openSavedModal);
    document.getElementById("btn-open-lcsd-guide").addEventListener("click", () => openModal("lcsd-modal"));
    document.getElementById("btn-install").addEventListener("click", openInstallModal);

    document.getElementById("btn-theme").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = cur === "dark" || (!cur && sysDark);
      applyTheme(isDark ? "light" : "dark");
    });

    // Saved shortlist actions
    document.getElementById("btn-share-shortlist").addEventListener("click", () => {
      const saved = VENUES.filter(v => state.savedIds.has(v.id));
      const url = `${window.location.origin}${window.location.pathname}#list=${saved.map(v => v.id).join(",")}`;
      const text = "【週末親子放電清單】\n\n" +
        saved.map((v, i) => `${i + 1}. ${formatShareText(v)}`).join("\n\n") +
        `\n\n直接打開我的清單：${url}`;
      shareOrCopy("週末親子放電清單", text);
    });

    document.getElementById("btn-copy-list-link").addEventListener("click", () => {
      const ids = [...state.savedIds].join(",");
      const url = `${window.location.origin}${window.location.pathname}#list=${ids}`;
      copyText(url, "已複製清單連結（家人打開即可匯入）！");
    });

    document.getElementById("btn-clear-saved").addEventListener("click", () => {
      state.savedIds.clear();
      persistSaved();
      renderAll();
      openSavedModal();
      showToast("已清空放電清單");
    });

    // District modal reset
    document.getElementById("btn-clear-district-modal").addEventListener("click", () => {
      state.district = "all";
      state.region = "all";
      syncControls();
      renderAll();
      closeModal("district-modal");
    });

    // SW Update button
    document.getElementById("btn-apply-update").addEventListener("click", () => {
      if (state.waitingSW) {
        state.waitingSW.postMessage({ type: "SKIP_WAITING" });
      } else {
        window.location.reload();
      }
    });

    // Generic close buttons & backdrop clicks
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
  setupInstallUX();
  bindEvents();
  syncControls();
  renderAll();
  checkSharedListHash();
  registerSW();
})();
