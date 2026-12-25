/* Study Studio — giao diện editorial + SoundCloud persistent player */
(function () {
  'use strict';
  const L = window.SWR;
  const KEY = 'swr_state_v2';
  const TKEY = 'swr_timer_v2';
  const SUBJ = {};
  L.SUBJECTS.forEach(function (s) { SUBJ[s.id] = s; });
  SUBJ.misc = { id: 'misc', name: 'Chưa phân loại', short: 'Khác', color: '#848076' };

  const ICON = {
    play: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
    prev: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><rect x="5" y="4" width="2.5" height="16"/></svg>',
    next: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><rect x="16.5" y="4" width="2.5" height="16"/></svg>',
    search: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    brain: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    upload: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    ext: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    music: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    spark: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>'
  };

  let S = null;
  let tab = 'home';
  let viewDate = L.todayISO();
  let serverOK = false;
  let aiCfg = { configured: false, provider: 'gemini', model: 'gemini-3.5-flash-lite', baseUrl: '', maskedKey: '' };
  let memories = [];
  let aiThinking = false;
  let gemThreads = [];
  let gemActiveId = null;
  let gemTempMode = false;
  let quickMsgs = [];
  let quickThinking = false;
  let quickUseMemory = true;
  let scError = null;
  let scSearchResults = [];
  let scSearchQuery = '';
  let scSearchType = 'tracks';
  let scSearching = false;
  let scSearchTimer = null;
  let scDockSearchOpen = false;
  let scDockResults = [];
  let scQueue = { playlistId: null, idx: -1 };
  let scOpenPlId = null;
  let scSyncingSets = false;
  const SC_NATURE_PHOTOS = [
    { url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=2560&q=85&auto=format&fit=crop', label: 'Yosemite Valley · Bình minh' },
    { url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=2560&q=85&auto=format&fit=crop', label: 'Biển mây trên đỉnh núi' },
    { url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=2560&q=85&auto=format&fit=crop', label: 'Nắng sớm xuyên rừng thông' },
    { url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=2560&q=85&auto=format&fit=crop', label: 'Hồ nước xanh vùng Alps' },
    { url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=2560&q=85&auto=format&fit=crop', label: 'Rừng nguyên sinh tĩnh lặng' },
    { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=2560&q=85&auto=format&fit=crop', label: 'Sóng biển hoàng hôn' },
    { url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=2560&q=85&auto=format&fit=crop', label: 'Bầu trời sao trên đỉnh tuyết' },
    { url: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?w=2560&q=85&auto=format&fit=crop', label: 'Thác nước giữa rừng xanh' },
    { url: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=2560&q=85&auto=format&fit=crop', label: 'Thảo nguyên nắng chiều' },
    { url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=2560&q=85&auto=format&fit=crop', label: 'Cực quang Bắc Cực' },
    { url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=2560&q=85&auto=format&fit=crop', label: 'Đỉnh núi hùng vĩ' },
    { url: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=2560&q=85&auto=format&fit=crop', label: 'Sương mờ lúc bình minh' }
  ];
  let scNatureIdx = Math.floor(Math.random() * SC_NATURE_PHOTOS.length);
  let draggedNoteId = null;
  let notesData = { folders: [], notes: [] };
  let noteViewMode = 'notes'; // 'notes' | 'diary' | 'alarms'
  let diaryData = { entries: {} };
  let alarmData = { alarms: [], tracks: [] };
  let calExpanded = false;
  try { calExpanded = localStorage.getItem('swr_cal_exp_v1') === '1'; } catch (e) {}
  try { const la = JSON.parse(localStorage.getItem('swr_alarms_v1') || 'null'); if (la && Array.isArray(la.alarms)) alarmData = la; } catch (e) {}
  let diaryDate = L.todayISO();
  let diaryCalYear = L.fromISO(diaryDate).getFullYear();
  let diaryCalMonth = L.fromISO(diaryDate).getMonth();
  let diarySaveT = null;
  function defaultGymData() {
    return {
      routines: [
        {
          id: 'r-pull', name: 'Pull day', muscles: ['Lưng xô', 'Cầu vai', 'Tay trước', 'Bắp chân'],
          exercises: [
            { name: 'Lat Pulldown', sets: [{ kg: 55, reps: 8 }, { kg: 65, reps: 10 }, { kg: 65, reps: 10 }, { kg: 65, reps: 10 }] },
            { name: 'Seated Cable Row', sets: [{ kg: 50, reps: 10 }, { kg: 50, reps: 10 }, { kg: 50, reps: 10 }] },
            { name: 'Bent Over Row', sets: [{ kg: 60, reps: 8 }, { kg: 60, reps: 8 }] },
            { name: 'Chest Supported Dumbbell Shrug', sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }] },
            { name: 'Nhón chân split power', sets: [{ kg: 20, reps: 8 }, { kg: 0, reps: 8 }, { kg: 0, reps: 8 }] },
            { name: 'Dumbbell Curl', sets: [{ kg: 15, reps: 10 }, { kg: 15, reps: 10 }, { kg: 15, reps: 10 }, { kg: 15, reps: 10 }] }
          ]
        },
        {
          id: 'r-push', name: 'Push day', muscles: ['Ngực', 'Vai trước', 'Tay sau'],
          exercises: [
            { name: 'Machine Chest Fly', sets: [{ kg: 50, reps: 12 }, { kg: 50, reps: 12 }, { kg: 50, reps: 12 }] },
            { name: 'Incline Dumbbell Bench Press', sets: [{ kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 20, reps: 10 }] },
            { name: 'Chest Press', sets: [{ kg: 70, reps: 10 }, { kg: 70, reps: 10 }, { kg: 70, reps: 10 }] },
            { name: 'Dips', sets: [{ kg: 0, reps: 8 }, { kg: 0, reps: 8 }] },
            { name: 'Tricep Pushdown', sets: [{ kg: 45, reps: 12 }, { kg: 45, reps: 12 }, { kg: 45, reps: 12 }, { kg: 45, reps: 12 }] },
            { name: 'Tricep Rope Pushdown', sets: [{ kg: 40, reps: 12 }, { kg: 40, reps: 12 }, { kg: 40, reps: 12 }] }
          ]
        },
        {
          id: 'r-leg', name: 'Leg day', muscles: ['Đùi sau', 'Đùi trước', 'Sức bật', 'Bắp chân'],
          exercises: [
            { name: 'Lying Leg Curl', sets: [{ kg: 40, reps: 12 }, { kg: 40, reps: 12 }, { kg: 40, reps: 12 }, { kg: 40, reps: 12 }] },
            { name: 'Leg Extension', sets: [{ kg: 65, reps: 12 }, { kg: 65, reps: 12 }, { kg: 65, reps: 12 }] },
            { name: 'Squat 1/4 và nhảy', sets: [{ kg: 50, reps: 8 }, { kg: 50, reps: 8 }, { kg: 50, reps: 6 }] },
            { name: 'Seated Calf Raise', sets: [{ kg: 40, reps: 15 }, { kg: 40, reps: 15 }, { kg: 40, reps: 15 }] }
          ]
        },
        {
          id: 'r-upper', name: 'Upper', muscles: ['Ngực trên', 'Xô', 'Lưng giữa'],
          exercises: [
            { name: 'Incline Dumbbell Bench Press', sets: [{ kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 20, reps: 10 }, { kg: 20, reps: 10 }] },
            { name: 'Pull Ups', sets: [{ kg: 0, reps: 8 }, { kg: 0, reps: 8 }, { kg: 0, reps: 8 }, { kg: 0, reps: 8 }] },
            { name: 'Machine Chest Fly', sets: [{ kg: 50, reps: 12 }, { kg: 50, reps: 12 }, { kg: 50, reps: 12 }] },
            { name: 'Seated Cable Row', sets: [{ kg: 50, reps: 10 }, { kg: 50, reps: 10 }, { kg: 50, reps: 10 }, { kg: 50, reps: 10 }] }
          ]
        },
        {
          id: 'r-lower', name: 'LOWER', muscles: ['Đùi', 'Mông', 'Sức bật', 'Bụng'],
          exercises: [
            { name: 'Barbell Hack Squat', sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }, { kg: 60, reps: 10 }] },
            { name: 'Hang Power Clean', sets: [{ kg: 40, reps: 6 }, { kg: 40, reps: 6 }, { kg: 40, reps: 6 }] },
            { name: 'Hip Thrust', sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }, { kg: 60, reps: 10 }] },
            { name: 'Romanian Deadlift', sets: [{ kg: 60, reps: 10 }, { kg: 60, reps: 10 }] },
            { name: "Captain's Chair Leg Raise", sets: [{ kg: 0, reps: 15 }, { kg: 0, reps: 15 }, { kg: 0, reps: 15 }] }
          ]
        }
      ],
      logs: [],
      planned: {}
    };
  }
  let gymData = defaultGymData();
  let gymOpenRoutineId = null;
  let gymActiveSession = null;
  let gymLogFilter = 'all';
  let gymCalYear = L.fromISO(L.todayISO()).getFullYear();
  let gymCalMonth = L.fromISO(L.todayISO()).getMonth();
  let gymCalSelDate = '';
  let notifyCfg = { provider: 'ntfy', ntfyTopic: '', ntfyServer: 'https://ntfy.sh', tgToken: '', tgChatId: '', enabled: true };
  let timetable = { entries: [], syncedAt: '' };
  let calYear = L.fromISO(viewDate).getFullYear();
  let calMonth = L.fromISO(viewDate).getMonth(); // 0..11
  let noteFilter = 'all'; // 'all' | 'fav' | 'reminder' | 'trash' | 'folder:<name>'
  let noteActiveId = null;
  let noteMobileEditing = false;
  let noteSearch = '';
  let noteSaveT = null;
  let docFilter = 'all';
  let openDocName = null;
  let docMobilePane = 'doc'; // 'doc' | 'ai'
  let pdfJsDoc = null;
  let pdfJsUrl = '';
  let pdfJsPage = 1;
  let pdfJsTotal = 0;
  let pdfJsScale = 1.0;
  let pdfJsLoading = false;
  let pdfJsError = '';
  let studyNudgeEnabled = true;
  try { const sn = localStorage.getItem('swr_nudge_en_v1'); if (sn === '0') studyNudgeEnabled = false; } catch (e) {}
  let openDocText = '';
  let openDocLoading = false;
  let openDocRawMode = false;
  let openDocZoom = 15;
  let openDocFullscreen = false;
  let openDocHideAi = false;
  let docAiMsgs = {};
  let docAiThinking = false;
  let docFiles = [];
  // Exam Bank (Đề thi) — lazy-loaded per subject for instant 0ms app boot!
  let examMeta = { courses: {} };
  let examMetaLoaded = false;
  let examLoadingCourse = false;
  let examCourseCache = {};
  let examProgress = { stats: {}, history: [] };
  let examSubj = 'signal';
  let examMode = 'real'; // 'real' | 'mix' | 'flash' | 'bank'
  let examActive = null;
  let examFlashIdx = 0;
  let examFlashShown = false;
  let examBankQuery = '';
  let examBankFilter = 'all';
  let examBankDocId = '';
  let examBankRevealed = {};
  let examPrintCtx = null;
  let examCoursesExpanded = false;
  let examCourseSearch = '';
  let examPinnedCourses = [];
  try {
    const ep = JSON.parse(localStorage.getItem('swr_exam_pins_v1') || '[]');
    if (Array.isArray(ep)) examPinnedCourses = ep;
  } catch (e) {}
  let statRange = 'week';
  const openSubj = {};
  let timer = loadTimer();
  let cfg = { subject: 'signal', topic: '', mins: 50, note: '' };
  let pomoTab = 'focus'; // 'focus' | 'short' | 'long'
  let pomoFsOpen = false;
  let savingSessionAi = false;
  let sharedAudioCtx = null;
  try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem('swr_cfg_v2') || '{}')); } catch (e) {}

  // Permanent Floating SoundCloud Player (NEVER re-parented across tabs -> ZERO reload!)
  let scFrame = null;
  let scWidget = null;
  let scLoadedSrc = '';
  let scIsPlaying = false;
  let scNowTrack = '';
  let scNowSoundObj = null;
  let scWidgetSounds = [];
  let scWidgetSoundIdx = -1;
  let scOpenSavedIdx = -1;
  let scDockSize = window.innerWidth <= 768 ? 'edge' : 'medium'; // 'medium' | 'expanded' | 'collapsed' | 'edge'
  let scDockPrevSize = 'medium';
  let deferredInstallPrompt = null;
  let lastSyncMeta = { state: 0, notes: 0, diary: 0, timetable: 0, memory: 0 };
  let lastLocalWriteAt = 0;
  let isCloudHost = false;

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function renderMathExpr(expr, displayMode) {
    const clean = String(expr || '').trim();
    if (window.katex && window.katex.renderToString) {
      try {
        return window.katex.renderToString(clean, { displayMode: !!displayMode, throwOnError: false, strict: false });
      } catch (e) {}
    }
    return displayMode ? '<div class="katex-display"><code>' + esc(clean) + '</code></div>' : '<code>' + esc(clean) + '</code>';
  }

  function mdInline(s) {
    // Tách và bảo vệ công thức LaTeX inline ($...$ và \(...\)) trước khi chạy regex italic/bold
    const mathTokens = [];
    let safe = String(s || '')
      .replace(/\\\((.+?)\\\)/g, function (_, expr) {
        const i = mathTokens.length;
        mathTokens.push(renderMathExpr(expr, false));
        return '@@MATH' + i + '@@';
      })
      .replace(/(^|[^\\$])\$([^\n$]+?)\$/g, function (_, pre, expr) {
        // Tránh nhầm số tiền kiểu $100 nếu chỉ có 1 dấu $
        const i = mathTokens.length;
        mathTokens.push(renderMathExpr(expr, false));
        return pre + '@@MATH' + i + '@@';
      });
    safe = esc(safe)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\*([^*\n]+)\*/g, '<i>$1</i>');
    return safe.replace(/@@MATH(\d+)@@/g, function (_, idx) { return mathTokens[+idx] || ''; });
  }

  function md(raw) {
    const src = String(raw || '').replace(/\r\n/g, '\n');
    const blocks = [];
    let placeholder = src
      .replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
        const idx = blocks.length;
        blocks.push('<pre><code>' + esc(code.replace(/\n$/, '')) + '</code></pre>');
        return '\n@@BLOCK' + idx + '@@\n';
      })
      .replace(/\$\$([\s\S]+?)\$\$/g, function (_, expr) {
        const idx = blocks.length;
        blocks.push(renderMathExpr(expr, true));
        return '\n@@BLOCK' + idx + '@@\n';
      })
      .replace(/\\\[([\s\S]+?)\\\]/g, function (_, expr) {
        const idx = blocks.length;
        blocks.push(renderMathExpr(expr, true));
        return '\n@@BLOCK' + idx + '@@\n';
      });
    const lines = placeholder.split('\n');
    let out = '', inUl = false, inOl = false;
    const closeLists = function () {
      if (inUl) { out += '</ul>'; inUl = false; }
      if (inOl) { out += '</ol>'; inOl = false; }
    };
    lines.forEach(function (line) {
      const t = line.trim();
      if (!t) { closeLists(); return; }
      const cm = t.match(/^@@BLOCK(\d+)@@$/);
      if (cm) { closeLists(); out += blocks[+cm[1]]; return; }
      if (/^#{3,6}\s+/.test(t)) { closeLists(); out += '<h4>' + mdInline(t.replace(/^#{3,6}\s+/, '')) + '</h4>'; return; }
      if (/^#{1,2}\s+/.test(t)) { closeLists(); out += '<h3>' + mdInline(t.replace(/^#{1,2}\s+/, '')) + '</h3>'; return; }
      if (/^[-*•]\s+/.test(t)) {
        if (inOl) { out += '</ol>'; inOl = false; }
        if (!inUl) { out += '<ul>'; inUl = true; }
        out += '<li>' + mdInline(t.replace(/^[-*•]\s+/, '')) + '</li>';
        return;
      }
      if (/^\d+\.\s+/.test(t)) {
        if (inUl) { out += '</ul>'; inUl = false; }
        if (!inOl) { out += '<ol>'; inOl = true; }
        out += '<li>' + mdInline(t.replace(/^\d+\.\s+/, '')) + '</li>';
        return;
      }
      closeLists();
      out += '<p>' + mdInline(t) + '</p>';
    });
    closeLists();
    return out || mdInline(src);
  }
  const pill = function (sid) { const s = SUBJ[sid] || SUBJ.misc; return '<span class="pill" style="--c:' + s.color + '">' + esc(s.short) + '</span>'; };
  const today = function () { return L.todayISO(); };

  // ===================== LƯU / TẢI =====================
  let saveT = null;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!serverOK) return;
    lastLocalWriteAt = Date.now();
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      lastLocalWriteAt = Date.now();
      fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) })
        .then(function () { setSync(true); refreshSyncMetaSnapshot(); }).catch(function () { setSync(false); });
    }, 250);
  }
  function setSync(ok) {
    $('#sync').innerHTML = serverOK
      ? '<span class="dot' + (ok === false ? ' off' : '') + '"></span>' + (ok === false ? 'Lỗi đồng bộ' : 'Đã lưu')
      : '<span class="dot off"></span>Offline';
  }
  function loadTimer() {
    try { return JSON.parse(localStorage.getItem(TKEY)) || { status: 'idle' }; } catch (e) { return { status: 'idle' }; }
  }
  function saveTimer() {
    try { localStorage.setItem(TKEY, JSON.stringify(timer)); localStorage.setItem('swr_cfg_v2', JSON.stringify(cfg)); } catch (e) {}
  }

  function ensureSoundCloudState() {
    if (!S.soundcloud) {
      S.soundcloud = {
        activeUrl: '',
        activeEmbedSrc: '',
        activeLabel: '',
        mode: 'direct',
        saved: [
          { label: 'Lofi Girl', url: 'https://soundcloud.com/lofi_girl' },
          { label: 'Chillhop Music', url: 'https://soundcloud.com/chillhopdotcom' }
        ]
      };
    }
    if (!Array.isArray(S.soundcloud.saved)) S.soundcloud.saved = [];
    // Tự dọn các link /you/ hoặc link cũ bị 404 nếu còn sót trong saved
    S.soundcloud.saved = S.soundcloud.saved.filter(function (x) {
      return x && x.url && x.url.indexOf('soundcloud.com/you') < 0 && x.url.indexOf('lofi-hip-hop-music-beats-to-relax-study-to') < 0;
    });
    if (!S.soundcloud.saved.length) {
      S.soundcloud.saved = [
        { label: 'Lofi Girl', url: 'https://soundcloud.com/lofi_girl' },
        { label: 'Chillhop Music', url: 'https://soundcloud.com/chillhopdotcom' }
      ];
    }
    if (S.soundcloud.activeUrl && S.soundcloud.activeUrl.indexOf('soundcloud.com/you') >= 0) {
      S.soundcloud.activeUrl = '';
      S.soundcloud.activeEmbedSrc = '';
      S.soundcloud.activeLabel = '';
    }
    if (!Array.isArray(S.soundcloud.playlists)) S.soundcloud.playlists = [];
    if (!Array.isArray(S.soundcloud.liked)) S.soundcloud.liked = [];
    if (typeof S.soundcloud.scUsername !== 'string') S.soundcloud.scUsername = '';
    if (!S.soundcloud.mode) S.soundcloud.mode = 'direct';
  }

  function isTrackLiked(url) {
    ensureSoundCloudState();
    if (!url) return false;
    return S.soundcloud.liked.some(function (t) { return t && t.url === url; });
  }

  function currentPlayingTrackObj() {
    ensureSoundCloudState();
    if (scNowSoundObj && scNowSoundObj.url) return scNowSoundObj;
    const sc = S.soundcloud;
    if (!sc.activeUrl) return null;
    return { title: scNowTrack || sc.activeLabel || 'Bài hát SoundCloud', artist: 'SoundCloud', url: sc.activeUrl, thumb: '' };
  }

  function toggleLikeTrack(item) {
    ensureSoundCloudState();
    if (!item || !item.url) { toast('Hãy phát một bài nhạc trước nhé!'); return; }
    const url = String(item.url).trim();
    const idx = S.soundcloud.liked.findIndex(function (t) { return t && t.url === url; });
    if (idx >= 0) {
      const removed = S.soundcloud.liked.splice(idx, 1)[0];
      save();
      updateScTransportUI();
      if (tab === 'music') render();
      toast('Đã bỏ thích "' + (removed.title || 'bài hát') + '"');
    } else {
      const obj = {
        title: String(item.title || 'Bài hát SoundCloud').trim(),
        artist: String(item.artist || 'SoundCloud').trim(),
        url: url,
        thumb: String(item.thumb || '').trim()
      };
      S.soundcloud.liked.unshift(obj);
      save();
      updateScTransportUI();
      if (tab === 'music') render();
      toast('♥ Đã thêm "' + obj.title + '" vào Bài hát yêu thích!');
    }
  }

  async function loadAiConfig() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/ai-config');
      if (r.ok) aiCfg = await r.json();
    } catch (e) {}
  }

  async function loadMemories() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/memory');
      if (r.ok) { const j = await r.json(); memories = j.memories || []; }
    } catch (e) {}
  }

  async function loadGemThreads() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/gemini-threads');
      if (r.ok) {
        const j = await r.json();
        gemThreads = Array.isArray(j.threads) ? j.threads : [];
        if (gemThreads.length && !gemActiveId) gemActiveId = gemThreads[0].id;
      }
    } catch (e) {}
  }

  function saveGemThreads() {
    if (!serverOK) return;
    fetch('/api/gemini-threads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threads: gemThreads })
    }).catch(function () {});
  }

  function currentGemThread() {
    if (gemTempMode) return null;
    return gemThreads.filter(function (t) { return t.id === gemActiveId; })[0] || null;
  }

  function notifyAndroidEdwardChat() {
    try {
      if (window.StudyStudioAndroid && typeof window.StudyStudioAndroid.onEdwardChat === 'function') {
        window.StudyStudioAndroid.onEdwardChat();
      }
    } catch (e) {}
  }

  function syncAndroidStudyNudge() {
    try {
      if (window.StudyStudioAndroid && typeof window.StudyStudioAndroid.setStudyNudgeEnabled === 'function') {
        window.StudyStudioAndroid.setStudyNudgeEnabled(!!studyNudgeEnabled);
      }
    } catch (e) {}
  }

  function syncAndroidAlarms() {
    try {
      if (window.StudyStudioAndroid && typeof window.StudyStudioAndroid.syncAlarms === 'function') {
        const payload = {
          alarms: (alarmData && Array.isArray(alarmData.alarms) ? alarmData.alarms : []).filter(function (a) { return a && a.enabled; }),
          tracks: (alarmData && Array.isArray(alarmData.tracks) ? alarmData.tracks : [])
        };
        window.StudyStudioAndroid.syncAlarms(JSON.stringify(payload));
      }
    } catch (e) {}
  }

  async function loadAlarms() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/alarms');
      if (r.ok) {
        const d = await r.json();
        if (d && Array.isArray(d.alarms)) {
          alarmData = { alarms: d.alarms, tracks: Array.isArray(d.tracks) ? d.tracks : [] };
          try { localStorage.setItem('swr_alarms_v1', JSON.stringify(alarmData)); } catch (e) {}
          syncAndroidAlarms();
        }
      }
    } catch (e) {}
  }

  function saveAlarmsNow() {
    try { localStorage.setItem('swr_alarms_v1', JSON.stringify(alarmData)); } catch (e) {}
    syncAndroidAlarms();
    if (!serverOK) return;
    lastLocalWriteAt = Date.now();
    fetch('/api/alarms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(alarmData)
    }).then(refreshSyncMetaSnapshot).catch(function () {});
  }

  function addTrackToAlarmList(item) {
    if (!item || !item.url) { toast('Chưa có bài nhạc nào đang phát để thêm!'); return; }
    if (!Array.isArray(alarmData.tracks)) alarmData.tracks = [];
    const url = String(item.url).trim();
    const exists = alarmData.tracks.some(function (t) { return t.url === url; });
    if (exists) {
      toast('⏰ Bài "' + (item.title || 'SoundCloud') + '" đã có trong danh sách nhạc báo thức rồi!');
      return;
    }
    alarmData.tracks.unshift({
      id: L.uid('at'),
      title: String(item.title || 'Bài hát SoundCloud').trim(),
      artist: String(item.artist || 'SoundCloud').trim(),
      url: url,
      thumb: String(item.thumb || '').trim()
    });
    saveAlarmsNow();
    render();
    toast('⏰ Đã thêm "' + (item.title || 'bài hát') + '" vào danh sách nhạc báo thức!');
  }

  function syncAndroidReminders() {
    try {
      if (window.StudyStudioAndroid && typeof window.StudyStudioAndroid.syncReminders === 'function') {
        const list = (notesData && Array.isArray(notesData.notes) ? notesData.notes : [])
          .filter(function (n) { return n && !n.deleted && n.reminderAt && !n.reminded; })
          .map(function (n) { return { id: String(n.id || ''), title: String(n.title || 'Nhiệm vụ Study Studio'), reminderAt: String(n.reminderAt || '') }; });
        window.StudyStudioAndroid.syncReminders(JSON.stringify(list));
      }
    } catch (e) {}
  }

  async function loadNotes() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/notes');
      if (r.ok) {
        const d = await r.json();
        if (d && Array.isArray(d.notes)) {
          notesData = d;
          if (!noteActiveId) {
            const first = notesData.notes.filter(function (n) { return !n.deleted; })[0];
            if (first) noteActiveId = first.id;
          }
          syncAndroidReminders();
        }
      }
    } catch (e) {}
  }

  async function loadNotifyCfg() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/notify-config');
      if (r.ok) notifyCfg = await r.json();
    } catch (e) {}
  }

  function saveNotesNow() {
    syncAndroidReminders();
    if (!serverOK) return;
    lastLocalWriteAt = Date.now();
    fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notesData)
    }).then(refreshSyncMetaSnapshot).catch(function () {});
  }

  function scheduleNotesSave() {
    clearTimeout(noteSaveT);
    noteSaveT = setTimeout(saveNotesNow, 380);
  }

  async function loadDiary() {
    try {
      const localD = JSON.parse(localStorage.getItem('swr_diary_v1') || 'null');
      if (localD && localD.entries) diaryData = localD;
    } catch (e) {}
    if (!serverOK) return;
    try {
      const r = await fetch('/api/diary');
      if (r.ok) {
        const d = await r.json();
        if (d && d.entries && typeof d.entries === 'object') {
          diaryData = d;
          try { localStorage.setItem('swr_diary_v1', JSON.stringify(diaryData)); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function saveDiaryNow() {
    try { localStorage.setItem('swr_diary_v1', JSON.stringify(diaryData)); } catch (e) {}
    if (!serverOK) return;
    lastLocalWriteAt = Date.now();
    fetch('/api/diary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(diaryData)
    }).then(refreshSyncMetaSnapshot).catch(function () {});
  }

  function scheduleDiarySave() {
    clearTimeout(diarySaveT);
    diarySaveT = setTimeout(saveDiaryNow, 360);
  }

  async function loadGym() {
    try {
      const lg = JSON.parse(localStorage.getItem('swr_gym_v1') || 'null');
      if (lg && Array.isArray(lg.routines)) gymData = lg;
    } catch (e) {}
    if (!serverOK) return;
    try {
      const r = await fetch('/api/gym');
      if (r.ok) {
        const d = await r.json();
        if (d && Array.isArray(d.routines) && d.routines.length) {
          gymData = d;
          try { localStorage.setItem('swr_gym_v1', JSON.stringify(gymData)); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function saveGymNow() {
    try { localStorage.setItem('swr_gym_v1', JSON.stringify(gymData)); } catch (e) {}
    if (!serverOK) return;
    lastLocalWriteAt = Date.now();
    fetch('/api/gym', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(gymData)
    }).then(refreshSyncMetaSnapshot).catch(function () {});
  }

  function calcGymVolume(exercises) {
    let vol = 0;
    (exercises || []).forEach(function (ex) {
      (ex.sets || []).forEach(function (st) {
        const kg = Math.max(0, +st.kg || 0);
        const reps = Math.max(0, +st.reps || 0);
        vol += kg * reps;
      });
    });
    return Math.round(vol);
  }

  function logGymWorkout(payload) {
    const date = payload.date || today();
    const split = String(payload.split || 'Tập tự do').trim();
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const startTime = payload.startTime || (pad(now.getHours()) + ':' + pad(now.getMinutes()));
    const durationMin = Math.max(0, +payload.durationMin || 0);
    const note = String(payload.note || '').trim();
    const source = payload.source || 'manual';
    const exList = (Array.isArray(payload.exercises) ? payload.exercises : []).map(function (ex) {
      return {
        name: String(ex.name || 'Bài tập').trim(),
        sets: (Array.isArray(ex.sets) ? ex.sets : []).map(function (s) {
          return { kg: +s.kg || 0, reps: +s.reps || 0 };
        })
      };
    }).filter(function (ex) { return ex.name && ex.sets.length; });

    if (!Array.isArray(gymData.logs)) gymData.logs = [];
    // Nếu Edward log nhiều lần trong cùng 1 ngày & cùng buổi (split) -> tự gộp gọn vào 1 dòng tiến độ!
    let target = source === 'edward' ? gymData.logs.filter(function (l) {
      return l.date === date && L.fold(l.split) === L.fold(split);
    })[0] : null;

    if (target) {
      exList.forEach(function (nx) {
        const exOld = target.exercises.filter(function (o) { return L.fold(o.name) === L.fold(nx.name); })[0];
        if (exOld) exOld.sets = exOld.sets.concat(nx.sets);
        else target.exercises.push(nx);
      });
      if (durationMin) target.durationMin = Math.max(target.durationMin || 0, durationMin);
      if (note) target.note = target.note ? (target.note + ' · ' + note) : note;
      target.volume = calcGymVolume(target.exercises);
      target.updatedAt = Date.now();
    } else {
      target = {
        id: L.uid('gym'),
        date: date,
        startTime: startTime,
        durationMin: durationMin,
        split: split,
        exercises: exList,
        volume: calcGymVolume(exList),
        note: note,
        source: source,
        updatedAt: Date.now()
      };
      gymData.logs.unshift(target);
      gymData.logs.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || (b.updatedAt - a.updatedAt); });
    }

    // Cập nhật mức tạ Prev mới nhất vào các Routine trùng tên bài
    exList.forEach(function (ex) {
      const lastSet = ex.sets[ex.sets.length - 1];
      if (!lastSet) return;
      (gymData.routines || []).forEach(function (r) {
        (r.exercises || []).forEach(function (re) {
          if (L.fold(re.name) === L.fold(ex.name)) {
            re.prev = (lastSet.kg ? lastSet.kg + 'kg' : 'BW') + '×' + lastSet.reps;
          }
        });
      });
    });

    saveGymNow();
    return target;
  }

  function getNextGymRoutine() {
    const routines = gymData.routines || [];
    if (!routines.length) return null;
    const logs = (gymData.logs || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) || ((b.updatedAt || 0) - (a.updatedAt || 0));
    });
    if (!logs.length) return routines[0];
    const lastSplit = L.fold(logs[0].split || '');
    const idx = routines.findIndex(function (r) { return L.fold(r.name) === lastSplit; });
    if (idx < 0) return routines[0];
    return routines[(idx + 1) % routines.length];
  }

  function planGymForDate(iso, splitHint) {
    const date = iso || today();
    const routines = gymData.routines || [];
    let r = null;
    if (splitHint) {
      const f = L.fold(splitHint);
      r = routines.filter(function (x) { return L.fold(x.name).indexOf(f) >= 0 || f.indexOf(L.fold(x.name)) >= 0; })[0];
    }
    if (!r) r = getNextGymRoutine();
    if (!r) return null;
    if (!gymData.planned || typeof gymData.planned !== 'object') gymData.planned = {};
    gymData.planned[date] = {
      date: date,
      routineId: r.id,
      split: r.name,
      exercises: (r.exercises || []).map(function (e) {
        return {
          name: e.name,
          sets: (e.sets || []).map(function (s) { return { kg: +s.kg || 0, reps: +s.reps || 0 }; }),
          done: false
        };
      }),
      logged: false
    };
    saveGymNow();
    viewDate = date;
    return gymData.planned[date];
  }

  function refreshSyncMetaSnapshot() {
    if (!serverOK) return;
    fetch('/api/sync-meta').then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (m) lastSyncMeta = m;
    }).catch(function () {});
  }

  // Real-time 2-way sync between PC & Android (polls mtime every 4s + on tab focus)
  async function pollMultiDeviceSync() {
    if (!serverOK || document.hidden) return;
    if (Date.now() - lastLocalWriteAt < 1800) return;
    try {
      const r = await fetch('/api/sync-meta');
      if (!r.ok) return;
      const m = await r.json();
      const activeId = (document.activeElement && document.activeElement.id) || '';
      const typingInEditor = ['noteRte', 'noteTitleIn', 'diaryRte', 'diaryTitleIn', 'chatIn', 'quickGemIn', 'docAiIn'].indexOf(activeId) >= 0;
      let changed = false;

      if (m.state && lastSyncMeta.state && m.state > lastSyncMeta.state) {
        const rs = await fetch('/api/state');
        if (rs.ok) {
          const j = await rs.json();
          if (j && j.topics) { S = j; ensureSoundCloudState(); changed = true; }
        }
      }
      if (m.notes && lastSyncMeta.notes && m.notes > lastSyncMeta.notes && activeId !== 'noteRte' && activeId !== 'noteTitleIn') {
        await loadNotes(); changed = true;
      }
      if (m.diary && lastSyncMeta.diary && m.diary > lastSyncMeta.diary && activeId !== 'diaryRte' && activeId !== 'diaryTitleIn') {
        await loadDiary(); changed = true;
      }
      if (m.alarms && lastSyncMeta.alarms && m.alarms > lastSyncMeta.alarms) {
        await loadAlarms(); changed = true;
      }
      if (m.timetable && lastSyncMeta.timetable && m.timetable > lastSyncMeta.timetable) {
        await loadTimetable(); changed = true;
      }
      if (m.memory && lastSyncMeta.memory && m.memory > lastSyncMeta.memory) {
        await loadMemories(); changed = true;
      }
      if (m.gym && lastSyncMeta.gym && m.gym > lastSyncMeta.gym) {
        await loadGym(); changed = true;
      }
      lastSyncMeta = m;
      if (changed && !typingInEditor) render();
    } catch (e) {}
  }

  async function openConnectModal() {
    let net = { lanUrl: window.location.origin, tailscaleUrl: '', lanIps: [], port: 8765 };
    if (serverOK) {
      try {
        const r = await fetch('/api/network-info');
        if (r.ok) net = await r.json();
      } catch (e) {}
    }
    const installBtnHtml = deferredInstallPrompt
      ? '<button type="button" class="btn primary" data-act="triggerPwaInstall" style="width:100%;padding:11px">⬇ Cài Study Studio thành App ngay bây giờ</button>'
      : '<div class="small" style="background:var(--accent-soft);border:1px solid var(--line-strong);border-radius:10px;padding:10px 12px"><b>Cài làm App trên Windows / Android:</b><br>• <b>Windows (Chrome/Edge):</b> bấm biểu tượng <b>Cài đặt (màn hình có mũi tên ↓)</b> ở góc phải thanh địa chỉ, hoặc menu <code>⋮ → Lưu và chia sẻ → Cài đặt Study Studio</code>.<br>• <b>Android (Chrome):</b> mở link bên dưới → bấm <code>⋮ → Thêm vào Màn hình chính / Cài đặt ứng dụng</code>.</div>';

    const bodyBlocks = net.isCloud
      ? '<div style="margin-top:14px;display:grid;gap:10px">' +
          '<div style="padding:12px 14px;background:var(--bg);border:1px solid var(--line);border-radius:12px">' +
            '<div class="kicker">Cloud 24/7 · Đồng bộ Laptop ↔ Honor Win RT mọi lúc mọi nơi</div>' +
            '<div class="row" style="margin-top:6px">' +
              '<input type="text" id="lanUrlVal" value="' + esc(net.cloudUrl || window.location.origin) + '" readonly class="mono" style="font-weight:700;color:var(--accent-hover)" />' +
              '<button type="button" class="btn sm primary" data-act="copyLanUrl" style="white-space:nowrap">Copy link</button>' +
            '</div>' +
            '<div class="small muted" style="margin-top:6px">✓ Dùng 4G/5G/Wi-Fi ở phòng gym hay trường HUST kể cả khi <b>tắt nguồn laptop</b>.<br>✓ Nhắn Edward, tick lịch, viết Diary tự đồng bộ tức thì giữa máy tính &amp; điện thoại.</div>' +
          '</div>' +
        '</div>'
      : '<div style="margin-top:14px;display:grid;gap:10px">' +
          '<div style="padding:12px 14px;background:var(--bg);border:1px solid var(--line);border-radius:12px">' +
            '<div class="kicker">1. Mở trên Android (cùng Wi-Fi nhà — miễn phí, tức thì)</div>' +
            '<div class="row" style="margin-top:6px">' +
              '<input type="text" id="lanUrlVal" value="' + esc(net.lanUrl) + '" readonly class="mono" style="font-weight:700;color:var(--accent-hover)" />' +
              '<button type="button" class="btn sm primary" data-act="copyLanUrl" style="white-space:nowrap">Copy link</button>' +
            '</div>' +
            '<div class="small muted" style="margin-top:6px">Mở link này trên Chrome điện thoại Android → nhắn Edward, check lịch, viết Diary sẽ <b>tự đồng bộ 2 chiều</b> với máy tính sau ~3 giây!</div>' +
          '</div>' +
          '<div style="padding:12px 14px;background:var(--bg);border:1px solid var(--line);border-radius:12px">' +
            '<div class="kicker">2. Dùng bằng 4G/5G ở phòng Gym / trên trường (Tailscale)</div>' +
            (net.tailscaleUrl
              ? '<div class="row" style="margin-top:6px"><input type="text" id="tsUrlVal" value="' + esc(net.tailscaleUrl) + '" readonly class="mono" style="font-weight:700;color:#15803D" /><button type="button" class="btn sm accent" data-act="copyTsUrl" style="white-space:nowrap">Copy 4G</button></div><div class="small" style="color:var(--ok);margin-top:4px">✓ Máy tính đã sẵn sàng Tailscale! Dùng link này trên Android khi ra ngoài bằng 4G/5G.</div>'
              : '<div class="small muted" style="margin-top:4px">Cài app <b>Tailscale</b> miễn phí lên cả máy tính &amp; Android, đăng nhập chung 1 tài khoản Google → bật lên là dùng link <code>http://100.x.x.x:' + esc(net.port || 8765) + '</code> ở phòng gym hay trên trường HUST mượt như ở nhà (bảo mật riêng tư 100%).</div>') +
          '</div>' +
        '</div>';

    openModal(
      '<div class="row" style="margin-bottom:12px"><div><div class="kicker">PWA · Đồng bộ PC ↔ Android</div><h2 style="margin:0">Cài App &amp; Kết nối Điện thoại</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      installBtnHtml + bodyBlocks
    );
  }

  async function loadTimetable() {
    if (!serverOK) return;
    try {
      const r = await fetch('/api/timetable');
      if (r.ok) { const d = await r.json(); if (d && Array.isArray(d.entries)) timetable = d; }
    } catch (e) {}
  }

  function saveTimetableNow() {
    if (!serverOK) return;
    fetch('/api/timetable', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(timetable) }).catch(function () {});
  }

  async function checkCloudAuthGate() {
    try {
      const r = await fetch('/api/auth-status');
      if (!r.ok) return true; // Local Python server (no auth-status route)
      const j = await r.json();
      isCloudHost = !!j.isCloud;
      if (!j.locked) return true;
      return await new Promise(function (resolve) {
        const showGate = function (errMsg) {
          $('#overlay').innerHTML =
            '<div class="modal-bg" style="background:rgba(69,10,10,0.72);backdrop-filter:blur(12px)">' +
              '<div class="modal" style="max-width:390px;text-align:center;padding:28px 24px">' +
                '<img src="/favicon.png" alt="Hiếu Sỹ" style="width:68px;height:68px;border-radius:50%;border:3px solid var(--accent);margin:0 auto 12px;display:block;object-fit:cover" />' +
                '<div class="kicker">Study Studio · Private Cloud</div>' +
                '<h2 style="margin:4px 0 6px">Chào Hiếu Sỹ 👋</h2>' +
                '<div class="small muted" style="margin-bottom:16px">Nhập mật khẩu riêng của ông để mở khóa Edward, lịch học, Note &amp; Diary (chỉ cần nhập 1 lần, nhớ suốt 90 ngày).</div>' +
                '<input type="password" id="cloudPassIn" placeholder="Nhập mật khẩu mở khóa..." autocomplete="current-password" style="text-align:center;font-size:16px;padding:11px 14px;margin-bottom:10px" />' +
                (errMsg ? '<div class="small" style="color:var(--bad);font-weight:600;margin-bottom:10px">' + esc(errMsg) + '</div>' : '') +
                '<button type="button" id="cloudPassBtn" class="btn primary" style="width:100%;padding:11px">Mở khóa vào học</button>' +
              '</div>' +
            '</div>';
          const inp = $('#cloudPassIn');
          const btn = $('#cloudPassBtn');
          if (inp) inp.focus();
          const submit = async function () {
            const v = (inp ? inp.value : '').trim();
            if (!v) return;
            btn.disabled = true; btn.textContent = 'Đang kiểm tra...';
            try {
              const lr = await fetch('/api/auth-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ passcode: v })
              });
              const lj = await lr.json();
              if (lr.ok && lj.ok) { $('#overlay').innerHTML = ''; resolve(true); }
              else showGate(lj.error || 'Sai mật khẩu rồi!');
            } catch (e) { showGate('Lỗi kết nối Cloud, thử lại nhé.'); }
          };
          if (btn) btn.addEventListener('click', submit);
          if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') submit(); });
        };
        showGate('');
      });
    } catch (e) {
      return true;
    }
  }

  function cacheLocalQuick() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      localStorage.setItem('swr_notes_v1', JSON.stringify(notesData));
      localStorage.setItem('swr_diary_v1', JSON.stringify(diaryData));
      localStorage.setItem('swr_tt_v1', JSON.stringify(timetable));
      localStorage.setItem('swr_gym_v1', JSON.stringify(gymData));
      localStorage.setItem('swr_doc_ai_v1', JSON.stringify(docAiMsgs));
    } catch (e) {}
  }

  function saveDocChatsNow() {
    try { localStorage.setItem('swr_doc_ai_v1', JSON.stringify(docAiMsgs)); } catch (e) {}
    if (!serverOK) return;
    fetch('/api/doc-chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(docAiMsgs)
    }).catch(function () {});
  }

  async function boot() {
    // 1. Đọc ?tab=... từ Android App Shortcut (VD: /?tab=chat mở thẳng Edward)
    try {
      const qTab = new URLSearchParams(window.location.search).get('tab');
      if (qTab === 'diary') { tab = 'notes'; noteViewMode = 'diary'; }
      else if (qTab === 'progress') { tab = 'focus'; }
      else if (qTab === 'quick') { tab = 'chat'; }
      else if (qTab && ['home', 'chat', 'docs', 'exams', 'focus', 'music', 'notes', 'gym'].indexOf(qTab) >= 0) tab = qTab;
    } catch (e) {}
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(function (reg) {
        // Tự động kiểm tra bản mới mỗi khi mở lại app (OTA không cần tải lại APK)
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') {
            reg.update().catch(function () {});
          }
        });
      }).catch(function () {});
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (swReloading) return;
        swReloading = true;
        window.location.reload();
      });
    }

    // 2. INSTANT FIRST PAINT (0ms!): hiển thị ngay từ bộ nhớ máy để KHÔNG bao giờ đứng màn hình trắng trên 4G!
    let local = null;
    try { local = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    try { const ln = JSON.parse(localStorage.getItem('swr_notes_v1') || 'null'); if (ln && Array.isArray(ln.notes)) notesData = ln; } catch (e) {}
    try { const ld = JSON.parse(localStorage.getItem('swr_diary_v1') || 'null'); if (ld && ld.entries) diaryData = ld; } catch (e) {}
    try { const lt = JSON.parse(localStorage.getItem('swr_tt_v1') || 'null'); if (lt && Array.isArray(lt.entries)) timetable = lt; } catch (e) {}
    try { const lg = JSON.parse(localStorage.getItem('swr_gym_v1') || 'null'); if (lg && Array.isArray(lg.routines) && lg.routines.length) gymData = lg; } catch (e) {}
    try { const ldc = JSON.parse(localStorage.getItem('swr_doc_ai_v1') || 'null'); if (ldc && typeof ldc === 'object') docAiMsgs = ldc; } catch (e) {}

    if (local && local.topics) {
      S = local;
      S.inbox = S.inbox || []; S.applied = S.applied || []; S.docs = S.docs || {};
      ensureSoundCloudState();
      const syncEl = $('#sync');
      if (syncEl) syncEl.innerHTML = '<span class="dot off"></span>Đang đồng bộ...';
      render();
    }

    // 3. Xác thực Cloud (nếu bị khóa) + Gọi 1 request duy nhất /api/bootstrap (timeout 6s để không bao giờ treo trên 4G!)
    await checkCloudAuthGate();
    let bootstrapped = false;
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tmo = ctrl ? setTimeout(function () { ctrl.abort(); }, 6000) : null;
      const br = await fetch('/api/bootstrap', ctrl ? { signal: ctrl.signal } : undefined);
      if (tmo) clearTimeout(tmo);
      if (br.ok) {
        const b = await br.json();
        serverOK = true;
        bootstrapped = true;
        if (b.state && b.state.topics) S = b.state;
        if (b.notes && Array.isArray(b.notes.notes)) {
          notesData = b.notes;
          let notesChanged = false;
          if (!notesData.foldersClearedV2) {
            notesData.folders = [];
            notesData.foldersClearedV2 = true;
            notesChanged = true;
          }
          if (!Array.isArray(notesData.folders)) notesData.folders = [];
          if (!notesData.todoFoldersV4) {
            if (notesData.folders.indexOf('Nhiệm vụ') < 0) notesData.folders.unshift('Nhiệm vụ');
            if (notesData.folders.indexOf('Cá nhân') < 0) notesData.folders.push('Cá nhân');
            notesData.todoFoldersV4 = true;
            notesChanged = true;
          }
          if (dedupeNoteFolders()) notesChanged = true;
          if (notesChanged) saveNotesNow();
          if (!noteActiveId) {
            const f = notesData.notes.filter(function (n) { return !n.deleted; })[0];
            if (f) noteActiveId = f.id;
          }
          syncAndroidReminders();
        }
        if (b.diary && b.diary.entries) diaryData = b.diary;
        if (b.alarms && Array.isArray(b.alarms.alarms)) {
          alarmData = { alarms: b.alarms.alarms, tracks: Array.isArray(b.alarms.tracks) ? b.alarms.tracks : [] };
          try { localStorage.setItem('swr_alarms_v1', JSON.stringify(alarmData)); } catch (e) {}
          syncAndroidAlarms();
        }
        syncAndroidStudyNudge();
        if (b.timetable && Array.isArray(b.timetable.entries)) timetable = b.timetable;
        if (b.gym && Array.isArray(b.gym.routines) && b.gym.routines.length) gymData = b.gym;
        if (b.docChats && typeof b.docChats === 'object') docAiMsgs = b.docChats;
        if (Array.isArray(b.memories)) {
          memories = b.memories;
          const noteRuleMem = "Quy tắc lưu Note của Hiếu Sỹ: các deadline, việc cần làm, lời nhắc (VD: mang quần áo về, mua đồ, nộp bài...) lưu vào thư mục 'Nhiệm vụ' (tự hiện ở tab Hôm nay, tick xong là tự xóa); còn danh sách cá nhân / podcast / sách / ý tưởng lưu vào thư mục 'Cá nhân'.";
          if (!memories.some(function (m) { return String(m).indexOf('Nhiệm vụ') >= 0 && String(m).indexOf('Cá nhân') >= 0; })) {
            memories.push(noteRuleMem);
            fetch('/api/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ add: noteRuleMem }) }).catch(function () {});
          }
        }
        if (Array.isArray(b.geminiThreads)) {
          gemThreads = b.geminiThreads;
          if (gemThreads.length && !gemActiveId) gemActiveId = gemThreads[0].id;
        }
        if (b.notifyConfig) notifyCfg = b.notifyConfig;
        if (b.aiConfig) aiCfg = b.aiConfig;
        if (Array.isArray(b.docs)) {
          docFiles = b.docs;
        }
        if (b.syncMeta) lastSyncMeta = b.syncMeta;
      }
    } catch (e) {}

    // Fallback cho server Python local cũ nếu không có /api/bootstrap
    if (!bootstrapped) {
      try {
        const r = await fetch('/api/state');
        if (r.ok) { serverOK = true; const j = await r.json(); if (j && j.topics) S = j; }
      } catch (e) {}
    }

    if (!S) S = (local && local.topics) ? local : L.defaultState();
    S.inbox = S.inbox || []; S.applied = S.applied || []; S.docs = S.docs || {};
    ensureSoundCloudState();
    let needInitialSave = false;
    if (!S.seeded) { seed(); needInitialSave = true; }
    if (bootstrapped) {
      docFiles.forEach(function (f) {
        if (!S.docs[f.name]) S.docs[f.name] = { subject: L.detectSubject(L.fold(f.name)) || 'misc', ts: f.mtime, status: 'new', summary: '', qa: [] };
      });
    } else if (serverOK) {
      await Promise.all([loadDocs(), loadAiConfig(), loadMemories(), loadGemThreads(), loadNotes(), loadDiary(), loadNotifyCfg(), loadTimetable()]);
    }

    cacheLocalQuick();
    if (needInitialSave) save();
    setSync();
    render();
    if (serverOK) {
      if (!bootstrapped) refreshSyncMetaSnapshot();
      if (!isCloudHost) {
        applyOutbox();
        setInterval(applyOutbox, 5000);
      }
      setInterval(pollMultiDeviceSync, 10000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { pollMultiDeviceSync(); checkLocalNoteReminders(); }
      });
      // Tự động đăng ký Native Web Push 24/7 nếu thiết bị này đã cho phép thông báo (0 cần ntfy!)
      if ('Notification' in window && Notification.permission === 'granted') {
        ensureNativePushSubscribed(false);
      }
    }
    setInterval(checkLocalNoteReminders, 15000);
    setInterval(tick, 500);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function seed() {
    const t = today();
    if (t >= L.START && t <= L.END) {
      const now = new Date();
      let w = L.clipToNow([{ s: 19 * 60, e: 22 * 60 + 30 }], now.getHours() * 60 + now.getMinutes());
      if (w.length) L.generatePlan(S, t, w, { today: t });
      const tm = L.addDays(t, 1);
      if (tm <= L.END) L.generatePlan(S, tm, [{ s: 13 * 60 + 30, e: 17 * 60 + 30 }, { s: 19 * 60, e: 22 * 60 + 30 }], { today: t });
    }
    S.chat.push({
      id: L.uid('m'), role: 'bot', ts: Date.now(),
      text: 'Mình đã xếp sẵn lịch **tối nay** và **chiều + tối mai** theo quỹ giờ bạn chia sẻ. Muốn đổi lịch ngày nào cứ nhắn trực tiếp ở đây nhé.',
      plan: L.addDays(t, 1)
    });
    S.seeded = true;
  }

  async function loadDocs() {
    try { const r = await fetch('/api/docs'); const j = await r.json(); docFiles = j.docs || []; } catch (e) { docFiles = []; }
    docFiles.forEach(function (f) {
      if (!S.docs[f.name]) {
        S.docs[f.name] = { subject: L.detectSubject(L.fold(f.name)) || 'misc', ts: f.mtime, status: 'new', summary: '', qa: [] };
      }
    });
  }

  // ===================== SOUNDCLOUD ENGINE =====================
  function normalizeSCInput(raw, mode) {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Bare username like "my_nick" or "@my_nick"
    if (!/^https?:\/\//i.test(s) && s.indexOf('soundcloud.com') < 0) {
      const handle = s.replace(/^@/, '').replace(/^\/+|\/+$/g, '').split('/')[0];
      if (!handle) return '';
      return mode === 'likes' ? 'https://soundcloud.com/' + handle + '/likes' : 'https://soundcloud.com/' + handle;
    }
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    try {
      const u = new URL(s);
      if (u.hostname.indexOf('on.soundcloud.com') >= 0 || u.hostname.indexOf('snd.sc') >= 0) return s;
      const cleanPath = u.pathname.replace(/\/+$/, '');
      const segs = cleanPath.split('/').filter(Boolean);
      // If user pasted their profile URL (1 segment) and mode is 'likes', append /likes
      if (segs.length === 1 && mode === 'likes') {
        return 'https://soundcloud.com/' + segs[0] + '/likes';
      }
      if (segs.length === 2 && segs[1] === 'likes' && mode === 'profile') {
        return 'https://soundcloud.com/' + segs[0];
      }
      return 'https://soundcloud.com' + cleanPath;
    } catch (e) {
      return s;
    }
  }

  function makeSoundCloudEmbedSrc(scUrl, autoPlay) {
    return 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(scUrl) +
      '&color=%23D9532F&auto_play=' + (autoPlay ? 'true' : 'false') + '&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false';
  }

  function scThumbHtml(thumb, small) {
    const sty = small ? ' style="width:34px;height:34px;border-radius:7px;font-size:13px"' : '';
    if (thumb) {
      return '<img class="sc-thumb"' + sty + ' loading="lazy" src="' + esc(thumb) + '" alt="" onerror="this.style.display=\'none\'">';
    }
    return '<span class="sc-thumb"' + sty + '>♫</span>';
  }

  function playCustomPlaylistTrack(plId, idx) {
    ensureSoundCloudState();
    if (plId === '__liked__') {
      const t = (S.soundcloud.liked || [])[idx];
      if (!t) return;
      scQueue = { playlistId: '__liked__', idx: idx };
      scNowSoundObj = { title: t.title, artist: t.artist || 'SoundCloud', url: t.url, thumb: t.thumb || '' };
      loadSoundCloudInput(t.url, 'direct', { keepQueue: true, saveChannel: false, thumb: t.thumb || '', title: t.title || '', autoPlay: true });
      return;
    }
    const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === plId; })[0];
    if (!pl || !pl.tracks || !pl.tracks[idx]) return;
    const t = pl.tracks[idx];
    scQueue = { playlistId: plId, idx: idx };
    scNowSoundObj = { title: t.title, artist: t.artist || 'SoundCloud', url: t.url, thumb: t.thumb || '' };
    loadSoundCloudInput(t.url, 'direct', { keepQueue: true, saveChannel: false, thumb: t.thumb || '', title: t.title || '', autoPlay: true });
  }

  function labelFromSCUrl(scUrl) {
    try {
      const u = new URL(scUrl);
      const segs = u.pathname.split('/').filter(Boolean);
      if (segs.length === 2 && segs[1] === 'likes') return '@' + segs[0] + ' · Likes';
      if (segs.length === 1) return '@' + segs[0] + ' · Profile';
      if (segs.length >= 3 && segs[1] === 'sets') return decodeURIComponent(segs[2]).replace(/-/g, ' ');
      return decodeURIComponent(segs[segs.length - 1] || 'SoundCloud').replace(/-/g, ' ');
    } catch (e) {
      return 'SoundCloud';
    }
  }

  function isPlaylistLike(scUrl) {
    try {
      const p = new URL(scUrl).pathname.replace(/\/+$/, '');
      const segs = p.split('/').filter(Boolean);
      return segs.length === 1 || segs[1] === 'likes' || segs[1] === 'sets' || segs[1] === 'tracks';
    } catch (e) {
      return true;
    }
  }

  function updateScTransportUI() {
    const playBtn = $('#scDockPlayBtn');
    const edgePlayBtn = $('#scEdgePlayBtn');
    const studioPlayBtn = $('#scStudioPlayBtn');
    const eq = $('#scDockEq');
    const edgeEq = $('#scEdgeEq');
    const trackEl = $('#scDockTrack');
    const studioNow = $('#scStudioNowPlaying');
    const iconHtml = scIsPlaying ? ICON.pause : ICON.play;
    if (playBtn) playBtn.innerHTML = iconHtml;
    if (edgePlayBtn) edgePlayBtn.innerHTML = iconHtml;
    if (studioPlayBtn) studioPlayBtn.innerHTML = iconHtml + (scIsPlaying ? ' Tạm dừng' : ' Phát');
    if (eq) eq.classList.toggle('paused', !scIsPlaying);
    if (edgeEq) edgeEq.classList.toggle('paused', !scIsPlaying);
    if (trackEl) trackEl.textContent = scNowTrack || '';
    if (studioNow) studioNow.textContent = scNowTrack || (S && S.soundcloud && S.soundcloud.activeLabel) || 'Chưa phát bài nào';
    const curObj = currentPlayingTrackObj();
    const likedNow = !!(curObj && isTrackLiked(curObj.url));
    const dockLike = $('#scDockLikeBtn');
    const heroLike = $('#scHeroLikeBtn');
    if (dockLike) {
      dockLike.textContent = likedNow ? '♥' : '♡';
      dockLike.style.color = likedNow ? '#DC2626' : '';
    }
    if (heroLike) {
      heroLike.textContent = likedNow ? '♥ Đã thích' : '♡ Thích';
    }
  }

  let scApiLoading = false;
  function bindScWidget() {
    if (!scFrame) return;
    if (!window.SC || !window.SC.Widget) {
      if (!scApiLoading) {
        scApiLoading = true;
        const s = document.createElement('script');
        s.src = 'https://w.soundcloud.com/player/api.js';
        s.async = true;
        s.onload = function () { scApiLoading = false; bindScWidget(); };
        s.onerror = function () { scApiLoading = false; };
        document.head.appendChild(s);
      }
      return;
    }
    try {
      scWidget = window.SC.Widget(scFrame);
      const applyLiveSound = function (snd) {
        if (!snd || !snd.title) return;
        const artist = (snd.user && snd.user.username) ? snd.user.username : 'SoundCloud';
        const fullTitle = snd.title + (artist ? ' — ' + artist : '');
        const prevUrl = scNowSoundObj ? scNowSoundObj.url : '';
        const newUrl = snd.permalink_url || (S && S.soundcloud && S.soundcloud.activeUrl) || '';
        const changed = (fullTitle !== scNowTrack) || (newUrl !== prevUrl);
        scNowTrack = fullTitle;
        scNowSoundObj = {
          title: snd.title,
          artist: artist,
          url: newUrl,
          thumb: (snd.artwork_url || (snd.user && snd.user.avatar_url) || '').replace('-large', '-t200x200')
        };
        updateScTransportUI();
        if (changed && tab === 'music') render();
      };
      let lastProgSync = 0;
      const refreshSound = function () {
        try {
          scWidget.getCurrentSound(applyLiveSound);
          scWidget.getCurrentSoundIndex(function (idx) {
            if (typeof idx === 'number' && idx !== scWidgetSoundIdx) {
              scWidgetSoundIdx = idx;
              if (tab === 'music' && scOpenSavedIdx >= 0) render();
            }
          });
        } catch (e) {}
      };
      const refreshPlaylistSounds = function () {
        try {
          scWidget.getSounds(function (list) {
            if (Array.isArray(list) && list.length) {
              scWidgetSounds = list.map(function (snd, idx) {
                return {
                  idx: idx,
                  title: (snd && snd.title) ? snd.title : ('Bài #' + (idx + 1)),
                  artist: (snd && snd.user && snd.user.username) ? snd.user.username : 'SoundCloud',
                  url: (snd && snd.permalink_url) ? snd.permalink_url : '',
                  thumb: (snd && (snd.artwork_url || (snd.user && snd.user.avatar_url)) || '').replace('-large', '-t200x200')
                };
              });
              if (tab === 'music' && scOpenSavedIdx >= 0) render();
            }
          });
        } catch (e) {}
      };
      scWidget.bind(window.SC.Widget.Events.READY, function () {
        refreshSound();
        refreshPlaylistSounds();
        updateScTransportUI();
      });
      scWidget.bind(window.SC.Widget.Events.PLAY, function () {
        scIsPlaying = true;
        refreshSound();
        if (!scWidgetSounds.length) refreshPlaylistSounds();
        updateScTransportUI();
      });
      scWidget.bind(window.SC.Widget.Events.PLAY_PROGRESS, function () {
        const now = Date.now();
        if (now - lastProgSync > 2500) {
          lastProgSync = now;
          refreshSound();
        }
      });
      scWidget.bind(window.SC.Widget.Events.PAUSE, function () {
        scIsPlaying = false;
        updateScTransportUI();
      });
      scWidget.bind(window.SC.Widget.Events.FINISH, function () {
        scIsPlaying = false;
        updateScTransportUI();
        if (scQueue && scQueue.playlistId === '__liked__') {
          const liked = (S && S.soundcloud && S.soundcloud.liked) || [];
          if (scQueue.idx + 1 < liked.length) playCustomPlaylistTrack('__liked__', scQueue.idx + 1);
        } else if (scQueue && scQueue.playlistId) {
          const pl = (S && S.soundcloud && S.soundcloud.playlists || []).filter(function (p) { return p.id === scQueue.playlistId; })[0];
          if (pl && pl.tracks && scQueue.idx + 1 < pl.tracks.length) {
            playCustomPlaylistTrack(pl.id, scQueue.idx + 1);
          }
        }
      });
    } catch (e) {}
  }

  function syncSoundCloudHost() {
    ensureSoundCloudState();
    const activeUrl = S.soundcloud.activeUrl;
    const activeEmbedSrc = S.soundcloud.activeEmbedSrc;
    const dock = $('#scDock');
    const dockBody = $('#scDockBody');
    const dockLabel = $('#scDockLabel');
    const sizeBtn = $('#scDockSizeBtn');

    if (!activeUrl || scError) {
      if (scFrame && scFrame.parentNode) scFrame.parentNode.removeChild(scFrame);
      scFrame = null;
      scWidget = null;
      scLoadedSrc = '';
      scIsPlaying = false;
      scNowTrack = '';
      if (dock) dock.classList.add('hidden');
      updateScTransportUI();
      return;
    }

    const wantSrc = activeEmbedSrc || makeSoundCloudEmbedSrc(activeUrl);
    // CRITICAL: Chỉ tạo mới iframe khi ĐỔI BÀI/PLAYLIST (KHÔNG bao giờ đụng khi chuyển tab!) để SoundCloud Widget API luôn đồng bộ đúng bài đang phát!
    if (!scFrame || scLoadedSrc !== wantSrc) {
      scFrame = document.createElement('iframe');
      scFrame.allow = 'autoplay; encrypted-media';
      scFrame.scrolling = 'no';
      scFrame.frameBorder = 'no';
      scFrame.title = 'SoundCloud Player';
      scFrame.src = wantSrc;
      dockBody.innerHTML = '';
      dockBody.appendChild(scFrame);
      scLoadedSrc = wantSrc;
      scWidget = null;
      scIsPlaying = false;
      scNowTrack = S.soundcloud.activeLabel || labelFromSCUrl(activeUrl);
      scNowSoundObj = null;
      scWidgetSounds = [];
      scWidgetSoundIdx = -1;
      bindScWidget();
      updateScTransportUI();
    }

    dockLabel.textContent = S.soundcloud.activeLabel || labelFromSCUrl(activeUrl);
    const isEdge = scDockSize === 'edge';
    const edgeTab = $('#scEdgeTab');
    const dockBar = $('#scDockBar');
    if (edgeTab) edgeTab.classList.toggle('hidden', !isEdge);
    if (dockBar) dockBar.classList.toggle('hidden', isEdge);
    dock.classList.toggle('edge-minimized', isEdge);

    const h = scDockSize === 'expanded' ? (isPlaylistLike(activeUrl) ? 360 : 180) : ((scDockSize === 'collapsed' || isEdge) ? 0 : 155);
    dock.classList.toggle('expanded', scDockSize === 'expanded');
    dockBody.classList.toggle('collapsed', scDockSize === 'collapsed' || isEdge);
    if (scDockSize !== 'collapsed' && !isEdge) {
      scFrame.style.height = h + 'px';
      dockBody.style.height = h + 'px';
    }
    if (sizeBtn) {
      sizeBtn.title = scDockSize === 'collapsed' ? 'Mở trình phát' : (scDockSize === 'medium' ? 'Mở rộng playlist' : 'Thu gọn 1 dòng');
      sizeBtn.innerHTML = scDockSize === 'collapsed'
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>'
        : (scDockSize === 'medium'
          ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>'
          : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>');
    }
    const sp = $('#scDockSearchPanel');
    const sb = $('#scDockSearchBtn');
    if (sp) sp.classList.toggle('hidden', isEdge || !scDockSearchOpen);
    if (sb) sb.classList.toggle('active', !isEdge && scDockSearchOpen);
    dock.classList.remove('hidden');
    updateScTransportUI();
  }

  function renderDockSearchResults() {
    const el = $('#scDockSearchResults');
    if (!el) return;
    if (!scDockResults.length) { el.innerHTML = ''; return; }
    el.innerHTML = scDockResults.map(function (item, i) {
      return '<div class="sc-res-item">' +
        scThumbHtml(item.thumb, true) +
        '<div class="sc-res-main" style="cursor:pointer" data-act="scPlayDockRes" data-idx="' + i + '">' +
          '<div class="sc-res-title">' + esc(item.title) + '</div>' +
          '<div class="sc-res-sub">' + esc(item.artist) + ' · ' + (item.kind === 'playlist' ? 'Playlist' : 'Bài hát') + '</div>' +
        '</div>' +
        '<button type="button" class="btn sm primary" data-act="scPlayDockRes" data-idx="' + i + '">' + ICON.play + '</button>' +
      '</div>';
    }).join('');
  }

  function renderScNatureShowcase() {
    const p = SC_NATURE_PHOTOS[scNatureIdx % SC_NATURE_PHOTOS.length];
    return '<div class="sc-nature-card" data-act="scNextNature" title="Chạm vào ảnh để đổi sang ảnh thiên nhiên 4K ngẫu nhiên khác">' +
      '<img src="' + esc(p.url) + '" alt="' + esc(p.label) + '" loading="eager" />' +
      '<div class="sc-nature-cap">' +
        '<span>🌿 ' + esc(p.label) + '</span>' +
        '<span style="opacity:.88">↻ Chạm để đổi ảnh 4K</span>' +
      '</div>' +
    '</div>';
  }

  function renderScSearchResultItem(item, idx) {
    const isPl = item.kind === 'playlist';
    const liked = !isPl && isTrackLiked(item.url);
    return '<div class="sc-res-item">' +
      scThumbHtml(item.thumb, false) +
      '<div class="sc-res-main" style="cursor:pointer" data-act="scPlayFocusRes" data-idx="' + idx + '">' +
        '<div class="sc-res-title">' + esc(item.title) + '</div>' +
        '<div class="sc-res-sub">' + esc(item.artist) + ' · ' + (isPl ? 'Playlist' : 'Bài hát') + '</div>' +
      '</div>' +
      '<button type="button" class="btn sm primary" data-act="scPlayFocusRes" data-idx="' + idx + '" title="Phát ngay">' + ICON.play + '</button>' +
      (isPl
        ? '<button type="button" class="btn sm accent" data-act="scSaveFocusRes" data-idx="' + idx + '" title="Lưu playlist này vào mục Playlist">Lưu playlist</button>'
        : '<button type="button" class="btn sm ghost sc-like-btn ' + (liked ? 'liked' : '') + '" data-act="scToggleLikeSearch" data-idx="' + idx + '" title="' + (liked ? 'Bỏ thích' : 'Thêm vào Yêu thích') + '">' + (liked ? '♥' : '♡') + '</button>' +
          '<button type="button" class="btn sm" data-act="scOpenAddToPlModal" data-idx="' + idx + '" title="Thêm vào Playlist">+ Playlist</button>' +
          '<button type="button" class="btn sm ghost" data-act="scAddSearchToAlarm" data-idx="' + idx + '" title="Thêm vào nhạc báo thức">⏰</button>') +
    '</div>';
  }

  function renderFocusSearchResultsInPlace() {
    const box = $('#scFocusSearchResults');
    if (!box) return;
    if (scSearching) {
      box.innerHTML = '<div class="small muted" style="padding:12px 2px">Đang tìm kiếm trên SoundCloud...</div>';
      return;
    }
    if (!scSearchResults.length) {
      box.innerHTML = scSearchQuery.length >= 2
        ? '<div class="small muted" style="padding:12px 2px">Không tìm thấy bài hát phù hợp. Thử từ khóa khác nhé.</div>'
        : renderScNatureShowcase();
      return;
    }
    box.innerHTML = '<div class="sc-search-results" style="max-height:460px">' + scSearchResults.map(renderScSearchResultItem).join('') + '</div>';
  }

  function openAddToPlaylistModal(idx) {
    ensureSoundCloudState();
    const item = scSearchResults[idx];
    if (!item) return;
    const pls = S.soundcloud.playlists || [];
    openModal(
      '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Thêm vào Playlist</div><h2 style="margin:0;font-size:17px">' + esc(item.title) + '</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      (pls.length ? '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:14px">' + pls.map(function (pl) {
        const exists = (pl.tracks || []).some(function (t) { return t.url === item.url; });
        return '<button type="button" class="note-act-item" data-act="scAddTrackToPl" data-pl="' + esc(pl.id) + '" data-idx="' + idx + '">' +
          '<span>🎵</span><span style="flex:1;text-align:left"><b>' + esc(pl.name) + '</b> <span class="small muted">(' + (pl.tracks ? pl.tracks.length : 0) + ' bài)</span></span>' +
          (exists ? '<span class="small" style="color:var(--ok);font-weight:700">Đã có ✓</span>' : '<span class="small" style="color:var(--accent);font-weight:700">+ Thêm</span>') +
        '</button>';
      }).join('') + '</div>' : '<div class="small muted" style="margin-bottom:12px">Bạn chưa có playlist nào. Tạo nhanh bên dưới nhé!</div>') +
      '<div class="row">' +
        '<input type="text" id="scNewPlQuickName" placeholder="Hoặc tạo playlist mới (VD: Nhạc Tập Gym, Cày Đêm...)" />' +
        '<button type="button" class="btn primary" data-act="scCreatePlAndAdd" data-idx="' + idx + '" style="white-space:nowrap">+ Tạo &amp; Thêm</button>' +
      '</div>'
    );
  }

  async function runSoundCloudSearch(query, kind, target) {
    query = String(query || '').trim();
    if (!query) {
      if (target === 'dock') { scDockResults = []; renderDockSearchResults(); }
      else { scSearchResults = []; scSearchQuery = ''; renderFocusSearchResultsInPlace(); }
      return;
    }
    if (!serverOK) { toast('Cần chạy server để tìm nhạc SoundCloud'); return; }
    if (target === 'dock') {
      const el = $('#scDockSearchResults');
      if (el) el.innerHTML = '<div class="small muted" style="padding:6px 2px">Đang tìm trên SoundCloud...</div>';
    } else {
      scSearchQuery = query;
      scSearchType = kind;
      scSearching = true;
      renderFocusSearchResultsInPlace();
    }
    try {
      const r = await fetch('/api/sc-search?q=' + encodeURIComponent(query) + '&type=' + encodeURIComponent(kind || 'tracks'));
      const j = await r.json();
      const items = j.items || [];
      if (target === 'dock') {
        scDockResults = items;
        if (!items.length) {
          const el = $('#scDockSearchResults');
          if (el) el.innerHTML = '<div class="small muted" style="padding:6px 2px">Không tìm thấy kết quả phù hợp.</div>';
        } else {
          renderDockSearchResults();
        }
      } else {
        scSearching = false;
        scSearchResults = items;
        renderFocusSearchResultsInPlace();
      }
    } catch (e) {
      if (target !== 'dock') { scSearching = false; renderFocusSearchResultsInPlace(); }
      toast('Lỗi tìm kiếm SoundCloud');
    }
  }

  async function loadSoundCloudInput(raw, forcedMode, opts) {
    ensureSoundCloudState();
    opts = opts || {};
    if (!opts.keepQueue) scQueue = { playlistId: null, idx: -1 };
    scError = null;
    const trimmed = String(raw || '').trim();
    if (!trimmed) { toast('Nhập username hoặc dán link SoundCloud trước nhé'); return; }

    // Nếu user dán trực tiếp mã <iframe> từ nút Share → Embed của SoundCloud
    const isIframePaste = trimmed.indexOf('<iframe') >= 0 && trimmed.indexOf('w.soundcloud.com/player') >= 0;
    const mode = forcedMode || S.soundcloud.mode || 'direct';
    let url = isIframePaste ? trimmed : normalizeSCInput(trimmed, mode);
    let embedSrc = '';
    let label = opts.title || (isIframePaste ? 'SoundCloud Embed' : labelFromSCUrl(url));
    let thumb = opts.thumb || '';

    // Kiểm tra ngay nếu user dán link riêng tư /you/
    if (!isIframePaste && /soundcloud\.com\/(you(\/|$)|discover|feed|stream)/i.test(url)) {
      scError = { reason: 'private_you_url', url: url };
      S.soundcloud.activeUrl = '';
      S.soundcloud.activeEmbedSrc = '';
      render();
      return;
    }

    if (serverOK) {
      try {
        const r = await fetch('/api/sc-resolve?url=' + encodeURIComponent(url));
        if (r.ok) {
          const j = await r.json();
          if (!j.valid) {
            scError = { reason: j.reason || 'invalid', url: j.url || url, message: j.error || 'Link SoundCloud này không hợp lệ hoặc đang ở chế độ Private.' };
            S.soundcloud.activeUrl = '';
            S.soundcloud.activeEmbedSrc = '';
            render();
            return;
          }
          if (j.url) url = j.url;
          if (j.embedSrc) embedSrc = j.embedSrc;
          if (j.title) label = j.title;
          if (j.thumb) thumb = j.thumb;
        }
      } catch (e) {}
    }

    if (opts.autoPlay) {
      embedSrc = embedSrc ? embedSrc.replace(/auto_play=false/i, 'auto_play=true') : makeSoundCloudEmbedSrc(url, true);
    }

    S.soundcloud.activeUrl = url;
    S.soundcloud.activeEmbedSrc = embedSrc;
    S.soundcloud.activeLabel = label;
    if (!isIframePaste && opts.saveChannel !== false) {
      const existing = S.soundcloud.saved.filter(function (x) { return x.url === url; })[0];
      if (!existing) {
        S.soundcloud.saved.unshift({ label: label, url: url, embedSrc: embedSrc, thumb: thumb });
        if (S.soundcloud.saved.length > 16) S.soundcloud.saved = S.soundcloud.saved.slice(0, 16);
      } else if (thumb && !existing.thumb) {
        existing.thumb = thumb;
      }
    }
    save();
    render();
    toast('♫ Đang mở: ' + label);
  }

  // ===================== OUTBOX (Antigravity gửi lệnh) =====================
  async function applyOutbox() {
    let j;
    try { const r = await fetch('/api/outbox'); j = await r.json(); } catch (e) { return; }
    const ops = (j.ops || []).filter(function (o) { return o.id && S.applied.indexOf(o.id) < 0; });
    if (!ops.length) return;
    ops.forEach(function (o) {
      try { applyOp(o); } catch (e) { console.error(e); }
      S.applied.push(o.id);
      (o.resolves || []).forEach(function (id) { S.inbox.forEach(function (x) { if (x.id === id) x.status = 'done'; }); });
    });
    save();
    render();
    toast('Antigravity vừa cập nhật ' + ops.length + ' mục');
  }
  function applyOp(o) {
    if (o.type === 'chat') S.chat.push({ id: L.uid('m'), role: 'ai', ts: Date.now(), text: o.text, plan: o.plan || undefined });
    else if (o.type === 'addTopics') {
      S.topics[o.subject] = S.topics[o.subject] || [];
      const arr = S.topics[o.subject];
      (o.topics || []).forEach(function (t) {
        const id = o.subject + '-' + L.uid('n');
        const item = { id: id, name: t.name, est: t.est || 90, spent: 0, done: false, tag: t.tag || '' };
        if (typeof o.at === 'number') arr.splice(o.at, 0, item); else arr.push(item);
      });
    } else if (o.type === 'removeTopics') {
      S.topics[o.subject] = (S.topics[o.subject] || []).filter(function (t) { return (o.names || []).indexOf(t.name) < 0 && (o.ids || []).indexOf(t.id) < 0; });
    } else if (o.type === 'setDocInfo') {
      const d = S.docs[o.doc] || (S.docs[o.doc] = { qa: [], ts: Date.now() });
      if (o.subject) d.subject = o.subject;
      if (o.summary) d.summary = o.summary;
      d.status = 'added';
    } else if (o.type === 'docAnswer') {
      const d = S.docs[o.doc];
      if (d) { (d.qa || []).forEach(function (q) { if (q.id === o.qid) q.a = o.text; }); }
    } else if (o.type === 'setPlan') {
      const tasks = (o.tasks || []).map(function (t) {
        const p = function (x) { if (typeof x === 'number') return x; const m = String(x).split(':'); return (+m[0]) * 60 + (+m[1] || 0); };
        const s = p(t.start), e = p(t.end);
        return { id: L.uid('t'), subject: t.subject, topic: t.topic || null, title: t.title, start: s, end: e, mins: e - s, done: false, logged: 0, credited: 0 };
      });
      S.plans[o.date] = { windows: [], tasks: tasks, note: o.note || '', carry: [] };
    } else if (o.type === 'setTopicDone') {
      (o.ids || []).forEach(function (id) { const t = L.findTopic(S, id); if (t) L.setTopicDone(S, t, true); });
    }
  }

  // ===================== TIỆN ÍCH UI =====================
  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }
  function openModal(html) {
    $('#overlay').innerHTML = '<div class="modal-bg" data-act="closeModal"><div class="modal">' + html + '</div></div>';
  }
  function closeModal() { $('#overlay').innerHTML = ''; }

  function donut(parts, size, th, total, centerHtml) {
    const r = (size - th) / 2, c = 2 * Math.PI * r, cx = size / 2;
    const tot = total || parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
    let off = 0;
    let out = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="#EFECE4" stroke-width="' + th + '"/>';
    parts.forEach(function (p) {
      const len = Math.max(0, c * p.v / tot);
      if (len <= 0) return;
      out += '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="' + th + '" stroke-linecap="butt" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>';
      off += len;
    });
    out += centerHtml + '</svg>';
    return out;
  }

  function stackedBars(days) {
    const W = 680, H = 220, left = 34, bottom = 28, top = 12;
    const maxH = Math.max(8, Math.ceil(Math.max.apply(null, days.map(function (d) { return d.total / 60; }))));
    const ph = H - bottom - top;
    const bw = (W - left) / days.length;
    const y = function (h) { return top + ph - ph * h / maxH; };
    let g = '';
    for (let h = 0; h <= maxH; h += 2) {
      g += '<line x1="' + left + '" x2="' + W + '" y1="' + y(h) + '" y2="' + y(h) + '" stroke="#E3DDD1"/><text x="' + (left - 6) + '" y="' + (y(h) + 4) + '" font-size="11" text-anchor="end" fill="#848076">' + h + 'h</text>';
    }
    g += '<line x1="' + left + '" x2="' + W + '" y1="' + y(7.5) + '" y2="' + y(7.5) + '" stroke="#1F7A5A" stroke-dasharray="5 4"/>';
    days.forEach(function (d, i) {
      const x = left + i * bw + bw * 0.22, w = bw * 0.56;
      let acc = 0;
      L.SUBJECTS.forEach(function (s) {
        const m = d.by[s.id] || 0;
        if (!m) return;
        const h0 = acc / 60, h1 = (acc + m) / 60;
        g += '<rect x="' + x + '" y="' + y(h1) + '" width="' + w + '" height="' + (y(h0) - y(h1)) + '" fill="' + s.color + '" rx="2"><title>' + s.short + ': ' + L.fmtMin(m) + '</title></rect>';
        acc += m;
      });
      const isT = d.date === today();
      g += '<text x="' + (x + w / 2) + '" y="' + (H - 9) + '" font-size="11" text-anchor="middle" fill="' + (isT ? '#D9532F' : '#848076') + '" font-weight="' + (isT ? 600 : 400) + '">' + d.date.slice(8, 10) + '/' + d.date.slice(5, 7) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto">' + g + '</svg>';
  }

  // ===================== RENDER =====================
  function render() {
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
      if (b.dataset.tab === 'chat') {
        const n = S.inbox.filter(function (x) { return x.status === 'pending'; }).length;
        const old = b.querySelector('.badge');
        if (old) old.remove();
        if (n) {
          const sp = document.createElement('span');
          sp.className = 'badge'; sp.textContent = n;
          b.appendChild(sp);
        }
      }
    });
    const v = $('#view');
    if (tab === 'home') v.innerHTML = viewHome();
    else if (tab === 'chat') { v.innerHTML = viewChat(); scrollChat(); }
    else if (tab === 'docs') v.innerHTML = viewDocs();
    else if (tab === 'exams') v.innerHTML = viewExams();
    else if (tab === 'focus') { v.innerHTML = viewFocus(); tick(true); }
    else if (tab === 'music') { v.innerHTML = viewMusic(); }
    else if (tab === 'notes') { v.innerHTML = viewNotes(); }
    else if (tab === 'gym') { v.innerHTML = viewGym(); }
    // Sync Android bottom navigation active state
    const extraTabs = ['exams', 'gym', 'music', 'docs'];
    document.querySelectorAll('[data-mtab]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mtab === tab);
    });
    const moreBtn = $('#mnavMoreBtn');
    if (moreBtn) moreBtn.classList.toggle('active', extraTabs.indexOf(tab) >= 0);
    syncSoundCloudHost();
  }

  // ---------- TAB ĐỀ THI (NGÂN HÀNG ĐỀ THẬT · THI THỬ · LUYỆN TRỘN · FLASHCARD) ----------
  const EXAM_EXPORT_SNIPPET = "(async()=>{const PIN={51:'signal',32:'oop',22:'ca',40:'algo'};const cr=await fetch('/api/courses').then(r=>r.json());const list=Array.isArray(cr)?cr:(cr.items||cr.courses||cr.data||[]);console.log('Tìm thấy '+list.length+' môn trên Đề Cũ! Đang kéo toàn bộ đề & câu hỏi...');const out={courses:{}};let done=0,totalQ=0;async function pullOne(c){const cid=c.id;const code=String(c.code||'').trim();const name=String(c.name||c.title||('Môn '+cid)).trim();const sid=PIN[cid]||('c_'+(code?code.toLowerCase().replace(/[^a-z0-9]/g,''):cid));const dr=await fetch('/api/documents?course_id='+cid).then(r=>r.json()).catch(()=>[]);const docs=(Array.isArray(dr)?dr:(dr.items||dr.documents||[])).map(d=>({id:d.id,title:d.title||d.name||('Đề '+d.id),semester:d.semester||'',exam_type:d.exam_type||'',question_count:d.question_count||0}));let qs=[],off=0;while(true){const qr=await fetch('/api/questions?course_id='+cid+'&offset='+off+'&limit=100').then(r=>r.json()).catch(()=>({items:[]}));const items=Array.isArray(qr)?qr:(qr.items||qr.questions||[]);qs.push(...items.map(q=>({id:q.id,document_id:q.document_id,number:q.number,label:q.label||('Câu '+(q.number||'')),qtype:q.qtype||'',stem_md:q.stem_md||'',parts:q.parts||null,options:q.options||null,correct_option_ids:q.correct_option_ids||[],answer_md:q.answer_md||'',topics:q.topics||[]})));if(items.length<100)break;off+=100;}done++;if(qs.length||docs.length){out.courses[sid]={name,short:name.length>26?(name.slice(0,24).trim()+'…'):name,code,docs,questions:qs};totalQ+=qs.length;}console.log('['+done+'/'+list.length+'] '+name+(code?' ('+code+')':'')+': '+qs.length+' câu');}for(let i=0;i<list.length;i+=4){await Promise.all(list.slice(i,i+4).map(pullOne));}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='hieusy_exams_all_courses.json';a.click();console.log('✓ XONG! Đã tải '+Object.keys(out.courses).length+' môn ('+totalQ+' câu) vào hieusy_exams_all_courses.json');})();";

  function examCourseName(sid) {
    if (SUBJ[sid] && SUBJ[sid].name) return SUBJ[sid].name;
    const m = (examMeta && examMeta.courses && examMeta.courses[sid]) || null;
    if (m && m.name) return m.name + (m.code ? ' (' + m.code + ')' : '');
    return sid || 'Môn học';
  }

  function examCourseShort(sid) {
    if (SUBJ[sid] && SUBJ[sid].short) return SUBJ[sid].short;
    const m = (examMeta && examMeta.courses && examMeta.courses[sid]) || null;
    if (m && (m.short || m.name)) return m.short || m.name;
    return sid || 'Môn';
  }

  async function ensureExamDataLoaded(sid) {
    if (!serverOK) return;
    if (!examMetaLoaded) {
      examLoadingCourse = true;
      try {
        const r = await fetch('/api/exams-meta');
        if (r.ok) {
          const j = await r.json();
          if (j.meta) examMeta = j.meta;
          if (j.progress) examProgress = j.progress;
          examMetaLoaded = true;
        }
      } catch (e) {}
    }
    const targetSid = sid || examSubj;
    if (targetSid && !examCourseCache[targetSid]) {
      examLoadingCourse = true;
      render();
      try {
        const r = await fetch('/api/exams-course?sid=' + encodeURIComponent(targetSid));
        if (r.ok) {
          const j = await r.json();
          examCourseCache[targetSid] = { docs: j.docs || [], questions: j.questions || [] };
        }
      } catch (e) {}
    }
    examLoadingCourse = false;
    if (tab === 'exams') render();
  }

  function saveExamProgressNow() {
    if (!serverOK) return;
    fetch('/api/exams-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(examProgress)
    }).catch(function () {});
  }

  async function importExamJsonFile(file) {
    if (!file) return;
    try {
      toast('Đang đọc file ' + file.name + '...');
      const text = await file.text();
      const parsed = JSON.parse(text);
      const courses = (parsed && parsed.courses) ? parsed.courses : {};
      const keys = Object.keys(courses);
      if (!keys.length) { toast('File JSON không đúng định dạng đề thi!'); return; }
      let totalQ = 0;
      let okCount = 0;
      const progEl = $('#examImportProgress');
      for (let i = 0; i < keys.length; i++) {
        const sid = keys[i];
        const c = courses[sid] || {};
        const qs = Array.isArray(c.questions) ? c.questions : [];
        const ds = Array.isArray(c.docs) ? c.docs : [];
        const label = c.short || c.name || (SUBJ[sid] ? SUBJ[sid].short : sid);
        const msg = 'Đang nạp (' + (i + 1) + '/' + keys.length + '): ' + label + ' (' + qs.length + ' câu)...';
        if (progEl) progEl.textContent = msg;
        else if (i === 0 || (i + 1) % 5 === 0 || i === keys.length - 1) toast(msg);
        const r = await fetch('/api/exams-import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sid: sid,
            name: c.name || (SUBJ[sid] ? SUBJ[sid].name : sid),
            short: c.short || (SUBJ[sid] ? SUBJ[sid].short : label),
            code: c.code || '',
            docs: ds,
            questions: qs
          })
        });
        if (!r.ok) throw new Error('Lỗi lưu môn ' + label);
        examCourseCache[sid] = { docs: ds, questions: qs };
        totalQ += qs.length;
        okCount++;
      }
      examMetaLoaded = false;
      await ensureExamDataLoaded(examSubj);
      closeModal();
      toast('✓ Đã nạp thành công ' + okCount + ' môn (' + totalQ + ' câu hỏi) lên Cloud!');
    } catch (e) {
      toast('Lỗi nhập file đề: ' + (e.message || 'File không hợp lệ'));
    }
  }

  function openExamImportModal() {
    openModal(
      '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Đồng bộ trọn bộ ngân hàng đề thi vào Cloud</div><h2 style="margin:0;font-size:18px">Nhập TẤT CẢ các môn từ dodangchien.id.vn</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="small" style="line-height:1.65;margin-bottom:12px">' +
        '<b>Bước 1:</b> Mở tab <b>dodangchien.id.vn</b> (đang đăng nhập sẵn trên Chrome) → bấm <b>F12</b> → chọn tab <b>Console</b>.<br>' +
        '<b>Bước 2:</b> Bấm <b>Copy lệnh kéo TẤT CẢ các môn</b> bên dưới → dán vào Console → bấm <b>Enter</b> (chờ ~10–15 giây nó tự kéo toàn bộ ~50 môn và tải file <code>hieusy_exams_all_courses.json</code> về máy).<br>' +
        '<b>Bước 3:</b> Bấm <b>Chọn file .json</b> bên dưới để nạp toàn bộ lên Cloud (đồng bộ Laptop ↔ Honor, tự chia gọn thanh môn học có nút ẩn/hiện!).' +
      '</div>' +
      '<div id="examImportProgress" class="small" style="color:var(--accent-hover);font-weight:700;margin-bottom:10px"></div>' +
      '<div class="row wrap" style="gap:8px">' +
        '<button type="button" class="btn accent" data-act="examCopySnippet">📋 Copy lệnh kéo TẤT CẢ các môn</button>' +
        '<button type="button" class="btn primary" data-act="examPickJson">📥 Chọn file hieusy_exams_all_courses.json</button>' +
        '<input type="file" id="examJsonIn" accept=".json,application/json" style="display:none" />' +
      '</div>'
    );
  }

  function isMcqQuestion(q) {
    return q && Array.isArray(q.options) && q.options.length >= 2;
  }

  function openExamPrintModal(ctx) {
    if (!ctx || !Array.isArray(ctx.questions) || !ctx.questions.length) {
      toast('Không có câu hỏi nào để in!');
      return;
    }
    examPrintCtx = ctx;
    const subjName = examCourseName(ctx.sid);
    openModal(
      '<div class="row" style="margin-bottom:12px">' +
        '<div><div class="kicker">Bản in A4 · Xuất file PDF sắc nét</div><h2 style="margin:2px 0 0;font-size:18px">🖨️ ' + esc(ctx.title || 'Đề thi') + '</h2></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm" data-act="closeModal">Đóng</button>' +
      '</div>' +
      '<div class="small muted" style="margin-bottom:12px">Môn: <b>' + esc(subjName) + '</b> · Tổng cộng <b>' + ctx.questions.length + ' câu hỏi</b> (giữ nguyên toàn bộ công thức toán LaTeX &amp; code).</div>' +
      '<div style="display:grid;gap:10px;margin-bottom:14px">' +
        '<div>' +
          '<label class="kicker" style="display:block;margin-bottom:5px">1. Kiểu bản in</label>' +
          '<select id="examPrintModeIn">' +
            '<option value="key_end" selected>📑 Đề thi trắng + Đáp án &amp; Lời giải ở trang cuối (Khuyên dùng)</option>' +
            '<option value="blank">📄 Chỉ in Đề thi trắng (tự làm trên giấy, không kèm đáp án)</option>' +
            '<option value="inline">📖 Bản ôn tập (hiện Đáp án &amp; Lời giải ngay dưới mỗi câu)</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label class="kicker" style="display:block;margin-bottom:5px">2. Bố cục trang A4</label>' +
          '<select id="examPrintColsIn">' +
            '<option value="1" selected>1 cột rộng rãi (dễ nhìn công thức &amp; viết nháp)</option>' +
            '<option value="2">2 cột gọn gàng (tiết kiệm giấy khi in nhiều câu)</option>' +
          '</select>' +
        '</div>' +
        '<label class="row" style="gap:8px;cursor:pointer;font-size:13.5px">' +
          '<input type="checkbox" id="examPrintHeaderIn" checked style="width:auto" />' +
          '<span>Hiện khung Họ tên · MSSV · Điểm ở đầu tờ đề</span>' +
        '</label>' +
      '</div>' +
      '<div class="small muted" style="background:var(--surface-2);padding:9px 11px;border-radius:10px;margin-bottom:14px;line-height:1.5">' +
        '💡 <b>Mẹo lưu PDF:</b> Khi hộp thoại in hiện ra, ở mục <b>Đích (Destination)</b> chọn <b>Lưu dưới dạng PDF (Save as PDF)</b> là có ngay file PDF cực nét để mang đi in hoặc đọc trên iPad/điện thoại!' +
      '</div>' +
      '<div class="row wrap" style="gap:8px;justify-content:flex-end">' +
        '<button type="button" class="btn sm" data-act="closeModal">Hủy</button>' +
        '<button type="button" class="btn primary" data-act="examDoPrint">🖨️ Mở Bản In / Lưu PDF</button>' +
      '</div>'
    );
  }

  function buildExamPrintHtml(ctx, opts) {
    opts = opts || {};
    const mode = opts.mode || 'key_end'; // 'blank' | 'key_end' | 'inline'
    const cols = opts.cols === 2 ? 2 : 1;
    const showHeaderBox = opts.showHeaderBox !== false;
    const subjName = examCourseName(ctx.sid);
    const title = ctx.title || ('Đề ôn tập ' + subjName);
    const qs = ctx.questions || [];

    const qBlocks = qs.map(function (q, idx) {
      const isMcq = isMcqQuestion(q);
      const correctIds = Array.isArray(q.correct_option_ids) ? q.correct_option_ids.map(String) : [];
      let partsHtml = '';
      if (Array.isArray(q.parts) && q.parts.length) {
        partsHtml = '<div class="p-parts">' + q.parts.map(function (pt) {
          return '<div class="p-part">' + md(typeof pt === 'string' ? pt : ((pt.label ? '**' + pt.label + '** ' : '') + (pt.text || pt.stem_md || ''))) + '</div>';
        }).join('') + '</div>';
      }
      let optsHtml = '';
      if (isMcq) {
        optsHtml = '<div class="p-opts">' + q.options.map(function (o, oi) {
          const oid = String(o.id != null ? o.id : (o.label || oi));
          const label = o.label || String.fromCharCode(65 + oi);
          const text = o.text_md || o.text || o.content || '';
          const isRight = mode === 'inline' && correctIds.indexOf(oid) >= 0;
          return '<div class="p-opt' + (isRight ? ' right' : '') + '">' +
            '<span class="p-opt-lbl">' + esc(label) + '.</span>' +
            '<span class="p-opt-txt">' + mdInline(text) + '</span>' +
            (isRight ? '<span class="p-tick">✓</span>' : '') +
          '</div>';
        }).join('') + '</div>';
      }
      let inlineAns = '';
      if (mode === 'inline') {
        const rightLabels = isMcq
          ? q.options.map(function (o, oi) {
              const oid = String(o.id != null ? o.id : (o.label || oi));
              return correctIds.indexOf(oid) >= 0 ? (o.label || String.fromCharCode(65 + oi)) : null;
            }).filter(Boolean)
          : [];
        if (rightLabels.length || q.answer_md) {
          inlineAns = '<div class="p-ans">' +
            '<div class="p-ans-title">Đáp án' + (rightLabels.length ? ': ' + esc(rightLabels.join(', ')) : '') + '</div>' +
            (q.answer_md ? '<div class="p-ans-body">' + md(q.answer_md) + '</div>' : '') +
          '</div>';
        }
      }
      return '<article class="p-q">' +
        '<div class="p-q-head"><span class="p-q-num">' + esc(q.label || ('Câu ' + (idx + 1))) + '</span>' +
          '<span class="p-q-type">' + esc(isMcq ? 'Trắc nghiệm' : (q.qtype || 'Tự luận')) + '</span></div>' +
        '<div class="p-stem">' + md(q.stem_md || '') + '</div>' +
        partsHtml + optsHtml + inlineAns +
      '</article>';
    }).join('');

    let keySection = '';
    if (mode === 'key_end') {
      const mcqRows = [];
      const detailRows = [];
      qs.forEach(function (q, idx) {
        const qLabel = q.label || ('Câu ' + (idx + 1));
        const isMcq = isMcqQuestion(q);
        const correctIds = Array.isArray(q.correct_option_ids) ? q.correct_option_ids.map(String) : [];
        let ansLetter = '';
        if (isMcq) {
          ansLetter = q.options.map(function (o, oi) {
            const oid = String(o.id != null ? o.id : (o.label || oi));
            return correctIds.indexOf(oid) >= 0 ? (o.label || String.fromCharCode(65 + oi)) : null;
          }).filter(Boolean).join(', ');
          mcqRows.push('<div class="p-key-cell"><b>' + esc(qLabel) + '</b><span>' + esc(ansLetter || '—') + '</span></div>');
        }
        if (q.answer_md) {
          detailRows.push('<div class="p-sol-item"><b>' + esc(qLabel) + (ansLetter ? ' (' + esc(ansLetter) + ')' : '') + ':</b> ' + md(q.answer_md) + '</div>');
        }
      });
      keySection = '<section class="p-key-page">' +
        '<h2 class="p-key-h">ĐÁP ÁN &amp; LỜI GIẢI THAM KHẢO — ' + esc(title) + '</h2>' +
        (mcqRows.length ? '<div class="p-key-grid">' + mcqRows.join('') + '</div>' : '') +
        (detailRows.length ? '<div class="p-sol-list">' + detailRows.join('') + '</div>' : '<div class="p-muted">Bộ đề này chưa có lời giải chi tiết bằng chữ.</div>') +
      '</section>';
    }

    const headerBoxHtml = showHeaderBox
      ? '<div class="p-student-box"><span>Họ và tên: ..................................................</span><span>MSSV: ............................</span><span>Điểm: ........ / 10</span></div>'
      : '';

    return '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" />' +
      '<title>' + esc(title) + ' — Bản in Study Studio</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;600&display=swap" />' +
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />' +
      '<style>' +
        '@page{size:A4;margin:13mm 14mm}' +
        '*{box-sizing:border-box}' +
        'body{margin:0;background:#F3F4F6;color:#111827;font:13px/1.55 "Be Vietnam Pro",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
        '.p-bar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;padding:10px 18px;background:#991B1B;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)}' +
        '.p-bar b{font-size:14px}.p-bar .sp{flex:1}' +
        '.p-btn{border:none;border-radius:8px;padding:7px 14px;font:600 13px "Be Vietnam Pro",sans-serif;cursor:pointer}' +
        '.p-btn.pri{background:#fff;color:#991B1B}.p-btn.ghost{background:rgba(255,255,255,.18);color:#fff}' +
        '.p-sheet{max-width:210mm;margin:16px auto;background:#fff;padding:14mm 15mm;box-shadow:0 4px 20px rgba(0,0,0,.08);border-radius:6px}' +
        '.p-doc-head{border-bottom:2px solid #111827;padding-bottom:10px;margin-bottom:14px}' +
        '.p-doc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}' +
        '.p-kicker{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#6B7280}' +
        '.p-title{margin:3px 0 0;font-size:19px;font-weight:700;color:#111827;line-height:1.25}' +
        '.p-meta{font-size:12px;color:#4B5563;text-align:right;white-space:nowrap}' +
        '.p-student-box{display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;padding-top:8px;border-top:1px dashed #D1D5DB;font-size:12.5px;color:#374151}' +
        '.p-body{display:block}' +
        (cols === 2 ? '.p-body{column-count:2;column-gap:16px}' : '') +
        '.p-q{break-inside:avoid;page-break-inside:avoid;margin-bottom:13px;padding-bottom:10px;border-bottom:1px solid #E5E7EB}' +
        '.p-q-head{display:flex;align-items:center;gap:8px;margin-bottom:4px}' +
        '.p-q-num{font-weight:700;font-size:13.5px;color:#991B1B}' +
        '.p-q-type{font-size:10.5px;padding:1px 7px;border-radius:99px;background:#F3F4F6;color:#4B5563;font-weight:600}' +
        '.p-stem p{margin:4px 0}.p-stem pre,.p-ans pre{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;padding:7px 9px;font:11.5px/1.45 "JetBrains Mono",monospace;overflow-x:auto;white-space:pre-wrap;word-break:break-word}' +
        '.p-stem code,.p-ans code{font-family:"JetBrains Mono",monospace;font-size:11.5px;background:#F3F4F6;padding:1px 4px;border-radius:4px}' +
        '.p-stem pre code,.p-ans pre code{background:none;padding:0}' +
        '.p-parts{margin:5px 0 5px 10px;padding-left:8px;border-left:2px solid #D1D5DB}' +
        '.p-opts{display:grid;gap:4px;margin-top:6px;padding-left:4px}' +
        '.p-opt{display:flex;align-items:flex-start;gap:6px;padding:3px 6px;border-radius:5px}' +
        '.p-opt.right{background:#ECFDF5;border:1px solid #86EFAC;font-weight:600}' +
        '.p-opt-lbl{font-weight:700;min-width:20px}.p-opt-txt{flex:1}.p-tick{color:#15803D;font-weight:700}' +
        '.p-ans{margin-top:7px;padding:7px 10px;background:#FFF7ED;border-left:3px solid #EA580C;border-radius:4px;font-size:12.5px}' +
        '.p-ans-title{font-weight:700;color:#C2410C;margin-bottom:3px}' +
        '.p-ans-body p{margin:3px 0}' +
        '.p-key-page{break-before:page;page-break-before:always;padding-top:4px}' +
        '.p-key-h{font-size:15px;margin:0 0 12px;padding-bottom:6px;border-bottom:2px solid #111827;text-transform:uppercase}' +
        '.p-key-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;margin-bottom:14px}' +
        '.p-key-cell{display:flex;justify-content:space-between;align-items:center;border:1px solid #D1D5DB;border-radius:5px;padding:4px 8px;font-size:12px}' +
        '.p-key-cell span{font-weight:700;color:#991B1B}' +
        '.p-sol-item{margin-bottom:8px;padding-bottom:6px;border-bottom:1px dashed #E5E7EB;font-size:12.5px;break-inside:avoid}' +
        '.p-sol-item p{margin:3px 0}' +
        '.p-muted{color:#6B7280;font-style:italic}' +
        'img{max-width:100%;height:auto}' +
        '@media print{body{background:#fff}.p-bar{display:none!important}.p-sheet{margin:0;padding:0;max-width:none;box-shadow:none;border-radius:0}}' +
      '</style></head><body>' +
      '<div class="p-bar">' +
        '<b>🖨️ Bản in Study Studio · ' + esc(title) + ' (' + qs.length + ' câu)</b>' +
        '<span class="sp"></span>' +
        '<button type="button" class="p-btn pri" onclick="window.print()">🖨️ In / Lưu PDF</button>' +
        '<button type="button" class="p-btn ghost" onclick="window.close()">✕ Đóng</button>' +
      '</div>' +
      '<div class="p-sheet">' +
        '<header class="p-doc-head">' +
          '<div class="p-doc-top">' +
            '<div><div class="p-kicker">Study Studio · ' + esc(subjName) + '</div><h1 class="p-title">' + esc(title) + '</h1></div>' +
            '<div class="p-meta"><b>' + qs.length + ' câu hỏi</b><br/>' + esc(mode === 'blank' ? 'Bản đề thi trắng' : (mode === 'inline' ? 'Bản ôn tập kèm lời giải' : 'Đề thi + Đáp án cuối trang')) + '</div>' +
          '</div>' +
          headerBoxHtml +
        '</header>' +
        '<main class="p-body">' + qBlocks + '</main>' +
        keySection +
      '</div>' +
      '<script>' +
        'window.addEventListener("load",function(){' +
          'var go=function(){setTimeout(function(){try{window.print();}catch(e){}},350);};' +
          'if(document.fonts&&document.fonts.ready){document.fonts.ready.then(go).catch(go);}else{go();}' +
        '});' +
      '</script></body></html>';
  }

  function runExamPrint(opts) {
    if (!examPrintCtx) return;
    const html = buildExamPrintHtml(examPrintCtx, opts);
    closeModal();
    let win = null;
    try { win = window.open('', '_blank'); } catch (e) { win = null; }
    if (win && win.document) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      toast('🖨️ Đã mở Bản in — chọn "Lưu dưới dạng PDF" để tải file PDF nhé!');
      return;
    }
    // Fallback bằng iframe ẩn nếu trình duyệt/PWA chặn popup
    let ifr = document.getElementById('examPrintFrame');
    if (ifr) ifr.remove();
    ifr = document.createElement('iframe');
    ifr.id = 'examPrintFrame';
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(ifr);
    const idoc = ifr.contentWindow && ifr.contentWindow.document;
    if (idoc) {
      idoc.open();
      idoc.write(html);
      idoc.close();
      toast('🖨️ Đang mở hộp thoại In / Lưu PDF...');
    } else {
      toast('Trình duyệt đang chặn cửa sổ in — hãy cho phép popup nhé!');
    }
  }

  function renderExamQuestionCard(q, idx, opts) {
    opts = opts || {};
    const qid = String(q.id || idx);
    const isMcq = isMcqQuestion(q);
    const sel = opts.selectedOpt;
    const submitted = !!opts.submitted;
    const showAns = submitted || !!opts.revealed;
    const correctIds = Array.isArray(q.correct_option_ids) ? q.correct_option_ids.map(String) : [];

    let bodyHtml = '<div class="small" style="line-height:1.65;margin-top:8px">' + md(q.stem_md || '') + '</div>';
    if (Array.isArray(q.parts) && q.parts.length) {
      bodyHtml += '<div style="margin-top:6px;padding-left:10px;border-left:2px solid var(--line)">' + q.parts.map(function (pt) {
        return '<div class="small" style="margin:4px 0">' + md(typeof pt === 'string' ? pt : ((pt.label ? '**' + pt.label + '** ' : '') + (pt.text || pt.stem_md || ''))) + '</div>';
      }).join('') + '</div>';
    }

    let optsHtml = '';
    if (isMcq) {
      optsHtml = '<div style="margin-top:8px">' + q.options.map(function (o, oi) {
        const oid = String(o.id != null ? o.id : (o.label || oi));
        const label = o.label || String.fromCharCode(65 + oi);
        const text = o.text_md || o.text || o.content || '';
        const isSel = sel != null && String(sel) === oid;
        const isRight = correctIds.indexOf(oid) >= 0;
        let cls = 'exam-opt';
        if (showAns && isRight) cls += ' ok';
        else if (showAns && isSel && !isRight) cls += ' bad';
        else if (isSel) cls += ' sel';
        return '<button type="button" class="' + cls + '" ' + (opts.interactive ? ('data-act="examPickOpt" data-qi="' + idx + '" data-oid="' + esc(oid) + '"') : '') + '>' +
          '<b style="min-width:22px">' + esc(label) + '.</b>' +
          '<span style="flex:1">' + mdInline(text) + '</span>' +
          (showAns && isRight ? '<span style="color:#15803D;font-weight:700">✓</span>' : '') +
        '</button>';
      }).join('') + '</div>';
    }

    const ansHtml = showAns
      ? '<div class="exam-ans-box">' +
          '<div class="kicker" style="color:#C2410C;margin-bottom:4px">Đáp án &amp; Lời giải tham khảo</div>' +
          (q.answer_md ? md(q.answer_md) : '<div class="small muted">Câu này chưa có lời giải chi tiết — bấm <b>✦ Hỏi Edward</b> để Edward giải ngay!</div>') +
        '</div>'
      : '';

    const st = (examProgress.stats && examProgress.stats[qid]) || {};
    const statusBadge = st.wrong > 0 ? '<span class="gym-mtag" style="background:#FEE2E2;color:#B91C1C">Hay sai (' + st.wrong + ')</span>'
      : (st.right > 0 ? '<span class="gym-mtag" style="background:var(--ok-soft);color:var(--ok)">Đã làm ✓</span>' : '');

    return '<div class="exam-q-card">' +
      '<div class="row wrap" style="gap:6px">' +
        '<b>' + esc(q.label || ('Câu ' + (idx + 1))) + '</b>' +
        '<span class="gym-log-sets-badge">' + esc(isMcq ? 'Trắc nghiệm' : (q.qtype || 'Tự luận')) + '</span>' +
        statusBadge +
        '<span class="spacer"></span>' +
        (!submitted && !opts.hideRevealBtn ? '<button type="button" class="btn sm ghost" data-act="' + (opts.revealAct || 'examBankToggleAns') + '" data-qid="' + esc(qid) + '" data-qi="' + idx + '">' + (showAns ? 'Ẩn đáp án' : '👁 Hiện đáp án') + '</button>' : '') +
        '<button type="button" class="btn sm" data-act="examAskEdward" data-sid="' + esc(opts.sid || examSubj) + '" data-qid="' + esc(qid) + '">✦ Hỏi Edward</button>' +
      '</div>' +
      bodyHtml + optsHtml + ansHtml +
    '</div>';
  }

  function viewExams() {
    if (!examMetaLoaded && serverOK) {
      setTimeout(function () { ensureExamDataLoaded(examSubj); }, 0);
    }

    // Đang trong phiên làm đề thi bấm giờ
    if (examActive) {
      const qs = examActive.questions || [];
      const ansCount = Object.keys(examActive.answers || {}).length;
      let scoreHtml = '';
      if (examActive.submitted) {
        let mcqTotal = 0, mcqRight = 0;
        qs.forEach(function (q, i) {
          if (!isMcqQuestion(q)) return;
          mcqTotal++;
          const sel = examActive.answers[i];
          const cor = (q.correct_option_ids || []).map(String);
          if (sel != null && cor.indexOf(String(sel)) >= 0) mcqRight++;
        });
        scoreHtml = '<span style="background:#FFFFFF;color:#B91C1C;padding:4px 12px;border-radius:99px;font-weight:700;font-size:13.5px">Kết quả trắc nghiệm: ' + mcqRight + '/' + mcqTotal + (mcqTotal ? ' (' + Math.round(mcqRight * 100 / mcqTotal) + '%)' : '') + '</span>';
      }
      const bar = '<div class="exam-live-bar">' +
        '<div style="flex:1;min-width:180px">' +
          '<div style="font-size:11px;opacity:.85;text-transform:uppercase;font-weight:700">Đang làm bài thi · ' + ansCount + '/' + qs.length + ' câu đã chọn</div>' +
          '<div style="font-size:17px;font-weight:700">' + esc(examActive.title) + '</div>' +
        '</div>' +
        scoreHtml +
        (!examActive.submitted
          ? '<button type="button" class="btn sm" style="background:#FFFFFF;color:#B91C1C;font-weight:700" data-act="examSubmit">✓ Nộp bài &amp; Chấm điểm</button>'
          : '<button type="button" class="btn sm" style="background:#FFFFFF;color:#B91C1C;font-weight:700" data-act="examRetry">↻ Làm lại đề này</button>') +
        '<button type="button" class="btn sm" style="background:rgba(255,255,255,.16);color:#FFFFFF;border-color:rgba(255,255,255,.3)" data-act="examPrintActive">🖨️ In / PDF</button>' +
        '<button type="button" class="btn sm" style="background:rgba(255,255,255,.16);color:#FFFFFF;border-color:rgba(255,255,255,.3)" data-act="examExit">← Thoát</button>' +
      '</div>';

      return bar + qs.map(function (q, i) {
        return renderExamQuestionCard(q, i, {
          sid: examActive.sid,
          interactive: !examActive.submitted,
          selectedOpt: examActive.answers[i],
          submitted: examActive.submitted,
          revealed: !!examActive.revealed[i],
          revealAct: 'examLiveToggleAns'
        });
      }).join('');
    }

    const coursesMeta = (examMeta && examMeta.courses) || {};
    const coreIds = L.SUBJECTS.map(function (s) { return s.id; });
    const extraSids = Object.keys(coursesMeta).filter(function (sid) {
      return coreIds.indexOf(sid) < 0 && coursesMeta[sid] && (coursesMeta[sid].questionCount > 0 || coursesMeta[sid].docCount > 0);
    }).sort(function (a, b) {
      return examCourseShort(a).localeCompare(examCourseShort(b), 'vi');
    });

    // Thanh chính luôn gọn: 6 môn chính + các môn đã ghim (hoặc môn phụ đang chọn) + nút Mở rộng / Ẩn bớt!
    const pinnedVisible = extraSids.filter(function (sid) {
      return examPinnedCourses.indexOf(sid) >= 0 || examSubj === sid;
    });
    const hiddenCount = extraSids.length - pinnedVisible.length;

    const corePills = L.SUBJECTS.map(function (s) {
      const m = coursesMeta[s.id];
      const cnt = m ? m.questionCount : 0;
      return '<button type="button" class="btn sm ' + (examSubj === s.id ? 'primary' : '') + '" data-act="examSetSubj" data-sid="' + s.id + '">' + esc(s.short) + (cnt ? ' (' + cnt + ')' : '') + '</button>';
    }).join('');

    const pinnedPills = pinnedVisible.map(function (sid) {
      const m = coursesMeta[sid] || {};
      const cnt = m.questionCount || 0;
      const isPin = examPinnedCourses.indexOf(sid) >= 0;
      return '<button type="button" class="btn sm ' + (examSubj === sid ? 'primary' : '') + '" data-act="examSetSubj" data-sid="' + esc(sid) + '" title="' + esc(examCourseName(sid)) + '">' +
        (isPin ? '★ ' : '') + esc(examCourseShort(sid)) + (cnt ? ' (' + cnt + ')' : '') +
      '</button>';
    }).join('');

    const toggleMoreBtn = extraSids.length
      ? '<button type="button" class="btn sm ghost" style="border:1px dashed var(--accent);color:var(--accent-hover);font-weight:700" data-act="examToggleMoreCourses">' +
          (examCoursesExpanded ? 'Thu gọn ▴' : ('+ ' + (hiddenCount > 0 ? hiddenCount + ' môn khác ▾' : 'Tất cả ' + extraSids.length + ' môn ▾'))) +
        '</button>'
      : '';

    let extraDrawerHtml = '';
    if (examCoursesExpanded && extraSids.length) {
      const qSearch = L.fold(examCourseSearch.trim());
      const shownExtras = extraSids.filter(function (sid) {
        if (!qSearch) return true;
        const m = coursesMeta[sid] || {};
        return L.fold((m.name || '') + ' ' + (m.code || '') + ' ' + sid).indexOf(qSearch) >= 0;
      });
      extraDrawerHtml = '<div style="margin-top:10px;padding:12px;background:var(--surface-2);border:1px solid var(--line);border-radius:14px">' +
        '<div class="row wrap" style="gap:8px;margin-bottom:10px">' +
          '<input type="text" id="examCourseSearchIn" value="' + esc(examCourseSearch) + '" placeholder="Tìm nhanh trong ' + extraSids.length + ' môn Đề Cũ (VD: DSA, Hệ điều hành, IT3070)..." style="flex:1;min-width:190px;padding:7px 11px;font-size:13px" />' +
          '<button type="button" class="btn sm ghost" data-act="examToggleMoreCourses">Ẩn bớt ▴</button>' +
        '</div>' +
        '<div class="row wrap" style="gap:6px;max-height:240px;overflow-y:auto">' +
          (shownExtras.length ? shownExtras.map(function (sid) {
            const m = coursesMeta[sid] || {};
            const isPin = examPinnedCourses.indexOf(sid) >= 0;
            return '<div style="display:inline-flex;align-items:center;border:1px solid ' + (examSubj === sid ? 'var(--accent)' : 'var(--line)') + ';border-radius:99px;background:' + (examSubj === sid ? 'var(--accent)' : '#FFFFFF') + ';overflow:hidden">' +
              '<button type="button" style="border:0;background:transparent;padding:5px 9px 5px 11px;font:600 12.5px var(--font);color:' + (examSubj === sid ? '#FFFFFF' : 'var(--ink)') + ';cursor:pointer" data-act="examSetSubj" data-sid="' + esc(sid) + '" title="' + esc(examCourseName(sid)) + '">' +
                esc(examCourseShort(sid)) + (m.code ? ' · ' + esc(m.code) : '') + (m.questionCount ? ' (' + m.questionCount + ')' : '') +
              '</button>' +
              '<button type="button" style="border:0;border-left:1px solid ' + (examSubj === sid ? 'rgba(255,255,255,.25)' : 'var(--line)') + ';background:transparent;padding:5px 8px;cursor:pointer;font-size:12px;color:' + (isPin ? '#F59E0B' : (examSubj === sid ? 'rgba(255,255,255,.8)' : 'var(--muted)')) + '" data-act="examTogglePinCourse" data-sid="' + esc(sid) + '" title="' + (isPin ? 'Bỏ ghim khỏi thanh chính' : 'Ghim lên thanh chính') + '">' + (isPin ? '★' : '☆') + '</button>' +
            '</div>';
          }).join('') : '<div class="small muted">Không tìm thấy môn nào khớp "' + esc(examCourseSearch) + '".</div>') +
        '</div>' +
      '</div>';
    }

    const curCache = examCourseCache[examSubj] || { docs: [], questions: [] };
    const docs = curCache.docs || [];
    const questions = curCache.questions || [];
    const totalCoursesLoaded = Object.keys(coursesMeta).filter(function (k) { return coursesMeta[k] && coursesMeta[k].questionCount > 0; }).length;

    const head = '<div class="card" style="margin-bottom:14px">' +
      '<div class="row wrap" style="gap:8px;margin-bottom:10px">' +
        '<div><div class="kicker">Kho Đề Cũ &amp; Luyện Thi' + (totalCoursesLoaded ? ' · ' + totalCoursesLoaded + ' môn sẵn sàng' : '') + '</div><h2 style="margin:2px 0 0">Đề thi các môn</h2></div>' +
        '<span class="spacer"></span>' +
        (questions.length ? '<button type="button" class="btn sm primary" data-act="examPrintSubj">🖨️ Bản in / PDF</button>' : '') +
      '</div>' +
      '<div class="row wrap" style="gap:6px">' + corePills + pinnedPills + toggleMoreBtn + '</div>' +
      extraDrawerHtml +
      '<div class="exam-mode-grid">' +
        '<button type="button" class="exam-mode-card ' + (examMode === 'real' ? 'on' : '') + '" data-act="examSetMode" data-m="real"><b>📝 Làm lại đề thật</b><span>Chọn đúng đề thi cũ từng kỳ, chấm điểm tự động.</span></button>' +
        '<button type="button" class="exam-mode-card ' + (examMode === 'mix' ? 'on' : '') + '" data-act="examSetMode" data-m="mix"><b>🎲 Luyện trộn thông minh</b><span>Trộn ngẫu nhiên câu từ nhiều đề, ưu tiên câu hay sai.</span></button>' +
        '<button type="button" class="exam-mode-card ' + (examMode === 'flash' ? 'on' : '') + '" data-act="examSetMode" data-m="flash"><b>⚡ Thẻ ghi nhớ</b><span>Lật từng câu một, hiện đáp án rồi tự đánh dấu Đã nhớ.</span></button>' +
        '<button type="button" class="exam-mode-card ' + (examMode === 'bank' ? 'on' : '') + '" data-act="examSetMode" data-m="bank"><b>🔎 Ngân hàng câu hỏi</b><span>Tra cứu nhanh toàn bộ câu hỏi, đáp án &amp; hỏi Edward.</span></button>' +
      '</div>' +
    '</div>';

    if (examLoadingCourse) {
      return head + '<div class="card empty">Đang tải ngân hàng đề môn ' + esc(examCourseName(examSubj)) + '...</div>';
    }

    if (!questions.length) {
      return head + '<div class="card empty" style="padding:32px 18px">' +
        '<div style="font-size:17px;font-weight:700;margin-bottom:6px">Môn ' + esc(examCourseName(examSubj)) + ' chưa có dữ liệu đề thi</div>' +
        '<div class="small muted" style="max-width:520px;margin:0 auto">Chọn môn khác ở thanh phía trên hoặc bấm nút <b>+ môn khác ▾</b> để mở trọn bộ 51 môn từ kho Đề Cũ nhé!</div>' +
      '</div>';
    }

    let body = '';
    if (examMode === 'real') {
      body = '<div class="card"><div class="row" style="margin-bottom:8px"><div><div class="kicker">' + docs.length + ' đề thi thật · ' + questions.length + ' câu hỏi</div><h3 style="margin:2px 0 0">Chọn đề để làm ngay</h3></div></div>' +
        '<div class="exam-doc-grid">' + docs.map(function (d) {
          const dqs = questions.filter(function (q) { return String(q.document_id) === String(d.id); });
          return '<div class="exam-doc-card">' +
            '<div style="font-weight:700;font-size:14px;line-height:1.35">' + esc(d.title) + '</div>' +
            '<div class="small muted">' + (dqs.length || d.question_count || 0) + ' câu hỏi' + (d.semester ? ' · Kỳ ' + esc(d.semester) : '') + '</div>' +
            '<div class="row wrap" style="gap:6px;margin-top:auto">' +
              '<button type="button" class="btn sm primary" data-act="examStartDoc" data-id="' + esc(d.id) + '">▶ Làm đề này</button>' +
              '<button type="button" class="btn sm" data-act="examViewDocBank" data-id="' + esc(d.id) + '">Xem đáp án</button>' +
              '<button type="button" class="btn sm ghost" data-act="examPrintDoc" data-id="' + esc(d.id) + '" title="Xuất bản in / PDF đề này">🖨️ PDF</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div></div>';
    } else if (examMode === 'mix') {
      const wrongCnt = questions.filter(function (q) { const st = examProgress.stats && examProgress.stats[String(q.id)]; return st && st.wrong > 0; }).length;
      body = '<div class="card" style="text-align:center;padding:26px 18px">' +
        '<div class="kicker">Luyện trộn ngẫu nhiên · ' + questions.length + ' câu sẵn có (' + wrongCnt + ' câu hay sai)</div>' +
        '<h3 style="margin:4px 0 14px">Chọn số câu muốn luyện ngay</h3>' +
        '<div class="row wrap" style="justify-content:center;gap:10px">' +
          '<button type="button" class="btn primary" data-act="examStartMix" data-n="10">🎲 10 câu nhanh</button>' +
          '<button type="button" class="btn primary" data-act="examStartMix" data-n="20">🎲 20 câu chuẩn</button>' +
          '<button type="button" class="btn primary" data-act="examStartMix" data-n="40">🔥 40 câu full đề</button>' +
          (wrongCnt ? '<button type="button" class="btn accent" data-act="examStartWrong">🎯 Ôn lại ' + wrongCnt + ' câu hay sai</button>' : '') +
        '</div>' +
      '</div>';
    } else if (examMode === 'flash') {
      const q = questions[examFlashIdx % questions.length];
      body = '<div class="card">' +
        '<div class="row wrap" style="margin-bottom:10px">' +
          '<span class="kicker">Thẻ ' + ((examFlashIdx % questions.length) + 1) + ' / ' + questions.length + '</span>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn sm" data-act="examFlashPrev">‹ Trước</button>' +
          '<button type="button" class="btn sm" data-act="examFlashRand">🎲 Ngẫu nhiên</button>' +
          '<button type="button" class="btn sm" data-act="examFlashNext">Tiếp ›</button>' +
        '</div>' +
        renderExamQuestionCard(q, examFlashIdx % questions.length, { sid: examSubj, revealed: examFlashShown, hideRevealBtn: true }) +
        '<div class="row wrap" style="justify-content:center;gap:10px;margin-top:8px">' +
          (!examFlashShown
            ? '<button type="button" class="btn primary" data-act="examFlashFlip">👁 Lật xem đáp án &amp; lời giải</button>'
            : '<button type="button" class="btn ghost danger" data-act="examFlashMark" data-ok="0" data-qid="' + esc(q.id) + '">✕ Chưa nhớ (ôn lại)</button>' +
              '<button type="button" class="btn primary" style="background:var(--ok);border-color:var(--ok)" data-act="examFlashMark" data-ok="1" data-qid="' + esc(q.id) + '">✓ Đã nhớ · Thẻ tiếp</button>') +
        '</div>' +
      '</div>';
    } else {
      const qLow = L.fold(examBankQuery.trim());
      const filtered = questions.filter(function (q) {
        if (examBankDocId && String(q.document_id) !== String(examBankDocId)) return false;
        if (examBankFilter === 'mcq' && !isMcqQuestion(q)) return false;
        if (examBankFilter === 'essay' && isMcqQuestion(q)) return false;
        if (examBankFilter === 'wrong') {
          const st = examProgress.stats && examProgress.stats[String(q.id)];
          if (!st || !st.wrong) return false;
        }
        if (qLow) {
          const hay = L.fold((q.stem_md || '') + ' ' + (q.answer_md || '') + ' ' + (q.label || ''));
          if (hay.indexOf(qLow) < 0) return false;
        }
        return true;
      });
      body = '<div class="card" style="margin-bottom:12px">' +
        '<div class="row wrap" style="gap:8px">' +
          '<input type="text" id="examBankSearchIn" value="' + esc(examBankQuery) + '" placeholder="Tìm nhanh từ khóa trong ' + questions.length + ' câu hỏi..." style="flex:1;min-width:180px" />' +
          '<select data-act="examBankSetDoc" style="max-width:240px">' +
            '<option value="">Tất cả các đề (' + docs.length + ')</option>' +
            docs.map(function (d) { return '<option value="' + esc(d.id) + '" ' + (String(examBankDocId) === String(d.id) ? 'selected' : '') + '>' + esc(d.title) + '</option>'; }).join('') +
          '</select>' +
          '<select data-act="examBankSetFilter" style="width:auto">' +
            '<option value="all" ' + (examBankFilter === 'all' ? 'selected' : '') + '>Tất cả (' + filtered.length + ')</option>' +
            '<option value="mcq" ' + (examBankFilter === 'mcq' ? 'selected' : '') + '>Trắc nghiệm</option>' +
            '<option value="essay" ' + (examBankFilter === 'essay' ? 'selected' : '') + '>Tự luận / Code</option>' +
            '<option value="wrong" ' + (examBankFilter === 'wrong' ? 'selected' : '') + '>Hay sai</option>' +
          '</select>' +
          (filtered.length ? '<button type="button" class="btn sm accent" data-act="examPrintBank">🖨️ In bộ lọc (' + filtered.length + ')</button>' : '') +
        '</div>' +
      '</div>' +
      filtered.slice(0, 40).map(function (q, i) {
        return renderExamQuestionCard(q, i, { sid: examSubj, revealed: !!examBankRevealed[String(q.id)] });
      }).join('') +
      (filtered.length > 40 ? '<div class="card small muted" style="text-align:center">Đang hiển thị 40/' + filtered.length + ' câu đầu tiên — lọc theo Đề hoặc gõ từ khóa để xem chính xác hơn nhé!</div>' : '');
    }

    return head + body;
  }

  // ---------- HOME (LỊCH EHUST BÊN TRÁI + TASK CẦN LÀM BÊN PHẢI) ----------
  function classesForDate(iso) {
    const d = L.fromISO(iso);
    const dow = d.getDay(); // 0=CN, 1=T2..6=T7
    return (timetable.entries || []).filter(function (e) {
      if (Array.isArray(e.dates) && e.dates.length) return e.dates.indexOf(iso) >= 0;
      if (typeof e.dow === 'number' && e.dow === dow) {
        if (e.from && iso < e.from) return false;
        if (e.to && iso > e.to) return false;
        return true;
      }
      return false;
    }).sort(function (a, b) { return String(a.start || '').localeCompare(String(b.start || '')); });
  }

  function allExams() {
    const custom = Array.isArray(S.customExams) ? S.customExams : [];
    const hidden = Array.isArray(S.hiddenExams) ? S.hiddenExams : [];
    const base = L.EXAMS.filter(function (ex) {
      return hidden.indexOf(ex.date + '|' + ex.label) < 0;
    });
    return base.concat(custom).slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || ''));
    });
  }

  function nextUpcomingExam(iso) {
    const list = allExams();
    for (let i = 0; i < list.length; i++) {
      if (list[i].date >= iso) return list[i];
    }
    return null;
  }

  function examsForDate(iso) {
    return allExams().filter(function (ex) { return ex.date === iso; });
  }

  function renderEhustCalendar() {
    const t0 = today();
    const cells = [];
    let headLabel = 'Tháng ' + (calMonth + 1) + ', ' + calYear;
    if (calExpanded) {
      const first = new Date(calYear, calMonth, 1);
      const startOffset = (first.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const startDate = new Date(calYear, calMonth, 1 - startOffset);
      for (let i = 0; i < 42; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
        const iso = L.toISO(d);
        const isOther = d.getMonth() !== calMonth;
        const isToday = iso === t0;
        const isSel = iso === viewDate;
        const dayList = classesForDate(iso);
        const hasCls = dayList.some(function (c) { return c.kind !== 'personal'; });
        const hasPersonal = dayList.some(function (c) { return c.kind === 'personal'; });
        const hasExam = examsForDate(iso).length > 0;
        cells.push('<button type="button" class="cal-day' + (isOther ? ' other' : '') + (isToday ? ' today-ring' : '') + (isSel ? ' sel' : '') + '" data-act="pickCalDay" data-date="' + iso + '">' +
          '<span>' + d.getDate() + '</span>' +
          '<span class="cal-dots">' + (hasExam ? '<i class="cal-dot exam" title="Ngày thi"></i>' : '') + (hasCls ? '<i class="cal-dot cls" title="Lịch học eHUST"></i>' : '') + (hasPersonal ? '<i class="cal-dot personal" title="Dạy thêm cá nhân"></i>' : '') + '</span>' +
        '</button>');
      }
    } else {
      const baseD = L.fromISO(viewDate || t0);
      const monOffset = (baseD.getDay() + 6) % 7;
      const monDate = new Date(baseD.getFullYear(), baseD.getMonth(), baseD.getDate() - monOffset);
      const sunDate = new Date(monDate.getFullYear(), monDate.getMonth(), monDate.getDate() + 6);
      headLabel = 'Tuần ' + monDate.getDate() + '/' + (monDate.getMonth() + 1) + ' – ' + sunDate.getDate() + '/' + (sunDate.getMonth() + 1);
      for (let i = 0; i < 7; i++) {
        const d = new Date(monDate.getFullYear(), monDate.getMonth(), monDate.getDate() + i);
        const iso = L.toISO(d);
        const isToday = iso === t0;
        const isSel = iso === viewDate;
        const dayList = classesForDate(iso);
        const hasCls = dayList.some(function (c) { return c.kind !== 'personal'; });
        const hasPersonal = dayList.some(function (c) { return c.kind === 'personal'; });
        const hasExam = examsForDate(iso).length > 0;
        cells.push('<button type="button" class="cal-day' + (isToday ? ' today-ring' : '') + (isSel ? ' sel' : '') + '" data-act="pickCalDay" data-date="' + iso + '">' +
          '<span>' + d.getDate() + '</span>' +
          '<span class="cal-dots">' + (hasExam ? '<i class="cal-dot exam" title="Ngày thi"></i>' : '') + (hasCls ? '<i class="cal-dot cls" title="Lịch học eHUST"></i>' : '') + (hasPersonal ? '<i class="cal-dot personal" title="Dạy thêm cá nhân"></i>' : '') + '</span>' +
        '</button>');
      }
    }
    const examChips = allExams().map(function (ex) {
      const dd = ex.date.slice(8, 10) + '/' + ex.date.slice(5, 7);
      const shortName = String(ex.label || '').replace('Cuối kì ', '').replace('Giữa kì ', 'GK ');
      return '<button type="button" class="exam-chip' + (viewDate === ex.date ? ' on' : '') + '" data-act="pickCalDay" data-date="' + ex.date + '" title="Xem ngày thi ' + esc(ex.label) + '"><b>' + dd + '</b> ' + esc(shortName) + '</button>';
    }).join('');
    return '<div class="card">' +
      '<div class="row wrap" style="margin-bottom:10px;gap:6px">' +
        '<button type="button" class="btn sm" data-act="dayToday">Hôm nay</button>' +
        '<button type="button" class="btn sm ghost" data-act="toggleCalExpand">' + (calExpanded ? 'Thu gọn tuần ▴' : 'Mở rộng tháng ▾') + '</button>' +
        '<span class="spacer"></span>' +
        '<span class="small muted" style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span style="display:inline-flex;align-items:center;gap:4px"><i class="cal-dot cls"></i>eHUST</span>' +
          '<span style="display:inline-flex;align-items:center;gap:4px"><i class="cal-dot personal"></i>Dạy thêm</span>' +
          '<span style="display:inline-flex;align-items:center;gap:4px"><i class="cal-dot exam"></i>Lịch thi</span>' +
        '</span>' +
      '</div>' +
      '<div class="cal-head">' +
        '<button type="button" class="cal-nav" data-act="calPrev" aria-label="' + (calExpanded ? 'Tháng trước' : 'Tuần trước') + '">‹</button>' +
        '<div class="cal-month">' + headLabel + '</div>' +
        '<button type="button" class="cal-nav" data-act="calNext" aria-label="' + (calExpanded ? 'Tháng sau' : 'Tuần sau') + '">›</button>' +
      '</div>' +
      '<div class="cal-grid">' +
        ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (w) { return '<div class="cal-dow">' + w + '</div>'; }).join('') +
        cells.join('') +
      '</div>' +
      (calExpanded ? '<div class="exam-strip">' +
        '<div class="row" style="width:100%;margin-bottom:2px"><span class="kicker">Lịch thi cuối kì &amp; giữa kì (bấm để nhảy nhanh)</span><span class="spacer"></span><button type="button" class="btn sm ghost" data-act="openAddExam" style="padding:2px 8px;font-size:11.5px">+ Thêm lịch thi</button></div>' +
        examChips +
      '</div>' : '') +
    '</div>';
  }

  function openAddExamModal() {
    openModal(
      '<div class="row" style="margin-bottom:12px"><div><div class="kicker">Lịch thi · Đồng bộ Cloud</div><h2 style="margin:0;font-size:18px">🎓 Thêm lịch thi mới</h2></div><span class="spacer"></span><button type="button" class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="form-grid">' +
        '<input type="text" id="exLabelIn" placeholder="Tên môn thi (VD: Cuối kì Giải tích 3, Bảo vệ đồ án...)" />' +
        '<div class="grid g2">' +
          '<input type="date" id="exDateIn" value="' + esc(viewDate || today()) + '" />' +
          '<select id="exKindIn"><option value="Cuối kì">Cuối kì</option><option value="Giữa kì">Giữa kì</option><option value="Kiểm tra">Kiểm tra</option><option value="Bảo vệ">Bảo vệ</option></select>' +
        '</div>' +
        '<div class="grid g2">' +
          '<input type="text" id="exTimeIn" placeholder="Giờ thi (VD: 09:30, tùy chọn)" />' +
          '<input type="text" id="exRoomIn" placeholder="Phòng thi (VD: D9-301, tùy chọn)" />' +
        '</div>' +
      '</div>' +
      '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" class="btn sm" data-act="closeModal">Hủy</button><button type="button" class="btn primary" data-act="saveNewExam">🎓 Lưu lịch thi</button></div>'
    );
  }

  function openAddClassModal() {
    openModal(
      '<div class="row" style="margin-bottom:12px"><div><div class="kicker">Thời khóa biểu eHUST</div><h2 style="margin:0">Thêm buổi học vào lịch</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="form-grid">' +
        '<input type="text" id="ttName" placeholder="Tên môn học (VD: Applied Algorithms - IT3170E)" />' +
        '<div class="grid g2"><input type="text" id="ttClassId" placeholder="Mã lớp (VD: 768192)" /><input type="text" id="ttRoom" placeholder="Phòng học (VD: B1-209)" /></div>' +
        '<div class="grid g3"><select id="ttDow"><option value="1">Thứ 2</option><option value="2">Thứ 3</option><option value="3">Thứ 4</option><option value="4">Thứ 5</option><option value="5" selected>Thứ 6</option><option value="6">Thứ 7</option><option value="0">Chủ nhật</option></select><input type="text" id="ttStart" value="15:00" placeholder="Bắt đầu (15:00)" /><input type="text" id="ttEnd" value="17:30" placeholder="Kết thúc (17:30)" /></div>' +
        '<input type="text" id="ttLect" placeholder="Giảng viên (VD: Nguyễn Minh Huyền)" />' +
      '</div>' +
      '<div class="row"><button type="button" class="btn primary" data-act="saveNewClass">Lưu vào lịch học</button></div>'
    );
  }

  function taskRow(t, date, play) {
    return '<div class="task ' + (t.done ? 'done' : '') + '">' +
      '<input type="checkbox" data-act="toggleTask" data-id="' + t.id + '" data-date="' + date + '" ' + (t.done ? 'checked' : '') + '>' +
      '<div class="t-time">' + L.hm(t.start) + ' – ' + L.hm24(t.end) + '</div>' +
      '<div class="t-body">' + pill(t.subject) + '<div class="t-title">' + esc(t.title) + '</div></div>' +
      (play ? '<button class="btn sm" data-act="startTask" data-id="' + t.id + '" data-date="' + date + '" title="Mở đồng hồ học việc này">' + ICON.play + ' Học</button>' : '') +
      '<button class="btn sm ghost danger" data-act="delTask" data-id="' + t.id + '" data-date="' + date + '" title="Xóa">✕</button>' +
      '</div>';
  }

  function viewHome() {
    const t0 = today();
    const ne = nextUpcomingExam(t0);
    const plan = S.plans[viewDate];
    const tasks = plan ? plan.tasks : [];
    const mins = L.minutesBySubject(S, t0, t0);
    const studied = Object.keys(mins).reduce(function (a, k) { return a + mins[k]; }, 0);
    const todayTasks = (S.plans[t0] || { tasks: [] }).tasks;
    const doneN = todayTasks.filter(function (x) { return x.done; }).length;
    const dayClasses = classesForDate(viewDate);
    const dayExams = examsForDate(viewDate);

    let h = '<section class="masthead"><div class="masthead-left">' +
      (ne
        ? '<div class="kicker">Mốc thi gần nhất · ' + esc(ne.label) + ' · ' + L.fmtDate(ne.date) + '</div><div class="big">Còn <em>' + L.diffDays(t0, ne.date) + ' ngày</em> nữa.</div>'
        : '<div class="kicker">Kì thi cuối kì</div><div class="big">Hoàn thành kì thi.</div>') +
      '</div><div class="masthead-metrics">' +
      '<div class="metric-cell"><span>Hôm nay đã học</span><b>' + L.fmtMin(studied) + '</b></div>' +
      '<div class="metric-cell"><span>Việc hôm nay</span><b>' + doneN + '/' + todayTasks.length + '</b></div>' +
      '<div class="metric-cell"><span>Tiến độ chung</span><b>' + Math.round(L.overallPct(S) * 100) + '%</b></div>' +
      '</div></section>';

    // Bố cục 2 cột: Trái = Lịch tháng eHUST + Thông tin lớp học | Phải = Các task cần làm ngày đang chọn
    const leftCol = '<div>' + renderEhustCalendar() +
      '<div class="card ehust-card">' +
        '<div style="margin-bottom:8px">' +
          '<div class="kicker">Lịch trên trường (eHUST)</div>' +
          '<h3 style="margin:2px 0 8px">' + L.fmtDate(viewDate) + '</h3>' +
          '<div class="row wrap" style="gap:6px">' +
            '<button type="button" class="btn sm primary" data-act="openAddExam">+ Lịch thi</button>' +
            '<button type="button" class="btn sm" data-act="openAddClass">+ Thêm lớp</button>' +
          '</div>' +
        '</div>' +
        (dayExams.length ? dayExams.map(function (ex) {
          const metaParts = ['Ngày ' + L.fmtDate(ex.date)];
          if (ex.time) metaParts.push('Giờ: ' + ex.time);
          if (ex.room) metaParts.push('Phòng: ' + ex.room);
          return '<div class="ehust-item" style="background:var(--accent-soft);border-color:var(--accent)">' +
            '<div class="ehust-time" style="color:var(--accent)">' + esc(ex.time || (ex.kind || 'THI').toUpperCase()) + '</div>' +
            '<div style="flex:1;min-width:0"><div class="ehust-title">🎓 Thi: ' + esc(ex.label) + (ex.code ? ' (' + esc(ex.code) + ')' : '') + '</div><div class="ehust-meta">' + esc(metaParts.join(' · ')) + '</div></div>' +
            (ex.id ? '<button type="button" class="btn sm ghost danger" data-act="delCustomExam" data-id="' + esc(ex.id) + '" title="Xóa lịch thi này">✕</button>' : '') +
          '</div>';
        }).join('') : '') +
        (dayClasses.length ? dayClasses.map(function (c) {
          const cancelReason = c.canceledDates && c.canceledDates[viewDate];
          const isPers = c.kind === 'personal';
          return '<div class="ehust-item' + (isPers ? ' personal' : '') + '"' + (cancelReason ? ' style="opacity:.72;border-style:dashed"' : '') + '>' +
            '<div class="ehust-time"><span>' + esc(c.start) + '</span><span class="ehust-time-bar"></span><span>' + esc(c.end) + '</span></div>' +
            '<div style="flex:1;min-width:0">' +
              '<div class="ehust-title">' + (isPers ? '📚 ' : '') + esc((c.classId ? c.classId + ' - ' : '') + c.name + (c.code ? ' - ' + c.code : '')) + '</div>' +
              '<div class="ehust-meta">' +
                (c.room ? '<div><span>' + (isPers ? 'Ghi chú:' : 'Địa điểm:') + '</span><b>' + esc(c.room) + '</b></div>' : '') +
                (c.lecturer ? '<div><span>Giảng viên:</span>' + esc(c.lecturer) + '</div>' : '') +
                (cancelReason ? '<div style="color:var(--accent);font-weight:700">⚠ ' + esc(cancelReason) + '</div>' : '') +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn sm ghost danger" data-act="delClass" data-id="' + c.id + '" title="Xóa lịch này">✕</button>' +
          '</div>';
        }).join('') : (dayExams.length ? '' : '<div class="small muted" style="padding:14px 2px">Không có lịch học hay lịch thi ngày này.</div>')) +
      '</div></div>';

    let rightCol = '<div class="card">' +
      '<div class="row wrap" style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--line)">' +
        '<div><div class="kicker">Kế hoạch tự học &amp; Tập luyện</div><h2 style="margin:2px 0 0">' + (viewDate === t0 ? 'Hôm nay · ' : '') + L.fmtDate(viewDate) + '</h2></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm" data-act="planGymToday" title="Tự động chọn buổi Gym tiếp theo lên danh sách hôm nay">🏋️ + Gym</button>' +
        '<button class="btn sm" data-act="dayPrev" aria-label="Ngày trước">‹</button>' +
        '<button class="btn sm" data-act="dayNext" aria-label="Ngày sau">›</button>' +
      '</div>';

    if (plan && plan.note) {
      rightCol += '<div class="small" style="margin-bottom:12px;background:var(--warn-soft);border:1px solid #FDE68A;border-radius:10px;padding:10px 14px">' + esc(plan.note) + '</div>';
    }
    if (tasks.length) {
      rightCol += tasks.map(function (t) { return taskRow(t, viewDate, true); }).join('');
    } else {
      rightCol += '<div class="empty">Chưa có task tự học cho ngày này.<div class="chips">' +
        ['Hôm nay rảnh từ 19h đến 22h30', 'Hôm nay tôi đi tập gym', 'Ngày mai rảnh chiều và tối'].map(function (c) {
          return '<button class="chip" data-act="chip" data-text="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div></div>';
    }

    // Thẻ Note Nhiệm vụ & Deadline hôm nay (tick xong tự động xóa note!)
    const homeTodoNotes = (notesData.notes || []).filter(function (n) {
      if (!n || n.deleted) return false;
      const fl = L.fold(String(n.folder || '').trim());
      const isTaskFolder = fl === 'nhiem vu' || fl === 'to-do list' || fl === 'todo list' || fl === 'deadline';
      const remDate = n.reminderAt ? String(n.reminderAt).slice(0, 10) : '';
      const isRemDue = remDate && (remDate === viewDate || (viewDate === t0 && remDate <= t0));
      return isTaskFolder || isRemDue;
    });
    rightCol += '<div class="home-gym-card" style="background:linear-gradient(180deg,#FFFBF7,#FFFFFF);border-color:rgba(217,119,6,0.28)">' +
      '<div class="row wrap" style="margin-bottom:8px">' +
        '<div><div class="kicker" style="color:#B45309">📝 Nhiệm vụ &amp; Deadline từ Note (' + homeTodoNotes.length + ')</div><div class="small muted">Tick hoàn thành sẽ tự động xóa ghi chú</div></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm" data-act="quickAddHomeTodo">+ Thêm nhiệm vụ</button>' +
      '</div>' +
      (homeTodoNotes.length ? homeTodoNotes.map(function (n) {
        const sub = stripHtml(n.html);
        return '<div class="gym-todo-row">' +
          '<input type="checkbox" data-act="completeHomeNote" data-id="' + esc(n.id) + '" title="Tick hoàn thành (sẽ tự động xóa note này)" />' +
          '<div style="flex:1;min-width:0;cursor:pointer" data-act="openHomeNote" data-id="' + esc(n.id) + '">' +
            '<div class="gym-todo-name">' + esc(n.title || 'Ghi chú chưa đặt tên') + '</div>' +
            (sub ? '<div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(sub) + '</div>' : '') +
          '</div>' +
          (n.reminderAt ? '<span class="note-rem-pill ' + (n.reminded ? 'sent' : '') + '">⏰ ' + fmtRemLabel(n.reminderAt) + '</span>' : '<span class="gym-log-sets-badge">' + esc(n.folder || 'Nhiệm vụ') + '</span>') +
        '</div>';
      }).join('') : '<div class="small muted" style="padding:4px 2px">Không còn nhiệm vụ hay deadline nào.</div>') +
    '</div>';

    // Thẻ To-do Gym tự động khi người dùng lên lịch tập Gym cho ngày đang xem!
    const pg = gymData.planned && gymData.planned[viewDate];
    if (pg && Array.isArray(pg.exercises) && pg.exercises.length) {
      const doneEx = pg.exercises.filter(function (e) { return e.done; }).length;
      rightCol += '<div class="home-gym-card">' +
        '<div class="row wrap" style="margin-bottom:8px">' +
          '<div><div class="kicker">🏋️ Lịch tập Gym (' + doneEx + '/' + pg.exercises.length + ' bài)</div><h3 style="margin:2px 0 0;font-size:17px">' + esc(pg.split) + '</h3></div>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn sm" data-act="homeOpenGymRoutine" data-id="' + esc(pg.routineId || '') + '">Mở chi tiết</button>' +
          (!pg.logged ? '<button type="button" class="btn sm primary" data-act="homeFinishPlannedGym" data-date="' + viewDate + '">✓ Lưu tiến độ</button>' : '<span class="gym-mtag" style="background:var(--ok-soft);color:var(--ok)">Đã lưu ✓</span>') +
          '<button type="button" class="btn sm ghost danger" data-act="homeClearPlannedGym" data-date="' + viewDate + '" title="Xóa lịch Gym ngày này">✕</button>' +
        '</div>' +
        pg.exercises.map(function (ex, idx) {
          const s0 = (ex.sets && ex.sets[0]) || { kg: 0, reps: 10 };
          const summary = (ex.sets ? ex.sets.length : 3) + ' hiệp · ' + (s0.kg ? s0.kg + 'kg' : 'BW') + (s0.reps ? '×' + s0.reps : '');
          return '<div class="gym-todo-row ' + (ex.done ? 'done' : '') + '">' +
            '<input type="checkbox" data-act="homeToggleGymEx" data-date="' + viewDate + '" data-idx="' + idx + '" ' + (ex.done ? 'checked' : '') + ' />' +
            '<div class="gym-todo-name">' + esc(ex.name) + '</div>' +
            '<span class="gym-log-sets-badge">' + esc(summary) + '</span>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    rightCol += '<div class="quick" style="margin-top:16px"><input type="text" id="quickIn" placeholder="Nhắn nhanh: &quot;hôm nay đi tập gym&quot;, &quot;mai rảnh chiều tối&quot;..." data-enter="quickSend"><button class="btn primary" data-act="quickSend">Gửi</button></div></div>';

    h += '<div class="home-split">' + leftCol + rightCol + '</div>';
    return h;
  }

  // ---------- CHAT + REAL AI ASSISTANT ----------
  function buildStateSummaryForAI() {
    const t0 = today();
    const tomorrow = L.addDays(t0, 1);
    const lines = [
      'Hôm nay: ' + L.fmtDate(t0) + ' (' + t0 + '), ngày mai: ' + L.fmtDate(tomorrow) + ' (' + tomorrow + '). Giờ hiện tại: ' + L.hm(new Date().getHours() * 60 + new Date().getMinutes()),
      'Lịch thi: ' + allExams().map(function (e) { return e.label + ' (' + e.date + (e.time ? ' ' + e.time : '') + (e.room ? ' ' + e.room : '') + ', còn ' + L.diffDays(t0, e.date) + ' ngày)'; }).join(' | '),
      'Tiến độ các môn: ' + L.SUBJECTS.map(function (s) { return s.short + ' ' + Math.round(L.subjectPct(S, s.id) * 100) + '%'; }).join(' | ')
    ];
    const pToday = S.plans[t0];
    if (pToday && pToday.tasks.length) {
      lines.push('Lịch hôm nay (' + t0 + '): ' + pToday.tasks.map(function (t) { return (t.done ? '[x] ' : '[ ] ') + L.hm(t.start) + '-' + L.hm24(t.end) + ' ' + t.subject + ': ' + t.title; }).join('; '));
    }
    const pTom = S.plans[tomorrow];
    if (pTom && pTom.tasks.length) {
      lines.push('Lịch ngày mai (' + tomorrow + '): ' + pTom.tasks.map(function (t) { return L.hm(t.start) + '-' + L.hm24(t.end) + ' ' + t.subject + ': ' + t.title; }).join('; '));
    }
    [0, 1, 2].forEach(function (off) {
      const dIso = L.addDays(t0, off);
      const cls = classesForDate(dIso).filter(function (c) { return !(c.canceledDates && c.canceledDates[dIso]); });
      if (cls.length) {
        lines.push('Lịch trên trường eHUST (' + dIso + '): ' + cls.map(function (c) { return c.start + '-' + c.end + ' ' + c.name + ' (' + c.room + ')'; }).join('; '));
      }
    });
    const undoneTopics = [];
    L.SUBJECTS.forEach(function (s) {
      const rem = (S.topics[s.id] || []).filter(function (t) { return !t.done; }).slice(0, 4).map(function (t) { return t.id + ':' + t.name; });
      if (rem.length) undoneTopics.push(s.short + ' => ' + rem.join(', '));
    });
    lines.push('Chủ đề chưa xong tiếp theo: ' + undoneTopics.join(' | '));
    // Thông tin lịch tập Gym & buổi tập gần nhất cho Edward track chính xác
    lines.push('Split lịch tập Gym của Hiếu Sỹ (5 buổi): ' + (gymData.routines || []).map(function (r) {
      return r.name + ' (' + r.exercises.map(function (e) { return e.name; }).join(', ') + ')';
    }).join(' | '));
    const recentGym = (gymData.logs || []).slice(0, 5);
    if (recentGym.length) {
      lines.push('Các buổi tập Gym gần nhất: ' + recentGym.map(function (g) {
        return g.date + ' ' + g.split + ' (' + (g.durationMin || 0) + 'p, ' + (g.volume || 0) + 'kg): ' +
          (g.exercises || []).map(function (e) {
            return e.name + ' [' + (e.sets || []).map(function (s) { return (s.kg || 0) + 'kgx' + (s.reps || 0); }).join(',') + ']';
          }).join('; ');
      }).join(' | '));
    }
    return lines.join('\n');
  }

  function executeAiAction(actObj) {
    if (!actObj || !actObj.type) return {};
    const t0 = today();
    if (actObj.type === 'generate_plan' && actObj.date && Array.isArray(actObj.windows) && actObj.windows.length) {
      const parseHM = function (v) {
        if (typeof v === 'number') return v;
        const p = String(v).split(':');
        return (+p[0] || 0) * 60 + (+p[1] || 0);
      };
      let wins = actObj.windows.map(function (w) { return { s: parseHM(w.s), e: parseHM(w.e) }; }).filter(function (w) { return w.e > w.s; });
      if (actObj.date === t0) {
        const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
        const clipped = L.clipToNow(wins, nowMin);
        if (clipped.length) wins = clipped;
      }
      if (wins.length && L.plan_for(actObj.date)) {
        L.generatePlan(S, actObj.date, wins, { today: t0 });
        viewDate = actObj.date;
        return { plan: actObj.date };
      }
    } else if (actObj.type === 'mark_topic_done' && Array.isArray(actObj.topicIds)) {
      actObj.topicIds.forEach(function (id) {
        const tp = L.findTopic(S, id);
        if (tp) L.setTopicDone(S, tp, true);
      });
    } else if (actObj.type === 'add_task' && actObj.title) {
      const date = actObj.date || t0;
      const mins = Math.max(15, Math.round((+actObj.mins || 60) / 15) * 15);
      const sid = SUBJ[actObj.subject] ? actObj.subject : 'signal';
      if (!S.plans[date]) S.plans[date] = { windows: [], tasks: [], note: '', carry: [] };
      const tl = S.plans[date].tasks;
      const last = Math.min(tl.length ? tl[tl.length - 1].end + 10 : 19 * 60, 1410);
      const mins2 = Math.min(mins, 1440 - last);
      tl.push({ id: L.uid('t'), subject: sid, topic: null, title: actObj.title, start: last, end: last + mins2, mins: mins2, done: false, logged: 0, credited: 0 });
      viewDate = date;
      return { plan: date };
    } else if (actObj.type === 'log_session' && actObj.minutes) {
      const sid = SUBJ[actObj.subject] ? actObj.subject : 'signal';
      L.addSession(S, { subject: sid, minutes: +actObj.minutes, note: actObj.note || '', date: t0 });
    } else if (actObj.type === 'add_note' && (actObj.title || actObj.body)) {
      const remAt = String(actObj.reminderAt || '').trim();
      const folder = String(actObj.folder || (remAt ? 'Nhiệm vụ' : 'Cá nhân')).trim();
      if (!Array.isArray(notesData.folders)) notesData.folders = [];
      if (folder && notesData.folders.indexOf(folder) < 0) notesData.folders.push(folder);
      const n = {
        id: L.uid('n'),
        title: String(actObj.title || 'Ghi chú từ Edward').trim(),
        html: '<p>' + esc(String(actObj.body || '').trim()).replace(/\n/g, '</p><p>') + '</p>',
        folder: folder,
        fav: false,
        pinned: false,
        deleted: false,
        reminderAt: remAt,
        reminded: false,
        updatedAt: Date.now()
      };
      notesData.notes.unshift(n);
      saveNotesNow();
      toast('📝 Edward đã lưu vào Note (' + folder + ')' + (n.reminderAt ? ' · hẹn ' + fmtRemLabel(n.reminderAt) : '') + '!');
      return {};
    } else if (actObj.type === 'add_diary' && (actObj.body || actObj.content || actObj.text || actObj.title)) {
      const rawDate = String(actObj.date || '').trim();
      const dIso = (/^\d{4}-\d{2}-\d{2}$/.test(rawDate) && rawDate.slice(0, 4) === t0.slice(0, 4)) ? rawDate : t0;
      const ent = ensureDiaryEntry(dIso);
      const rawTitle = String(actObj.title || '').replace(/^(nhật\s*k[ýí]|diary)(\s*ngày\s*[\d\/\-]+)?\s*[:\-–—]?\s*/i, '').trim();
      const shortTitle = rawTitle.length > 42 ? (rawTitle.slice(0, 40).trim() + '…') : rawTitle;
      if (shortTitle && !ent.title) ent.title = shortTitle;
      const bodyStr = String(actObj.body || actObj.content || actObj.text || '').trim();
      if (bodyStr) {
        const addHtml = '<p>' + esc(bodyStr).replace(/\n/g, '</p><p>') + '</p>';
        ent.html = ent.html ? (ent.html + addHtml) : addHtml;
      }
      if (actObj.mood) ent.mood = String(actObj.mood).trim();
      ent.updatedAt = Date.now();
      diaryDate = dIso;
      saveDiaryNow();
      toast('📖 Edward đã lưu vào Nhật ký ngày ' + L.fmtDate(dIso) + '!');
      return {};
    } else if (actObj.type === 'add_alarm' && actObj.time) {
      const tm = String(actObj.time || '').trim().slice(0, 5);
      if (/^\d{1,2}:\d{2}$/.test(tm)) {
        const parts = tm.split(':');
        const hhmm = parts[0].padStart(2, '0') + ':' + parts[1].padStart(2, '0');
        const al = {
          id: L.uid('al'),
          time: hhmm,
          date: actObj.date && /^\d{4}-\d{2}-\d{2}$/.test(String(actObj.date)) ? String(actObj.date) : '',
          label: String(actObj.label || 'Báo thức Study Studio').trim(),
          repeat: actObj.repeat === 'daily' ? 'daily' : 'once',
          enabled: true,
          createdAt: Date.now()
        };
        if (!Array.isArray(alarmData.alarms)) alarmData.alarms = [];
        alarmData.alarms.unshift(al);
        saveAlarmsNow();
        toast('⏰ Edward đã đặt báo thức ' + hhmm + ' — ' + al.label + '!');
      }
      return {};
    } else if (actObj.type === 'add_exam') {
      const rawDt = String(actObj.date || '').trim();
      const exDate = normalizeExamDate(rawDt, t0);
      const exLabel = String(actObj.label || actObj.title || actObj.name || actObj.subject || '').trim();
      if (exDate && exLabel) {
        if (!Array.isArray(S.customExams)) S.customExams = [];
        const dup = S.customExams.some(function (x) { return x.date === exDate && L.fold(x.label) === L.fold(exLabel); });
        if (!dup) {
          S.customExams.push({
            id: L.uid('ex'),
            label: exLabel,
            kind: String(actObj.kind || 'Cuối kì').trim(),
            date: exDate,
            time: String(actObj.time || '').trim(),
            room: String(actObj.room || '').trim(),
            code: String(actObj.code || '').trim(),
            subject: actObj.subject || ''
          });
          save();
        }
        toast('🎓 Edward đã thêm lịch thi "' + exLabel + '" (' + L.fmtDate(exDate) + ') vào trang chủ!');
        return { addedExam: true };
      }
      return {};
    } else if (actObj.type === 'remove_exam' && actObj.label) {
      const target = L.fold(String(actObj.label || '').trim());
      if (Array.isArray(S.customExams)) {
        const before = S.customExams.length;
        S.customExams = S.customExams.filter(function (x) { return L.fold(x.label).indexOf(target) < 0; });
        if (S.customExams.length !== before) { save(); toast('🗑️ Edward đã xóa lịch thi khỏi trang chủ!'); }
      }
      return {};
    } else if (actObj.type === 'plan_gym_day') {
      const planned = planGymForDate(actObj.date || t0, actObj.split || '');
      if (planned) toast('🏋️ Đã lên lịch ' + planned.split + ' vào tab Hôm nay!');
      return {};
    } else if (actObj.type === 'log_gym' && Array.isArray(actObj.exercises) && actObj.exercises.length) {
      const savedLog = logGymWorkout({
        date: actObj.date || t0,
        split: actObj.split || 'Tập Gym',
        startTime: actObj.startTime || '',
        durationMin: +actObj.durationMin || 0,
        note: actObj.note || '',
        exercises: actObj.exercises,
        source: 'edward'
      });
      toast('🏋️ Edward đã lưu buổi ' + savedLog.split + ' vào bảng tiến độ Gym!');
      return { gymLog: savedLog };
    } else if (actObj.type === 'remember' && actObj.fact) {
      if (serverOK) {
        fetch('/api/memory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ add: String(actObj.fact) })
        }).then(function (r) { return r.json(); }).then(function (j) {
          if (j.memories) memories = j.memories;
          toast('Gemini đã ghi nhớ thêm vào Trí nhớ cá nhân');
        }).catch(function () {});
      }
    }
    return {};
  }

  function openMemoryModal() {
    openModal(
      '<div class="row" style="margin-bottom:12px"><div><div class="kicker">Personal Intelligence</div><h2 style="margin:0">Trí nhớ cá nhân của Edward</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="small muted" style="margin-bottom:14px">Edward luôn đọc danh sách này ở mọi cuộc trò chuyện để hiểu rõ hoàn cảnh, mục tiêu và phong cách của bạn (và cũng tự ghi thêm khi bạn chia sẻ điều mới).</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto;margin-bottom:14px">' +
        (memories.length ? memories.map(function (m, i) {
          return '<div class="row" style="align-items:flex-start;padding:9px 11px;background:var(--bg);border:1px solid var(--line);border-radius:8px">' +
            '<span class="small" style="flex:1">' + esc(m) + '</span>' +
            '<button type="button" class="btn sm ghost danger" data-act="delMemory" data-idx="' + i + '" title="Xóa ký ức này">✕</button>' +
          '</div>';
        }).join('') : '<div class="small muted">Chưa có trí nhớ nào.</div>') +
      '</div>' +
      '<div class="row">' +
        '<input type="text" id="newMemIn" placeholder="Thêm điều bạn muốn Edward luôn nhớ (vd: Thích giải thích bằng ví dụ đời thường...)" data-enter="addMemory" />' +
        '<button type="button" class="btn primary" data-act="addMemory" style="white-space:nowrap">Thêm</button>' +
      '</div>'
    );
  }

  function normalizeExamDate(raw, t0) {
    const s = String(raw || '').trim();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const t0Y = parseInt(t0.slice(0, 4), 10) || new Date().getFullYear();
    const t0M = parseInt(t0.slice(5, 7), 10) || (new Date().getMonth() + 1);
    const t0D = parseInt(t0.slice(8, 10), 10) || new Date().getDate();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) {
      let y = parseInt(m[1], 10), mo = parseInt(m[2], 10), dy = parseInt(m[3], 10);
      if (y === t0Y && (mo < t0M || (mo === t0M && dy < t0D)) && t0M >= 10 && mo <= 3) y = t0Y + 1;
      return y + '-' + pad(mo) + '-' + pad(dy);
    }
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?$/);
    if (m) {
      const dy = parseInt(m[1], 10), mo = parseInt(m[2], 10);
      let y = m[3] ? parseInt(m[3], 10) : t0Y;
      if (y < 100) y += 2000;
      if (!m[3] && (mo < t0M || (mo === t0M && dy < t0D))) y = t0Y + 1;
      if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return y + '-' + pad(mo) + '-' + pad(dy);
    }
    return '';
  }

  function tryFallbackAddExamFromUserText(userText) {
    const txt = String(userText || '').trim();
    if (!/(lịch\s*thi|ngày\s*thi|thi\s+môn|tôi\s+thi|mình\s+thi|có\s+thi)/i.test(txt)) return false;
    const dm = txt.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
    if (!dm) return false;
    const exDate = normalizeExamDate(dm[0], today());
    if (!exDate) return false;
    const tm = txt.match(/\b(\d{1,2})[:h](\d{2})?\b/i);
    const timeStr = tm ? (String(tm[1]).padStart(2, '0') + ':' + String(tm[2] || '00').padStart(2, '0')) : '';
    const rm = txt.match(/phòng\s+([A-Za-z0-9\-]+)/i);
    const roomStr = rm ? rm[1] : '';
    let label = txt
      .replace(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/g, ' ')
      .replace(/phòng\s+[A-Za-z0-9\-]+/ig, ' ')
      .replace(/\blúc\s+\d{1,2}[:h]\d{0,2}\b/ig, ' ')
      .replace(/^(thêm|bổ\s*sung|cập\s*nhật|tôi\s+có(\s+thêm)?|mình\s+có(\s+thêm)?|ngày|hôm)\s+/ig, ' ')
      .replace(/\b(lịch\s*thi|ngày\s*thi|tôi\s+thi|mình\s+thi|môn|nhé|nha|giúp\s+tôi|cho\s+tôi)\b/ig, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!label) label = 'Lịch thi mới';
    executeAiAction({ type: 'add_exam', date: exDate, label: label, kind: 'Cuối kì', time: timeStr, room: roomStr });
    return true;
  }

  function extractAndRunAiActions(rawReply) {
    let planDate;
    let addedExam = false;
    const cleanText = String(rawReply || '').replace(/```(?:action|json)\s*([\s\S]*?)```/gi, function (full, jsonBody) {
      try {
        const parsed = JSON.parse(jsonBody.trim());
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        if (!arr.some(function (x) { return x && typeof x.type === 'string'; })) return full;
        arr.forEach(function (item) {
          const res = executeAiAction(item);
          if (res.plan) planDate = res.plan;
          if (res.addedExam) addedExam = true;
        });
        return '';
      } catch (e) {
        return full;
      }
    }).trim();
    return { text: cleanText || rawReply, plan: planDate, addedExam: addedExam };
  }

  function openAiConfigModal() {
    const prov = aiCfg.provider || 'gemini';
    const defModels = { gemini: 'gemini-3.5-flash-lite', groq: 'llama-3.3-70b-versatile', openai: 'gpt-4o-mini', ollama: 'qwen2.5:7b' };
    openModal(
      '<div class="row" style="margin-bottom:14px"><div><div class="kicker">Trợ lý AI thật</div><h2 style="margin:0">Kết nối AI cho khung Chat</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="small muted" style="margin-bottom:14px">Khi gắn API key (lưu riêng trên máy bạn ở <code class="mono">data/ai_config.json</code>), bạn có thể tâm sự, hỏi bài trong tài liệu đã upload và nhờ AI tự xếp lịch học linh hoạt.</div>' +
      '<div class="form-grid">' +
        '<label class="small muted">Nhà cung cấp AI<select id="aiProv" data-act="aiProvChange">' +
          '<option value="gemini" ' + (prov === 'gemini' ? 'selected' : '') + '>Google Gemini (Có gói miễn phí — Khuyên dùng)</option>' +
          '<option value="groq" ' + (prov === 'groq' ? 'selected' : '') + '>Groq (Miễn phí, phản hồi siêu nhanh)</option>' +
          '<option value="openai" ' + (prov === 'openai' ? 'selected' : '') + '>OpenAI (GPT-4o-mini)</option>' +
          '<option value="ollama" ' + (prov === 'ollama' ? 'selected' : '') + '>Ollama (Chạy offline 100% trên máy)</option>' +
        '</select></label>' +
        '<label class="small muted" id="aiKeyWrap">API Key ' + (aiCfg.maskedKey ? '(đang lưu: <code class="mono">' + esc(aiCfg.maskedKey) + '</code> — để trống nếu giữ nguyên)' : '') +
          '<input type="password" id="aiKeyIn" placeholder="Dán API Key vào đây (VD: AIza...)" autocomplete="off">' +
        '</label>' +
        '<label class="small muted">Model<input type="text" id="aiModelIn" value="' + esc(aiCfg.model || defModels[prov]) + '" placeholder="gemini-2.5-flash"></label>' +
        '<label class="small muted">Base URL (tùy chọn, dùng cho Ollama hoặc proxy)<input type="text" id="aiBaseIn" value="' + esc(aiCfg.baseUrl || '') + '" placeholder="Để trống nếu dùng mặc định"></label>' +
      '</div>' +
      '<div class="small" style="background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:12px 0">' +
        '<b>Lấy Gemini API Key miễn phí trong 30 giây:</b> mở <a href="https://aistudio.google.com/apikey" target="_blank" style="color:var(--accent);font-weight:600">aistudio.google.com/apikey</a> → bấm <b>Create API key</b> → dán vào ô trên.' +
      '</div>' +
      '<div class="row wrap">' +
        '<button type="button" class="btn primary" data-act="saveAiConfig">Lưu & kích hoạt AI</button>' +
        (aiCfg.configured ? '<button type="button" class="btn ghost danger" data-act="clearAiConfig">Tắt AI (về Offline)</button>' : '') +
      '</div>'
    );
  }

  function msgHtml(m) {
    let h = '<div class="msg ' + m.role + '">' + (m.role === 'ai' ? '<div class="who">EDWARD</div>' : '') + md(m.text);
    if (m.plan && S.plans[m.plan]) {
      h += '<div class="plancard"><div class="kicker" style="margin-bottom:4px">' + L.fmtDate(m.plan) + '</div>' + S.plans[m.plan].tasks.map(function (t) {
        return '<div class="pr"><b>' + L.hm(t.start) + '–' + L.hm24(t.end) + '</b>' + pill(t.subject) + '<span>' + esc(t.title) + '</span></div>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  }
  function renderOneTimeGeminiBar() {
    if (aiCfg.configured) return '';
    return '<div style="padding:14px 18px;background:var(--warn-soft);border-bottom:1px solid #E7D09B;space-y:8px">' +
      '<div class="small" style="margin-bottom:8px"><b>Bật não Gemini cho khung Chat (chỉ làm đúng 1 lần, miễn phí 100%, không cần thẻ):</b></div>' +
      '<div class="row wrap" style="gap:8px;margin-bottom:10px">' +
        '<a href="https://aistudio.google.com/apikey" target="_blank" class="btn sm accent" style="text-decoration:none">' + ICON.ext + ' Bước 1: Mở trang lấy mã Google</a>' +
        '<span class="small muted">→ <b>Bước 2:</b> Bấm nút <b>Create API key</b> rồi bấm <b>Copy</b> dòng mã <code>AIza...</code></span>' +
      '</div>' +
      '<div class="row" style="max-width:560px">' +
        '<input type="password" id="inlineGeminiKey" placeholder="Bước 3: Dán dòng mã AIza... vào đây rồi bấm Kích hoạt" data-enter="saveInlineGemini" style="padding:7px 11px;font-size:13.5px" />' +
        '<button type="button" class="btn sm primary" data-act="saveInlineGemini" style="white-space:nowrap;padding:7px 14px">Kích hoạt vĩnh viễn</button>' +
      '</div>' +
    '</div>';
  }

  function viewChat() {
    const aiBadge = aiCfg.configured
      ? '<span class="small" style="display:inline-flex;align-items:center;gap:6px;color:var(--ok);font-weight:600"><span class="dot"></span>Edward · ' + esc((aiCfg.model || '3-flash').replace('-preview', '')) + '</span>'
      : '<span class="small muted" style="display:inline-flex;align-items:center;gap:6px"><span class="dot off"></span>Đang chờ Gemini Key</span>';
    return '<div class="card chat-wrap"><div class="chat-head"><div><div class="kicker">Edward · Bạn đồng hành &amp; Tâm sự</div><div class="small muted">Nghe ông tâm sự mọi chuyện, track lịch học + Gym và đọc tài liệu siêu nhanh</div></div>' +
      '<div class="row wrap">' + aiBadge +
      '<button type="button" class="btn sm" data-act="openMemory" title="Xem & chỉnh trí nhớ cá nhân của Edward">' + ICON.brain + ' Trí nhớ (' + memories.length + ')</button>' +
      (aiCfg.configured ? '<button type="button" class="btn sm ghost" data-act="openAiConfig" title="Đổi model hoặc API key">Model</button>' : '') + '</div></div>' +
      renderOneTimeGeminiBar() +
      '<div class="chat-msgs" id="chatMsgs">' + S.chat.map(msgHtml).join('') +
      (aiThinking ? '<div class="msg ai"><div class="who">EDWARD</div><span class="muted">Edward đang nhắn...</span></div>' : '') +
      '</div>' +
      '<div class="chat-in"><div class="chips" style="justify-content:flex-start;margin:0 0 8px">' +
      [
        { cmd: '/noti ', label: '/noti · Hẹn giờ ĐT' },
        { cmd: '/alarm ', label: '/alarm · Báo thức' },
        { cmd: '/note ', label: '/note · Ghi chú' },
        { cmd: '/gym ', label: '/gym · Tập Gym' },
        { cmd: '/me ', label: '/me · Nhật ký' },
        { cmd: '/clear', label: '/clear · Xóa chat' }
      ].map(function (c) {
        return '<button type="button" class="chip" style="font-weight:700;border-color:rgba(220,38,38,0.28);color:var(--accent-hover)" data-act="slashChip" data-cmd="' + esc(c.cmd) + '">' + esc(c.label) + '</button>';
      }).join('') +
      '</div><div class="row"><input type="text" id="chatIn" placeholder="Nhắn Edward hoặc gõ /alarm, /noti, /note, /gym, /me, /clear..." data-enter="chatSend"><button class="btn primary" data-act="chatSend" ' + (aiThinking ? 'disabled' : '') + '>Gửi</button></div></div></div>';
  }
  function scrollChat() { const e = $('#chatMsgs'); if (e) e.scrollTop = e.scrollHeight; }

  // ---------- TAB GEMINI CHÍNH THỨC (CÓ LỊCH SỬ NHIỀU CUỘC TRÒ CHUYỆN + CHẾ ĐỘ TẠM) ----------
  function openImportGemModal() {
    openModal(
      '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Đồng bộ thủ công từ gemini.google.com</div><h2 style="margin:0">Nhập cuộc trò chuyện từ Gemini web</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="small muted" style="margin-bottom:12px">Google không mở API kéo tự động lịch sử riêng tư từ <code>gemini.google.com</code>. Nếu có đoạn chat quan trọng trên Gemini Plus muốn đưa vào đây học tiếp, bạn copy nội dung đó rồi dán vào dưới đây nhé!</div>' +
      '<div class="form-grid">' +
        '<input type="text" id="impGemTitle" placeholder="Tiêu đề cuộc trò chuyện (VD: Ôn biến đổi Z với Gemini Plus)" />' +
        '<textarea id="impGemBody" rows="7" placeholder="Dán nội dung cuộc trò chuyện cũ từ gemini.google.com vào đây..."></textarea>' +
      '</div>' +
      '<div class="row wrap"><button type="button" class="btn primary" data-act="confirmImportGem">Lưu vào danh sách Gemini</button><button type="button" class="btn" data-act="openGeminiPlus">' + ICON.ext + ' Mở gemini.google.com</button></div>'
    );
  }

  function viewQuickGemini() {
    const activeThread = currentGemThread();
    const msgs = gemTempMode ? quickMsgs : (activeThread ? activeThread.msgs : []);
    const emptyHint = '<div class="empty" style="margin:auto"><div class="kicker" style="margin-bottom:6px">' + (gemTempMode ? 'Chế độ trò chuyện tạm thời' : 'Gemini 3 Flash · Trí thông minh cá nhân') + '</div>' +
      '<div style="font-size:24px;font-weight:700;color:var(--ink);margin-bottom:6px">' + (gemTempMode ? 'Hỏi câu vô tri, không lưu lịch sử.' : 'Chào Hiếu Sỹ, nay hỏi gì nào?') + '</div>' +
      '<div class="small muted" style="max-width:460px;margin:0 auto">' + (gemTempMode
        ? 'Cuộc trò chuyện này sẽ biến mất khi bạn làm mới hoặc tắt tab — tha hồ hỏi linh tinh mà không làm rác lịch sử.'
        : 'Mọi cuộc trò chuyện ở đây được <b>lưu tự động</b> vào thanh lịch sử bên trái (độc lập với tab Chat lịch học).') + '</div>' +
      '<div class="chips" style="margin-top:16px">' +
        ['Giải thích Biến đổi Z ngược thật trực quan', 'Tại sao ăn no xong lại buồn ngủ?', 'Tóm tắt 4 tính chất OOP kèm ví dụ code', 'Thời tiết Hà Nội ngày mai thế nào?'].map(function (c) {
          return '<button class="chip" data-act="quickChip" data-text="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') +
      '</div></div>';

    const sideHtml = '<aside class="gem-side">' +
      '<button type="button" class="btn primary" style="width:100%" data-act="newGemThread">+ Cuộc trò chuyện mới</button>' +
      '<button type="button" class="btn sm ' + (gemTempMode ? 'accent' : '') + '" style="width:100%" data-act="toggleGemTemp">' + (gemTempMode ? 'Đang bật: Chế độ Tạm' : 'Bật chế độ Tạm thời') + '</button>' +
      '<div class="kicker" style="margin-top:4px;padding:0 4px">Lịch sử Gemini (' + gemThreads.length + ')</div>' +
      '<div class="gem-threads">' +
        (gemThreads.length ? gemThreads.map(function (t) {
          const on = !gemTempMode && t.id === gemActiveId;
          return '<div class="gem-thread ' + (on ? 'on' : '') + '" data-act="pickGemThread" data-id="' + t.id + '">' +
            '<span class="gem-thread-title" title="' + esc(t.title) + '">' + esc(t.title) + '</span>' +
            '<button type="button" class="sc-chip-x" data-act="delGemThread" data-id="' + t.id + '" title="Xóa">✕</button>' +
          '</div>';
        }).join('') : '<div class="small muted" style="padding:8px 4px">Chưa có cuộc trò chuyện nào được lưu.</div>') +
      '</div>' +
      '<div style="border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:6px">' +
        '<button type="button" class="btn sm" style="width:100%" data-act="openImportGem">Nhập chat cũ từ Gemini</button>' +
        '<button type="button" class="btn sm ghost" style="width:100%" data-act="openGeminiPlus">' + ICON.ext + ' Mở lịch sử gemini.google.com</button>' +
      '</div>' +
    '</aside>';

    const mainHtml = '<div class="gem-main"><div class="chat-head"><div><div class="kicker">' + (gemTempMode ? 'Gemini · Tạm thời' : 'Gemini · ' + esc(activeThread ? activeThread.title : 'Cuộc trò chuyện mới')) + '</div><div class="small muted">Gemini 3 Flash · Trí nhớ cá nhân · Google Search</div></div>' +
      '<div class="row wrap">' +
        '<button type="button" class="btn sm" data-act="openMemory">' + ICON.brain + ' Trí nhớ (' + memories.length + ')</button>' +
        '<button type="button" class="btn sm ' + (quickUseMemory ? 'primary' : '') + '" data-act="toggleQuickMem">Cá nhân hóa: ' + (quickUseMemory ? 'Bật' : 'Tắt') + '</button>' +
        (gemTempMode && quickMsgs.length ? '<button type="button" class="btn sm ghost" data-act="clearQuick">Xóa tạm</button>' : '') +
      '</div></div>' +
      renderOneTimeGeminiBar() +
      '<div class="chat-msgs" id="quickMsgs">' +
        (msgs.length ? msgs.map(function (m) {
          return '<div class="msg ' + m.role + '">' + (m.role === 'ai' ? '<div class="who">GEMINI</div>' : '') + md(m.text) + '</div>';
        }).join('') : emptyHint) +
        (quickThinking ? '<div class="msg ai"><div class="who">GEMINI</div><span class="muted">Đang trả lời...</span></div>' : '') +
      '</div>' +
      '<div class="chat-in"><div class="row">' +
        '<input type="text" id="quickGemIn" placeholder="Hỏi Gemini bất cứ điều gì..." data-enter="quickGemSend">' +
        '<button class="btn primary" data-act="quickGemSend" ' + (quickThinking ? 'disabled' : '') + '>Gửi</button>' +
      '</div></div></div>';

    return '<div class="card gem-shell">' + sideHtml + mainHtml + '</div>';
  }
  function scrollQuick() { const e = $('#quickMsgs'); if (e) e.scrollTop = e.scrollHeight; }

  async function sendQuickGemini(text) {
    text = text.trim();
    if (!text || quickThinking) return;
    let targetList;
    if (gemTempMode) {
      targetList = quickMsgs;
    } else {
      let th = currentGemThread();
      if (!th) {
        th = { id: L.uid('g'), title: text.slice(0, 40), ts: Date.now(), msgs: [] };
        gemThreads.unshift(th);
        gemActiveId = th.id;
      } else if (!th.msgs.length) {
        th.title = text.slice(0, 40);
      }
      targetList = th.msgs;
    }
    targetList.push({ role: 'user', text: text });
    if (!gemTempMode) saveGemThreads();

    if (!serverOK || !aiCfg.configured) {
      targetList.push({
        role: 'bot',
        text: 'Dán **Gemini API Key miễn phí** vào ô vàng phía trên 1 lần duy nhất để hỏi thẳng tại đây nhé!'
      });
      if (!gemTempMode) saveGemThreads();
      render();
      return;
    }
    quickThinking = true;
    render();
    try {
      const hist = targetList.slice(0, -1).slice(-14);
      const r = await fetch('/api/ai-quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: hist, useMemory: quickUseMemory })
      });
      const j = await r.json();
      quickThinking = false;
      if (j.ok && j.reply) {
        const parsed = extractAndRunAiActions(j.reply);
        targetList.push({ role: 'ai', text: parsed.text });
      } else {
        targetList.push({ role: 'bot', text: j.error || 'Không gọi được Gemini, thử gửi lại nhé.' });
      }
      if (!gemTempMode) saveGemThreads();
    } catch (e) {
      quickThinking = false;
      targetList.push({ role: 'bot', text: 'Mất kết nối tới server cục bộ.' });
    }
    render();
  }

  async function sendChat(text) {
    text = text.trim();
    if (!text || aiThinking) return;

    // Lệnh nhanh /clear — xóa sạch lịch sử chat hiện tại ngay lập tức (không đụng Trí nhớ cá nhân / Note / Gym)
    if (/^\/clear\b/i.test(text)) {
      S.chat = [];
      save();
      render();
      toast('🧹 Đã xóa lịch sử trò chuyện Edward!');
      return;
    }

    // Xử lý các câu lệnh Slash Commands: /noti, /note, /gym, /me, /todo (nếu không có tag thì AI tự nhận diện)
    let aiPromptText = text;
    if (/^\/noti\b/i.test(text)) {
      const rest = text.replace(/^\/noti\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /noti — BẮT BUỘC tạo action add_note với "folder":"Nhiệm vụ" VÀ BẮT BUỘC điền "reminderAt":"YYYY-MM-DDTHH:MM" chính xác theo ngày giờ Việt Nam yêu cầu để hiện ở tab Hôm nay và đẩy chuông thông báo về điện thoại]: ' + rest;
    } else if (/^\/alarm\b/i.test(text)) {
      const rest = text.replace(/^\/alarm\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /alarm — BẮT BUỘC tạo Báo thức bằng action add_alarm với "time":"HH:MM" (24h), "date":"' + L.todayISO() + '" (hoặc ngày mai nếu người dùng nói sáng mai), "label":"...", "repeat":"once" hoặc "daily". TUYỆT ĐỐI KHÔNG dùng add_note]: ' + rest;
    } else if (/^\/note\b/i.test(text)) {
      const rest = text.replace(/^\/note\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /note — BẮT BUỘC lưu vào tab Note bằng action add_note; nếu là deadline/việc cần làm => folder "Nhiệm vụ", nếu là danh sách/kiến thức cá nhân => folder "Cá nhân"]: ' + rest;
    } else if (/^\/todo\b/i.test(text)) {
      const rest = text.replace(/^\/todo\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /todo — BẮT BUỘC lưu vào tab Note thư mục "Nhiệm vụ" bằng action add_note để hiện ở tab Hôm nay]: ' + rest;
    } else if (/^\/gym\b/i.test(text)) {
      const rest = text.replace(/^\/gym\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /gym — BẮT BUỘC xử lý vào tab Gym bằng action log_gym (nếu kể bài/tạ) hoặc plan_gym_day (nếu lên lịch tập)]: ' + rest;
    } else if (/^\/me\b/i.test(text)) {
      const rest = text.replace(/^\/me\b\s*/i, '').trim();
      aiPromptText = '[LỆNH /me — BẮT BUỘC lưu vào Nhật ký Diary bằng action add_diary với "date":"' + L.todayISO() + '" và "title" SIÊU NGẮN GỌN chỉ 2-5 từ, TUYỆT ĐỐI KHÔNG dùng add_note]: ' + rest;
    } else if (/(viết|ghi|lưu|thêm|chép)\s*(lại\s*)?(vào|ra)?\s*(nhật\s*k[ýí]|diary)|nhật\s*k[ýí]\s*hôm\s*nay/i.test(text)) {
      aiPromptText = '[YÊU CẦU VIẾT NHẬT KÝ — BẮT BUỘC dùng action add_diary với "date":"' + L.todayISO() + '" và "title" SIÊU NGẮN GỌN chỉ 2-5 từ (không ghi ngày tháng vào title), TUYỆT ĐỐI KHÔNG lưu vào add_note]: ' + text;
    } else if (/(thêm|có\s+thêm|bổ\s*sung|cập\s*nhật|đặt)\s*(một\s*)?(lịch\s*thi|ngày\s*thi|k[ỳì]\s*thi|lịch\s*kiểm\s*tra)|lịch\s*thi\s*(mới|môn)/i.test(text)) {
      aiPromptText = '[YÊU CẦU THÊM LỊCH THI — BẮT BUỘC dùng action add_exam với "date":"YYYY-MM-DD", "label":"Tên môn thi", "kind":"Cuối kì/Giữa kì/Kiểm tra", "time":"HH:MM" (nếu có), "room":"..." (nếu có) để hiện lên lịch trang chủ giống các lịch thi khác]: ' + text;
    }

    S.chat.push({ id: L.uid('m'), role: 'user', ts: Date.now(), text: text });
    notifyAndroidEdwardChat();
    if (tab !== 'chat') tab = 'chat';

    // Nếu đã kết nối AI thật (Gemini / Groq / OpenAI / Ollama)
    if (serverOK && aiCfg.configured) {
      aiThinking = true;
      render();
      try {
        const hist = S.chat.slice(0, -1).slice(-10).map(function (m) { return { role: m.role, text: m.text }; });
        const resp = await fetch('/api/ai-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: aiPromptText, stateSummary: buildStateSummaryForAI(), history: hist })
        });
        const data = await resp.json();
        aiThinking = false;
        if (data.ok && data.reply) {
          const parsed = extractAndRunAiActions(data.reply);
          if (!parsed.addedExam) tryFallbackAddExamFromUserText(text);
          S.chat.push({ id: L.uid('m'), role: 'ai', ts: Date.now(), text: parsed.text, plan: parsed.plan });
          save();
          render();
          return;
        }
        if (data.error) {
          S.chat.push({ id: L.uid('m'), role: 'bot', ts: Date.now(), text: 'Không gọi được AI (' + data.error + '). Mình tạm xử lý bằng bộ xếp lịch cục bộ nhé:' });
        }
      } catch (e) {
        aiThinking = false;
      }
    }

    // Chế độ cục bộ (offline) — đã fix chuẩn tiếng Việt
    const r = L.handleMessage(S, text, new Date());
    if (r.forAI) S.inbox.push({ id: L.uid('i'), kind: 'chat', text: text, ts: Date.now(), status: 'pending' });
    S.chat.push({ id: L.uid('m'), role: 'bot', ts: Date.now(), text: r.reply, plan: r.plan });
    if (r.plan) viewDate = r.plan;
    save();
    render();
  }

  // ---------- PROGRESS ----------
  function viewProgress() {
    const t0 = today();
    const ov = L.overallPct(S);
    const days = L.dailyMinutes(S, t0, 14);
    const bySub = L.minutesBySubject(S);
    const totMin = Object.keys(bySub).reduce(function (a, k) { return a + bySub[k]; }, 0);

    let h = '<div class="grid g2"><div class="card"><div class="kicker">Tổng quan</div><h2>Tiến độ toàn kì</h2><div class="donut-wrap">' +
      donut([{ v: ov, color: '#171614' }], 146, 15, 1, '<text x="73" y="80" text-anchor="middle" font-size="26" font-weight="600" fill="#171614">' + Math.round(ov * 100) + '%</text>') +
      '<div class="small"><div class="muted">Trung bình 6 học phần</div><div style="margin-top:10px" class="muted">Giữa kì Signal (hết Ch.5 · 21/12)</div><b class="mono" style="font-size:22px;color:var(--accent)">' + Math.round(L.gkPct(S) * 100) + '%</b>' +
      '<div class="muted" style="margin-top:8px">Vạch dọc trên thanh = tiến độ kỳ vọng.</div></div></div></div>' +
      '<div class="card"><div class="kicker">Phân bổ thời gian</div><h2>Giờ học theo môn</h2><div class="donut-wrap">' +
      donut(L.SUBJECTS.map(function (s) { return { v: bySub[s.id] || 0, color: s.color }; }), 146, 15, totMin || 1, '<text x="73" y="79" text-anchor="middle" font-size="18" font-weight="600" fill="#171614">' + L.fmtMin(totMin) + '</text>') +
      '<div class="legend" style="flex-direction:column;gap:6px">' + L.SUBJECTS.map(function (s) {
        return '<span><i style="background:' + s.color + '"></i>' + esc(s.short) + ' · <b class="mono">' + L.fmtMin(bySub[s.id] || 0) + '</b></span>';
      }).join('') + '</div></div></div></div>';

    h += '<div class="card" style="margin-top:16px"><div class="row wrap" style="margin-bottom:8px"><div><div class="kicker">Nhịp độ hàng ngày</div><h2 style="margin:0">14 ngày gần nhất</h2></div><span class="spacer"></span><span class="small muted">Đường nét đứt = mục tiêu 7,5h/ngày</span></div>' +
      stackedBars(days) + '<div class="legend" style="margin-top:8px">' + L.SUBJECTS.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.short) + '</span>'; }).join('') + '</div></div>';

    h += '<div style="margin:24px 0 12px"><div class="kicker">Chi tiết từng học phần</div><h2 style="margin:0">Danh sách môn & chủ đề</h2></div><div class="grid g2">' + L.SUBJECTS.map(function (s) {
      const p = L.subjectPct(S, s.id), e = L.expectedPct(s.id, t0);
      const list = S.topics[s.id] || [];
      const dn = list.filter(function (t) { return t.done; }).length;
      const diff = p - e;
      const status = diff >= -0.03 ? '<span style="color:var(--ok);font-weight:600">Đúng tiến độ</span>' : (diff > -0.12 ? '<span style="color:var(--warn);font-weight:600">Hơi chậm</span>' : '<span style="color:var(--bad);font-weight:600">Đang chậm</span>');
      return '<div class="card subj-card"><div class="row"><h3 style="margin:0;font-size:15.5px">' + esc(s.name) + '</h3><span class="spacer"></span><b class="mono" style="font-size:19px">' + Math.round(p * 100) + '%</b></div>' +
        '<div class="small muted" style="margin:4px 0 12px">Thi ' + L.fmtDate(s.final) + ' · ' + dn + '/' + list.length + ' chủ đề · ' + L.fmtMin(bySub[s.id] || 0) + ' · ' + status + '</div>' +
        '<div class="bar" style="--c:' + s.color + '"><i style="width:' + (p * 100) + '%"></i><u style="left:' + (e * 100) + '%"></u></div>' +
        '<details data-sid="' + s.id + '" ' + (openSubj[s.id] ? 'open' : '') + '><summary>Danh sách chủ đề (' + list.length + ')</summary>' +
        list.map(function (t) {
          return '<div class="topic ' + (t.done ? 'done' : '') + '"><input type="checkbox" data-act="toggleTopic" data-id="' + t.id + '" ' + (t.done ? 'checked' : '') + '><span class="nm">' + esc(t.name) + (t.tag === 'ck' ? ' <span class="muted">[CK]</span>' : '') + '</span><span class="muted small mono">' + Math.round(L.topicPct(t) * 100) + '% · ' + L.fmtMin(t.est) + '</span><button class="btn sm ghost danger" data-act="delTopic" data-id="' + t.id + '" data-sid="' + s.id + '">✕</button></div>';
        }).join('') +
        '<div class="row" style="margin-top:10px"><input type="text" id="nt-' + s.id + '" placeholder="Thêm chủ đề mới..." data-enter="addTopic" data-sid="' + s.id + '"><input type="number" id="ne-' + s.id + '" value="90" min="15" step="15" style="width:86px" title="phút ước tính"><button class="btn sm primary" data-act="addTopic" data-sid="' + s.id + '">Thêm</button></div></details></div>';
    }).join('') + '</div>';
    return h;
  }

  // ---------- DOCS (GỌN NHẸ + SPLIT-VIEW ĐỌC PDF/DOCX/MD & HỎI GEMINI TRỰC TIẾP) ----------
  function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function docExt(name) { return (String(name || '').split('.').pop() || '').toLowerCase(); }

  function isMobileDevice() {
    return window.innerWidth <= 960 || /Android|iPhone|iPad|iPod|Mobile|StudyStudioAndroid/i.test(navigator.userAgent || '');
  }

  function loadPdfJsLib() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = function () {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else reject(new Error('PDF.js không khởi tạo được'));
      };
      s.onerror = function () { reject(new Error('Không tải được trình đọc PDF')); };
      document.head.appendChild(s);
    });
  }

  async function renderPdfJsCurrentPage() {
    const canvas = document.getElementById('pdfMobCanvas');
    if (!canvas || !pdfJsDoc) return;
    try {
      const page = await pdfJsDoc.getPage(pdfJsPage);
      const wrap = canvas.parentElement;
      const availW = Math.max(280, (wrap ? wrap.clientWidth : window.innerWidth) - 16);
      const baseVp = page.getViewport({ scale: 1.0 });
      const fitScale = availW / baseVp.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.2);
      const vp = page.getViewport({ scale: fitScale * pdfJsScale * dpr });
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = Math.floor(availW * pdfJsScale) + 'px';
      canvas.style.height = Math.floor(baseVp.height * fitScale * pdfJsScale) + 'px';
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
    } catch (e) {}
  }

  async function ensurePdfJsLoaded(pdfUrl) {
    if (pdfJsUrl === pdfUrl && pdfJsDoc) {
      setTimeout(renderPdfJsCurrentPage, 30);
      return;
    }
    pdfJsUrl = pdfUrl;
    pdfJsDoc = null;
    pdfJsPage = 1;
    pdfJsTotal = 0;
    pdfJsScale = 1.0;
    pdfJsLoading = true;
    pdfJsError = '';
    render();
    try {
      const lib = await loadPdfJsLib();
      const resp = await fetch(pdfUrl, { credentials: 'include' });
      if (!resp.ok) throw new Error('Không tải được file (HTTP ' + resp.status + ')');
      const buf = await resp.arrayBuffer();
      const doc = await lib.getDocument({ data: buf }).promise;
      pdfJsDoc = doc;
      pdfJsTotal = doc.numPages || 1;
      pdfJsLoading = false;
      render();
      setTimeout(renderPdfJsCurrentPage, 40);
    } catch (e) {
      pdfJsLoading = false;
      pdfJsError = (e && e.message) ? e.message : 'Không đọc được file PDF này.';
      render();
    }
  }

  async function openDocReader(name) {
    openDocName = name;
    openDocText = '';
    openDocRawMode = false;
    openDocFullscreen = false;
    docMobilePane = 'doc';
    pdfJsUrl = ''; pdfJsDoc = null; pdfJsPage = 1; pdfJsTotal = 0; pdfJsScale = 1.0; pdfJsError = '';
    const ext = docExt(name);
    const isPdfLike = ['pdf', 'docx', 'doc', 'pptx', 'ppt'].indexOf(ext) >= 0;
    const isImg = ['png', 'jpg', 'jpeg', 'gif', 'webp'].indexOf(ext) >= 0;
    if (!docAiMsgs[name]) docAiMsgs[name] = [];
    if (!isPdfLike && !isImg) {
      openDocLoading = true;
      render();
      try {
        const r = await fetch('/api/doc-text?name=' + encodeURIComponent(name));
        if (r.ok) {
          const j = await r.json();
          openDocText = j.text || '';
        }
      } catch (e) {}
      openDocLoading = false;
    } else if (ext === 'pdf' && isMobileDevice()) {
      render();
      ensurePdfJsLoaded('/docs/' + encodeURIComponent(name));
      return;
    }
    render();
    scrollDocAi();
  }

  function scrollDocAi() { const e = $('#docAiMsgs'); if (e) e.scrollTop = e.scrollHeight; }

  async function sendDocAi(text) {
    text = String(text || '').trim();
    if (!text || !openDocName || docAiThinking) return;
    if (!docAiMsgs[openDocName]) docAiMsgs[openDocName] = [];
    docAiMsgs[openDocName].push({ role: 'user', text: text });
    notifyAndroidEdwardChat();
    docAiThinking = true;
    render();
    scrollDocAi();
    try {
      const hist = docAiMsgs[openDocName].slice(0, -1).slice(-10);
      const r = await fetch('/api/ai-doc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc: openDocName, message: text, history: hist })
      });
      const j = await r.json();
      docAiThinking = false;
      if (j.ok && j.reply) {
        docAiMsgs[openDocName].push({ role: 'ai', text: j.reply });
      } else {
        docAiMsgs[openDocName].push({ role: 'bot', text: j.error || 'Chưa gọi được Gemini đọc file này.' });
      }
      saveDocChatsNow();
    } catch (e) {
      docAiThinking = false;
      docAiMsgs[openDocName].push({ role: 'bot', text: 'Lỗi kết nối Cloud.' });
    }
    render();
    scrollDocAi();
  }

  function viewDocReaderStudio() {
    const name = openDocName;
    const ext = docExt(name);
    const url = '/docs/' + encodeURIComponent(name);
    const pdfUrl = ext === 'pdf' ? url : '/api/doc-pdf?name=' + encodeURIComponent(name);
    const msgs = docAiMsgs[name] || [];
    const isPdfLike = ['pdf', 'docx', 'doc', 'pptx', 'ppt'].indexOf(ext) >= 0;
    const isImg = ['png', 'jpg', 'jpeg', 'gif', 'webp'].indexOf(ext) >= 0;

    const mob = isMobileDevice();
    let stageHtml = '';
    if (ext === 'pdf' && mob) {
      if (pdfJsLoading) {
        stageHtml = '<div class="reader-stage light-doc"><div class="empty">Đang tải file PDF cho điện thoại...</div></div>';
      } else if (pdfJsError) {
        stageHtml = '<div class="reader-stage light-doc"><div class="empty"><div style="margin-bottom:10px">' + esc(pdfJsError) + '</div><a href="' + url + '" download="' + esc(name) + '" class="btn primary sm" style="text-decoration:none">📥 Tải file về mở</a></div></div>';
      } else {
        setTimeout(renderPdfJsCurrentPage, 30);
        stageHtml = '<div class="pdf-mob-bar">' +
          '<button type="button" class="btn sm" data-act="pdfMobPrev" ' + (pdfJsPage <= 1 ? 'disabled' : '') + '>‹ Trước</button>' +
          '<span class="small" style="font-weight:700;min-width:78px;text-align:center">Trang ' + pdfJsPage + ' / ' + (pdfJsTotal || '?') + '</span>' +
          '<button type="button" class="btn sm" data-act="pdfMobNext" ' + (pdfJsTotal && pdfJsPage >= pdfJsTotal ? 'disabled' : '') + '>Sau ›</button>' +
          '<button type="button" class="btn sm ghost" data-act="pdfMobZoomOut" title="Thu nhỏ">−</button>' +
          '<span class="small muted">' + Math.round(pdfJsScale * 100) + '%</span>' +
          '<button type="button" class="btn sm ghost" data-act="pdfMobZoomIn" title="Phóng to">+</button>' +
        '</div>' +
        '<div class="pdf-mob-wrap"><canvas id="pdfMobCanvas"></canvas></div>';
      }
    } else if (isPdfLike) {
      stageHtml = '<div class="reader-stage"><iframe src="' + pdfUrl + '#toolbar=1&navpanes=1" title="' + esc(name) + '"></iframe></div>';
    } else if (isImg) {
      stageHtml = '<div class="reader-stage"><img src="' + url + '" alt="' + esc(name) + '" /></div>';
    } else {
      const body = openDocLoading
        ? '<div class="empty">Đang tải nội dung tài liệu...</div>'
        : (openDocRawMode || ['cpp', 'c', 'h', 'java', 'py', 'json'].indexOf(ext) >= 0
          ? '<pre style="font-size:' + openDocZoom + 'px">' + esc(openDocText) + '</pre>'
          : '<div class="reader-doc-prose" style="font-size:' + openDocZoom + 'px">' + md(openDocText || '(File trống)') + '</div>');
      stageHtml = '<div class="reader-stage light-doc">' + body + '</div>';
    }

    const leftBar = '<div class="reader-bar">' +
      '<button type="button" class="btn sm" data-act="closeDocReader">← Quay lại</button>' +
      '<span class="doc-ext doc-desktop-only ' + esc(ext) + '">' + esc(ext || 'file') + '</span>' +
      '<b style="flex:1;min-width:80px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13.5px" title="' + esc(name) + '">' + esc(name) + '</b>' +
      (!isPdfLike && !isImg ? '<button type="button" class="btn sm ghost" data-act="docZoomOut">A-</button><button type="button" class="btn sm ghost" data-act="docZoomIn">A+</button><button type="button" class="btn sm ghost doc-desktop-only" data-act="docToggleRaw">' + (openDocRawMode ? 'Đọc đẹp' : 'Mã gốc') + '</button>' : '') +
      '<a href="' + url + '" download="' + esc(name) + '" class="btn sm ghost" style="text-decoration:none">Tải</a>' +
      '<a href="' + (isPdfLike ? pdfUrl : url) + '" target="_blank" class="btn sm ghost doc-desktop-only" style="text-decoration:none">' + ICON.ext + ' Tab mới</a>' +
      '<button type="button" class="btn sm ghost doc-desktop-only" data-act="toggleDocFullscreen">' + (openDocFullscreen ? 'Thu nhỏ' : 'Toàn màn hình') + '</button>' +
      '<button type="button" class="btn sm doc-desktop-only ' + (openDocHideAi ? 'primary' : '') + '" data-act="toggleDocAi">' + ICON.spark + ' ' + (openDocHideAi ? 'Mở hỏi AI' : 'Ẩn AI') + '</button>' +
    '</div>' +
    '<div class="reader-mobile-tabs">' +
      '<button type="button" class="btn sm ' + (docMobilePane === 'doc' ? 'primary' : '') + '" data-act="setDocMobPane" data-p="doc">📄 Đọc tài liệu</button>' +
      '<button type="button" class="btn sm ' + (docMobilePane === 'ai' ? 'primary' : '') + '" data-act="setDocMobPane" data-p="ai">✦ Hỏi Edward' + (msgs.length ? ' (' + msgs.length + ')' : '') + '</button>' +
    '</div>';

    const emptyAi = '<div class="empty" style="margin:auto;padding:20px 10px">' +
      '<div class="kicker" style="margin-bottom:6px">Edward đọc trực tiếp file này</div>' +
      '<div class="small muted">Bạn đang đọc <b>' + esc(name) + '</b>. Hỏi Edward bất kỳ công thức, trang nào hay nhờ tóm tắt ngay bên dưới!</div>' +
      '<div class="chips" style="margin-top:12px">' +
        ['Tóm tắt những ý quan trọng nhất trong tài liệu này', 'Liệt kê các công thức & định nghĩa cốt lõi cần nhớ', 'Tạo 5 câu trắc nghiệm ôn tập từ tài liệu này', 'Giải thích phần khó hiểu nhất bằng ví dụ dễ hiểu'].map(function (c) {
          return '<button type="button" class="chip" data-act="docAiChip" data-text="' + esc(c) + '">' + esc(c.replace(' trong tài liệu này', '').replace(' từ tài liệu này', '')) + '</button>';
        }).join('') +
      '</div></div>';

    const rightPanel = '<aside class="reader-ai">' +
      '<div class="chat-head" style="padding:10px 14px"><div><div class="kicker">Hỏi Gemini Flash Lite · Tài liệu</div><div class="small muted">Trả lời siêu nhanh · Tự lưu lịch sử theo file (' + msgs.length + ')</div></div>' +
        (msgs.length ? '<button type="button" class="btn sm ghost" data-act="clearDocAi">Xóa lịch sử</button>' : '') +
      '</div>' +
      '<div class="chat-msgs" id="docAiMsgs" style="padding:14px">' +
        (msgs.length ? msgs.map(function (m) {
          return '<div class="msg ' + m.role + '">' + (m.role === 'ai' ? '<div class="who">EDWARD · TÀI LIỆU</div>' : '') + md(m.text) + '</div>';
        }).join('') : emptyAi) +
        (docAiThinking ? '<div class="msg ai"><div class="who">EDWARD · TÀI LIỆU</div><span class="muted">Edward đang đọc tài liệu &amp; trả lời...</span></div>' : '') +
      '</div>' +
      '<div class="chat-in" style="padding:10px 12px"><div class="row">' +
        '<input type="text" id="docAiIn" placeholder="Hỏi Edward bất cứ gì về file đang mở..." data-enter="sendDocAi" />' +
        '<button type="button" class="btn sm primary" data-act="sendDocAi" ' + (docAiThinking ? 'disabled' : '') + '>Hỏi</button>' +
      '</div></div>' +
    '</aside>';

    return '<div class="card reader-shell ' + (openDocHideAi ? 'ai-hidden ' : '') + (openDocFullscreen ? 'fullscreen ' : '') + (docMobilePane === 'ai' ? 'mob-ai' : 'mob-doc') + '">' +
      '<div class="reader-left">' + leftBar + stageHtml + '</div>' +
      rightPanel +
    '</div>';
  }

  function viewDocs() {
    if (openDocName) return viewDocReaderStudio();

    const names = Object.keys(S.docs).filter(function (n) { return !serverOK || docFiles.some(function (f) { return f.name === n; }); });
    const order = L.SUBJECTS.map(function (s) { return s.id; }).concat(['misc']);

    // Thanh topbar siêu gọn: lọc môn bên trái + nút Upload nhỏ gọn bên phải!
    let h = '<div class="card docs-topbar" id="drop">' +
      '<div class="docs-filters">' +
        '<button type="button" class="btn sm ' + (docFilter === 'all' ? 'primary' : '') + '" data-act="setDocFilter" data-f="all">Tất cả (' + names.length + ')</button>' +
        L.SUBJECTS.map(function (s) {
          const c = names.filter(function (n) { return (S.docs[n].subject || 'misc') === s.id; }).length;
          return '<button type="button" class="btn sm ' + (docFilter === s.id ? 'primary' : '') + '" data-act="setDocFilter" data-f="' + s.id + '">' + esc(s.short) + (c ? ' (' + c + ')' : '') + '</button>';
        }).join('') +
      '</div>' +
      '<div class="row" style="gap:6px">' +
        '<select id="upSubj" style="width:auto;padding:5px 10px;font-size:12.5px"><option value="auto">Tự nhận môn</option>' + L.SUBJECTS.map(function (s) { return '<option value="' + s.id + '">' + esc(s.short) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn sm primary" data-act="pickFile" style="white-space:nowrap">+ Upload file</button>' +
        '<input type="file" id="fileIn" multiple class="hidden">' +
      '</div>' +
    '</div>';

    const groups = {};
    names.forEach(function (n) {
      const sid = S.docs[n].subject || 'misc';
      if (docFilter !== 'all' && sid !== docFilter) return;
      (groups[sid] = groups[sid] || []).push(n);
    });

    let renderedAny = false;
    order.forEach(function (sid) {
      if (!groups[sid] || !groups[sid].length) return;
      renderedAny = true;
      h += '<div class="card" style="margin-top:14px">' +
        '<div class="row" style="margin-bottom:6px">' + pill(sid) + '<h2 style="margin:0;font-size:18px">' + esc(SUBJ[sid].name) + '</h2><span class="spacer"></span><span class="small muted">' + groups[sid].length + ' tài liệu</span></div>' +
        groups[sid].map(function (n) {
          const f = docFiles.filter(function (x) { return x.name === n; })[0];
          const ext = docExt(n);
          return '<div class="doc-row" data-act="openDoc" data-name="' + esc(n) + '">' +
            '<span class="doc-ext ' + esc(ext) + '">' + esc(ext || 'file') + '</span>' +
            '<div style="flex:1;min-width:0">' +
              '<div class="doc-name" title="' + esc(n) + '">' + esc(n) + '</div>' +
              '<div class="small muted">' + (f ? fmtSize(f.size) : '') + ' · Bấm để đọc trực tiếp &amp; hỏi AI</div>' +
            '</div>' +
            '<select data-act="setDocSubj" data-name="' + esc(n) + '" onclick="event.stopPropagation()" style="width:auto;padding:4px 8px;font-size:12px">' +
              order.map(function (o) { return '<option value="' + o + '" ' + (o === sid ? 'selected' : '') + '>' + esc(SUBJ[o].short) + '</option>'; }).join('') +
            '</select>' +
            '<button type="button" class="btn sm primary" data-act="openDoc" data-name="' + esc(n) + '">Đọc &amp; Hỏi AI</button>' +
            '<button type="button" class="btn sm ghost danger" data-act="delDoc" data-name="' + esc(n) + '" title="Xóa">✕</button>' +
          '</div>';
        }).join('') +
      '</div>';
    });

    if (!renderedAny) {
      h += '<div class="card empty" style="margin-top:14px">Chưa có tài liệu nào trong mục này. Bấm <b>+ Upload file</b> ở góc trên phải hoặc kéo thả file trực tiếp vào đây!</div>';
    }
    return h;
  }

  async function uploadFiles(files) {
    if (!serverOK) { toast('Chưa kết nối được Cloud nên chưa upload được'); return; }
    const sel = ($('#upSubj') || {}).value || 'auto';
    const CHUNK = 384 * 1024;
    let n = 0;
    for (const f of files) {
      try {
        if (f.size > 50 * 1024 * 1024) {
          toast('File "' + f.name + '" lớn hơn 50MB, hãy nén nhẹ bớt trước nhé!');
          continue;
        }
        let uploadedName = f.name;
        if (isCloudHost || f.size > 1024 * 1024) {
          const total = Math.max(1, Math.ceil(f.size / CHUNK));
          for (let i = 0; i < total; i++) {
            const slice = f.slice(i * CHUNK, Math.min(f.size, (i + 1) * CHUNK));
            if (total > 2) toast('Đang tải "' + f.name.slice(0, 22) + '..." ' + Math.round(((i + 1) / total) * 100) + '%');
            const r = await fetch('/api/upload-chunk?name=' + encodeURIComponent(f.name) + '&idx=' + i + '&total=' + total + '&size=' + f.size, {
              method: 'POST',
              body: slice
            });
            const j = await r.json().catch(function () { return {}; });
            if (!r.ok || !j.ok) throw new Error(j.error || ('HTTP ' + r.status));
            if (j.name) uploadedName = j.name;
          }
        } else {
          const r = await fetch('/api/upload?name=' + encodeURIComponent(f.name), { method: 'POST', body: f });
          const j = await r.json().catch(function () { return {}; });
          if (!r.ok || !j.name) throw new Error(j.error || ('HTTP ' + r.status));
          uploadedName = j.name;
        }
        const sid = sel === 'auto' ? (L.detectSubject(L.fold(uploadedName)) || 'misc') : sel;
        S.docs[uploadedName] = { subject: sid, ts: Date.now(), status: 'added', summary: '', qa: [] };
        n++;
      } catch (e) {
        toast('Upload lỗi "' + f.name + '": ' + (e.message || 'Không gửi được'));
      }
    }
    const fi = $('#fileIn');
    if (fi) fi.value = '';
    await loadDocs();
    save(); render();
    if (n) toast('✓ Đã upload ' + n + ' tài liệu! Bấm vào file để đọc & hỏi AI ngay.');
  }

  // ---------- FOCUS (POMODORO + SOUNDCLOUD + STATS) ----------
  function activeIdleMins() {
    if (pomoTab === 'short') return 5;
    if (pomoTab === 'long') return 15;
    return cfg.mins;
  }
  function remainSec() {
    if (timer.status === 'run') return Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
    if (timer.status === 'pause') return timer.remainSec;
    if (timer.status === 'done') return 0;
    return activeIdleMins() * 60;
  }
  function fmtClock(s) { return L.pad(Math.floor(s / 60)) + ':' + L.pad(s % 60); }

  function topicOptions(sid, sel) {
    const list = (S.topics[sid] || []).slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); });
    return '<option value="">— Chủ đề khác (tự ghi) —</option>' + list.map(function (t) {
      return '<option value="' + t.id + '" ' + (t.id === sel ? 'selected' : '') + '>' + (t.done ? '✓ ' : '') + esc(t.name) + '</option>';
    }).join('');
  }

  // ---------- TAB SOUNDCLOUD 50/50 SPLIT (TRÁI: TÌM KIẾM CÓ ẢNH BÌA | PHẢI: KÊNH 1 CHẠM & PLAYLIST) ----------
  const SC_QUICK_PRESETS = [
    { label: 'Lofi Girl', url: 'https://soundcloud.com/lofi_girl', tag: 'Học bài' },
    { label: 'Chillhop', url: 'https://soundcloud.com/chillhopdotcom', tag: 'Tập trung' },
    { label: 'NCS Gym', url: 'https://soundcloud.com/nocopyrightsounds', tag: 'Tập Gym' },
    { label: 'Monstercat', url: 'https://soundcloud.com/monstercat', tag: 'Cày đêm' }
  ];

  function viewMusic() {
    ensureSoundCloudState();
    const sc = S.soundcloud;
    const pls = sc.playlists || [];
    const liked = sc.liked || [];
    const curObj = currentPlayingTrackObj();
    const curLiked = !!(curObj && isTrackLiked(curObj.url));

    let errHtml = '';
    if (scError) {
      errHtml = '<div class="small" style="background:var(--bad-soft);border:1px solid #F0C9BC;border-radius:10px;padding:10px 12px;margin-top:10px;color:var(--bad)"><b>' +
        esc(scError.reason === 'private_you_url' ? 'SoundCloud chặn link riêng tư /you/ — hãy tìm kiếm playlist công khai nhé.' : (scError.message || 'Không tải được link SoundCloud này.')) +
      '</b></div>';
    }

    // Top compact Now Playing bar + nút Like ♥ bài đang nghe!
    const hero = '<section class="sc-studio-hero">' +
      '<div style="flex:1;min-width:200px">' +
        '<div class="kicker" style="color:rgba(255,241,242,.88)">Soundcloud</div>' +
        '<h2 id="scStudioNowPlaying" style="margin:2px 0 0;color:#FFFFFF;font-size:21px">' + esc(scNowTrack || sc.activeLabel || 'Soundcloud') + '</h2>' +
      '</div>' +
      '<div class="row wrap" style="gap:7px">' +
        (sc.activeUrl
          ? '<button type="button" class="btn sm" style="background:rgba(255,255,255,.18);color:#FFFFFF;border-color:rgba(255,255,255,.3)" data-act="scPrev">' + ICON.prev + '</button>' +
            '<button type="button" class="btn sm" style="background:#FFFFFF;color:#B91C1C;font-weight:700" data-act="scTogglePlay" id="scStudioPlayBtn">' + (scIsPlaying ? ICON.pause + ' Tạm dừng' : ICON.play + ' Phát') + '</button>' +
            '<button type="button" class="btn sm" style="background:rgba(255,255,255,.18);color:#FFFFFF;border-color:rgba(255,255,255,.3)" data-act="scNext">' + ICON.next + '</button>' +
            '<button type="button" class="btn sm" id="scHeroLikeBtn" style="background:' + (curLiked ? '#FFFFFF' : 'rgba(255,255,255,.22)') + ';color:' + (curLiked ? '#DC2626' : '#FFFFFF') + ';border-color:rgba(255,255,255,.38);font-weight:700" data-act="scToggleLikeCurrent" title="Thêm bài đang nghe vào danh sách Yêu thích">' + (curLiked ? '♥ Đã thích' : '♡ Thích') + '</button>' +
            '<button type="button" class="btn sm" style="background:rgba(255,255,255,.18);color:#FFFFFF;border-color:rgba(255,255,255,.32);font-weight:700" data-act="scAddCurrentToAlarm" title="Thêm bài đang nghe vào danh sách nhạc báo thức">⏰ Báo thức</button>' +
            '<button type="button" class="btn sm" style="background:rgba(255,255,255,.12);color:#FFFFFF;border-color:rgba(255,255,255,.22)" data-act="scStop" title="Tắt nhạc">✕</button>'
          : '') +
      '</div>' +
    '</section>';

    // LEFT: Tìm kiếm Soundcloud + ảnh 4K thiên nhiên khi chưa tìm kiếm
    const searchResHtml = scSearching
      ? '<div class="small muted" style="padding:12px 2px">Đang tìm kiếm trên SoundCloud...</div>'
      : (scSearchResults.length ? '<div class="sc-search-results" style="max-height:460px">' + scSearchResults.map(renderScSearchResultItem).join('') + '</div>' : renderScNatureShowcase());

    const leftCol = '<div class="card">' +
      '<div class="row" style="margin-bottom:10px">' +
        '<div><div class="kicker">Tìm kiếm</div><h2 style="margin:2px 0 0;font-size:19px">Soundcloud</h2></div>' +
        '<span class="spacer"></span>' +
        ((scSearchQuery || scSearchResults.length) ? '<button type="button" class="btn sm ghost" data-act="scClearSearch" title="Đóng tìm kiếm để xem ảnh 4K">✕ Xóa tìm</button>' : '') +
      '</div>' +
      '<div class="row wrap" style="gap:7px;margin-bottom:10px">' +
        '<input type="text" id="scFocusSearchIn" value="' + esc(scSearchQuery) + '" placeholder="Tìm bài hát, ca sĩ, playlist..." data-enter="scFocusSearch" style="flex:1;min-width:150px" />' +
        '<select id="scFocusSearchType" style="width:auto">' +
          '<option value="tracks" ' + (scSearchType === 'tracks' ? 'selected' : '') + '>Bài hát</option>' +
          '<option value="sets" ' + (scSearchType === 'sets' ? 'selected' : '') + '>Playlist</option>' +
        '</select>' +
        '<button type="button" class="btn primary" data-act="scFocusSearch" style="white-space:nowrap">' + ICON.search + ' Tìm</button>' +
      '</div>' +
      '<div id="scFocusSearchResults">' + searchResHtml + '</div>' +
      errHtml +
    '</div>';

    // RIGHT — NỬA 1: Bài hát yêu thích (Like bất kỳ bài nào đang nghe hoặc ở tìm kiếm!)
    const likedCol = '<div class="card">' +
      '<div class="row" style="margin-bottom:10px">' +
        '<div><div class="kicker">Yêu thích (' + liked.length + ')</div><h3 style="margin:2px 0 0">❤️ Bài hát yêu thích</h3></div>' +
        '<span class="spacer"></span>' +
        (liked.length ? '<button type="button" class="btn sm primary" data-act="scPlayLiked" data-ti="0">' + ICON.play + ' Phát</button>' : '') +
      '</div>' +
      (liked.length ? '<div class="sc-liked-list">' + liked.map(function (t, ti) {
        const isCur = (scQueue.playlistId === '__liked__' && scQueue.idx === ti) || (sc.activeUrl && t.url === sc.activeUrl);
        return '<div class="sc-pl-track" style="' + (isCur ? 'background:#FFF1F2;border-radius:9px;padding:7px 8px' : 'padding:6px 4px') + '">' +
          scThumbHtml(t.thumb, true) +
          '<div style="flex:1;min-width:0;cursor:pointer" data-act="scPlayLiked" data-ti="' + ti + '">' +
            '<div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.title) + '</div>' +
            '<div class="small muted" style="font-size:11px">' + (isCur ? '● Đang phát' : esc(t.artist || 'SoundCloud')) + '</div>' +
          '</div>' +
          '<button type="button" class="btn sm ghost" data-act="scAddLikedToAlarm" data-ti="' + ti + '" title="Thêm vào nhạc báo thức" style="padding:4px 6px">⏰</button>' +
          '<button type="button" class="btn sm ghost sc-like-btn liked" data-act="scUnlikeIdx" data-ti="' + ti + '" title="Bỏ thích" style="padding:4px 7px">♥</button>' +
        '</div>';
      }).join('') + '</div>'
      : '<div class="empty small" style="padding:26px 10px">Chưa có bài hát yêu thích nào.<br/>Khi nghe bài bất kỳ, bấm nút <b>♡ Thích</b> để lưu thẳng vào đây nhé!</div>') +
    '</div>';

    // RIGHT — NỬA 2: TẤT CẢ Playlist (đồng bộ 1 kiểu thẻ "Bấm để phát" + xổ danh sách bài hát bên dưới khi bấm chọn!)
    const customPlCards = pls.map(function (pl) {
      const tracks = pl.tracks || [];
      const active = scOpenPlId === pl.id || scQueue.playlistId === pl.id;
      const thumb = (tracks[0] && tracks[0].thumb) ? tracks[0].thumb : '';
      return '<div class="sc-channel-card ' + (active ? 'on' : '') + '" data-act="scSelectCustomPl" data-id="' + esc(pl.id) + '">' +
        scThumbHtml(thumb, false) +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(pl.name) + '</div>' +
          '<div class="small muted" style="font-size:11px">' + (scQueue.playlistId === pl.id ? '● Đang phát' : 'Bấm để phát') + ' · ' + tracks.length + ' bài</div>' +
        '</div>' +
        '<button type="button" class="btn sm ghost danger" data-act="scDelPlaylist" data-id="' + esc(pl.id) + '" title="Xóa playlist" style="padding:4px 6px">✕</button>' +
      '</div>';
    }).join('');

    const savedPlCards = sc.saved.map(function (item, idx) {
      const active = scOpenSavedIdx === idx || (item.url === sc.activeUrl && !scError && !scQueue.playlistId);
      return '<div class="sc-channel-card ' + (active ? 'on' : '') + '" data-act="scPick" data-idx="' + idx + '">' +
        scThumbHtml(item.thumb, false) +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(item.label) + '</div>' +
          '<div class="small muted" style="font-size:11px">' + (item.url === sc.activeUrl && !scError ? '● Đang phát' : 'Bấm để phát') + '</div>' +
        '</div>' +
        '<button type="button" class="btn sm ghost danger" data-act="scDel" data-idx="' + idx + '" title="Xóa playlist" style="padding:4px 6px">✕</button>' +
      '</div>';
    }).join('');

    // Ngăn kéo hiện danh sách bài hát bên trong Playlist đang chọn để đổi bài ngay lúc nghe!
    let activeTrackDrawerHtml = '';
    if (scOpenPlId) {
      const openPl = pls.filter(function (p) { return p.id === scOpenPlId; })[0];
      if (openPl) {
        const tracks = openPl.tracks || [];
        activeTrackDrawerHtml = '<div class="sc-track-drawer">' +
          '<div class="row" style="gap:6px">' +
            '<div style="flex:1;min-width:0"><div class="kicker" style="color:var(--accent-hover)">Đang mở Playlist · ' + tracks.length + ' bài</div><b style="font-size:14px">' + esc(openPl.name) + '</b></div>' +
            '<button type="button" class="btn sm ghost" data-act="scClosePlDrawer">Đóng</button>' +
          '</div>' +
          '<div class="sc-track-drawer-list">' +
            (tracks.length ? tracks.map(function (t, ti) {
              const isCur = scQueue.playlistId === openPl.id && scQueue.idx === ti;
              const lk = isTrackLiked(t.url);
              return '<div class="sc-pl-track" style="' + (isCur ? 'background:#FFFFFF;border-radius:8px;padding:6px 8px;border:1px solid rgba(220,38,38,.25)' : '') + '">' +
                scThumbHtml(t.thumb, true) +
                '<div style="flex:1;min-width:0;cursor:pointer" data-act="scPlayCustomTrack" data-id="' + esc(openPl.id) + '" data-ti="' + ti + '">' +
                  '<div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.title) + '</div>' +
                  '<div class="small muted" style="font-size:11px">' + (isCur ? '● Đang phát' : esc(t.artist || 'SoundCloud')) + '</div>' +
                '</div>' +
                '<button type="button" class="btn sm ghost sc-like-btn ' + (lk ? 'liked' : '') + '" data-act="scLikePlTrack" data-id="' + esc(openPl.id) + '" data-ti="' + ti + '" title="Thích" style="padding:4px 6px">' + (lk ? '♥' : '♡') + '</button>' +
                '<button type="button" class="btn sm ghost" data-act="scAddPlTrackToAlarm" data-id="' + esc(openPl.id) + '" data-ti="' + ti + '" title="Báo thức" style="padding:4px 6px">⏰</button>' +
                '<button type="button" class="btn sm ghost danger" data-act="scDelTrackFromPl" data-id="' + esc(openPl.id) + '" data-ti="' + ti + '" title="Bỏ khỏi playlist" style="padding:4px 6px">✕</button>' +
              '</div>';
            }).join('') : '<div class="small muted" style="padding:8px 2px">Playlist trống — tìm bài bên trái rồi bấm <b>+ Playlist</b> để thêm nhé.</div>') +
          '</div>' +
        '</div>';
      }
    } else if (scOpenSavedIdx >= 0 && sc.saved[scOpenSavedIdx]) {
      const sv = sc.saved[scOpenSavedIdx];
      activeTrackDrawerHtml = '<div class="sc-track-drawer">' +
        '<div class="row" style="gap:6px">' +
          '<div style="flex:1;min-width:0"><div class="kicker" style="color:var(--accent-hover)">Bài hát trong Playlist SoundCloud' + (scWidgetSounds.length ? ' · ' + scWidgetSounds.length + ' bài' : '') + '</div><b style="font-size:14px">' + esc(sv.label) + '</b></div>' +
          '<button type="button" class="btn sm ghost" data-act="scClosePlDrawer">Đóng</button>' +
        '</div>' +
        '<div class="sc-track-drawer-list">' +
          (scWidgetSounds.length ? scWidgetSounds.map(function (t, ti) {
            const isCur = scWidgetSoundIdx === ti;
            const lk = t.url && isTrackLiked(t.url);
            return '<div class="sc-pl-track" style="' + (isCur ? 'background:#FFFFFF;border-radius:8px;padding:6px 8px;border:1px solid rgba(220,38,38,.25)' : '') + '">' +
              scThumbHtml(t.thumb, true) +
              '<div style="flex:1;min-width:0;cursor:pointer" data-act="scSkipWidgetTrack" data-ti="' + ti + '">' +
                '<div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.title) + '</div>' +
                '<div class="small muted" style="font-size:11px">' + (isCur ? '● Đang phát' : esc(t.artist || 'SoundCloud')) + '</div>' +
              '</div>' +
              (t.url ? '<button type="button" class="btn sm ghost sc-like-btn ' + (lk ? 'liked' : '') + '" data-act="scLikeWidgetTrack" data-ti="' + ti + '" title="Thích" style="padding:4px 6px">' + (lk ? '♥' : '♡') + '</button>' : '') +
              (t.url ? '<button type="button" class="btn sm ghost" data-act="scAlarmWidgetTrack" data-ti="' + ti + '" title="Báo thức" style="padding:4px 6px">⏰</button>' : '') +
            '</div>';
          }).join('') : '<div class="small muted" style="padding:10px 2px">Đang tải danh sách bài hát từ SoundCloud... (bấm lại hoặc chờ 1–2 giây sẽ hiện đầy đủ bài để chọn!)</div>') +
        '</div>' +
      '</div>';
    }

    const playlistCol = '<div class="card">' +
      '<div class="row" style="margin-bottom:8px">' +
        '<div><div class="kicker">Nghe nhanh</div><h3 style="margin:2px 0 0">🎵 Playlist</h3></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm primary" data-act="scCreatePlaylist">+ Tạo playlist</button>' +
      '</div>' +
      ((customPlCards || savedPlCards)
        ? '<div class="sc-channel-grid">' + customPlCards + savedPlCards + '</div>'
        : '<div class="empty small" style="padding:26px 10px">Chưa có playlist nào. Tìm <b>Playlist</b> ở khung bên trái rồi bấm <b>Lưu playlist</b> nhé!</div>') +
      activeTrackDrawerHtml +
    '</div>';

    return hero + '<div class="sc-split-grid">' + leftCol + '<div class="sc-right-split">' + likedCol + playlistCol + '</div></div>';
  }

  function viewFocus() {
    const t0 = today();
    const running = timer.status === 'run' || timer.status === 'pause';
    const isBreak = running ? (timer.mode === 'break') : (pomoTab !== 'focus');
    const dis = running ? 'disabled' : '';
    const activeTab = running ? (timer.mode === 'break' ? (timer.breakKind || 'short') : 'focus') : pomoTab;

    let timerCard = '<div class="focus-center-wrap"><div class="card timer-card">' +
      '<div class="row" style="justify-content:center;position:relative;margin-bottom:4px">' +
        '<div class="pomo-mode-bar">' +
          '<button type="button" class="pomo-mode-btn ' + (activeTab === 'focus' ? 'on' : '') + '" data-act="setPomoTab" data-m="focus" ' + dis + '>Pomodoro</button>' +
          '<button type="button" class="pomo-mode-btn ' + (activeTab === 'short' ? 'on brk' : '') + '" data-act="setPomoTab" data-m="short" ' + dis + '>Short Break</button>' +
          '<button type="button" class="pomo-mode-btn ' + (activeTab === 'long' ? 'on lbrk' : '') + '" data-act="setPomoTab" data-m="long" ' + dis + '>Long Break</button>' +
        '</div>' +
      '</div>' +
      '<div class="ring" id="ring">' + ringSvg() + '<div class="time"><b id="clock">' + fmtClock(remainSec()) + '</b><span class="muted small" id="clockSub">' + (activeTab === 'short' ? 'nghỉ ngắn 5 phút' : (activeTab === 'long' ? 'nghỉ dài 15 phút' : 'sẵn sàng')) + '</span></div></div>';

    if (savingSessionAi) {
      timerCard += '<div class="small muted" style="padding:12px 0;font-weight:600;color:var(--accent-hover)">✦ Edward đang đọc mô tả &amp; tự lưu thời gian vào đúng môn...</div>';
    } else {
      timerCard += (activeTab === 'focus'
        ? '<div class="presets">' + [25, 45, 50, 90].map(function (m) {
            return '<button class="btn sm ' + (cfg.mins === m ? 'on' : '') + '" data-act="preset" data-m="' + m + '" ' + dis + '>' + m + '′</button>';
          }).join('') +
            '<input type="number" id="customMin" value="' + cfg.mins + '" min="1" max="240" style="width:76px;padding:5px 8px" ' + dis + ' data-act="customMin" title="phút tùy chọn"></div>' +
            '<div class="form-grid">' +
              '<input type="text" id="fDraftNote" value="' + esc(running ? (timer.note || '') : (cfg.note || '')) + '" placeholder="Mô tả session học..." ' + dis + ' />' +
            '</div>'
        : '<div class="small muted" style="margin:4px 0 14px">' + (activeTab === 'short' ? 'Nghỉ ngắn <b>5 phút</b> — đứng dậy vươn vai, uống ngụm nước nhé!' : 'Nghỉ dài <b>15 phút</b> — thả lỏng hoàn toàn để nạp lại năng lượng!') + '</div>') +
        '<div class="row wrap" style="justify-content:center;gap:8px" id="timerBtns">' + timerButtons() +
          (running ? '<button type="button" class="btn sm accent" data-act="pomoOpenFs">⛶ Toàn màn hình</button>' : '<button type="button" class="btn sm ghost" data-act="testBell" title="Nghe thử chuông báo hết giờ">🔊 Thử chuông</button>') +
        '</div>';
    }
    timerCard += '</div></div>';

    // Phần bên dưới: Thống kê giờ học + Nhật ký phiên học + Toàn bộ Biểu đồ Tiến độ 6 môn!
    const from = statRange === 'today' ? t0 : (statRange === 'week' ? L.addDays(t0, -6) : null);
    const ss = L.sessionsBetween(S, from, t0).slice().sort(function (a, b) { return b.ts - a.ts; });
    const tot = ss.reduce(function (a, x) { return a + x.minutes; }, 0);
    const bySub = {}, byTopic = {};
    ss.forEach(function (x) {
      bySub[x.subject] = (bySub[x.subject] || 0) + x.minutes;
      const k = x.subject + '|' + (x.topicName || 'Khác');
      byTopic[k] = (byTopic[k] || 0) + x.minutes;
    });
    const days = {}; ss.forEach(function (x) { days[x.date] = 1; });
    const maxS = Math.max.apply(null, [1].concat(Object.keys(bySub).map(function (k) { return bySub[k]; })));

    const statsAndLog = '<div class="grid g2" style="margin-bottom:16px;align-items:start">' +
      '<div class="card"><div class="row wrap"><div><div class="kicker">Dữ liệu thực tế</div><h3 style="margin:0">Thống kê giờ học</h3></div><span class="spacer"></span>' +
        [['today', 'Hôm nay'], ['week', '7 ngày'], ['all', 'Tất cả']].map(function (r) {
          return '<button class="btn sm ' + (statRange === r[0] ? 'primary' : '') + '" data-act="range" data-r="' + r[0] + '">' + r[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="grid g3" style="margin:12px 0"><div class="stat-tile"><b>' + L.fmtMin(tot) + '</b><span class="small muted">Tổng giờ</span></div><div class="stat-tile"><b>' + ss.length + '</b><span class="small muted">Phiên</span></div><div class="stat-tile"><b>' + Object.keys(days).length + '</b><span class="small muted">Ngày học</span></div></div>' +
        (L.SUBJECTS.filter(function (s) { return bySub[s.id]; }).map(function (s) {
          return '<div class="hrow"><span class="lab">' + esc(s.short) + '</span><div class="bar" style="--c:' + s.color + '"><i style="width:' + (bySub[s.id] / maxS * 100) + '%"></i></div><span class="v">' + L.fmtMin(bySub[s.id]) + '</span></div>';
        }).join('') || '<div class="muted small">Chưa có phiên nào.</div>') +
      '</div>' +
      '<div class="card"><div class="kicker">Lịch sử</div><h3 style="margin:2px 0 8px">Nhật ký các phiên học</h3>' + (ss.length ? ss.slice(0, 25).map(function (x) {
        return '<div class="sess"><div class="row wrap">' + pill(x.subject) + '<b>' + esc(x.topicName || 'Chủ đề khác') + '</b><span class="muted small mono">' + L.fmtDate(x.date) + ' · ' + L.fmtMin(x.minutes) + '</span><span class="spacer"></span><button class="btn sm ghost danger" data-act="delSession" data-id="' + x.id + '">✕</button></div>' +
          (x.note ? '<div class="small" style="margin-top:5px;color:var(--ink-2)">' + esc(x.note) + '</div>' : '') + '</div>';
      }).join('') : '<div class="empty small">Chưa có phiên học nào. Gõ mô tả rồi bấm “Bắt đầu” để khởi động phiên đầu tiên.</div>') + '</div>' +
    '</div>';

    return timerCard + statsAndLog + viewProgress() + renderPomoFsOverlay();
  }

  function fmtHMS(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return L.pad(h) + ':' + L.pad(m) + ':' + L.pad(s);
  }

  function fmtEtaClock(rs) {
    const d = new Date(Date.now() + Math.max(0, rs) * 1000);
    return L.pad(d.getHours()) + ':' + L.pad(d.getMinutes());
  }

  function renderPomoFsOverlay() {
    if (!pomoFsOpen || (timer.status !== 'run' && timer.status !== 'pause')) return '';
    const rs = remainSec();
    const total = timer.totalSec || cfg.mins * 60;
    const doneFrac = total ? Math.min(1, Math.max(0, (total - rs) / total)) : 0;
    const remFrac = 1 - doneFrac;
    const pct = Math.round(doneFrac * 100);
    const r = 156, cc = 2 * Math.PI * r;
    const isPaused = timer.status === 'pause';

    return '<div class="pomo-fs-overlay" id="pomoFsOverlay">' +
      '<div class="pomo-fs-top">' +
        '<button type="button" class="btn sm" style="background:rgba(255,255,255,.12);color:#FFFFFF;border-color:rgba(255,255,255,.2)" data-act="pomoCloseFs">✕ Thu nhỏ</button>' +
        '<div class="pomo-fs-title">' + (timer.mode === 'break' ? 'Nghỉ giải lao' : 'Đồng hồ đếm ngược') + '</div>' +
        '<button type="button" class="btn sm" style="background:rgba(255,255,255,.12);color:#FFFFFF;border-color:rgba(255,255,255,.2)" data-act="pomoToggleBrowserFs" title="Bật/tắt toàn màn hình trình duyệt">⛶</button>' +
      '</div>' +
      '<div class="pomo-fs-center">' +
        '<div class="pomo-fs-ring' + (isPaused ? ' paused' : '') + '">' +
          '<svg viewBox="0 0 340 340">' +
            '<defs><linearGradient id="pomoGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#EF4444"/><stop offset="100%" stop-color="#F97316"/></linearGradient></defs>' +
            '<circle cx="170" cy="170" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="14"/>' +
            '<circle id="pomoFsArc" class="pomo-fs-arc" cx="170" cy="170" r="' + r + '" fill="none" stroke="url(#pomoGrad)" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + cc + '" stroke-dashoffset="' + (cc * (1 - remFrac)) + '"/>' +
          '</svg>' +
          '<div class="pomo-fs-readout">' +
            '<div class="pomo-fs-note">' + esc(timer.note || (timer.mode === 'break' ? 'Thả lỏng chút nhé!' : 'Tập trung hết mình')) + '</div>' +
            '<div class="pomo-fs-clock" id="pomoFsClock">' + fmtHMS(rs) + '</div>' +
            '<div class="pomo-fs-eta" id="pomoFsEta">🔔 ' + (isPaused ? 'Đang tạm dừng' : fmtEtaClock(rs)) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="pomo-fs-prog"><i id="pomoFsBar" style="width:' + pct + '%"></i><span id="pomoFsPct">' + pct + '%</span></div>' +
      '</div>' +
      '<div class="pomo-fs-controls">' +
        '<button type="button" class="pomo-btn pause" data-act="' + (isPaused ? 'resume' : 'pause') + '">' + (isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng') + '</button>' +
        '<button type="button" class="pomo-btn restart" data-act="pomoRestart">↻ Khởi động lại</button>' +
        '<button type="button" class="pomo-btn stop" data-act="finish">✓ Dừng &amp; Lưu</button>' +
      '</div>' +
    '</div>';
  }

  // ---------- TAB NOTE (3 CỘT CHUẨN HONOR NOTES + NHẮC NHỞ TO-DO VỀ ĐIỆN THOẠI) ----------
  function stripHtml(htmlStr) {
    return String(htmlStr || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function countWords(htmlStr) {
    const txt = stripHtml(htmlStr);
    return txt ? txt.split(/\s+/).length : 0;
  }
  function fmtNoteTime(ms) {
    const d = new Date(ms || Date.now());
    return L.pad(d.getDate()) + '/' + L.pad(d.getMonth() + 1) + ', ' + L.pad(d.getHours()) + ':' + L.pad(d.getMinutes());
  }
  function fmtRemLabel(remStr) {
    if (!remStr) return '';
    const p = remStr.split('T');
    if (p.length !== 2) return remStr;
    const dp = p[0].split('-');
    return dp[2] + '/' + dp[1] + ' ' + p[1];
  }
  function getFilteredNotes() {
    const q = L.fold(noteSearch.trim());
    return (notesData.notes || []).filter(function (n) {
      if (noteFilter === 'trash') { if (!n.deleted) return false; }
      else {
        if (n.deleted) return false;
        if (noteFilter === 'fav' && !n.fav) return false;
        if (noteFilter === 'reminder' && !n.reminderAt) return false;
        if (noteFilter.indexOf('folder:') === 0 && (n.folder || 'Chưa phân loại') !== noteFilter.slice(7)) return false;
      }
      if (q) {
        const hay = L.fold((n.title || '') + ' ' + stripHtml(n.html));
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      const pa = a.pinned ? 1 : 0, pb = b.pinned ? 1 : 0;
      if (pb !== pa) return pb - pa;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }
  function findNoteById(id) {
    return (notesData.notes || []).filter(function (n) { return n.id === id; })[0] || null;
  }
  function activeNoteObj() {
    return findNoteById(noteActiveId);
  }

  function dedupeNoteFolders() {
    if (!notesData) return false;
    if (!Array.isArray(notesData.folders)) notesData.folders = [];
    let changed = false;
    const canonMap = {};
    const out = [];
    const canonicalName = function (raw) {
      const s = String(raw || '').trim();
      const fl = L.fold(s);
      if (fl === 'nhiem vu' || fl === 'to-do list' || fl === 'todo list') return 'Nhiệm vụ';
      if (fl === 'ca nhan') return 'Cá nhân';
      return s;
    };
    notesData.folders.forEach(function (raw) {
      const c = canonicalName(raw);
      if (!c) { changed = true; return; }
      const k = L.fold(c);
      if (!canonMap[k]) {
        canonMap[k] = c;
        out.push(c);
      } else {
        changed = true;
      }
      if (c !== raw) changed = true;
    });
    if (!canonMap['nhiem vu']) { out.unshift('Nhiệm vụ'); canonMap['nhiem vu'] = 'Nhiệm vụ'; changed = true; }
    if (!canonMap['ca nhan']) { out.push('Cá nhân'); canonMap['ca nhan'] = 'Cá nhân'; changed = true; }
    (notesData.notes || []).forEach(function (n) {
      if (!n || !n.folder) return;
      const c = canonicalName(n.folder);
      const k = L.fold(c);
      const mapped = canonMap[k] || c;
      if (n.folder !== mapped) { n.folder = mapped; changed = true; }
    });
    if (changed) notesData.folders = out;
    return changed;
  }

  function openFolderActionMenu(folderName) {
    const others = (notesData.folders || []).filter(function (f) { return f !== folderName; });
    const cnt = (notesData.notes || []).filter(function (n) { return !n.deleted && (n.folder || '') === folderName; }).length;
    openModal(
      '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Thao tác thư mục · Chuột phải</div><h2 style="margin:0;font-size:18px">📁 ' + esc(folderName) + ' (' + cnt + ' ghi chú)</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="note-act-list">' +
        '<button type="button" class="note-act-item" data-act="folderMenuRename" data-folder="' + esc(folderName) + '"><span>✏️</span>Đổi tên thư mục</button>' +
        '<button type="button" class="note-act-item danger" data-act="folderMenuDelete" data-folder="' + esc(folderName) + '"><span>🗑️</span>Xóa thư mục (chuyển ghi chú về Cá nhân)</button>' +
      '</div>' +
      (others.length ? '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="kicker" style="margin-bottom:6px">🔗 Gộp toàn bộ thư mục này vào:</div><div class="row wrap" style="gap:6px">' +
        others.map(function (of) {
          return '<button type="button" class="btn sm" data-act="folderMenuMergeDo" data-from="' + esc(folderName) + '" data-to="' + esc(of) + '">→ Gộp vào ' + esc(of) + '</button>';
        }).join('') +
      '</div></div>' : '')
    );
  }

  function openNoteActionMenu(id) {
    const n = findNoteById(id);
    if (!n) return;
    const folders = (notesData.folders || ['Nhiệm vụ', 'Cá nhân']).concat(['Chưa phân loại']);
    const folderPills = folders.map(function (f) {
      const on = (n.folder || 'Chưa phân loại') === f;
      return '<button type="button" class="btn sm ' + (on ? 'primary' : '') + '" data-act="noteMenuMove" data-id="' + n.id + '" data-folder="' + esc(f) + '">' + esc(f) + '</button>';
    }).join('');
    openModal(
      '<div class="row" style="margin-bottom:8px"><div><div class="kicker">Thao tác nhanh ghi chú</div><h2 style="margin:0;font-size:17px">' + esc(n.title || 'Ghi chú chưa đặt tên') + '</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      '<div class="note-act-list">' +
        '<button type="button" class="note-act-item" data-act="noteMenuPin" data-id="' + n.id + '"><span>📌</span>' + (n.pinned ? 'Bỏ ghim ưu tiên' : 'Ghim ưu tiên lên đầu') + '</button>' +
        '<button type="button" class="note-act-item" data-act="noteMenuFav" data-id="' + n.id + '"><span>⭐</span>' + (n.fav ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích') + '</button>' +
        '<button type="button" class="note-act-item" data-act="noteMenuRem" data-id="' + n.id + '"><span>🔔</span>' + (n.reminderAt ? 'Sửa deadline (' + fmtRemLabel(n.reminderAt) + ')' : 'Đặt deadline / lời nhắc') + '</button>' +
        (!n.deleted ? '<button type="button" class="note-act-item" data-act="noteMenuMergePick" data-id="' + n.id + '"><span>🔗</span>Gộp với ghi chú khác...</button>' : '') +
        (n.deleted
          ? '<button type="button" class="note-act-item" data-act="noteMenuRestore" data-id="' + n.id + '"><span>♻️</span>Khôi phục ghi chú</button>' +
            '<button type="button" class="note-act-item danger" data-act="noteMenuPurge" data-id="' + n.id + '"><span>🗑️</span>Xóa vĩnh viễn</button>'
          : '<button type="button" class="note-act-item danger" data-act="noteMenuTrash" data-id="' + n.id + '"><span>🗑️</span>Xóa ghi chú</button>') +
      '</div>' +
      (!n.deleted ? '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="kicker" style="margin-bottom:6px">Chuyển thư mục (hoặc kéo thả trực tiếp vào thư mục)</div><div class="row wrap" style="gap:6px">' + folderPills + '</div></div>' : '')
    );
  }

  function urlB64ToU8(base64String) {
    const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
    const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function ensureNativePushSubscribed(interactive) {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
      if (interactive && 'Notification' in window && Notification.permission !== 'granted') {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return false;
      }
      if (!('Notification' in window) || Notification.permission !== 'granted') return false;
      const reg = await navigator.serviceWorker.ready;
      if (!reg || !reg.pushManager) return false;
      const kr = await fetch('/api/push-public-key');
      if (!kr.ok) return false;
      const kj = await kr.json();
      if (!kj || !kj.publicKey) return false;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToU8(kj.publicKey)
        });
      }
      if (!sub) return false;
      await fetch('/api/push-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), ua: navigator.userAgent || '' })
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function fireNativeNotification(title, body, noteId) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const opts = {
      body: String(body || 'Đã tới giờ nhắc nhở!').slice(0, 220),
      icon: '/icon-192.png',
      badge: '/favicon-32x32.png',
      vibrate: [220, 100, 220],
      silent: false,
      requireInteraction: true,
      tag: 'study-studio-rem-' + (noteId || Date.now()),
      renotify: true,
      data: { noteId: noteId || '' },
      actions: noteId ? [
        { action: 'done', title: 'Hoàn thành' },
        { action: 'snooze', title: 'Báo lại' }
      ] : []
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(function (reg) {
        if (reg && reg.showNotification) reg.showNotification(title || 'Nhắc nhở', opts);
        else new Notification(title || 'Nhắc nhở', opts);
      }).catch(function () {
        try { new Notification(title || 'Nhắc nhở', opts); } catch (e) {}
      });
    } else {
      try { new Notification(title || 'Nhắc nhở', opts); } catch (e) {}
    }
    return true;
  }

  function checkLocalNoteReminders() {
    // Trên Cloud: để Cloudflare Cron (chạy mỗi 1 phút 24/7) tự đẩy Native Web Push tới TẤT CẢ thiết bị (Honor + Laptop).
    // Tuyệt đối không để Laptop đánh dấu reminded=true trước làm Cloud bỏ qua không đẩy về điện thoại!
    if (isCloudHost) return;
    if (!notesData || !Array.isArray(notesData.notes)) return;
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const nowStr = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    let changed = false;
    notesData.notes.forEach(function (n) {
      if (n.deleted || !n.reminderAt || n.reminded) return;
      if (n.reminderAt <= nowStr) {
        const cleanBody = stripHtml(n.html) || 'Kiểm tra ghi chú của bạn trên Study Studio!';
        fireNativeNotification('Nhắc nhở', n.title || cleanBody, n.id);
        toast('🔔 Nhắc nhở: ' + (n.title || cleanBody.slice(0, 40)));
        n.reminded = true;
        changed = true;
      }
    });
    if (changed) {
      saveNotesNow();
      if (tab === 'notes') render();
    }
  }

  function downloadReminderIcs(note) {
    if (!note || !note.reminderAt) return;
    const p = note.reminderAt.split('T');
    if (p.length !== 2) return;
    const dt = p[0].replace(/-/g, '') + 'T' + p[1].replace(/:/g, '') + '00';
    const title = (note.title || 'Nhắc nhở Study Studio').replace(/\r?\n/g, ' ');
    const desc = stripHtml(note.html).replace(/\r?\n/g, ' ').slice(0, 300);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Study Studio//Hiếu Sỹ//VI',
      'BEGIN:VEVENT',
      'UID:' + note.id + '@studystudio',
      'DTSTART:' + dt,
      'DTEND:' + dt,
      'SUMMARY:' + title,
      'DESCRIPTION:' + desc,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + title,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nhac-nho-' + p[0] + '.ics';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function openReminderModal() {
    const cur = activeNoteObj();
    if (!cur) return;
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const now = new Date();
    const curDate = (cur.reminderAt && cur.reminderAt.split('T')[0]) || L.todayISO();
    const curTime = (cur.reminderAt && cur.reminderAt.split('T')[1]) || (pad((now.getHours() + 1) % 24) + ':00');
    const tomIso = L.addDays(L.todayISO(), 1);
    const in30 = new Date(now.getTime() + 30 * 60000);
    const in30Str = in30.getFullYear() + '-' + pad(in30.getMonth() + 1) + '-' + pad(in30.getDate()) + 'T' + pad(in30.getHours()) + ':' + pad(in30.getMinutes());

    const permBanner = perm === 'granted'
      ? '<div class="small" style="background:var(--ok-soft);color:var(--ok);border-radius:10px;padding:9px 12px;margin-bottom:12px;font-weight:600">✓ Đã bật quyền thông báo trực tiếp trên thiết bị này.</div>'
      : (perm === 'denied'
        ? '<div class="small" style="background:var(--bad-soft);color:var(--bad);border-radius:10px;padding:9px 12px;margin-bottom:12px">⚠ Trình duyệt đang chặn thông báo. Hãy vào Cài đặt trang web → Thông báo → Cho phép để nhận chuông báo nhé.</div>'
        : '<div class="row" style="background:var(--accent-soft);border:1px solid var(--line-strong);border-radius:10px;padding:9px 12px;margin-bottom:12px"><span class="small" style="flex:1">Cho phép Study Studio gửi thông báo nhắc nhở trên thiết bị này?</span><button type="button" class="btn sm primary" data-act="remReqPerm" style="white-space:nowrap">🔔 Cho phép</button></div>');

    openModal(
      '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Đặt lời nhắc</div><h2 style="margin:0;font-size:18px">' + esc(cur.title || 'Ghi chú chưa đặt tên') + '</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
      permBanner +
      '<div class="kicker" style="margin-bottom:6px">Chọn nhanh</div>' +
      '<div class="rem-presets">' +
        '<button type="button" class="rem-preset-btn" data-act="remPreset" data-val="' + in30Str + '"><b>Sau 30 phút nữa</b><span>' + fmtRemLabel(in30Str) + '</span></button>' +
        '<button type="button" class="rem-preset-btn" data-act="remPreset" data-val="' + L.todayISO() + 'T20:00"><b>Tối nay</b><span>20:00 · Hôm nay</span></button>' +
        '<button type="button" class="rem-preset-btn" data-act="remPreset" data-val="' + tomIso + 'T08:00"><b>Sáng mai</b><span>08:00 · ' + tomIso.slice(8, 10) + '/' + tomIso.slice(5, 7) + '</span></button>' +
        '<button type="button" class="rem-preset-btn" data-act="remPreset" data-val="' + tomIso + 'T11:00"><b>Trưa mai</b><span>11:00 · ' + tomIso.slice(8, 10) + '/' + tomIso.slice(5, 7) + '</span></button>' +
      '</div>' +
      '<div class="kicker" style="margin-bottom:6px">Hoặc chọn Ngày &amp; Thời gian cụ thể</div>' +
      '<div class="grid g2" style="margin-bottom:14px">' +
        '<label class="small muted">Ngày nhắc<input type="date" id="remDateIn" value="' + esc(curDate) + '" style="margin-top:4px" /></label>' +
        '<label class="small muted">Thời gian<input type="time" id="remTimeIn" value="' + esc(curTime) + '" style="margin-top:4px" /></label>' +
      '</div>' +
      '<div class="row wrap">' +
        '<button type="button" class="btn primary" data-act="remSaveCustom">🔔 Lưu deadline</button>' +
        (cur.reminderAt ? '<button type="button" class="btn ghost danger" data-act="remClear">Bỏ lời nhắc</button>' : '') +
        (cur.reminderAt ? '<button type="button" class="btn sm" data-act="remExportIcs" title="Thêm chuông báo vào Lịch mặc định của điện thoại">📅 Lưu Lịch máy</button>' : '') +
      '</div>' +
      '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line)">' +
        '<div class="kicker" style="margin-bottom:4px">📱 Thông báo trực tiếp của Study Studio (không cần app ngoài)</div>' +
        '<div class="small muted" style="margin-bottom:8px">Báo trực tiếp kèm nút <b>Hoàn thành</b> / <b>Báo lại (+15p)</b> và dùng <b>âm thanh mặc định</b> của điện thoại kể cả khi đóng app.</div>' +
        '<div class="row wrap" style="gap:6px">' +
          '<button type="button" class="btn sm" data-act="remReqPerm">🔔 Kết nối thiết bị này</button>' +
          '<button type="button" class="btn sm accent" data-act="remTestPush">🔔 Bắn thử thông báo ngay</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderNotesListInPlace() {
    const el = $('#notesListDom');
    if (!el) return;
    const list = getFilteredNotes();
    if (!list.length) {
      el.innerHTML = '<div class="empty small" style="padding:26px 10px">Chưa có ghi chú nào trong mục này.</div>';
      return;
    }
    el.innerHTML = list.map(function (n) {
      const on = n.id === noteActiveId;
      const prev = stripHtml(n.html) || 'Chưa có nội dung...';
      return '<div class="note-card ' + (on ? 'on ' : '') + (n.pinned ? 'pinned' : '') + '" draggable="true" data-act="selectNote" data-id="' + n.id + '">' +
        '<div class="row" style="gap:4px">' +
          (n.pinned ? '<span title="Ưu tiên" style="font-size:12px">📌</span>' : '') +
          '<div class="note-card-title" style="flex:1">' + esc(n.title || 'Ghi chú chưa đặt tên') + '</div>' +
          (n.fav ? '<span style="color:#EAB308;font-size:13px">★</span>' : '') +
        '</div>' +
        '<div class="note-card-prev">' + esc(prev) + '</div>' +
        '<div class="note-card-meta">' +
          '<span>' + esc(n.folder || 'Chưa phân loại') + '</span>' +
          '<span>· ' + fmtNoteTime(n.updatedAt) + '</span>' +
          (n.reminderAt ? '<span class="note-rem-pill ' + (n.reminded ? 'sent' : '') + '">⏰ ' + fmtRemLabel(n.reminderAt) + (n.reminded ? ' ✓' : '') + '</span>' : '') +
        '</div>' +
      '</div>';
    }).join('');
  }

  function viewAlarmsInner() {
    const alarms = Array.isArray(alarmData.alarms) ? alarmData.alarms : [];
    const tracks = Array.isArray(alarmData.tracks) ? alarmData.tracks : [];
    const alarmsHtml = alarms.length ? alarms.map(function (al) {
      return '<div class="row" style="padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:' + (al.enabled ? '#FFFFFF' : 'var(--surface-2)') + ';opacity:' + (al.enabled ? '1' : '.62') + ';gap:12px">' +
        '<div style="min-width:74px;font-size:26px;font-weight:800;letter-spacing:-.02em;color:' + (al.enabled ? 'var(--accent-hover)' : 'var(--muted)') + '">' + esc(al.time || '06:30') + '</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(al.label || 'Báo thức') + '</div>' +
          '<div class="small muted">' + (al.repeat === 'daily' ? 'Lặp hằng ngày' : (al.date ? 'Ngày ' + L.fmtDate(al.date) : '1 lần')) + ' · Nhạc SoundCloud ngẫu nhiên</div>' +
        '</div>' +
        '<button type="button" class="btn sm ' + (al.enabled ? 'primary' : '') + '" data-act="toggleAlarm" data-id="' + esc(al.id) + '">' + (al.enabled ? 'Đang bật' : 'Đã tắt') + '</button>' +
        '<button type="button" class="btn sm ghost danger" data-act="deleteAlarm" data-id="' + esc(al.id) + '" title="Xóa báo thức">✕</button>' +
      '</div>';
    }).join('') : '<div class="empty small" style="padding:22px 12px">Chưa có báo thức nào. Bấm <b>+ Thêm báo thức</b> hoặc gõ <code>/alarm 6h30 dậy ôn Signal</code> ở tab Edward nhé!</div>';

    const tracksHtml = tracks.length ? tracks.map(function (t, idx) {
      return '<div class="row" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;gap:8px;background:#FFFFFF">' +
        scThumbHtml(t.thumb, true) +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:600;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(t.title) + '</div>' +
          '<div class="small muted" style="font-size:11.5px">' + esc(t.artist || 'SoundCloud') + '</div>' +
        '</div>' +
        '<button type="button" class="btn sm ghost" data-act="playAlarmTrack" data-idx="' + idx + '" title="Nghe thử">' + ICON.play + '</button>' +
        '<button type="button" class="btn sm ghost danger" data-act="delAlarmTrack" data-idx="' + idx + '" title="Xóa khỏi list báo thức">✕</button>' +
      '</div>';
    }).join('') : '<div class="small muted" style="padding:10px 2px">Chưa có bài nhạc báo thức nào — sang tab <b>SoundCloud</b> nghe bài nào thích thì bấm nút <b>⏰ Đặt nhạc báo thức</b> nhé!</div>';

    return '<div style="display:flex;flex-direction:column;gap:14px;padding:4px 2px">' +
      '<div class="row wrap" style="gap:8px">' +
        '<div><div class="kicker">Báo thức thông minh · Nhạc SoundCloud ngẫu nhiên</div><h2 style="margin:2px 0 0;font-size:20px">⏰ Báo thức</h2></div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn primary sm" data-act="openAddAlarm">+ Thêm báo thức</button>' +
      '</div>' +
      '<div class="row" style="padding:12px 14px;border:1px solid rgba(220,38,38,0.28);border-radius:14px;background:#FFF5F5;gap:12px">' +
        '<div style="font-size:22px">🔥</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700;font-size:14px;color:var(--accent-hover)">Chế độ thúc học 2h: "HỌC NGAY ĐI"</div>' +
          '<div class="small muted">Mỗi 2 tiếng không nhắn Edward sẽ báo "HỌC NGAY ĐI". Nếu chưa bấm <b>Hoàn thành</b>, cứ <b>5 phút</b> nhắc tiếp 1 lần!</div>' +
        '</div>' +
        '<button type="button" class="btn sm ' + (studyNudgeEnabled ? 'primary' : '') + '" data-act="toggleStudyNudge">' + (studyNudgeEnabled ? 'Đang bật' : 'Đã tắt') + '</button>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' + alarmsHtml + '</div>' +
      '<div style="border-top:1px dashed var(--line);padding-top:12px">' +
        '<div class="row" style="margin-bottom:8px">' +
          '<div><div class="kicker">Nhạc chuông SoundCloud (' + tracks.length + ' bài)</div><div class="small muted">Khi báo thức kêu sẽ tự động phát ngẫu nhiên 1 bài trong danh sách này</div></div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' + tracksHtml + '</div>' +
      '</div>' +
    '</div>';
  }

  function viewNotes() {
    const allLive = (notesData.notes || []).filter(function (n) { return !n.deleted; });
    const favCnt = allLive.filter(function (n) { return n.fav; }).length;
    const remCnt = allLive.filter(function (n) { return !!n.reminderAt; }).length;
    const trashCnt = (notesData.notes || []).filter(function (n) { return n.deleted; }).length;
    const folders = Array.isArray(notesData.folders) ? notesData.folders : [];
    const diaryTotal = diaryWrittenDates().length;
    const alarmOnCnt = (Array.isArray(alarmData.alarms) ? alarmData.alarms : []).filter(function (a) { return a && a.enabled; }).length;
    const filtered = getFilteredNotes();
    let cur = activeNoteObj();
    if (!cur || filtered.every(function (x) { return x.id !== cur.id; })) {
      cur = filtered[0] || null;
      noteActiveId = cur ? cur.id : null;
    }

    // Cột 1: Thanh bên trái (Nút Nhật ký Diary + 4 ô lọc + Thư mục tự tạo trống ban đầu)
    const col1 = '<aside class="notes-nav">' +
      '<button type="button" class="btn primary" style="width:100%" data-act="newNote">+ Ghi chú mới</button>' +
      '<button type="button" class="notes-diary-btn ' + (noteViewMode === 'diary' ? 'on' : '') + '" data-act="openNoteDiaryMode"><span>📖 Nhật ký (Diary)</span><span class="small" style="opacity:.85">' + diaryTotal + ' ngày</span></button>' +
      '<button type="button" class="notes-diary-btn ' + (noteViewMode === 'alarms' ? 'on' : '') + '" data-act="openNoteAlarmMode"><span>⏰ Báo thức</span><span class="small" style="opacity:.85">' + alarmOnCnt + ' bật</span></button>' +
      '<div class="notes-tiles">' +
        '<button type="button" class="notes-tile ' + (noteViewMode === 'notes' && noteFilter === 'all' ? 'on' : '') + '" data-act="setNoteFilter" data-f="all"><b>' + allLive.length + '</b><span>Tất cả</span></button>' +
        '<button type="button" class="notes-tile ' + (noteViewMode === 'notes' && noteFilter === 'fav' ? 'on' : '') + '" data-act="setNoteFilter" data-f="fav"><b>' + favCnt + '</b><span>Yêu thích</span></button>' +
        '<button type="button" class="notes-tile ' + (noteViewMode === 'notes' && noteFilter === 'reminder' ? 'on' : '') + '" data-act="setNoteFilter" data-f="reminder"><b>' + remCnt + '</b><span>Nhắc nhở</span></button>' +
        '<button type="button" class="notes-tile ' + (noteViewMode === 'notes' && noteFilter === 'trash' ? 'on' : '') + '" data-act="setNoteFilter" data-f="trash"><b>' + trashCnt + '</b><span>Thùng rác</span></button>' +
      '</div>' +
      '<div class="row" style="padding:4px 4px 0"><span class="kicker">Thư mục</span><span class="spacer"></span><button type="button" class="btn sm ghost" data-act="addNoteFolder" style="padding:2px 7px;font-size:12px">+ Mới</button></div>' +
      '<div class="notes-folders-wrap" style="display:flex;flex-direction:column;gap:2px;flex:1">' +
        (folders.length ? folders.map(function (f) {
          const cnt = allLive.filter(function (n) { return (n.folder || '') === f; }).length;
          const fk = 'folder:' + f;
          return '<div class="notes-folder ' + (noteViewMode === 'notes' && noteFilter === fk ? 'on' : '') + '" data-act="setNoteFilter" data-f="' + esc(fk) + '" data-folder="' + esc(f) + '" title="Kéo ghi chú thả vào đây · Chuột phải để gộp / đổi tên / xóa">' +
            '<span>' + esc(f) + '</span><span class="cnt">' + cnt + '</span>' +
          '</div>';
        }).join('') : '<div class="small muted" style="padding:6px 4px">Chưa có thư mục. Bấm <b>+ Mới</b> để tự tạo.</div>') +
      '</div>' +
    '</aside>';

    // Khi chọn Nhật ký (Diary) hoặc Báo thức bên thanh trái -> hiển thị đầy đủ ngay bên phải!
    if (noteViewMode === 'diary') {
      return '<div class="card notes-shell diary-mode">' + col1 + '<div class="notes-diary-embed">' + viewDiaryInner() + '</div></div>';
    }
    if (noteViewMode === 'alarms') {
      return '<div class="card notes-shell diary-mode">' + col1 + '<div class="notes-diary-embed">' + viewAlarmsInner() + '</div></div>';
    }

    // Cột 2: Danh sách ghi chú
    const filterTitle = noteFilter === 'all' ? 'Tất cả ghi chú' : (noteFilter === 'fav' ? 'Yêu thích' : (noteFilter === 'reminder' ? 'Có nhắc nhở' : (noteFilter === 'trash' ? 'Thùng rác' : noteFilter.slice(7))));
    const listHtml = filtered.length ? filtered.map(function (n) {
      const on = n.id === noteActiveId;
      const prev = stripHtml(n.html) || 'Chưa có nội dung...';
      return '<div class="note-card ' + (on ? 'on ' : '') + (n.pinned ? 'pinned' : '') + '" draggable="true" data-act="selectNote" data-id="' + n.id + '">' +
        '<div class="row" style="gap:4px">' +
          (n.pinned ? '<span title="Ưu tiên" style="font-size:12px">📌</span>' : '') +
          '<div class="note-card-title" style="flex:1">' + esc(n.title || 'Ghi chú chưa đặt tên') + '</div>' +
          (n.fav ? '<span style="color:#EAB308;font-size:13px">★</span>' : '') +
        '</div>' +
        '<div class="note-card-prev">' + esc(prev) + '</div>' +
        '<div class="note-card-meta">' +
          '<span>' + esc(n.folder || 'Chưa phân loại') + '</span>' +
          '<span>· ' + fmtNoteTime(n.updatedAt) + '</span>' +
          (n.reminderAt ? '<span class="note-rem-pill ' + (n.reminded ? 'sent' : '') + '">⏰ ' + fmtRemLabel(n.reminderAt) + (n.reminded ? ' ✓' : '') + '</span>' : '') +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty small" style="padding:26px 10px">Chưa có ghi chú nào trong mục này.</div>';

    const col2 = '<section class="notes-list-col">' +
      '<div class="notes-list-head">' +
        '<div class="row" style="margin-bottom:8px"><h3 style="margin:0">' + esc(filterTitle) + '</h3><span class="spacer"></span><span class="small muted">' + filtered.length + ' ghi chú</span></div>' +
        '<input type="text" id="noteSearchIn" value="' + esc(noteSearch) + '" placeholder="Tìm nhanh ghi chú..." style="padding:7px 11px;font-size:13px" />' +
      '</div>' +
      '<div class="notes-list" id="notesListDom">' + listHtml + '</div>' +
    '</section>';

    // Cột 3: Trình soạn thảo giàu định dạng + Thanh nhắc nhở ĐT
    let col3 = '';
    if (!cur) {
      col3 = '<section class="notes-editor-col"><div class="empty" style="margin:auto"><div style="font-size:18px;font-weight:700;margin-bottom:8px">Chưa chọn ghi chú nào</div><button type="button" class="btn primary" data-act="newNote">+ Tạo ghi chú mới ngay</button></div></section>';
    } else {
      col3 = '<section class="notes-editor-col">' +
        '<div class="note-toolbar">' +
          '<button type="button" class="btn sm note-mobile-back" data-act="noteMobileBack">← Danh sách</button>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="bold" title="In đậm"><b>B</b></button>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="italic" title="In nghiêng"><i>I</i></button>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="underline" title="Gạch chân"><u>U</u></button>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="strikeThrough" title="Gạch ngang"><s>S</s></button>' +
          '<span class="tb-sep"></span>' +
          '<button type="button" class="tb-btn" data-act="noteColor" data-val="#DC2626" title="Tô chữ đỏ nổi bật" style="color:#DC2626"><b>A</b></button>' +
          '<button type="button" class="tb-btn" data-act="noteColor" data-val="#231817" title="Chữ màu mặc định">A</button>' +
          '<span class="tb-sep"></span>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="insertUnorderedList" title="Gạch đầu dòng">• List</button>' +
          '<button type="button" class="tb-btn" data-act="noteFmt" data-cmd="insertOrderedList" title="Đánh số">1. List</button>' +
          '<button type="button" class="tb-btn" data-act="noteInsertTodo" title="Thêm ô tick To-do">☐ To-do</button>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="tb-btn ' + (cur.fav ? 'active' : '') + '" data-act="noteToggleFav" title="Đánh dấu yêu thích">★</button>' +
          (cur.deleted
            ? '<button type="button" class="btn sm primary" data-act="noteRestore">Khôi phục</button><button type="button" class="btn sm ghost danger" data-act="notePurge">Xóa vĩnh viễn</button>'
            : '<button type="button" class="btn sm ghost danger" data-act="noteTrash">Xóa</button>') +
        '</div>' +
        '<div class="note-reminder-bar">' +
          '<button type="button" class="btn sm ' + (cur.reminderAt ? 'primary' : '') + '" data-act="openReminderModal">🔔 ' + (cur.reminderAt ? (cur.reminded ? 'Đã nhắc: ' + fmtRemLabel(cur.reminderAt) + ' ✓' : 'Nhắc lúc: ' + fmtRemLabel(cur.reminderAt)) : 'Đặt lời nhắc') + '</button>' +
          (cur.reminderAt ? '<button type="button" class="btn sm ghost danger" data-act="remClear" title="Hủy lời nhắc">✕ Hủy</button>' : '<span class="small muted">Đặt ngày &amp; giờ để nhận thông báo trên máy</span>') +
        '</div>' +
        '<div class="note-editor-body">' +
          '<input type="text" id="noteTitleIn" class="note-title-in" value="' + esc(cur.title || '') + '" placeholder="Tiêu đề ghi chú..." />' +
          '<div class="note-meta-row">' +
            '<span>' + fmtNoteTime(cur.updatedAt) + '</span>' +
            '<span>· <span id="noteWordCnt">' + countWords(cur.html) + '</span> từ</span>' +
            '<select id="noteFolderSel" data-act="noteChangeFolder" style="width:auto;padding:3px 9px;font-size:12px">' +
              folders.concat(['Chưa phân loại']).map(function (f) {
                return '<option value="' + esc(f) + '" ' + ((cur.folder || 'Chưa phân loại') === f ? 'selected' : '') + '>' + esc(f) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div id="noteRte" class="note-rte" contenteditable="true" spellcheck="false">' + (cur.html || '') + '</div>' +
        '</div>' +
      '</section>';
    }

    return '<div class="card notes-shell ' + (noteMobileEditing && cur ? 'm-edit' : 'm-list') + '">' + col1 + col2 + col3 + '</div>';
  }

  // ---------- TAB DIARY (NHẬT KÝ TRẢI LÒNG + LỊCH CHUỖI + ĐỊNH DẠNG PHONG PHÚ) ----------
  const DIARY_MOODS = [
    { id: 'happy', emoji: '😊', label: 'Vui vẻ' },
    { id: 'fire', emoji: '🔥', label: 'Cháy hết mình' },
    { id: 'calm', emoji: '😌', label: 'Bình yên' },
    { id: 'tired', emoji: '😮‍💨', label: 'Hơi mệt' },
    { id: 'stressed', emoji: '🤯', label: 'Áp lực' },
    { id: 'sad', emoji: '😔', label: 'Chùng xuống' }
  ];

  function hasDiaryContent(ent) {
    if (!ent) return false;
    return !!(String(ent.title || '').trim() || stripHtml(ent.html || '').trim());
  }

  function diaryWrittenDates() {
    const entries = diaryData.entries || {};
    return Object.keys(entries).filter(function (iso) { return hasDiaryContent(entries[iso]); }).sort();
  }

  function diaryStats() {
    const dates = diaryWrittenDates();
    const set = {};
    dates.forEach(function (d) { set[d] = true; });
    const t0 = today();
    const yest = L.addDays(t0, -1);

    // Chuỗi hiện tại (tính từ hôm nay; nếu hôm nay chưa kịp viết thì vẫn giữ chuỗi tính tới hôm qua)
    let cur = 0;
    let ptr = set[t0] ? t0 : (set[yest] ? yest : null);
    while (ptr && set[ptr]) {
      cur++;
      ptr = L.addDays(ptr, -1);
    }

    // Kỷ lục chuỗi dài nhất
    let best = 0, run = 0;
    for (let i = 0; i < dates.length; i++) {
      if (i > 0 && L.addDays(dates[i - 1], 1) === dates[i]) run++;
      else run = 1;
      if (run > best) best = run;
    }
    return { current: cur, best: best, total: dates.length, writtenSet: set, dates: dates };
  }

  function ensureDiaryEntry(iso) {
    if (!diaryData.entries) diaryData.entries = {};
    if (!diaryData.entries[iso]) {
      diaryData.entries[iso] = { date: iso, title: '', html: '', mood: '', updatedAt: Date.now() };
    }
    return diaryData.entries[iso];
  }

  function moodEmojiOf(moodId) {
    const m = DIARY_MOODS.filter(function (x) { return x.id === moodId; })[0];
    return m ? m.emoji : '';
  }

  function renderDiarySideInPlace() {
    const side = $('#diarySideDom');
    if (side) side.innerHTML = buildDiarySideInner();
  }

  function buildDiarySideInner() {
    const t0 = today();
    const st = diaryStats();
    const entries = diaryData.entries || {};
    const first = new Date(diaryCalYear, diaryCalMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const startDate = new Date(diaryCalYear, diaryCalMonth, 1 - startOffset);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const iso = L.toISO(d);
      const isOther = d.getMonth() !== diaryCalMonth;
      const isToday = iso === t0;
      const isSel = iso === diaryDate;
      const written = !!st.writtenSet[iso];
      const emo = written ? moodEmojiOf(entries[iso] && entries[iso].mood) : '';
      cells.push('<button type="button" class="cal-day diary-day' + (isOther ? ' other' : '') + (isToday ? ' today-ring' : '') + (written ? ' written' : '') + (isSel ? ' sel' : '') + '" data-act="pickDiaryDay" data-date="' + iso + '" title="' + (written ? 'Đã viết nhật ký ngày ' + L.fmtDate(iso) : 'Chọn ngày ' + L.fmtDate(iso)) + '">' +
        '<span>' + d.getDate() + '</span>' +
        '<span class="cal-dots">' + (emo ? '<span class="diary-mood-mini">' + emo + '</span>' : (written ? '<i class="diary-dot"></i>' : '')) + '</span>' +
      '</button>');
    }

    const recentList = st.dates.slice().reverse().slice(0, 12).map(function (iso) {
      const ent = entries[iso];
      const emo = moodEmojiOf(ent.mood);
      const prev = stripHtml(ent.html) || 'Chưa có nội dung...';
      return '<div class="diary-recent-item' + (iso === diaryDate ? ' on' : '') + '" data-act="pickDiaryDay" data-date="' + iso + '">' +
        '<div class="diary-recent-date">' + (emo ? '<span>' + emo + '</span>' : '<span>✦</span>') + '<span>' + L.fmtDate(iso) + '</span></div>' +
        (ent.title ? '<div class="diary-recent-title">' + esc(ent.title) + '</div>' : '') +
        '<div class="diary-recent-prev">' + esc(prev) + '</div>' +
      '</div>';
    }).join('');

    return '<div class="diary-streaks">' +
        '<div class="diary-stat fire"><b>🔥 ' + st.current + '</b><span>Chuỗi ngày</span></div>' +
        '<div class="diary-stat"><b>🏆 ' + st.best + '</b><span>Kỷ lục</span></div>' +
        '<div class="diary-stat"><b>' + st.total + '</b><span>Ngày đã viết</span></div>' +
      '</div>' +
      '<div class="diary-cal-card">' +
        '<div class="row" style="margin-bottom:8px">' +
          '<button type="button" class="btn sm" data-act="diaryToday">Hôm nay</button>' +
          '<span class="spacer"></span>' +
          '<span class="small muted" style="display:inline-flex;align-items:center;gap:5px"><i class="diary-dot"></i>Ngày đã viết</span>' +
        '</div>' +
        '<div class="cal-head" style="margin-bottom:8px">' +
          '<button type="button" class="cal-nav" data-act="diaryCalPrev" aria-label="Tháng trước">‹</button>' +
          '<div class="cal-month">Tháng ' + (diaryCalMonth + 1) + ', ' + diaryCalYear + '</div>' +
          '<button type="button" class="cal-nav" data-act="diaryCalNext" aria-label="Tháng sau">›</button>' +
        '</div>' +
        '<div class="cal-grid">' +
          ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (w) { return '<div class="cal-dow">' + w + '</div>'; }).join('') +
          cells.join('') +
        '</div>' +
      '</div>' +
      '<div class="kicker" style="padding:2px 2px 0">Những ngày đã viết (' + st.total + ')</div>' +
      '<div class="diary-recent">' +
        (recentList || '<div class="small muted" style="padding:10px 4px">Chưa có trang nhật ký nào. Viết vài dòng cho hôm nay để bắt đầu chuỗi nhé!</div>') +
      '</div>';
  }

  function viewDiaryInner() {
    const ent = (diaryData.entries || {})[diaryDate] || { date: diaryDate, title: '', html: '', mood: '', updatedAt: 0 };
    const written = hasDiaryContent(ent);
    const t0 = today();

    const leftCol = '<aside class="diary-side" id="diarySideDom">' + buildDiarySideInner() + '</aside>';

    const moodPills = DIARY_MOODS.map(function (m) {
      return '<button type="button" class="diary-mood-pill' + (ent.mood === m.id ? ' on' : '') + '" data-act="diarySetMood" data-mood="' + m.id + '">' + m.emoji + ' ' + m.label + '</button>';
    }).join('');

    const rightCol = '<section class="diary-editor-col">' +
      '<div class="note-toolbar">' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="bold" title="In đậm"><b>B</b></button>' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="italic" title="In nghiêng"><i>I</i></button>' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="underline" title="Gạch chân"><u>U</u></button>' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="strikeThrough" title="Gạch ngang"><s>S</s></button>' +
        '<span class="tb-sep"></span>' +
        '<button type="button" class="tb-btn" data-act="diaryColor" data-val="#DC2626" title="Tô chữ đỏ nổi bật" style="color:#DC2626"><b>A</b></button>' +
        '<button type="button" class="tb-btn" data-act="diaryColor" data-val="#231817" title="Chữ màu mặc định">A</button>' +
        '<span class="tb-sep"></span>' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="insertUnorderedList" title="Gạch đầu dòng">• List</button>' +
        '<button type="button" class="tb-btn" data-act="diaryFmt" data-cmd="insertOrderedList" title="Đánh số">1. List</button>' +
        '<button type="button" class="tb-btn" data-act="diaryInsertTodo" title="Thêm ô tick To-do">☐ To-do</button>' +
        '<button type="button" class="tb-btn" data-act="diaryInsertQuote" title="Chèn khung trích dẫn">❝ Trích dẫn</button>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn sm" data-act="diaryPrevDay" title="Ngày trước">‹</button>' +
        '<button type="button" class="btn sm" data-act="diaryNextDay" title="Ngày sau">›</button>' +
        (written ? '<button type="button" class="btn sm ghost danger" data-act="diaryClearDay" title="Xóa trang nhật ký ngày này">Xóa ngày này</button>' : '') +
      '</div>' +
      '<div class="diary-mood-bar">' +
        '<span class="kicker" style="margin-right:4px">Tâm trạng:</span>' +
        moodPills +
      '</div>' +
      '<div class="note-editor-body">' +
        '<div class="row" style="margin-bottom:6px">' +
          '<span class="kicker">' + (diaryDate === t0 ? 'Hôm nay · ' : '') + L.fmtDate(diaryDate) + '</span>' +
          '<span class="spacer"></span>' +
          '<span class="small muted" id="diarySaveStatus">' + (ent.updatedAt ? 'Đã lưu lúc ' + fmtNoteTime(ent.updatedAt) : 'Tự động lưu khi viết') + '</span>' +
        '</div>' +
        '<input type="text" id="diaryTitleIn" class="note-title-in" value="' + esc(ent.title || '') + '" placeholder="Đặt một dòng tiêu đề cho ngày hôm nay..." />' +
        '<div class="note-meta-row">' +
          '<span><span id="diaryWordCnt">' + countWords(ent.html) + '</span> từ</span>' +
          '<span>· Góc riêng tư chỉ lưu trên máy bạn</span>' +
        '</div>' +
        '<div id="diaryRte" class="note-rte diary-rte" contenteditable="true" spellcheck="false">' + (ent.html || '') + '</div>' +
      '</div>' +
    '</section>';

    return leftCol + rightCol;
  }

  function viewDiary() {
    return '<div class="card diary-shell">' + viewDiaryInner() + '</div>';
  }

  // ---------- TAB GYM (SVG CƠ THỂ + SPLIT 5 BUỔI + LỊCH TRACK + BẢNG TIẾN ĐỘ) ----------
  function findGymRoutine(id) {
    return (gymData.routines || []).filter(function (r) { return r.id === id; })[0] || null;
  }

  function gymMuscleSvg(splitName) {
    const f = L.fold(splitName || '').toLowerCase();
    const on = '#DC2626';
    const off = '#E5D5D3';
    const chest = (f.indexOf('push') >= 0 || f.indexOf('upper') >= 0) ? on : off;
    const shoulders = (f.indexOf('push') >= 0 || f.indexOf('upper') >= 0) ? on : off;
    const biceps = (f.indexOf('pull') >= 0 || f.indexOf('upper') >= 0) ? on : off;
    const triceps = (f.indexOf('push') >= 0 || f.indexOf('upper') >= 0) ? on : off;
    const back = (f.indexOf('pull') >= 0 || f.indexOf('upper') >= 0) ? on : off;
    const abs = (f.indexOf('lower') >= 0) ? on : off;
    const quads = (f.indexOf('leg') >= 0 || f.indexOf('lower') >= 0) ? on : off;
    const hams = (f.indexOf('leg') >= 0 || f.indexOf('lower') >= 0) ? on : off;
    const calves = (f.indexOf('leg') >= 0 || f.indexOf('pull') >= 0 || f.indexOf('lower') >= 0) ? on : off;

    const front = '<svg viewBox="0 0 80 150" aria-label="Mặt trước">' +
      '<circle cx="40" cy="16" r="10" fill="#D6C7C5"/>' +
      '<rect x="35" y="26" width="10" height="7" rx="3" fill="#D6C7C5"/>' +
      '<ellipse cx="22" cy="40" rx="7" ry="8" fill="' + shoulders + '"/>' +
      '<ellipse cx="58" cy="40" rx="7" ry="8" fill="' + shoulders + '"/>' +
      '<path d="M27 34 h12 v16 h-11 z" rx="4" fill="' + chest + '"/>' +
      '<path d="M41 34 h12 v16 h-11 z" rx="4" fill="' + chest + '"/>' +
      '<rect x="30" y="52" width="20" height="24" rx="5" fill="' + abs + '"/>' +
      '<rect x="14" y="48" width="9" height="22" rx="4" fill="' + biceps + '"/>' +
      '<rect x="57" y="48" width="9" height="22" rx="4" fill="' + biceps + '"/>' +
      '<rect x="13" y="72" width="8" height="20" rx="4" fill="#D6C7C5"/>' +
      '<rect x="59" y="72" width="8" height="20" rx="4" fill="#D6C7C5"/>' +
      '<rect x="27" y="79" width="12" height="32" rx="5" fill="' + quads + '"/>' +
      '<rect x="41" y="79" width="12" height="32" rx="5" fill="' + quads + '"/>' +
      '<rect x="28" y="114" width="10" height="28" rx="4" fill="' + calves + '"/>' +
      '<rect x="42" y="114" width="10" height="28" rx="4" fill="' + calves + '"/>' +
    '</svg>';

    const backSvg = '<svg viewBox="0 0 80 150" aria-label="Mặt sau">' +
      '<circle cx="40" cy="16" r="10" fill="#D6C7C5"/>' +
      '<polygon points="30,30 50,30 46,42 34,42" fill="' + back + '"/>' +
      '<polygon points="24,36 56,36 49,64 31,64" fill="' + back + '"/>' +
      '<rect x="14" y="46" width="9" height="24" rx="4" fill="' + triceps + '"/>' +
      '<rect x="57" y="46" width="9" height="24" rx="4" fill="' + triceps + '"/>' +
      '<rect x="13" y="72" width="8" height="20" rx="4" fill="#D6C7C5"/>' +
      '<rect x="59" y="72" width="8" height="20" rx="4" fill="#D6C7C5"/>' +
      '<rect x="27" y="67" width="26" height="14" rx="6" fill="' + hams + '"/>' +
      '<rect x="27" y="83" width="12" height="28" rx="5" fill="' + hams + '"/>' +
      '<rect x="41" y="83" width="12" height="28" rx="5" fill="' + hams + '"/>' +
      '<rect x="28" y="114" width="10" height="28" rx="4" fill="' + calves + '"/>' +
      '<rect x="42" y="114" width="10" height="28" rx="4" fill="' + calves + '"/>' +
    '</svg>';
    return front + backSvg;
  }

  function gymExerciseIcon(name) {
    const f = L.fold(name || '').toLowerCase();
    if (f.indexOf('pulldown') >= 0 || f.indexOf('pull up') >= 0) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="5" x2="21" y2="5"/><circle cx="12" cy="10" r="2.2"/><path d="M7 5l2 7h6l2-7"/><path d="M12 12v8"/></svg>';
    }
    if (f.indexOf('row') >= 0 || f.indexOf('shrug') >= 0) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="7" r="2"/><path d="M5 18h14"/><path d="M8 14l6-4 3 4"/><path d="M6 12v6"/><path d="M18 12v6"/></svg>';
    }
    if (f.indexOf('chest') >= 0 || f.indexOf('bench') >= 0 || f.indexOf('press') >= 0 || f.indexOf('dips') >= 0) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="16" x2="20" y2="16"/><line x1="6" y1="9" x2="18" y2="9"/><line x1="4" y1="6" x2="4" y2="12"/><line x1="20" y1="6" x2="20" y2="12"/><line x1="12" y1="9" x2="12" y2="16"/></svg>';
    }
    if (f.indexOf('squat') >= 0 || f.indexOf('leg') >= 0 || f.indexOf('calf') >= 0 || f.indexOf('nhon') >= 0 || f.indexOf('hip') >= 0 || f.indexOf('deadlift') >= 0 || f.indexOf('clean') >= 0) {
      return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="2"/><path d="M6 9h12"/><path d="M9 9l-2 6 3 5"/><path d="M15 9l2 6-3 5"/></svg>';
    }
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3 9.5v5"/><path d="M21 9.5v5"/><path d="M6.5 12h11"/></svg>';
  }

  function renderGymCalendarAndTable() {
    const logs = (gymData.logs || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) || ((b.updatedAt || 0) - (a.updatedAt || 0));
    });
    const byDate = {};
    logs.forEach(function (l) {
      if (!byDate[l.date]) byDate[l.date] = [];
      byDate[l.date].push(l);
    });

    // Cột trái: Lịch Track Ngày Tập Gym
    const t0 = today();
    const first = new Date(gymCalYear, gymCalMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const startDate = new Date(gymCalYear, gymCalMonth, 1 - startOffset);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const iso = L.toISO(d);
      const isOther = d.getMonth() !== gymCalMonth;
      const isToday = iso === t0;
      const isSel = iso === gymCalSelDate;
      const dayLogs = byDate[iso] || [];
      const worked = dayLogs.length > 0;
      const tip = worked ? dayLogs.map(function (x) { return x.split; }).join(', ') : '';
      cells.push('<button type="button" class="cal-day gym-cal-day' + (isOther ? ' other' : '') + (isToday ? ' today-ring' : '') + (worked ? ' worked' : '') + (isSel ? ' sel' : '') + '" data-act="gymCalPick" data-date="' + iso + '" title="' + esc(tip) + '">' +
        '<span>' + d.getDate() + '</span>' +
        '<span class="cal-dots">' + (worked ? '<i class="gym-cal-dot"></i>' : '') + '</span>' +
      '</button>');
    }

    const calCard = '<div class="card">' +
      '<div class="row" style="margin-bottom:8px">' +
        '<div><div class="kicker">Lịch Track Gym</div><h3 style="margin:2px 0 0">Tháng ' + (gymCalMonth + 1) + ', ' + gymCalYear + '</h3></div>' +
        '<span class="spacer"></span>' +
        (gymCalSelDate ? '<button type="button" class="btn sm ghost" data-act="gymCalPick" data-date="">Tất cả ngày</button>' : '<button type="button" class="btn sm" data-act="gymCalToday">Hôm nay</button>') +
      '</div>' +
      '<div class="cal-head" style="margin-bottom:8px">' +
        '<button type="button" class="cal-nav" data-act="gymCalPrev">‹</button>' +
        '<div class="small muted" style="display:inline-flex;align-items:center;gap:6px"><i class="gym-cal-dot"></i>Ngày đã tập (' + Object.keys(byDate).length + ')</div>' +
        '<button type="button" class="cal-nav" data-act="gymCalNext">›</button>' +
      '</div>' +
      '<div class="cal-grid">' +
        ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (w) { return '<div class="cal-dow">' + w + '</div>'; }).join('') +
        cells.join('') +
      '</div>' +
    '</div>';

    // Cột phải: Bảng tiến độ ngày tập (lọc theo ngày trên lịch hoặc theo Split)
    const splits = ['all'].concat((gymData.routines || []).map(function (r) { return r.name; }));
    let filtered = logs;
    if (gymCalSelDate) filtered = filtered.filter(function (l) { return l.date === gymCalSelDate; });
    if (gymLogFilter !== 'all') filtered = filtered.filter(function (l) { return L.fold(l.split) === L.fold(gymLogFilter); });

    const filterBtns = splits.map(function (sp) {
      const on = L.fold(gymLogFilter) === L.fold(sp);
      return '<button type="button" class="btn sm ' + (on ? 'primary' : '') + '" data-act="gymSetLogFilter" data-sp="' + esc(sp) + '">' + (sp === 'all' ? 'Tất cả (' + logs.length + ')' : esc(sp)) + '</button>';
    }).join('');

    const rowsHtml = filtered.length ? '<div class="gym-table-wrap"><table class="gym-table">' +
      '<thead><tr><th>Ngày &amp; Giờ</th><th>Buổi tập</th><th>Bài tập · Hiệp × Tạ × Reps</th><th>Volume</th><th>Ghi chú</th><th></th></tr></thead><tbody>' +
      filtered.map(function (l) {
        const exLines = (l.exercises || []).map(function (ex) {
          const badges = (ex.sets || []).map(function (s) {
            return '<span class="gym-log-sets-badge">' + (s.kg ? s.kg + 'kg' : 'BW') + '×' + (s.reps || 0) + '</span>';
          }).join('');
          return '<div class="gym-log-ex-line"><b>' + esc(ex.name) + '</b> ' + badges + '</div>';
        }).join('');
        const timeInfo = (l.startTime ? l.startTime : '') + (l.durationMin ? (l.startTime ? ' · ' : '') + l.durationMin + 'p' : '');
        return '<tr>' +
          '<td style="white-space:nowrap"><b>' + L.fmtDate(l.date || today()) + '</b>' + (timeInfo ? '<div class="small muted mono">' + esc(timeInfo) + '</div>' : '') + '</td>' +
          '<td style="white-space:nowrap"><span class="gym-mtag">' + esc(l.split || 'Gym') + '</span>' + (l.source === 'edward' ? '<div class="small muted" style="margin-top:3px">✦ Edward</div>' : '') + '</td>' +
          '<td>' + (exLines || '<span class="muted">-</span>') + '</td>' +
          '<td class="mono" style="white-space:nowrap"><b>' + (l.volume ? l.volume.toLocaleString('vi-VN') + ' kg' : '-') + '</b></td>' +
          '<td class="small muted">' + esc(l.note || '—') + '</td>' +
          '<td><button type="button" class="btn sm ghost danger" data-act="gymDelLog" data-id="' + l.id + '" title="Xóa">✕</button></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>'
      : '<div class="empty" style="padding:26px 12px">' + (gymCalSelDate ? 'Ngày ' + L.fmtDate(gymCalSelDate) + ' chưa ghi nhận buổi tập nào.' : 'Chưa có buổi tập nào được ghi lại.') + '<div class="small muted" style="margin-top:6px">Nhắn tự nhiên cho <b>Edward</b> (VD: <i>"Nay tập pull 1 tiếng: Lat Pulldown 65kg 3x10, Cable Row 55kg 3x12"</i>) là tự động điền thẳng vào bảng &amp; đánh dấu trên lịch!</div></div>';

    const tableCard = '<div class="card">' +
      '<div class="row wrap" style="margin-bottom:10px">' +
        '<div><div class="kicker">Bảng tiến độ chi tiết' + (gymCalSelDate ? ' · Ngày ' + L.fmtDate(gymCalSelDate) : '') + '</div><h2 style="margin:2px 0 0;font-size:19px">Lịch sử buổi tập</h2></div>' +
      '</div>' +
      '<div class="row wrap" style="gap:6px;margin-bottom:6px">' + filterBtns + '</div>' +
      rowsHtml +
    '</div>';

    return '<div class="gym-track-split">' + calCard + tableCard + '</div>';
  }

  function viewGym() {
    const logs = gymData.logs || [];
    const t0 = today();
    const weekAgo = L.addDays(t0, -6);
    const weekSessions = logs.filter(function (l) { return l.date >= weekAgo; }).length;
    const totalVol = logs.reduce(function (a, l) { return a + (+l.volume || 0); }, 0);
    const nextRoutine = getNextGymRoutine();

    const isLive = !!gymActiveSession;
    const curRoutine = isLive ? gymActiveSession : (gymOpenRoutineId ? findGymRoutine(gymOpenRoutineId) : null);

    if (curRoutine) {
      const elapsedMin = isLive ? Math.max(1, Math.round((Date.now() - gymActiveSession.startedAt) / 60000)) : 0;
      const topBar = isLive
        ? '<div class="gym-active-bar">' +
            '<div style="flex:1;min-width:160px"><div style="font-size:11px;opacity:.85;text-transform:uppercase;font-weight:700">Đang trong buổi tập</div><div style="font-size:18px;font-weight:700">🏋️ ' + esc(curRoutine.name) + ' · ' + elapsedMin + ' phút</div></div>' +
            '<button type="button" class="btn sm" style="background:#FFFFFF;color:#B91C1C;font-weight:700" data-act="gymFinishSession">✓ Hoàn thành &amp; Lưu</button>' +
            '<button type="button" class="btn sm" style="background:rgba(255,255,255,.16);color:#FFFFFF;border-color:rgba(255,255,255,.3)" data-act="gymCancelSession">Hủy</button>' +
          '</div>'
        : '<div class="row wrap" style="margin-bottom:12px">' +
            '<button type="button" class="btn sm" data-act="gymBackList">← Tất cả Split</button>' +
            '<h2 style="margin:0;font-size:21px">' + esc(curRoutine.name) + '</h2>' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn primary" data-act="gymStartRoutine" data-id="' + curRoutine.id + '">' + ICON.play + ' Bắt đầu buổi tập</button>' +
          '</div>';

      const bodyOverview = '<div class="gym-body-detail">' + gymMuscleSvg(curRoutine.name) + '</div>';

      const exCards = (curRoutine.exercises || []).map(function (ex, ei) {
        const setRows = (ex.sets || []).map(function (st, si) {
          return '<div class="gym-set-grid" style="margin-top:6px">' +
            '<div class="gym-set-num">' + (si + 1) + '</div>' +
            '<div class="gym-set-prev">' + esc(ex.prev || '-') + '</div>' +
            '<input type="number" step="0.5" min="0" class="gym-set-in" data-gym-field="kg" data-ei="' + ei + '" data-si="' + si + '" value="' + (+st.kg || 0) + '" />' +
            '<input type="number" step="1" min="0" class="gym-set-in" data-gym-field="reps" data-ei="' + ei + '" data-si="' + si + '" value="' + (+st.reps || 0) + '" />' +
            (isLive
              ? '<button type="button" class="gym-set-done' + (st.done ? ' on' : '') + '" data-act="gymToggleSetDone" data-ei="' + ei + '" data-si="' + si + '" title="Đánh dấu xong hiệp">✓</button>'
              : '<button type="button" class="btn sm ghost danger" data-act="gymDelSet" data-ei="' + ei + '" data-si="' + si + '" title="Xóa hiệp" style="padding:4px">✕</button>') +
          '</div>';
        }).join('');

        return '<div class="gym-ex-card">' +
          '<div class="gym-ex-head">' +
            '<div class="row" style="gap:10px;min-width:0;flex:1"><span class="gym-ex-ico">' + gymExerciseIcon(ex.name) + '</span><div class="gym-ex-name">' + (ei + 1) + '. ' + esc(ex.name) + '</div></div>' +
            '<button type="button" class="btn sm ghost" data-act="gymAddSet" data-ei="' + ei + '">+ Hiệp</button>' +
          '</div>' +
          '<div class="gym-set-grid hdr"><div style="text-align:center">Set</div><div style="text-align:center">Prev</div><div style="text-align:center">KG</div><div style="text-align:center">REPS</div><div></div></div>' +
          setRows +
        '</div>';
      }).join('');

      const noteBox = isLive
        ? '<div class="card" style="margin-top:12px"><div class="kicker" style="margin-bottom:6px">Ghi chú buổi tập hôm nay</div><input type="text" id="gymSessionNote" value="' + esc(curRoutine.note || '') + '" placeholder="VD: Kéo xô căng, lên được 5kg Lat Pulldown..." /></div>'
        : '';

      return '<div class="card">' + topBar + bodyOverview + exCards +
        '<div class="row wrap" style="margin-top:14px">' +
          '<button type="button" class="btn sm" data-act="gymAddExercise">+ Thêm bài tập</button>' +
          '<span class="spacer"></span>' +
          (isLive
            ? '<button type="button" class="btn primary" data-act="gymFinishSession">✓ Hoàn thành &amp; Lưu vào bảng tiến độ</button>'
            : '<button type="button" class="btn primary" data-act="gymStartRoutine" data-id="' + curRoutine.id + '">' + ICON.play + ' Bắt đầu buổi tập này</button>') +
        '</div>' +
      '</div>' + noteBox + renderGymCalendarAndTable();
    }

    const hero = '<section class="gym-hero">' +
      '<div><div class="kicker">Gym Studio · PPL + Upper / Lower Split</div><h2>Lịch tập &amp; Tiến độ Gym</h2>' +
        (nextRoutine ? '<div class="small" style="color:rgba(255,241,242,.92);margin-top:4px">Buổi tiếp theo gợi ý: <b>' + esc(nextRoutine.name) + '</b></div>' : '') +
      '</div>' +
      '<div class="masthead-metrics">' +
        '<div class="metric-cell"><span>7 ngày qua</span><b>' + weekSessions + ' buổi</b></div>' +
        '<div class="metric-cell"><span>Tổng buổi tập</span><b>' + logs.length + '</b></div>' +
        '<div class="metric-cell"><span>Tổng Volume</span><b>' + (totalVol >= 1000 ? (totalVol / 1000).toFixed(1) + ' tấn' : totalVol + ' kg') + '</b></div>' +
      '</div>' +
    '</section>';

    const routineCards = (gymData.routines || []).map(function (r) {
      const exCnt = (r.exercises || []).length;
      const setCnt = (r.exercises || []).reduce(function (a, e) { return a + (e.sets || []).length; }, 0);
      const tags = (r.muscles || []).slice(0, 3).map(function (m) { return '<span class="gym-mtag">' + esc(m) + '</span>'; }).join('');
      const isNext = nextRoutine && nextRoutine.id === r.id;
      return '<div class="gym-routine-card' + (isNext ? ' is-next' : '') + '">' +
        '<div class="row" style="align-items:center">' +
          '<h3 class="gym-r-title" style="flex:1">' + esc(r.name) + '</h3>' +
          (isNext ? '<span class="gym-next-badge">🔥 Tiếp theo</span>' : '') +
        '</div>' +
        '<div class="gym-body-row">' + gymMuscleSvg(r.name) + '</div>' +
        '<div class="gym-r-sub">' + exCnt + ' bài · ' + setCnt + ' hiệp</div>' +
        (tags ? '<div class="gym-muscle-tags">' + tags + '</div>' : '') +
        '<div class="row" style="gap:6px;margin-top:auto">' +
          '<button type="button" class="btn sm" style="flex:1" data-act="gymOpenRoutine" data-id="' + r.id + '">Chi tiết</button>' +
          '<button type="button" class="btn sm primary" style="flex:1" data-act="gymStartRoutine" data-id="' + r.id + '">' + ICON.play + ' Tập</button>' +
        '</div>' +
      '</div>';
    }).join('');

    return hero +
      '<div class="card">' +
        '<div class="row wrap">' +
          '<div><div class="kicker">Routines (' + (gymData.routines || []).length + ' buổi)</div><h2 style="margin:2px 0 0;font-size:20px">Split lịch tập của bạn</h2></div>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn sm accent" data-act="planGymToday">🏋️ Đẩy buổi tiếp theo lên Hôm nay</button>' +
          '<button type="button" class="btn sm" data-act="gymAddRoutine">+ Thêm Split</button>' +
        '</div>' +
        '<div class="gym-routines-grid">' + routineCards + '</div>' +
      '</div>' +
      renderGymCalendarAndTable();
  }

  function topicName(sid, tid) { const t = tid ? L.findTopic(S, tid) : null; return t ? t.name : 'Chủ đề khác'; }
  function timerButtons() {
    if (timer.status === 'run') return '<button class="btn" data-act="pause">' + ICON.pause + ' Tạm dừng</button><button class="btn primary" data-act="finish">' + ICON.check + ' Kết thúc & ghi lại</button>';
    if (timer.status === 'pause') return '<button class="btn primary" data-act="resume">' + ICON.play + ' Tiếp tục</button><button class="btn" data-act="finish">' + ICON.check + ' Kết thúc & ghi lại</button>';
    return '<button class="btn primary" data-act="start" style="padding:10px 28px;font-size:14.5px">' + ICON.play + ' Bắt đầu</button>';
  }
  function ringSvg() {
    const total = (timer.status === 'idle' || !timer.totalSec) ? activeIdleMins() * 60 : timer.totalSec;
    const frac = timer.status === 'idle' ? 1 : (total ? remainSec() / total : 0);
    const activeTab = (timer.status === 'run' || timer.status === 'pause')
      ? (timer.mode === 'break' ? (timer.breakKind || 'short') : 'focus')
      : pomoTab;
    const color = activeTab === 'short' ? '#0D9488' : (activeTab === 'long' ? '#2563EB' : '#DC2626');
    const r = 98, c = 2 * Math.PI * r;
    return '<svg width="224" height="224" viewBox="0 0 224 224"><circle cx="112" cy="112" r="' + r + '" fill="none" stroke="#FDE8E8" stroke-width="11"/><circle id="ringArc" cx="112" cy="112" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - frac)) + '"/></svg>';
  }

  function tick() {
    if (timer.status === 'run' && Date.now() >= timer.endAt) completeTimer();
    if (tab !== 'focus' && !(timer.status === 'run')) return;
    const rs = remainSec();
    const total = timer.totalSec || cfg.mins * 60;
    if (timer.status === 'run' || timer.status === 'pause') document.title = fmtClock(rs) + ' · Study Studio';
    else document.title = 'Study Studio — Ôn Thi Cuối Kì';
    if (tab !== 'focus') return;

    const c = $('#clock');
    if (c) c.textContent = fmtClock(rs);
    const sub = $('#clockSub');
    if (sub) sub.textContent = timer.status === 'run' ? (timer.mode === 'break' ? 'nghỉ ngơi' : 'đang tập trung') : (timer.status === 'pause' ? 'tạm dừng' : (timer.status === 'done' ? 'hoàn thành' : 'sẵn sàng'));
    const arc = $('#ringArc');
    if (arc) {
      const r = 98, cc = 2 * Math.PI * r;
      const frac = timer.status === 'idle' ? 1 : (timer.status === 'done' ? 0 : rs / total);
      arc.setAttribute('stroke-dashoffset', cc * (1 - frac));
    }

    // Cập nhật mượt đồng hồ toàn màn hình nếu đang mở
    const fsClk = $('#pomoFsClock');
    if (fsClk) {
      fsClk.textContent = fmtHMS(rs);
      const doneFrac = total ? Math.min(1, Math.max(0, (total - rs) / total)) : 0;
      const pct = Math.round(doneFrac * 100);
      const fsArc = $('#pomoFsArc');
      if (fsArc) {
        const r2 = 156, c2 = 2 * Math.PI * r2;
        fsArc.setAttribute('stroke-dashoffset', c2 * doneFrac);
      }
      const fsBar = $('#pomoFsBar'); if (fsBar) fsBar.style.width = pct + '%';
      const fsPct = $('#pomoFsPct'); if (fsPct) fsPct.textContent = pct + '%';
      const fsEta = $('#pomoFsEta');
      if (fsEta && timer.status === 'run') fsEta.textContent = '🔔 ' + fmtEtaClock(rs);
    }
  }
  function unlockAudioCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(function () {});
      return sharedAudioCtx;
    } catch (e) { return null; }
  }

  function beep() {
    if (navigator.vibrate) { try { navigator.vibrate([350, 140, 350, 140, 500]); } catch (e) {} }
    try {
      const ac = unlockAudioCtx();
      if (!ac) return;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      comp.connect(ac.destination);
      const t0 = ac.currentTime + 0.02;
      // 3 tiếng chuông RENG-RENG-RENG vang & sáng tỉnh cả người!
      [0, 0.72, 1.44].forEach(function (offset) {
        [
          { f: 1046.5, type: 'triangle', vol: 0.55, dur: 0.85 },
          { f: 1567.98, type: 'sine', vol: 0.45, dur: 0.75 },
          { f: 2093.0, type: 'triangle', vol: 0.38, dur: 0.65 },
          { f: 3135.96, type: 'sine', vol: 0.22, dur: 0.48 }
        ].forEach(function (h) {
          const o = ac.createOscillator();
          const g = ac.createGain();
          o.type = h.type;
          o.frequency.setValueAtTime(h.f, t0 + offset);
          g.gain.setValueAtTime(0.001, t0 + offset);
          g.gain.linearRampToValueAtTime(h.vol, t0 + offset + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + h.dur);
          o.connect(g);
          g.connect(comp);
          o.start(t0 + offset);
          o.stop(t0 + offset + h.dur + 0.05);
        });
      });
    } catch (e) {}
  }
  async function saveSessionWithEdward(mins, note) {
    if (savingSessionAi) return;
    savingSessionAi = true;
    render();
    let applied = false;
    let comment = '';

    if (serverOK && aiCfg.configured && note) {
      try {
        const catalog = L.SUBJECTS.map(function (s) {
          const tps = (S.topics[s.id] || []).slice(0, 12).map(function (t) { return t.id + ':' + t.name; }).join(', ');
          return s.id + ' (' + s.name + ') => ' + tps;
        }).join('\n');
        const r = await fetch('/api/ai-classify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: note, minutes: mins, catalog: catalog })
        });
        const j = await r.json();
        if (j.ok && Array.isArray(j.splits) && j.splits.length) {
          j.splits.forEach(function (sp) {
            const sid = SUBJ[sp.subject] ? sp.subject : (L.detectSubject(L.fold(note)) || 'signal');
            const tp = sp.topicId ? L.findTopic(S, sp.topicId) : null;
            const m = Math.max(1, Math.round(+sp.minutes || mins));
            L.addSession(S, {
              subject: sid,
              topic: tp ? tp.id : null,
              topicName: tp ? tp.name : (sp.topicName || ''),
              minutes: m,
              note: sp.note || note,
              taskId: timer.taskId || null,
              date: today()
            });
          });
          applied = true;
          comment = j.comment || '';
        }
      } catch (e) {}
    }

    if (!applied) {
      const sid = L.detectSubject(L.fold(note || '')) || timer.subject || 'signal';
      const tp = timer.topic ? L.findTopic(S, timer.topic) : null;
      L.addSession(S, { subject: sid, topic: tp ? tp.id : null, topicName: tp ? tp.name : '', minutes: mins, note: note, taskId: timer.taskId || null, date: today() });
    }

    savingSessionAi = false;
    pomoFsOpen = false;
    timer = { status: 'idle' };
    cfg.taskId = null;
    cfg.note = '';
    saveTimer();
    save();
    render();
    toast(comment || ('✦ Edward đã lưu & phân loại ' + L.fmtMin(mins) + ' vào Tiến độ!'));
  }

  function completeTimer() {
    beep();
    pomoFsOpen = false;
    if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(function () {}); }
    if (timer.mode === 'break') {
      timer = { status: 'idle' }; saveTimer(); toast('Hết giờ nghỉ, quay lại học tiếp nhé');
      if (tab === 'focus') render();
    } else {
      const mins = Math.max(1, Math.round((timer.totalSec || cfg.mins * 60) / 60));
      saveSessionWithEdward(mins, timer.note || cfg.note || 'Phiên tự học');
    }
  }

  // ===================== SỰ KIỆN =====================
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act;
    if (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'checkbox')) return;
    act(a, el, e);
  });
  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.tagName === 'SELECT' || el.type === 'number') act(el.dataset.act, el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pomoFsOpen) { pomoFsOpen = false; render(); return; }
    if (e.key !== 'Enter') return;
    const el = e.target.closest('[data-enter]');
    if (el) { e.preventDefault(); act(el.dataset.enter, el, e); }
  });
  // Gợi ý bài hát SoundCloud + Auto-save Note & Tìm kiếm Note
  document.addEventListener('input', function (e) {
    const id = e.target.id;
    if (id === 'examCourseSearchIn') {
      examCourseSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = $('#examCourseSearchIn');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) {} }
      return;
    }
    if (id === 'examBankSearchIn') {
      examBankQuery = e.target.value;
      clearTimeout(scSearchTimer);
      scSearchTimer = setTimeout(function () { if (tab === 'exams') render(); }, 250);
      return;
    }
    if (id === 'noteSearchIn') {
      noteSearch = e.target.value;
      renderNotesListInPlace();
      return;
    }
    if (id === 'noteTitleIn' || id === 'noteRte') {
      const cur = activeNoteObj();
      if (!cur) return;
      if (id === 'noteTitleIn') cur.title = e.target.value;
      if (id === 'noteRte') {
        cur.html = e.target.innerHTML;
        const wc = $('#noteWordCnt');
        if (wc) wc.textContent = countWords(cur.html);
      }
      cur.updatedAt = Date.now();
      renderNotesListInPlace();
      scheduleNotesSave();
      return;
    }
    if (id === 'diaryTitleIn' || id === 'diaryRte') {
      const ent = ensureDiaryEntry(diaryDate);
      if (id === 'diaryTitleIn') ent.title = e.target.value;
      if (id === 'diaryRte') {
        ent.html = e.target.innerHTML;
        const wc = $('#diaryWordCnt');
        if (wc) wc.textContent = countWords(ent.html);
      }
      ent.updatedAt = Date.now();
      const stEl = $('#diarySaveStatus');
      if (stEl) stEl.textContent = 'Đã lưu lúc ' + fmtNoteTime(ent.updatedAt);
      renderDiarySideInPlace();
      scheduleDiarySave();
      return;
    }
    if (e.target.dataset && e.target.dataset.gymField) {
      const target = gymActiveSession || findGymRoutine(gymOpenRoutineId);
      const ei = +e.target.dataset.ei, si = +e.target.dataset.si;
      if (target && target.exercises[ei] && target.exercises[ei].sets[si]) {
        target.exercises[ei].sets[si][e.target.dataset.gymField] = +e.target.value || 0;
        if (!gymActiveSession) saveGymNow();
      }
      return;
    }
    if (id === 'gymSessionNote' && gymActiveSession) {
      gymActiveSession.note = e.target.value;
      return;
    }
    if (id === 'fDraftNote') {
      cfg.note = e.target.value;
      saveTimer();
      return;
    }
    if (id !== 'scFocusSearchIn' && id !== 'scDockSearchIn') return;
    const val = e.target.value.trim();
    clearTimeout(scSearchTimer);
    if (val.length < 2) {
      if (id === 'scFocusSearchIn') { scSearchQuery = val; scSearchResults = []; renderFocusSearchResultsInPlace(); }
      else { scDockResults = []; renderDockSearchResults(); }
      return;
    }
    scSearchTimer = setTimeout(function () {
      if (id === 'scFocusSearchIn') {
        const k = ($('#scFocusSearchType') || {}).value || 'tracks';
        runSoundCloudSearch(val, k, 'focus');
      } else {
        const k = ($('#scDockSearchType') || {}).value || 'tracks';
        runSoundCloudSearch(val, k, 'dock');
      }
    }, 380);
  });
  // Lưu trạng thái tick checkbox To-do bên trong trình soạn thảo Note & Diary
  document.addEventListener('change', function (e) {
    if (e.target.id === 'examJsonIn' && e.target.files && e.target.files[0]) {
      importExamJsonFile(e.target.files[0]);
      e.target.value = '';
      return;
    }
    if (e.target.type === 'checkbox' && e.target.closest('#noteRte')) {
      if (e.target.checked) e.target.setAttribute('checked', 'checked');
      else e.target.removeAttribute('checked');
      const cur = activeNoteObj();
      const rte = $('#noteRte');
      if (cur && rte) { cur.html = rte.innerHTML; cur.updatedAt = Date.now(); scheduleNotesSave(); }
    }
    if (e.target.type === 'checkbox' && e.target.closest('#diaryRte')) {
      if (e.target.checked) e.target.setAttribute('checked', 'checked');
      else e.target.removeAttribute('checked');
      const ent = ensureDiaryEntry(diaryDate);
      const rte = $('#diaryRte');
      if (ent && rte) { ent.html = rte.innerHTML; ent.updatedAt = Date.now(); scheduleDiarySave(); }
    }
  });
  document.addEventListener('toggle', function (e) {
    const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.sid) openSubj[d.dataset.sid] = d.open;
  }, true);
  document.addEventListener('dragover', function (e) { const d = e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
  document.addEventListener('dragleave', function (e) { const d = e.target.closest('#drop'); if (d) d.classList.remove('over'); });
  document.addEventListener('drop', function (e) { const d = e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.remove('over'); uploadFiles(Array.from(e.dataTransfer.files)); } });
  document.addEventListener('change', function (e) { if (e.target.id === 'fileIn') { uploadFiles(Array.from(e.target.files)); e.target.value = ''; } });

  function findTaskObj(date, id) { return ((S.plans[date] || { tasks: [] }).tasks.filter(function (t) { return t.id === id; }))[0]; }

  function act(a, el, ev) {
    const ds = el.dataset;
    switch (a) {
      case 'closeModal': if (el.classList.contains('modal-bg') && ev && ev.target !== el) break; closeModal(); break;
      case 'openConnectApp': {
        const ms = $('#mobileMoreSheet'); if (ms) ms.classList.add('hidden');
        openConnectModal();
        break;
      }
      case 'toggleMobileMore': {
        const ms = $('#mobileMoreSheet');
        if (ms) ms.classList.toggle('hidden');
        break;
      }
      case 'closeMobileMore': {
        if (el.id === 'mobileMoreSheet' && ev && ev.target !== el) break;
        const ms = $('#mobileMoreSheet');
        if (ms) ms.classList.add('hidden');
        break;
      }
      case 'triggerPwaInstall': {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          deferredInstallPrompt.userChoice.then(function (res) {
            if (res && res.outcome === 'accepted') toast('Đang cài Study Studio thành App!');
            deferredInstallPrompt = null;
            closeModal();
          });
        }
        break;
      }
      case 'copyLanUrl': {
        const v = ($('#lanUrlVal') || {}).value || '';
        if (v) navigator.clipboard.writeText(v).then(function () { toast('Đã copy link Wi-Fi: ' + v); });
        break;
      }
      case 'copyTsUrl': {
        const v = ($('#tsUrlVal') || {}).value || '';
        if (v) navigator.clipboard.writeText(v).then(function () { toast('Đã copy link 4G Tailscale: ' + v); });
        break;
      }
      case 'dayPrev': viewDate = L.addDays(viewDate, -1); calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); render(); break;
      case 'dayNext': viewDate = L.addDays(viewDate, 1); calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); render(); break;
      case 'dayToday': viewDate = today(); calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); render(); break;
      case 'pickCalDay': viewDate = ds.date; calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); render(); break;
      case 'toggleCalExpand': {
        calExpanded = !calExpanded;
        try { localStorage.setItem('swr_cal_exp_v1', calExpanded ? '1' : '0'); } catch (e) {}
        render();
        break;
      }
      case 'calPrev': {
        if (calExpanded) { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } }
        else { viewDate = L.addDays(viewDate || today(), -7); calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); }
        render(); break;
      }
      case 'calNext': {
        if (calExpanded) { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } }
        else { viewDate = L.addDays(viewDate || today(), 7); calYear = L.fromISO(viewDate).getFullYear(); calMonth = L.fromISO(viewDate).getMonth(); }
        render(); break;
      }
      case 'openAddExam': openAddExamModal(); break;
      case 'saveNewExam': {
        const lbl = (($('#exLabelIn') || {}).value || '').trim();
        const dt = (($('#exDateIn') || {}).value || '').trim();
        if (!lbl || !dt) { toast('Nhập tên môn thi và chọn ngày thi trước nhé!'); break; }
        if (!Array.isArray(S.customExams)) S.customExams = [];
        S.customExams.push({
          id: L.uid('ex'),
          label: lbl,
          kind: (($('#exKindIn') || {}).value || 'Cuối kì').trim(),
          date: dt,
          time: (($('#exTimeIn') || {}).value || '').trim(),
          room: (($('#exRoomIn') || {}).value || '').trim(),
          code: '',
          subject: ''
        });
        viewDate = dt;
        calYear = L.fromISO(dt).getFullYear();
        calMonth = L.fromISO(dt).getMonth();
        save();
        closeModal();
        render();
        toast('🎓 Đã thêm lịch thi "' + lbl + '" vào ngày ' + L.fmtDate(dt) + '!');
        break;
      }
      case 'delCustomExam': {
        if (!Array.isArray(S.customExams)) break;
        S.customExams = S.customExams.filter(function (x) { return x.id !== ds.id; });
        save();
        render();
        toast('Đã xóa lịch thi');
        break;
      }
      case 'openAddClass': openAddClassModal(); break;
      case 'saveNewClass': {
        const name = (($('#ttName') || {}).value || '').trim();
        if (!name) { toast('Nhập tên môn học trước nhé'); break; }
        timetable.entries.push({
          id: L.uid('tt'),
          classId: (($('#ttClassId') || {}).value || '').trim(),
          code: '',
          name: name,
          dow: +($('#ttDow') || {}).value,
          start: (($('#ttStart') || {}).value || '08:00').trim(),
          end: (($('#ttEnd') || {}).value || '10:00').trim(),
          room: (($('#ttRoom') || {}).value || '').trim(),
          lecturer: (($('#ttLect') || {}).value || '').trim(),
          from: '2026-11-30',
          to: '2027-01-05'
        });
        saveTimetableNow();
        closeModal();
        render();
        toast('Đã thêm lớp vào Thời khóa biểu!');
        break;
      }
      case 'delClass': {
        timetable.entries = timetable.entries.filter(function (c) { return c.id !== ds.id; });
        saveTimetableNow();
        render();
        break;
      }
      case 'chip': sendChat(ds.text); break;
      case 'slashChip': {
        const cmd = ds.cmd || '';
        if (cmd === '/clear') { sendChat('/clear'); break; }
        const inp = $('#chatIn');
        if (inp) {
          inp.value = cmd + (inp.value.replace(/^\/(note|gym|me|todo)\s*/i, ''));
          inp.focus();
        }
        break;
      }
      case 'quickSend': { const i = $('#quickIn'); sendChat(i.value); break; }
      case 'chatSend': { const i = $('#chatIn'); const v = i.value; i.value = ''; sendChat(v); const n = $('#chatIn'); if (n) n.focus(); break; }
      case 'toggleTask': { const t = findTaskObj(ds.date, ds.id); if (t) { L.setTaskDone(S, t, el.checked); save(); render(); } break; }
      case 'delTask': { const p = S.plans[ds.date]; if (p) { const t = findTaskObj(ds.date, ds.id); if (t && t.done) L.setTaskDone(S, t, false); p.tasks = p.tasks.filter(function (x) { return x.id !== ds.id; }); save(); render(); } break; }
      case 'startTask': {
        const t = findTaskObj(ds.date, ds.id); if (!t) break;
        cfg.subject = t.subject; cfg.topic = t.topic || ''; cfg.taskId = t.id;
        if (timer.status === 'idle' || timer.status === 'done') timer = { status: 'idle' };
        saveTimer(); tab = 'focus'; render(); break;
      }
      case 'toggleTopic': { const t = L.findTopic(S, ds.id); if (t) { L.setTopicDone(S, t, el.checked); save(); render(); } break; }
      case 'delTopic': { S.topics[ds.sid] = S.topics[ds.sid].filter(function (t) { return t.id !== ds.id; }); save(); render(); break; }
      case 'addTopic': {
        const n = $('#nt-' + ds.sid), m = $('#ne-' + ds.sid); const name = n.value.trim(); if (!name) break;
        S.topics[ds.sid].push({ id: ds.sid + '-' + L.uid('n'), name: name, est: Math.max(15, +m.value || 90), spent: 0, done: false, tag: '' });
        save(); openSubj[ds.sid] = true; render(); break;
      }
      case 'pickFile': $('#fileIn').click(); break;
      case 'setDocFilter': docFilter = ds.f; render(); break;
      case 'setDocSubj': S.docs[ds.name].subject = el.value; save(); render(); break;
      case 'openDoc':
      case 'viewDoc': openDocReader(ds.name); break;
      case 'closeDocReader': openDocName = null; openDocFullscreen = false; pdfJsDoc = null; pdfJsUrl = ''; render(); break;
      case 'setDocMobPane': docMobilePane = ds.p === 'ai' ? 'ai' : 'doc'; render(); if (docMobilePane === 'ai') scrollDocAi(); else setTimeout(renderPdfJsCurrentPage, 40); break;
      case 'pdfMobPrev': if (pdfJsPage > 1) { pdfJsPage--; render(); } break;
      case 'pdfMobNext': if (pdfJsTotal && pdfJsPage < pdfJsTotal) { pdfJsPage++; render(); } break;
      case 'pdfMobZoomIn': pdfJsScale = Math.min(2.6, Math.round((pdfJsScale + 0.25) * 100) / 100); render(); break;
      case 'pdfMobZoomOut': pdfJsScale = Math.max(0.75, Math.round((pdfJsScale - 0.25) * 100) / 100); render(); break;
      case 'toggleStudyNudge': {
        studyNudgeEnabled = !studyNudgeEnabled;
        try { localStorage.setItem('swr_nudge_en_v1', studyNudgeEnabled ? '1' : '0'); } catch (e) {}
        syncAndroidStudyNudge();
        render();
        toast(studyNudgeEnabled ? '🔥 Đã bật chế độ thúc học 2h ("HỌC NGAY ĐI")!' : 'Đã tắt chế độ thúc học 2h.');
        break;
      }
      case 'toggleDocFullscreen': openDocFullscreen = !openDocFullscreen; render(); break;
      case 'toggleDocAi': openDocHideAi = !openDocHideAi; render(); break;
      case 'docToggleRaw': openDocRawMode = !openDocRawMode; render(); break;
      case 'docZoomIn': openDocZoom = Math.min(24, openDocZoom + 2); render(); break;
      case 'docZoomOut': openDocZoom = Math.max(11, openDocZoom - 2); render(); break;
      case 'docAiChip': sendDocAi(ds.text); break;
      case 'sendDocAi': { const i = $('#docAiIn'); const v = i ? i.value : ''; if (i) i.value = ''; sendDocAi(v); const n = $('#docAiIn'); if (n) n.focus(); break; }
      case 'clearDocAi': if (openDocName) { docAiMsgs[openDocName] = []; saveDocChatsNow(); render(); } break;
      case 'delDoc': {
        if (ev) ev.stopPropagation();
        if (confirm('Xóa file "' + ds.name + '"?')) {
          fetch('/api/delete-doc?name=' + encodeURIComponent(ds.name), { method: 'POST' }).then(function () {
            delete S.docs[ds.name];
            if (openDocName === ds.name) openDocName = null;
            return loadDocs();
          }).then(function () { save(); render(); });
        }
        break;
      }
      case 'askDoc': {
        const i = document.getElementById('q-' + ds.name); const q = i.value.trim(); if (!q) break;
        const id = L.uid('q'); S.docs[ds.name].qa.push({ id: id, q: q, a: null, ts: Date.now() });
        S.inbox.push({ id: L.uid('i'), kind: 'question', doc: ds.name, qid: id, text: q, ts: Date.now(), status: 'pending' });
        save(); render(); toast('Đã gửi câu hỏi vào hàng chờ AI'); break;
      }
      case 'copyPrompt': navigator.clipboard.writeText('đọc hàng chờ Study War Room').then(function () { toast('Đã copy câu lệnh'); }); break;
      // AI Config, Memory & Quick Gemini
      case 'openAiConfig': openAiConfigModal(); break;
      case 'openMemory': openMemoryModal(); break;
      case 'addMemory': {
        const inp = $('#newMemIn');
        const val = (inp ? inp.value : '').trim();
        if (!val) break;
        memories.push(val);
        fetch('/api/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memories: memories }) })
          .then(function () { openMemoryModal(); render(); toast('Đã lưu vào Trí nhớ cá nhân'); });
        break;
      }
      case 'delMemory': {
        memories.splice(+ds.idx, 1);
        fetch('/api/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memories: memories }) })
          .then(function () { openMemoryModal(); render(); });
        break;
      }
      case 'toggleQuickMem': quickUseMemory = !quickUseMemory; render(); break;
      case 'saveInlineGemini': {
        const key = (($('#inlineGeminiKey') || {}).value || '').trim();
        if (!key) { toast('Dán Gemini API Key vào ô trước nhé'); break; }
        fetch('/api/ai-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'gemini', apiKey: key, model: 'gemini-3-flash-preview', baseUrl: '' })
        }).then(function () { return loadAiConfig(); }).then(function () {
          render();
          toast('Đã lưu Gemini 3 Flash mặc định!');
        });
        break;
      }
      case 'quickChip': sendQuickGemini(ds.text); break;
      case 'quickGemSend': { const i = $('#quickGemIn'); const v = i ? i.value : ''; if (i) i.value = ''; sendQuickGemini(v); const n = $('#quickGemIn'); if (n) n.focus(); break; }
      case 'clearQuick': quickMsgs = []; render(); toast('Đã làm mới phiên trò chuyện tạm'); break;
      case 'newGemThread': {
        gemTempMode = false;
        const th = { id: L.uid('g'), title: 'Cuộc trò chuyện mới', ts: Date.now(), msgs: [] };
        gemThreads.unshift(th);
        gemActiveId = th.id;
        saveGemThreads();
        render();
        const inp = $('#quickGemIn'); if (inp) inp.focus();
        break;
      }
      case 'toggleGemTemp': gemTempMode = !gemTempMode; render(); break;
      case 'pickGemThread': gemTempMode = false; gemActiveId = ds.id; render(); break;
      case 'delGemThread': {
        if (ev) ev.stopPropagation();
        gemThreads = gemThreads.filter(function (t) { return t.id !== ds.id; });
        if (gemActiveId === ds.id) gemActiveId = gemThreads[0] ? gemThreads[0].id : null;
        saveGemThreads();
        render();
        break;
      }
      case 'openImportGem': openImportGemModal(); break;
      case 'confirmImportGem': {
        const title = (($('#impGemTitle') || {}).value || '').trim() || 'Chat từ Gemini Plus';
        const body = (($('#impGemBody') || {}).value || '').trim();
        if (!body) { toast('Dán nội dung cuộc trò chuyện trước nhé'); break; }
        gemTempMode = false;
        const th = { id: L.uid('g'), title: title, ts: Date.now(), msgs: [{ role: 'ai', text: '**[Nội dung đã nhập từ gemini.google.com]**\n\n' + body }] };
        gemThreads.unshift(th);
        gemActiveId = th.id;
        saveGemThreads();
        closeModal();
        render();
        toast('Đã nhập cuộc trò chuyện vào danh sách Gemini!');
        break;
      }
      case 'openGeminiPlus': window.open('https://gemini.google.com/app', 'gemini_plus_popup', 'width=560,height=800,menubar=no,toolbar=no,location=yes,status=no'); break;
      case 'aiProvChange': {
        const defModels = { gemini: 'gemini-3-flash-preview', groq: 'llama-3.3-70b-versatile', openai: 'gpt-4o-mini', ollama: 'qwen2.5:7b' };
        const mIn = $('#aiModelIn');
        if (mIn) mIn.value = defModels[el.value] || '';
        break;
      }
      case 'saveAiConfig': {
        const provider = ($('#aiProv') || {}).value || 'gemini';
        const apiKey = (($('#aiKeyIn') || {}).value || '').trim();
        const model = (($('#aiModelIn') || {}).value || '').trim();
        const baseUrl = (($('#aiBaseIn') || {}).value || '').trim();
        fetch('/api/ai-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: provider, apiKey: apiKey, model: model, baseUrl: baseUrl })
        }).then(function (r) { return r.json(); }).then(function () {
          return loadAiConfig();
        }).then(function () {
          closeModal();
          render();
          toast(aiCfg.configured ? 'Đã cập nhật AI (' + (aiCfg.model || aiCfg.provider) + ')!' : 'Chưa nhập API Key');
        });
        break;
      }
      case 'clearAiConfig': {
        fetch('/api/ai-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clearKey: true, provider: 'gemini', model: 'gemini-3-flash-preview', baseUrl: '' })
        }).then(function () { return loadAiConfig(); }).then(function () {
          closeModal(); render(); toast('Đã chuyển về chế độ Offline');
        });
        break;
      }
      // SoundCloud Transport, Search, Playlists & Floating Dock
      case 'scPrev': {
        if (scQueue && scQueue.playlistId && scQueue.idx > 0) {
          playCustomPlaylistTrack(scQueue.playlistId, scQueue.idx - 1);
          break;
        }
        if (scWidget) { try { scWidget.prev(); } catch (e) {} }
        break;
      }
      case 'scTogglePlay': {
        if (scWidget) { try { scWidget.toggle(); } catch (e) {} }
        break;
      }
      case 'scNext': {
        if (scQueue && scQueue.playlistId === '__liked__') {
          const liked = (S.soundcloud && S.soundcloud.liked) || [];
          if (scQueue.idx + 1 < liked.length) {
            playCustomPlaylistTrack('__liked__', scQueue.idx + 1);
            break;
          }
        } else if (scQueue && scQueue.playlistId) {
          const pl = (S.soundcloud && S.soundcloud.playlists || []).filter(function (p) { return p.id === scQueue.playlistId; })[0];
          if (pl && pl.tracks && scQueue.idx + 1 < pl.tracks.length) {
            playCustomPlaylistTrack(pl.id, scQueue.idx + 1);
            break;
          }
        }
        if (scWidget) { try { scWidget.next(); } catch (e) {} }
        break;
      }
      case 'cycleDockSize': {
        scDockSize = scDockSize === 'medium' ? 'expanded' : (scDockSize === 'expanded' ? 'collapsed' : 'medium');
        scDockPrevSize = scDockSize;
        syncSoundCloudHost();
        break;
      }
      case 'dockToEdge': {
        if (scDockSize !== 'edge') scDockPrevSize = scDockSize;
        scDockSize = 'edge';
        scDockSearchOpen = false;
        syncSoundCloudHost();
        break;
      }
      case 'restoreDockFromEdge': {
        scDockSize = (scDockPrevSize && scDockPrevSize !== 'edge') ? scDockPrevSize : 'medium';
        syncSoundCloudHost();
        break;
      }
      case 'toggleDockSearch': {
        scDockSearchOpen = !scDockSearchOpen;
        syncSoundCloudHost();
        if (scDockSearchOpen) { const i = $('#scDockSearchIn'); if (i) i.focus(); }
        break;
      }
      case 'scDockSearch': {
        const q = ($('#scDockSearchIn') || {}).value || '';
        const k = ($('#scDockSearchType') || {}).value || 'tracks';
        runSoundCloudSearch(q, k, 'dock');
        break;
      }
      case 'scPlayDockRes': {
        const item = scDockResults[+ds.idx];
        if (item) {
          scDockSearchOpen = false;
          loadSoundCloudInput(item.url, 'direct', { saveChannel: false, thumb: item.thumb || '', title: item.title || '', autoPlay: true });
        }
        break;
      }
      case 'scFocusSearch': {
        const q = ($('#scFocusSearchIn') || {}).value || '';
        const k = ($('#scFocusSearchType') || {}).value || 'tracks';
        runSoundCloudSearch(q, k, 'focus');
        break;
      }
      case 'scClearSearch': {
        scSearchQuery = '';
        scSearchResults = [];
        scSearching = false;
        render();
        break;
      }
      case 'scNextNature': {
        let next = Math.floor(Math.random() * SC_NATURE_PHOTOS.length);
        if (next === scNatureIdx) next = (scNatureIdx + 1) % SC_NATURE_PHOTOS.length;
        scNatureIdx = next;
        renderFocusSearchResultsInPlace();
        break;
      }
      case 'scPlayFocusRes': {
        const item = scSearchResults[+ds.idx];
        if (item) {
          scWidgetSounds = []; scWidgetSoundIdx = -1;
          scNowSoundObj = { title: item.title || '', artist: item.artist || 'SoundCloud', url: item.url, thumb: item.thumb || '' };
          loadSoundCloudInput(item.url, 'direct', { saveChannel: false, thumb: item.thumb || '', title: item.title || '', autoPlay: true });
        }
        break;
      }
      case 'scOpenAddToPlModal': {
        openAddToPlaylistModal(+ds.idx);
        break;
      }
      case 'scCreatePlaylist': {
        ensureSoundCloudState();
        const name = (prompt('Tên playlist mới (VD: Nhạc Tập Gym, Cày Đêm, Chill...):') || '').trim();
        if (!name) break;
        const pl = { id: L.uid('pl'), name: name, tracks: [] };
        S.soundcloud.playlists.unshift(pl);
        scOpenPlId = pl.id;
        save(); render();
        toast('🎵 Đã tạo playlist "' + name + '"!');
        break;
      }
      case 'scCreatePlAndAdd': {
        ensureSoundCloudState();
        const item = scSearchResults[+ds.idx];
        const name = (($('#scNewPlQuickName') || {}).value || '').trim();
        if (!name || !item) { toast('Nhập tên playlist mới trước nhé'); break; }
        const pl = { id: L.uid('pl'), name: name, tracks: [{ title: item.title, artist: item.artist || '', url: item.url, thumb: item.thumb || '', kind: item.kind || 'track' }] };
        S.soundcloud.playlists.unshift(pl);
        scOpenPlId = pl.id;
        save(); closeModal(); render();
        toast('🎵 Đã tạo "' + name + '" & thêm bài!');
        break;
      }
      case 'scAddTrackToPl': {
        ensureSoundCloudState();
        const item = scSearchResults[+ds.idx];
        const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.pl; })[0];
        if (!item || !pl) break;
        if (!Array.isArray(pl.tracks)) pl.tracks = [];
        if (!pl.tracks.some(function (t) { return t.url === item.url; })) {
          pl.tracks.push({ title: item.title, artist: item.artist || '', url: item.url, thumb: item.thumb || '', kind: item.kind || 'track' });
          save();
          toast('✓ Đã thêm vào "' + pl.name + '"');
        } else {
          toast('Bài này đã có trong "' + pl.name + '" rồi!');
        }
        scOpenPlId = pl.id;
        closeModal(); render();
        break;
      }
      case 'scSelectCustomPl': {
        ensureSoundCloudState();
        const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.id; })[0];
        if (!pl) break;
        scOpenPlId = pl.id;
        scOpenSavedIdx = -1;
        if (pl.tracks && pl.tracks.length) {
          if (scQueue.playlistId !== pl.id) playCustomPlaylistTrack(pl.id, 0);
          else render();
        } else {
          render();
          toast('Playlist "' + pl.name + '" đang trống — tìm bài bên trái rồi bấm + Playlist nhé!');
        }
        break;
      }
      case 'scClosePlDrawer': {
        scOpenPlId = null;
        scOpenSavedIdx = -1;
        render();
        break;
      }
      case 'scToggleLikeCurrent': {
        if (scWidget) {
          try {
            scWidget.getCurrentSound(function (snd) {
              if (snd && snd.title) {
                const liveObj = {
                  title: snd.title,
                  artist: (snd.user && snd.user.username) ? snd.user.username : 'SoundCloud',
                  url: snd.permalink_url || (S && S.soundcloud && S.soundcloud.activeUrl) || '',
                  thumb: (snd.artwork_url || (snd.user && snd.user.avatar_url) || '').replace('-large', '-t200x200')
                };
                scNowTrack = liveObj.title + ' — ' + liveObj.artist;
                scNowSoundObj = liveObj;
                toggleLikeTrack(liveObj);
              } else {
                toggleLikeTrack(currentPlayingTrackObj());
              }
            });
            break;
          } catch (e) {}
        }
        toggleLikeTrack(currentPlayingTrackObj());
        break;
      }
      case 'scToggleLikeSearch': {
        const item = scSearchResults[+ds.idx];
        if (item) {
          toggleLikeTrack(item);
          renderFocusSearchResultsInPlace();
        }
        break;
      }
      case 'scPlayLiked': {
        playCustomPlaylistTrack('__liked__', +ds.ti || 0);
        break;
      }
      case 'scUnlikeIdx': {
        ensureSoundCloudState();
        const t = S.soundcloud.liked[+ds.ti];
        if (t) toggleLikeTrack(t);
        break;
      }
      case 'scAddLikedToAlarm': {
        ensureSoundCloudState();
        const t = S.soundcloud.liked[+ds.ti];
        if (t) addTrackToAlarmList(t);
        break;
      }
      case 'scLikePlTrack': {
        ensureSoundCloudState();
        const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.id; })[0];
        const tr = pl && pl.tracks ? pl.tracks[+ds.ti] : null;
        if (tr) toggleLikeTrack(tr);
        break;
      }
      case 'scSkipWidgetTrack': {
        const ti = +ds.ti;
        if (scWidget && ti >= 0) {
          try {
            scWidget.skip(ti);
            scWidget.play();
            scWidgetSoundIdx = ti;
            if (scWidgetSounds[ti]) {
              scNowTrack = scWidgetSounds[ti].title + ' — ' + scWidgetSounds[ti].artist;
              scNowSoundObj = scWidgetSounds[ti];
            }
            updateScTransportUI();
            render();
          } catch (e) {}
        }
        break;
      }
      case 'scLikeWidgetTrack': {
        const tr = scWidgetSounds[+ds.ti];
        if (tr && tr.url) toggleLikeTrack(tr);
        break;
      }
      case 'scAlarmWidgetTrack': {
        const tr = scWidgetSounds[+ds.ti];
        if (tr && tr.url) addTrackToAlarmList(tr);
        break;
      }
      case 'scTogglePlOpen': {
        scOpenPlId = (scOpenPlId === ds.id) ? null : ds.id;
        render();
        break;
      }
      case 'scPlayCustomPl': {
        scOpenPlId = ds.id;
        playCustomPlaylistTrack(ds.id, 0);
        break;
      }
      case 'scPlayCustomTrack': {
        playCustomPlaylistTrack(ds.id, +ds.ti);
        break;
      }
      case 'scDelTrackFromPl': {
        ensureSoundCloudState();
        const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.id; })[0];
        if (pl && pl.tracks) {
          pl.tracks.splice(+ds.ti, 1);
          save(); render();
        }
        break;
      }
      case 'scDelPlaylist': {
        ensureSoundCloudState();
        const targetPl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.id; })[0];
        S.soundcloud.playlists = (S.soundcloud.playlists || []).filter(function (p) { return p.id !== ds.id; });
        if (scOpenPlId === ds.id) scOpenPlId = null;
        if (scQueue.playlistId === ds.id) scQueue = { playlistId: null, idx: -1 };
        save(); render();
        toast('Đã xóa playlist' + (targetPl ? ' "' + targetPl.name + '"' : '') + '!');
        break;
      }
      case 'scSyncProfileSets': {
        ensureSoundCloudState();
        const rawUser = (($('#scUserSyncIn') || {}).value || S.soundcloud.scUsername || '').trim();
        if (!rawUser) { toast('Nhập tên nick SoundCloud hoặc dán link profile của bạn trước nhé'); break; }
        S.soundcloud.scUsername = rawUser;
        scSyncingSets = true;
        render();
        fetch('/api/sc-profile-sets?user=' + encodeURIComponent(rawUser))
          .then(function (r) { return r.json(); })
          .then(function (j) {
            scSyncingSets = false;
            const items = (j && Array.isArray(j.items)) ? j.items : [];
            let added = 0;
            items.forEach(function (it) {
              if (!it || !it.url) return;
              const ex = S.soundcloud.saved.filter(function (x) { return x.url === it.url; })[0];
              if (!ex) {
                S.soundcloud.saved.unshift({ label: it.title || labelFromSCUrl(it.url), url: it.url, thumb: it.thumb || '' });
                added++;
              } else if (it.thumb && !ex.thumb) {
                ex.thumb = it.thumb;
              }
            });
            if (S.soundcloud.saved.length > 20) S.soundcloud.saved = S.soundcloud.saved.slice(0, 20);
            save(); render();
            toast(items.length ? ('✓ Đã đồng bộ ' + items.length + ' playlist từ nick @' + (j.user || rawUser) + ' (+' + added + ' mới)!') : ('Không tìm thấy playlist công khai nào ở nick @' + rawUser + '. Hãy kiểm tra lại tên nick hoặc bật Public cho playlist trên SoundCloud nhé.'));
          })
          .catch(function () {
            scSyncingSets = false; render();
            toast('Không kết nối được tới SoundCloud lúc này');
          });
        break;
      }
      case 'scSaveFocusRes': {
        ensureSoundCloudState();
        const item = scSearchResults[+ds.idx];
        if (item && !S.soundcloud.saved.some(function (x) { return x.url === item.url; })) {
          S.soundcloud.saved.unshift({ label: item.title.slice(0, 38), url: item.url, thumb: item.thumb || '' });
          if (S.soundcloud.saved.length > 24) S.soundcloud.saved = S.soundcloud.saved.slice(0, 24);
          save(); render(); toast('✓ Đã lưu playlist "' + item.title.slice(0, 28) + '"!');
        } else if (item) {
          toast('Playlist này đã được lưu sẵn rồi!');
        }
        break;
      }
      case 'scMode': {
        ensureSoundCloudState();
        S.soundcloud.mode = ds.m;
        const inp = $('#scUrlIn');
        if (inp && inp.value.trim()) loadSoundCloudInput(inp.value.trim(), ds.m);
        else { save(); render(); }
        break;
      }
      case 'scLoad': {
        const inp = $('#scUrlIn');
        const val = inp ? inp.value : '';
        if (inp) inp.value = '';
        loadSoundCloudInput(val, 'direct', { saveChannel: true, autoPlay: true });
        break;
      }
      case 'scPick': {
        ensureSoundCloudState();
        const idx = +ds.idx;
        const item = S.soundcloud.saved[idx];
        if (item) {
          scOpenPlId = null;
          scOpenSavedIdx = idx;
          if (S.soundcloud.activeUrl !== item.url) {
            scWidgetSounds = [];
            scWidgetSoundIdx = -1;
            loadSoundCloudInput(item.url, 'direct', { saveChannel: false, thumb: item.thumb || '', title: item.label || '', autoPlay: true });
          } else {
            render();
            if (scWidget && !scWidgetSounds.length) {
              try {
                scWidget.getSounds(function (list) {
                  if (Array.isArray(list) && list.length) {
                    scWidgetSounds = list.map(function (snd, i) {
                      return { idx: i, title: (snd && snd.title) || ('Bài #' + (i + 1)), artist: (snd && snd.user && snd.user.username) || 'SoundCloud', url: (snd && snd.permalink_url) || '', thumb: (snd && (snd.artwork_url || (snd.user && snd.user.avatar_url)) || '').replace('-large', '-t200x200') };
                    });
                    render();
                  }
                });
              } catch (e) {}
            }
          }
        }
        break;
      }
      case 'scDel': {
        ensureSoundCloudState();
        const item = S.soundcloud.saved[+ds.idx];
        S.soundcloud.saved.splice(+ds.idx, 1);
        if (item && S.soundcloud.activeUrl === item.url) { S.soundcloud.activeUrl = ''; S.soundcloud.activeEmbedSrc = ''; S.soundcloud.activeLabel = ''; }
        save(); render();
        break;
      }
      case 'scStop': {
        ensureSoundCloudState();
        scError = null;
        S.soundcloud.activeUrl = '';
        S.soundcloud.activeEmbedSrc = '';
        S.soundcloud.activeLabel = '';
        save(); render();
        break;
      }
      case 'scPopup': {
        window.open('https://soundcloud.com/you/likes', 'soundcloud_nick', 'width=480,height=740,menubar=no,toolbar=no,location=yes,status=no');
        break;
      }
      case 'scOpenProfile': {
        window.open('https://soundcloud.com/you/profile', '_blank');
        break;
      }
      case 'goFocus': tab = 'focus'; render(); break;
      // Notes & Phone Reminder
      case 'newNote': {
        noteViewMode = 'notes';
        const folder = noteFilter.indexOf('folder:') === 0 ? noteFilter.slice(7) : (notesData.folders[0] || '');
        if (noteFilter === 'trash') noteFilter = 'all';
        const n = { id: L.uid('n'), title: '', html: '', folder: folder, fav: noteFilter === 'fav', deleted: false, reminderAt: '', reminded: false, updatedAt: Date.now() };
        notesData.notes.unshift(n);
        noteActiveId = n.id;
        noteMobileEditing = true;
        saveNotesNow();
        render();
        const ti = $('#noteTitleIn'); if (ti) ti.focus();
        break;
      }
      case 'setNoteFilter': noteViewMode = 'notes'; noteFilter = ds.f; noteMobileEditing = false; render(); break;
      case 'openNoteDiaryMode': noteViewMode = 'diary'; render(); break;
      case 'openNoteAlarmMode': noteViewMode = 'alarms'; render(); break;
      case 'scAddCurrentToAlarm': {
        ensureSoundCloudState();
        if (scWidget) {
          try {
            scWidget.getCurrentSound(function (snd) {
              if (snd && snd.title) {
                addTrackToAlarmList({
                  title: snd.title,
                  artist: (snd.user && snd.user.username) ? snd.user.username : 'SoundCloud',
                  url: snd.permalink_url || (S && S.soundcloud && S.soundcloud.activeUrl) || '',
                  thumb: (snd.artwork_url || (snd.user && snd.user.avatar_url) || '').replace('-large', '-t200x200')
                });
              } else {
                addTrackToAlarmList(currentPlayingTrackObj());
              }
            });
            break;
          } catch (e) {}
        }
        addTrackToAlarmList(currentPlayingTrackObj());
        break;
      }
      case 'scAddSearchToAlarm': {
        const item = scSearchResults[+ds.idx];
        if (item) addTrackToAlarmList(item);
        break;
      }
      case 'scAddPlTrackToAlarm': {
        ensureSoundCloudState();
        const pl = (S.soundcloud.playlists || []).filter(function (p) { return p.id === ds.id; })[0];
        const tr = pl && pl.tracks ? pl.tracks[+ds.ti] : null;
        if (tr) addTrackToAlarmList(tr);
        break;
      }
      case 'openAddAlarm': {
        openModal(
          '<div class="row" style="margin-bottom:12px"><div><div class="kicker">Báo thức SoundCloud</div><h2 style="margin:0;font-size:18px">⏰ Thêm báo thức mới</h2></div><span class="spacer"></span><button type="button" class="btn sm" data-act="closeModal">Đóng</button></div>' +
          '<div class="form-grid">' +
            '<label class="kicker">Giờ báo thức</label>' +
            '<input type="time" id="alTimeIn" value="06:30" style="font-size:20px;font-weight:700" />' +
            '<label class="kicker">Nhãn báo thức</label>' +
            '<input type="text" id="alLabelIn" placeholder="VD: Dậy ôn Signal Processing" />' +
            '<label class="kicker">Lặp lại</label>' +
            '<select id="alRepeatIn"><option value="once">1 lần</option><option value="daily">Hằng ngày</option></select>' +
          '</div>' +
          '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" class="btn sm" data-act="closeModal">Hủy</button><button type="button" class="btn primary" data-act="saveNewAlarm">⏰ Lưu báo thức</button></div>'
        );
        break;
      }
      case 'saveNewAlarm': {
        const tm = (($('#alTimeIn') || {}).value || '').trim();
        if (!tm) { toast('Chọn giờ báo thức trước nhé!'); break; }
        const lbl = (($('#alLabelIn') || {}).value || '').trim() || 'Báo thức Study Studio';
        const rep = (($('#alRepeatIn') || {}).value || 'once');
        if (!Array.isArray(alarmData.alarms)) alarmData.alarms = [];
        alarmData.alarms.unshift({ id: L.uid('al'), time: tm, date: '', label: lbl, repeat: rep, enabled: true, createdAt: Date.now() });
        saveAlarmsNow();
        closeModal();
        render();
        toast('⏰ Đã đặt báo thức lúc ' + tm + '!');
        break;
      }
      case 'toggleAlarm': {
        const al = (alarmData.alarms || []).filter(function (a) { return a.id === ds.id; })[0];
        if (al) { al.enabled = !al.enabled; saveAlarmsNow(); render(); }
        break;
      }
      case 'deleteAlarm': {
        alarmData.alarms = (alarmData.alarms || []).filter(function (a) { return a.id !== ds.id; });
        saveAlarmsNow(); render(); toast('Đã xóa báo thức');
        break;
      }
      case 'playAlarmTrack': {
        const tr = (alarmData.tracks || [])[+ds.idx];
        if (tr) loadSoundCloudInput(tr.url, 'direct', { saveChannel: false, title: tr.title, autoPlay: true });
        break;
      }
      case 'delAlarmTrack': {
        alarmData.tracks = (alarmData.tracks || []).filter(function (_, i) { return i !== +ds.idx; });
        saveAlarmsNow(); render(); toast('Đã bỏ khỏi danh sách nhạc báo thức');
        break;
      }
      case 'scQuickPreset': {
        const p = SC_QUICK_PRESETS[+ds.idx];
        if (p) loadSoundCloudInput(p.url, 'direct', { saveChannel: false, title: p.label, autoPlay: true });
        break;
      }
      case 'planGymToday': {
        const planned = planGymForDate(viewDate || today(), '');
        if (planned) {
          tab = 'home';
          render();
          toast('🏋️ Đã tự chọn buổi tiếp theo: ' + planned.split + ' lên tab Hôm nay!');
        }
        break;
      }
      case 'homeToggleGymEx': {
        const pg = gymData.planned && gymData.planned[ds.date];
        if (pg && pg.exercises[+ds.idx]) {
          pg.exercises[+ds.idx].done = !pg.exercises[+ds.idx].done;
          saveGymNow(); render();
        }
        break;
      }
      case 'homeOpenGymRoutine': {
        tab = 'gym';
        gymOpenRoutineId = ds.id || null;
        render();
        break;
      }
      case 'homeFinishPlannedGym': {
        const pg = gymData.planned && gymData.planned[ds.date];
        if (!pg) break;
        const doneList = pg.exercises.filter(function (e) { return e.done; });
        const useList = doneList.length ? doneList : pg.exercises;
        logGymWorkout({
          date: ds.date,
          split: pg.split,
          exercises: useList.map(function (e) { return { name: e.name, sets: e.sets || [{ kg: 0, reps: 10 }] }; }),
          note: 'Hoàn thành từ To-do Hôm nay',
          source: 'manual'
        });
        pg.logged = true;
        saveGymNow(); render();
        toast('🏆 Đã lưu buổi ' + pg.split + ' vào Lịch Track Gym!');
        break;
      }
      case 'homeClearPlannedGym': {
        if (gymData.planned && gymData.planned[ds.date]) {
          delete gymData.planned[ds.date];
          saveGymNow(); render();
        }
        break;
      }
      case 'completeHomeNote': {
        const n = findNoteById(ds.id);
        if (!n) break;
        const title = n.title || 'Ghi chú';
        notesData.notes = (notesData.notes || []).filter(function (x) { return x.id !== ds.id; });
        if (noteActiveId === ds.id) { noteActiveId = null; noteMobileEditing = false; }
        saveNotesNow();
        render();
        toast('✓ Đã hoàn thành & tự xóa: ' + title);
        break;
      }
      case 'openHomeNote': {
        tab = 'notes';
        noteViewMode = 'notes';
        noteActiveId = ds.id;
        noteMobileEditing = true;
        render();
        break;
      }
      case 'quickAddHomeTodo': {
        const title = (prompt('Nhiệm vụ / Deadline mới (lưu vào Note → Nhiệm vụ, tick xong tự xóa):') || '').trim();
        if (!title) break;
        if (!Array.isArray(notesData.folders)) notesData.folders = [];
        if (notesData.folders.indexOf('Nhiệm vụ') < 0) notesData.folders.unshift('Nhiệm vụ');
        const n = { id: L.uid('n'), title: title, html: '', folder: 'Nhiệm vụ', fav: false, pinned: false, deleted: false, reminderAt: '', reminded: false, updatedAt: Date.now() };
        notesData.notes.unshift(n);
        saveNotesNow();
        render();
        toast('📝 Đã thêm vào thư mục Nhiệm vụ!');
        break;
      }
      case 'gymCalPrev': gymCalMonth--; if (gymCalMonth < 0) { gymCalMonth = 11; gymCalYear--; } render(); break;
      case 'gymCalNext': gymCalMonth++; if (gymCalMonth > 11) { gymCalMonth = 0; gymCalYear++; } render(); break;
      case 'gymCalToday': {
        const d0 = L.fromISO(today());
        gymCalYear = d0.getFullYear(); gymCalMonth = d0.getMonth(); gymCalSelDate = '';
        render();
        break;
      }
      case 'gymCalPick': {
        gymCalSelDate = (gymCalSelDate === ds.date) ? '' : (ds.date || '');
        render();
        break;
      }
      case 'selectNote': {
        if (suppressNextNoteClick) { suppressNextNoteClick = false; break; }
        noteActiveId = ds.id; noteMobileEditing = true; render(); break;
      }
      case 'noteMenuPin': {
        const n = findNoteById(ds.id); if (!n) break;
        n.pinned = !n.pinned; saveNotesNow(); closeModal(); render();
        toast(n.pinned ? '📌 Đã ghim ưu tiên lên đầu!' : 'Đã bỏ ghim ưu tiên');
        break;
      }
      case 'noteMenuFav': {
        const n = findNoteById(ds.id); if (!n) break;
        n.fav = !n.fav; saveNotesNow(); closeModal(); render();
        toast(n.fav ? '⭐ Đã thêm vào Yêu thích' : 'Đã bỏ Yêu thích');
        break;
      }
      case 'noteMenuRem': {
        noteActiveId = ds.id; closeModal(); openReminderModal(); break;
      }
      case 'noteMenuMergePick': {
        const src = findNoteById(ds.id); if (!src) break;
        const others = (notesData.notes || []).filter(function (x) { return !x.deleted && x.id !== src.id; });
        openModal(
          '<div class="row" style="margin-bottom:10px"><div><div class="kicker">Gộp ghi chú</div><h2 style="margin:0;font-size:17px">Gộp "' + esc(src.title || 'Ghi chú') + '" vào ghi chú nào?</h2></div><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div>' +
          (others.length ? '<div class="note-act-list" style="max-height:320px;overflow-y:auto">' + others.map(function (o) {
            return '<button type="button" class="note-act-item" data-act="noteMenuMergeDo" data-src="' + esc(src.id) + '" data-dst="' + esc(o.id) + '"><span>📝</span><span style="flex:1;text-align:left"><b>' + esc(o.title || 'Ghi chú chưa đặt tên') + '</b> <span class="small muted">(' + esc(o.folder || 'Chưa phân loại') + ')</span></span></button>';
          }).join('') + '</div>' : '<div class="small muted">Không có ghi chú nào khác để gộp.</div>')
        );
        break;
      }
      case 'noteMenuMergeDo': {
        const src = findNoteById(ds.src);
        const dst = findNoteById(ds.dst);
        if (!src || !dst) break;
        const addBlock = '<hr/><p><b>' + esc(src.title || '') + '</b></p>' + (src.html || '');
        dst.html = (dst.html || '') + addBlock;
        dst.updatedAt = Date.now();
        notesData.notes = notesData.notes.filter(function (x) { return x.id !== src.id; });
        noteActiveId = dst.id;
        saveNotesNow(); closeModal(); render();
        toast('🔗 Đã gộp ghi chú thành công!');
        break;
      }
      case 'folderMenuRename': {
        const oldName = ds.folder;
        const newName = (prompt('Đổi tên thư mục "' + oldName + '" thành:', oldName) || '').trim();
        if (!newName || newName === oldName) break;
        notesData.folders = (notesData.folders || []).map(function (f) { return f === oldName ? newName : f; });
        (notesData.notes || []).forEach(function (n) { if (n.folder === oldName) n.folder = newName; });
        dedupeNoteFolders();
        if (noteFilter === 'folder:' + oldName) noteFilter = 'folder:' + newName;
        saveNotesNow(); closeModal(); render();
        toast('✏️ Đã đổi tên thư mục thành "' + newName + '"');
        break;
      }
      case 'folderMenuMergeDo': {
        const fromF = ds.from, toF = ds.to;
        if (!fromF || !toF || fromF === toF) break;
        (notesData.notes || []).forEach(function (n) { if (n.folder === fromF) n.folder = toF; });
        notesData.folders = (notesData.folders || []).filter(function (f) { return f !== fromF; });
        if (noteFilter === 'folder:' + fromF) noteFilter = 'folder:' + toF;
        saveNotesNow(); closeModal(); render();
        toast('🔗 Đã gộp thư mục "' + fromF + '" vào "' + toF + '"!');
        break;
      }
      case 'folderMenuDelete': {
        const f = ds.folder;
        if (!confirm('Xóa thư mục "' + f + '"? (Các ghi chú bên trong sẽ được giữ lại trong "Cá nhân")')) break;
        (notesData.notes || []).forEach(function (n) { if (n.folder === f) n.folder = 'Cá nhân'; });
        notesData.folders = (notesData.folders || []).filter(function (x) { return x !== f; });
        if (noteFilter === 'folder:' + f) noteFilter = 'all';
        saveNotesNow(); closeModal(); render();
        toast('🗑️ Đã xóa thư mục "' + f + '"');
        break;
      }
      case 'noteMenuMove': {
        const n = findNoteById(ds.id); if (!n) break;
        n.folder = ds.folder; n.updatedAt = Date.now(); saveNotesNow(); closeModal(); render();
        toast('Đã chuyển sang thư mục ' + ds.folder);
        break;
      }
      case 'noteMenuTrash': {
        const n = findNoteById(ds.id); if (!n) break;
        n.deleted = true; n.pinned = false;
        if (noteActiveId === n.id) { noteActiveId = null; noteMobileEditing = false; }
        saveNotesNow(); closeModal(); render();
        toast('🗑️ Đã chuyển ghi chú vào Thùng rác');
        break;
      }
      case 'noteMenuRestore': {
        const n = findNoteById(ds.id); if (!n) break;
        n.deleted = false; noteFilter = 'all'; saveNotesNow(); closeModal(); render();
        toast('Đã khôi phục ghi chú');
        break;
      }
      case 'noteMenuPurge': {
        const n = findNoteById(ds.id); if (!n) break;
        if (confirm('Xóa vĩnh viễn ghi chú này?')) {
          notesData.notes = notesData.notes.filter(function (x) { return x.id !== n.id; });
          if (noteActiveId === n.id) { noteActiveId = null; noteMobileEditing = false; }
          saveNotesNow(); closeModal(); render();
        }
        break;
      }
      case 'noteMobileBack': noteMobileEditing = false; render(); break;
      case 'openReminderModal': openReminderModal(); break;
      case 'remReqPerm': {
        ensureNativePushSubscribed(true).then(function (ok) {
          openReminderModal();
          toast(ok ? '✓ Đã kết nối thông báo trực tiếp trên thiết bị này!' : 'Hãy cho phép thông báo trong cài đặt trình duyệt nhé');
        });
        break;
      }
      case 'remPreset': {
        const cur = activeNoteObj(); if (!cur) break;
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(function () {});
        }
        if (!Array.isArray(notesData.folders)) notesData.folders = [];
        if (notesData.folders.indexOf('Nhiệm vụ') < 0) notesData.folders.unshift('Nhiệm vụ');
        const curFl = L.fold(String(cur.folder || '').trim());
        if (!curFl || curFl === 'chua phan loai' || curFl === 'to-do list') cur.folder = 'Nhiệm vụ';
        cur.reminderAt = ds.val; cur.reminded = false; cur.updatedAt = Date.now();
        saveNotesNow(); closeModal(); render();
        toast('🔔 Đã đặt deadline lúc ' + fmtRemLabel(ds.val) + ' (thư mục Nhiệm vụ)');
        break;
      }
      case 'remSaveCustom': {
        const cur = activeNoteObj(); if (!cur) break;
        const d = ($('#remDateIn') || {}).value;
        const t = ($('#remTimeIn') || {}).value;
        if (!d || !t) { toast('Chọn đủ Ngày và Thời gian nhé'); break; }
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(function () {});
        }
        if (!Array.isArray(notesData.folders)) notesData.folders = [];
        if (notesData.folders.indexOf('Nhiệm vụ') < 0) notesData.folders.unshift('Nhiệm vụ');
        const curFl = L.fold(String(cur.folder || '').trim());
        if (!curFl || curFl === 'chua phan loai' || curFl === 'to-do list') cur.folder = 'Nhiệm vụ';
        cur.reminderAt = d + 'T' + t; cur.reminded = false; cur.updatedAt = Date.now();
        saveNotesNow(); closeModal(); render();
        toast('🔔 Đã đặt deadline lúc ' + fmtRemLabel(cur.reminderAt) + ' (thư mục Nhiệm vụ)');
        break;
      }
      case 'remCopyNtfy': {
        const topic = (notifyCfg && notifyCfg.ntfyTopic) || 'studystudio-hieusy-h0pyfx';
        navigator.clipboard.writeText(topic).then(function () { toast('✓ Đã copy mã kênh ntfy: ' + topic); });
        break;
      }
      case 'remTestPush': {
        const cur = activeNoteObj();
        ensureNativePushSubscribed(true).then(function () {
          return fetch('/api/notify-test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: 'Nhắc nhở',
              message: cur ? (cur.title || 'Test thông báo Study Studio') : 'Test thông báo trực tiếp Study Studio!',
              noteId: cur ? cur.id : ''
            })
          });
        }).then(function (r) { return r.json(); }).then(function (j) {
          toast(j.ok ? '🔔 ' + j.info : (j.info || 'Không gửi được'));
        }).catch(function () { toast('Lỗi kết nối tới server'); });
        break;
      }
      case 'remClear': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.reminderAt = ''; cur.reminded = false; cur.updatedAt = Date.now();
        saveNotesNow(); closeModal(); render();
        toast('Đã hủy lời nhắc');
        break;
      }
      case 'remExportIcs': {
        const cur = activeNoteObj();
        if (cur) downloadReminderIcs(cur);
        break;
      }
      case 'addNoteFolder': {
        const name = (prompt('Tên thư mục ghi chú mới:') || '').trim();
        if (!name) break;
        if (notesData.folders.indexOf(name) < 0) notesData.folders.push(name);
        noteFilter = 'folder:' + name;
        saveNotesNow(); render();
        break;
      }
      case 'noteFmt': {
        const rte = $('#noteRte'); if (rte) rte.focus();
        document.execCommand(ds.cmd, false, null);
        const cur = activeNoteObj();
        if (cur && rte) { cur.html = rte.innerHTML; cur.updatedAt = Date.now(); scheduleNotesSave(); }
        break;
      }
      case 'noteColor': {
        const rte = $('#noteRte'); if (rte) rte.focus();
        document.execCommand('foreColor', false, ds.val);
        const cur = activeNoteObj();
        if (cur && rte) { cur.html = rte.innerHTML; cur.updatedAt = Date.now(); scheduleNotesSave(); }
        break;
      }
      case 'noteInsertTodo': {
        const rte = $('#noteRte'); if (!rte) break;
        rte.focus();
        document.execCommand('insertHTML', false, '<div class="note-todo-row"><input type="checkbox" /><span>Việc cần làm...</span></div>');
        const cur = activeNoteObj();
        if (cur) { cur.html = rte.innerHTML; cur.updatedAt = Date.now(); scheduleNotesSave(); }
        break;
      }
      // Diary actions
      case 'pickDiaryDay': {
        diaryDate = ds.date;
        diaryCalYear = L.fromISO(diaryDate).getFullYear();
        diaryCalMonth = L.fromISO(diaryDate).getMonth();
        render();
        break;
      }
      case 'diaryToday': {
        diaryDate = today();
        diaryCalYear = L.fromISO(diaryDate).getFullYear();
        diaryCalMonth = L.fromISO(diaryDate).getMonth();
        render();
        break;
      }
      case 'diaryPrevDay': {
        diaryDate = L.addDays(diaryDate, -1);
        diaryCalYear = L.fromISO(diaryDate).getFullYear();
        diaryCalMonth = L.fromISO(diaryDate).getMonth();
        render();
        break;
      }
      case 'diaryNextDay': {
        diaryDate = L.addDays(diaryDate, 1);
        diaryCalYear = L.fromISO(diaryDate).getFullYear();
        diaryCalMonth = L.fromISO(diaryDate).getMonth();
        render();
        break;
      }
      case 'diaryCalPrev': diaryCalMonth--; if (diaryCalMonth < 0) { diaryCalMonth = 11; diaryCalYear--; } render(); break;
      case 'diaryCalNext': diaryCalMonth++; if (diaryCalMonth > 11) { diaryCalMonth = 0; diaryCalYear++; } render(); break;
      case 'diarySetMood': {
        const ent = ensureDiaryEntry(diaryDate);
        ent.mood = ent.mood === ds.mood ? '' : ds.mood;
        ent.updatedAt = Date.now();
        saveDiaryNow();
        render();
        break;
      }
      case 'diaryFmt': {
        const rte = $('#diaryRte'); if (rte) rte.focus();
        document.execCommand(ds.cmd, false, null);
        const ent = ensureDiaryEntry(diaryDate);
        if (rte) { ent.html = rte.innerHTML; ent.updatedAt = Date.now(); renderDiarySideInPlace(); scheduleDiarySave(); }
        break;
      }
      case 'diaryColor': {
        const rte = $('#diaryRte'); if (rte) rte.focus();
        document.execCommand('foreColor', false, ds.val);
        const ent = ensureDiaryEntry(diaryDate);
        if (rte) { ent.html = rte.innerHTML; ent.updatedAt = Date.now(); renderDiarySideInPlace(); scheduleDiarySave(); }
        break;
      }
      case 'diaryInsertTodo': {
        const rte = $('#diaryRte'); if (!rte) break;
        rte.focus();
        document.execCommand('insertHTML', false, '<div class="note-todo-row"><input type="checkbox" /><span>Điều muốn làm...</span></div>');
        const ent = ensureDiaryEntry(diaryDate);
        ent.html = rte.innerHTML; ent.updatedAt = Date.now(); renderDiarySideInPlace(); scheduleDiarySave();
        break;
      }
      case 'diaryInsertQuote': {
        const rte = $('#diaryRte'); if (!rte) break;
        rte.focus();
        document.execCommand('insertHTML', false, '<blockquote>Ghi lại một câu tâm đắc hôm nay...</blockquote><p><br></p>');
        const ent = ensureDiaryEntry(diaryDate);
        ent.html = rte.innerHTML; ent.updatedAt = Date.now(); renderDiarySideInPlace(); scheduleDiarySave();
        break;
      }
      case 'diaryClearDay': {
        if (confirm('Xóa toàn bộ nội dung nhật ký ngày ' + L.fmtDate(diaryDate) + '?')) {
          if (diaryData.entries) delete diaryData.entries[diaryDate];
          saveDiaryNow();
          render();
          toast('Đã xóa trang nhật ký ngày ' + L.fmtDate(diaryDate));
        }
        break;
      }
      // Gym actions
      case 'gymOpenRoutine': gymOpenRoutineId = ds.id; render(); break;
      case 'gymBackList': gymOpenRoutineId = null; render(); break;
      case 'gymStartRoutine': {
        const r = findGymRoutine(ds.id);
        if (!r) break;
        gymOpenRoutineId = r.id;
        gymActiveSession = {
          id: r.id,
          name: r.name,
          startedAt: Date.now(),
          note: '',
          exercises: (r.exercises || []).map(function (e) {
            return {
              name: e.name,
              prev: e.prev || '',
              sets: (e.sets || []).map(function (s) { return { kg: +s.kg || 0, reps: +s.reps || 0, done: false }; })
            };
          })
        };
        render();
        toast('🔥 Bắt đầu buổi ' + r.name + '! Tick xong từng hiệp rồi lưu nhé.');
        break;
      }
      case 'gymToggleSetDone': {
        if (!gymActiveSession) break;
        const st = gymActiveSession.exercises[+ds.ei] && gymActiveSession.exercises[+ds.ei].sets[+ds.si];
        if (st) { st.done = !st.done; render(); }
        break;
      }
      case 'gymAddSet': {
        const target = gymActiveSession || findGymRoutine(gymOpenRoutineId);
        if (!target) break;
        const ex = target.exercises[+ds.ei];
        if (!ex) break;
        const last = ex.sets[ex.sets.length - 1] || { kg: 0, reps: 10 };
        ex.sets.push({ kg: +last.kg || 0, reps: +last.reps || 0, done: false });
        if (!gymActiveSession) saveGymNow();
        render();
        break;
      }
      case 'gymDelSet': {
        const target = findGymRoutine(gymOpenRoutineId);
        if (!target) break;
        const ex = target.exercises[+ds.ei];
        if (ex && ex.sets.length > 1) { ex.sets.splice(+ds.si, 1); saveGymNow(); render(); }
        break;
      }
      case 'gymAddExercise': {
        const name = (prompt('Tên bài tập mới (VD: Lateral Raise, Barbell Curl...):') || '').trim();
        if (!name) break;
        const target = gymActiveSession || findGymRoutine(gymOpenRoutineId);
        if (!target) break;
        target.exercises.push({ name: name, sets: [{ kg: 0, reps: 10 }, { kg: 0, reps: 10 }, { kg: 0, reps: 10 }] });
        if (!gymActiveSession) saveGymNow();
        render();
        break;
      }
      case 'gymAddRoutine': {
        const name = (prompt('Tên buổi Split mới (VD: Arms & Core, Cardio...):') || '').trim();
        if (!name) break;
        const r = { id: L.uid('r'), name: name, muscles: ['Tùy chỉnh'], exercises: [{ name: 'Bài tập 1', sets: [{ kg: 0, reps: 10 }, { kg: 0, reps: 10 }, { kg: 0, reps: 10 }] }] };
        gymData.routines.push(r);
        gymOpenRoutineId = r.id;
        saveGymNow();
        render();
        break;
      }
      case 'gymFinishSession': {
        if (!gymActiveSession) break;
        const noteVal = (($('#gymSessionNote') || {}).value || gymActiveSession.note || '').trim();
        const dur = Math.max(1, Math.round((Date.now() - gymActiveSession.startedAt) / 60000));
        const d0 = new Date(gymActiveSession.startedAt);
        const pad = function (n) { return String(n).padStart(2, '0'); };
        const startStr = pad(d0.getHours()) + ':' + pad(d0.getMinutes());
        // Lấy các hiệp đã tick (nếu chưa tick hiệp nào thì lưu toàn bộ hiệp có reps > 0)
        const exToSave = gymActiveSession.exercises.map(function (ex) {
          const ticked = ex.sets.filter(function (s) { return s.done; });
          const useSets = ticked.length ? ticked : ex.sets.filter(function (s) { return (+s.reps || 0) > 0 || (+s.kg || 0) > 0; });
          return { name: ex.name, sets: useSets.map(function (s) { return { kg: +s.kg || 0, reps: +s.reps || 0 }; }) };
        }).filter(function (ex) { return ex.sets.length; });

        if (!exToSave.length) { toast('Chưa có hiệp nào có số reps/tạ để lưu!'); break; }
        logGymWorkout({
          date: today(),
          split: gymActiveSession.name,
          startTime: startStr,
          durationMin: dur,
          note: noteVal,
          exercises: exToSave,
          source: 'manual'
        });
        gymActiveSession = null;
        gymOpenRoutineId = null;
        render();
        toast('🏆 Đã lưu buổi tập vào Bảng tiến độ Gym!');
        break;
      }
      case 'gymCancelSession': {
        if (confirm('Hủy buổi tập đang chạy?')) { gymActiveSession = null; render(); }
        break;
      }
      case 'gymSetLogFilter': gymLogFilter = ds.sp; render(); break;
      case 'gymDelLog': {
        if (confirm('Xóa buổi tập này khỏi bảng tiến độ?')) {
          gymData.logs = (gymData.logs || []).filter(function (l) { return l.id !== ds.id; });
          saveGymNow(); render();
        }
        break;
      }
      case 'gymGoEdward': {
        tab = 'chat';
        render();
        const ci = $('#chatIn');
        if (ci) {
          ci.value = 'Nay tập ';
          ci.focus();
        }
        break;
      }
      case 'noteToggleFav': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.fav = !cur.fav; saveNotesNow(); render(); break;
      }
      case 'noteChangeFolder': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.folder = el.value; cur.updatedAt = Date.now(); saveNotesNow(); render(); break;
      }
      case 'noteTrash': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.deleted = true; saveNotesNow(); render(); toast('Đã chuyển ghi chú vào Thùng rác'); break;
      }
      case 'noteRestore': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.deleted = false; noteFilter = 'all'; saveNotesNow(); render(); toast('Đã khôi phục ghi chú'); break;
      }
      case 'notePurge': {
        const cur = activeNoteObj(); if (!cur) break;
        if (confirm('Xóa vĩnh viễn ghi chú này?')) {
          notesData.notes = notesData.notes.filter(function (n) { return n.id !== cur.id; });
          noteActiveId = null; saveNotesNow(); render();
        }
        break;
      }
      case 'noteSetReminder': {
        const cur = activeNoteObj(); const v = ($('#noteRemIn') || {}).value;
        if (!cur) break;
        if (!v) { toast('Chọn ngày & giờ nhắc nhở trước nhé'); break; }
        cur.reminderAt = v; cur.reminded = false; cur.updatedAt = Date.now();
        saveNotesNow(); render();
        toast('Đã hẹn nhắc về điện thoại lúc ' + fmtRemLabel(v) + '!');
        break;
      }
      case 'noteClearReminder': {
        const cur = activeNoteObj(); if (!cur) break;
        cur.reminderAt = ''; cur.reminded = false; saveNotesNow(); render(); toast('Đã hủy lịch nhắc'); break;
      }
      case 'notePushNow': {
        const cur = activeNoteObj(); if (!cur) break;
        fetch('/api/notify-test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: cur.title || 'Ghi chú Study Studio', message: stripHtml(cur.html) || 'Kiểm tra ghi chú trên Study Studio!' })
        }).then(function (r) { return r.json(); }).then(function (j) {
          toast(j.ok ? 'Đã bắn thông báo về điện thoại! (' + j.info + ')' : (j.info || 'Chưa gửi được'));
        });
        break;
      }
      case 'openNotifySetup': openNotifySetupModal(); break;
      case 'nfProvChange': {
        const p = el.value;
        const nb = $('#nfNtfyBox'), tb = $('#nfTgBox');
        if (nb) nb.classList.toggle('hidden', p !== 'ntfy');
        if (tb) tb.classList.toggle('hidden', p !== 'telegram');
        break;
      }
      case 'copyNtfyTopic': {
        const t = ($('#nfTopic') || {}).value || notifyCfg.ntfyTopic || '';
        navigator.clipboard.writeText(t).then(function () { toast('Đã copy mã kênh: ' + t); });
        break;
      }
      case 'saveNotifyCfg': {
        const provider = ($('#nfProv') || {}).value || 'ntfy';
        const ntfyTopic = (($('#nfTopic') || {}).value || '').trim();
        const tgToken = (($('#nfTgToken') || {}).value || '').trim();
        const tgChatId = (($('#nfTgChat') || {}).value || '').trim();
        fetch('/api/notify-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: provider, ntfyTopic: ntfyTopic, tgToken: tgToken, tgChatId: tgChatId, enabled: true })
        }).then(function (r) { return r.json(); }).then(function (j) {
          if (j.config) notifyCfg = j.config;
          closeModal(); render(); toast('Đã lưu cấu hình nhắc nhở điện thoại!');
        });
        break;
      }
      case 'testNotifyPhone': {
        const provider = ($('#nfProv') || {}).value || 'ntfy';
        const ntfyTopic = (($('#nfTopic') || {}).value || '').trim();
        const tgToken = (($('#nfTgToken') || {}).value || '').trim();
        const tgChatId = (($('#nfTgChat') || {}).value || '').trim();
        fetch('/api/notify-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: provider, ntfyTopic: ntfyTopic, tgToken: tgToken, tgChatId: tgChatId, enabled: true })
        }).then(function () { return loadNotifyCfg(); }).then(function () {
          return fetch('/api/notify-test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        }).then(function (r) { return r.json(); }).then(function (j) {
          toast(j.ok ? 'Thành công! Kiểm tra điện thoại xem rung chưa nhé (' + j.info + ')' : (j.info || 'Gửi thất bại'));
        });
        break;
      }
      // Focus timer
      case 'setPomoTab': {
        if (timer.status === 'run' || timer.status === 'pause') break;
        pomoTab = ds.m || 'focus';
        render();
        break;
      }
      case 'testBell': {
        beep();
        toast('🔔 Chuông báo hết phiên đã sẵn sàng!');
        break;
      }
      case 'preset': pomoTab = 'focus'; cfg.mins = +ds.m; saveTimer(); render(); break;
      case 'customMin': pomoTab = 'focus'; cfg.mins = Math.max(1, Math.min(240, +el.value || 50)); saveTimer(); render(); break;
      case 'fSubj': cfg.subject = el.value; cfg.topic = ''; cfg.taskId = null; saveTimer(); render(); break;
      case 'fTopic': cfg.topic = el.value; cfg.taskId = null; saveTimer(); render(); break;
      case 'start': {
        unlockAudioCtx();
        if (pomoTab === 'short' || pomoTab === 'long') {
          const bm = pomoTab === 'short' ? 5 : 15;
          timer = { status: 'run', mode: 'break', breakKind: pomoTab, totalSec: bm * 60, endAt: Date.now() + bm * 60000, note: pomoTab === 'short' ? 'Short Break · Nghỉ ngắn 5 phút' : 'Long Break · Nghỉ dài 15 phút' };
          pomoFsOpen = true;
          saveTimer(); render(); break;
        }
        const draftEl = $('#fDraftNote');
        if (draftEl) cfg.note = draftEl.value.trim();
        const total = cfg.mins * 60;
        timer = { status: 'run', mode: 'focus', totalSec: total, endAt: Date.now() + total * 1000, subject: cfg.subject || 'signal', topic: cfg.topic || '', taskId: cfg.taskId || null, note: cfg.note || '' };
        pomoFsOpen = true;
        saveTimer(); render(); break;
      }
      case 'pomoOpenFs': pomoFsOpen = true; render(); break;
      case 'pomoCloseFs': {
        pomoFsOpen = false;
        if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(function () {}); }
        render(); break;
      }
      case 'pomoToggleBrowserFs': {
        const ov = $('#pomoFsOverlay');
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(function () {});
        } else if (ov && ov.requestFullscreen) {
          ov.requestFullscreen().catch(function () {});
        }
        break;
      }
      case 'pomoRestart': {
        const total = timer.totalSec || cfg.mins * 60;
        timer.status = 'run';
        timer.endAt = Date.now() + total * 1000;
        saveTimer(); render(); toast('↻ Đã khởi động lại đồng hồ!'); break;
      }
      case 'pause': timer.remainSec = remainSec(); timer.status = 'pause'; saveTimer(); render(); break;
      case 'resume': timer.endAt = Date.now() + timer.remainSec * 1000; timer.status = 'run'; saveTimer(); render(); break;
      case 'finish': {
        const elSec = Math.max(0, (timer.totalSec || cfg.mins * 60) - remainSec());
        pomoFsOpen = false;
        if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(function () {}); }
        if (timer.mode === 'break') { timer = { status: 'idle' }; saveTimer(); render(); break; }
        const studiedMins = Math.max(1, Math.round(elSec / 60));
        saveSessionWithEdward(studiedMins, timer.note || cfg.note || 'Phiên tự học');
        break;
      }
      case 'saveSession': {
        const mins = Math.max(1, +($('#fMin') || {}).value || 1);
        const note = (($('#fNote') || {}).value || timer.note || '').trim();
        saveSessionWithEdward(mins, note);
        break;
      }
      case 'discardSession': pomoFsOpen = false; timer = { status: 'idle' }; saveTimer(); render(); break;
      case 'startBreak': { const m = +ds.m; timer = { status: 'run', mode: 'break', totalSec: m * 60, endAt: Date.now() + m * 60000, note: 'Nghỉ giải lao ' + m + ' phút' }; pomoFsOpen = true; saveTimer(); render(); break; }
      case 'range': statRange = ds.r; render(); break;
      case 'delSession': {
        const s = S.sessions.filter(function (x) { return x.id === ds.id; })[0];
        if (s) { const t = s.topic ? L.findTopic(S, s.topic) : null; if (t) t.spent = Math.max(0, t.spent - s.minutes); S.sessions = S.sessions.filter(function (x) { return x.id !== ds.id; }); save(); render(); }
        break;
      }
      // Exam Bank (Đề thi) actions
      case 'openExamImport': openExamImportModal(); break;
      case 'examCopySnippet': {
        navigator.clipboard.writeText(EXAM_EXPORT_SNIPPET).then(function () {
          toast('✓ Đã copy lệnh! Dán vào Console (F12) trên trang dodangchien.id.vn rồi bấm Enter nhé.');
        });
        break;
      }
      case 'examPickJson': { const fi = $('#examJsonIn'); if (fi) fi.click(); break; }
      case 'examSetSubj': {
        examSubj = ds.sid; examBankDocId = ''; examBankQuery = ''; examFlashIdx = 0; examFlashShown = false;
        ensureExamDataLoaded(examSubj);
        render();
        break;
      }
      case 'examToggleMoreCourses': {
        examCoursesExpanded = !examCoursesExpanded;
        if (!examCoursesExpanded) examCourseSearch = '';
        render();
        break;
      }
      case 'examTogglePinCourse': {
        const psid = ds.sid;
        if (!psid) break;
        const idx = examPinnedCourses.indexOf(psid);
        if (idx >= 0) {
          examPinnedCourses.splice(idx, 1);
          toast('Đã bỏ ghim ' + examCourseShort(psid));
        } else {
          examPinnedCourses.push(psid);
          toast('★ Đã ghim ' + examCourseShort(psid) + ' lên thanh môn chính!');
        }
        try { localStorage.setItem('swr_exam_pins_v1', JSON.stringify(examPinnedCourses)); } catch (e) {}
        render();
        break;
      }
      case 'examSetMode': { examMode = ds.m; examFlashShown = false; render(); break; }
      case 'examStartDoc': {
        const c = examCourseCache[examSubj] || { docs: [], questions: [] };
        const docObj = (c.docs || []).filter(function (d) { return String(d.id) === String(ds.id); })[0];
        const qs = (c.questions || []).filter(function (q) { return String(q.document_id) === String(ds.id); });
        if (!qs.length) { toast('Đề này chưa có câu hỏi nào!'); break; }
        examActive = { title: docObj ? docObj.title : 'Đề thi', sid: examSubj, questions: qs, answers: {}, revealed: {}, submitted: false, startedAt: Date.now() };
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'examViewDocBank': {
        examMode = 'bank'; examBankDocId = ds.id; examBankQuery = ''; render(); break;
      }
      case 'examPrintDoc': {
        const c = examCourseCache[examSubj] || { docs: [], questions: [] };
        const docObj = (c.docs || []).filter(function (d) { return String(d.id) === String(ds.id); })[0];
        const qs = (c.questions || []).filter(function (q) { return String(q.document_id) === String(ds.id); });
        openExamPrintModal({ title: docObj ? docObj.title : 'Đề thi', sid: examSubj, questions: qs });
        break;
      }
      case 'examPrintActive': {
        if (!examActive) break;
        openExamPrintModal({ title: examActive.title, sid: examActive.sid, questions: examActive.questions || [] });
        break;
      }
      case 'examPrintSubj': {
        const c = examCourseCache[examSubj] || { questions: [] };
        const qs = c.questions || [];
        openExamPrintModal({ title: 'Trọn bộ đề ôn tập ' + examCourseName(examSubj), sid: examSubj, questions: qs });
        break;
      }
      case 'examPrintBank': {
        const c = examCourseCache[examSubj] || { docs: [], questions: [] };
        const qLow = L.fold(examBankQuery.trim());
        const filtered = (c.questions || []).filter(function (q) {
          if (examBankDocId && String(q.document_id) !== String(examBankDocId)) return false;
          if (examBankFilter === 'mcq' && !isMcqQuestion(q)) return false;
          if (examBankFilter === 'essay' && isMcqQuestion(q)) return false;
          if (examBankFilter === 'wrong') {
            const st = examProgress.stats && examProgress.stats[String(q.id)];
            if (!st || !st.wrong) return false;
          }
          if (qLow) {
            const hay = L.fold((q.stem_md || '') + ' ' + (q.answer_md || '') + ' ' + (q.label || ''));
            if (hay.indexOf(qLow) < 0) return false;
          }
          return true;
        });
        const docObj = examBankDocId ? (c.docs || []).filter(function (d) { return String(d.id) === String(examBankDocId); })[0] : null;
        const lbl = docObj ? docObj.title : ('Bộ lọc câu hỏi · ' + examCourseShort(examSubj));
        openExamPrintModal({ title: lbl, sid: examSubj, questions: filtered });
        break;
      }
      case 'examDoPrint': {
        const modeEl = $('#examPrintModeIn');
        const colsEl = $('#examPrintColsIn');
        const hdrEl = $('#examPrintHeaderIn');
        runExamPrint({
          mode: modeEl ? modeEl.value : 'key_end',
          cols: colsEl ? (+colsEl.value || 1) : 1,
          showHeaderBox: hdrEl ? !!hdrEl.checked : true
        });
        break;
      }
      case 'examStartMix': {
        const c = examCourseCache[examSubj] || { questions: [] };
        const n = Math.max(5, +ds.n || 20);
        const pool = (c.questions || []).slice().sort(function (a, b) {
          const sa = (examProgress.stats && examProgress.stats[String(a.id)]) || {};
          const sb = (examProgress.stats && examProgress.stats[String(b.id)]) || {};
          const pa = (sa.wrong || 0) * 3 - (sa.right || 0);
          const pb = (sb.wrong || 0) * 3 - (sb.right || 0);
          return (pb - pa) + (Math.random() - 0.5) * 4;
        }).slice(0, n);
        if (!pool.length) break;
        examActive = { title: 'Luyện trộn ' + pool.length + ' câu · ' + examCourseShort(examSubj), sid: examSubj, questions: pool, answers: {}, revealed: {}, submitted: false, startedAt: Date.now() };
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'examStartWrong': {
        const c = examCourseCache[examSubj] || { questions: [] };
        const pool = (c.questions || []).filter(function (q) {
          const st = examProgress.stats && examProgress.stats[String(q.id)];
          return st && st.wrong > 0;
        });
        if (!pool.length) { toast('Chưa có câu hay sai nào!'); break; }
        examActive = { title: 'Ôn lại ' + pool.length + ' câu hay sai · ' + examCourseShort(examSubj), sid: examSubj, questions: pool, answers: {}, revealed: {}, submitted: false, startedAt: Date.now() };
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'examPickOpt': {
        if (!examActive || examActive.submitted) break;
        examActive.answers[+ds.qi] = ds.oid;
        render();
        break;
      }
      case 'examLiveToggleAns': {
        if (!examActive) break;
        const qi = +ds.qi;
        examActive.revealed[qi] = !examActive.revealed[qi];
        render();
        break;
      }
      case 'examSubmit': {
        if (!examActive) break;
        examActive.submitted = true;
        if (!examProgress.stats) examProgress.stats = {};
        let right = 0, totalMcq = 0;
        (examActive.questions || []).forEach(function (q, i) {
          if (!isMcqQuestion(q)) return;
          totalMcq++;
          const qid = String(q.id);
          if (!examProgress.stats[qid]) examProgress.stats[qid] = { right: 0, wrong: 0 };
          const sel = examActive.answers[i];
          const cor = (q.correct_option_ids || []).map(String);
          if (sel != null && cor.indexOf(String(sel)) >= 0) { right++; examProgress.stats[qid].right++; }
          else { examProgress.stats[qid].wrong++; }
        });
        saveExamProgressNow();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast(totalMcq ? ('✓ Chấm xong: Đúng ' + right + '/' + totalMcq + ' câu trắc nghiệm!') : '✓ Đã hiện toàn bộ đáp án tham khảo!');
        break;
      }
      case 'examRetry': {
        if (!examActive) break;
        examActive.answers = {}; examActive.revealed = {}; examActive.submitted = false; examActive.startedAt = Date.now();
        render(); window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      }
      case 'examExit': { examActive = null; render(); break; }
      case 'examFlashPrev': {
        const len = ((examCourseCache[examSubj] || {}).questions || []).length || 1;
        examFlashIdx = (examFlashIdx - 1 + len) % len; examFlashShown = false; render(); break;
      }
      case 'examFlashNext': {
        const len = ((examCourseCache[examSubj] || {}).questions || []).length || 1;
        examFlashIdx = (examFlashIdx + 1) % len; examFlashShown = false; render(); break;
      }
      case 'examFlashRand': {
        const len = ((examCourseCache[examSubj] || {}).questions || []).length || 1;
        examFlashIdx = Math.floor(Math.random() * len); examFlashShown = false; render(); break;
      }
      case 'examFlashFlip': { examFlashShown = !examFlashShown; render(); break; }
      case 'examFlashMark': {
        const qid = String(ds.qid || '');
        if (!examProgress.stats) examProgress.stats = {};
        if (!examProgress.stats[qid]) examProgress.stats[qid] = { right: 0, wrong: 0 };
        if (ds.ok === '1') examProgress.stats[qid].right++; else examProgress.stats[qid].wrong++;
        saveExamProgressNow();
        const len = ((examCourseCache[examSubj] || {}).questions || []).length || 1;
        examFlashIdx = (examFlashIdx + 1) % len; examFlashShown = false;
        render();
        break;
      }
      case 'examBankSetDoc': { examBankDocId = el.value; render(); break; }
      case 'examBankSetFilter': { examBankFilter = el.value; render(); break; }
      case 'examBankToggleAns': {
        const qid = String(ds.qid || '');
        examBankRevealed[qid] = !examBankRevealed[qid];
        render();
        break;
      }
      case 'examAskEdward': {
        const c = examCourseCache[ds.sid || examSubj] || { questions: [] };
        const q = (c.questions || []).filter(function (x) { return String(x.id) === String(ds.qid); })[0];
        if (!q) break;
        const optTxt = isMcqQuestion(q) ? ('\n' + q.options.map(function (o, oi) { return (o.label || String.fromCharCode(65 + oi)) + '. ' + (o.text_md || o.text || ''); }).join('\n')) : '';
        const promptTxt = 'Giải thích thật dễ hiểu (bản chất + ví dụ) câu thi môn ' + examCourseName(ds.sid || examSubj) + ' này giúp tôi:\n\n' + (q.stem_md || '') + optTxt;
        tab = 'chat';
        render();
        sendChat(promptTxt);
        break;
      }
    }
  }

  function viewDoc(name) {
    const ext = name.split('.').pop().toLowerCase();
    if (['md', 'txt', 'cpp', 'c', 'h', 'java', 'py', 'json'].indexOf(ext) >= 0) {
      fetch('/docs/' + encodeURIComponent(name)).then(function (r) { return r.text(); }).then(function (t) {
        openModal('<div class="row" style="margin-bottom:12px"><h2 style="margin:0;font-size:19px">' + esc(name) + '</h2><span class="spacer"></span><button class="btn sm" data-act="closeModal">Đóng</button></div><pre>' + esc(t.slice(0, 60000)) + (t.length > 60000 ? '\n\n... (đã cắt bớt)' : '') + '</pre>');
      });
    } else window.open('/docs/' + encodeURIComponent(name), '_blank');
  }

  document.getElementById('tabs').addEventListener('click', function (e) {
    const b = e.target.closest('.tab'); if (!b) return;
    tab = b.dataset.tab;
    if (tab === 'docs' && serverOK) loadDocs().then(render);
    if (tab === 'exams' && serverOK) ensureExamDataLoaded(examSubj);
    render();
  });

  // Android Bottom Navigation & More Drawer clicks
  document.addEventListener('click', function (e) {
    const b = e.target.closest('[data-mtab]');
    if (!b) return;
    tab = b.dataset.mtab;
    const ms = $('#mobileMoreSheet');
    if (ms) ms.classList.add('hidden');
    if (tab === 'docs' && serverOK) loadDocs().then(render);
    if (tab === 'exams' && serverOK) ensureExamDataLoaded(examSubj);
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // Nhấn giữ (Long-press trên Honor) hoặc Chuột phải (trên Laptop) vào 1 Note để mở menu Ghim / Yêu thích / Nhắc nhở / Xóa!
  let noteHoldTimer = null;
  let suppressNextNoteClick = false;
  document.addEventListener('touchstart', function (e) {
    const card = e.target.closest('.note-card[data-id]');
    if (!card) return;
    clearTimeout(noteHoldTimer);
    const nid = card.dataset.id;
    noteHoldTimer = setTimeout(function () {
      suppressNextNoteClick = true;
      if (navigator.vibrate) { try { navigator.vibrate(25); } catch (err) {} }
      openNoteActionMenu(nid);
    }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', function () { clearTimeout(noteHoldTimer); }, { passive: true });
  document.addEventListener('touchend', function () { clearTimeout(noteHoldTimer); }, { passive: true });
  document.addEventListener('touchcancel', function () { clearTimeout(noteHoldTimer); }, { passive: true });
  document.addEventListener('contextmenu', function (e) {
    const folderEl = e.target.closest('.notes-folder[data-folder]');
    if (folderEl) {
      e.preventDefault();
      openFolderActionMenu(folderEl.dataset.folder);
      return;
    }
    const card = e.target.closest('.note-card[data-id]');
    if (!card) return;
    e.preventDefault();
    openNoteActionMenu(card.dataset.id);
  });

  // Kéo thả ghi chú (.note-card) vào bất kỳ thư mục (.notes-folder) nào!
  document.addEventListener('dragstart', function (e) {
    const card = e.target.closest('.note-card[data-id]');
    if (!card) return;
    draggedNoteId = card.dataset.id;
    card.classList.add('dragging');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', draggedNoteId); } catch (err) {}
    }
  });
  document.addEventListener('dragend', function () {
    draggedNoteId = null;
    document.querySelectorAll('.note-card.dragging').forEach(function (el) { el.classList.remove('dragging'); });
    document.querySelectorAll('.notes-folder.drag-over').forEach(function (el) { el.classList.remove('drag-over'); });
  });
  document.addEventListener('dragover', function (e) {
    const folderEl = e.target.closest('.notes-folder[data-folder]');
    if (!folderEl || !draggedNoteId) return;
    e.preventDefault();
    folderEl.classList.add('drag-over');
  });
  document.addEventListener('dragleave', function (e) {
    const folderEl = e.target.closest('.notes-folder[data-folder]');
    if (folderEl) folderEl.classList.remove('drag-over');
  });
  document.addEventListener('drop', function (e) {
    const folderEl = e.target.closest('.notes-folder[data-folder]');
    if (!folderEl) return;
    const nid = draggedNoteId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
    folderEl.classList.remove('drag-over');
    if (!nid) return;
    e.preventDefault();
    const targetFolder = folderEl.dataset.folder;
    const n = findNoteById(nid);
    if (n && targetFolder) {
      n.folder = targetFolder;
      n.updatedAt = Date.now();
      saveNotesNow();
      render();
      toast('📁 Đã kéo ghi chú vào thư mục "' + targetFolder + '"!');
    }
    draggedNoteId = null;
  });

  // Xử lý nút Back trên Android APK: đóng popup/modal trước, rồi luôn quay về tab đầu tiên (Hôm nay)
  window.__ssHandleBack = function () {
    const ov = $('#overlay');
    if (ov && ov.innerHTML.trim()) { closeModal(); return true; }
    const ms = $('#mobileMoreSheet');
    if (ms && !ms.classList.contains('hidden')) { ms.classList.add('hidden'); return true; }
    if (pomoFsOpen) { pomoFsOpen = false; render(); return true; }
    if (examActive) { examActive = null; render(); return true; }
    if (openDocName) { openDocName = null; openDocFullscreen = false; pdfJsDoc = null; pdfJsUrl = ''; render(); return true; }
    if (tab !== 'home') {
      tab = 'home';
      render();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      return true;
    }
    return false;
  };

  boot();
})();
