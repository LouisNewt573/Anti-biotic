(function () {
  "use strict";

  const DATA = window.__ABX_DATA__ || {
    drugs: [],
    pathogens: [],
    syndromes: [],
    pediatrics: { ageGroups: [], ageSafetyAlerts: {}, oralSuspensions: {}, diseases: [] },
    synonyms: [],
    tiers: { checklist: [], organs: [], tiers: [] },
    learning: {
      targets: [],
      pkpdSummary: { pkpdRows: [], bactericidalVsStatic: {} },
      classes: [],
      cephalosporinGenerations: [],
      spectrumMatrix: { bugs: [], rows: [] },
      flashcards: [],
      quiz: [],
    },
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

  const ICONS = {
    search: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    sliders: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="21" y2="21"/><line x1="4" x2="20" y1="14" y2="14"/><line x1="4" x2="20" y1="7" y2="7"/><circle cx="9" cy="14" r="2"/><circle cx="15" cy="7" r="2"/></svg>',
    book: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    star: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFilled: '<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    copy: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    layers: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>',
    moon: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    sun: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    alert: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    bolt: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    grad: '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  };

  const isDesktopInitial = typeof window !== "undefined" ? window.innerWidth > 768 : true;

  const state = {
    activeTab: "drugs",
    lastClinicalTab: "drugs",
    selectedDrugId: DATA.drugs[0] ? DATA.drugs[0].id : null,
    selectedPathogenId: DATA.pathogens[0] ? DATA.pathogens[0].id : null,
    selectedSyndromeId: DATA.syndromes[0] ? DATA.syndromes[0].id : null,
    syndromePopulation: "adult",
    selectedPedDiseaseId:
      DATA.pediatrics && DATA.pediatrics.diseases && DATA.pediatrics.diseases[0]
        ? DATA.pediatrics.diseases[0].id
        : null,
    pedAgeGroup: "all",
    pedWeightKg: "",
    pedSafetyOpen: false,
    pedBarExpandedMobile: false,
    pedSuspensionChoice: {},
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
    learnSubTab: "cell",
    activeCellTarget: "cell-wall",
    classFilterTarget: "",
    classSearchQ: "",
    matrixFilterBug: -1,
    practiceMode: "flashcards",
    fcTopic: "all",
    fcUnmasteredOnly: false,
    fcIndex: 0,
    fcFlipped: false,
    fcMastered: store.get("abx_fc_mastered_v1", []),
    quizTopic: "all",
    quizSession: null,
    showAllExtras: store.get("abx_show_extras_v1", false),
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

  function awareTextLabel(aware) {
    if (!aware) return "";
    if (aware === "Không khuyến cáo (WHO)") return "WHO: Không khuyến cáo";
    return `WHO: ${aware}`;
  }

  function awareCls(aware) {
    if (!aware) return "neutral";
    if (aware === "Access") return "access";
    if (aware === "Watch") return "watch";
    if (aware === "Reserve") return "reserve";
    if (aware === "Không khuyến cáo (WHO)") return "notrec";
    return "new";
  }

  function awareBadgeHtml(aware) {
    if (!aware) return "";
    if (aware === "Access") return '<span class="badge badge-access">WHO: Access</span>';
    if (aware === "Watch") return '<span class="badge badge-watch">WHO: Watch</span>';
    if (aware === "Reserve") return '<span class="badge badge-reserve">WHO: Reserve</span>';
    if (aware === "Không khuyến cáo (WHO)") return '<span class="badge badge-notrec">WHO: Không khuyến cáo</span>';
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

  function getEscPriorityLevel(lineText) {
    const s = String(lineText || "").toLowerCase();
    if (!s) return "rec1";
    if (s.includes("tránh") || s.includes("chống chỉ định") || s.includes("không khuyến cáo")) {
      return "rec4";
    }
    if (s.includes("ưu tiên") && !s.includes("cứu cánh") && !s.includes("thay thế")) {
      return "rec1";
    }
    if (
      s.includes("dị ứng") ||
      s.includes("thất bại") ||
      s.includes("nôn nhiều") ||
      s.includes("đa kháng") ||
      s.includes("esbl") ||
      s.includes("sốc") ||
      s.includes("giảm bc") ||
      s.includes("bệnh viện") ||
      s.includes("cứu cánh") ||
      s.includes("bậc 4") ||
      s.includes("nặng / kháng") ||
      s.includes("thay thế")
    ) {
      return "rec3";
    }
    if (
      s.includes("cân nhắc") ||
      s.includes("nguy cơ") ||
      s.includes("hàng 2") ||
      s.includes("chuyển tiếp") ||
      s.includes("có mủ") ||
      s.includes("nghi tụ cầu") ||
      s.includes("phối hợp") ||
      s.includes("theo ksđ")
    ) {
      return "rec2";
    }
    return "rec1";
  }

  function escPriorityLegendHtml() {
    return `
      <div class="esc-legend-bar" aria-label="Chú giải mức ưu tiên ESC 2026">
        <span style="font-weight:700; color:var(--text);">Quy ước mức ưu tiên:</span>
        <span class="esc-legend-item"><span class="esc-swatch rec1"></span>Ưu tiên Hàng 1</span>
        <span class="esc-legend-item"><span class="esc-swatch rec2"></span>Cân nhắc / Hàng 2 / Có nguy cơ</span>
        <span class="esc-legend-item"><span class="esc-swatch rec3"></span>Thay thế / Dị ứng / Leo thang</span>
        <span class="esc-legend-item"><span class="esc-swatch rec4"></span>Cảnh báo / Tránh dùng</span>
      </div>
    `;
  }

  function renderBulletListHtml(input) {
    const rawItems = Array.isArray(input) ? input : [input];
    const bullets = [];
    rawItems.forEach((raw) => {
      if (!raw) return;
      String(raw)
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((line) => {
          if (line.length > 130 && line.includes("; ")) {
            const parts = line.split(/;\s+/).map((x) => x.trim()).filter(Boolean);
            if (parts.length >= 2 && parts.every((p) => p.length >= 16)) {
              parts.forEach((p) => {
                const cap = p.charAt(0).toUpperCase() + p.slice(1);
                bullets.push(cap);
              });
              return;
            }
          }
          bullets.push(line);
        });
    });

    if (!bullets.length) return "";
    return `<ul class="esc-bullets">${bullets
      .map((item) => {
        const colonIdx = item.indexOf(":");
        if (
          colonIdx > 1 &&
          colonIdx <= 48 &&
          item[colonIdx + 1] === " " &&
          !/https?/i.test(item.slice(0, colonIdx))
        ) {
          const head = item.slice(0, colonIdx + 1);
          const rest = item.slice(colonIdx + 1).trimStart();
          return `<li><strong>${escapeHtml(head)}</strong> ${escapeHtml(rest)}</li>`;
        }
        return `<li>${escapeHtml(item)}</li>`;
      })
      .join("")}</ul>`;
  }

  function renderExtraDetails(key, title, innerHtml) {
    if (!innerHtml) return "";
    return `
      <details class="esc-extra-block" data-extra="${escapeHtml(key)}"${state.showAllExtras ? " open" : ""}>
        <summary class="esc-extra-summary">
          <span>${escapeHtml(title)}</span>
          <span class="esc-extra-chevron" aria-hidden="true">▾</span>
        </summary>
        <div class="esc-extra-body">${innerHtml}</div>
      </details>
    `;
  }

  function toggleAllExtras() {
    state.showAllExtras = !state.showAllExtras;
    store.set("abx_show_extras_v1", state.showAllExtras);
    renderCurrentView();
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
    if (tab !== "learn") {
      state.lastClinicalTab = tab;
    }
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
    const learnBtn = document.getElementById("learn-btn");
    if (learnBtn) {
      learnBtn.classList.toggle("active", tab === "learn");
    }
    renderCurrentView();
    scrollPageTopIfMobile();
  }

  function renderCurrentView() {
    if (state.activeTab === "drugs") renderDrugsView();
    else if (state.activeTab === "tiers") renderTiersView();
    else if (state.activeTab === "pathogens") renderPathogensView();
    else if (state.activeTab === "syndromes") renderSyndromesView();
    else if (state.activeTab === "calculator") renderCalculator();
    else if (state.activeTab === "learn") renderLearnView();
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

  function openPedDiseaseById(pedId) {
    state.syndromePopulation = "pediatric";
    state.selectedPedDiseaseId = pedId;
    state.pedAgeGroup = "all";
    state.syndromeQuery = "";
    const sf = document.getElementById("syndrome-filter-input");
    if (sf) sf.value = "";
    state.mobileDetailOpen.syndromes = true;
    state.pedBarExpandedMobile = false;
    switchTab("syndromes");
  }

  function openLearnTarget(targetId) {
    state.learnSubTab = "cell";
    state.activeCellTarget = targetId || "cell-wall";
    switchTab("learn");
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
      toggleBtn.innerHTML = advCount > 0
        ? `${ICONS.sliders}<span>Bộ lọc (${advCount})</span>`
        : `${ICONS.sliders}<span>Bộ lọc</span>`;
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
        <div class="drug-meta-line">
          <span class="meta-dot tier-dot-${escapeHtml(String(d.tier))}" aria-hidden="true"></span>
          <span>Bậc ${escapeHtml(String(d.tier))}${d.aware ? ` · ${escapeHtml(d.aware === "Không khuyến cáo (WHO)" ? "Không khuyến cáo" : d.aware)}` : ""}${d.bytStewardship ? ` · ${escapeHtml(d.bytStewardship)}` : ""}${d.renal ? " · Chỉnh thận" : ""}</span>
        </div>
      </button>
    `
      )
      .join("");

    const drug = filtered.find((d) => d.id === state.selectedDrugId) || filtered[0];
    const activeCol = getActiveRenalColumn();
    const bookmarked = isBookmarked("drug", drug.id);

    const formatDosingItems = (src) => {
      const lines = [];
      if (src.adult) lines.push(`Người lớn: ${src.adult}`);
      if (src.pediatric) lines.push(`Trẻ em: ${src.pediatric}`);
      if (src.extendedInfusion) lines.push(`Truyền kéo dài (PK/PD): ${src.extendedInfusion}`);
      if (src.highCrclNote) lines.push(`Lưu ý CrCl cao / ARC: ${src.highCrclNote}`);
      if (src.notes) lines.push(`Ghi chú: ${src.notes}`);
      if (!lines.length) return "";
      const splitLines = [];
      lines.forEach((entry) => {
        String(entry)
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean)
          .forEach((x) => splitLines.push(x));
      });
      return renderBulletListHtml(splitLines);
    };

    const dosingHtml = (drug.dosingSources || [])
      .map(
        (src) => `
      <div class="source-card">
        <div class="source-card-head">
          <span class="source-title">${escapeHtml(src.source)}</span>
          <div class="source-meta-actions">
            ${src.year ? `<span class="source-year ${src.year < 2020 ? "old" : ""}">Năm ${escapeHtml(String(src.year))}${src.year < 2020 ? " (Tham khảo cũ)" : ""}</span>` : ""}
            ${src.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(src.docId)}" data-anchor="${escapeHtml(drug.name.split(" ")[0])}">Xem tài liệu gốc</button>` : ""}
          </div>
        </div>
        <div class="source-body">
          ${formatDosingItems(src)}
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
          ${r.arc_high ? `<div class="outdated-banner ${activeCol === "arc_high" ? "renal-cell-active" : ""}" style="background:var(--new-bg); border-color:var(--new-bd); color:var(--new-fg);">${ICONS.bolt}<span><strong>Tăng thanh thải thận (ARC):</strong> ${escapeHtml(r.arc_high)} ${activeCol === "arc_high" ? '<span class="renal-active-tag">Phù hợp CrCl BN</span>' : ""}</span></div>` : ""}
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
          ${r.note ? `<div style="font-size:12.5px; color:var(--text-muted); margin-top:6px;">${renderBulletListHtml(`Lưu ý chỉnh thận: ${r.note}`)}</div>` : ""}
        </div>
      `;
    } else {
      renalHtml = `
        <div class="section-block" style="margin-top:10px;">
          <div style="font-size:12.5px; color:var(--text-muted);">
            <strong>Chỉnh liều thận:</strong> Không cần chỉnh liều thường quy hoặc chưa có bảng quy chuẩn VNACCM 2020 (đối chiếu tài liệu gốc khi CrCl thấp).
          </div>
        </div>
      `;
    }

    let clsiExtraHtml = "";
    if (drug.clsi2026) {
      const c = drug.clsi2026;
      const clsiInner = `
        <div class="table-wrap" style="margin-top:10px;">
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
        ${c.notes ? `<div style="font-size:12.5px; color:var(--text-muted); margin-top:6px;">${renderBulletListHtml(c.notes)}</div>` : ""}
      `;
      clsiExtraHtml = renderExtraDetails("clsi", "Điểm gãy nhạy cảm CLSI 2026 (IDSA Table 2)", clsiInner);
    }

    const pearlsExtraHtml =
      drug.clinicalPearls && drug.clinicalPearls.length
        ? renderExtraDetails(
            "pearls",
            `Lưu ý lâm sàng chọn lọc (${drug.clinicalPearls.length} điểm)`,
            `<div class="pearls-box">${renderBulletListHtml(drug.clinicalPearls)}</div>`
          )
        : "";

    const pharmExtraHtml = drug.pharmacology
      ? renderExtraDetails(
          "pharm",
          "Bản chất dược lý (Cơ chế · PK/PD · ADR kinh điển)",
          `<div class="pharm-box">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
              <strong style="font-size:13px; color:var(--esc-navy);">Đặc tính dược lý học</strong>
              <button type="button" class="btn btn-sm btn-primary" data-open-learn-target="${escapeHtml(drug.pharmacology.targetId || "cell-wall")}">${ICONS.grad}<span>Xem trên sơ đồ tế bào</span></button>
            </div>
            <div class="pharm-grid">
              <div class="pharm-kv"><div class="pharm-k">Đích tác động</div><div class="pharm-v">${escapeHtml(drug.pharmacology.targetSite || "—")}</div></div>
              <div class="pharm-kv"><div class="pharm-k">Tính chất</div><div class="pharm-v">${escapeHtml(drug.pharmacology.actionType || "—")}</div></div>
              <div class="pharm-kv"><div class="pharm-k">Thông số PK/PD</div><div class="pharm-v">${escapeHtml(drug.pharmacology.pkpd || "—")}</div></div>
              <div class="pharm-kv"><div class="pharm-k">ADR kinh điển</div><div class="pharm-v">${escapeHtml(drug.pharmacology.keyAdr || "—")}</div></div>
            </div>
            <div style="margin-top:8px; font-size:13px; line-height:1.5;">${renderBulletListHtml(`Cơ chế phân tử: ${drug.pharmacology.mechanism || "—"}`)}</div>
          </div>`
        )
      : "";

    const pedIvExtraHtml = drug.pediatricIV
      ? renderExtraDetails(
          "pediatric-iv",
          "Pha truyền & Tốc độ TM Nhi khoa (Teddy Bear Book 10th Ed.)",
          `<div class="source-card" style="margin-top:10px; margin-bottom:0;">
            <div class="source-card-head">
              <span class="source-title">${escapeHtml(drug.pediatricIV.source || "ASHP Teddy Bear Book 10th Ed.")}</span>
              <div class="source-meta-actions">
                <button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(drug.pediatricIV.docId || "Pediatric_Injectable_Antibiotics_Teddy_Bear_10th")}" data-anchor="${escapeHtml(drug.pediatricIV.anchor || drug.name.split(" ")[0])}">Xem chuyên luận gốc</button>
              </div>
            </div>
            <div class="source-body">
              ${renderBulletListHtml([
                drug.pediatricIV.maxConc ? `Nồng độ tối đa: ${drug.pediatricIV.maxConc}` : "",
                drug.pediatricIV.infusionRate ? `Tốc độ truyền: ${drug.pediatricIV.infusionRate}` : "",
                drug.pediatricIV.diluents ? `Dung môi tương thích: ${drug.pediatricIV.diluents}` : "",
                drug.pediatricIV.caution ? `Lưu ý Nhi / Sơ sinh: ${drug.pediatricIV.caution}` : "",
              ].filter(Boolean))}
            </div>
          </div>`
        )
      : "";

    const hasExtras = Boolean(pedIvExtraHtml || pearlsExtraHtml || pharmExtraHtml || clsiExtraHtml);

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-drugs-list">← Danh sách thuốc</button>
        <span class="mobile-back-meta">${escapeHtml(drug.group)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(drug.name)}</h2>
          <p class="detail-subtitle">${escapeHtml(drug.vnName && drug.vnName !== drug.name ? `Tên VN: ${drug.vnName} · ` : "")}${escapeHtml(drug.group)}</p>
          <div class="clinical-meta-strip">
            <span class="meta-item"><span class="meta-dot tier-dot-${escapeHtml(String(drug.tier))}" aria-hidden="true"></span><strong>Bậc ${escapeHtml(String(drug.tier))}</strong></span>
            ${drug.aware ? `<span class="meta-sep" aria-hidden="true">·</span><span class="meta-item meta-aware-${awareCls(drug.aware)}">${escapeHtml(awareTextLabel(drug.aware))}</span>` : ""}
            ${drug.bytStewardship ? `<span class="meta-sep" aria-hidden="true">·</span><span class="meta-item">BYT QĐ 5631: ${escapeHtml(drug.bytStewardship)}</span>` : ""}
          </div>
        </div>
        <div class="detail-actions">
          <div class="action-toolbar">
            ${hasExtras ? `<button type="button" class="btn btn-sm toggle-extras-btn">${ICONS.layers}<span>${state.showAllExtras ? "Thu gọn bổ sung" : "Mở hết bổ sung"}</span></button>` : ""}
            <button type="button" class="btn btn-sm" id="bm-drug-btn">${bookmarked ? ICONS.starFilled : ICONS.star}<span>${bookmarked ? "Đã lưu" : "Lưu"}</span></button>
            <button type="button" class="btn btn-sm" id="copy-drug-btn">${ICONS.copy}<span>Sao chép liều</span></button>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="search-drug-ft-btn">${ICONS.search}<span>Tìm trong ${DATA.docs.length} tài liệu</span></button>
        </div>
      </div>

      <div class="esc-key-box"><div class="esc-key-label">Tra cứu nhanh · Phổ &amp; Định vị</div><div class="esc-bullets-wrap">${renderBulletListHtml(drug.spectrum)}</div></div>

      <div class="section-block">
        <h3 class="section-heading">Liều dùng chính đối chiếu theo nguồn</h3>
        ${dosingHtml}
      </div>

      ${renalHtml}

      ${
        hasExtras
          ? `
            <div class="esc-extra-zone-label"><span>Thông tin bổ sung (chọn lọc · Bấm để mở)</span></div>
            ${pedIvExtraHtml}
            ${pearlsExtraHtml}
            ${pharmExtraHtml}
            ${clsiExtraHtml}
          `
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
    detailEl.querySelectorAll(".toggle-extras-btn").forEach((btn) => {
      btn.addEventListener("click", toggleAllExtras);
    });
    detailEl.querySelectorAll("[data-open-learn-target]").forEach((btn) => {
      btn.addEventListener("click", () => openLearnTarget(btn.dataset.openLearnTarget));
    });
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
    ladderEl.innerHTML =
      escPriorityLegendHtml() +
      tiers
        .map((t, idx) => {
          const org = (t.byOrgan && t.byOrgan[state.activeTierOrgan]) || (t.byOrgan && t.byOrgan.all) || {};
          const nextArrow =
            idx < tiers.length - 1
              ? `<div class="tier-arrow">
                  <span>↓ <strong>Khi không đáp ứng sau 48–72h:</strong> ${escapeHtml(org.escalateWhen || "")}</span>
                  <span>↑ <em>Xuống thang khi có KSĐ</em></span>
                </div>`
              : "";

          return `
            <article class="tier-card ${escapeHtml(t.colorClass || `tier-${t.level}`)}">
              <div class="tier-card-head">
                <div class="tier-head-left">
                  <span class="tier-step-num">${escapeHtml(String(t.level))}</span>
                  <div>
                    <h3 class="tier-title">${escapeHtml(t.title)}</h3>
                    <div class="tier-sub">${escapeHtml(t.subtitle)}</div>
                  </div>
                </div>
                <span class="tier-stewardship-line">${escapeHtml(t.stewardshipNote)}</span>
              </div>
              <div class="tier-card-body">
                <div class="tier-indication-block">
                  <div><strong>Bối cảnh chỉ định:</strong> ${escapeHtml(org.context || "")}</div>
                  <div><strong>Tác nhân đích:</strong> ${escapeHtml(org.targets || "")}</div>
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

    const allG = item.guidelines || [];
    const mainG = allG.slice(0, 1);
    const extraG = allG.slice(1);
    const renderPathCard = (g) => `
      <div class="source-card">
        <div class="source-card-head">
          <span class="source-title">${escapeHtml(g.source)}</span>
          <div class="source-meta-actions">
            ${g.year ? `<span class="source-year ${g.year < 2020 ? "old" : ""}">Năm ${escapeHtml(String(g.year))}${g.year < 2020 ? " (Tham khảo cũ)" : ""}</span>` : ""}
            ${g.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(g.docId)}" data-anchor="${escapeHtml(g.searchAnchor || item.shortName)}">Đọc tài liệu gốc</button>` : ""}
          </div>
        </div>
        <div class="source-body">
          <ul>${(g.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
        </div>
      </div>
    `;

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-pathogens-list">← Danh sách vi khuẩn</button>
        <span class="mobile-back-meta">${escapeHtml(item.gram)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-subtitle">${escapeHtml(item.gram)} · ${escapeHtml(item.species)}</p>
        </div>
        <div class="detail-actions">
          <div class="action-toolbar">
            <button type="button" class="btn btn-sm toggle-extras-btn">${ICONS.layers}<span>${state.showAllExtras ? "Thu gọn bổ sung" : "Mở hết bổ sung"}</span></button>
            <button type="button" class="btn btn-sm" id="bm-path-btn">${bookmarked ? ICONS.starFilled : ICONS.star}<span>${bookmarked ? "Đã lưu" : "Lưu"}</span></button>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="search-path-ft-btn">${ICONS.search}<span>Tìm toàn văn</span></button>
        </div>
      </div>

      <div class="esc-key-box"><div class="esc-key-label">Tra cứu nhanh · Điểm cốt lõi</div><div class="esc-bullets-wrap">${renderBulletListHtml(item.summary)}</div></div>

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
        <h3 class="section-heading">Khuyến cáo điều trị chính</h3>
        ${mainG.map(renderPathCard).join("")}
      </div>

      ${
        item.avoidNotes
          ? `<div class="section-block"><div class="esc-danger-box"><div class="esc-danger-label">${ICONS.alert}<span>Cảnh báo đề kháng &amp; Kháng sinh cần tránh</span></div><div class="esc-bullets-wrap">${renderBulletListHtml(item.avoidNotes)}</div></div></div>`
          : ""
      }

      ${
        extraG.length
          ? `
            <div class="esc-extra-zone-label"><span>Thông tin bổ sung (chọn lọc)</span></div>
            ${renderExtraDetails(
              "extra-guidelines",
              `Đối chiếu thêm tài liệu khác (${extraG.length} nguồn)`,
              `<div style="margin-top:10px;">${extraG.map(renderPathCard).join("")}</div>`
            )}
          `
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
    detailEl.querySelectorAll(".toggle-extras-btn").forEach((btn) => {
      btn.addEventListener("click", toggleAllExtras);
    });
    detailEl.querySelectorAll("[data-jump-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.jumpDrug));
    });
    detailEl.querySelectorAll(".open-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDocAt(btn.dataset.docId, btn.dataset.anchor));
    });
    document.getElementById("bm-path-btn").addEventListener("click", () => toggleBookmark("pathogen", item.id, item.name));
    document.getElementById("search-path-ft-btn").addEventListener("click", () => openSearchWithQuery(item.shortName));
  }

  // ---------- Syndromes & Pediatric Infectious Diseases View ----------
  function formatPedNum(val, allowDecimal) {
    if (!Number.isFinite(val)) return "--";
    const nearInt = Math.abs(val - Math.round(val)) < 0.05;
    if (nearInt || (!allowDecimal && val >= 100)) {
      const r = Math.round(val);
      return r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    const fixed = (Math.round(val * 10) / 10).toFixed(1);
    const parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return parts[1] === "0" ? parts[0] : `${parts[0]},${parts[1]}`;
  }

  function formatPedRange(minVal, maxVal, unit, allowDecimal) {
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return "--";
    const a = formatPedNum(minVal, allowDecimal);
    const b = formatPedNum(maxVal, allowDecimal);
    return a === b ? `${a} ${unit}` : `${a}–${b} ${unit}`;
  }

  function computePedDose(row, weightRaw) {
    const w = parseFloat(String(weightRaw || "").replace(",", "."));
    if (!Number.isFinite(w) || w <= 0) return null;
    const dpd = Math.max(1, Number(row.dosesPerDay) || 1);

    let singleMin;
    let singleMax;
    let dailyMin;
    let dailyMax;

    if (row.basis === "per_dose") {
      singleMin = row.mgPerKgMin * w;
      singleMax = row.mgPerKgMax * w;
      dailyMin = singleMin * dpd;
      dailyMax = singleMax * dpd;
    } else {
      dailyMin = row.mgPerKgMin * w;
      dailyMax = row.mgPerKgMax * w;
      singleMin = dailyMin / dpd;
      singleMax = dailyMax / dpd;
    }

    let isCapped = false;
    if (row.maxDailyDoseMg != null && dailyMax > row.maxDailyDoseMg) {
      isCapped = true;
      dailyMax = row.maxDailyDoseMg;
      dailyMin = Math.min(dailyMin, row.maxDailyDoseMg);
      singleMin = Math.min(singleMin, dailyMin / dpd);
      singleMax = Math.min(singleMax, dailyMax / dpd);
    }
    if (row.maxSingleDoseMg != null && singleMax > row.maxSingleDoseMg) {
      isCapped = true;
      singleMax = row.maxSingleDoseMg;
      singleMin = Math.min(singleMin, row.maxSingleDoseMg);
      dailyMin = Math.min(dailyMin, singleMin * dpd);
      dailyMax = Math.min(dailyMax, singleMax * dpd);
    }

    const singleText = formatPedRange(singleMin, singleMax, "mg/lần", false);
    const dailyText = formatPedRange(dailyMin, dailyMax, "mg/ngày", false);

    let mlText = null;
    let suspOptions = null;
    let suspIdx = 0;
    let activeSusp = null;
    const allSusp = (DATA.pediatrics && DATA.pediatrics.oralSuspensions) || {};
    if (row.suspensionKey && Array.isArray(allSusp[row.suspensionKey]) && allSusp[row.suspensionKey].length) {
      suspOptions = allSusp[row.suspensionKey];
      const savedIdx = Number(state.pedSuspensionChoice[row.suspensionKey] || 0);
      suspIdx = savedIdx >= 0 && savedIdx < suspOptions.length ? savedIdx : 0;
      activeSusp = suspOptions[suspIdx];
      const mlMin = singleMin / activeSusp.mgPerMl;
      const mlMax = singleMax / activeSusp.mgPerMl;
      mlText = formatPedRange(mlMin, mlMax, "mL/lần", true);
    }

    return {
      weight: w,
      singleMin,
      singleMax,
      dailyMin,
      dailyMax,
      singleText,
      dailyText,
      isCapped,
      mlText,
      suspOptions,
      suspIdx,
      activeSusp,
    };
  }

  function renderPedSafetyPanel() {
    const wrap = document.getElementById("ped-safety-wrap");
    if (!wrap) return;
    const ped = DATA.pediatrics || {};
    const alertsMap = ped.ageSafetyAlerts || {};
    const alerts = alertsMap[state.pedAgeGroup] || alertsMap.all || [];
    const ageObj = (ped.ageGroups || []).find((a) => a.id === state.pedAgeGroup);
    const ageTitle = ageObj ? ageObj.label : "Tất cả lứa tuổi";

    wrap.innerHTML = `
      <button type="button" class="ped-safety-toggle" id="ped-safety-toggle" aria-expanded="${state.pedSafetyOpen ? "true" : "false"}">
        <span class="ped-safety-title">${ICONS.alert}<span>Cảnh báo an toàn kháng sinh (${escapeHtml(ageTitle)} · ${alerts.length} lưu ý)</span></span>
        <span>${state.pedSafetyOpen ? "Thu gọn ▴" : "Xem lưu ý ▾"}</span>
      </button>
      <div class="ped-safety-body ${state.pedSafetyOpen ? "open" : ""}" id="ped-safety-body">
        ${alerts
          .map(
            (a) => `
          <div class="ped-alert-item ${a.severity === "danger" ? "ped-alert-danger" : "ped-alert-warn"}">
            <strong>${a.severity === "danger" ? "Tránh dùng · " : "Thận trọng · "}${escapeHtml(a.drug)}:</strong> ${escapeHtml(a.detail)}
          </div>
        `
          )
          .join("")}
      </div>
    `;

    const toggleBtn = document.getElementById("ped-safety-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        state.pedSafetyOpen = !state.pedSafetyOpen;
        renderPedSafetyPanel();
      });
    }
  }

  function renderPedClinicalBar() {
    const bar = document.getElementById("ped-clinical-bar");
    if (!bar) return;
    const ped = DATA.pediatrics || {};
    const ageGroups = ped.ageGroups || [];
    const quickWeights = [
      { label: "3,5 kg (Sơ sinh)", val: "3.5" },
      { label: "8 kg (6–9th)", val: "8" },
      { label: "12 kg (2–3t)", val: "12" },
      { label: "18 kg (5t)", val: "18" },
      { label: "30 kg (9–10t)", val: "30" },
    ];

    if (!bar.querySelector("#ped-weight-input")) {
      bar.innerHTML = `
        <div class="ped-weight-row">
          <div class="ped-weight-input-wrap">
            <label for="ped-weight-input" style="font-size:13px; font-weight:700;">Cân nặng (kg):</label>
            <input id="ped-weight-input" class="ped-weight-input" type="number" min="0.5" max="120" step="0.1" placeholder="vd: 12" value="${escapeHtml(state.pedWeightKg)}" />
          </div>
          <button type="button" class="btn btn-sm ped-bar-toggle-mobile" id="ped-bar-expand-btn" aria-expanded="false"></button>
          <div class="ped-quick-weights" id="ped-quick-weights">
            ${quickWeights
              .map(
                (q) =>
                  `<button type="button" class="organ-pill" data-ped-qw="${q.val}">${escapeHtml(q.label)}</button>`
              )
              .join("")}
            <button type="button" class="organ-pill" id="ped-weight-clear">Xóa</button>
          </div>
        </div>
        <div class="ped-bar-details">
          <div>
            <div style="font-size:12px; font-weight:700; color:var(--text-secondary); margin-bottom:5px;">Nhóm tuổi bệnh nhi:</div>
            <div class="organ-pills" id="ped-age-pills" style="margin-top:0;"></div>
          </div>
          <div class="ped-safety-wrap" id="ped-safety-wrap"></div>
        </div>
      `;

      bar.querySelector("#ped-bar-expand-btn").addEventListener("click", () => {
        state.pedBarExpandedMobile = !state.pedBarExpandedMobile;
        renderPedClinicalBar();
      });

      bar.querySelector("#ped-weight-input").addEventListener("input", (e) => {
        state.pedWeightKg = e.target.value;
        syncPedQuickWeightButtons();
        renderPediatricsListAndDetail();
      });

      bar.querySelectorAll("[data-ped-qw]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.pedWeightKg = btn.dataset.pedQw;
          const inp = document.getElementById("ped-weight-input");
          if (inp) inp.value = state.pedWeightKg;
          syncPedQuickWeightButtons();
          renderPediatricsListAndDetail();
        });
      });

      bar.querySelector("#ped-weight-clear").addEventListener("click", () => {
        state.pedWeightKg = "";
        const inp = document.getElementById("ped-weight-input");
        if (inp) inp.value = "";
        syncPedQuickWeightButtons();
        renderPediatricsListAndDetail();
      });
    } else {
      const inp = bar.querySelector("#ped-weight-input");
      if (inp && inp.value !== state.pedWeightKg) {
        inp.value = state.pedWeightKg;
      }
    }

    const inMobileDetail = Boolean(state.mobileDetailOpen && state.mobileDetailOpen.syndromes);
    const compact = Boolean(inMobileDetail && !state.pedBarExpandedMobile);
    bar.classList.toggle("mobile-detail-ctx", inMobileDetail);
    bar.classList.toggle("mobile-compact", compact);

    const expandBtn = bar.querySelector("#ped-bar-expand-btn");
    if (expandBtn) {
      const ageObj = ageGroups.find((a) => a.id === state.pedAgeGroup);
      const shortAge = ageObj ? ageObj.short : "Tất cả";
      const alertsMap = ped.ageSafetyAlerts || {};
      const alertCnt = (alertsMap[state.pedAgeGroup] || alertsMap.all || []).length;
      expandBtn.textContent = state.pedBarExpandedMobile
        ? "Thu gọn bộ lọc ▴"
        : `${shortAge} · ${alertCnt} cảnh báo ▾`;
      expandBtn.setAttribute("aria-expanded", state.pedBarExpandedMobile ? "true" : "false");
    }

    syncPedQuickWeightButtons();

    const agePillsEl = bar.querySelector("#ped-age-pills");
    if (agePillsEl) {
      agePillsEl.innerHTML = ageGroups
        .map(
          (ag) =>
            `<button type="button" class="organ-pill ${state.pedAgeGroup === ag.id ? "active" : ""}" data-ped-age="${escapeHtml(ag.id)}">${escapeHtml(ag.label)}</button>`
        )
        .join("");
      agePillsEl.querySelectorAll("[data-ped-age]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.pedAgeGroup = btn.dataset.pedAge;
          if (state.pedAgeGroup !== "all") {
            state.pedSafetyOpen = true;
          }
          renderPedClinicalBar();
          renderPediatricsListAndDetail();
        });
      });
    }

    renderPedSafetyPanel();
  }

  function syncPedQuickWeightButtons() {
    const cur = String(state.pedWeightKg || "").trim();
    document.querySelectorAll("#ped-quick-weights [data-ped-qw]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.pedQw === cur);
    });
  }

  function getFilteredPedDiseases() {
    const ped = DATA.pediatrics || {};
    const all = ped.diseases || [];
    const exp = expandQuery(state.syndromeQuery, true);
    return all.filter((d) => {
      if (state.pedAgeGroup !== "all" && !(d.ageGroups || []).includes(state.pedAgeGroup)) {
        return false;
      }
      if (exp.concepts.length === 0) return true;
      const hay = normalizeText(
        `${d.name} ${d.shortName} ${d.category} ${d.setting} ${d.summary} ${(d.pedDosing || []).map((r) => r.drugName).join(" ")}`
      );
      return exp.concepts.every((alts) => alts.some((a) => hay.includes(a)));
    });
  }

  function renderPedDoseRegimenBlock(disease) {
    const rows = (disease.pedDosing || []).slice();
    const selAge = state.pedAgeGroup;

    // Group rows cleanly by severity/tier while preserving distinct group order
    const hasGroups = rows.some((r) => Boolean(r.group));
    const groupOrder = [];
    const groupBuckets = new Map();
    rows.forEach((r, idx) => {
      const gKey = r.group || "__ungrouped__";
      if (!groupBuckets.has(gKey)) {
        groupOrder.push(gKey);
        groupBuckets.set(gKey, []);
      }
      const matchesAge = selAge === "all" || !r.ageScope || r.ageScope.includes(selAge);
      groupBuckets.get(gKey).push({ row: r, idx, matchesAge });
    });

    if (selAge !== "all") {
      groupBuckets.forEach((arr) => {
        arr.sort((a, b) => (a.matchesAge === b.matchesAge ? a.idx - b.idx : a.matchesAge ? -1 : 1));
      });
    }

    const wNum = parseFloat(String(state.pedWeightKg || "").replace(",", "."));
    const hasW = Number.isFinite(wNum) && wNum > 0;

    const statusLine = hasW
      ? `<span class="badge badge-esc-rec1">Đang tính liều cho trẻ ${escapeHtml(formatPedNum(wNum, true))} kg</span>`
      : `<span style="font-size:12.5px; color:var(--text-muted);">Nhập cân nặng (kg) ở thanh trên để tự động tính liều mg và mL hỗn dịch uống.</span>`;

    const buildSiroSelect = (r, calc) => {
      if (!calc || !calc.suspOptions) return "";
      return `
        <div class="ped-siro-box">
          <div><strong>Hỗn dịch uống:</strong> <span class="ped-calc-main">${escapeHtml(calc.mlText)}</span></div>
          <select class="ped-siro-select" data-susp-key="${escapeHtml(r.suspensionKey)}" aria-label="Chọn nồng độ hỗn dịch ${escapeHtml(r.drugName)}">
            ${calc.suspOptions
              .map(
                (opt, i) =>
                  `<option value="${i}" ${i === calc.suspIdx ? "selected" : ""}>${escapeHtml(opt.label)}</option>`
              )
              .join("")}
          </select>
        </div>
      `;
    };

    const renderTableRow = ({ row: r, matchesAge }) => {
      const calc = computePedDose(r, state.pedWeightKg);
      const prio = getEscPriorityLevel(r.line);
      const rowCls = [selAge === "all" ? "" : matchesAge ? "ped-row-match" : "ped-row-other", `esc-row-${prio}`]
        .filter(Boolean)
        .join(" ");
      const basisUnit = r.basis === "per_dose" ? "mg/kg/lần" : "mg/kg/ngày";
      const mgKgLabel = r.mgPerKgMin === r.mgPerKgMax ? `${r.mgPerKgMin}` : `${r.mgPerKgMin}–${r.mgPerKgMax}`;
      const maxInfo = [];
      if (r.maxSingleDoseMg) maxInfo.push(`Max ${formatPedNum(r.maxSingleDoseMg, false)} mg/lần`);
      if (r.maxDailyDoseMg) maxInfo.push(`Max ${formatPedNum(r.maxDailyDoseMg, false)} mg/ngày`);

      const calcCell = calc
        ? `<div class="ped-calc-result">
            <div class="ped-calc-main">${escapeHtml(calc.singleText)}</div>
            <div style="font-size:12px;">Tổng ngày: <strong>${escapeHtml(calc.dailyText)}</strong></div>
            ${calc.isCapped ? '<span class="ped-cap-badge">Đã chặn trần liều người lớn</span>' : ""}
            ${buildSiroSelect(r, calc)}
          </div>`
        : `<span style="font-size:12px; color:var(--text-muted);">Chưa nhập cân nặng</span>`;

      return `
        <tr class="${rowCls}">
          <td>
            <div style="font-weight:700;">
              <button type="button" class="drug-chip-btn" style="padding:3px 9px; font-size:12px;" data-jump-drug="${escapeHtml(r.drugId)}">${escapeHtml(r.drugName)} ↗</button>
            </div>
            <div class="badges-row" style="margin-top:5px;">
              <span class="badge badge-esc-${prio}">${escapeHtml(r.line)}</span>
              <span class="badge badge-neutral">${escapeHtml(r.route)}</span>
              ${selAge !== "all" && matchesAge ? '<span class="badge badge-new">Phù hợp tuổi</span>' : ""}
            </div>
            ${r.ageLabel ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:4px;">Tuổi: ${escapeHtml(r.ageLabel)}</div>` : ""}
          </td>
          <td>
            <div><strong>${escapeHtml(mgKgLabel)} ${basisUnit}</strong></div>
            <div style="font-size:12px; color:var(--text-secondary);">${escapeHtml(r.intervalLabel)}</div>
            <div style="font-size:12px; color:var(--text-muted);">Thời gian: ${escapeHtml(r.duration)}</div>
            ${maxInfo.length ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${escapeHtml(maxInfo.join(" · "))}</div>` : ""}
            ${r.componentNote ? `<div style="font-size:11.5px; color:var(--accent); margin-top:3px;">${escapeHtml(r.componentNote)}</div>` : ""}
          </td>
          <td>${calcCell}</td>
          <td style="font-size:12.5px; line-height:1.45;">${r.note ? renderBulletListHtml(r.note) : "—"}</td>
        </tr>
      `;
    };

    const renderMobileCard = ({ row: r, matchesAge }) => {
      const calc = computePedDose(r, state.pedWeightKg);
      const prio = getEscPriorityLevel(r.line);
      const cardCls = `ped-dose-card esc-card-${prio}${selAge === "all" ? "" : matchesAge ? " age-match" : " age-other"}`;
      const basisUnit = r.basis === "per_dose" ? "mg/kg/lần" : "mg/kg/ngày";
      const mgKgLabel = r.mgPerKgMin === r.mgPerKgMax ? `${r.mgPerKgMin}` : `${r.mgPerKgMin}–${r.mgPerKgMax}`;
      const maxInfo = [];
      if (r.maxSingleDoseMg) maxInfo.push(`Max ${formatPedNum(r.maxSingleDoseMg, false)} mg/lần`);
      if (r.maxDailyDoseMg) maxInfo.push(`Max ${formatPedNum(r.maxDailyDoseMg, false)} mg/ngày`);

      return `
        <div class="${cardCls}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
            <button type="button" class="drug-chip-btn" style="padding:4px 10px; font-size:12.5px;" data-jump-drug="${escapeHtml(r.drugId)}">${escapeHtml(r.drugName)} ↗</button>
            <div class="badges-row">
              <span class="badge badge-esc-${prio}">${escapeHtml(r.line)}</span>
              <span class="badge badge-neutral">${escapeHtml(r.route)}</span>
              ${selAge !== "all" && matchesAge ? '<span class="badge badge-new">Phù hợp tuổi</span>' : ""}
            </div>
          </div>
          <div style="font-size:12.5px;">
            <strong>Liều chuẩn:</strong> ${escapeHtml(mgKgLabel)} ${basisUnit} · ${escapeHtml(r.intervalLabel)} · <strong>${escapeHtml(r.duration)}</strong>
          </div>
          <div style="font-size:12px; color:var(--text-muted);">
            Nhóm tuổi: ${escapeHtml(r.ageLabel)}${maxInfo.length ? ` · ${escapeHtml(maxInfo.join(" · "))}` : ""}
          </div>
          ${r.componentNote ? `<div style="font-size:12px; color:var(--accent);">${escapeHtml(r.componentNote)}</div>` : ""}
          ${
            calc
              ? `<div class="ped-calc-result">
                  <div>
                    <span class="ped-calc-main">${escapeHtml(calc.singleText)}</span>
                    <span style="font-size:12px;"> (${escapeHtml(calc.dailyText)})</span>
                    ${calc.isCapped ? '<span class="ped-cap-badge">Đã chặn trần liều người lớn</span>' : ""}
                  </div>
                  ${buildSiroSelect(r, calc)}
                </div>`
              : ""
          }
          ${r.note ? `<div style="font-size:12.5px; color:var(--text-secondary); line-height:1.45;">${renderBulletListHtml(r.note)}</div>` : ""}
        </div>
      `;
    };

    const tableRowsHtml = groupOrder
      .map((gKey) => {
        const itemsHtml = groupBuckets.get(gKey).map(renderTableRow).join("");
        if (!hasGroups || gKey === "__ungrouped__") return itemsHtml;
        return `<tr class="ped-group-row"><td colspan="4">${escapeHtml(gKey)}</td></tr>${itemsHtml}`;
      })
      .join("");

    const cardsHtml = groupOrder
      .map((gKey) => {
        const itemsHtml = groupBuckets.get(gKey).map(renderMobileCard).join("");
        if (!hasGroups || gKey === "__ungrouped__") return itemsHtml;
        return `<div class="ped-group-header">${escapeHtml(gKey)}</div>${itemsHtml}`;
      })
      .join("");

    return `
      <div class="section-block">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h3 class="section-heading" style="margin:0; flex:1 1 auto;">Phác đồ liều theo cân nặng &amp; Hỗn dịch uống</h3>
          ${statusLine}
        </div>
        ${escPriorityLegendHtml()}
        <div class="ped-dose-table-wrap table-wrap">
          <table class="clinical-table">
            <thead>
              <tr>
                <th>Kháng sinh &amp; Phân tuyến</th>
                <th>Liều chuẩn (mg/kg) &amp; Thời gian</th>
                <th>Liều tính theo cân nặng &amp; Siro</th>
                <th>Lưu ý lâm sàng</th>
              </tr>
            </thead>
            <tbody>${tableRowsHtml}</tbody>
          </table>
        </div>
        <div class="ped-dose-cards">${cardsHtml}</div>
      </div>
    `;
  }

  function renderPediatricsListAndDetail() {
    const splitEl = document.getElementById("syndromes-split");
    const listEl = document.getElementById("syndromes-list");
    const detailEl = document.getElementById("syndrome-detail");
    const headerEl = document.getElementById("syndromes-list-header");

    const filtered = getFilteredPedDiseases();
    if (headerEl) {
      headerEl.textContent = `Bệnh lý Nhi khoa (${filtered.length})`;
    }

    if (filtered.length === 0) {
      splitEl.classList.remove("mobile-show-detail");
      listEl.innerHTML = '<div class="empty-state">Không tìm thấy bệnh lý Nhi khoa phù hợp với từ khóa hoặc nhóm tuổi đã chọn.</div>';
      detailEl.innerHTML = "";
      return;
    }

    if (!filtered.some((d) => d.id === state.selectedPedDiseaseId)) {
      state.selectedPedDiseaseId = filtered[0].id;
    }

    splitEl.classList.toggle("mobile-show-detail", state.mobileDetailOpen.syndromes);

    listEl.innerHTML = filtered
      .map(
        (d) => `
      <button type="button" class="list-card ${d.id === state.selectedPedDiseaseId ? "selected" : ""}" data-ped-id="${escapeHtml(d.id)}">
        <div class="list-card-title">${escapeHtml(d.name)}</div>
        <div class="list-card-sub">${escapeHtml(d.category)} · ${escapeHtml(d.setting)} · ${(d.pedDosing || []).length} phác đồ</div>
      </button>
    `
      )
      .join("");

    const item = filtered.find((d) => d.id === state.selectedPedDiseaseId) || filtered[0];
    const bookmarked = isBookmarked("pediatric", item.id);
    const linkedDrugs = (item.drugLinks || [])
      .map((id) => DATA.drugs.find((d) => d.id === id))
      .filter(Boolean);
    const primaryDocGuideline = (item.guidelines || []).find((g) => g.docId);

    const guidelinesListHtml = (item.guidelines || [])
      .map(
        (g) => `
          <div class="source-card" style="margin-top:10px; margin-bottom:0;">
            <div class="source-card-head">
              <span class="source-title">${escapeHtml(g.source)}</span>
              <div class="source-meta-actions">
                ${g.year ? `<span class="source-year ${g.year < 2020 ? "old" : ""}">Năm ${escapeHtml(String(g.year))}${g.year < 2020 ? " (Tham khảo cũ)" : ""}</span>` : ""}
                ${g.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(g.docId)}" data-anchor="${escapeHtml(g.searchAnchor || item.shortName)}">Đọc tài liệu gốc</button>` : ""}
              </div>
            </div>
            <div class="source-body">
              <ul>${(g.regimens || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>
            </div>
          </div>
        `
      )
      .join("");

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-syndromes-list">← Bệnh lý Nhi khoa</button>
        <span class="mobile-back-meta">${escapeHtml(item.category)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-subtitle">Nhi khoa · ${escapeHtml(item.category)} · ${escapeHtml(item.setting)}</p>
        </div>
        <div class="detail-actions">
          <div class="action-toolbar">
            ${primaryDocGuideline ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(primaryDocGuideline.docId)}" data-anchor="${escapeHtml(primaryDocGuideline.searchAnchor || item.shortName)}">${ICONS.book}<span>Tài liệu gốc</span></button>` : ""}
            <button type="button" class="btn btn-sm toggle-extras-btn">${ICONS.layers}<span>${state.showAllExtras ? "Thu gọn bổ sung" : "Mở hết bổ sung"}</span></button>
            <button type="button" class="btn btn-sm" id="bm-ped-btn">${bookmarked ? ICONS.starFilled : ICONS.star}<span>${bookmarked ? "Đã lưu" : "Lưu"}</span></button>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="search-ped-ft-btn">${ICONS.search}<span>Tìm toàn văn</span></button>
        </div>
      </div>

      <div class="esc-key-box"><div class="esc-key-label">Tra cứu nhanh · Điểm cốt lõi</div><div class="esc-bullets-wrap">${renderBulletListHtml(item.summary)}</div></div>

      ${
        item.redFlags && item.redFlags.length
          ? `<div class="section-block">
              <div class="ped-redflag-box esc-danger-box">
                <div class="esc-danger-label">${ICONS.alert}<span>Dấu hiệu cảnh báo nặng &amp; Xử trí khẩn</span></div>
                <ul>${item.redFlags.map((rf) => `<li>${escapeHtml(rf)}</li>`).join("")}</ul>
              </div>
            </div>`
          : ""
      }

      ${
        item.relatedPedLink
          ? `<div class="ped-crosslink-bar">
              <button type="button" class="btn ped-crosslink-btn" data-jump-ped="${escapeHtml(item.relatedPedLink.id)}">
                <span>${escapeHtml(item.relatedPedLink.label)}</span>
              </button>
            </div>`
          : ""
      }

      ${renderPedDoseRegimenBlock(item)}

      <div class="esc-extra-zone-label"><span>Thông tin bổ sung (chọn lọc)</span></div>

      ${
        (item.guidelines || []).length
          ? renderExtraDetails(
              "guidelines",
              `Đối chiếu chi tiết theo từng tài liệu (${item.guidelines.length} nguồn)`,
              guidelinesListHtml
            )
          : ""
      }

      ${
        linkedDrugs.length
          ? renderExtraDetails(
              "drugs",
              `Kháng sinh liên quan (${linkedDrugs.length} thuốc · bấm xem dược lý & chỉnh thận)`,
              `<div class="badges-row" style="margin-top:10px;">${linkedDrugs
                .map(
                  (d) =>
                    `<button type="button" class="drug-chip-btn" data-jump-drug="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`
                )
                .join("")}</div>`
            )
          : ""
      }
    `;

    const backBtn = document.getElementById("back-syndromes-list");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen.syndromes = false;
        state.pedBarExpandedMobile = false;
        renderPedClinicalBar();
        renderPediatricsListAndDetail();
        scrollPageTopIfMobile();
      });
    }
    detailEl.querySelectorAll(".toggle-extras-btn").forEach((btn) => {
      btn.addEventListener("click", toggleAllExtras);
    });
    detailEl.querySelectorAll("[data-jump-ped]").forEach((btn) => {
      btn.addEventListener("click", () => openPedDiseaseById(btn.dataset.jumpPed));
    });
    detailEl.querySelectorAll("[data-jump-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.jumpDrug));
    });
    detailEl.querySelectorAll(".open-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => openDocAt(btn.dataset.docId, btn.dataset.anchor));
    });
    detailEl.querySelectorAll("select.ped-siro-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        state.pedSuspensionChoice[sel.dataset.suspKey] = Number(sel.value);
        renderPediatricsListAndDetail();
      });
    });
    document.getElementById("bm-ped-btn").addEventListener("click", () => toggleBookmark("pediatric", item.id, `Nhi: ${item.name}`));
    document.getElementById("search-ped-ft-btn").addEventListener("click", () => openSearchWithQuery(item.shortName));
  }

  function renderSyndromesView() {
    const isPed = state.syndromePopulation === "pediatric";
    const adultBtn = document.getElementById("syn-mode-adult");
    const pedBtn = document.getElementById("syn-mode-ped");
    const filterInput = document.getElementById("syndrome-filter-input");
    const pedBar = document.getElementById("ped-clinical-bar");
    const headerEl = document.getElementById("syndromes-list-header");

    if (adultBtn) adultBtn.classList.toggle("active", !isPed);
    if (pedBtn) pedBtn.classList.toggle("active", isPed);
    if (filterInput) {
      filterInput.placeholder = isPed
        ? "Lọc bệnh nhi khoa (vd: viêm tai giữa, sơ sinh, ho gà, amoxicillin)..."
        : "Lọc bệnh lý người lớn (vd: viêm phổi, tiết niệu, màng não)...";
    }
    if (pedBar) {
      pedBar.style.display = isPed ? "flex" : "none";
    }

    if (isPed) {
      renderPedClinicalBar();
      renderPediatricsListAndDetail();
      return;
    }

    if (headerEl) headerEl.textContent = "Hội chứng & Cơ quan";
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

    const allG = item.guidelines || [];
    const primaryG = allG.filter((g) => (g.year || 0) >= 2020);
    const mainGuidelines = primaryG.length ? primaryG : allG.slice(0, 1);
    const secondaryGuidelines = allG.filter((g) => !mainGuidelines.includes(g));

    const renderSynGuidelineCard = (g) => `
      <div class="source-card">
        <div class="source-card-head">
          <span class="source-title">${escapeHtml(g.source)}</span>
          <div class="source-meta-actions">
            ${g.year ? `<span class="source-year ${g.year < 2020 ? "old" : ""}">Năm ${escapeHtml(String(g.year))}${g.year < 2020 ? " (Tham khảo cũ)" : ""}</span>` : ""}
            ${g.docId ? `<button type="button" class="btn btn-sm open-doc-btn" data-doc-id="${escapeHtml(g.docId)}" data-anchor="${escapeHtml(g.searchAnchor || item.shortName)}">Đọc tài liệu gốc</button>` : ""}
          </div>
        </div>
        ${
          g.outdatedWarning
            ? `<div class="outdated-banner">${ICONS.alert}<span><strong>Lưu ý niên đại (${g.year}):</strong> ${escapeHtml(g.outdatedNote || "Tài liệu ban hành đã lâu, cần đối chiếu bản cập nhật mới hơn ở trên và kháng sinh đồ hiện hành.")}</span></div>`
            : ""
        }
        <div class="source-body">
          <ul>${(g.regimens || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>
        </div>
      </div>
    `;

    detailEl.innerHTML = `
      <div class="mobile-back-bar">
        <button type="button" class="btn btn-sm" id="back-syndromes-list">← Danh sách bệnh lý</button>
        <span class="mobile-back-meta">${escapeHtml(item.category)}</span>
      </div>

      <div class="detail-header">
        <div>
          <h2 class="detail-title">${escapeHtml(item.name)}</h2>
          <p class="detail-subtitle">Nhóm bệnh lý: ${escapeHtml(item.category)}</p>
        </div>
        <div class="detail-actions">
          <div class="action-toolbar">
            <button type="button" class="btn btn-sm toggle-extras-btn">${ICONS.layers}<span>${state.showAllExtras ? "Thu gọn bổ sung" : "Mở hết bổ sung"}</span></button>
            <button type="button" class="btn btn-sm" id="bm-syn-btn">${bookmarked ? ICONS.starFilled : ICONS.star}<span>${bookmarked ? "Đã lưu" : "Lưu"}</span></button>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="search-syn-ft-btn">${ICONS.search}<span>Tìm toàn văn</span></button>
        </div>
      </div>

      <div class="esc-key-box"><div class="esc-key-label">Tra cứu nhanh · Điểm cốt lõi</div><div class="esc-bullets-wrap">${renderBulletListHtml(item.summary)}</div></div>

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
        <h3 class="section-heading">Phác đồ trọng tâm hiện hành</h3>
        ${mainGuidelines.map(renderSynGuidelineCard).join("")}
      </div>

      ${
        secondaryGuidelines.length
          ? `
            <div class="esc-extra-zone-label"><span>Thông tin bổ sung (chọn lọc)</span></div>
            ${renderExtraDetails(
              "old-guidelines",
              `Tài liệu tham khảo bổ sung / niên đại cũ hơn (${secondaryGuidelines.length} nguồn)`,
              `<div style="margin-top:10px;">${secondaryGuidelines.map(renderSynGuidelineCard).join("")}</div>`
            )}
          `
          : ""
      }
    `;

    const backBtn = document.getElementById("back-syndromes-list");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        state.mobileDetailOpen.syndromes = false;
        renderSyndromesView();
        scrollPageTopIfMobile();
      });
    }
    detailEl.querySelectorAll(".toggle-extras-btn").forEach((btn) => {
      btn.addEventListener("click", toggleAllExtras);
    });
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
            ? "<br><strong>Lưu ý ARC (IDSA 2026):</strong> Ở CrCl ≥120–130 mL/ph, các beta-lactam mới (Cefiderocol, Meropenem, Cefepime-enmetazobactam, Sulbactam-durlobactam, Imipenem) có thể cần tăng tần suất hoặc kéo dài thời gian truyền."
            : ""
        }
        ${
          res.shortHeightWarn
            ? "<br><strong>Lưu ý:</strong> Chiều cao &lt;152,4 cm (60 inch): Công thức Devine chuẩn thiết kế cho chiều cao ≥152,4 cm, cần thận trọng khi ước tính IBW."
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
          <div class="clinical-meta-strip">
            <span class="meta-item">${escapeHtml(doc.category)}</span>
            ${doc.year ? `<span class="meta-sep" aria-hidden="true">·</span><span class="meta-item">Năm ${escapeHtml(String(doc.year))}</span>` : ""}
            <span class="meta-sep" aria-hidden="true">·</span>
            <span class="meta-item">${escapeHtml(doc.filename)}</span>
          </div>
        </div>
      </div>
      ${
        doc.year <= 2015
          ? `<div class="outdated-banner">${ICONS.alert}<span><strong>Cảnh báo niên đại (2015):</strong> Quyết định 708/QĐ-BYT ban hành năm 2015. Khi áp dụng cần đối chiếu thêm IDSA 2026, WHO 2024–2025, BV Bệnh Nhiệt đới và kháng sinh đồ hiện tại của bệnh viện.</span></div>`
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
    const rankExact = (items, toText) => {
      if (!exp.normQ) return items;
      return items.slice().sort((a, b) => {
        const ha = normalizeText(toText(a)).includes(exp.normQ) ? 0 : 1;
        const hb = normalizeText(toText(b)).includes(exp.normQ) ? 0 : 1;
        return ha - hb;
      });
    };

    const topDrugs = rankExact(
      DATA.drugs.filter((d) => matchObj(normalizeText(`${d.name} ${d.vnName} ${d.group} ${d.spectrum}`))),
      (d) => `${d.name} ${d.vnName}`
    ).slice(0, 5);
    const topPath = rankExact(
      DATA.pathogens.filter((p) => matchObj(normalizeText(`${p.name} ${p.shortName} ${p.species}`))),
      (p) => `${p.name} ${p.shortName}`
    ).slice(0, 4);
    const topSyn = rankExact(
      DATA.syndromes.filter((s) => matchObj(normalizeText(`${s.name} ${s.shortName} ${s.category}`))),
      (s) => `${s.name} ${s.shortName}`
    ).slice(0, 4);
    const topPed = rankExact(
      ((DATA.pediatrics && DATA.pediatrics.diseases) || []).filter((p) =>
        matchObj(normalizeText(`${p.name} ${p.shortName} ${p.category} ${p.summary}`))
      ),
      (p) => `${p.name} ${p.shortName}`
    ).slice(0, 5);

    let html = "";
    if (topDrugs.length) {
      html += '<div class="dropdown-group-title">Thuốc &amp; Liều dùng</div>';
      html += topDrugs
        .map(
          (d) => `<button type="button" class="dropdown-item" data-dd-drug="${escapeHtml(d.id)}">
            <span class="dropdown-main"><strong>${escapeHtml(d.name)}</strong></span>
            <span class="dropdown-meta">Bậc ${escapeHtml(String(d.tier))}${d.aware ? ` · ${escapeHtml(awareTextLabel(d.aware))}` : ""}</span>
          </button>`
        )
        .join("");
    }
    if (topPath.length) {
      html += '<div class="dropdown-group-title">Vi khuẩn đa kháng</div>';
      html += topPath
        .map(
          (p) => `<button type="button" class="dropdown-item" data-dd-path="${escapeHtml(p.id)}">
            <span class="dropdown-main"><strong>${escapeHtml(p.name)}</strong></span>
            <span class="dropdown-meta">${escapeHtml(p.gram)}</span>
          </button>`
        )
        .join("");
    }
    if (topSyn.length) {
      html += '<div class="dropdown-group-title">Bệnh lý Người lớn</div>';
      html += topSyn
        .map(
          (s) => `<button type="button" class="dropdown-item" data-dd-syn="${escapeHtml(s.id)}">
            <span class="dropdown-main"><strong>${escapeHtml(s.name)}</strong></span>
            <span class="dropdown-meta">${escapeHtml(s.category)}</span>
          </button>`
        )
        .join("");
    }
    if (topPed.length) {
      html += '<div class="dropdown-group-title">Bệnh lý Nhi khoa</div>';
      html += topPed
        .map(
          (p) => `<button type="button" class="dropdown-item" data-dd-ped="${escapeHtml(p.id)}">
            <span class="dropdown-main"><strong>${escapeHtml(p.name)}</strong></span>
            <span class="dropdown-meta">Nhi khoa</span>
          </button>`
        )
        .join("");
    }

    html += `<button type="button" class="dropdown-item-footer" id="dd-search-all">${ICONS.search}<span>Tìm toàn văn "${escapeHtml(q)}" trong tất cả ${DATA.docs.length} tài liệu gốc →</span></button>`;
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
        state.syndromePopulation = "adult";
        state.selectedSyndromeId = b.dataset.ddSyn;
        state.mobileDetailOpen.syndromes = true;
        switchTab("syndromes");
      })
    );
    dd.querySelectorAll("[data-dd-ped]").forEach((b) =>
      b.addEventListener("click", () => {
        dd.classList.remove("open");
        state.syndromePopulation = "pediatric";
        state.selectedPedDiseaseId = b.dataset.ddPed;
        state.pedAgeGroup = "all";
        state.syndromeQuery = "";
        const sf = document.getElementById("syndrome-filter-input");
        if (sf) sf.value = "";
        state.mobileDetailOpen.syndromes = true;
        state.pedBarExpandedMobile = false;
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
      listEl.innerHTML = '<div class="empty-state">Chưa có mục nào được lưu. Bấm "Lưu" ở chi tiết thuốc, vi khuẩn hoặc bệnh lý để ghi nhớ nhanh.</div>';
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
        } else if (b.type === "pediatric" || (b.type === "syndrome" && b.id === "pediatrics-neonatal")) {
          state.syndromePopulation = "pediatric";
          state.selectedPedDiseaseId = b.id === "pediatrics-neonatal" ? "ped-neonatal-sepsis" : b.id;
          state.pedAgeGroup = "all";
          state.mobileDetailOpen.syndromes = true;
          state.pedBarExpandedMobile = false;
          switchTab("syndromes");
        } else if (b.type === "syndrome") {
          state.syndromePopulation = "adult";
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

  // ---------- Antibiotic Learning Mode (Cell Target, Classes, Matrix, Practice) ----------
  const TOPIC_LABELS = {
    all: "Tất cả chủ đề",
    mechanism: "Cơ chế & Đích",
    classes: "Phân nhóm & Thế hệ",
    spectrum: "Phổ tác dụng & Kháng",
    adr_pkpd: "ADR & PK/PD",
  };

  function getDrugLabelById(drugId) {
    const found = DATA.drugs.find((d) => d.id === drugId);
    return found ? found.name : drugId;
  }

  function renderLearnView() {
    const subTabs = ["cell", "classes", "matrix", "practice"];
    const activeSub = subTabs.includes(state.learnSubTab) ? state.learnSubTab : "cell";
    state.learnSubTab = activeSub;

    document.querySelectorAll(".learn-subtab").forEach((btn) => {
      const isAct = btn.dataset.learnTab === activeSub;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", isAct ? "true" : "false");
    });

    subTabs.forEach((t) => {
      const panel = document.getElementById(`learn-sub-${t}`);
      if (panel) {
        const isAct = t === activeSub;
        panel.classList.toggle("active", isAct);
        panel.style.display = isAct ? "block" : "none";
      }
    });

    if (activeSub === "cell") renderLearnCell();
    else if (activeSub === "classes") renderLearnClasses();
    else if (activeSub === "matrix") renderLearnMatrix();
    else if (activeSub === "practice") renderLearnPractice();
  }

  function renderLearnCell() {
    const root = document.getElementById("learn-sub-cell");
    if (!root) return;
    const learn = DATA.learning || {};
    const targets = learn.targets || [];
    const classes = learn.classes || [];
    const pkpd = learn.pkpdSummary || {};
    const bvs = pkpd.bactericidalVsStatic || {};

    if (!targets.length) {
      root.innerHTML = `<div class="card">Chưa có dữ liệu học tập.</div>`;
      return;
    }

    const activeTarget = targets.find((t) => t.id === state.activeCellTarget) || targets[0];
    state.activeCellTarget = activeTarget.id;
    const matchingClasses = classes.filter((c) => (activeTarget.classIds || []).includes(c.id));

    const zoneCls = (id) => `cell-zone${activeTarget.id === id ? " active" : ""}`;

    root.innerHTML = `
      <div class="cell-diagram-layout">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <h3 class="section-heading" style="margin:0;">Sơ đồ 5 đích tác động trên tế bào vi khuẩn</h3>
            <span style="font-size:12px; color:var(--text-muted);">Chạm trực tiếp vào vùng trên hình</span>
          </div>
          <div class="cell-svg-wrap">
            <svg viewBox="0 0 420 268" width="420" height="268" role="img" aria-label="Sơ đồ cấu trúc tế bào vi khuẩn và 5 đích tác động kháng sinh" style="width:100%; max-width:420px; height:auto; display:block; margin:0 auto;">
              <!-- 1. Thành tế bào (Peptidoglycan) -->
              <g class="${zoneCls("cell-wall")}" data-cell-target="cell-wall" role="button" tabindex="0" aria-label="Đích 1: Thành tế bào Peptidoglycan">
                <rect x="16" y="20" width="388" height="222" rx="108" fill="rgba(0, 56, 118, 0.12)" stroke="#003876" stroke-width="6" stroke-dasharray="10 4" />
                <rect x="122" y="8" width="176" height="24" rx="12" fill="#003876" />
                <text x="210" y="24" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="700">1. Thành tế bào (PBP / D-Ala)</text>
              </g>

              <!-- 2. Màng tế bào chất -->
              <g class="${zoneCls("membrane")}" data-cell-target="membrane" role="button" tabindex="0" aria-label="Đích 2: Màng tế bào chất">
                <rect x="34" y="38" width="352" height="186" rx="92" fill="rgba(180, 83, 9, 0.11)" stroke="#b45309" stroke-width="4" />
                <rect x="142" y="212" width="136" height="24" rx="12" fill="#9a5a06" />
                <text x="210" y="228" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="700">2. Màng tế bào chất</text>
              </g>

              <!-- Bào tương nền -->
              <rect x="42" y="46" width="336" height="170" rx="84" fill="rgba(148, 163, 184, 0.10)" pointer-events="none" />

              <!-- 3. Ribosome 30S -->
              <g class="${zoneCls("ribosome-30s")}" data-cell-target="ribosome-30s" role="button" tabindex="0" aria-label="Đích 3: Ribosome 30S">
                <ellipse cx="106" cy="118" rx="44" ry="30" fill="rgba(29, 78, 216, 0.16)" stroke="#1d4ed8" stroke-width="2.5" />
                <path d="M74 140 Q106 154 138 140" fill="none" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="4 3" />
                <rect x="60" y="152" width="94" height="22" rx="11" fill="#1d4ed8" />
                <text x="106" y="122" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="800">30S</text>
                <text x="107" y="167" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">3. Ribosome 30S</text>
              </g>

              <!-- 5. Nhân DNA / RNA & Folate -->
              <g class="${zoneCls("nucleic-folate")}" data-cell-target="nucleic-folate" role="button" tabindex="0" aria-label="Đích 5: Nhân DNA RNA và tổng hợp Folate">
                <ellipse cx="212" cy="130" rx="48" ry="44" fill="rgba(200, 16, 46, 0.13)" stroke="#c8102e" stroke-width="2.5" />
                <path d="M182 118 C194 98, 224 106, 212 126 C196 146, 236 152, 240 124 C244 104, 200 132, 184 142" fill="none" stroke="#c8102e" stroke-width="2.4" stroke-linecap="round" />
                <rect x="150" y="64" width="124" height="22" rx="11" fill="#c8102e" />
                <text x="212" y="79" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">5. DNA / RNA / Folate</text>
              </g>

              <!-- 4. Ribosome 50S -->
              <g class="${zoneCls("ribosome-50s")}" data-cell-target="ribosome-50s" role="button" tabindex="0" aria-label="Đích 4: Ribosome 50S">
                <path d="M276 116 C276 86, 352 86, 352 116 C352 134, 338 144, 314 144 C290 144, 276 134, 276 116 Z" fill="rgba(21, 128, 61, 0.15)" stroke="#15803d" stroke-width="2.5" />
                <rect x="267" y="152" width="94" height="22" rx="11" fill="#15803d" />
                <text x="314" y="121" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="800">50S</text>
                <text x="314" y="167" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">4. Ribosome 50S</text>
              </g>
            </svg>
          </div>
          <div class="cell-target-pills" style="margin-top:12px;">
            ${targets
              .map(
                (t, idx) =>
                  `<button type="button" class="organ-pill ${t.id === activeTarget.id ? "active" : ""}" data-cell-target="${escapeHtml(t.id)}">${idx + 1}. ${escapeHtml(t.shortName)}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="badges-row" style="margin-bottom:8px;">
            <span class="badge badge-access">${escapeHtml(activeTarget.actionType)}</span>
            <span class="badge badge-tier-2">PK/PD: ${escapeHtml(activeTarget.pkpd)}</span>
          </div>
          <h3 style="margin:0 0 8px 0; font-size:18px;">${escapeHtml(activeTarget.name)}</h3>
          <p style="margin:0 0 10px 0; font-size:13.5px; line-height:1.55;"><strong>Cơ chế tác động:</strong> ${escapeHtml(activeTarget.mechanism)}</p>
          <div class="mnemonic-box" style="margin-bottom:12px;">
            <strong>Điểm mấu chốt / Mẹo nhớ:</strong> ${escapeHtml(activeTarget.keyPoint)}
          </div>
          <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Các nhóm kháng sinh tác động tại đích này (${matchingClasses.length}):</div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
            ${matchingClasses
              .map(
                (c) =>
                  `<button type="button" class="drug-chip-btn" data-jump-target="${escapeHtml(activeTarget.id)}">${escapeHtml(c.name)} →</button>`
              )
              .join("")}
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-jump-target="${escapeHtml(activeTarget.id)}">${ICONS.book}<span>Xem chi tiết &amp; mẹo nhớ các nhóm này</span></button>
        </div>
      </div>

      <div class="section-block" style="margin-top:16px;">
        <div class="card">
          <h3 class="section-heading">Bảng PK/PD cốt lõi để tối ưu liều (VNACCM 2020 & QĐ 708/BYT)</h3>
          <div class="table-wrap">
            <table class="clinical-table">
              <thead>
                <tr>
                  <th>Đặc tính diệt khuẩn</th>
                  <th>Chỉ số PK/PD</th>
                  <th>Nhóm kháng sinh</th>
                  <th>Ứng dụng thực hành lâm sàng</th>
                </tr>
              </thead>
              <tbody>
                ${(pkpd.pkpdRows || [])
                  .map(
                    (row) => `
                  <tr>
                    <td><strong>${escapeHtml(row.type)}</strong></td>
                    <td><code>${escapeHtml(row.index)}</code></td>
                    <td>${escapeHtml(row.classes)}</td>
                    <td>${escapeHtml(row.clinicalApplication)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="section-block" style="margin-top:16px;">
        <div class="card">
          <h3 class="section-heading">Phân biệt nhanh: Diệt khuẩn (Bactericidal) vs Kìm khuẩn (Bacteriostatic)</h3>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
            <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:var(--bg-soft, var(--surface-alt, transparent));">
              <div style="font-weight:700; color:var(--accent); margin-bottom:6px;">⚔️ Kháng sinh Diệt khuẩn</div>
              <ul style="margin:0; padding-left:18px; font-size:13px; line-height:1.55;">
                ${(bvs.bactericidal || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </div>
            <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:var(--bg-soft, var(--surface-alt, transparent));">
              <div style="font-weight:700; color:var(--esc-rec2-fg); margin-bottom:6px;">⏸️ Kháng sinh Kìm khuẩn</div>
              <ul style="margin:0; padding-left:18px; font-size:13px; line-height:1.55;">
                ${(bvs.bacteriostatic || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </div>
          </div>
          ${bvs.note ? `<div class="pearls-box" style="margin-top:10px;"><strong>Lưu ý lâm sàng:</strong> ${escapeHtml(bvs.note)}</div>` : ""}
        </div>
      </div>
    `;

    root.querySelectorAll("[data-cell-target]").forEach((el) => {
      const activate = () => {
        state.activeCellTarget = el.dataset.cellTarget;
        renderLearnCell();
      };
      el.addEventListener("click", activate);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    root.querySelectorAll("[data-jump-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.classFilterTarget = btn.dataset.jumpTarget || "";
        state.classSearchQ = "";
        state.learnSubTab = "classes";
        renderLearnView();
        scrollPageTopIfMobile();
      });
    });
  }

  function renderLearnClasses() {
    const root = document.getElementById("learn-sub-classes");
    if (!root) return;
    const learn = DATA.learning || {};
    const targets = learn.targets || [];
    const classes = learn.classes || [];
    const cephs = learn.cephalosporinGenerations || [];

    if (!root.querySelector("#learn-class-search")) {
      root.innerHTML = `
        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
            <input type="search" id="learn-class-search" class="filter-input" style="flex:1; min-width:220px;" placeholder="Tìm phân nhóm, thuốc, mẹo nhớ (vd: LAME, KPC, Linezolid, Colistin)..." value="${escapeHtml(state.classSearchQ)}" />
          </div>
          <div class="organ-pills" id="learn-class-target-pills" style="margin-top:0;"></div>
        </div>
        <div id="learn-classes-results"></div>
      `;

      root.querySelector("#learn-class-search").addEventListener("input", (e) => {
        state.classSearchQ = e.target.value;
        renderLearnClassesResults();
      });
    } else {
      const inp = root.querySelector("#learn-class-search");
      if (inp && inp.value !== state.classSearchQ) {
        inp.value = state.classSearchQ;
      }
    }

    const pillsEl = root.querySelector("#learn-class-target-pills");
    if (pillsEl) {
      pillsEl.innerHTML = `
        <button type="button" class="organ-pill ${!state.classFilterTarget ? "active" : ""}" data-cls-target="">Tất cả (${classes.length})</button>
        ${targets
          .map(
            (t) =>
              `<button type="button" class="organ-pill ${state.classFilterTarget === t.id ? "active" : ""}" data-cls-target="${escapeHtml(t.id)}">${escapeHtml(t.shortName)}</button>`
          )
          .join("")}
      `;
      pillsEl.querySelectorAll("[data-cls-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.classFilterTarget = btn.dataset.clsTarget;
          renderLearnClasses();
        });
      });
    }

    renderLearnClassesResults(classes, cephs);
  }

  function renderLearnClassesResults(classesArg, cephsArg) {
    const resEl = document.getElementById("learn-classes-results");
    if (!resEl) return;
    const learn = DATA.learning || {};
    const classes = classesArg || learn.classes || [];
    const cephs = cephsArg || learn.cephalosporinGenerations || [];

    const normQ = normalizeText(state.classSearchQ);
    const filtered = classes.filter((c) => {
      if (state.classFilterTarget && c.targetId !== state.classFilterTarget) return false;
      if (!normQ) return true;
      const hay = normalizeText(
        [
          c.name,
          c.targetLabel,
          c.actionType,
          c.pkpd,
          c.mechanism,
          c.mnemonic,
          c.classicAdr,
          c.resistance,
          (c.examples || []).map((e) => e.label).join(" "),
        ].join(" ")
      );
      return hay.includes(normQ);
    });

    const cardsHtml = filtered.length
      ? `<div class="class-grid">
          ${filtered
            .map(
              (c) => `
            <div class="class-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
                <h4 class="class-card-title">${escapeHtml(c.name)}</h4>
              </div>
              <div class="badges-row">
                <span class="badge badge-tier-1">${escapeHtml(c.targetLabel)}</span>
                <span class="badge badge-access">${escapeHtml(c.actionType)}</span>
                <span class="badge badge-tier-2">${escapeHtml(c.pkpd)}</span>
              </div>
              <div style="font-size:13px; line-height:1.5;"><strong>Cơ chế:</strong> ${escapeHtml(c.mechanism)}</div>
              <div class="mnemonic-box"><strong>Mẹo nhớ:</strong> ${escapeHtml(c.mnemonic)}</div>
              <div style="font-size:13px; line-height:1.45;"><strong>ADR kinh điển:</strong> ${escapeHtml(c.classicAdr)}</div>
              <div style="font-size:13px; line-height:1.45; color:var(--text-muted);"><strong>Đề kháng:</strong> ${escapeHtml(c.resistance)}</div>
              <div style="font-size:12px; font-weight:700;">Thuốc tiêu biểu (bấm để xem liều):</div>
              <div style="display:flex; flex-wrap:wrap; gap:5px;">
                ${(c.examples || [])
                  .map((ex) =>
                    ex.drugId
                      ? `<button type="button" class="drug-chip-btn" data-open-drug="${escapeHtml(ex.drugId)}">${escapeHtml(ex.label)} ↗</button>`
                      : `<span class="drug-chip-btn" style="opacity:0.78; cursor:default; pointer-events:none;">${escapeHtml(ex.label)}</span>`
                  )
                  .join("")}
              </div>
            </div>`
            )
            .join("")}
        </div>`
      : `<div class="card">Không tìm thấy phân nhóm kháng sinh phù hợp với bộ lọc.</div>`;

    const cephHtml = `
      <div class="section-block" style="margin-top:16px;">
        <div class="card">
          <h3 class="section-heading">So sánh nhanh 5 Thế hệ Cephalosporin &amp; Siderophore</h3>
          <div class="table-wrap">
            <table class="clinical-table">
              <thead>
                <tr>
                  <th>Thế hệ</th>
                  <th>Đại diện</th>
                  <th>Gram dương</th>
                  <th>Gram âm</th>
                  <th>Pseudomonas</th>
                  <th>Thấm DNT</th>
                  <th>Điểm nhớ lâm sàng</th>
                </tr>
              </thead>
              <tbody>
                ${cephs
                  .map(
                    (g) => `
                  <tr>
                    <td><strong>${escapeHtml(g.gen)}</strong></td>
                    <td>${escapeHtml(g.examples)}</td>
                    <td>${escapeHtml(g.gramPos)}</td>
                    <td>${escapeHtml(g.gramNeg)}</td>
                    <td>${escapeHtml(g.pseudomonas)}</td>
                    <td>${escapeHtml(g.csf)}</td>
                    <td>${escapeHtml(g.pearl)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    resEl.innerHTML = cardsHtml + cephHtml;

    resEl.querySelectorAll("[data-open-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.openDrug));
    });
  }

  function renderLearnMatrix() {
    const root = document.getElementById("learn-sub-matrix");
    if (!root) return;
    const matrix = (DATA.learning && DATA.learning.spectrumMatrix) || {};
    const bugs = matrix.bugs || [];
    const allRows = matrix.rows || [];

    const bugIdx = state.matrixFilterBug;
    const rows =
      bugIdx >= 0
        ? allRows
            .filter((r) => (r.coverage && r.coverage[bugIdx]) > 0)
            .sort((a, b) => (b.coverage[bugIdx] || 0) - (a.coverage[bugIdx] || 0))
        : allRows;

    const covText = (v) => (v === 2 ? "✓+" : v === 1 ? "~" : "—");
    const covTitle = (v) => (v === 2 ? "Phủ tốt / Ưu tiên" : v === 1 ? "Phủ một phần / Giới hạn" : "Không phủ / Kháng tự nhiên");

    root.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div>
            <h3 class="section-heading" style="margin:0 0 4px 0;">Ma trận Phổ tác dụng (18 nhóm kháng sinh × 9 nhóm vi khuẩn)</h3>
            <div style="font-size:12.5px; color:var(--text-muted);">Chạm vào tên vi khuẩn để lọc nhanh các kháng sinh có hiệu lực. Kéo ngang bảng trên màn hình nhỏ.</div>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; font-size:12px;">
            <span><strong class="cov-2" style="padding:2px 6px; border-radius:4px;">✓+</strong> Phủ tốt</span>
            <span><strong class="cov-1" style="padding:2px 6px; border-radius:4px;">~</strong> Một phần</span>
            <span><strong class="cov-0" style="padding:2px 6px; border-radius:4px;">—</strong> Không phủ</span>
          </div>
        </div>
        <div class="organ-pills">
          <button type="button" class="organ-pill ${bugIdx < 0 ? "active" : ""}" data-matrix-bug="-1">Tất cả (${allRows.length} nhóm)</button>
          ${bugs
            .map(
              (b, idx) =>
                `<button type="button" class="organ-pill ${bugIdx === idx ? "active" : ""}" data-matrix-bug="${idx}">${escapeHtml(b.label)}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="matrix-table">
            <thead>
              <tr>
                <th>Nhóm kháng sinh</th>
                ${bugs
                  .map(
                    (b, idx) =>
                      `<th data-matrix-bug="${idx}" class="${bugIdx === idx ? "bug-col-active" : ""}" style="cursor:pointer;" title="Nhấn để lọc theo ${escapeHtml(b.label)}">${escapeHtml(b.label)}</th>`
                  )
                  .join("")}
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r) => `
                <tr>
                  <td>
                    <div style="font-weight:700; font-size:12.5px; line-height:1.3;">${escapeHtml(r.group)}</div>
                    <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">${escapeHtml(r.note || "")}</div>
                    ${
                      r.drugIds && r.drugIds.length
                        ? `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:5px;">
                            ${r.drugIds
                              .map(
                                (id) =>
                                  `<button type="button" class="drug-chip-btn" style="font-size:11px; padding:2px 7px;" data-open-drug="${escapeHtml(id)}">${escapeHtml(getDrugLabelById(id))} ↗</button>`
                              )
                              .join("")}
                          </div>`
                        : ""
                    }
                  </td>
                  ${bugs
                    .map((b, idx) => {
                      const v = r.coverage ? r.coverage[idx] : 0;
                      return `<td class="cov-${v} ${bugIdx === idx ? "bug-col-active" : ""}" title="${escapeHtml(b.label)}: ${covTitle(v)}">${covText(v)}</td>`;
                    })
                    .join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-matrix-bug]").forEach((el) => {
      el.addEventListener("click", () => {
        const clicked = Number(el.dataset.matrixBug);
        state.matrixFilterBug = clicked === state.matrixFilterBug && clicked >= 0 ? -1 : clicked;
        renderLearnMatrix();
      });
    });

    root.querySelectorAll("[data-open-drug]").forEach((btn) => {
      btn.addEventListener("click", () => openDrugById(btn.dataset.openDrug));
    });
  }

  function startNewQuiz(topic) {
    const learn = DATA.learning || {};
    const bank = learn.quiz || [];
    const activeTopic = topic || state.quizTopic || "all";
    state.quizTopic = activeTopic;
    const pool = activeTopic === "all" ? bank.slice() : bank.filter((q) => q.topic === activeTopic);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    state.quizSession = {
      topic: activeTopic,
      questions: pool.slice(0, Math.min(10, pool.length)),
      index: 0,
      answers: {},
      finished: false,
    };
  }

  function renderLearnPractice() {
    const root = document.getElementById("learn-sub-practice");
    if (!root) return;
    const learn = DATA.learning || {};
    const allCards = learn.flashcards || [];
    const allQuiz = learn.quiz || [];
    const mode = state.practiceMode === "quiz" ? "quiz" : "flashcards";
    state.practiceMode = mode;

    const topics = ["all", "mechanism", "classes", "spectrum", "adr_pkpd"];

    let bodyHtml = "";
    if (mode === "flashcards") {
      const masteredSet = new Set(state.fcMastered || []);
      const masteredCount = allCards.filter((c) => masteredSet.has(c.id)).length;
      const totalCount = allCards.length;
      const pct = totalCount ? Math.round((masteredCount / totalCount) * 100) : 0;

      const deck = allCards.filter((c) => {
        if (state.fcTopic !== "all" && c.topic !== state.fcTopic) return false;
        if (state.fcUnmasteredOnly && masteredSet.has(c.id)) return false;
        return true;
      });
      if (state.fcIndex >= deck.length) state.fcIndex = 0;
      if (state.fcIndex < 0) state.fcIndex = 0;
      const current = deck[state.fcIndex] || null;

      bodyHtml = `
        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <strong style="font-size:13.5px;">Tiến độ thuộc bài: ${masteredCount}/${totalCount} thẻ (${pct}%)</strong>
            <button type="button" class="btn btn-sm" id="fc-reset-btn">↺ Đặt lại tiến độ</button>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
          <div class="organ-pills">
            ${topics
              .map(
                (t) =>
                  `<button type="button" class="organ-pill ${state.fcTopic === t ? "active" : ""}" data-fc-topic="${t}">${escapeHtml(TOPIC_LABELS[t])}</button>`
              )
              .join("")}
            <button type="button" class="organ-pill ${state.fcUnmasteredOnly ? "active" : ""}" id="fc-unmastered-toggle">Chỉ thẻ chưa thuộc</button>
          </div>
        </div>

        ${
          current
            ? `
          <div class="flashcard-box ${state.fcFlipped ? "flipped" : ""}" id="fc-card-surface" role="button" tabindex="0" aria-label="Lật thẻ flashcard">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; width:100%; margin-bottom:12px;">
              <span class="badge badge-tier-2">${escapeHtml(TOPIC_LABELS[current.topic] || current.topic)}</span>
              <span style="font-size:12.5px; color:var(--text-muted); font-weight:600;">
                Thẻ ${state.fcIndex + 1} / ${deck.length}
                ${masteredSet.has(current.id) ? ' · <strong style="color:var(--accent);">✓ Đã thuộc</strong>' : ""}
              </span>
            </div>

            ${
              !state.fcFlipped
                ? `
              <div style="padding:18px 8px; text-align:center;">
                <div class="flashcard-face-label" style="margin-bottom:8px;">Mặt trước · Câu hỏi gợi nhớ</div>
                <div class="flashcard-main">${escapeHtml(current.front)}</div>
                <div style="font-size:12.5px; color:var(--text-muted); margin-top:14px;">Chạm vào thẻ hoặc bấm "Lật thẻ" để xem đáp án</div>
              </div>
            `
                : `
              <div style="padding:10px 4px;">
                <div class="flashcard-face-label" style="color:var(--accent); margin-bottom:6px;">Mặt sau · Đáp án chuẩn</div>
                <div class="flashcard-main" style="margin-bottom:12px;">${escapeHtml(current.back)}</div>
                ${
                  current.tip
                    ? `<div class="mnemonic-box"><strong>Mẹo nhớ / Lâm sàng:</strong> ${escapeHtml(current.tip)}</div>`
                    : ""
                }
              </div>
            `
            }
          </div>

          <div class="flashcard-actions">
            <button type="button" class="btn btn-sm" id="fc-prev-btn">← Trước</button>
            <button type="button" class="btn btn-sm btn-primary" id="fc-flip-btn">🔄 Lật thẻ</button>
            <button type="button" class="btn btn-sm" id="fc-next-btn">Tiếp →</button>
            <button type="button" class="btn btn-sm" id="fc-unmark-btn">✕ Cần ôn lại</button>
            <button type="button" class="btn btn-sm btn-primary" id="fc-mark-btn">✓ Đã thuộc</button>
          </div>
        `
            : `
          <div class="card" style="text-align:center; padding:24px;">
            <div style="font-size:16px; font-weight:700; margin-bottom:8px;">🎉 Bạn đã thuộc hết các thẻ trong bộ lọc này!</div>
            <button type="button" class="btn btn-sm btn-primary" id="fc-show-all-btn">Xem lại toàn bộ thẻ</button>
          </div>
        `
        }
      `;
    } else {
      if (!state.quizSession || !state.quizSession.questions.length) {
        startNewQuiz(state.quizTopic);
      }
      const qs = state.quizSession;
      const questions = qs.questions || [];
      const correctCount = questions.reduce(
        (acc, q) => acc + (qs.answers[q.id] === q.answerIndex ? 1 : 0),
        0
      );

      const topicBarHtml = `
        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <strong style="font-size:13.5px;">Ngân hàng ${allQuiz.length} câu · Đề trắc nghiệm ${questions.length} câu ngẫu nhiên</strong>
            <button type="button" class="btn btn-sm btn-primary" id="quiz-new-btn">🎲 Tạo đề mới</button>
          </div>
          <div class="organ-pills">
            ${topics
              .map(
                (t) =>
                  `<button type="button" class="organ-pill ${qs.topic === t ? "active" : ""}" data-quiz-topic="${t}">${escapeHtml(TOPIC_LABELS[t])}</button>`
              )
              .join("")}
          </div>
        </div>
      `;

      if (qs.finished) {
        const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
        bodyHtml =
          topicBarHtml +
          `
          <div class="quiz-card" style="text-align:center;">
            <h3 style="margin:0 0 8px 0;">Kết quả bài kiểm tra</h3>
            <div style="font-size:28px; font-weight:800; color:var(--accent); margin-bottom:6px;">${correctCount} / ${questions.length} câu đúng (${pct}%)</div>
            <p style="margin:0 0 14px 0; color:var(--text-muted); font-size:13.5px;">
              ${pct >= 80 ? "Xuất sắc! Bạn đã nắm vững cơ chế và phổ kháng sinh." : pct >= 50 ? "Khá tốt! Ôn thêm các câu giải thích bên dưới để chắc kiến thức hơn." : "Hãy ôn lại Sơ đồ tế bào và Ma trận phổ tác dụng rồi thử làm lại nhé!"}
            </p>
            <button type="button" class="btn btn-primary" id="quiz-retry-btn">🎲 Làm bộ đề mới</button>
          </div>
          <div class="section-block" style="margin-top:14px;">
            ${questions
              .map((q, idx) => {
                const userAns = qs.answers[q.id];
                const isRight = userAns === q.answerIndex;
                return `
                  <div class="card" style="margin-bottom:10px;">
                    <div style="font-weight:700; font-size:13.5px; margin-bottom:6px;">
                      Câu ${idx + 1}: ${isRight ? '<span style="color:var(--esc-rec1-fg);">✓ Đúng</span>' : '<span style="color:var(--esc-rec4-fg);">✕ Sai</span>'} — ${escapeHtml(q.question)}
                    </div>
                    <div style="font-size:13px; margin-bottom:6px;">
                      <strong>Đáp án đúng:</strong> ${escapeHtml(q.options[q.answerIndex])}
                      ${!isRight && userAns !== undefined ? ` · <span style="color:var(--esc-rec4-fg);">Bạn chọn: ${escapeHtml(q.options[userAns])}</span>` : ""}
                    </div>
                    <div class="quiz-explain">${escapeHtml(q.explanation)}</div>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      } else {
        const q = questions[qs.index];
        const chosen = qs.answers[q.id];
        const answered = chosen !== undefined;
        const letters = ["A", "B", "C", "D"];

        bodyHtml =
          topicBarHtml +
          `
          <div class="quiz-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
              <span class="badge badge-tier-2">${escapeHtml(TOPIC_LABELS[q.topic] || q.topic)}</span>
              <span style="font-size:12.5px; font-weight:600; color:var(--text-muted);">Câu ${qs.index + 1} / ${questions.length} · Đúng: ${correctCount}</span>
            </div>
            <div style="font-size:16px; font-weight:700; line-height:1.45; margin-bottom:14px;">${escapeHtml(q.question)}</div>
            <div class="quiz-options">
              ${q.options
                .map((opt, idx) => {
                  let cls = "quiz-option";
                  if (answered) {
                    if (idx === q.answerIndex) cls += " correct";
                    else if (idx === chosen) cls += " wrong";
                  }
                  return `<button type="button" class="${cls}" data-quiz-opt="${idx}" ${answered ? "disabled" : ""}><strong>${letters[idx]}.</strong> ${escapeHtml(opt)}</button>`;
                })
                .join("")}
            </div>
            ${
              answered
                ? `<div class="quiz-explain" style="margin-top:12px;">
                    <strong>${chosen === q.answerIndex ? "✓ Chính xác!" : "✕ Chưa đúng."}</strong> ${escapeHtml(q.explanation)}
                  </div>`
                : ""
            }
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-sm" id="quiz-prev-btn" ${qs.index === 0 ? "disabled" : ""}>← Câu trước</button>
              <button type="button" class="btn btn-sm btn-primary" id="quiz-next-btn" ${!answered ? "disabled" : ""}>
                ${qs.index + 1 >= questions.length ? "Xem kết quả ✓" : "Câu tiếp theo →"}
              </button>
            </div>
          </div>
        `;
      }
    }

    root.innerHTML = `
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
        <button type="button" class="btn btn-sm ${mode === "flashcards" ? "btn-primary" : ""}" data-practice-mode="flashcards">🗂️ Flashcards (${allCards.length} thẻ)</button>
        <button type="button" class="btn btn-sm ${mode === "quiz" ? "btn-primary" : ""}" data-practice-mode="quiz">📝 Trắc nghiệm nhanh (${allQuiz.length} câu)</button>
      </div>
      ${bodyHtml}
    `;

    root.querySelectorAll("[data-practice-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.practiceMode = btn.dataset.practiceMode;
        if (state.practiceMode === "quiz" && !state.quizSession) {
          startNewQuiz(state.quizTopic);
        }
        renderLearnPractice();
      });
    });

    if (mode === "flashcards") {
      root.querySelectorAll("[data-fc-topic]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.fcTopic = btn.dataset.fcTopic;
          state.fcIndex = 0;
          state.fcFlipped = false;
          renderLearnPractice();
        });
      });
      const unmBtn = document.getElementById("fc-unmastered-toggle");
      if (unmBtn) {
        unmBtn.addEventListener("click", () => {
          state.fcUnmasteredOnly = !state.fcUnmasteredOnly;
          state.fcIndex = 0;
          state.fcFlipped = false;
          renderLearnPractice();
        });
      }
      const resetBtn = document.getElementById("fc-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.fcMastered = [];
          store.set("abx_fc_mastered_v1", []);
          state.fcIndex = 0;
          state.fcFlipped = false;
          renderLearnPractice();
        });
      }
      const showAllBtn = document.getElementById("fc-show-all-btn");
      if (showAllBtn) {
        showAllBtn.addEventListener("click", () => {
          state.fcUnmasteredOnly = false;
          state.fcTopic = "all";
          state.fcIndex = 0;
          renderLearnPractice();
        });
      }

      const masteredSet = new Set(state.fcMastered || []);
      const deck = allCards.filter((c) => {
        if (state.fcTopic !== "all" && c.topic !== state.fcTopic) return false;
        if (state.fcUnmasteredOnly && masteredSet.has(c.id)) return false;
        return true;
      });
      const current = deck[state.fcIndex] || null;

      const flipCard = () => {
        if (!current) return;
        state.fcFlipped = !state.fcFlipped;
        renderLearnPractice();
      };
      const surf = document.getElementById("fc-card-surface");
      if (surf) {
        surf.addEventListener("click", flipCard);
        surf.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            flipCard();
          }
        });
      }
      const flipBtn = document.getElementById("fc-flip-btn");
      if (flipBtn) flipBtn.addEventListener("click", flipCard);

      const prevBtn = document.getElementById("fc-prev-btn");
      if (prevBtn && deck.length) {
        prevBtn.addEventListener("click", () => {
          state.fcIndex = (state.fcIndex - 1 + deck.length) % deck.length;
          state.fcFlipped = false;
          renderLearnPractice();
        });
      }
      const nextBtn = document.getElementById("fc-next-btn");
      if (nextBtn && deck.length) {
        nextBtn.addEventListener("click", () => {
          state.fcIndex = (state.fcIndex + 1) % deck.length;
          state.fcFlipped = false;
          renderLearnPractice();
        });
      }
      const markBtn = document.getElementById("fc-mark-btn");
      if (markBtn && current) {
        markBtn.addEventListener("click", () => {
          if (!state.fcMastered.includes(current.id)) {
            state.fcMastered = [...state.fcMastered, current.id];
            store.set("abx_fc_mastered_v1", state.fcMastered);
          }
          state.fcFlipped = false;
          if (!state.fcUnmasteredOnly && deck.length) {
            state.fcIndex = (state.fcIndex + 1) % deck.length;
          }
          renderLearnPractice();
        });
      }
      const unmarkBtn = document.getElementById("fc-unmark-btn");
      if (unmarkBtn && current) {
        unmarkBtn.addEventListener("click", () => {
          state.fcMastered = (state.fcMastered || []).filter((id) => id !== current.id);
          store.set("abx_fc_mastered_v1", state.fcMastered);
          state.fcFlipped = false;
          if (deck.length) {
            state.fcIndex = (state.fcIndex + 1) % deck.length;
          }
          renderLearnPractice();
        });
      }
    } else {
      root.querySelectorAll("[data-quiz-topic]").forEach((btn) => {
        btn.addEventListener("click", () => {
          startNewQuiz(btn.dataset.quizTopic);
          renderLearnPractice();
        });
      });
      const newBtn = document.getElementById("quiz-new-btn");
      if (newBtn) {
        newBtn.addEventListener("click", () => {
          startNewQuiz(state.quizTopic);
          renderLearnPractice();
        });
      }
      const retryBtn = document.getElementById("quiz-retry-btn");
      if (retryBtn) {
        retryBtn.addEventListener("click", () => {
          startNewQuiz(state.quizTopic);
          renderLearnPractice();
        });
      }
      const qs = state.quizSession;
      if (qs && !qs.finished) {
        const q = qs.questions[qs.index];
        root.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (qs.answers[q.id] === undefined) {
              qs.answers[q.id] = Number(btn.dataset.quizOpt);
              renderLearnPractice();
            }
          });
        });
        const qPrev = document.getElementById("quiz-prev-btn");
        if (qPrev) {
          qPrev.addEventListener("click", () => {
            if (qs.index > 0) {
              qs.index -= 1;
              renderLearnPractice();
            }
          });
        }
        const qNext = document.getElementById("quiz-next-btn");
        if (qNext) {
          qNext.addEventListener("click", () => {
            if (qs.index + 1 >= qs.questions.length) {
              qs.finished = true;
            } else {
              qs.index += 1;
            }
            renderLearnPractice();
          });
        }
      }
    }
  }

  // ---------- Theme & Initialization ----------
  function applyTheme(theme) {
    state.theme = theme;
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.setAttribute("data-theme", theme);
    void root.offsetHeight;
    root.classList.remove("theme-switching");
    store.set("abx_theme_v1", theme);
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.innerHTML = theme === "dark"
        ? `${ICONS.sun}<span class="hide-xs">Ban ngày</span>`
        : `${ICONS.moon}<span class="hide-xs">Trực đêm</span>`;
    }
    const metaTheme = document.getElementById("meta-theme-color");
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#071120" : "#002B5C");
    }
  }

  function bindEvents() {
    // Desktop Tabs + Mobile Bottom Nav
    document.querySelectorAll(".tab-btn, .bottom-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Elevation on sticky header scroll
    const headerEl = document.querySelector(".app-header");
    if (headerEl) {
      let scrollTick = false;
      const syncHeaderScroll = () => {
        headerEl.classList.toggle("scrolled", window.scrollY > 12);
        scrollTick = false;
      };
      syncHeaderScroll();
      window.addEventListener(
        "scroll",
        () => {
          if (!scrollTick) {
            scrollTick = true;
            window.requestAnimationFrame(syncHeaderScroll);
          }
        },
        { passive: true }
      );
    }

    // Learning Mode Entry, Exit & Sub-tabs
    const learnBtn = document.getElementById("learn-btn");
    if (learnBtn) {
      learnBtn.addEventListener("click", () => {
        if (state.activeTab === "learn") {
          switchTab(state.lastClinicalTab || "drugs");
        } else {
          switchTab("learn");
        }
      });
    }
    const exitLearnBtn = document.getElementById("exit-learn-btn");
    if (exitLearnBtn) {
      exitLearnBtn.addEventListener("click", () => {
        switchTab(state.lastClinicalTab || "drugs");
      });
    }
    document.querySelectorAll(".learn-subtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.learnSubTab = btn.dataset.learnTab;
        renderLearnView();
        scrollPageTopIfMobile();
      });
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
      const pedBtn = e.target.closest("[data-ped-id]");
      if (pedBtn) {
        state.selectedPedDiseaseId = pedBtn.dataset.pedId;
        state.mobileDetailOpen.syndromes = true;
        state.pedBarExpandedMobile = false;
        renderPedClinicalBar();
        renderPediatricsListAndDetail();
        scrollPageTopIfMobile();
        return;
      }
      const btn = e.target.closest("[data-syndrome-id]");
      if (btn) {
        state.selectedSyndromeId = btn.dataset.syndromeId;
        state.mobileDetailOpen.syndromes = true;
        renderSyndromesView();
        scrollPageTopIfMobile();
      }
    });
    document.querySelectorAll("[data-syn-pop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextPop = btn.dataset.synPop;
        if (nextPop !== state.syndromePopulation) {
          state.syndromePopulation = nextPop;
          state.mobileDetailOpen.syndromes = false;
          state.pedBarExpandedMobile = false;
          renderSyndromesView();
        }
      });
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
    const pedCount = (DATA.pediatrics && DATA.pediatrics.diseases) ? DATA.pediatrics.diseases.length : 0;
    document.getElementById("count-drugs").textContent = String(DATA.drugs.length);
    document.getElementById("count-pathogens").textContent = String(DATA.pathogens.length);
    document.getElementById("count-syndromes").textContent = String(DATA.syndromes.length + pedCount);
    const adultCountEl = document.getElementById("count-syn-adult");
    const pedCountEl = document.getElementById("count-syn-ped");
    if (adultCountEl) adultCountEl.textContent = String(DATA.syndromes.length);
    if (pedCountEl) pedCountEl.textContent = String(pedCount);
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
