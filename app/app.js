(function () {
  "use strict";

  const DATA = window.__ABX_DATA__ || {
    drugs: [],
    pathogens: [],
    syndromes: [],
    synonyms: [],
    tiers: { checklist: [], organs: [], tiers: [] },
    docs: [],
    chunks: [],
  };

  // Safe localStorage wrapper (handles restricted file:// origins gracefully)
  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    },
    set(key, val) {
      try {
        window.localStorage.setItem(key, JSON.stringify(val));
      } catch (_) {}
    },
  };

  const isDesktopInitial = typeof window !== "undefined" ? window.innerWidth > 768 : true;

  const state = {
    activeTab: "drugs",
    selectedDrugId: DATA.drugs[0] ? DATA.drugs[0].id : null,
    selectedPathogenId: DATA.pathogens[0] ? DATA.pathogens[0].id : null,
    selectedSyndromeId: DATA.syndromes[0] ? DATA.syndromes[0].id : null,
    activeTierOrgan: "all",
    tierChecklistOpen: isDesktopInitial,
    mobileDetailOpen: { drugs: false, pathogens: false, syndromes: false },
    mobileFiltersOpen: false,
    activeDocId: "",
    ftQuery: "",
    ftUseSynonyms: true,
    ftLimit: 40,
    readerDocId: null,
    readerFocusChunkId: null,
    readerHighlightTerms: [],
    patientRenal: null,
    bookmarks: store.get("abx_bookmarks_v1", []),
    theme: store.get("abx_theme_v1", "light"),
    drugFilters: { q: "", tier: "", group: "", aware: "", byt: "", renalOnly: false },
    pathogenQuery: "",
    syndromeQuery: "",
    indexReady: false,
  };

  // ---------- Text Normalization & Bilingual Synonym Expansion ----------
  function normalizeText(str) {
    if (!str) return "";
    return String(str)
      .replace(/[đĐ]/g, "d")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  const SYN_GROUPS = (DATA.synonyms || []).map((grp) =>
    grp.map((t) => ({ raw: t, norm: normalizeText(t) })).filter((t) => t.norm.length > 0)
  );
  const ALL_SYN_PHRASES = [];
  SYN_GROUPS.forEach((grp, idx) => {
    grp.forEach((item) => {
      ALL_SYN_PHRASES.push({ norm: item.norm, groupIdx: idx });
    });
  });
  ALL_SYN_PHRASES.sort((a, b) => b.norm.length - a.norm.length);

  function expandQuery(query, useSynonyms = true) {
    const normQ = normalizeText(query);
    if (!normQ) return { normQ: "", concepts: [], flatTerms: [], matchedSynonyms: [] };

    if (!useSynonyms) {
      const tokens = normQ.split(" ").filter((t) => t.length >= 1);
      return {
        normQ,
        concepts: tokens.map((t) => [t]),
        flatTerms: tokens,
        matchedSynonyms: [],
      };
    }

    let remaining = normQ;
    const concepts = [];
    const matchedSyns = new Set();

    for (const p of ALL_SYN_PHRASES) {
      if (p.norm.length < 2) continue;
      const idx = remaining.indexOf(p.norm);
      if (idx !== -1) {
        const beforeOk = idx === 0 || remaining[idx - 1] === " ";
        const afterPos = idx + p.norm.length;
        const afterOk = afterPos === remaining.length || remaining[afterPos] === " ";
        if (beforeOk && afterOk) {
          const grpTerms = SYN_GROUPS[p.groupIdx].map((x) => x.norm);
          concepts.push(Array.from(new Set(grpTerms)));
          grpTerms.forEach((t) => {
            if (t !== p.norm) matchedSyns.add(t);
          });
          remaining = (remaining.slice(0, idx) + " " + remaining.slice(afterPos))
            .replace(/\s+/g, " ")
            .trim();
        }
      }
    }

    if (remaining) {
      remaining.split(" ").forEach((tok) => {
        if (tok.length >= 1) concepts.push([tok]);
      });
    }

    const flatTerms = Array.from(new Set(concepts.flat()));
    return {
      normQ,
      concepts,
      flatTerms,
      matchedSynonyms: Array.from(matchedSyns).slice(0, 12),
    };
  }

  function ensureSearchIndex() {
    if (state.indexReady) return;
    for (let i = 0; i < DATA.chunks.length; i++) {
      const c = DATA.chunks[i];
      c._normHead = normalizeText(c.heading || "");
      c._normText = normalizeText(c.text || "");
    }
    state.indexReady = true;
  }

  // ---------- Clinical Renal Calculator (Cockcroft-Gault + CKD-EPI 2021) ----------
  function calcRenalMetrics({ age, sex, abw, heightCm, scrVal, scrUnit }) {
    const a = Number(age);
    const w = Number(abw);
    const h = Number(heightCm);
    const s = Number(scrVal);
    if (!(a > 0 && w > 0 && h > 0 && s > 0)) return null;

    const scrMg = scrUnit === "umol" ? s / 88.4 : s;
    const scrUmol = scrUnit === "umol" ? s : s * 88.4;
    const heightM = h / 100;
    const bmi = w / (heightM * heightM);

    const heightIn = h / 2.54;
    const baseIbw = sex === "F" ? 45.5 : 50;
    const shortHeightWarn = heightIn < 60;
    const ibw = shortHeightWarn
      ? Math.max(baseIbw - 2.3 * (60 - heightIn), 20)
      : baseIbw + 2.3 * (heightIn - 60);
    const adjbw = ibw + 0.4 * (w - ibw);

    let weightUsed = ibw;
    let weightLabel = "IBW (Cân nặng lý tưởng)";
    if (w < ibw) {
      weightUsed = w;
      weightLabel = "ABW (Cân nặng thực tế < IBW)";
    } else if (w >= 1.2 * ibw) {
      weightUsed = adjbw;
      weightLabel = "AdjBW (Cân nặng hiệu chỉnh vì ABW ≥120% IBW)";
    }

    const sexFactorCG = sex === "F" ? 0.85 : 1.0;
    const crcl = (((140 - a) * weightUsed) / (72 * scrMg)) * sexFactorCG;
    const crclActual = (((140 - a) * w) / (72 * scrMg)) * sexFactorCG;

    const k = sex === "F" ? 0.7 : 0.9;
    const alpha = sex === "F" ? -0.241 : -0.302;
    const sexFactorCKD = sex === "F" ? 1.012 : 1.0;
    const ratio = scrMg / k;
    const egfr =
      142 *
      Math.pow(Math.min(ratio, 1), alpha) *
      Math.pow(Math.max(ratio, 1), -1.2) *
      Math.pow(0.9938, a) *
      sexFactorCKD;

    let band = "normal";
    let bandLabel = "Chức năng thận bình thường (>80 mL/ph)";
    if (crcl >= 130) {
      band = "arc_130";
      bandLabel = "Tăng thanh thải thận (ARC ≥130 mL/ph)";
    } else if (crcl >= 120) {
      band = "arc_120";
      bandLabel = "Tăng thanh thải thận (ARC ≥120 mL/ph)";
    } else if (crcl > 80) {
      band = "normal";
      bandLabel = "Bình thường (>80 mL/ph)";
    } else if (crcl >= 50) {
      band = "crcl_50_80";
      bandLabel = "Suy thận nhẹ (CrCl 50–80 mL/ph)";
    } else if (crcl >= 20) {
      band = "crcl_20_50";
      bandLabel = "Suy thận vừa (CrCl 20–50 mL/ph)";
    } else if (crcl >= 10) {
      band = "crcl_10_20";
      bandLabel = "Suy thận nặng (CrCl 10–20 mL/ph)";
    } else {
      band = "crcl_lt_10";
      bandLabel = "Suy thận rất nặng (CrCl <10 mL/ph)";
    }

    return {
      scrMg,
      scrUmol,
      bmi,
      ibw,
      adjbw,
      weightUsed,
      weightLabel,
      crcl,
      crclActual,
      egfr,
      band,
      bandLabel,
      shortHeightWarn,
    };
  }

  window.__ABX_UTIL__ = { normalizeText, expandQuery, calcRenalMetrics };

  // ---------- UI Helpers ----------
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function scrollPageTopIfMobile() {
    if (typeof window !== "undefined" && window.innerWidth <= 768 && window.scrollTo) {
      window.scrollTo(0, 0);
    }
  }

  function awareBadgeHtml(aware) {
    if (!aware) return "";
    if (aware === "Access") return '<span class="badge badge-access">WHO: Access</span>';
    if (aware === "Watch") return '<span class="badge badge-watch">WHO: Watch</span>';
    if (aware === "Reserve") return '<span class="badge badge-reserve">WHO: Reserve</span>';
    return `<span class="badge badge-new">WHO: ${escapeHtml(aware)}</span>`;
  }

  function bytBadgeHtml(byt) {
    if (!byt) return "";
    if (byt === "Nhóm 1") return '<span class="badge badge-byt1">BYT QĐ 5631: Nhóm 1 (Ưu tiên QL)</span>';
    if (byt === "Nhóm 2") return '<span class="badge badge-byt2">BYT QĐ 5631: Nhóm 2 (Theo dõi)</span>';
    return `<span class="badge badge-neutral">${escapeHtml(byt)}</span>`;
  }

  function tierBadgeHtml(tier) {
    if (!tier) return "";
    const labels = {
      1: "Bậc 1",
      2: "Bậc 2",
      3: "Bậc 3",
      4: "Bậc 4",
    };
    return `<span class="badge badge-tier-${tier}">${labels[tier] || `Bậc ${tier}`}</span>`;
  }

  function yearBadgeHtml(year) {
    if (!year) return "";
    if (year >= 2024) return `<span class="badge badge-year-new">Năm ${year}</span>`;
    if (year >= 2020) return `<span class="badge badge-year-mid">Năm ${year}</span>`;
    return `<span class="badge badge-year-old">Năm ${year} (Tham khảo cũ)</span>`;
  }

  function isBookmarked(type, id) {
    return state.bookmarks.some((b) => b.type === type && b.id === id);
  }

  function toggleBookmark(type, id, title) {
    const idx = state.bookmarks.findIndex((b) => b.type === type && b.id === id);
    if (idx !== -1) {
      state.bookmarks.splice(idx, 1);
      showToast("Đã bỏ lưu");
    } else {
      state.bookmarks.unshift({ type, id, title });
      showToast(`Đã lưu "${title}"`);
    }
    store.set("abx_bookmarks_v1", state.bookmarks);
    updateBookmarksBadge();
    renderCurrentView();
  }

  function updateBookmarksBadge() {
    document.getElementById("bookmarks-count").textContent = String(state.bookmarks.length);
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".bottom-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `view-${tab}`);
    });
    renderCurrentView();
    scrollPageTopIfMobile();
  }

  function renderCurrentView() {
    if (state.activeTab === "drugs") renderDrugsView();
    else if (state.activeTab === "tiers") renderTiersView();
    else if (state.activeTab === "pathogens") renderPathogensView();
    else if (state.activeTab === "syndromes") renderSyndromesView();
    else if (state.activeTab === "calculator") renderCalculator();
    else if (state.activeTab === "search") {
      if (state.readerDocId) renderReader();
      else renderFullTextSearch();
    }
  }

  function openDrugById(drugId) {
    state.selectedDrugId = drugId;
    state.mobileDetailOpen.drugs = true;
    switchTab("drugs");
  }

  function openDocAt(docId, queryOrAnchor) {
    state.activeDocId = docId;
    state.readerDocId = docId;
    state.readerFocusChunkId = null;
    state.readerHighlightTerms = [];

    if (queryOrAnchor) {
      ensureSearchIndex();
      const normAnchor = normalizeText(queryOrAnchor);
      const docChunks = DATA.chunks.filter((c) => c.docId === docId);
      const hit =
        docChunks.find((c) => c._normHead.includes(normAnchor)) ||
        docChunks.find((c) => c._normText.includes(normAnchor));
      if (hit) {
        state.readerFocusChunkId = hit.id;
      }
      state.readerHighlightTerms = expandQuery(queryOrAnchor, false).flatTerms;
    }

    switchTab("search");
  }

  function openSearchWithQuery(q) {
    state.readerDocId = null;
    state.ftQuery = q;
    state.ftLimit = 40;
    document.getElementById("ft-search-input").value = q;
    switchTab("search");
  }

  // ---------- Drugs View ----------
  function populateDrugGroupFilter() {
    const sel = document.getElementById("drug-group-select");
    const groups = Array.from(new Set(DATA.drugs.map((d) => d.group))).sort();
    groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = g;
      sel.appendChild(opt);
    });
  }

  function getFilteredDrugs() {
    const f = state.drugFilters;
    const exp = expandQuery(f.q, true);
    return DATA.drugs.filter((d) => {
      if (f.tier && String(d.tier) !== String(f.tier)) return false;
      if (f.group && d.group !== f.group) return false;
      if (f.aware) {
        if (f.aware === "Mới") {
          if (!String(d.aware).startsWith("Mới")) return false;
        } else if (d.aware !== f.aware) return false;
      }
      if (f.byt && d.bytStewardship !== f.byt) return false;
      if (f.renalOnly && !d.renal) return false;
      if (exp.concepts.length > 0) {
        const hay = normalizeText(
          `${d.name} ${d.vnName} ${d.group} ${d.spectrum} ${(d.clinicalPearls || []).join(" ")}`
        );
        const matchesAll = exp.concepts.every((alts) => alts.some((a) => hay.includes(a)));
        if (!matchesAll) return false;
      }
      return true;
    });
  }

  function getActiveRenalColumn() {
    if (!state.patientRenal) return null;
    const b = state.patientRenal.band;
    if (b === "arc_130" || b === "arc_120") return "arc_high";
    if (b === "crcl_50_80" || b === "crcl_20_50" || b === "crcl_10_20" || b === "crcl_lt_10") {
      return b;
    }
    return "normal";
  }

  function renderDrugsView() {
    const splitEl = document.getElementById("drugs-split");
    const listEl = document.getElementById("drugs-list");
    const detailEl = document.getElementById("drug-detail");

    // Sync mobile filter button badge & open state
    const f = state.drugFilters;
    const advCount = [f.tier, f.group, f.aware, f.byt, f.renalOnly ? "1" : ""].filter(Boolean).length;
    const toggleBtn = document.getElementById("toggle-drug-filters");
    const advEl = document.getElementById("drug-advanced-filters");
    if (toggleBtn && advEl) {
      toggleBtn.textContent = advCount > 0 ? `⚙ Bộ lọc (${advCount})` : "⚙ Bộ lọc";
      toggleBtn.classList.toggle("btn-primary", advCount > 0 || state.mobileFiltersOpen);
      toggleBtn.setAttribute("aria-expanded", String(state.mobileFiltersOpen));
      advEl.classList.toggle("open", state.mobileFiltersOpen);
    }

    const filtered = getFilteredDrugs();
    document.getElementById("drugs-list-header").textContent = `Danh sách kháng sinh (${filtered.length}/${DATA.drugs.length})`;

    if (filtered.length === 0) {
      splitEl.classList.remove("mobile-show-detail");
      listEl.innerHTML = '<div class="empty-state">Không tìm thấy thuốc phù hợp bộ lọc.</div>';
      detailEl.innerHTML = '<div class="empty-state">Chọn hoặc thay đổi điều kiện lọc để xem chi tiết kháng sinh.</div>';
      return;
    }

    if (!filtered.some((d) => d.id === state.selectedDrugId)) {
      state.selectedDrugId = filtered[0].id;
    }

    splitEl.classList.toggle("mobile-show-detail", state.mobileDetailOpen.drugs);

    listEl.innerHTML = filtered
      .map(
        (d) => `
      <button type="button" class="list-card ${d.id === state.selectedDrugId ? "selected" : ""}" data-drug-id="${escapeHtml(d.id)}">
        <div class="list-card-title">${escapeHtml(d.name)}</div>
        <div class="list-card-sub">${escapeHtml(d.group)}</div>
        <div class="badges-row">
          ${tierBadgeHtml(d.tier)}
          ${awareBadgeHtml(d.aware)}
          ${d.bytStewardship ? `<span class="badge ${d.bytStewardship === "Nhóm 1" ? "badge-byt1" : "badge-byt2"}">${escapeHtml(d.bytStewardship)}</span>` : ""}
          ${d.renal ? '<span class="badge badge-neutral">Chỉnh thận</span>' : ""}
        </div>
      </button>
    `
      )
      .join("");

    const drug = filtered.find((d) => d.id === state.selectedDrugId) || filtered[0];
    const activeCol = getActiveRenalColumn();
    const bookmarked = isBookmarked("drug", drug.id);

    const dosingHtml = (drug.dosingSources || [])
      .map(
        (src) => `
      <div class="source-card">
        <div class="source-card-head">
          <span class="source-title">${escapeHtml(src.source)}</span>
          <div class="badges-row">
            ${yearBadgeHtml(src.year)}
            ${src.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(src.docId)}" data-anchor="${escapeHtml(drug.name.split(" ")[0])}">Xem tài liệu gốc</button>` : ""}
          </div>
        </div>
        <div class="source-body">
          ${src.adult ? `<div><strong>Người lớn:</strong> ${escapeHtml(src.adult)}</div>` : ""}
          ${src.pediatric ? `<div style="margin-top:6px;"><strong>Trẻ em:</strong> ${escapeHtml(src.pediatric)}</div>` : ""}
          ${src.extendedInfusion ? `<div style="margin-top:6px;"><strong>Truyền kéo dài (PK/PD):</strong> ${escapeHtml(src.extendedInfusion)}</div>` : ""}
          ${src.highCrclNote ? `<div style="margin-top:6px;"><strong>Lưu ý CrCl cao / ARC:</strong> ${escapeHtml(src.highCrclNote)}</div>` : ""}
          ${src.notes ? `<div>${escapeHtml(src.notes)}</div>` : ""}
        </div>
      </div>
    `
      )
      .join("");

    let renalHtml = "";
    if (drug.renal) {
      const r = drug.renal;
      const cols = [
        { key: "crcl_50_80", label: "CrCl 50–80 mL/ph" },
        { key: "crcl_20_50", label: "CrCl 20–50 mL/ph" },
        { key: "crcl_10_20", label: "CrCl 10–20 mL/ph" },
        { key: "crcl_lt_10", label: "CrCl <10 mL/ph" },
        { key: "hd", label: "Sau HD (Lọc máu)" },
        { key: "pd", label: "Sau PD (Thẩm phân PM)" },
        { key: "cvvh", label: "CVVH" },
      ];
      const hasTableCols = cols.some((c) => r[c.key]);
      renalHtml = `
        <div class="section-block">
          <h3 class="section-heading">Hiệu chỉnh liều theo chức năng thận (${escapeHtml(r.source || "")})</h3>
          ${r.arc_high ? `<div class="outdated-banner ${activeCol === "arc_high" ? "renal-cell-active" : ""}" style="background:var(--new-bg); border-color:var(--new-bd); color:var(--new-fg);">⚡ <strong>Tăng thanh thải thận (ARC):</strong> ${escapeHtml(r.arc_high)} ${activeCol === "arc_high" ? '<span class="renal-active-tag">Phù hợp CrCl BN</span>' : ""}</div>` : ""}
          ${
            hasTableCols
              ? `
                <div class="table-wrap renal-desktop-wrap">
                  <table class="clinical-table">
                    <thead><tr>${cols
                      .map(
                        (c) =>
                          `<th class="${activeCol === c.key ? "renal-cell-active" : ""}">${escapeHtml(c.label)}${activeCol === c.key ? '<br><span class="renal-active-tag">CrCl BN</span>' : ""}</th>`
                      )
                      .join("")}</tr></thead>
                    <tbody><tr>${cols
                      .map(
                        (c) =>
                          `<td class="${activeCol === c.key ? "renal-cell-active" : ""}">${escapeHtml(r[c.key] || "—")}</td>`
                      )
                      .join("")}</tr></tbody>
                  </table>
                </div>
                <div class="table-wrap renal-mobile-list">
                  <table class="clinical-table">
                    <thead><tr><th>Mức chức năng thận</th><th>Liều gợi ý</th></tr></thead>
                    <tbody>
                      ${cols
                        .map(
                          (c) => `<tr class="${activeCol === c.key ? "renal-row-active" : ""}">
                            <td><strong>${escapeHtml(c.label)}</strong>${activeCol === c.key ? '<span class="renal-active-tag">CrCl BN</span>' : ""}</td>
                            <td>${escapeHtml(r[c.key] || "—")}</td>
                          </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
              : ""
          }
          ${r.note ? `<div style="font-size:12.5px; color:var(--text-muted); margin-top:6px;">Ghi chú: ${escapeHtml(r.note)}</div>` : ""}
        </div>
      `;
    } else {
      renalHtml = `
        <div class="section-block">
          <h3 class="section-heading">Hiệu chỉnh liều theo chức năng thận</h3>
          <div style="font-size:13px; color:var(--text-muted);">Chưa có bảng chỉnh liều chi tiết trong nguồn VNACCM 2020 — tham khảo tài liệu hướng dẫn kê đơn của thuốc hoặc IDSA Supplemental Material.</div>
        </div>
      `;
    }

    let clsiHtml = "";
    if (drug.clsi2026) {
      const c = drug.clsi2026;
      clsiHtml = `
        <div class="section-block">
          <h3 class="section-heading">Điểm gãy nhạy cảm CLSI 2026 (IDSA Table 2)</h3>
          <div class="table-wrap">
            <table class="clinical-table">
              <thead>
                <tr>
                  <th>Enterobacterales</th>
                  <th>P. aeruginosa</th>
                  <th>CRAB</th>
                  <th>S. maltophilia</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>${escapeHtml(c.enterobacterales || "--")}</td>
                  <td>${escapeHtml(c.pseudomonas || "--")}</td>
                  <td>${escapeHtml(c.crab || "--")}</td>
                  <td>${escapeHtml(c.s_maltophilia || "--")}</td>
                </tr>
              </tbody>
            </table>
          </div>
          ${c.notes ? `<div style="font-size:12.5px; color:var(--text-muted); margin-top:6px;">${escapeHtml(c.notes)}</div>` : ""}
        </div>
      `;
    }

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-drugs-list">← Danh sách thuốc</button>
        <span style="font-size:12px; color:var(--text-muted); font-weight:600;">${escapeHtml(drug.group)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(drug.name)}</h2>
          <p class="detail-subtitle">${escapeHtml(drug.vnName && drug.vnName !== drug.name ? `Tên VN: ${drug.vnName} · ` : "")}${escapeHtml(drug.group)}</p>
          <div class="badges-row" style="margin-top:8px;">
            ${tierBadgeHtml(drug.tier)}
            ${awareBadgeHtml(drug.aware)}
            ${bytBadgeHtml(drug.bytStewardship)}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="bm-drug-btn">${bookmarked ? "★ Đã lưu" : "☆ Lưu"}</button>
          <button type="button" class="btn btn-sm" id="copy-drug-btn">📋 Sao chép liều</button>
          <button type="button" class="btn btn-sm btn-primary" id="search-drug-ft-btn">🔍 Tìm trong 11 tài liệu</button>
        </div>
      </div>

      <div><strong>Phổ tác dụng chính:</strong> ${escapeHtml(drug.spectrum)}</div>

      <div class="section-block">
        <h3 class="section-heading">Liều dùng đối chiếu theo nguồn</h3>
        ${dosingHtml}
      </div>

      ${renalHtml}
      ${clsiHtml}

      ${
        drug.clinicalPearls && drug.clinicalPearls.length
          ? `<div class="section-block"><h3 class="section-heading">Lưu ý lâm sàng quan trọng</h3><div class="pearls-box"><ul>${drug.clinicalPearls
              .map((p) => `<li>${escapeHtml(p)}</li>`)
              .join("")}</ul></div></div>`
          : ""
      }
    `;

    const backBtn = document.getElementById("back-drugs-list");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen.drugs = false;
        renderDrugsView();
        scrollPageTopIfMobile();
      });
    }
    detailEl.querySelectorAll(".open-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDocAt(btn.dataset.docId, btn.dataset.anchor));
    });
    document.getElementById("bm-drug-btn").addEventListener("click", () => toggleBookmark("drug", drug.id, drug.name));
    document.getElementById("search-drug-ft-btn").addEventListener("click", () => openSearchWithQuery(drug.name.split(" ")[0]));
    document.getElementById("copy-drug-btn").addEventListener("click", () => {
      const txt =
        `${drug.name} (${drug.group} · Bậc ${drug.tier})\n` +
        (drug.dosingSources || []).map((s) => `[${s.source}] ${s.adult || s.notes || ""}`).join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast("Đã sao chép tóm tắt liều dùng"));
      } else {
        showToast("Trình duyệt không hỗ trợ clipboard tự động");
      }
    });
  }

  // ---------- 4-Tier Antibiotic Escalation Ladder View ----------
  function renderTiersView() {
    const tiersData = DATA.tiers || { checklist: [], organs: [], tiers: [] };
    const organPillsEl = document.getElementById("tier-organ-pills");
    const checklistToggle = document.getElementById("tier-checklist-toggle");
    const checklistBody = document.getElementById("tier-checklist-body");
    const checklistArrow = document.getElementById("tier-checklist-arrow");
    const ladderEl = document.getElementById("tiers-ladder");

    organPillsEl.innerHTML = (tiersData.organs || [])
      .map(
        (org) =>
          `<button type="button" class="organ-pill ${state.activeTierOrgan === org.id ? "active" : ""}" data-organ-id="${escapeHtml(org.id)}">${escapeHtml(org.label)}</button>`
      )
      .join("");

    organPillsEl.querySelectorAll("[data-organ-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTierOrgan = btn.dataset.organId;
        renderTiersView();
      });
    });

    checklistToggle.setAttribute("aria-expanded", String(state.tierChecklistOpen));
    checklistArrow.textContent = state.tierChecklistOpen ? "Thu gọn ▴" : "Xem chi tiết ▾";
    checklistBody.classList.toggle("open", state.tierChecklistOpen);
    checklistBody.innerHTML = `<div class="checklist-grid">${(tiersData.checklist || [])
      .map(
        (c) => `<div class="checklist-item">
          <div class="checklist-step">Bước ${c.step}. ${escapeHtml(c.title)}</div>
          <div>${escapeHtml(c.detail)}</div>
        </div>`
      )
      .join("")}</div>`;

    const drugMap = {};
    DATA.drugs.forEach((d) => (drugMap[d.id] = d));

    const renderDrugChips = (ids) => {
      if (!ids || ids.length === 0) return '<span style="font-size:12.5px; color:var(--text-muted);">Không cần / Theo tình huống cụ thể</span>';
      return `<div class="badges-row">${ids
        .map((id) => {
          const d = drugMap[id];
          if (!d) return "";
          return `<button type="button" class="drug-chip-btn" data-tier-drug="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`;
        })
        .join("")}</div>`;
    };

    const tiers = tiersData.tiers || [];
    ladderEl.innerHTML = tiers
      .map((t, idx) => {
        const org = (t.byOrgan && t.byOrgan[state.activeTierOrgan]) || (t.byOrgan && t.byOrgan.all) || {};
        const nextArrow =
          idx < tiers.length - 1
            ? `<div class="tier-arrow">
                <span>⬇️ <strong>Khi không đáp ứng sau 48–72h:</strong> ${escapeHtml(org.escalateWhen || "")}</span>
                <span>⬆️ <em>Xuống thang khi có KSĐ</em></span>
              </div>`
            : "";

        return `
          <article class="tier-card ${escapeHtml(t.colorClass || `tier-${t.level}`)}">
            <div class="tier-card-head">
              <div>
                <h3 class="tier-title">${escapeHtml(t.title)}</h3>
                <div class="tier-sub">${escapeHtml(t.subtitle)}</div>
              </div>
              <span class="badge badge-neutral">${escapeHtml(t.stewardshipNote)}</span>
            </div>
            <div class="tier-card-body">
              <div style="font-size:13.5px;">
                <strong>Bối cảnh chỉ định:</strong> ${escapeHtml(org.context || "")}<br>
                <strong>Tác nhân đích:</strong> ${escapeHtml(org.targets || "")}
              </div>
              <div class="tier-meta-grid">
                <div class="tier-subbox">
                  <div class="tier-subbox-label">Nhánh Gram âm / Phác đồ chính (bấm xem liều)</div>
                  ${renderDrugChips(org.gramNegDrugs)}
                </div>
                <div class="tier-subbox">
                  <div class="tier-subbox-label">Gram dương (MRSA/VRE) / Phối hợp bổ sung</div>
                  ${renderDrugChips(org.gramPosOtherDrugs)}
                </div>
              </div>
              <div class="pearls-box" style="margin:0;">
                <strong>Lưu ý thực hành:</strong> ${escapeHtml(org.regimenNote || "")}
                ${idx === tiers.length - 1 && org.escalateWhen ? `<div style="margin-top:4px;"><strong>Xử trí bậc dự trữ:</strong> ${escapeHtml(org.escalateWhen)}</div>` : ""}
              </div>
            </div>
          </article>
          ${nextArrow}
        `;
      })
      .join("");

    ladderEl.querySelectorAll("[data-tier-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.tierDrug));
    });
  }

  // ---------- Pathogens View ----------
  function renderPathogensView() {
    const splitEl = document.getElementById("pathogens-split");
    const listEl = document.getElementById("pathogens-list");
    const detailEl = document.getElementById("pathogen-detail");
    const exp = expandQuery(state.pathogenQuery, true);

    const filtered = DATA.pathogens.filter((p) => {
      if (exp.concepts.length === 0) return true;
      const hay = normalizeText(`${p.name} ${p.shortName} ${p.species} ${p.summary}`);
      return exp.concepts.every((alts) => alts.some((a) => hay.includes(a)));
    });

    if (filtered.length === 0) {
      splitEl.classList.remove("mobile-show-detail");
      listEl.innerHTML = '<div class="empty-state">Không tìm thấy vi khuẩn phù hợp.</div>';
      detailEl.innerHTML = "";
      return;
    }

    if (!filtered.some((p) => p.id === state.selectedPathogenId)) {
      state.selectedPathogenId = filtered[0].id;
    }

    splitEl.classList.toggle("mobile-show-detail", state.mobileDetailOpen.pathogens);

    listEl.innerHTML = filtered
      .map(
        (p) => `
      <button type="button" class="list-card ${p.id === state.selectedPathogenId ? "selected" : ""}" data-pathogen-id="${escapeHtml(p.id)}">
        <div class="list-card-title">${escapeHtml(p.name)}</div>
        <div class="list-card-sub">${escapeHtml(p.gram)} · ${escapeHtml(p.species)}</div>
      </button>
    `
      )
      .join("");

    const item = filtered.find((p) => p.id === state.selectedPathogenId) || filtered[0];
    const bookmarked = isBookmarked("pathogen", item.id);
    const linkedDrugs = (item.drugLinks || [])
      .map((id) => DATA.drugs.find((d) => d.id === id))
      .filter(Boolean);

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-pathogens-list">← Danh sách vi khuẩn</button>
        <span style="font-size:12px; color:var(--text-muted); font-weight:600;">${escapeHtml(item.gram)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-subtitle">${escapeHtml(item.gram)} — ${escapeHtml(item.species)}</p>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="bm-path-btn">${bookmarked ? "★ Đã lưu" : "☆ Lưu"}</button>
          <button type="button" class="btn btn-sm btn-primary" id="search-path-ft-btn">🔍 Tìm toàn văn</button>
        </div>
      </div>

      <div>${escapeHtml(item.summary)}</div>

      ${
        linkedDrugs.length
          ? `<div class="section-block"><h3 class="section-heading">Kháng sinh liên quan (bấm để xem liều)</h3><div class="badges-row">${linkedDrugs
              .map(
                (d) =>
                  `<button type="button" class="drug-chip-btn" data-jump-drug="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`
              )
              .join("")}</div></div>`
          : ""
      }

      <div class="section-block">
        <h3 class="section-heading">Đối chiếu khuyến cáo điều trị</h3>
        ${(item.guidelines || [])
          .map(
            (g) => `
          <div class="source-card">
            <div class="source-card-head">
              <span class="source-title">${escapeHtml(g.source)}</span>
              <div class="badges-row">
                ${yearBadgeHtml(g.year)}
                ${g.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(g.docId)}" data-anchor="${escapeHtml(g.searchAnchor || item.shortName)}">Đọc tài liệu gốc</button>` : ""}
              </div>
            </div>
            <div class="source-body">
              <ul>${(g.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
            </div>
          </div>
        `
          )
          .join("")}
      </div>

      ${
        item.avoidNotes
          ? `<div class="section-block"><h3 class="section-heading">Cảnh báo &amp; Kháng sinh cần tránh</h3><div class="outdated-banner">${escapeHtml(item.avoidNotes)}</div></div>`
          : ""
      }
    `;

    const backBtn = document.getElementById("back-pathogens-list");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen.pathogens = false;
        renderPathogensView();
        scrollPageTopIfMobile();
      });
    }
    detailEl.querySelectorAll("[data-jump-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.jumpDrug));
    });
    detailEl.querySelectorAll(".open-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDocAt(btn.dataset.docId, btn.dataset.anchor));
    });
    document.getElementById("bm-path-btn").addEventListener("click", () => toggleBookmark("pathogen", item.id, item.name));
    document.getElementById("search-path-ft-btn").addEventListener("click", () => openSearchWithQuery(item.shortName));
  }

  // ---------- Syndromes View ----------
  function renderSyndromesView() {
    const splitEl = document.getElementById("syndromes-split");
    const listEl = document.getElementById("syndromes-list");
    const detailEl = document.getElementById("syndrome-detail");
    const exp = expandQuery(state.syndromeQuery, true);

    const filtered = DATA.syndromes.filter((s) => {
      if (exp.concepts.length === 0) return true;
      const hay = normalizeText(`${s.name} ${s.shortName} ${s.category} ${s.summary}`);
      return exp.concepts.every((alts) => alts.some((a) => hay.includes(a)));
    });

    if (filtered.length === 0) {
      splitEl.classList.remove("mobile-show-detail");
      listEl.innerHTML = '<div class="empty-state">Không tìm thấy hội chứng bệnh lý phù hợp.</div>';
      detailEl.innerHTML = "";
      return;
    }

    if (!filtered.some((s) => s.id === state.selectedSyndromeId)) {
      state.selectedSyndromeId = filtered[0].id;
    }

    splitEl.classList.toggle("mobile-show-detail", state.mobileDetailOpen.syndromes);

    listEl.innerHTML = filtered
      .map(
        (s) => `
      <button type="button" class="list-card ${s.id === state.selectedSyndromeId ? "selected" : ""}" data-syndrome-id="${escapeHtml(s.id)}">
        <div class="list-card-title">${escapeHtml(s.name)}</div>
        <div class="list-card-sub">${escapeHtml(s.category)} · ${(s.guidelines || []).length} nguồn đối chiếu</div>
      </button>
    `
      )
      .join("");

    const item = filtered.find((s) => s.id === state.selectedSyndromeId) || filtered[0];
    const bookmarked = isBookmarked("syndrome", item.id);
    const linkedDrugs = (item.drugLinks || [])
      .map((id) => DATA.drugs.find((d) => d.id === id))
      .filter(Boolean);

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-syndromes-list">← Danh sách bệnh lý</button>
        <span style="font-size:12px; color:var(--text-muted); font-weight:600;">${escapeHtml(item.category)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-subtitle">Nhóm bệnh lý: ${escapeHtml(item.category)}</p>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn btn-sm" id="bm-syn-btn">${bookmarked ? "★ Đã lưu" : "☆ Lưu"}</button>
          <button type="button" class="btn btn-sm btn-primary" id="search-syn-ft-btn">🔍 Tìm toàn văn</button>
        </div>
      </div>

      <div>${escapeHtml(item.summary)}</div>

      ${
        linkedDrugs.length
          ? `<div class="section-block"><h3 class="section-heading">Thuốc thường dùng (bấm để xem liều &amp; chỉnh thận)</h3><div class="badges-row">${linkedDrugs
              .map(
                (d) =>
                  `<button type="button" class="drug-chip-btn" data-jump-drug="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`
              )
              .join("")}</div></div>`
          : ""
      }

      <div class="section-block">
        <h3 class="section-heading">Phác đồ theo từng tài liệu (mới nhất ở trên)</h3>
        ${(item.guidelines || [])
          .map(
            (g) => `
          <div class="source-card">
            <div class="source-card-head">
              <span class="source-title">${escapeHtml(g.source)}</span>
              <div class="badges-row">
                ${yearBadgeHtml(g.year)}
                ${g.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(g.docId)}" data-anchor="${escapeHtml(g.searchAnchor || item.shortName)}">Đọc tài liệu gốc</button>` : ""}
              </div>
            </div>
            ${
              g.outdatedWarning
                ? `<div class="outdated-banner">⚠️ <strong>Lưu ý niên đại (${g.year}):</strong> ${escapeHtml(g.outdatedNote || "Tài liệu ban hành đã lâu, cần đối chiếu bản cập nhật mới hơn ở trên và kháng sinh đồ hiện hành.")}</div>`
                : ""
            }
            <div class="source-body">
              <ul>${(g.regimens || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    const backBtn = document.getElementById("back-syndromes-list");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen.syndromes = false;
        renderSyndromesView();
        scrollPageTopIfMobile();
      });
    }
    detailEl.querySelectorAll("[data-jump-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.jumpDrug));
    });
    detailEl.querySelectorAll(".open-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDocAt(btn.dataset.docId, btn.dataset.anchor));
    });
    document.getElementById("bm-syn-btn").addEventListener("click", () => toggleBookmark("syndrome", item.id, item.name));
    document.getElementById("search-syn-ft-btn").addEventListener("click", () => openSearchWithQuery(item.shortName));
  }

  // ---------- Calculator View ----------
  function getCalcInputs() {
    const sexBtn = document.querySelector("#view-calculator [data-sex].active");
    const unitBtn = document.querySelector("#view-calculator [data-unit].active");
    return {
      age: document.getElementById("calc-age").value,
      sex: sexBtn ? sexBtn.dataset.sex : "M",
      abw: document.getElementById("calc-weight").value,
      heightCm: document.getElementById("calc-height").value,
      scrVal: document.getElementById("calc-scr").value,
      scrUnit: unitBtn ? unitBtn.dataset.unit : "umol",
    };
  }

  function renderCalculator() {
    const inp = getCalcInputs();
    const res = calcRenalMetrics(inp);
    const outEl = document.getElementById("calc-results");
    const tableEl = document.getElementById("calc-quick-dosing");

    if (!res) {
      outEl.innerHTML = '<div class="empty-state">Vui lòng nhập đầy đủ giá trị dương hợp lệ để tính toán.</div>';
      tableEl.innerHTML = "";
      return;
    }

    outEl.innerHTML = `
      <div class="metrics-grid">
        <div class="metric-box primary">
          <div class="metric-label">CrCl (Cockcroft-Gault)</div>
          <div class="metric-val">${res.crcl.toFixed(1)} <span style="font-size:13px;font-weight:500;">mL/ph</span></div>
          <div class="metric-sub">Theo ${escapeHtml(res.weightLabel)} (${res.weightUsed.toFixed(1)} kg)<br>Theo ABW: ${res.crclActual.toFixed(1)} mL/ph</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">eGFR (CKD-EPI 2021)</div>
          <div class="metric-val">${res.egfr.toFixed(1)} <span style="font-size:13px;font-weight:500;">mL/ph/1,73m²</span></div>
          <div class="metric-sub">Scr: ${res.scrUmol.toFixed(1)} µmol/L (${res.scrMg.toFixed(2)} mg/dL)</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Cân nặng lý tưởng (IBW)</div>
          <div class="metric-val">${res.ibw.toFixed(1)} <span style="font-size:13px;font-weight:500;">kg</span></div>
          <div class="metric-sub">AdjBW: ${res.adjbw.toFixed(1)} kg · BMI: ${res.bmi.toFixed(1)} kg/m²</div>
        </div>
      </div>

      <div class="pearls-box" style="margin-bottom:10px;">
        <strong>Phân tầng chỉnh liều kháng sinh:</strong> ${escapeHtml(res.bandLabel)}
        ${
          res.crcl >= 120
            ? "<br>⚡ <strong>Lưu ý ARC (IDSA 2026):</strong> Ở CrCl ≥120–130 mL/ph, các beta-lactam mới (Cefiderocol, Meropenem, Cefepime-enmetazobactam, Sulbactam-durlobactam, Imipenem) có thể cần tăng tần suất hoặc kéo dài thời gian truyền."
            : ""
        }
        ${
          res.shortHeightWarn
            ? "<br>⚠️ Chiều cao &lt;152,4 cm (60 inch): Công thức Devine chuẩn thiết kế cho chiều cao ≥152,4 cm, cần thận trọng khi ước tính IBW."
            : ""
        }
      </div>
    `;

    let colKey = res.band;
    if (colKey === "arc_130" || colKey === "arc_120") colKey = "arc_high";
    const renalDrugs = DATA.drugs.filter((d) => d.renal);

    tableEl.innerHTML = `
      <h3 class="section-heading">Bảng tra nhanh liều theo CrCl ${res.crcl.toFixed(1)} mL/ph (${escapeHtml(res.bandLabel)})</h3>
      <div class="table-wrap">
        <table class="clinical-table">
          <thead>
            <tr>
              <th>Kháng sinh</th>
              <th>Mức liều gợi ý theo CrCl hiện tại</th>
              <th>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            ${renalDrugs
              .map((d) => {
                let rec = "";
                if (colKey === "normal") {
                  rec = "Liều chuẩn (không cần giảm liều suy thận)";
                } else if (colKey === "arc_high") {
                  rec = d.renal.arc_high || "Liều chuẩn (chưa có cảnh báo ARC riêng)";
                } else {
                  rec = d.renal[colKey] || d.renal.note || "Xem chi tiết thuốc";
                }
                return `<tr>
                  <td><strong>${escapeHtml(d.name)}</strong></td>
                  <td class="${colKey !== "normal" ? "renal-cell-active" : ""}">${escapeHtml(rec)}</td>
                  <td><button type="button" class="btn btn-sm" data-jump-drug="${escapeHtml(d.id)}">Xem</button></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    tableEl.querySelectorAll("[data-jump-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.jumpDrug));
    });
  }

  function applyRenalToSystem() {
    const res = calcRenalMetrics(getCalcInputs());
    if (!res) return;
    state.patientRenal = res;
    const chip = document.getElementById("active-renal-chip");
    document.getElementById("active-renal-text").textContent = `CrCl: ${res.crcl.toFixed(1)}`;
    chip.classList.add("active");
    showToast(`Đã áp dụng CrCl ${res.crcl.toFixed(1)} mL/ph vào tất cả bảng chỉnh liều`);
  }

  function clearRenalSystem() {
    state.patientRenal = null;
    document.getElementById("active-renal-chip").classList.remove("active");
    renderCurrentView();
    showToast("Đã bỏ áp dụng CrCl bệnh nhân");
  }

  // ---------- Full-Text Search & Document Reader ----------
  function highlightTermsHtml(rawText, terms) {
    let safe = escapeHtml(rawText);
    if (!terms || terms.length === 0) return safe;
    const sorted = Array.from(new Set(terms.filter((t) => t.length >= 2))).sort((a, b) => b.length - a.length).slice(0, 14);
    if (sorted.length === 0) return safe;

    const pattern = new RegExp(`(${sorted.map(escapeRegExp).join("|")})`, "gi");
    return safe.replace(pattern, "<mark>$1</mark>");
  }

  function buildSnippet(text, terms) {
    if (!text) return "";
    const norm = normalizeText(text);
    let bestPos = 0;
    for (const t of terms) {
      const idx = norm.indexOf(t);
      if (idx !== -1) {
        bestPos = idx;
        break;
      }
    }
    const ratio = norm.length > 0 ? bestPos / norm.length : 0;
    const approxStart = Math.max(0, Math.floor(ratio * text.length) - 90);
    const slice = text.slice(approxStart, approxStart + 280).replace(/\s+/g, " ").trim();
    const prefix = approxStart > 0 ? "…" : "";
    const suffix = approxStart + 280 < text.length ? "…" : "";
    return prefix + highlightTermsHtml(slice, terms) + suffix;
  }

  function renderFullTextSearch() {
    ensureSearchIndex();
    document.getElementById("ft-search-mode").style.display = "grid";
    document.getElementById("doc-reader-mode").style.display = "none";
    document.getElementById("back-to-results-btn").style.display = "none";

    const q = state.ftQuery.trim();
    const exp = expandQuery(q, state.ftUseSynonyms);
    const synBar = document.getElementById("ft-synonym-bar");
    if (state.ftUseSynonyms && exp.matchedSynonyms.length > 0) {
      synBar.innerHTML = `<span>Từ đồng nghĩa đang mở rộng:</span>${exp.matchedSynonyms
        .map((s) => `<span class="syn-tag">${escapeHtml(s)}</span>`)
        .join("")}`;
    } else {
      synBar.innerHTML = "";
    }

    const docCounts = {};
    DATA.docs.forEach((d) => (docCounts[d.id] = 0));

    let matches = [];
    if (exp.concepts.length > 0) {
      for (let i = 0; i < DATA.chunks.length; i++) {
        const c = DATA.chunks[i];
        let matchedAllConcepts = true;
        let score = 0;
        for (let ci = 0; ci < exp.concepts.length; ci++) {
          const alts = exp.concepts[ci];
          let hitAlt = false;
          for (let ai = 0; ai < alts.length; ai++) {
            const term = alts[ai];
            if (c._normHead.includes(term)) {
              score += 10;
              hitAlt = true;
            }
            if (c._normText.includes(term)) {
              score += ai === 0 ? 5 : 2;
              hitAlt = true;
            }
          }
          if (!hitAlt) {
            matchedAllConcepts = false;
            break;
          }
        }
        if (matchedAllConcepts) {
          if (c._normText.includes(exp.normQ)) score += 8;
          const docMeta = DATA.docs.find((d) => d.id === c.docId);
          if (docMeta && docMeta.year >= 2024) score += 3;
          docCounts[c.docId] = (docCounts[c.docId] || 0) + 1;
          if (!state.activeDocId || c.docId === state.activeDocId) {
            matches.push({ chunk: c, score, doc: docMeta });
          }
        }
      }
      matches.sort((a, b) => b.score - a.score);
    }

    const sidebarEl = document.getElementById("doc-filter-list");
    const totalAll = exp.concepts.length > 0 ? Object.values(docCounts).reduce((a, b) => a + b, 0) : DATA.docs.length;
    sidebarEl.innerHTML = `
      <button type="button" class="doc-filter-item ${state.activeDocId === "" ? "active" : ""}" data-doc-filter="">
        <span>Tất cả tài liệu (${DATA.docs.length})</span>
        <span>${exp.concepts.length > 0 ? totalAll : ""}</span>
      </button>
      ${DATA.docs
        .map(
          (d) => `
        <button type="button" class="doc-filter-item ${state.activeDocId === d.id ? "active" : ""}" data-doc-filter="${escapeHtml(d.id)}">
          <span>${escapeHtml(d.title)} <small style="color:var(--text-muted);">(${d.year})</small></span>
          <span>${exp.concepts.length > 0 ? docCounts[d.id] || 0 : `${d.chunkCount} mục`}</span>
        </button>
      `
        )
        .join("")}
    `;

    sidebarEl.querySelectorAll("[data-doc-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeDocId = btn.dataset.docFilter;
        state.ftLimit = 40;
        renderFullTextSearch();
      });
    });

    const statusEl = document.getElementById("ft-status-bar");
    const listEl = document.getElementById("ft-results-list");
    const loadMoreBtn = document.getElementById("ft-load-more");

    if (exp.concepts.length === 0) {
      statusEl.textContent = `Kho lưu trữ gồm ${DATA.docs.length} tài liệu Markdown (${DATA.chunks.length} phân đoạn đã lập chỉ mục). Nhập từ khóa hoặc chọn tài liệu bên trên để đọc.`;
      const visibleDocs = state.activeDocId ? DATA.docs.filter((d) => d.id === state.activeDocId) : DATA.docs;
      listEl.innerHTML = visibleDocs
        .map(
          (d) => `
        <div class="search-result-card">
          <div class="badges-row" style="margin-bottom:4px;">
            <span class="badge badge-neutral">${escapeHtml(d.category)}</span>
            ${yearBadgeHtml(d.year)}
            <span class="badge badge-neutral">${d.chunkCount} mục</span>
          </div>
          <div class="search-result-title" data-open-doc="${escapeHtml(d.id)}">${escapeHtml(d.title)}</div>
          <div class="search-snippet">${escapeHtml(d.description || "")}</div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-sm btn-primary" data-open-doc="${escapeHtml(d.id)}">Mở trình đọc tài liệu →</button>
          </div>
        </div>
      `
        )
        .join("");
      loadMoreBtn.style.display = "none";
    } else {
      statusEl.textContent = `Tìm thấy ${matches.length} kết quả khớp cho "${q}"${state.activeDocId ? " trong tài liệu đã chọn" : ""}.`;
      if (matches.length === 0) {
        listEl.innerHTML = '<div class="empty-state">Không tìm thấy đoạn văn bản nào khớp với từ khóa. Thử dùng từ khóa ngắn hơn hoặc bật mở rộng đồng nghĩa.</div>';
        loadMoreBtn.style.display = "none";
      } else {
        const slice = matches.slice(0, state.ftLimit);
        listEl.innerHTML = slice
          .map(
            (m) => `
          <div class="search-result-card">
            <div class="badges-row">
              <span class="badge badge-neutral">${escapeHtml(m.doc ? m.doc.title : m.chunk.docId)}</span>
              ${m.doc ? yearBadgeHtml(m.doc.year) : ""}
              ${m.chunk.page ? `<span class="page-pill">Trang ${m.chunk.page}</span>` : ""}
            </div>
            <div class="search-result-title" data-open-chunk="${escapeHtml(m.chunk.id)}" data-open-doc="${escapeHtml(m.chunk.docId)}">${escapeHtml(m.chunk.heading || "Nội dung")}</div>
            <div class="search-snippet">${buildSnippet(m.chunk.text, exp.flatTerms)}</div>
          </div>
        `
          )
          .join("");
        loadMoreBtn.style.display = matches.length > state.ftLimit ? "inline-flex" : "none";
      }
    }

    listEl.querySelectorAll("[data-open-doc]").forEach((el) => {
      el.addEventListener("click", () => {
        state.readerDocId = el.dataset.openDoc;
        state.readerFocusChunkId = el.dataset.openChunk || null;
        state.readerHighlightTerms = exp.flatTerms;
        renderReader();
      });
    });
  }

  // ---------- Built-in Safe Markdown Renderer ----------
  function renderInlineMd(safeLine, highlightTerms) {
    let out = safeLine;
    out = out.replace(
      /\[!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a class="ext-img-card" href="$3" target="_blank" rel="noopener noreferrer">🖼️ Xem lưu đồ/bảng gốc ($1) trên emed.bvbnd.vn ↗</a>'
    );
    out = out.replace(
      /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a class="ext-img-card" href="$2" target="_blank" rel="noopener noreferrer">🖼️ Xem ảnh gốc ($1) ↗</a>'
    );
    out = out.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>'
    );
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    if (highlightTerms && highlightTerms.length > 0) {
      const usable = highlightTerms.filter((t) => t.length >= 2).slice(0, 12);
      if (usable.length > 0) {
        const rx = new RegExp(`(${usable.map(escapeRegExp).join("|")})`, "gi");
        out = out.replace(/(<[^>]+>)|([^<]+)/g, (_, tag, txt) => (tag ? tag : txt.replace(rx, "<mark>$1</mark>")));
      }
    }
    return out;
  }

  function renderMarkdown(rawText, highlightTerms) {
    const lines = String(rawText || "").split(/\r?\n/);
    const html = [];
    let inUl = false;
    let inOl = false;
    let inPre = false;
    let tableRows = [];

    function closeLists() {
      if (inUl) {
        html.push("</ul>");
        inUl = false;
      }
      if (inOl) {
        html.push("</ol>");
        inOl = false;
      }
    }

    function flushTable() {
      if (tableRows.length === 0) return;
      const bodyRows = tableRows.filter((r) => !/^[\s|:-]+$/.test(r));
      if (bodyRows.length > 0) {
        html.push('<div class="table-wrap"><table class="clinical-table">');
        bodyRows.forEach((row, rIdx) => {
          const cells = row
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => renderInlineMd(escapeHtml(c.trim()), highlightTerms));
          const tag = rIdx === 0 ? "th" : "td";
          html.push(`<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join("")}</tr>`);
        });
        html.push("</table></div>");
      }
      tableRows = [];
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith("```")) {
        closeLists();
        flushTable();
        if (!inPre) {
          html.push("<pre>");
          inPre = true;
        } else {
          html.push("</pre>");
          inPre = false;
        }
        continue;
      }
      if (inPre) {
        html.push(escapeHtml(line) + "\n");
        continue;
      }

      const trimmed = line.trim();
      if (/^<!--\s*Page\s+\d+\s*-->$/i.test(trimmed)) {
        closeLists();
        flushTable();
        const num = trimmed.match(/\d+/)[0];
        html.push(`<div class="page-pill">Trang ${num}</div>`);
        continue;
      }

      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        closeLists();
        tableRows.push(trimmed);
        continue;
      } else {
        flushTable();
      }

      if (trimmed === "" || trimmed === "---") {
        closeLists();
        if (trimmed === "---") html.push("<hr>");
        continue;
      }

      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const lvl = Math.min(hMatch[1].length, 4);
        html.push(`<h${lvl}>${renderInlineMd(escapeHtml(hMatch[2]), highlightTerms)}</h${lvl}>`);
        continue;
      }

      const ulMatch = trimmed.match(/^[\*\-\+]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) {
          html.push("</ol>");
          inOl = false;
        }
        if (!inUl) {
          html.push("<ul>");
          inUl = true;
        }
        html.push(`<li>${renderInlineMd(escapeHtml(ulMatch[1]), highlightTerms)}</li>`);
        continue;
      }

      const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) {
          html.push("</ul>");
          inUl = false;
        }
        if (!inOl) {
          html.push("<ol>");
          inOl = true;
        }
        html.push(`<li>${renderInlineMd(escapeHtml(olMatch[1]), highlightTerms)}</li>`);
        continue;
      }

      closeLists();
      html.push(`<p>${renderInlineMd(escapeHtml(trimmed), highlightTerms)}</p>`);
    }
    closeLists();
    flushTable();
    if (inPre) html.push("</pre>");
    return html.join("\n");
  }

  function renderReader() {
    document.getElementById("ft-search-mode").style.display = "none";
    document.getElementById("doc-reader-mode").style.display = "block";
    document.getElementById("back-to-results-btn").style.display = "inline-flex";

    const doc = DATA.docs.find((d) => d.id === state.readerDocId);
    const docChunks = DATA.chunks.filter((c) => c.docId === state.readerDocId);
    if (!doc) return;

    document.getElementById("reader-toc-title").textContent = `Mục lục (${docChunks.length} phần)`;
    const tocList = document.getElementById("reader-toc-list");
    tocList.innerHTML = docChunks
      .map(
        (c) => `
      <button type="button" class="toc-link ${c.level >= 2 ? "lv2" : ""}" data-scroll-chunk="${escapeHtml(c.id)}">
        ${c.page ? `<small style="color:var(--text-muted);">[Tr.${c.page}]</small> ` : ""}${escapeHtml(c.heading || "Đoạn")}
      </button>
    `
      )
      .join("");

    tocList.querySelectorAll("[data-scroll-chunk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(`chunk-${btn.dataset.scrollChunk}`);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const headerEl = document.getElementById("reader-header");
    headerEl.innerHTML = `
      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(doc.title)}</h2>
          <div class="badges-row">
            <span class="badge badge-neutral">${escapeHtml(doc.category)}</span>
            ${yearBadgeHtml(doc.year)}
            <span class="badge badge-neutral">${escapeHtml(doc.filename)}</span>
          </div>
        </div>
      </div>
      ${
        doc.year <= 2015
          ? '<div class="outdated-banner">⚠️ <strong>Cảnh báo niên đại (2015):</strong> Quyết định 708/QĐ-BYT ban hành năm 2015. Khi áp dụng cần đối chiếu thêm IDSA 2026, WHO 2024–2025, BV Bệnh Nhiệt đới và kháng sinh đồ hiện tại của bệnh viện.</div>'
          : ""
      }
    `;

    const bodyEl = document.getElementById("reader-content");
    bodyEl.innerHTML = docChunks
      .map(
        (c) => `
      <div id="chunk-${escapeHtml(c.id)}" class="reader-chunk ${c.id === state.readerFocusChunkId ? "chunk-focus" : ""}">
        ${c.page ? `<div class="page-pill">Trang ${c.page}</div>` : ""}
        ${renderMarkdown(c.text, state.readerHighlightTerms)}
      </div>
    `
      )
      .join("");

    if (state.readerFocusChunkId) {
      const target = document.getElementById(`chunk-${state.readerFocusChunkId}`);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } else {
      if (window.scrollTo) window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // ---------- Global Search Dropdown ----------
  function renderGlobalDropdown(q) {
    const dd = document.getElementById("search-dropdown");
    const clearBtn = document.getElementById("global-search-clear");
    clearBtn.classList.toggle("visible", q.trim().length > 0);

    if (!q.trim()) {
      dd.classList.remove("open");
      dd.innerHTML = "";
      return;
    }

    const exp = expandQuery(q, true);
    const matchObj = (hay) => exp.concepts.every((alts) => alts.some((a) => hay.includes(a)));

    const topDrugs = DATA.drugs
      .filter((d) => matchObj(normalizeText(`${d.name} ${d.vnName} ${d.group} ${d.spectrum}`)))
      .slice(0, 5);
    const topPath = DATA.pathogens
      .filter((p) => matchObj(normalizeText(`${p.name} ${p.shortName} ${p.species}`)))
      .slice(0, 4);
    const topSyn = DATA.syndromes
      .filter((s) => matchObj(normalizeText(`${s.name} ${s.shortName} ${s.category}`)))
      .slice(0, 4);

    let html = "";
    if (topDrugs.length) {
      html += '<div class="dropdown-group-title">Thuốc &amp; Liều dùng</div>';
      html += topDrugs
        .map(
          (d) => `<button type="button" class="dropdown-item" data-dd-drug="${escapeHtml(d.id)}">
            <span><strong>${escapeHtml(d.name)}</strong> <small style="color:var(--text-muted);">· Bậc ${d.tier}</small></span>
            ${awareBadgeHtml(d.aware)}
          </button>`
        )
        .join("");
    }
    if (topPath.length) {
      html += '<div class="dropdown-group-title">Vi khuẩn đa kháng</div>';
      html += topPath
        .map(
          (p) => `<button type="button" class="dropdown-item" data-dd-path="${escapeHtml(p.id)}">
            <span><strong>${escapeHtml(p.name)}</strong></span>
            <span class="badge badge-neutral">${escapeHtml(p.gram)}</span>
          </button>`
        )
        .join("");
    }
    if (topSyn.length) {
      html += '<div class="dropdown-group-title">Bệnh lý &amp; Phác đồ</div>';
      html += topSyn
        .map(
          (s) => `<button type="button" class="dropdown-item" data-dd-syn="${escapeHtml(s.id)}">
            <span><strong>${escapeHtml(s.name)}</strong></span>
            <span class="badge badge-neutral">${escapeHtml(s.category)}</span>
          </button>`
        )
        .join("");
    }

    html += `<button type="button" class="dropdown-item-footer" id="dd-search-all">🔍 Tìm toàn văn "${escapeHtml(q)}" trong tất cả ${DATA.docs.length} tài liệu gốc →</button>`;
    dd.innerHTML = html;
    dd.classList.add("open");

    dd.querySelectorAll("[data-dd-drug]").forEach((b) =>
      b.addEventListener("click", () => {
        dd.classList.remove("open");
        openDrugById(b.dataset.ddDrug);
      })
    );
    dd.querySelectorAll("[data-dd-path]").forEach((b) =>
      b.addEventListener("click", () => {
        dd.classList.remove("open");
        state.selectedPathogenId = b.dataset.ddPath;
        state.mobileDetailOpen.pathogens = true;
        switchTab("pathogens");
      })
    );
    dd.querySelectorAll("[data-dd-syn]").forEach((b) =>
      b.addEventListener("click", () => {
        dd.classList.remove("open");
        state.selectedSyndromeId = b.dataset.ddSyn;
        state.mobileDetailOpen.syndromes = true;
        switchTab("syndromes");
      })
    );
    document.getElementById("dd-search-all").addEventListener("click", () => {
      dd.classList.remove("open");
      openSearchWithQuery(q);
    });
  }

  // ---------- Bookmarks Drawer ----------
  function renderBookmarksDrawer() {
    const listEl = document.getElementById("bookmarks-list");
    if (state.bookmarks.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Chưa có mục nào được lưu. Bấm "☆ Lưu" ở chi tiết thuốc, vi khuẩn hoặc bệnh lý để ghi nhớ nhanh.</div>';
      return;
    }
    listEl.innerHTML = state.bookmarks
      .map(
        (b, idx) => `
      <div class="source-card" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <button type="button" style="border:none;background:transparent;text-align:left;font-weight:600;" data-bm-open="${idx}">
          <span class="badge badge-neutral" style="margin-right:6px;">${escapeHtml(b.type)}</span>
          ${escapeHtml(b.title)}
        </button>
        <button type="button" class="btn btn-sm" data-bm-del="${idx}">✕</button>
      </div>
    `
      )
      .join("");

    listEl.querySelectorAll("[data-bm-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = state.bookmarks[Number(btn.dataset.bmOpen)];
        closeBookmarksDrawer();
        if (b.type === "drug") openDrugById(b.id);
        else if (b.type === "pathogen") {
          state.selectedPathogenId = b.id;
          state.mobileDetailOpen.pathogens = true;
          switchTab("pathogens");
        } else if (b.type === "syndrome") {
          state.selectedSyndromeId = b.id;
          state.mobileDetailOpen.syndromes = true;
          switchTab("syndromes");
        }
      });
    });

    listEl.querySelectorAll("[data-bm-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bookmarks.splice(Number(btn.dataset.bmDel), 1);
        store.set("abx_bookmarks_v1", state.bookmarks);
        updateBookmarksBadge();
        renderBookmarksDrawer();
      });
    });
  }

  function closeBookmarksDrawer() {
    const dr = document.getElementById("bookmarks-drawer");
    dr.classList.remove("open");
    dr.setAttribute("aria-hidden", "true");
  }

  // ---------- Theme & Initialization ----------
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    store.set("abx_theme_v1", theme);
    document.getElementById("theme-toggle").textContent = theme === "dark" ? "☀️ Ban ngày" : "🌙 Trực đêm";
    const metaTheme = document.getElementById("meta-theme-color");
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#0b1220" : "#0f766e");
    }
  }

  function bindEvents() {
    // Desktop Tabs + Mobile Bottom Nav
    document.querySelectorAll(".tab-btn, .bottom-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Theme & Disclaimer
    document.getElementById("theme-toggle").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });
    document.getElementById("dismiss-disclaimer").addEventListener("click", () => {
      document.getElementById("disclaimer-bar").style.display = "none";
    });

    // Global Search
    const gSearch = document.getElementById("global-search");
    let gTimer = null;
    gSearch.addEventListener("input", () => {
      clearTimeout(gTimer);
      gTimer = setTimeout(() => renderGlobalDropdown(gSearch.value), 140);
    });
    gSearch.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && gSearch.value.trim()) {
        document.getElementById("search-dropdown").classList.remove("open");
        openSearchWithQuery(gSearch.value.trim());
      }
    });
    document.getElementById("global-search-clear").addEventListener("click", () => {
      gSearch.value = "";
      renderGlobalDropdown("");
      gSearch.focus();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        document.getElementById("search-dropdown").classList.remove("open");
      }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        gSearch.focus();
      } else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        gSearch.focus();
      } else if (e.key === "Escape") {
        document.getElementById("search-dropdown").classList.remove("open");
        closeBookmarksDrawer();
      }
    });

    // Drug list clicks & filters
    document.getElementById("drugs-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-drug-id]");
      if (btn) {
        state.selectedDrugId = btn.dataset.drugId;
        state.mobileDetailOpen.drugs = true;
        renderDrugsView();
        scrollPageTopIfMobile();
      }
    });
    document.getElementById("toggle-drug-filters").addEventListener("click", () => {
      state.mobileFiltersOpen = !state.mobileFiltersOpen;
      renderDrugsView();
    });
    let dTimer = null;
    document.getElementById("drug-filter-input").addEventListener("input", (e) => {
      clearTimeout(dTimer);
      dTimer = setTimeout(() => {
        state.drugFilters.q = e.target.value;
        renderDrugsView();
      }, 120);
    });
    document.getElementById("drug-tier-select").addEventListener("change", (e) => {
      state.drugFilters.tier = e.target.value;
      renderDrugsView();
    });
    document.getElementById("drug-group-select").addEventListener("change", (e) => {
      state.drugFilters.group = e.target.value;
      renderDrugsView();
    });
    document.getElementById("drug-aware-select").addEventListener("change", (e) => {
      state.drugFilters.aware = e.target.value;
      renderDrugsView();
    });
    document.getElementById("drug-byt-select").addEventListener("change", (e) => {
      state.drugFilters.byt = e.target.value;
      renderDrugsView();
    });
    document.getElementById("drug-renal-only").addEventListener("click", (e) => {
      state.drugFilters.renalOnly = !state.drugFilters.renalOnly;
      e.target.classList.toggle("active", state.drugFilters.renalOnly);
      renderDrugsView();
    });

    // Tiers checklist toggle
    document.getElementById("tier-checklist-toggle").addEventListener("click", () => {
      state.tierChecklistOpen = !state.tierChecklistOpen;
      renderTiersView();
    });

    // Pathogens & Syndromes
    document.getElementById("pathogens-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pathogen-id]");
      if (btn) {
        state.selectedPathogenId = btn.dataset.pathogenId;
        state.mobileDetailOpen.pathogens = true;
        renderPathogensView();
        scrollPageTopIfMobile();
      }
    });
    document.getElementById("pathogen-filter-input").addEventListener("input", (e) => {
      state.pathogenQuery = e.target.value;
      renderPathogensView();
    });
    document.getElementById("syndromes-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-syndrome-id]");
      if (btn) {
        state.selectedSyndromeId = btn.dataset.syndromeId;
        state.mobileDetailOpen.syndromes = true;
        renderSyndromesView();
        scrollPageTopIfMobile();
      }
    });
    document.getElementById("syndrome-filter-input").addEventListener("input", (e) => {
      state.syndromeQuery = e.target.value;
      renderSyndromesView();
    });

    // Calculator
    ["calc-age", "calc-weight", "calc-height", "calc-scr"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderCalculator);
    });
    document.querySelectorAll("#view-calculator [data-sex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#view-calculator [data-sex]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderCalculator();
      });
    });
    document.querySelectorAll("#view-calculator [data-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prev = document.querySelector("#view-calculator [data-unit].active").dataset.unit;
        const next = btn.dataset.unit;
        if (prev !== next) {
          const inp = document.getElementById("calc-scr");
          const val = Number(inp.value);
          if (val > 0) {
            inp.value = next === "mg" ? (val / 88.4).toFixed(2) : Math.round(val * 88.4);
            inp.step = next === "mg" ? "0.1" : "1";
          }
          document.querySelectorAll("#view-calculator [data-unit]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderCalculator();
        }
      });
    });
    document.getElementById("apply-renal-btn").addEventListener("click", applyRenalToSystem);
    document.getElementById("reset-renal-btn").addEventListener("click", () => {
      document.getElementById("calc-age").value = 65;
      document.getElementById("calc-weight").value = 65;
      document.getElementById("calc-height").value = 168;
      document.querySelectorAll("#view-calculator [data-unit]").forEach((b) => b.classList.toggle("active", b.dataset.unit === "umol"));
      document.getElementById("calc-scr").value = 132.6;
      clearRenalSystem();
      renderCalculator();
    });
    document.getElementById("active-renal-chip").addEventListener("click", (e) => {
      if (e.target.id === "active-renal-clear") {
        clearRenalSystem();
      } else {
        switchTab("calculator");
      }
    });

    // Full-Text Search
    const ftInput = document.getElementById("ft-search-input");
    let ftTimer = null;
    ftInput.addEventListener("input", () => {
      clearTimeout(ftTimer);
      ftTimer = setTimeout(() => {
        state.readerDocId = null;
        state.ftQuery = ftInput.value;
        state.ftLimit = 40;
        renderFullTextSearch();
      }, 150);
    });
    document.getElementById("ft-search-btn").addEventListener("click", () => {
      state.readerDocId = null;
      state.ftQuery = ftInput.value;
      state.ftLimit = 40;
      renderFullTextSearch();
    });
    document.getElementById("ft-synonym-toggle").addEventListener("click", (e) => {
      state.ftUseSynonyms = !state.ftUseSynonyms;
      e.target.classList.toggle("active", state.ftUseSynonyms);
      renderFullTextSearch();
    });
    document.getElementById("ft-load-more").addEventListener("click", () => {
      state.ftLimit += 40;
      renderFullTextSearch();
    });
    document.getElementById("back-to-results-btn").addEventListener("click", () => {
      state.readerDocId = null;
      renderFullTextSearch();
    });

    // Bookmarks Drawer
    document.getElementById("bookmarks-btn").addEventListener("click", () => {
      const dr = document.getElementById("bookmarks-drawer");
      dr.classList.add("open");
      dr.setAttribute("aria-hidden", "false");
      renderBookmarksDrawer();
    });
    document.getElementById("close-bookmarks").addEventListener("click", closeBookmarksDrawer);
    document.getElementById("bookmarks-drawer").addEventListener("click", (e) => {
      if (e.target.id === "bookmarks-drawer") closeBookmarksDrawer();
    });
  }

  function init() {
    document.getElementById("count-drugs").textContent = String(DATA.drugs.length);
    document.getElementById("count-pathogens").textContent = String(DATA.pathogens.length);
    document.getElementById("count-syndromes").textContent = String(DATA.syndromes.length);
    document.getElementById("count-docs").textContent = String(DATA.docs.length);

    applyTheme(state.theme);
    updateBookmarksBadge();
    populateDrugGroupFilter();
    bindEvents();
    renderDrugsView();
    renderCalculator();

    setTimeout(ensureSearchIndex, 40);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
