/**
 * Study Studio Cloud Backend — Cloudflare Workers + D1 (SQLite)
 * 24/7 PC <-> Honor Win RT Android sync, Edward AI (Gemini 3 Flash), SoundCloud, Docs, Phone Push Cron
 */

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-3-flash-preview'];
const MAX_DOC_BYTES = 50 * 1024 * 1024;
const CHUNK_BYTES = 384 * 1024; // ~512KB base64 per D1 row

const DEFAULT_MEMORIES = [
  "Tên trợ lý AI: Edward — người anh em, trợ lý ôn thi và tâm sự thân thiết của Hiếu Sỹ trong Study Studio.",
  "Tên người dùng: Hiếu Sỹ, sinh viên Trường CNTT&TT – Đại học Bách Khoa Hà Nội (HUST).",
  "Phong cách giao tiếp ưa thích: thân thiện, gần gũi như anh em cùng học; chia nhỏ ý bằng gạch đầu dòng ngắn gọn, KHÔNG viết đoạn văn dài dòng.",
  "Khi giải thích kiến thức khó hoặc bài giảng: luôn kết hợp ví dụ trực quan dễ tưởng tượng + bản chất học thuật chuẩn xác.",
  "Mục tiêu kì thi cuối kì (11/12 → 22/01): chuẩn bị sớm hơn 1 tháng để học đều 7–8 tiếng/ngày (ngày nghỉ nhiều hơn), tránh ôn dồn 2 tuần cuối kiệt sức.",
  "Gu âm nhạc lúc học: US-UK (Avicii...), Indie/Rap chill Việt trên SoundCloud (playlist 'us uk uhieu by Hiếu Sỹ').",
  "Quy tắc lưu Note của Hiếu Sỹ: các deadline, việc cần làm, lời nhắc (VD: mang quần áo về, mua đồ, nộp bài...) lưu vào thư mục 'Nhiệm vụ' (tự hiện ở tab Hôm nay, tick xong là tự xóa); còn danh sách cá nhân / podcast / sách / ý tưởng lưu vào thư mục 'Cá nhân'."
];

const MIME = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.cpp': 'text/plain; charset=utf-8',
  '.c': 'text/plain; charset=utf-8',
  '.h': 'text/plain; charset=utf-8',
  '.java': 'text/plain; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

function jsonRes(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function safeName(name) {
  const base = String(name || '').replace(/\\/g, '/').split('/').pop() || 'file';
  return base.replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/^[ .]+|[ .]+$/g, '') || 'file';
}

function getExt(name) {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

function foldVi(s) {
  return String(s || '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function bytesToBase64(bytes) {
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ===================== AUTH (HMAC-SHA256 COOKIE) =====================
async function hmacHex(secret, msg) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

async function isAuthed(req, env) {
  const pass = (env.APP_PASSCODE || '').trim();
  if (!pass) return true;
  const cookies = parseCookies(req);
  const token = cookies.ss_auth || '';
  if (!token) return false;
  const secret = env.AUTH_SECRET || ('ss-secret-' + pass);
  const expected = await hmacHex(secret, 'study-studio-v1:' + pass);
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

async function makeAuthCookie(req, env) {
  const pass = (env.APP_PASSCODE || '').trim();
  const secret = env.AUTH_SECRET || ('ss-secret-' + pass);
  const token = await hmacHex(secret, 'study-studio-v1:' + pass);
  const isHttps = new URL(req.url).protocol === 'https:';
  return `ss_auth=${token}; Path=/; Max-Age=7776000; HttpOnly; SameSite=Lax${isHttps ? '; Secure' : ''}`;
}

// ===================== D1 KV HELPERS =====================
async function kvGet(env, key, fallback) {
  const row = await env.DB.prepare('SELECT value, updated_at FROM kv_store WHERE key = ?').bind(key).first();
  if (!row) return { data: fallback, updatedAt: 0 };
  try {
    return { data: JSON.parse(row.value), updatedAt: row.updated_at || 0 };
  } catch {
    return { data: fallback, updatedAt: row.updated_at || 0 };
  }
}

async function kvSet(env, key, data) {
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO kv_store (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at'
  ).bind(key, JSON.stringify(data), now).run();
  return now;
}

async function getAiCfg(env) {
  const { data } = await kvGet(env, 'ai_config', {});
  const rawModel = (data.model || '').trim();
  const effModel = (!rawModel || rawModel === 'gemini-3-flash-preview') ? DEFAULT_MODEL : rawModel;
  const cfg = {
    provider: data.provider || 'gemini',
    apiKey: (data.apiKey || '').trim() || (env.GEMINI_API_KEY || '').trim(),
    model: effModel,
    baseUrl: (data.baseUrl || '').trim(),
  };
  return cfg;
}

// ===================== NATIVE WEB PUSH (RFC 8291 aes128gcm + RFC 8292 VAPID — 0 app bên thứ 3!) =====================
function b64uEncode(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function b64uDecode(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(String(str || '').replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concatU8(...parts) {
  const len = parts.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

async function getOrCreateVapidKeys(env) {
  const { data } = await kvGet(env, 'vapid_keys', null);
  if (data && data.publicKey && data.privateJwk) return data;
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const privJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const keys = { publicKey: b64uEncode(pubRaw), privateJwk: privJwk };
  await kvSet(env, 'vapid_keys', keys);
  return keys;
}

async function buildVapidAuth(endpoint, vapid) {
  const aud = new URL(endpoint).origin;
  const enc = new TextEncoder();
  const hdr = b64uEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const pay = b64uEncode(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:hieusy@studystudio.app' })));
  const signingInput = enc.encode(`${hdr}.${pay}`);
  const privKey = await crypto.subtle.importKey('jwk', vapid.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privKey, signingInput));
  return `vapid t=${hdr}.${pay}.${b64uEncode(sig)}, k=${vapid.publicKey}`;
}

async function hkdfDerive(ikmBytes, saltBytes, infoBytes, length) {
  const key = await crypto.subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: saltBytes, info: infoBytes }, key, length * 8);
  return new Uint8Array(bits);
}

async function encryptWebPushPayload(sub, payloadStr) {
  const enc = new TextEncoder();
  const userPubBytes = b64uDecode(sub.keys.p256dh);
  const userAuthBytes = b64uDecode(sub.keys.auth);
  const userPubKey = await crypto.subtle.importKey('raw', userPubBytes, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const ephPubBytes = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: userPubKey }, eph.privateKey, 256));
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const keyInfo = concatU8(enc.encode('WebPush: info\0'), userPubBytes, ephPubBytes);
  const ikm = await hkdfDerive(sharedSecret, userAuthBytes, keyInfo, 32);
  const cek = await hkdfDerive(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfDerive(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const plaintext = concatU8(enc.encode(payloadStr), new Uint8Array([2]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plaintext));

  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  return concatU8(salt, rs, new Uint8Array([ephPubBytes.length]), ephPubBytes, ciphertext);
}

async function sendNativeWebPushAll(env, title, body, noteId = '') {
  const { data } = await kvGet(env, 'push_subs', []);
  const subs = Array.isArray(data) ? data : [];
  if (!subs.length) return [false, 'Chưa đăng ký thiết bị nhận thông báo (mở app trên ĐT rồi bấm Bật chuông báo nhé)'];
  const vapid = await getOrCreateVapidKeys(env);
  const cleanBody = String(body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220) || 'Đã tới giờ nhắc nhở!';
  const payloadStr = JSON.stringify({ title: String(title || 'Nhắc nhở'), body: cleanBody, noteId: String(noteId || '') });
  let sent = 0;
  let lastErr = '';
  const alive = [];
  for (const sub of subs) {
    if (!sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) continue;
    try {
      const authHdr = await buildVapidAuth(sub.endpoint, vapid);
      const encBody = await encryptWebPushPayload(sub, payloadStr);
      const r = await fetch(sub.endpoint, {
        method: 'POST',
        headers: {
          Authorization: authHdr,
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400',
          Urgency: 'high',
        },
        body: encBody,
      });
      if (r.status === 404 || r.status === 410) continue; // subscription expired
      alive.push(sub);
      if (r.ok || r.status === 201) sent++;
      else {
        const errBody = await r.text().catch(() => '');
        lastErr = `HTTP ${r.status} ${errBody.slice(0, 120)}`;
      }
    } catch (e) {
      alive.push(sub);
      lastErr = e.message || 'err';
    }
  }
  if (alive.length !== subs.length) await kvSet(env, 'push_subs', alive);
  return [sent > 0, sent > 0 ? `Đã đẩy thông báo trực tiếp tới ${sent} thiết bị!` : (`Không gửi được (${lastErr || 'chưa có thiết bị'})`)];
}

// ===================== PHONE PUSH (ntfy / Telegram legacy fallback) =====================
async function sendPhonePush(title, body, cfg) {
  const prov = String(cfg.provider || 'ntfy').toLowerCase();
  const cleanBody = String(body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500)
    || 'Đã tới giờ nhắc nhở từ Study Studio!';
  const cleanTitle = String(title || 'Nhắc nhở Study Studio').trim().slice(0, 120);

  if (prov === 'telegram') {
    const token = (cfg.tgToken || '').trim();
    const chatId = (cfg.tgChatId || '').trim();
    if (!token || !chatId) return [false, 'Chưa nhập Telegram Bot Token hoặc Chat ID.'];
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: `🔔 ${cleanTitle}\n\n${cleanBody}` }),
    });
    return [r.ok, r.ok ? 'Đã gửi qua Telegram!' : `Lỗi Telegram (${r.status})`];
  }

  const topic = (cfg.ntfyTopic || '').trim();
  const server = String(cfg.ntfyServer || 'https://ntfy.sh').trim().replace(/\/+$/, '');
  if (!topic) return [false, 'Chưa có tên kênh ntfy.'];
  const r = await fetch(server, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic,
      title: cleanTitle,
      message: cleanBody,
      priority: 4,
      tags: ['bell', 'books'],
    }),
  });
  return [r.ok, r.ok ? `Đã gửi qua ntfy (${topic})!` : `Lỗi ntfy (${r.status})`];
}

// ===================== EDWARD / GEMINI AI =====================
function formatMemoriesBlock(memories) {
  if (!Array.isArray(memories) || !memories.length) return '';
  return 'TRÍ NHỚ CÁ NHÂN VỀ NGƯỜI DÙNG (Personal Intelligence — luôn áp dụng tự nhiên, không cần nhắc lại kiểu robot):\n'
    + memories.map((m) => `- ${m}`).join('\n') + '\n\n';
}

function buildSystemPrompt(stateSummary, docSnippets, memories) {
  let prompt =
    'Bạn tên là Edward — người bạn thân, người anh em đồng hành thực sự của Hiếu Sỹ trong Study Studio (xưng hô tự nhiên "tôi - ông" hoặc "mình - ông").\n'
    + 'Khi người dùng gọi "Edward" hoặc hỏi tên bạn, hãy tự nhiên nhận mình là Edward.\n\n'
    + formatMemoriesBlock(memories)
    + 'PHONG CÁCH GIAO TIẾP CỦA EDWARD (NHƯ MỘT NGƯỜI BẠN THẬT ĐỂ TÂM SỰ):\n'
    + '- Khi Hiếu Sỹ tâm sự, than mệt, kể chuyện đời thường, áp lực thi cử, chuyện học hay chuyện tập gym: hãy trả lời **ấm áp, chân thành, đồng cảm thật sự như bạn thân ngồi nói chuyện với nhau** — có chút hài hước duyên dáng, lắng nghe và hỏi han tự nhiên, TUYỆT ĐỐI KHÔNG nói kiểu robot, không lên lớp đạo lý, không tự động ép xếp lịch khi người ta chỉ đang muốn xả stress.\n'
    + '- Khi Hiếu Sỹ hỏi bài, ôn thi, hoặc nhờ lập kế hoạch: chuyển ngay sang chế độ sắc bén — chia nhỏ ý ngắn gọn bằng gạch đầu dòng, dùng LaTeX `$...$` / `$$...$$` cho công thức toán, và luôn giải thích theo cặp **Bản chất chuẩn + Ví dụ trực quan dễ hiểu**.\n'
    + '- Trả lời ngắn gọn, đúng trọng tâm, tự nhiên, tốc độ nhanh.\n\n'
    + 'KHẢ NĂNG ĐIỀU KHIỂN LỊCH HỌC, GYM, TIẾN ĐỘ & GHI NHỚ CÁ NHÂN:\n'
    + 'Khi người dùng kể lịch rảnh, nhờ xếp lịch, báo xong chủ đề, thêm việc, báo giờ học, HOẶC tiết lộ thông tin cá nhân đáng nhớ lâu dài:\n'
    + 'Hãy trả lời tự nhiên bằng tiếng Việt, VÀ đặt ĐÚNG 1 khối ```action ... ``` ở cuối cùng chứa JSON hợp lệ (hoặc mảng JSON):\n'
    + '1) Xếp lịch cho 1 ngày:\n```action\n{"type":"generate_plan","date":"YYYY-MM-DD","windows":[{"s":"13:30","e":"17:30"},{"s":"19:00","e":"22:30"}]}\n```\n'
    + '2) Đánh dấu xong chủ đề:\n```action\n{"type":"mark_topic_done","topicIds":["signal-1"]}\n```\n'
    + '3) Thêm 1 việc cụ thể:\n```action\n{"type":"add_task","date":"YYYY-MM-DD","subject":"signal","title":"Làm đề GK 2024","mins":90}\n```\n'
    + '4) Ghi nhận phiên học vừa xong:\n```action\n{"type":"log_session","subject":"signal","minutes":60,"note":"Ôn xong chương 3"}\n```\n'
    + '5) Tự động ghi nhớ thông tin cá nhân mới:\n```action\n{"type":"remember","fact":"Người dùng vừa đạt PR mới ở phòng gym..."}\n```\n'
    + '6) Ghi nhận buổi tập Gym (khi người dùng kể vừa tập bài gì, mức tạ kg, số hiệp/reps, giờ tập hay thời lượng — kể cả nhắn lộn xộn/linh tinh, hãy tự bóc tách chính xác từng bài và từng hiệp vào đúng ngày đó):\n```action\n{"type":"log_gym","date":"YYYY-MM-DD","split":"Pull day","startTime":"17:30","durationMin":65,"note":"Cảm nhận ngắn","exercises":[{"name":"Lat Pulldown","sets":[{"kg":65,"reps":10},{"kg":65,"reps":10}]}]}\n```\n'
    + '7) Lên lịch tập Gym vào tab Hôm nay (khi người dùng bảo hôm nay/ngày mai sẽ đi tập gym — để trống "split" để app tự chọn buổi tiếp theo sau buổi gần nhất):\n```action\n{"type":"plan_gym_day","date":"YYYY-MM-DD","split":""}\n```\n'
    + '8) Tạo Ghi chú / Lời nhắc / Deadline vào tab Note (QUAN TRỌNG: nếu là deadline, việc cần làm hoặc lời nhắc như mang quần áo về, mua đồ, nộp bài... BẮT BUỘC đặt "folder":"Nhiệm vụ" để hiện ở tab Hôm nay & tick xong tự xóa; còn danh sách lưu trữ cá nhân như list podcast, phim, sách, ý tưởng... BẮT BUỘC đặt "folder":"Cá nhân"):\n```action\n{"type":"add_note","folder":"Nhiệm vụ","title":"Tiêu đề ngắn","body":"Nội dung ghi chú","reminderAt":"YYYY-MM-DDTHH:MM"}\n```\n'
    + '9) Ghi vào Nhật ký (Diary) của ngày hôm nay (BẮT BUỘC dùng khi người dùng nói "viết vào nhật ký / nhật kí / diary", "lưu vào nhật ký", hoặc dùng lệnh `/me` — TUYỆT ĐỐI KHÔNG nhầm sang `add_note`! Quy tắc ĐẶT TÊN: `"title"` phải SIÊU NGẮN GỌN chỉ 2–5 từ, không viết "Nhật ký ngày...", VD: `"Suy ngẫm Neuralink"`, `"Tối mệt nhẹ"`, `"Chạy deadline Signal"`):\n```action\n{"type":"add_diary","date":"YYYY-MM-DD","title":"2-5 từ ngắn gọn","body":"Nội dung trải lòng","mood":"calm"}\n```\n'
    + '10) Đặt Báo thức phát nhạc SoundCloud (CHỈ dùng khi người dùng gõ lệnh `/alarm ...`, KHÔNG tự tạo khi chỉ nhắc việc bình thường! `"time"` dạng `"HH:MM"` 24h, `"repeat"` là `"once"` hoặc `"daily"`):\n```action\n{"type":"add_alarm","time":"06:30","date":"YYYY-MM-DD","label":"Dậy ôn Signal","repeat":"once"}\n```\n'
    + '11) Thêm Lịch thi mới vào Lịch trang chủ (BẮT BUỘC dùng khi người dùng báo có thêm lịch thi, ngày thi, lịch kiểm tra, bảo vệ đồ án... để hiện chấm đỏ trên lịch & thẻ lịch thi ở tab Hôm nay giống các lịch khác; lưu ý năm chính xác theo ngày hôm nay):\n```action\n{"type":"add_exam","date":"YYYY-MM-DD","label":"Cuối kì Tên môn","kind":"Cuối kì","time":"09:30","room":"D9-301","code":""}\n```\n'
    + '12) Xóa một Lịch thi do người dùng thêm (khi người dùng nhờ xóa lịch thi nào đó):\n```action\n{"type":"remove_exam","label":"Tên môn cần xóa"}\n```\n'
    + 'HỖ TRỢ LỆNH NHANH SLASH COMMANDS (nếu có tag đầu câu thì BẮT BUỘC thực hiện đúng đích; nếu KHÔNG có tag thì tự đọc hiểu và chọn hành động phù hợp):\n'
    + '- `/note ...` => BẮT BUỘC tạo `add_note` (deadline/việc cần làm => folder `"Nhiệm vụ"`, danh sách cá nhân => folder `"Cá nhân"`).\n'
    + '- `/noti ...` => BẮT BUỘC tạo `add_note` với `"folder":"Nhiệm vụ"` VÀ BẮT BUỘC điền `"reminderAt":"YYYY-MM-DDTHH:MM"` chính xác theo ngày giờ người dùng yêu cầu để hiện ở tab Hôm nay & bắn thông báo về điện thoại.\n'
    + '- `/alarm ...` => BẮT BUỘC tạo Báo thức `add_alarm` (CHỈ lệnh `/alarm` mới tạo báo thức kêu nhạc SoundCloud; KHÔNG dùng `add_note`).\n'
    + '- `/gym ...` => BẮT BUỘC ghi nhận `log_gym` (nếu kể bài tập/tạ) hoặc `plan_gym_day` (nếu bảo hôm nay/mai đi tập).\n'
    + '- `/me ...` HOẶC có chữ "nhật ký / nhật kí / diary" => BẮT BUỘC lưu vào Nhật ký `add_diary` đúng ngày hôm nay (`YYYY-MM-DD`) với `"title"` siêu ngắn 2–5 từ, KHÔNG dùng `add_note`.\n'
    + 'LƯU Ý: Chỉ thêm khối ```action``` khi thật sự cần thực hiện hành động; đừng bao giờ giải thích về khối action.\n\n'
    + 'TRẠNG THÁI ÔN THI HIỆN TẠI:\n' + (stateSummary || '') + '\n';
  if (docSnippets) prompt += '\nTRÍCH ĐOẠN TÀI LIỆU LIÊN QUAN:\n' + docSnippets + '\n';
  return prompt;
}

// Durable Object pinned to US (wnam / enam) so Gemini API NEVER hits Hong Kong (HKG) geo-block!
export class GeminiUSProxy {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    try {
      const { url, payload } = await request.json();
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const text = await resp.text();
      return new Response(text, {
        status: resp.status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: { message: e.message || 'Proxy error' } }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  }
}

async function fetchGeminiViaUS(env, url, payload) {
  if (env && env.GEMINI_US) {
    const hints = [
      ['gemini-us-wnam-v1', 'wnam'],
      ['gemini-us-enam-v1', 'enam'],
    ];
    let lastResp = null;
    for (const [name, hint] of hints) {
      try {
        const id = env.GEMINI_US.idFromName(name);
        const stub = env.GEMINI_US.get(id, { locationHint: hint });
        const resp = await stub.fetch('https://gemini-proxy.internal/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, payload }),
        });
        if (resp.status === 400) {
          const cloneTxt = await resp.clone().text();
          if (/location is not supported/i.test(cloneTxt)) {
            lastResp = resp;
            continue;
          }
        }
        return resp;
      } catch (e) {}
    }
    if (lastResp) return lastResp;
  }
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function callGeminiOnce(env, apiKey, model, systemPrompt, contents, useSearch = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const genCfg = { temperature: 0.7, maxOutputTokens: 4096 };
  if (model.includes('gemini-3') && !model.includes('lite')) {
    genCfg.thinkingConfig = { thinkingLevel: 'LOW' };
  }
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: genCfg,
  };
  if (useSearch) payload.tools = [{ googleSearch: {} }];

  const resp = await fetchGeminiViaUS(env, url, payload);
  if (!resp.ok) {
    const errText = (await resp.text()).slice(0, 280);
    const err = new Error(`HTTP ${resp.status}: ${errText}`);
    err.status = resp.status;
    throw err;
  }
  const data = await resp.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  let text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  if (!text) text = parts.map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Gemini không trả về nội dung.');
  return text;
}

async function callGeminiWithFallback(env, cfg, systemPrompt, history, userMsg) {
  const apiKey = cfg.apiKey;
  const primary = cfg.model || DEFAULT_MODEL;
  const contents = [];
  for (const h of (history || []).slice(-16)) {
    const t = String(h.text || '').trim();
    if (!t) continue;
    contents.push({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: t }] });
  }
  contents.push({ role: 'user', parts: [{ text: userMsg }] });

  const wantsSearch = /(thời tiết|thoi tiet|tin tức|tin tuc|tỉ số|ti so|giá vàng|bây giờ|mới nhất|moi nhat|tra google|tìm trên mạng|weather|news|score)/i.test(userMsg);
  const candidates = [primary, ...FALLBACK_MODELS.filter((m) => m !== primary)];
  let lastErr = null;
  for (const m of candidates) {
    if (wantsSearch) {
      try {
        return [await callGeminiOnce(env, apiKey, m, systemPrompt, contents, true), m];
      } catch (e) {
        lastErr = e;
      }
    }
    try {
      return [await callGeminiOnce(env, apiKey, m, systemPrompt, contents, false), m];
    } catch (e) {
      lastErr = e;
      if ([404, 429, 500, 503].includes(e.status)) continue;
      throw e;
    }
  }
  throw lastErr || new Error('Không gọi được model Gemini nào.');
}

async function searchDocsSnippets(env, query) {
  const tokens = (String(query || '').toLowerCase().match(/[a-z0-9À-ỹ_]{3,}/gi) || []).slice(0, 8);
  if (!tokens.length) return '';
  const { results } = await env.DB.prepare('SELECT name, text_content FROM docs_meta WHERE length(text_content) > 0 LIMIT 20').all();
  const scored = [];
  for (const r of (results || [])) {
    const low = String(r.text_content || '').toLowerCase();
    let sc = 0;
    for (const t of tokens) if (low.includes(t)) sc++;
    if (sc > 0) scored.push([sc, r.name, String(r.text_content).slice(0, 1200)]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, 3).map((x) => `[Tài liệu: ${x[1]}]\n${x[2]}`).join('\n\n');
}

// ===================== SOUNDCLOUD =====================
async function fetchScThumb(fullUrl) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1400);
    const r = await fetch(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(fullUrl)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!r.ok) return '';
    const m = await r.json();
    return m.thumbnail_url || '';
  } catch {
    return '';
  }
}

async function searchSoundCloud(query, kind = 'tracks') {
  const q = foldVi(String(query || '').trim());
  if (!q) return [];
  const seg = kind === 'sets' ? 'sets' : 'sounds';
  const url = `https://soundcloud.com/search/${seg}?q=${encodeURIComponent(q)}`;
  const resp = await fetch(url, { headers: { 'User-Agent': 'curl/8.0', 'Accept-Language': 'en-US,en;q=0.9' } });
  const body = await resp.text();
  const results = [];
  const seen = new Set();
  const re = /<h2><a href="(\/[^"#?]+)">([^<]+)<\/a><\/h2>/gi;
  let m;
  while ((m = re.exec(body)) !== null) {
    const href = m[1].trim();
    const title = m[2].replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    const parts = href.replace(/^\/|\/$/g, '').split('/');
    if (parts.length < 2) continue;
    if (['search', 'discover', 'you', 'charts', 'stream', 'upload', 'pages', 'terms-of-use'].includes(parts[0].toLowerCase())) continue;
    const isSet = parts.includes('sets');
    if (kind === 'sets' && !isSet) continue;
    if (kind !== 'sets' && isSet) continue;
    const fullUrl = 'https://soundcloud.com' + href;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);
    results.push({
      title,
      artist: '@' + parts[0],
      url: fullUrl,
      kind: isSet ? 'playlist' : 'track',
      thumb: '',
    });
    if (results.length >= 8) break;
  }
  // Fetch real SoundCloud artwork thumbnails in parallel (capped at 1.4s so search stays super fast)
  await Promise.allSettled(results.map(async (item) => {
    item.thumb = await fetchScThumb(item.url);
  }));
  return results;
}

async function fetchScProfileSets(rawUser) {
  let u = String(rawUser || '').trim().replace(/^@/, '');
  const mUrl = u.match(/soundcloud\.com\/([^/?#]+)/i);
  if (mUrl) u = mUrl[1];
  u = u.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!u || u.toLowerCase() === 'you') return [];
  const resp = await fetch(`https://soundcloud.com/${u}/sets`, {
    headers: { 'User-Agent': 'curl/8.0', 'Accept-Language': 'en-US,en;q=0.9' },
  });
  if (!resp.ok) return [];
  const body = await resp.text();
  const sets = [];
  const seen = new Set();
  const re = /<a[^>]+href="(\/[^"#?]+\/sets\/[^"#?]+)"[^>]*>([^<]+)<\/a>/gi;
  let m;
  while ((m = re.exec(body)) !== null) {
    const href = m[1].trim();
    const title = m[2].replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    if (!title || title.length < 2) continue;
    const fullUrl = 'https://soundcloud.com' + href;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);
    sets.push({ label: title, url: fullUrl, thumb: '' });
    if (sets.length >= 12) break;
  }
  await Promise.allSettled(sets.map(async (item) => {
    item.thumb = await fetchScThumb(item.url);
  }));
  return sets;
}

async function resolveSoundCloud(rawUrl) {
  let u = String(rawUrl || '').trim();
  if (!u) return { valid: false, error: 'Thiếu đường dẫn SoundCloud.' };
  if (/soundcloud\.com\/you(\/|$)/i.test(u)) {
    return {
      valid: false,
      reason: 'private_you_url',
      url: u,
      error: 'Link /you/likes là trang riêng tư. Hãy dùng ô Tìm nhạc hoặc dán link playlist công khai.',
    };
  }
  try {
    const oembed = `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u)}`;
    const r = await fetch(oembed, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return { valid: false, reason: 'not_found', url: u, error: `SoundCloud không cho nhúng link này (HTTP ${r.status}).` };
    const meta = await r.json();
    const htmlStr = meta.html || '';
    const m = htmlStr.match(/src=["'](https:\/\/w\.soundcloud\.com\/player\/\?[^"']+)["']/i);
    let embedSrc = '';
    if (m) {
      const baseSrc = m[1].replace(/&amp;/g, '&');
      const apiUrl = new URL(baseSrc).searchParams.get('url') || u;
      embedSrc = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(apiUrl)
        + '&color=%23D9532F&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false';
    }
    return {
      valid: Boolean(embedSrc),
      url: u,
      embedSrc,
      title: meta.title || '',
      author: meta.author_name || '',
      thumb: meta.thumbnail_url || '',
    };
  } catch (e) {
    return { valid: false, reason: 'network', url: u, error: `Không kết nối được SoundCloud: ${e.message}` };
  }
}

// ===================== DOCS IN D1 =====================
async function readDocBytes(env, name) {
  const { results } = await env.DB.prepare('SELECT data_b64 FROM docs_chunks WHERE name = ? ORDER BY idx ASC').bind(name).all();
  if (!results || !results.length) return null;
  const parts = results.map((r) => base64ToBytes(r.data_b64));
  const total = parts.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

// ===================== MAIN FETCH HANDLER =====================
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = decodeURIComponent(url.pathname);

    // 1. Auth endpoints (always accessible)
    if (path === '/api/auth-status' && req.method === 'GET') {
      const hasPass = Boolean((env.APP_PASSCODE || '').trim());
      const ok = await isAuthed(req, env);
      return jsonRes({ ok, locked: hasPass && !ok, hasPass, isCloud: true });
    }
    if (path === '/api/auth-login' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const pass = (env.APP_PASSCODE || '').trim();
      if (!pass || String(body.passcode || '').trim() === pass) {
        const cookie = await makeAuthCookie(req, env);
        return jsonRes({ ok: true }, 200, { 'Set-Cookie': cookie });
      }
      return jsonRes({ ok: false, error: 'Sai mật khẩu rồi ông bạn ơi!' }, 401);
    }
    if (path === '/api/auth-logout' && req.method === 'POST') {
      return jsonRes({ ok: true }, 200, { 'Set-Cookie': 'ss_auth=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax' });
    }

    // 2. Protect all /api/* and /docs/* when APP_PASSCODE is configured
    if (path.startsWith('/api/') || path.startsWith('/docs/')) {
      if (!(await isAuthed(req, env))) {
        return jsonRes({ error: 'unauthorized', locked: true }, 401);
      }
    }

    // 3. GET routes
    if (req.method === 'GET') {
      if (path === '/api/bootstrap') {
        const [{ results: kvRows }, { results: docRows }] = await Promise.all([
          env.DB.prepare("SELECT key, value, updated_at FROM kv_store WHERE key NOT LIKE 'exams_%'").all(),
          env.DB.prepare('SELECT name, size, mtime FROM docs_meta ORDER BY name ASC').all(),
        ]);
        const kv = {};
        const syncMeta = { state: 0, notes: 0, diary: 0, alarms: 0, timetable: 0, memory: 0, gym: 0 };
        for (const r of (kvRows || [])) {
          try { kv[r.key] = JSON.parse(r.value); } catch {}
          if (r.key in syncMeta) syncMeta[r.key] = r.updated_at || 0;
        }
        const aiRaw = kv.ai_config || {};
        const effKey = (aiRaw.apiKey || '').trim() || (env.GEMINI_API_KEY || '').trim();
        const masked = effKey.length > 10 ? `${effKey.slice(0, 4)}...${effKey.slice(-4)}` : (effKey ? '***' : '');
        return jsonRes({
          state: kv.state || {},
          notes: kv.notes || { folders: [], notes: [] },
          diary: kv.diary || { entries: {} },
          alarms: kv.alarms || { alarms: [], tracks: [] },
          timetable: kv.timetable || { entries: [], syncedAt: '' },
          gym: kv.gym || null,
          docChats: kv.doc_chats || {},
          memories: Array.isArray(kv.memory) ? kv.memory : DEFAULT_MEMORIES,
          geminiThreads: (kv.gemini_threads && Array.isArray(kv.gemini_threads.threads)) ? kv.gemini_threads.threads : [],
          notifyConfig: kv.notify_config || { provider: 'ntfy', ntfyTopic: 'studystudio-hieusy-h0pyfx', ntfyServer: 'https://ntfy.sh', tgToken: '', tgChatId: '', enabled: true },
          aiConfig: {
            configured: Boolean(effKey),
            provider: aiRaw.provider || 'gemini',
            model: (!aiRaw.model || aiRaw.model === 'gemini-3-flash-preview') ? DEFAULT_MODEL : aiRaw.model,
            baseUrl: (aiRaw.baseUrl || '').trim(),
            maskedKey: masked,
          },
          docs: docRows || [],
          syncMeta,
        });
      }
      if (path === '/api/state') return jsonRes((await kvGet(env, 'state', {})).data);
      if (path === '/api/outbox') return jsonRes({ ops: [] });
      if (path === '/api/memory') {
        const { data } = await kvGet(env, 'memory', DEFAULT_MEMORIES);
        return jsonRes({ memories: Array.isArray(data) ? data : DEFAULT_MEMORIES });
      }
      if (path === '/api/gemini-threads') return jsonRes((await kvGet(env, 'gemini_threads', { threads: [] })).data);
      if (path === '/api/notes') return jsonRes((await kvGet(env, 'notes', { folders: ['Học tập', 'Deadline', 'Cá nhân', 'Ý tưởng'], notes: [] })).data);
      if (path === '/api/diary') return jsonRes((await kvGet(env, 'diary', { entries: {} })).data);
      if (path === '/api/alarms') return jsonRes((await kvGet(env, 'alarms', { alarms: [], tracks: [] })).data);
      if (path === '/api/gym') return jsonRes((await kvGet(env, 'gym', {})).data);
      if (path === '/api/doc-chats') return jsonRes((await kvGet(env, 'doc_chats', {})).data);
      if (path === '/api/timetable') return jsonRes((await kvGet(env, 'timetable', { entries: [], syncedAt: '' })).data);
      if (path === '/api/notify-config') {
        const { data } = await kvGet(env, 'notify_config', {
          provider: 'ntfy', ntfyTopic: 'studystudio-hieusy-h0pyfx', ntfyServer: 'https://ntfy.sh', tgToken: '', tgChatId: '', enabled: true,
        });
        return jsonRes(data);
      }
      if (path === '/api/sync-meta') {
        const { results } = await env.DB.prepare("SELECT key, updated_at FROM kv_store WHERE key NOT LIKE 'exams_%'").all();
        const meta = { state: 0, notes: 0, diary: 0, alarms: 0, timetable: 0, memory: 0, gym: 0 };
        for (const r of (results || [])) if (r.key in meta) meta[r.key] = r.updated_at || 0;
        return jsonRes(meta);
      }
      if (path === '/api/network-info') {
        return jsonRes({
          isCloud: true,
          cloudUrl: url.origin,
          lanUrl: url.origin,
          tailscaleUrl: '',
          port: 443,
        });
      }
      if (path === '/api/ai-config') {
        const cfg = await getAiCfg(env);
        const key = cfg.apiKey || '';
        const masked = key.length > 10 ? `${key.slice(0, 4)}...${key.slice(-4)}` : (key ? '***' : '');
        return jsonRes({
          configured: Boolean(key),
          provider: cfg.provider,
          model: cfg.model,
          baseUrl: cfg.baseUrl,
          maskedKey: masked,
        });
      }
      if (path === '/api/docs') {
        const { results } = await env.DB.prepare('SELECT name, size, mtime FROM docs_meta ORDER BY name ASC').all();
        return jsonRes({ docs: results || [] });
      }
      if (path === '/api/doc-text') {
        const name = safeName(url.searchParams.get('name') || '');
        const row = await env.DB.prepare('SELECT text_content FROM docs_meta WHERE name = ?').bind(name).first();
        if (!row) return jsonRes({ error: 'không tìm thấy file' }, 404);
        return jsonRes({ ok: true, text: row.text_content || '', ext: getExt(name) });
      }
      if (path === '/api/doc-pdf') {
        const name = safeName(url.searchParams.get('name') || '');
        if (getExt(name) !== '.pdf') return jsonRes({ error: 'Cloud chỉ xem trực tiếp PDF (hoặc tải file gốc).' }, 415);
        const bytes = await readDocBytes(env, name);
        if (!bytes) return jsonRes({ error: 'không tìm thấy file' }, 404);
        return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, max-age=3600' } });
      }
      if (path.startsWith('/docs/')) {
        const name = safeName(path.slice('/docs/'.length));
        const meta = await env.DB.prepare('SELECT mime FROM docs_meta WHERE name = ?').bind(name).first();
        const bytes = await readDocBytes(env, name);
        if (!meta || !bytes) return jsonRes({ error: 'not found' }, 404);
        return new Response(bytes, {
          headers: { 'Content-Type': meta.mime || 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' },
        });
      }
      if (path === '/api/exams-meta') {
        const meta = (await kvGet(env, 'exams_meta', { courses: {} })).data || { courses: {} };
        const prog = (await kvGet(env, 'exams_progress', { stats: {}, history: [] })).data || { stats: {}, history: [] };
        return jsonRes({ ok: true, meta, progress: prog });
      }
      if (path === '/api/exams-course') {
        const sid = String(url.searchParams.get('sid') || '').replace(/[^a-z0-9_-]/gi, '');
        if (!sid) return jsonRes({ ok: false, error: 'Thiếu mã môn' }, 400);
        const data = (await kvGet(env, 'exams_' + sid, { docs: [], questions: [] })).data || { docs: [], questions: [] };
        let questions = Array.isArray(data.questions) ? data.questions : [];
        if (data.chunkCount && data.chunkCount > 0) {
          const prefix = `exams_${sid}_p`;
          const { results } = await env.DB.prepare('SELECT key, value FROM kv_store WHERE key LIKE ?').bind(prefix + '%').all();
          const sorted = (results || []).sort((a, b) => {
            const na = parseInt(String(a.key || '').slice(prefix.length), 10) || 0;
            const nb = parseInt(String(b.key || '').slice(prefix.length), 10) || 0;
            return na - nb;
          });
          const parts = [];
          for (const r of sorted) {
            try {
              const arr = JSON.parse(r.value);
              if (Array.isArray(arr)) parts.push(...arr);
            } catch {}
          }
          questions = parts;
        }
        return jsonRes({ ok: true, sid, docs: data.docs || [], questions });
      }
      if (path === '/api/push-public-key') {
        const vapid = await getOrCreateVapidKeys(env);
        const subs = (await kvGet(env, 'push_subs', [])).data || [];
        return jsonRes({ ok: true, publicKey: vapid.publicKey, subCount: Array.isArray(subs) ? subs.length : 0 });
      }
      if (path === '/api/sc-search') {
        try {
          const items = await searchSoundCloud(url.searchParams.get('q') || '', url.searchParams.get('type') || 'tracks');
          return jsonRes({ ok: true, items });
        } catch (e) {
          return jsonRes({ ok: false, items: [], error: e.message });
        }
      }
      if (path === '/api/sc-resolve') {
        return jsonRes(await resolveSoundCloud(url.searchParams.get('url') || ''));
      }
      if (path === '/api/sc-profile-sets') {
        try {
          const items = await fetchScProfileSets(url.searchParams.get('user') || '');
          return jsonRes({ ok: true, items });
        } catch (e) {
          return jsonRes({ ok: false, items: [], error: e.message });
        }
      }
    }

    // 4. POST routes
    if (req.method === 'POST') {
      if (path === '/api/exams-import') {
        const body = await req.json();
        const sid = String(body.sid || '').replace(/[^a-z0-9_-]/gi, '');
        if (!sid) return jsonRes({ ok: false, error: 'Thiếu mã môn (sid)' }, 400);
        const docs = Array.isArray(body.docs) ? body.docs : [];
        const questions = Array.isArray(body.questions) ? body.questions : [];
        const rawPayload = JSON.stringify({ docs, questions, updatedAt: Date.now() });
        if (rawPayload.length > 750000 && questions.length > 0) {
          // Tự động chia nhỏ theo lô 250 câu để không bao giờ vượt quá giới hạn 1MB/row của D1
          const batchSize = 250;
          let chunkCount = 0;
          for (let off = 0; off < questions.length; off += batchSize) {
            await kvSet(env, `exams_${sid}_p${chunkCount}`, questions.slice(off, off + batchSize));
            chunkCount++;
          }
          await kvSet(env, 'exams_' + sid, { docs, chunkCount, updatedAt: Date.now() });
        } else {
          await kvSet(env, 'exams_' + sid, { docs, questions, updatedAt: Date.now() });
        }
        const meta = (await kvGet(env, 'exams_meta', { courses: {} })).data || { courses: {} };
        if (!meta.courses) meta.courses = {};
        const prev = meta.courses[sid] || {};
        meta.courses[sid] = {
          name: String(body.name || prev.name || '').trim(),
          short: String(body.short || prev.short || '').trim(),
          code: String(body.code || prev.code || '').trim(),
          docCount: docs.length,
          questionCount: questions.length,
          docs: docs.map((d) => ({ id: d.id, title: d.title, semester: d.semester || '', exam_type: d.exam_type || '', question_count: d.question_count || 0 })),
          updatedAt: Date.now(),
        };
        await kvSet(env, 'exams_meta', meta);
        return jsonRes({ ok: true, sid, docCount: docs.length, questionCount: questions.length });
      }
      if (path === '/api/exams-progress') {
        const body = await req.json();
        await kvSet(env, 'exams_progress', body || { stats: {}, history: [] });
        return jsonRes({ ok: true });
      }
      if (path === '/api/state') { await kvSet(env, 'state', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/notes') {
        const incoming = await req.json();
        const prevData = (await kvGet(env, 'notes', { notes: [] })).data || { notes: [] };
        const prevById = {};
        for (const pn of (prevData.notes || [])) {
          if (pn && pn.id) prevById[pn.id] = pn;
        }
        if (incoming && Array.isArray(incoming.notes)) {
          for (const n of incoming.notes) {
            if (!n || !n.id) continue;
            const prev = prevById[n.id];
            const rem = String(n.reminderAt || '').trim();
            const prevRem = prev ? String(prev.reminderAt || '').trim() : '';
            if (!rem) {
              n.reminded = false;
              n.remindedStatus = '';
            } else if (rem !== prevRem) {
              n.reminded = false;
              n.remindedStatus = '';
            } else {
              // ONLY server Cron can mark reminded=true after real Web Push delivery!
              n.reminded = Boolean(prev && prev.reminded);
              n.remindedStatus = (prev && prev.remindedStatus) || '';
            }
          }
        }
        await kvSet(env, 'notes', incoming);
        return jsonRes({ ok: true });
      }
      if (path === '/api/diary') { await kvSet(env, 'diary', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/alarms') { await kvSet(env, 'alarms', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/gym') { await kvSet(env, 'gym', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/doc-chats') { await kvSet(env, 'doc_chats', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/timetable') { await kvSet(env, 'timetable', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/gemini-threads') { await kvSet(env, 'gemini_threads', await req.json()); return jsonRes({ ok: true }); }
      if (path === '/api/memory') {
        const body = await req.json();
        let mems = (await kvGet(env, 'memory', DEFAULT_MEMORIES)).data;
        if (!Array.isArray(mems)) mems = [...DEFAULT_MEMORIES];
        if (Array.isArray(body.memories)) {
          mems = body.memories.map((x) => String(x || '').trim()).filter(Boolean);
        } else if (body.add) {
          const f = String(body.add).trim();
          if (f && !mems.some((m) => m.toLowerCase() === f.toLowerCase())) mems.push(f);
        }
        await kvSet(env, 'memory', mems);
        return jsonRes({ ok: true, memories: mems });
      }
      if (path === '/api/notify-config') {
        const body = await req.json();
        const cur = (await kvGet(env, 'notify_config', {})).data;
        const merged = { ...cur, ...body };
        await kvSet(env, 'notify_config', merged);
        return jsonRes({ ok: true, config: merged });
      }
      if (path === '/api/push-subscribe') {
        const body = await req.json().catch(() => ({}));
        const sub = body && body.subscription;
        if (!sub || !sub.endpoint || !sub.keys) return jsonRes({ ok: false, error: 'Subscription không hợp lệ' }, 400);
        const cur = (await kvGet(env, 'push_subs', [])).data;
        const list = Array.isArray(cur) ? cur.filter((x) => x && x.endpoint && x.endpoint !== sub.endpoint) : [];
        list.push({ endpoint: sub.endpoint, keys: sub.keys, ua: String(body.ua || '').slice(0, 80), ts: Date.now() });
        await kvSet(env, 'push_subs', list.slice(-8));
        return jsonRes({ ok: true, subCount: list.length });
      }
      if (path === '/api/note-push-action') {
        const body = await req.json().catch(() => ({}));
        const act = String(body.action || '');
        const noteId = String(body.noteId || '');
        if (!noteId) return jsonRes({ ok: false });
        const notesData = (await kvGet(env, 'notes', { notes: [] })).data || { notes: [] };
        if (!Array.isArray(notesData.notes)) return jsonRes({ ok: false });
        if (act === 'done') {
          notesData.notes = notesData.notes.filter((n) => n && n.id !== noteId);
          await kvSet(env, 'notes', notesData);
          return jsonRes({ ok: true, action: 'done' });
        }
        if (act === 'snooze') {
          const target = notesData.notes.find((n) => n && n.id === noteId);
          if (target) {
            const vn = new Date(Date.now() + 7 * 3600 * 1000 + 15 * 60000);
            const pad = (n) => String(n).padStart(2, '0');
            target.reminderAt = `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}T${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
            target.reminded = false;
            target.updatedAt = Date.now();
            await kvSet(env, 'notes', notesData);
          }
          return jsonRes({ ok: true, action: 'snooze' });
        }
        return jsonRes({ ok: false });
      }
      if (path === '/api/notify-test') {
        const body = await req.json().catch(() => ({}));
        const [ok, info] = await sendNativeWebPushAll(
          env,
          body.title || 'Nhắc nhở',
          body.message || 'Test thông báo trực tiếp từ Study Studio (không cần ntfy)!',
          body.noteId || ''
        );
        return jsonRes({ ok, info });
      }
      if (path === '/api/ai-config') {
        const body = await req.json();
        const cur = (await kvGet(env, 'ai_config', {})).data;
        const next = {
          provider: body.provider || cur.provider || 'gemini',
          model: (body.model || '').trim() || cur.model || DEFAULT_MODEL,
          baseUrl: (body.baseUrl || '').trim(),
          apiKey: body.clearKey ? '' : ((body.apiKey || '').trim() || cur.apiKey || ''),
        };
        await kvSet(env, 'ai_config', next);
        const eff = await getAiCfg(env);
        return jsonRes({ ok: true, configured: Boolean(eff.apiKey), provider: eff.provider, model: eff.model });
      }
      if (path === '/api/ai-classify-session') {
        const cfg = await getAiCfg(env);
        if (!cfg.apiKey) return jsonRes({ ok: false, error: 'Chưa có Gemini API Key.' });
        try {
          const body = await req.json();
          const note = String(body.note || '').trim();
          const totalMin = Math.max(1, Number(body.minutes) || 25);
          const catalog = String(body.catalog || '').slice(0, 4000);
          const sys =
            'Bạn là Edward — bộ phân loại phiên học siêu nhanh của Study Studio.\n'
            + 'Dựa vào mô tả phiên học của Hiếu Sỹ, hãy xác định anh ấy đã học những môn nào (trong 6 id: signal, lsd, vldc, algo, ca, oop) và chủ đề gần nhất (nếu khớp).\n'
            + 'Nếu mô tả nhắc tới NHIỀU môn trong cùng 1 phiên, hãy chia hợp lý tổng số phút cho từng môn sao cho tổng minutes = ' + totalMin + '.\n'
            + 'CHỈ trả về ĐÚNG 1 khối JSON hợp lệ (không markdown, không giải thích thừa) theo mẫu:\n'
            + '{"splits":[{"subject":"signal","topicId":"signal-1","topicName":"Ch.3 Biến đổi Z","minutes":' + totalMin + ',"note":"tóm tắt ngắn"}],"comment":"1 câu khen ngắn gọn thân thiện kiểu bạn thân"}';
          const userMsg = `Tổng thời gian: ${totalMin} phút.\nMô tả của Hiếu Sỹ: "${note}"\nDanh sách môn & chủ đề hiện có:\n${catalog}`;
          const [raw] = await callGeminiWithFallback(env, cfg, sys, [], userMsg);
          const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
          const m = cleaned.match(/\{[\s\S]*\}/);
          const parsed = JSON.parse(m ? m[0] : cleaned);
          return jsonRes({ ok: true, splits: parsed.splits || [], comment: parsed.comment || '' });
        } catch (e) {
          return jsonRes({ ok: false, error: e.message });
        }
      }
      if (path === '/api/ai-chat') {
        const cfg = await getAiCfg(env);
        if (!cfg.apiKey) return jsonRes({ ok: false, configured: false });
        try {
          const body = await req.json();
          const msg = String(body.message || '').trim();
          const mems = (await kvGet(env, 'memory', DEFAULT_MEMORIES)).data;
          const snippets = await searchDocsSnippets(env, msg);
          const sysPrompt = buildSystemPrompt(body.stateSummary || '', snippets, mems);
          const [reply, usedModel] = await callGeminiWithFallback(env, cfg, sysPrompt, body.history || [], msg);
          return jsonRes({ ok: true, configured: true, reply, provider: 'gemini', model: usedModel });
        } catch (e) {
          return jsonRes({ ok: false, configured: true, error: `Không gọi được Edward: ${e.message}` });
        }
      }
      if (path === '/api/ai-quick') {
        const cfg = await getAiCfg(env);
        if (!cfg.apiKey) return jsonRes({ ok: false, configured: false });
        try {
          const body = await req.json();
          const mems = body.useMemory === false ? [] : (await kvGet(env, 'memory', DEFAULT_MEMORIES)).data;
          const quickPrompt =
            'Bạn tên là Edward (chạy trên nền Gemini 3 Flash) ở chế độ trò chuyện nhanh trong Study Studio.\n'
            + formatMemoriesBlock(mems)
            + '- Trả lời thông minh, sắc bén, tự nhiên (có Google Search cho thông tin mới nhất).\n'
            + '- Chia nhỏ ý gọn gàng, thân thiện, dùng LaTeX chuẩn cho toán học.\n'
            + '- KHÔNG sinh khối ```action``` trừ khi người dùng chủ động bảo ghi nhớ.';
          const [reply, usedModel] = await callGeminiWithFallback(env, cfg, quickPrompt, body.history || [], String(body.message || '').trim());
          return jsonRes({ ok: true, configured: true, reply, provider: 'gemini', model: usedModel });
        } catch (e) {
          return jsonRes({ ok: false, configured: true, error: `Không gọi được Gemini: ${e.message}` });
        }
      }
      if (path === '/api/ai-doc-chat') {
        const cfg = await getAiCfg(env);
        if (!cfg.apiKey) return jsonRes({ ok: false, configured: false, error: 'Chưa kích hoạt Gemini API Key.' });
        try {
          const body = await req.json();
          const name = safeName(body.doc || '');
          const meta = await env.DB.prepare('SELECT mime, text_content, size FROM docs_meta WHERE name = ?').bind(name).first();
          if (!meta) return jsonRes({ ok: false, error: 'Không tìm thấy tài liệu.' });
          const mems = (await kvGet(env, 'memory', DEFAULT_MEMORIES)).data;
          const sysPrompt =
            'Bạn tên là Edward — trợ lý & gia sư AI chuyên đọc tài liệu học tập cho Hiếu Sỹ trong Study Studio.\n'
            + formatMemoriesBlock(mems)
            + `Tài liệu đang mở đọc: ${name}\n`
            + '- Trả lời bám sát tài liệu, chia nhỏ ý ngắn gọn, công thức toán dùng LaTeX chuẩn (`$...$` và `$$...$$`).';
          const ext = getExt(name);
          const docParts = [];
          if (['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) && meta.size <= 14 * 1024 * 1024) {
            const bytes = await readDocBytes(env, name);
            docParts.push({ inlineData: { mimeType: meta.mime || 'application/pdf', data: bytesToBase64(bytes) } });
          } else {
            docParts.push({ text: `[NỘI DUNG FILE ${name}]\n${String(meta.text_content || '').slice(0, 45000)}` });
          }
          const contents = [
            { role: 'user', parts: [...docParts, { text: 'Đây là tài liệu tôi đang mở đọc. Hãy bám sát nội dung này.' }] },
            { role: 'model', parts: [{ text: `Edward đã đọc xong file ${name}. Ông muốn tóm tắt hay giải thích phần nào cứ hỏi nhé!` }] },
          ];
          for (const h of (body.history || []).slice(-10)) {
            const t = String(h.text || '').trim();
            if (t) contents.push({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: t }] });
          }
          contents.push({ role: 'user', parts: [{ text: String(body.message || '').trim() }] });
          const candidates = [cfg.model || DEFAULT_MODEL, ...FALLBACK_MODELS];
          let lastErr = null;
          for (const m of candidates) {
            try {
              const reply = await callGeminiOnce(env, cfg.apiKey, m, sysPrompt, contents, false);
              return jsonRes({ ok: true, reply, model: m });
            } catch (e) { lastErr = e; }
          }
          throw lastErr;
        } catch (e) {
          return jsonRes({ ok: false, error: `Không đọc được file bằng Edward: ${e.message}` });
        }
      }
      if (path === '/api/upload-chunk') {
        const origName = safeName(url.searchParams.get('name') || 'file');
        const idx = Math.max(0, parseInt(url.searchParams.get('idx') || '0', 10) || 0);
        const total = Math.max(1, parseInt(url.searchParams.get('total') || '1', 10) || 1);
        const totalSize = Math.max(0, parseInt(url.searchParams.get('size') || '0', 10) || 0);
        if (totalSize > MAX_DOC_BYTES) {
          return jsonRes({ ok: false, error: 'File vượt quá giới hạn 50MB.' }, 413);
        }
        const buf = new Uint8Array(await req.arrayBuffer());
        const ext = getExt(origName);
        const mime = MIME[ext] || 'application/octet-stream';
        if (idx === 0) {
          await env.DB.prepare('DELETE FROM docs_chunks WHERE name = ?').bind(origName).run();
        }
        await env.DB.prepare('INSERT INTO docs_chunks (name, idx, data_b64) VALUES (?, ?, ?)').bind(origName, idx, bytesToBase64(buf)).run();
        if (idx >= total - 1) {
          let textContent = '';
          if (idx === 0 && ['.md', '.txt', '.cpp', '.c', '.h', '.java', '.py', '.json'].includes(ext)) {
            textContent = new TextDecoder('utf-8', { fatal: false }).decode(buf.subarray(0, 120000));
          }
          const now = Date.now();
          await env.DB.prepare(
            'INSERT INTO docs_meta (name, size, mime, mtime, text_content) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET size=excluded.size, mime=excluded.mime, mtime=excluded.mtime, text_content=excluded.text_content'
          ).bind(origName, totalSize || buf.length, mime, now, textContent).run();
        }
        return jsonRes({ ok: true, name: origName, idx, total, done: idx >= total - 1 });
      }
      if (path === '/api/upload') {
        const origName = safeName(url.searchParams.get('name') || 'file');
        const buf = new Uint8Array(await req.arrayBuffer());
        if (buf.length > MAX_DOC_BYTES) {
          return jsonRes({ ok: false, error: 'File vượt quá giới hạn 50MB trên Cloud.' }, 413);
        }
        const ext = getExt(origName);
        const mime = MIME[ext] || 'application/octet-stream';
        let textContent = '';
        if (['.md', '.txt', '.cpp', '.c', '.h', '.java', '.py', '.json'].includes(ext)) {
          textContent = new TextDecoder('utf-8', { fatal: false }).decode(buf.subarray(0, 120000));
        }
        const now = Date.now();
        await env.DB.prepare('DELETE FROM docs_chunks WHERE name = ?').bind(origName).run();
        await env.DB.prepare(
          'INSERT INTO docs_meta (name, size, mime, mtime, text_content) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET size=excluded.size, mime=excluded.mime, mtime=excluded.mtime, text_content=excluded.text_content'
        ).bind(origName, buf.length, mime, now, textContent).run();
        let idx = 0;
        for (let off = 0; off < buf.length; off += CHUNK_BYTES) {
          const slice = buf.subarray(off, Math.min(off + CHUNK_BYTES, buf.length));
          await env.DB.prepare('INSERT INTO docs_chunks (name, idx, data_b64) VALUES (?, ?, ?)').bind(origName, idx++, bytesToBase64(slice)).run();
        }
        return jsonRes({ ok: true, name: origName, size: buf.length });
      }
      if (path === '/api/delete-doc') {
        const name = safeName(url.searchParams.get('name') || '');
        await env.DB.prepare('DELETE FROM docs_chunks WHERE name = ?').bind(name).run();
        await env.DB.prepare('DELETE FROM docs_meta WHERE name = ?').bind(name).run();
        return jsonRes({ ok: true });
      }
    }

    // 5. Static frontend assets (with cacheable favicons for Chrome & Android!)
    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(req);
      if (path.includes('favicon') || path.includes('icon-') || path.includes('apple-touch-icon')) {
        const hdrs = new Headers(res.headers);
        hdrs.set('Cache-Control', 'public, max-age=604800');
        return new Response(res.body, { status: res.status, headers: hdrs });
      }
      return res;
    }
    return new Response('Not found', { status: 404 });
  },

  // 24/7 Phone Reminder Cron (runs EVERY 1 MINUTE even when laptop is completely OFF!)
  async scheduled(event, env) {
    try {
      const notesData = (await kvGet(env, 'notes', { notes: [] })).data;
      if (!notesData || !Array.isArray(notesData.notes)) return;

      // Vietnam time (UTC+7) + 15s grace so a Cron tick at :59.8s hits the exact minute instead of waiting +1 min!
      const vn = new Date(Date.now() + 7 * 3600 * 1000 + 15000);
      const pad = (n) => String(n).padStart(2, '0');
      const nowStr = `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}T${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
      let changed = false;
      for (const note of notesData.notes) {
        if (note.deleted) continue;
        const rem = String(note.reminderAt || '').trim();
        if (rem && !note.reminded && rem <= nowStr) {
          const [ok, info] = await sendNativeWebPushAll(env, 'Nhắc nhở', (note.title || 'Nhiệm vụ Study Studio'), note.id);
          note.reminded = true;
          note.remindedStatus = ok ? info : ('Lỗi: ' + info);
          changed = true;
        }
      }
      if (changed) await kvSet(env, 'notes', notesData);
    } catch {}
  },
};
