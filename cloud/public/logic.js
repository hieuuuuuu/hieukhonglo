/* Study War Room - logic thuần (không đụng DOM) để dễ test */
(function (root) {
  'use strict';

  // ===================== DỮ LIỆU CỐ ĐỊNH =====================
  const SUBJECTS = [
    { id: 'signal', name: 'Xử lý tín hiệu', short: 'Signal', color: '#2B59C3', final: '2027-01-20' },
    { id: 'lsd', name: 'Lịch sử Đảng', short: 'LSĐ', color: '#C84B31', final: '2027-01-07' },
    { id: 'vldc', name: 'Vật lí đại cương 2', short: 'Vật lí 2', color: '#B87D14', final: '2027-01-07' },
    { id: 'algo', name: 'Thuật toán ứng dụng', short: 'Thuật toán', color: '#1F7A5A', final: '2027-01-08' },
    { id: 'ca', name: 'Computer Architecture', short: 'CA', color: '#6B4E9B', final: '2027-01-11' },
    { id: 'oop', name: 'Lập trình hướng đối tượng', short: 'OOP', color: '#B83B68', final: '2027-01-22' }
  ];

  const EXAMS = [
    { label: 'Giữa kì Signal Processing', code: 'IT4172E', kind: 'Giữa kì', date: '2026-12-21', subject: 'signal' },
    { label: 'Cuối kì Lịch sử Đảng', code: 'SSH1141', kind: 'Cuối kì', date: '2027-01-07', subject: 'lsd' },
    { label: 'Cuối kì Vật lí đại cương 2', code: 'PH1120E', kind: 'Cuối kì', date: '2027-01-07', subject: 'vldc' },
    { label: 'Cuối kì Thuật toán ứng dụng', code: 'IT3170E', kind: 'Cuối kì', date: '2027-01-08', subject: 'algo' },
    { label: 'Cuối kì Computer Architecture', code: 'IT3283E', kind: 'Cuối kì', date: '2027-01-11', subject: 'ca' },
    { label: 'Cuối kì Signal Processing', code: 'IT4172E', kind: 'Cuối kì', date: '2027-01-20', subject: 'signal' },
    { label: 'Cuối kì Lập trình hướng đối tượng', code: 'IT3101E', kind: 'Cuối kì', date: '2027-01-22', subject: 'oop' }
  ];

  const START = '2026-12-11';
  const END = '2027-01-22';
  const GK_DATE = '2026-12-21';
  const SLOTS = {
    morning: { label: 'Sáng', s: 8 * 60, e: 11 * 60 + 30 },
    afternoon: { label: 'Chiều', s: 13 * 60 + 30, e: 17 * 60 + 30 },
    evening: { label: 'Tối', s: 19 * 60, e: 22 * 60 + 30 },
    night: { label: 'Đêm', s: 22 * 60 + 30, e: 24 * 60 }
  };

  // [tên, phút ước tính, tag]
  const TOPIC_DEFS = {
    signal: [
      ['Ch.3 Biến đổi Z · Lý thuyết', 240], ['Ch.3 Biến đổi Z · Bài tập', 240],
      ['Ch.4 Bộ lọc số · Lý thuyết', 240], ['Ch.4 Bộ lọc số · Bài tập', 240],
      ['Ch.5 MIMO-OFDM-DNN · Lý thuyết', 150], ['Ch.5 MIMO-OFDM-DNN · Bài tập/ví dụ', 90],
      ['Ôn nhanh Ch.1 Tín hiệu & hệ thống', 120], ['Ôn nhanh Ch.2 Fourier', 120],
      ['Cheat-sheet công thức GK', 90],
      ['Đề GK #1', 150], ['Đề GK #2', 150], ['Đề GK #3', 150], ['Đề GK #4', 120],
      ['Phần sau Ch.5 · Lý thuyết (mới)', 240, 'ck'], ['Phần sau Ch.5 · Bài tập (mới)', 240, 'ck'],
      ['Đề CK #1', 150, 'ck'], ['Đề CK #2', 150, 'ck'], ['Đề CK #3', 150, 'ck'],
      ['Cheat-sheet công thức CK', 90, 'ck']
    ],
    lsd: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return ['Câu ' + i + ' · rút khung + thuộc', 90]; })
      .concat([['Tự viết dàn ý cả 10 câu (không nhìn)', 120], ['Ôn vòng 2: nhẩm cả 10 câu', 90]]),
    vldc: [
      ['Lý thuyết + slide · Phần 1', 150], ['Bài tập thầy giao · Phần 1', 150],
      ['Lý thuyết + slide · Phần 2', 150], ['Bài tập thầy giao · Phần 2', 150],
      ['Lý thuyết + slide · Phần 3', 150], ['Bài tập thầy giao · Phần 3', 150],
      ['Bộ câu hỏi lý thuyết (học thuộc 3 ý)', 240],
      ['Đề năm trước #1', 120], ['Đề năm trước #2', 120], ['Đề năm trước #3', 120],
      ['Tổng rà trước thi', 120]
    ],
    algo: [
      ['Phân loại file tổng hợp theo kỹ thuật', 60],
      ['Quay lui / Nhánh cận', 240], ['Chia để trị & Tham lam', 240],
      ['Quy hoạch động · cơ bản', 240], ['Quy hoạch động · nâng cao', 240],
      ['Đồ thị (BFS/DFS, Dijkstra, MST...)', 240],
      ['Ghi template + độ phức tạp', 90],
      ['Thi thử bấm giờ #1', 150], ['Thi thử bấm giờ #2', 150], ['Thi thử bấm giờ #3', 150]
    ],
    ca: [
      ['Đọc kĩ slide · Phần 1', 150], ['Đọc kĩ slide · Phần 2', 150],
      ['Đọc kĩ slide · Phần 3', 150], ['Đọc kĩ slide · Phần 4', 150],
      ['Sổ tay "lý thuyết lạ / dễ bẫy"', 120],
      ['Đề năm trước · vòng 1 (giải thích cả đáp án sai)', 240],
      ['Đề năm trước · vòng 2 (bấm giờ)', 180],
      ['Rà công thức: pipeline, cache, hiệu năng', 90]
    ],
    oop: [
      ['Class, Object, Constructor, static/final', 180],
      ['4 tính chất OOP', 180],
      ['Overload/Override · Abstract vs Interface', 150],
      ['Class Diagram · ký hiệu UML', 180],
      ['Vẽ Class Diagram từ đề bài', 180],
      ['Chuyển Class Diagram ↔ Code', 180],
      ['Trắc nghiệm bẫy OOP', 120],
      ['Đề mẫu #1 (trắc nghiệm + UML + code)', 150], ['Đề mẫu #2', 150], ['Đề mẫu #3', 150]
    ]
  };

  const HELP =
    'Mình làm được mấy việc này nè:\n' +
    '• **Tạo lịch**: "Hôm nay rảnh từ 19h đến 22h30", "Ngày mai rảnh chiều và tối", "Thứ 7 rảnh cả ngày", "CN học 6 tiếng"\n' +
    '• **Báo tiến độ**: "Xong Ch.3 lý thuyết", "Xong câu 2 LSĐ", "Đã học Signal 2 tiếng rưỡi"\n' +
    '• **Dời việc**: "Dời việc chưa xong sang mai"\n' +
    '• **Thêm việc**: "Thêm: làm đề GK Signal 2 tiếng"\n' +
    '• **Xem**: "Tiến độ", "Lịch ngày mai"\n' +
    'Câu hỏi kiến thức / tài liệu thì mình lưu vào **hàng chờ AI** để Antigravity trả lời cho bạn.';

  // ===================== TIỆN ÍCH NGÀY GIỜ =====================
  const pad = function (n) { return String(n).padStart(2, '0'); };
  const toISO = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const fromISO = function (s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const addDays = function (iso, n) { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
  const diffDays = function (a, b) { return Math.round((fromISO(b) - fromISO(a)) / 86400000); };
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const fmtDate = function (iso) { const d = fromISO(iso); return WD[d.getDay()] + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  const hm = function (m) { m = Math.round(m); return pad(Math.floor(m / 60) % 24 + (m >= 1440 ? 0 : 0)) + ':' + pad(m % 60); };
  const hm24 = function (m) { return m >= 1440 ? '24:00' : hm(m); };
  const fmtMin = function (m) {
    m = Math.round(m);
    if (m < 60) return m + ' phút';
    const h = Math.floor(m / 60), r = m % 60;
    return r ? h + 'h' + pad(r) : h + 'h';
  };
  const fold = function (s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  };
  const todayISO = function () {
    if (root.__TODAY) return root.__TODAY;
    return toISO(new Date());
  };
  const uid = function (p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  // ===================== STATE =====================
  function defaultTopics() {
    const out = {};
    Object.keys(TOPIC_DEFS).forEach(function (sid) {
      out[sid] = TOPIC_DEFS[sid].map(function (t, i) {
        return { id: sid + '-' + (i + 1), name: t[0], est: t[1], spent: 0, done: false, tag: t[2] || '' };
      });
    });
    return out;
  }

  function defaultState() {
    const docs = {};
    ['Chuong_01_Tin_Hieu_Va_He_Thong.md', 'Chuong_02_Phep_Bien_Doi_Fourier.md', 'Chuong_03_Phep_Bien_Doi_Z.md',
      'Chuong_04_Bo_Loc_So.md', 'Chuong_05_Ung_Dung_MIMO_OFDM_DNN.md', 'README.md'].forEach(function (n) {
      docs[n] = {
        subject: 'signal', ts: Date.now(), status: 'added',
        summary: 'Bài giảng IT4172 có sẵn trong workspace. Mục lục đã được dùng để tạo các topic Signal (Ch.1–Ch.5).',
        qa: []
      };
    });
    return {
      v: 1,
      topics: defaultTopics(),
      plans: {},
      sessions: [],
      docs: docs,
      chat: [{
        id: uid('m'), role: 'bot', ts: Date.now(),
        text: 'Chào bạn! Mình là trợ lý lịch học của bạn 👋\nBạn cứ nhắn kiểu: **"Hôm nay rảnh từ 19h đến 22h30"** là mình xếp lịch ngay. Gõ **help** để xem mình làm được gì.'
      }],
      inbox: [],
      applied: [],
      seeded: false
    };
  }

  // ===================== TRỌNG SỐ THEO GIAI ĐOẠN =====================
  function plan_for(d) {
    // trả {w: {môn: trọng số}, cap: phút tối đa, note}
    if (d <= '2026-12-20') return { w: { signal: 0.6, algo: 0.2, lsd: 0.2 }, cap: 600 };
    if (d === '2026-12-21') return { w: { vldc: 0.6, lsd: 0.4 }, cap: 150, note: 'Hôm nay thi giữa kì Signal – xong thì nghỉ ngơi, chỉ học nhẹ buổi tối.' };
    if (d <= '2027-01-01') return { w: { vldc: 0.3, algo: 0.3, ca: 0.22, lsd: 0.12, oop: 0.06 }, cap: 600 };
    if (d <= '2027-01-04') return { w: { vldc: 0.35, algo: 0.35, lsd: 0.15, ca: 0.15 }, cap: 600 };
    if (d <= '2027-01-06') return { w: { vldc: 0.5, lsd: 0.3, algo: 0.2 }, cap: 600 };
    if (d === '2027-01-07') return { w: { algo: 1 }, cap: 180, note: 'Hôm nay thi LSĐ + Vật lí 2. Tối chỉ lướt template Thuật toán rồi ngủ sớm.' };
    if (d === '2027-01-08') return { w: { ca: 1 }, cap: 180, note: 'Hôm nay thi Thuật toán. Tối khởi động nhẹ Computer Architecture.' };
    if (d <= '2027-01-10') return { w: { ca: 1 }, cap: 600 };
    if (d === '2027-01-11') return { w: { oop: 0.6, signal: 0.4 }, cap: 150, note: 'Hôm nay thi Computer Architecture. Tối bắt đầu chuyển sang OOP + Signal CK.' };
    if (d <= '2027-01-17') return { w: { signal: 0.55, oop: 0.45 }, cap: 600 };
    if (d <= '2027-01-19') return { w: { signal: 0.8, oop: 0.2 }, cap: 600 };
    if (d === '2027-01-20') return { w: { oop: 1 }, cap: 240, note: 'Hôm nay thi Signal CK. Tối giải đề mẫu OOP.' };
    if (d === '2027-01-21') return { w: { oop: 1 }, cap: 540, note: 'Ngày cuối trước OOP. Làm đề mẫu rồi ngủ sớm trước 23h.' };
    if (d === '2027-01-22') return { w: { oop: 1 }, cap: 60, note: 'Hôm nay thi OOP – chỉ lướt nhanh bảng UML rồi vào thi!' };
    return null;
  }

  // ===================== TẠO LỊCH =====================
  function allocate(weights, budget) {
    const keys = Object.keys(weights);
    const sum = keys.reduce(function (a, k) { return a + weights[k]; }, 0);
    const units = Math.floor(budget / 15);
    const arr = keys.map(function (k) {
      const v = units * weights[k] / sum;
      return { k: k, n: Math.floor(v), f: v - Math.floor(v) };
    });
    let used = arr.reduce(function (a, x) { return a + x.n; }, 0);
    arr.sort(function (a, b) { return b.f - a.f; });
    for (let i = 0; used < units && i < arr.length; i++, used++) arr[i].n++;
    const out = {};
    arr.forEach(function (x) { out[x.k] = x.n * 15; });
    return out;
  }

  function pickTopic(list, planned, beforeGK) {
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (t.done) continue;
      if (t.tag === 'ck' && beforeGK) continue;
      if (t.est - t.spent - (planned[t.id] || 0) >= 30) return t;
    }
    return null;
  }

  function buildChunks(S, date, alloc, planned) {
    const beforeGK = date <= GK_DATE;
    const bySubj = {};
    Object.keys(alloc).forEach(function (sid) {
      let left = alloc[sid];
      const chunks = [];
      while (left >= 30) {
        const t = pickTopic(S.topics[sid] || [], planned, beforeGK);
        let c = Math.min(left, 120);
        if (left - c < 45 && left <= 150) c = left;
        if (t) {
          const avail = Math.max(15, Math.floor((t.est - t.spent - (planned[t.id] || 0)) / 15) * 15);
          c = Math.min(c, avail);
          planned[t.id] = (planned[t.id] || 0) + c;
          chunks.push({ subject: sid, topic: t.id, title: t.name, mins: c });
        } else {
          c = Math.min(left, 135);
          chunks.push({ subject: sid, topic: null, title: 'Ôn tổng hợp + làm lại các câu hay sai', mins: c });
        }
        left -= c;
      }
      bySubj[sid] = chunks;
    });
    return bySubj;
  }

  function interleave(bySubj) {
    const keys = Object.keys(bySubj);
    const out = [];
    let last = null;
    const remain = function (k) { return bySubj[k].reduce(function (a, c) { return a + c.mins; }, 0); };
    for (;;) {
      const cands = keys.filter(function (k) { return bySubj[k].length; });
      if (!cands.length) break;
      let pool = cands.filter(function (k) { return k !== last; });
      if (!pool.length) pool = cands;
      pool.sort(function (a, b) { return remain(b) - remain(a); });
      const k = pool[0];
      out.push(bySubj[k].shift());
      last = k;
    }
    return out;
  }

  function mergeWindows(w) {
    w = w.filter(function (x) { return x.e > x.s; }).sort(function (a, b) { return a.s - b.s; });
    const out = [];
    w.forEach(function (x) {
      const l = out[out.length - 1];
      if (l && x.s <= l.e) l.e = Math.max(l.e, x.e); else out.push({ s: x.s, e: x.e });
    });
    return out;
  }

  /** Tạo lịch cho `date` với các khung rảnh `windows`. Giữ lại việc đã xong. */
  function generatePlan(S, date, windows, opts) {
    opts = opts || {};
    const cfg = plan_for(date);
    if (!cfg) return null;
    windows = mergeWindows(windows);
    const prev = S.plans[date];
    const keep = prev ? prev.tasks.filter(function (t) { return t.done; }) : [];
    const carry = (prev && prev.carry) || [];
    const total = windows.reduce(function (a, w) { return a + (w.e - w.s); }, 0);
    const keepMin = keep.reduce(function (a, t) { return a + t.mins; }, 0);
    let budget = Math.floor(Math.min(total * 0.88, cfg.cap - keepMin) / 15) * 15;
    const planned = {};
    keep.forEach(function (t) { if (t.topic) planned[t.topic] = (planned[t.topic] || 0) + t.mins; });
    // các việc chưa làm ở những ngày trước đó (từ hôm nay) cũng tính là đã xếp
    const todayD = opts.today || todayISO();
    Object.keys(S.plans).forEach(function (d) {
      if (d >= todayD && d < date) S.plans[d].tasks.forEach(function (t) { if (!t.done && t.topic) planned[t.topic] = (planned[t.topic] || 0) + t.mins; });
    });
    let chunks = [];
    const carried = [];
    carry.forEach(function (c) {
      if (budget >= c.mins) { carried.push({ subject: c.subject, topic: c.topic, title: c.title, mins: c.mins }); budget -= c.mins; if (c.topic) planned[c.topic] = (planned[c.topic] || 0) + c.mins; }
    });
    if (budget >= 15) {
      const alloc = allocate(cfg.w, budget);
      chunks = interleave(buildChunks(S, date, alloc, planned));
    }
    chunks = carried.concat(chunks);

    // đặt chunk vào khung giờ
    const tasks = [];
    let wi = 0, cur = windows.length ? windows[0].s : 0;
    const queue = chunks.slice();
    while (queue.length && wi < windows.length) {
      const w = windows[wi];
      if (cur < w.s) cur = w.s;
      const room = w.e - cur;
      const c = queue[0];
      if (room < 30) { wi++; if (windows[wi]) cur = windows[wi].s; continue; }
      if (c.mins <= room + 5) {
        queue.shift();
        tasks.push(mkTask(c, cur, cur + c.mins));
        cur += c.mins + 10;
      } else if (room >= 45) {
        const part = Math.floor(room / 15) * 15;
        tasks.push(mkTask(c, cur, cur + part));
        queue[0] = { subject: c.subject, topic: c.topic, title: c.title, mins: c.mins - part };
        cur += part + 10;
      } else { wi++; if (windows[wi]) cur = windows[wi].s; }
    }
    const seen = {};
    keep.forEach(function (t) { if (t.topic) seen[t.topic] = (seen[t.topic] || 0) + 1; });
    tasks.forEach(function (t) {
      if (!t.topic) return;
      seen[t.topic] = (seen[t.topic] || 0) + 1;
      if (seen[t.topic] > 1) t.title += ' (tiếp)';
    });
    const all = keep.concat(tasks).sort(function (a, b) { return a.start - b.start; });
    S.plans[date] = {
      windows: windows, tasks: all, note: cfg.note || '',
      carry: [], dropped: queue.reduce(function (a, c) { return a + c.mins; }, 0)
    };
    return S.plans[date];
  }

  function mkTask(c, s, e) {
    return { id: uid('t'), subject: c.subject, topic: c.topic, title: c.title, start: s, end: e, mins: e - s, done: false, logged: 0, credited: 0 };
  }

  // ===================== PHÂN TÍCH CÂU CHAT =====================
  function detectSubject(f) {
    if (/signal|tin hieu|xu ly tin|fourier|bien doi z|bo loc so|\bxltn?\b|mimo|ofdm/.test(f)) return 'signal';
    if (/lich su|\blsd\b|\bdang\b|lich su dang/.test(f)) return 'lsd';
    if (/vat li|vat ly|\bvldc\b|dai cuong|\bvl2\b/.test(f)) return 'vldc';
    if (/thuat toan|\balgo|applied|quy hoach|quay lui|tham lam|do thi|\bdp\b|nhanh can|chia de tri/.test(f)) return 'algo';
    if (/computer|architect|kien truc|\bca\b|pipeline|cache/.test(f)) return 'ca';
    if (/\boop\b|huong doi tuong|\buml\b|class diagram|\bjava\b|ke thua|da hinh/.test(f)) return 'oop';
    return null;
  }

  const WEEKDAY_WORD = { hai: 1, '2': 1, ba: 2, '3': 2, tu: 3, '4': 3, nam: 4, '5': 4, sau: 5, '6': 5, bay: 6, '7': 6 };

  function parseDate(low, f, today) {
    if (/hom nay|bay gio|luc nay|toi nay|tối nay|chieu nay|sang nay|dem nay/.test(f + ' ' + low)) return today;
    if (/ngay mai|\bmai\b|ngay mot|ngay kia|\bmot\b/.test(f)) {
      if (/ngay kia|ngay mot/.test(f)) return addDays(today, 2);
      if (/ngay mai|\bmai\b/.test(f)) return addDays(today, 1);
    }
    let m = f.match(/(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/);
    if (m) {
      const dd = +m[1], mm = +m[2];
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        const ty = fromISO(today).getFullYear();
        let iso = ty + '-' + pad(mm) + '-' + pad(dd);
        if (diffDays(today, iso) < -30) iso = (ty + 1) + '-' + pad(mm) + '-' + pad(dd);
        return iso;
      }
    }
    m = f.match(/ngay\s+(\d{1,2})(?:\s+thang\s+(\d{1,2}))?(?!\d)/);
    if (m) {
      const td = fromISO(today);
      const dd = +m[1], mm = m[2] ? +m[2] : td.getMonth() + 1;
      let y = td.getFullYear();
      let iso = y + '-' + pad(mm) + '-' + pad(dd);
      if (diffDays(today, iso) < -30) iso = (y + 1) + '-' + pad(mm) + '-' + pad(dd);
      else if (!m[2] && diffDays(today, iso) < 0) {
        const n = new Date(td.getFullYear(), td.getMonth() + 1, dd);
        iso = toISO(n);
      }
      return iso;
    }
    if (/chu nhat|\bcn\b/.test(f)) return nextWeekday(today, 0);
    m = f.match(/thu\s*(hai|ba|tu|nam|sau|bay|[2-7])\b/);
    if (m) return nextWeekday(today, WEEKDAY_WORD[m[1]]);
    return null;
  }

  function nextWeekday(today, wd) {
    for (let i = 0; i < 8; i++) {
      const d = addDays(today, i);
      if (fromISO(d).getDay() === wd) return d;
    }
    return today;
  }

  function parseWindows(low) {
    // Dùng fold() sang ASCII sạch để regex biên từ (\b) hoạt động 100% chuẩn với tiếng Việt
    const fClean = fold(low).replace(/\d{1,2}\s*\/\s*\d{1,2}(\s*\/\s*\d{2,4})?/g, ' ');
    const clauses = fClean.split(/(?:[,;.]|\bnhung\b|\bxong\b|\bchac\b|\bcon\b|\bchi\b)/i)
      .map(function (c) { return c.trim(); }).filter(Boolean);

    const busyRe = /\b(?:ban|khong ranh|co lich|phai hoc|di hoc|hoc tren truong|ve que|di lam|co tiet|ket|phi ve)\b/;
    const freeRe = /\b(?:ranh|trong|tu hoc|cay|full|ngoi hoc|on thi|xep lich|len lich)\b/;

    const wins = [];
    const busy = {};
    const free = {};
    const rg = /(\d{1,2})(?:\s*(?:h|gio|:)\s*(\d{1,2})?)?\s*(?:-|–|—|den|toi|->|→)\s*(\d{1,2})(?:\s*(?:h|gio|:)\s*(\d{1,2})?)?/g;

    clauses.forEach(function (cl) {
      const hasBusy = busyRe.test(cl);
      const hasFree = freeRe.test(cl);
      const isBusyClause = hasBusy && !hasFree;

      if (isBusyClause) {
        if (/\bsang\b/.test(cl)) busy.morning = true;
        if (/\bchieu\b/.test(cl)) busy.afternoon = true;
        if (/(?:ban|khong ranh|co lich|phai hoc|di hoc|co tiet|ket)\s+(?:ca\s+)?(?:buoi\s+)?toi\b/.test(cl)) busy.evening = true;
        if (/\b(?:dem|khuya)\b/.test(cl)) busy.night = true;
        return;
      }

      let m;
      rg.lastIndex = 0;
      let foundRange = false;
      while ((m = rg.exec(cl))) {
        if (!/(h|gio|:)/.test(m[0])) continue;
        const h1 = +m[1], m1 = m[2] ? +m[2] : 0, h2 = +m[3], m2 = m[4] ? +m[4] : 0;
        if (h1 > 24 || h2 > 24 || m1 > 59 || m2 > 59) continue;
        let st = h1 * 60 + m1, en = h2 * 60 + m2;
        if (h1 >= 1 && h1 <= 6) { st += 720; if (en <= 720) en += 720; }
        if (en <= st && en + 720 > st) en += 720;
        if (en > 1440) en = 1440;
        if (en - st >= 30) { wins.push({ s: st, e: en }); foundRange = true; }
      }

      if (!foundRange) {
        const m2 = cl.match(/\b(?:tu|sau|luc)\s*(\d{1,2})\s*(?:h|gio|:)\s*(\d{1,2})?/);
        if (m2) {
          let st = (+m2[1]) * 60 + (m2[2] ? +m2[2] : 0);
          if (+m2[1] >= 1 && +m2[1] <= 6) st += 720;
          const en = 22 * 60 + 30;
          if (st < en - 29) { wins.push({ s: st, e: en }); foundRange = true; }
        }
      }

      if (!foundRange) {
        if (/\bsang\b/.test(cl)) free.morning = true;
        if (/\bchieu\b/.test(cl)) free.afternoon = true;
        if (/\btoi\b/.test(cl) && !/^\s*toi\s+(?:phai|muon|se|co|hoc|di|bi|thay)\b/.test(cl)) {
          // Phân biệt "tôi" (chủ ngữ) và "tối" (buổi tối) bằng cách kiểm tra dấu gốc trong `low`
          if (/tối/.test(low) || /(?:va|voi|\+|&|ranh|full|buoi)\s+toi\b|\btoi\s+(?:ranh|full|nay|mai)\b/.test(cl)) {
            free.evening = true;
          }
        }
        if (/\b(?:dem|khuya)\b/.test(cl)) free.night = true;
        if (/\b(?:ca ngay|full ngay|nguyen ngay|ngay nghi)\b/.test(cl)) {
          free.morning = free.afternoon = free.evening = true;
        }
      }
    });

    if (wins.length) return mergeWindows(wins);
    let keys = Object.keys(free);
    if (!keys.length && Object.keys(busy).length) {
      keys = ['morning', 'afternoon', 'evening'].filter(function (k) { return !busy[k]; });
    }
    return mergeWindows(keys.filter(function (k) { return !busy[k]; }).map(function (k) { return { s: SLOTS[k].s, e: SLOTS[k].e }; }));
  }

  function parseHoursOnly(low) {
    const m = low.match(/(?:học|cày|dành|được|tầm|khoảng|trong|hoc|canh)\s*(\d+(?:[.,]\d+)?)\s*(?:tiếng|tieng|giờ|gio|h)\b(\s*rưỡi|\s*ruoi)?/);
    if (!m) return 0;
    return (parseFloat(m[1].replace(',', '.')) + (m[2] ? 0.5 : 0)) * 60;
  }

  function windowsFromHours(mins) {
    const order = ['afternoon', 'evening', 'morning'];
    const out = [];
    let acc = 0;
    for (let i = 0; i < order.length && acc < mins; i++) {
      const sl = SLOTS[order[i]];
      out.push({ s: sl.s, e: sl.e });
      acc += (sl.e - sl.s) * 0.88;
    }
    return mergeWindows(out);
  }

  function clipToNow(wins, nowMin) {
    const lim = Math.ceil((nowMin + 5) / 5) * 5;
    return wins.map(function (w) { return { s: Math.max(w.s, lim), e: w.e }; }).filter(function (w) { return w.e - w.s >= 30; });
  }

  // ===================== TIẾN ĐỘ =====================
  function topicPct(t) { return t.done ? 1 : Math.min(0.95, t.est ? t.spent / t.est : 0); }
  function subjectPct(S, sid) {
    const list = S.topics[sid] || [];
    const tot = list.reduce(function (a, t) { return a + t.est; }, 0);
    if (!tot) return 0;
    return list.reduce(function (a, t) { return a + t.est * topicPct(t); }, 0) / tot;
  }
  function gkPct(S) {
    const list = (S.topics.signal || []).filter(function (t) { return t.tag !== 'ck'; });
    const tot = list.reduce(function (a, t) { return a + t.est; }, 0);
    return tot ? list.reduce(function (a, t) { return a + t.est * topicPct(t); }, 0) / tot : 0;
  }
  function overallPct(S) {
    return SUBJECTS.reduce(function (a, s) { return a + subjectPct(S, s.id); }, 0) / SUBJECTS.length;
  }
  function expectedPct(sid, today) {
    const s = SUBJECTS.filter(function (x) { return x.id === sid; })[0];
    const tot = diffDays(START, s.final);
    const d = diffDays(START, today);
    return Math.max(0, Math.min(1, d / tot));
  }
  function nextExam(today) {
    const up = EXAMS.filter(function (e) { return e.date >= today; });
    return up.length ? up[0] : null;
  }
  function sessionsBetween(S, from, to) {
    return S.sessions.filter(function (x) { return (!from || x.date >= from) && (!to || x.date <= to); });
  }
  function minutesBySubject(S, from, to) {
    const out = {};
    SUBJECTS.forEach(function (s) { out[s.id] = 0; });
    sessionsBetween(S, from, to).forEach(function (x) { out[x.subject] = (out[x.subject] || 0) + x.minutes; });
    return out;
  }
  function dailyMinutes(S, endISO, n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = addDays(endISO, -i);
      const by = {};
      let tot = 0;
      S.sessions.forEach(function (x) { if (x.date === d) { by[x.subject] = (by[x.subject] || 0) + x.minutes; tot += x.minutes; } });
      out.push({ date: d, by: by, total: tot });
    }
    return out;
  }

  // ===================== HÀNH ĐỘNG TRÊN STATE =====================
  function findTopic(S, id) {
    for (const sid in S.topics) { const t = S.topics[sid].filter(function (x) { return x.id === id; })[0]; if (t) return t; }
    return null;
  }
  function setTaskDone(S, task, done) {
    if (task.done === done) return;
    task.done = done;
    const t = task.topic ? findTopic(S, task.topic) : null;
    if (!t) return;
    if (done) {
      const delta = Math.max(0, task.mins - (task.logged || 0));
      task.credited = delta;
      t.spent += delta;
      if (t.spent >= t.est * 0.9) t.done = true;
    } else {
      t.spent = Math.max(0, t.spent - (task.credited || 0));
      task.credited = 0;
      if (t.spent < t.est * 0.9) t.done = false;
    }
  }
  function setTopicDone(S, t, done) {
    t.done = done;
    if (done) t.spent = Math.max(t.spent, t.est);
    else if (t.spent >= t.est) t.spent = Math.floor(t.est * 0.9);
  }
  function addSession(S, o) {
    const s = {
      id: uid('s'), ts: Date.now(), date: o.date || todayISO(), subject: o.subject, topic: o.topic || null,
      topicName: o.topicName || '', minutes: Math.max(1, Math.round(o.minutes)), note: o.note || '', taskId: o.taskId || null
    };
    S.sessions.push(s);
    const t = s.topic ? findTopic(S, s.topic) : null;
    if (t) {
      t.spent += s.minutes;
      if (t.spent >= t.est * 0.9) t.done = true;
    }
    if (s.taskId) {
      for (const d in S.plans) {
        const k = S.plans[d].tasks.filter(function (x) { return x.id === s.taskId; })[0];
        if (k) k.logged = (k.logged || 0) + s.minutes;
      }
    }
    return s;
  }

  // so khớp topic theo lời nhắn
  function matchTopics(S, sid, f, withScore) {
    const chap = (f.match(/(?:chuong|chapter|\bch)\.?\s*(\d+)/) || [])[1];
    const cau = (f.match(/\bcau\s*(\d+)/) || [])[1];
    const num = (f.match(/(?:de|#)\s*(?:gk|ck)?\s*#?\s*(\d+)/) || [])[1];
    const hasLT = /ly thuyet|\blt\b/.test(f), hasBT = /bai tap|\bbt\b/.test(f);
    const words = f.split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3; });
    const stop = /^(xong|hoan|thanh|hom|nay|mai|ngay|thu|mon|bai|tap|chuong|chapter|cau|roi|het|minh|toi|phai|hoc|sang|chieu|den|ranh|full|day|chac|voi|phi|que|ban|nhung|con|sau|truoc|gio|tieng|phut|lam|duoc|khong|chua|qua|lam)$/;
    const list = S.topics[sid] || [];
    let best = 0;
    const scored = list.map(function (t) {
      const k = fold(t.name);
      const kw = k.split(/[^a-z0-9]+/);
      let sc = 0;
      if (chap && new RegExp('ch\\.' + chap + '\\b').test(k)) sc += 5;
      if (cau && new RegExp('cau ' + cau + '\\b').test(k)) sc += 6;
      if (num && /(de |mau |hoc )/.test(k) && new RegExp('#' + num + '\\b').test(k)) sc += 5;
      if (hasLT && /ly thuyet/.test(k)) sc += 2;
      if (hasBT && /bai tap/.test(k)) sc += 2;
      if (/gk/.test(f) && /gk/.test(k)) sc += 1;
      if (/\bck\b/.test(f) && /ck/.test(k)) sc += 1;
      words.forEach(function (w) { if (!stop.test(w) && kw.indexOf(w) >= 0) sc += 2; });
      best = Math.max(best, sc);
      return { t: t, sc: sc };
    });
    const res = best < 4 ? [] : scored.filter(function (x) { return x.sc === best; }).map(function (x) { return x.t; });
    return withScore ? { topics: res, score: best } : res;
  }

  function planLines(S, date) {
    const p = S.plans[date];
    return p ? p.tasks : [];
  }

  function summaryText(S, today) {
    const ov = Math.round(overallPct(S) * 100);
    const lines = SUBJECTS.map(function (s) {
      return '• ' + s.short + ': **' + Math.round(subjectPct(S, s.id) * 100) + '%** (kỳ vọng ' + Math.round(expectedPct(s.id, today) * 100) + '%)';
    });
    const ne = nextExam(today);
    const mins = minutesBySubject(S, today, today);
    const tm = Object.keys(mins).reduce(function (a, k) { return a + mins[k]; }, 0);
    return 'Tiến độ tổng: **' + ov + '%**\n' + lines.join('\n') + '\nHôm nay đã học: **' + fmtMin(tm) + '**' +
      (ne ? '\nKì thi gần nhất: **' + ne.label + '** (' + fmtDate(ne.date) + ', còn ' + diffDays(today, ne.date) + ' ngày)' : '');
  }

  function parseDuration(f) {
    let m = f.match(/(\d+(?:[.,]\d+)?)\s*(?:tieng|gio|h)\s*ruoi/);
    if (m) return (parseFloat(m[1].replace(',', '.')) + 0.5) * 60;
    m = f.match(/(\d+(?:[.,]\d+)?)\s*(tieng|gio|h|phut|p)\b/);
    if (!m) return 0;
    const v = parseFloat(m[1].replace(',', '.'));
    return /^(phut|p)$/.test(m[2]) ? v : v * 60;
  }

  /** Xử lý 1 câu chat. Trả {reply, plan?, forAI?, changed} */
  function handleMessage(S, text, now) {
    now = now || new Date();
    const today = toISO(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const raw = String(text).normalize('NFC').trim();
    const low = raw.toLowerCase();
    const f = fold(raw);
    const subj = detectSubject(f);

    if (/^(help|huong dan|giup|\?|menu)$/.test(f) || /(lam duoc gi|biet lam gi|cach dung)/.test(f)) return { reply: HELP };

    if (/(tien do|thong ke|bao cao|dang o dau)/.test(f) && !/(xong|hoan thanh)/.test(f)) return { reply: summaryText(S, today) };

    // thêm việc
    let m = raw.match(/^\s*(?:thêm|them|add)\s*(?:việc|viec)?\s*[:\-]\s*(.+)$/i);
    if (m) {
      const body = m[1].trim();
      const date = parseDate(low, fold(body), today) || today;
      const mins = Math.round((parseDuration(fold(body)) || 60) / 15) * 15 || 60;
      const sid = detectSubject(fold(body)) || 'signal';
      if (!S.plans[date]) S.plans[date] = { windows: [], tasks: [], note: '', carry: [] };
      const tl = S.plans[date].tasks;
      const last0 = tl.length ? tl[tl.length - 1].end + 10 : Math.max(19 * 60, date === today ? nowMin + 10 : 0);
      const last = Math.min(last0, 1410);
      const mins2 = Math.min(mins, 1440 - last);
      const title = body.replace(/\d+(?:[.,]\d+)?\s*(?:tiếng|tieng|giờ|gio|h|phút|phut)\b/i, '').replace(/\s+/g, ' ').trim() || body;
      tl.push({ id: uid('t'), subject: sid, topic: null, title: title, start: last, end: last + mins2, mins: mins2, done: false, logged: 0, credited: 0 });
      return { reply: 'Đã thêm vào **' + fmtDate(date) + '**: "' + title + '" (' + fmtMin(mins2) + ').', plan: date, changed: true };
    }

    // dời việc
    if (/(doi|hoan|chuyen|day)\b/.test(f) && /(chua xong|con lai|chua lam|viec)/.test(f) && /\bmai\b|ngay mai/.test(f)) {
      const src = today;
      const p = S.plans[src];
      const undone = p ? p.tasks.filter(function (t) { return !t.done; }) : [];
      if (!undone.length) return { reply: 'Hôm nay không còn việc nào chưa xong 🎉' };
      p.tasks = p.tasks.filter(function (t) { return t.done; });
      const dst = addDays(src, 1);
      if (!S.plans[dst]) S.plans[dst] = { windows: [], tasks: [], note: '', carry: [] };
      S.plans[dst].carry = (S.plans[dst].carry || []).concat(undone.map(function (t) { return { subject: t.subject, topic: t.topic, title: t.title, mins: t.mins }; }));
      return { reply: 'Mình dời **' + undone.length + ' việc** sang ' + fmtDate(dst) + ' rồi. Nhắn mình khung giờ rảnh của ngày mai, mình sẽ xếp các việc này lên đầu lịch.', changed: true };
    }

    // xong hết
    if (/(xong het|hoan thanh het|lam het|xong tat ca)/.test(f)) {
      const date = parseDate(low, f, today) || today;
      const tl = planLines(S, date);
      tl.forEach(function (t) { setTaskDone(S, t, true); });
      return { reply: tl.length ? 'Đỉnh! Đã đánh dấu xong **' + tl.length + ' việc** của ' + fmtDate(date) + ' ✅' : 'Ngày ' + fmtDate(date) + ' chưa có lịch nào.', plan: tl.length ? date : undefined, changed: true };
    }

    // báo xong topic (CHỈ khi thật sự báo hoàn thành chủ đề, không phải "xong phải đi..." trong câu kể lịch)
    const isScheduleIntent = /(ranh|xep lich|len lich|tao lich|lich hoc|ve que|hoc sang|hoc chieu|ban sang|ban chieu)/.test(f);
    const isDoneIntent = !isScheduleIntent && /(^(?:da\s+|vua\s+|moi\s+)?(?:xong|hoan thanh|thuoc|lam xong)\b|(?:da|vua|moi)\s+(?:xong|hoan thanh|lam xong)|thuoc roi|nam chac)/.test(f) && !/(da hoc|vua hoc|moi hoc)/.test(f);
    if (isDoneIntent) {
      const cands = (subj ? [subj] : SUBJECTS.map(function (s) { return s.id; })).map(function (sid) {
        const r = matchTopics(S, sid, f, true);
        return { sid: sid, score: r.score, topics: r.topics };
      }).filter(function (x) { return x.topics.length; });
      if (cands.length) {
        cands.sort(function (a, b) { return b.score - a.score; });
        if (cands.length > 1 && cands[0].score === cands[1].score) {
          return { reply: 'Chỗ này mình chưa chắc là môn nào (' + cands.map(function (c) { return SUBJECTS.filter(function (s) { return s.id === c.sid; })[0].short; }).join(' / ') + '). Bạn ghi rõ tên môn giúp mình nhé.' };
        }
        const ts = cands[0].topics, sid0 = cands[0].sid;
        ts.forEach(function (t) { setTopicDone(S, t, true); });
        return { reply: 'Chốt! Đã tick xong:\n' + ts.map(function (t) { return '✅ ' + t.name; }).join('\n') + '\nTiến độ ' + SUBJECTS.filter(function (s) { return s.id === sid0; })[0].short + ': **' + Math.round(subjectPct(S, sid0) * 100) + '%**', changed: true };
      }
    }

    // ghi phiên học
    if (/(da hoc|vua hoc|moi hoc|hoc duoc|vua lam)/.test(f)) {
      const dur = parseDuration(f);
      if (dur > 0 && subj) {
        const ts = matchTopics(S, subj, f);
        const t = ts[0];
        addSession(S, { subject: subj, minutes: dur, topic: t ? t.id : null, topicName: t ? t.name : '', note: raw, date: today });
        return { reply: 'Đã ghi phiên học **' + fmtMin(dur) + '** môn ' + SUBJECTS.filter(function (s) { return s.id === subj; })[0].short + (t ? ' (' + t.name + ')' : '') + '. Xem thống kê ở tab **Học**.', changed: true };
      }
      if (dur > 0 && !subj) return { reply: 'Bạn học môn nào vậy? Nhắn lại kiểu "đã học Signal 2 tiếng" giúp mình nhé.' };
    }

    // tạo lịch
    const date0 = parseDate(low, f, today);
    let date = date0 || today;
    let wins = parseWindows(low);
    const hrs = parseHoursOnly(low);
    const wantsPlan = wins.length || hrs || /(len lich|xep lich|tao lich|lap lich|lich hoc|ke hoach|lich hom nay|lich ngay)/.test(f) || (date0 && /(ranh|hoc|lam gi|lich)/.test(f));
    if (wantsPlan) {
      if (!plan_for(date)) return { reply: 'Ngày ' + fmtDate(date) + ' nằm ngoài lộ trình (11/12 → 22/01) rồi. Kì thi xong hết rồi nha 🎉' };
      if (!wins.length && hrs) wins = windowsFromHours(hrs);
      if (!wins.length) {
        if (S.plans[date] && S.plans[date].tasks.length) return { reply: 'Đây là lịch **' + fmtDate(date) + '**:', plan: date };
        return { reply: 'Mình chưa biết khung giờ rảnh của **' + fmtDate(date) + '**. Bạn nhắn kiểu "rảnh từ 14h đến 22h" hoặc "rảnh chiều và tối" nhé.' };
      }
      let clipped = false;
      if (date === today) { const c = clipToNow(wins, nowMin); clipped = c.length !== wins.length || (c[0] && wins[0] && c[0].s !== wins[0].s); wins = c; }
      if (!wins.length) return { reply: 'Khung giờ đó đã qua rồi (giờ là ' + hm(nowMin) + '). Bạn cho mình khung giờ còn lại hôm nay, hoặc xếp cho ngày mai nhé.' };
      const p = generatePlan(S, date, wins, { today: today });
      const net = p.tasks.reduce(function (a, t) { return a + t.mins; }, 0);
      let reply = 'Xong! Lịch **' + fmtDate(date) + '**: ' + p.tasks.length + ' việc, tổng **' + fmtMin(net) + '** học' +
        (clipped ? ' (đã tính từ giờ hiện tại ' + hm(nowMin) + ')' : '') + '.';
      if (p.note) reply += '\n📌 ' + p.note;
      if (p.dropped >= 30) reply += '\n(Còn ~' + fmtMin(p.dropped) + ' không đủ khung giờ, mình để dành sang ngày sau.)';
      return { reply: reply, plan: date, changed: true };
    }

    // tâm sự / trò chuyện nhẹ nhàng khi chưa gắn API AI
    if (/^(chao|hello|hi|hey|alo|yo)\b/.test(f)) {
      return { reply: 'Chào ông bạn! Hôm nay tình hình ôn thi sao rồi? Nhắn mình giờ rảnh để xếp lịch, hoặc bấm nút **Cài đặt AI** ở góc trên phải để gắn Gemini miễn phí trò chuyện 24/7 nhé.' };
    }
    if (/(met|nan|ap luc|so truot|chan|buon|stress|mat goc|kiet suc|khong noi|ko noi)/.test(f)) {
      return { reply: 'Thở sâu một nhịp đã ông bạn! Chuẩn bị sớm trước hơn 1 tháng như này là ông đã đi trước 90% người khác rồi.\n• Đừng nhìn cả 6 môn cùng lúc — hôm nay chỉ cần xử lý gọn **1 block 50 phút** đầu tiên là vào guồng ngay.\n• Nếu muốn tâm sự sâu hơn hoặc nhờ giảng lại bài đang bí ngay tại đây, bấm **Cài đặt AI** góc trên để gắn key Gemini miễn phí nhé!' };
    }
    if (/(cam on|thank|ok|oke|tuyet|ngon|co len)/.test(f) && f.length < 40) {
      return { reply: 'Chiến thôi ông bạn! Có gì cần đổi lịch hay báo tiến độ cứ nhắn thẳng vào đây nhé.' };
    }

    // câu hỏi khác → hàng chờ AI
    return {
      reply: 'Hiện chat đang chạy chế độ Offline nên mình chưa trả lời sâu câu này được. Bạn có thể:\n• Bấm **Cài đặt AI** ở góc trên phải để gắn **Gemini API miễn phí** → nói chuyện, tâm sự & giải bài trực tiếp ngay tại đây!\n• Hoặc nhắn Antigravity: *"đọc hàng chờ Study War Room"* (mình đã lưu câu này vào hàng chờ rồi).',
      forAI: true
    };
  }

  const API = {
    SUBJECTS: SUBJECTS, EXAMS: EXAMS, START: START, END: END, GK_DATE: GK_DATE, SLOTS: SLOTS, HELP: HELP,
    pad: pad, toISO: toISO, fromISO: fromISO, addDays: addDays, diffDays: diffDays, fmtDate: fmtDate, hm: hm, hm24: hm24,
    fmtMin: fmtMin, fold: fold, todayISO: todayISO, uid: uid,
    defaultState: defaultState, plan_for: plan_for, generatePlan: generatePlan,
    parseDate: parseDate, parseWindows: parseWindows, parseHoursOnly: parseHoursOnly, detectSubject: detectSubject,
    topicPct: topicPct, subjectPct: subjectPct, gkPct: gkPct, overallPct: overallPct, expectedPct: expectedPct, nextExam: nextExam,
    minutesBySubject: minutesBySubject, dailyMinutes: dailyMinutes, sessionsBetween: sessionsBetween,
    findTopic: findTopic, setTaskDone: setTaskDone, setTopicDone: setTopicDone, addSession: addSession,
    handleMessage: handleMessage, matchTopics: matchTopics, summaryText: summaryText, clipToNow: clipToNow
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SWR = API;
})(typeof window !== 'undefined' ? window : globalThis);
