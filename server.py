#!/usr/bin/env python3
"""Study Studio - server cục bộ (chỉ dùng thư viện chuẩn của Python).

Chạy:  python server.py   rồi mở  http://localhost:8765
- Phục vụ giao diện (index.html, css, js)
- Lưu tiến độ vào data/state.json & Trí nhớ cá nhân vào data/memory.json
- Nhận file tài liệu upload vào docs/ (mini RAG tự đọc .md/.txt)
- Tích hợp Gemini 3 Flash (tự động fallback nếu quá tải) + Google Search Grounding
- Tìm kiếm nhạc & giải mã link SoundCloud trực tiếp
"""
import base64
import html as html_lib
import json
import os
import random
import re
import socket
import string
import subprocess
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(ROOT, "docs")
DATA = os.path.join(ROOT, "data")
STATE = os.path.join(DATA, "state.json")
OUTBOX = os.path.join(DATA, "outbox.json")
AI_CFG = os.path.join(DATA, "ai_config.json")
MEMORY_FILE = os.path.join(DATA, "memory.json")
THREADS_FILE = os.path.join(DATA, "gemini_threads.json")
NOTES_FILE = os.path.join(DATA, "notes.json")
DIARY_FILE = os.path.join(DATA, "diary.json")
NOTIFY_FILE = os.path.join(DATA, "notify_config.json")
TIMETABLE_FILE = os.path.join(DATA, "timetable.json")
PDF_CACHE = os.path.join(DATA, "pdf_cache")
PORT = int(os.environ.get("PORT", "8765"))
MAX_UPLOAD = 200 * 1024 * 1024

DEFAULT_MODEL = "gemini-3-flash-preview"
FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]

DEFAULT_MEMORIES = [
    "Tên trợ lý AI: Edward — người anh em, trợ lý ôn thi và tâm sự thân thiết của Hiếu Sỹ trong Study Studio.",
    "Tên người dùng: Hiếu Sỹ, sinh viên Trường CNTT&TT – Đại học Bách Khoa Hà Nội (HUST).",
    "Phong cách giao tiếp ưa thích: thân thiện, gần gũi như anh em cùng học; chia nhỏ ý bằng gạch đầu dòng ngắn gọn, KHÔNG viết đoạn văn dài dòng.",
    "Khi giải thích kiến thức khó hoặc bài giảng: luôn kết hợp ví dụ trực quan dễ tưởng tượng + bản chất học thuật chuẩn xác.",
    "Mục tiêu kì thi cuối kì (11/12 → 22/01): chuẩn bị sớm hơn 1 tháng để học đều 7–8 tiếng/ngày (ngày nghỉ nhiều hơn), tránh ôn dồn 2 tuần cuối kiệt sức.",
    "6 môn thi & thực lực hiện tại: (1) Signal Processing IT4172 (GK 21/12 hết Ch.5, đang lấy gốc từ Ch.3; CK 20/01); (2) Lịch sử Đảng (GK 9, aim 10, thi 07/01, thuộc 10 câu x 1 trang A4); (3) Vật lí đại cương 2 (GK 9–9.5, thi 07/01, tự luận 1 câu LT 3 ý + 1 câu BT 3 ý); (4) Thuật toán ứng dụng (GK 7, aim 8–9, thi 08/01, cần code nhiều); (5) Computer Architecture (GK 34/40, aim A >=8.5, thi 11/01, hay dính câu lý thuyết lạ trong slide); (6) OOP (GK project 9 nhưng mất gốc lý thuyết/UML/code, thi 22/01).",
    "Gu âm nhạc lúc học: US-UK (Avicii...), Indie/Rap chill Việt trên SoundCloud (playlist 'us uk uhieu by Hiếu Sỹ')."
]

STATIC = {
    "/": "index.html",
    "/index.html": "index.html",
    "/style.css": "style.css",
    "/logic.js": "logic.js",
    "/app.js": "app.js",
    "/bg.jpg": "bg.jpg",
    "/favicon.ico": "favicon.ico",
    "/favicon.png": "favicon.png",
    "/favicon-32x32.png": "favicon-32x32.png",
    "/favicon-16x16.png": "favicon-16x16.png",
    "/apple-touch-icon.png": "apple-touch-icon.png",
    "/icon-192.png": "icon-192.png",
    "/icon-512.png": "icon-512.png",
    "/manifest.json": "manifest.json",
    "/sw.js": "sw.js",
}
MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".md": "text/plain; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".cpp": "text/plain; charset=utf-8",
    ".c": "text/plain; charset=utf-8",
    ".h": "text/plain; charset=utf-8",
    ".java": "text/plain; charset=utf-8",
    ".py": "text/plain; charset=utf-8",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
}


def safe_name(name: str) -> str:
    name = os.path.basename(name.replace("\\", "/"))
    name = re.sub(r'[<>:"|?*\x00-\x1f]', "_", name).strip(" .")
    return name or "file"


def load_notify_cfg() -> dict:
    if os.path.exists(NOTIFY_FILE):
        try:
            with open(NOTIFY_FILE, "r", encoding="utf-8") as f:
                d = json.load(f)
                if isinstance(d, dict) and d.get("ntfyTopic"):
                    return d
        except Exception:
            pass
    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=6))
    cfg = {
        "provider": "ntfy",
        "ntfyTopic": f"studystudio-hieusy-{suffix}",
        "ntfyServer": "https://ntfy.sh",
        "tgToken": "",
        "tgChatId": "",
        "enabled": True,
    }
    os.makedirs(DATA, exist_ok=True)
    with open(NOTIFY_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    return cfg


def save_notify_cfg(cfg: dict):
    os.makedirs(DATA, exist_ok=True)
    with open(NOTIFY_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)


def send_phone_push(title: str, body: str, cfg: dict = None) -> tuple:
    cfg = cfg or load_notify_cfg()
    prov = (cfg.get("provider") or "ntfy").lower()
    clean_body = re.sub(r"<[^>]+>", " ", body or "").strip()
    clean_body = re.sub(r"\s+", " ", clean_body)[:500] or "Đã tới giờ nhắc nhở từ Study Studio!"
    clean_title = (title or "Nhắc nhở Study Studio").strip()[:120]

    if prov == "telegram":
        token = (cfg.get("tgToken") or "").strip()
        chat_id = (cfg.get("tgChatId") or "").strip()
        if not token or not chat_id:
            return False, "Chưa nhập Telegram Bot Token hoặc Chat ID."
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        payload = {"chat_id": chat_id, "text": f"🔔 {clean_title}\n\n{clean_body}"}
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status == 200, "Đã gửi qua Telegram!"

    # Default: ntfy.sh (miễn phí, hỗ trợ iOS & Android trong 20 giây)
    topic = (cfg.get("ntfyTopic") or "").strip()
    server = (cfg.get("ntfyServer") or "https://ntfy.sh").strip().rstrip("/")
    if not topic:
        return False, "Chưa có tên kênh ntfy."
    url = f"{server}/{urllib.parse.quote(topic, safe='')}"
    payload = {
        "topic": topic,
        "title": clean_title,
        "message": clean_body,
        "priority": 4,
        "tags": ["bell", "books"],
    }
    req = urllib.request.Request(
        server,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return resp.status == 200, f"Đã gửi tới kênh ntfy: {topic}"


def load_timetable() -> dict:
    if os.path.exists(TIMETABLE_FILE):
        try:
            with open(TIMETABLE_FILE, "r", encoding="utf-8") as f:
                d = json.load(f)
                if isinstance(d, dict):
                    return d
        except Exception:
            pass
    # Dữ liệu mẫu bước đầu từ ảnh eHUST (T6 11/12) — sẽ tự cập nhật full khi đồng bộ eHUST
    default_tt = {
        "entries": [
            {
                "id": "tt-1",
                "classId": "768192",
                "code": "IT3170E",
                "name": "Applied Algorithms",
                "dow": 5,
                "start": "15:00",
                "end": "17:30",
                "room": "B1-209",
                "lecturer": "Nguyễn Minh Huyền",
                "dates": ["2026-12-11", "2026-12-18", "2026-12-25"]
            }
        ],
        "syncedAt": ""
    }
    os.makedirs(DATA, exist_ok=True)
    with open(TIMETABLE_FILE, "w", encoding="utf-8") as f:
        json.dump(default_tt, f, ensure_ascii=False, indent=2)
    return default_tt


def save_timetable(data: dict):
    os.makedirs(DATA, exist_ok=True)
    tmp = TIMETABLE_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, TIMETABLE_FILE)


def load_notes_data() -> dict:
    if os.path.exists(NOTES_FILE):
        try:
            with open(NOTES_FILE, "r", encoding="utf-8") as f:
                d = json.load(f)
                if isinstance(d, dict) and isinstance(d.get("notes"), list):
                    return d
        except Exception:
            pass
    now_ms = int(time.time() * 1000)
    default_data = {
        "folders": ["Học tập", "Deadline", "Cá nhân", "Ý tưởng"],
        "notes": [
            {
                "id": "note-welcome",
                "title": "Ghi chú & Nhắc nhở kì thi cuối kì",
                "html": "<ul><li>Ghi nhanh công thức, ý tưởng, deadline hoặc checklist việc cần làm bất cứ lúc nào.</li><li>Bấm nút <b>Nhắc nhở ĐT</b> ở góc trên để hẹn giờ báo rung thẳng về điện thoại qua app <b>ntfy</b> (miễn phí trên iPhone &amp; Android).</li><li>Thử bôi đen chữ rồi bấm nút <b>Màu đỏ</b> trên thanh công cụ để làm nổi bật ý quan trọng!</li></ul>",
                "folder": "Học tập",
                "fav": True,
                "deleted": False,
                "reminderAt": "",
                "reminded": False,
                "updatedAt": now_ms,
            }
        ],
    }
    os.makedirs(DATA, exist_ok=True)
    with open(NOTES_FILE, "w", encoding="utf-8") as f:
        json.dump(default_data, f, ensure_ascii=False, indent=2)
    return default_data


def save_notes_data(data: dict):
    os.makedirs(DATA, exist_ok=True)
    tmp = NOTES_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, NOTES_FILE)


def load_diary_data() -> dict:
    if os.path.exists(DIARY_FILE):
        try:
            with open(DIARY_FILE, "r", encoding="utf-8") as f:
                d = json.load(f)
                if isinstance(d, dict) and isinstance(d.get("entries"), dict):
                    return d
        except Exception:
            pass
    return {"entries": {}}


def save_diary_data(data: dict):
    os.makedirs(DATA, exist_ok=True)
    tmp = DIARY_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, DIARY_FILE)


def file_mtime_ms(fp: str) -> int:
    try:
        return int(os.stat(fp).st_mtime * 1000) if os.path.exists(fp) else 0
    except Exception:
        return 0


def get_network_info() -> dict:
    lan_ips = []
    tailscale_ips = []
    try:
        # Primary outbound LAN IP
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            ip0 = s.getsockname()[0]
            if ip0 and not ip0.startswith("127."):
                if ip0.startswith("100."):
                    tailscale_ips.append(ip0)
                else:
                    lan_ips.append(ip0)
        finally:
            s.close()
    except Exception:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not ip or ip.startswith("127.") or ip.startswith("169.254."):
                continue
            if ip.startswith("100."):
                if ip not in tailscale_ips:
                    tailscale_ips.append(ip)
            else:
                if ip not in lan_ips:
                    lan_ips.append(ip)
    except Exception:
        pass
    # Fallback parse ipconfig on Windows to catch Wi-Fi & Tailscale adapters reliably
    if os.name == "nt":
        try:
            out = subprocess.check_output(["ipconfig"], text=True, errors="ignore", timeout=3)
            for m in re.findall(r"IPv4[^:]*:\s*(\d+\.\d+\.\d+\.\d+)", out):
                if m.startswith("127.") or m.startswith("169.254."):
                    continue
                if m.startswith("100."):
                    if m not in tailscale_ips:
                        tailscale_ips.append(m)
                else:
                    if m not in lan_ips:
                        lan_ips.append(m)
        except Exception:
            pass
    return {
        "port": PORT,
        "hostname": socket.gethostname(),
        "lanIps": lan_ips,
        "tailscaleIps": tailscale_ips,
        "lanUrl": f"http://{lan_ips[0]}:{PORT}" if lan_ips else f"http://localhost:{PORT}",
        "tailscaleUrl": f"http://{tailscale_ips[0]}:{PORT}" if tailscale_ips else "",
    }


def reminder_daemon_loop():
    """Luồng chạy nền kiểm tra lịch nhắc nhở mỗi 15 giây và bắn push về điện thoại."""
    while True:
        try:
            time.sleep(15)
            cfg = load_notify_cfg()
            if not cfg.get("enabled", True):
                continue
            data = load_notes_data()
            now_str = datetime.now().strftime("%Y-%m-%dT%H:%M")
            changed = False
            for note in data.get("notes", []):
                if note.get("deleted"):
                    continue
                rem = (note.get("reminderAt") or "").strip()
                if rem and not note.get("reminded") and rem <= now_str:
                    ok, msg = send_phone_push(note.get("title") or "Nhắc nhở Study Studio", note.get("html") or "", cfg)
                    note["reminded"] = True
                    note["remindedStatus"] = msg if ok else "Lỗi gửi"
                    changed = True
            if changed:
                save_notes_data(data)
        except Exception as e:
            sys.stderr.write(f"[reminder] {e}\n")


_CONVERT_LOCK = threading.Lock()


def ensure_office_pdf(fp: str, name: str) -> str:
    """Chuyển đổi .docx/.doc/.pptx/.ppt sang PDF giữ nguyên 100% định dạng gốc bằng Microsoft Office."""
    ext = os.path.splitext(name)[1].lower()
    if ext == ".pdf":
        return fp
    if ext not in (".docx", ".doc", ".pptx", ".ppt"):
        return ""
    os.makedirs(PDF_CACHE, exist_ok=True)
    mtime = int(os.path.getmtime(fp))
    safe_base = re.sub(r"[^a-zA-Z0-9._-]", "_", name)
    out_pdf = os.path.join(PDF_CACHE, f"{safe_base}.{mtime}.pdf")
    if os.path.isfile(out_pdf) and os.path.getsize(out_pdf) > 0:
        return out_pdf

    with _CONVERT_LOCK:
        if os.path.isfile(out_pdf) and os.path.getsize(out_pdf) > 0:
            return out_pdf
        src_abs = os.path.abspath(fp).replace("'", "''")
        dst_abs = os.path.abspath(out_pdf).replace("'", "''")
        if ext in (".docx", ".doc"):
            ps = (
                "$w = New-Object -ComObject Word.Application; "
                "$w.Visible = $false; $w.DisplayAlerts = 0; "
                f"try {{ $d = $w.Documents.Open('{src_abs}', $false, $true); "
                f"$d.ExportAsFixedFormat('{dst_abs}', 17); $d.Close($false) }} "
                "finally { $w.Quit() }"
            )
        else:
            ps = (
                "$p = New-Object -ComObject PowerPoint.Application; "
                f"try {{ $pr = $p.Presentations.Open('{src_abs}', $true, $false, $false); "
                f"$pr.SaveAs('{dst_abs}', 32); $pr.Close() }} "
                "finally { $p.Quit() }"
            )
        try:
            subprocess.run(
                ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                timeout=45,
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except Exception:
            return ""
    return out_pdf if (os.path.isfile(out_pdf) and os.path.getsize(out_pdf) > 0) else ""


def extract_docx_text(fp: str) -> str:
    """Đọc toàn bộ văn bản và bảng từ file .docx bằng thư viện chuẩn Python (không cần pip)."""
    try:
        with zipfile.ZipFile(fp, "r") as z:
            xml_bytes = z.read("word/document.xml")
        root = ET.fromstring(xml_bytes)
        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paras = []
        for p in root.findall(".//w:p", ns):
            texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
            line = "".join(texts).strip()
            if line:
                paras.append(line)
        return "\n\n".join(paras)
    except Exception as e:
        return f"(Không trích xuất được nội dung .docx: {e})"


def call_gemini_with_doc(cfg: dict, fp: str, fname: str, history: list, user_msg: str, memories: list):
    """Gọi Gemini 3 Flash đọc TRỰC TIẾP file PDF / ảnh / .docx / .md / code."""
    api_key = (cfg.get("apiKey") or "").strip()
    primary = cfg.get("model") or DEFAULT_MODEL
    ext = os.path.splitext(fname)[1].lower()
    sys_prompt = (
        "Bạn tên là Edward — trợ lý & gia sư AI thân thiết chuyên đọc tài liệu học tập cho Hiếu Sỹ trong Study Studio.\n"
        + format_memories_block(memories)
        + f"Tài liệu người dùng đang mở đọc: {fname}\n"
        "- Trả lời chính xác bám sát nội dung tài liệu, chia nhỏ ý bằng gạch đầu dòng ngắn gọn.\n"
        "- Khi giải thích công thức toán/kỹ thuật: viết LaTeX chuẩn (`$...$` cho inline, `$$...$$` cho công thức đứng riêng) kèm ví dụ dễ hiểu.\n"
        "- Nếu câu hỏi nằm ngoài tài liệu, hãy nói rõ rồi bổ sung kiến thức chuẩn."
    )

    doc_parts = []
    if ext == ".pdf" and os.path.getsize(fp) <= 18 * 1024 * 1024:
        with open(fp, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        doc_parts.append({"inlineData": {"mimeType": "application/pdf", "data": b64}})
    elif ext in (".png", ".jpg", ".jpeg", ".webp", ".gif") and os.path.getsize(fp) <= 15 * 1024 * 1024:
        mime_map = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif"}
        with open(fp, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        doc_parts.append({"inlineData": {"mimeType": mime_map.get(ext, "image/png"), "data": b64}})
    elif ext == ".docx":
        txt = extract_docx_text(fp)[:45000]
        doc_parts.append({"text": f"[NỘI DUNG FILE {fname}]\n{txt}"})
    else:
        with open(fp, "r", encoding="utf-8", errors="ignore") as f:
            txt = f.read()[:45000]
        doc_parts.append({"text": f"[NỘI DUNG FILE {fname}]\n{txt}"})

    contents = [{"role": "user", "parts": doc_parts + [{"text": "Đây là tài liệu tôi đang mở đọc. Hãy bám sát nội dung này để hỗ trợ tôi."}]},
                {"role": "model", "parts": [{"text": f"Mình đã đọc xong file {fname}. Bạn muốn mình tóm tắt, giải thích đoạn nào hay tạo câu hỏi ôn tập cứ hỏi nhé!"}]}]
    for h in (history or [])[-12:]:
        t = (h.get("text") or "").strip()
        if t:
            contents.append({"role": "user" if h.get("role") == "user" else "model", "parts": [{"text": t}]})
    contents.append({"role": "user", "parts": [{"text": user_msg}]})

    candidates = [primary] + [m for m in FALLBACK_MODELS if m != primary]
    last_err = None
    for m in candidates:
        try:
            return call_gemini_once(api_key, m, sys_prompt, contents, use_search=False), m
        except urllib.error.HTTPError as e:
            last_err = e
            if e.code in (404, 429, 500, 503):
                continue
            raise
        except Exception as e:
            last_err = e
            continue
    if last_err:
        raise last_err
    raise RuntimeError("Không gọi được Gemini đọc tài liệu.")


def load_memories() -> list:
    if os.path.exists(MEMORY_FILE):
        try:
            with open(MEMORY_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
        except Exception:
            pass
    os.makedirs(DATA, exist_ok=True)
    with open(MEMORY_FILE, "w", encoding="utf-8") as f:
        json.dump(DEFAULT_MEMORIES, f, ensure_ascii=False, indent=2)
    return list(DEFAULT_MEMORIES)


def save_memories(items: list):
    os.makedirs(DATA, exist_ok=True)
    clean = [str(x).strip() for x in items if str(x).strip()]
    with open(MEMORY_FILE, "w", encoding="utf-8") as f:
        json.dump(clean, f, ensure_ascii=False, indent=2)


def add_memory_fact(fact: str):
    fact = fact.strip()
    if not fact:
        return
    mems = load_memories()
    if not any(m.lower() == fact.lower() for m in mems):
        mems.append(fact)
        save_memories(mems)


def load_ai_cfg():
    cfg = {"provider": "gemini", "apiKey": "", "model": DEFAULT_MODEL, "baseUrl": ""}
    if os.path.exists(AI_CFG):
        try:
            with open(AI_CFG, "r", encoding="utf-8") as f:
                cfg.update(json.load(f))
        except Exception:
            pass
    if not cfg.get("model") or cfg.get("model") == "gemini-2.5-flash":
        cfg["model"] = DEFAULT_MODEL
    if not cfg.get("apiKey"):
        if cfg.get("provider") == "gemini" and (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")):
            cfg["apiKey"] = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        elif cfg.get("provider") == "openai" and os.environ.get("OPENAI_API_KEY"):
            cfg["apiKey"] = os.environ.get("OPENAI_API_KEY")
        elif cfg.get("provider") == "groq" and os.environ.get("GROQ_API_KEY"):
            cfg["apiKey"] = os.environ.get("GROQ_API_KEY")
    return cfg


def is_ai_ready(cfg):
    prov = cfg.get("provider") or "gemini"
    if prov == "ollama":
        return bool(cfg.get("model"))
    return bool((cfg.get("apiKey") or "").strip())


def search_docs_snippets(query: str, max_chars: int = 4000) -> str:
    """Mini RAG cục bộ: tìm đoạn liên quan trong các file .md/.txt ở thư mục docs/."""
    if not os.path.isdir(DOCS):
        return ""
    tokens = [w for w in re.split(r"[^0-9a-zA-ZÀ-ỹ]+", query.lower()) if len(w) >= 3]
    if not tokens:
        return ""
    scored = []
    for fname in sorted(os.listdir(DOCS)):
        if not fname.lower().endswith((".md", ".txt")):
            continue
        fp = os.path.join(DOCS, fname)
        try:
            with open(fp, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
        except Exception:
            continue
        chunks = re.split(r"\n(?=#{1,3}\s)", text)
        for ch in chunks:
            low = ch.lower()
            sc = sum(low.count(t) for t in tokens)
            if sc > 0:
                scored.append((sc, fname, ch.strip()[:1100]))
    scored.sort(key=lambda x: x[0], reverse=True)
    out = []
    used = 0
    for _, fname, snippet in scored[:4]:
        block = f"[Tài liệu: {fname}]\n{snippet}"
        if used + len(block) > max_chars:
            break
        out.append(block)
        used += len(block)
    return "\n\n".join(out)


def format_memories_block(memories: list) -> str:
    if not memories:
        return ""
    return "TRÍ NHỚ CÁ NHÂN VỀ NGƯỜI DÙNG (Personal Intelligence — luôn áp dụng tự nhiên, không cần nhắc lại kiểu robot):\n" + "\n".join(
        f"- {m}" for m in memories
    ) + "\n\n"


def build_system_prompt(state_summary: str, doc_snippets: str, memories: list) -> str:
    prompt = (
        "Bạn tên là Edward — trợ lý AI thông minh, sắc bén, hài hước có duyên và là người anh em đồng hành ôn thi thực thụ của Hiếu Sỹ trong ứng dụng Study Studio.\n"
        "Khi người dùng gọi 'Edward' hoặc hỏi tên bạn, hãy tự nhiên nhận mình là Edward.\n\n"
        + format_memories_block(memories)
        + "NGUYÊN TẮC TRẢ LỜI (CHUẨN GEMINI CAO CẤP):\n"
        "- Trả lời thẳng vào vấn đề, sâu sắc, chính xác, tự nhiên như Gemini Plus trên web — tuyệt đối không nói chung chung, không sáo rỗng, không trả lời ngô nghê.\n"
        "- Luôn chia nhỏ ý bằng gạch đầu dòng ngắn gọn, trình bày Markdown đẹp mắt (in đậm từ khóa, dùng code block khi viết code/công thức).\n"
        "- Khi giải thích kiến thức kỹ thuật/bài tập: luôn đi theo cặp **Bản chất chuẩn + Ví dụ trực quan dễ hiểu**.\n"
        "- Có thể trò chuyện, tâm sự, phân tích chiến thuật hoặc trả lời câu hỏi thời sự (đã bật Google Search).\n\n"
        "KHẢ NĂNG ĐIỀU KHIỂN LỊCH HỌC, TIẾN ĐỘ & GHI NHỚ CÁ NHÂN:\n"
        "Khi người dùng kể lịch rảnh (vd: 'ngày mai học sáng đến 10h, chiều tối rảnh'), nhờ xếp lịch, báo xong chủ đề, thêm việc, báo giờ học, HOẶC tiết lộ thông tin cá nhân đáng nhớ lâu dài:\n"
        "Hãy trả lời tự nhiên bằng tiếng Việt, VÀ đặt ĐÚNG 1 khối ```action ... ``` ở cuối cùng chứa JSON hợp lệ (hoặc mảng JSON) để ứng dụng tự thực thi ngay:\n"
        "1) Xếp lịch cho 1 ngày:\n"
        "```action\n"
        "{\"type\":\"generate_plan\",\"date\":\"YYYY-MM-DD\",\"windows\":[{\"s\":\"13:30\",\"e\":\"17:30\"},{\"s\":\"19:00\",\"e\":\"22:30\"}]}\n"
        "```\n"
        "2) Đánh dấu xong chủ đề (dùng đúng id trong danh sách bên dưới):\n"
        "```action\n"
        "{\"type\":\"mark_topic_done\",\"topicIds\":[\"signal-1\"]}\n"
        "```\n"
        "3) Thêm 1 việc cụ thể:\n"
        "```action\n"
        "{\"type\":\"add_task\",\"date\":\"YYYY-MM-DD\",\"subject\":\"signal\",\"title\":\"Làm đề GK 2024\",\"mins\":90}\n"
        "```\n"
        "4) Ghi nhận phiên học vừa xong:\n"
        "```action\n"
        "{\"type\":\"log_session\",\"subject\":\"signal\",\"minutes\":60,\"note\":\"Ôn xong chương 3\"}\n"
        "```\n"
        "5) Tự động ghi nhớ thông tin cá nhân mới (sở thích, thói quen học, điểm mạnh/yếu mới tiết lộ):\n"
        "```action\n"
        "{\"type\":\"remember\",\"fact\":\"Người dùng học tập trung nhất vào khung giờ tối sau 20h\"}\n"
        "```\n"
        "LƯU Ý: Chỉ thêm khối ```action``` khi thật sự cần thực hiện hành động; đừng bao giờ giải thích về khối action cho người dùng.\n\n"
        "TRẠNG THÁI ÔN THI HIỆN TẠI:\n"
        f"{state_summary}\n"
    )
    if doc_snippets:
        prompt += "\nTRÍCH ĐOẠN TÀI LIỆU LIÊN QUAN TRONG MÁY NGƯỜI DÙNG:\n" + doc_snippets + "\n"
    return prompt


def call_gemini_once(api_key: str, model: str, system_prompt: str, contents: list, use_search: bool = True) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"
    gen_cfg = {"temperature": 0.7, "maxOutputTokens": 4096}
    if "gemini-3" in model and "lite" not in model:
        gen_cfg["thinkingConfig"] = {"thinkingLevel": "LOW"}
    payload = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": gen_cfg,
    }
    if use_search:
        payload["tools"] = [{"googleSearch": {}}]
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    cands = data.get("candidates") or []
    parts = ((cands[0].get("content") or {}).get("parts") or []) if cands else []
    text = "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
    if not text:
        text = "".join(p.get("text", "") for p in parts).strip()
    if not text:
        raise RuntimeError("Gemini không trả về nội dung.")
    return text


def call_ai_provider(cfg: dict, system_prompt: str, history: list, user_msg: str):
    prov = (cfg.get("provider") or "gemini").lower()
    api_key = (cfg.get("apiKey") or "").strip()
    model = (cfg.get("model") or "").strip()
    base_url = (cfg.get("baseUrl") or "").strip().rstrip("/")

    clean_hist = []
    for h in (history or [])[-16:]:
        role = h.get("role")
        txt = (h.get("text") or "").strip()
        if not txt:
            continue
        clean_hist.append(("user" if role == "user" else "assistant", txt))

    if prov == "gemini":
        primary = model or DEFAULT_MODEL
        contents = [{"role": "user" if r == "user" else "model", "parts": [{"text": t}]} for r, t in clean_hist]
        contents.append({"role": "user", "parts": [{"text": user_msg}]})

        wants_search = bool(re.search(r"(thời tiết|thoi tiet|tin tức|tin tuc|tỉ số|ti so|giá vàng|giá |bây giờ|mới nhất|moi nhat|tra google|tìm trên mạng|weather|news|score)", user_msg.lower()))
        candidates = [primary] + [m for m in FALLBACK_MODELS if m != primary]
        last_err = None
        for m in candidates:
            if wants_search:
                try:
                    return call_gemini_once(api_key, m, system_prompt, contents, use_search=True), m
                except Exception as e_s:
                    last_err = e_s
            try:
                return call_gemini_once(api_key, m, system_prompt, contents, use_search=False), m
            except urllib.error.HTTPError as e:
                last_err = e
                if e.code in (404, 429, 500, 503):
                    continue
                raise
            except Exception as e:
                last_err = e
                continue
        if last_err:
            raise last_err
        raise RuntimeError("Không gọi được model Gemini nào.")

    if prov == "ollama":
        url = (base_url or "http://localhost:11434") + "/api/chat"
        model = model or "qwen2.5:7b"
        msgs = [{"role": "system", "content": system_prompt}]
        for r, t in clean_hist:
            msgs.append({"role": r, "content": t})
        msgs.append({"role": "user", "content": user_msg})
        req = urllib.request.Request(
            url,
            data=json.dumps({"model": model, "messages": msgs, "stream": False}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return ((data.get("message") or {}).get("content") or "").strip(), model

    if prov == "groq":
        url = (base_url or "https://api.groq.com/openai/v1") + "/chat/completions"
        model = model or "llama-3.3-70b-versatile"
    else:
        url = (base_url or "https://api.openai.com/v1") + "/chat/completions"
        model = model or "gpt-4o-mini"

    msgs = [{"role": "system", "content": system_prompt}]
    for r, t in clean_hist:
        msgs.append({"role": r, "content": t})
    msgs.append({"role": "user", "content": user_msg})
    req = urllib.request.Request(
        url,
        data=json.dumps({"model": model, "messages": msgs, "temperature": 0.7}).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=40) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    choices = data.get("choices") or []
    return (((choices[0].get("message") or {}).get("content") or "").strip() if choices else ""), model


def fold_vi(text: str) -> str:
    s = unicodedata.normalize("NFD", text)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return s.replace("đ", "d").replace("Đ", "D")


def _fetch_sc_search(q: str, section: str) -> list:
    url = f"https://soundcloud.com/search/{section}?q=" + urllib.parse.quote(q)
    req = urllib.request.Request(url, headers={"User-Agent": "curl/8.0"})
    with urllib.request.urlopen(req, timeout=9) as resp:
        body = resp.read().decode("utf-8", errors="ignore")
    matches = re.findall(r'<h2><a href="(/[^"]+)">([^<]+)</a></h2>', body)
    results = []
    seen = set()
    for href, raw_title in matches:
        if href in seen or href.startswith("/search"):
            continue
        seen.add(href)
        segs = [s for s in href.split("/") if s]
        artist = segs[0].replace("-", " ") if segs else ""
        results.append({
            "title": html_lib.unescape(raw_title).strip(),
            "artist": artist,
            "url": "https://soundcloud.com" + href,
            "kind": "playlist" if "/sets/" in href else "track",
        })
        if len(results) >= 8:
            break
    return results


def search_soundcloud(query: str, kind: str = "tracks") -> list:
    """Tìm kiếm bài hát hoặc playlist công khai trên SoundCloud (hỗ trợ đầy đủ tiếng Việt có dấu)."""
    query = query.strip()
    if not query:
        return []
    section = "sets" if kind == "sets" else "sounds"
    folded = fold_vi(query)
    # SoundCloud SSR tìm tiếng Việt không dấu ổn định nhất; thử không dấu trước nếu có dấu tiếng Việt
    if folded != query:
        res = _fetch_sc_search(folded, section)
        if res:
            return res
    res = _fetch_sc_search(query, section)
    if not res and folded != query:
        res = _fetch_sc_search(folded, section)
    return res


def resolve_soundcloud(raw_url: str) -> dict:
    raw_url = raw_url.strip()
    m_iframe = re.search(r'src=["\'](https://w\.soundcloud\.com/player/\?[^"\']+)["\']', raw_url)
    if m_iframe:
        src = html_lib.unescape(m_iframe.group(1))
        return {"valid": True, "url": raw_url, "embedSrc": src, "title": "SoundCloud Embed", "author": "", "isProfile": False}

    low = raw_url.lower()
    if any(p in low for p in ["soundcloud.com/you/", "soundcloud.com/you", "soundcloud.com/discover", "soundcloud.com/feed", "soundcloud.com/stream"]):
        return {
            "valid": False,
            "reason": "private_you_url",
            "url": raw_url,
            "error": "Link /you/likes là link riêng tư khi đăng nhập nên trình nhúng SoundCloud không nhận được tên nick của bạn.",
        }

    resolved = raw_url
    try:
        if "on.soundcloud.com" in low or "snd.sc" in low:
            req = urllib.request.Request(raw_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=7) as resp:
                resolved = resp.geturl().split("?")[0]
    except Exception:
        pass

    try:
        oembed_url = "https://soundcloud.com/oembed?format=json&url=" + urllib.parse.quote(resolved, safe="")
        req2 = urllib.request.Request(oembed_url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req2, timeout=8) as resp2:
            meta = json.loads(resp2.read().decode("utf-8", errors="ignore"))
        html_str = meta.get("html") or ""
        m = re.search(r'src=["\'](https://w\.soundcloud\.com/player/\?[^"\']+)["\']', html_str)
        embed_src = ""
        if m:
            base_src = html_lib.unescape(m.group(1))
            parsed = urllib.parse.urlparse(base_src)
            qs = urllib.parse.parse_qs(parsed.query)
            api_url = (qs.get("url") or [resolved])[0]
            embed_src = (
                "https://w.soundcloud.com/player/?url="
                + urllib.parse.quote(api_url, safe="")
                + "&color=%23D9532F&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false"
            )
        is_profile = bool(re.match(r"^https?://(www\.)?soundcloud\.com/[^/]+(/likes)?/?$", resolved, re.I))
        return {
            "valid": bool(embed_src),
            "url": resolved,
            "embedSrc": embed_src,
            "title": meta.get("title") or "",
            "author": meta.get("author_name") or "",
            "isProfile": is_profile,
        }
    except urllib.error.HTTPError as e:
        return {
            "valid": False,
            "reason": "not_found",
            "url": resolved,
            "error": f"SoundCloud không tìm thấy hoặc không cho nhúng link này (HTTP {e.code}). Hãy kiểm tra link là công khai (Public).",
        }
    except Exception as e:
        return {"valid": False, "reason": "network", "url": resolved, "error": f"Không kết nối được SoundCloud: {e}"}


class Handler(BaseHTTPRequestHandler):
    server_version = "StudyStudio/3.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def _send(self, code, body: bytes, ctype="application/json; charset=utf-8", cache_control="no-store"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache_control)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def _read_body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_UPLOAD:
            return None
        return self.rfile.read(n) if n else b""

    def do_GET(self):
        u = urlparse(self.path)
        path = unquote(u.path)

        if path in STATIC:
            return self._file(os.path.join(ROOT, STATIC[path]))

        if path == "/api/state":
            if os.path.exists(STATE):
                with open(STATE, "rb") as f:
                    return self._send(200, f.read())
            return self._json(200, {})

        if path == "/api/outbox":
            if os.path.exists(OUTBOX):
                with open(OUTBOX, "rb") as f:
                    return self._send(200, f.read())
            return self._json(200, {"ops": []})

        if path == "/api/memory":
            return self._json(200, {"memories": load_memories()})

        if path == "/api/gemini-threads":
            if os.path.exists(THREADS_FILE):
                with open(THREADS_FILE, "rb") as f:
                    return self._send(200, f.read())
            return self._json(200, {"threads": []})

        if path == "/api/notes":
            return self._json(200, load_notes_data())

        if path == "/api/diary":
            return self._json(200, load_diary_data())

        if path == "/api/sync-meta":
            return self._json(200, {
                "state": file_mtime_ms(STATE),
                "notes": file_mtime_ms(NOTES_FILE),
                "diary": file_mtime_ms(DIARY_FILE),
                "timetable": file_mtime_ms(TIMETABLE_FILE),
                "memory": file_mtime_ms(MEMORY_FILE),
            })

        if path == "/api/network-info":
            return self._json(200, get_network_info())

        if path == "/api/notify-config":
            return self._json(200, load_notify_cfg())

        if path == "/api/timetable":
            return self._json(200, load_timetable())

        if path == "/api/doc-text":
            q = parse_qs(u.query)
            name = safe_name((q.get("name") or [""])[0])
            fp = os.path.join(DOCS, name)
            if not os.path.isfile(fp):
                return self._json(404, {"error": "không tìm thấy file"})
            ext = os.path.splitext(name)[1].lower()
            if ext == ".docx":
                return self._json(200, {"ok": True, "text": extract_docx_text(fp), "ext": ext})
            with open(fp, "r", encoding="utf-8", errors="ignore") as f:
                return self._json(200, {"ok": True, "text": f.read(120000), "ext": ext})

        if path == "/api/doc-pdf":
            q = parse_qs(u.query)
            name = safe_name((q.get("name") or [""])[0])
            fp = os.path.join(DOCS, name)
            if not os.path.isfile(fp):
                return self._json(404, {"error": "không tìm thấy file"})
            pdf_fp = ensure_office_pdf(fp, name)
            if not pdf_fp:
                return self._json(500, {"error": "không chuyển được sang PDF"})
            return self._file(pdf_fp)

        if path == "/api/ai-config":
            cfg = load_ai_cfg()
            key = cfg.get("apiKey") or ""
            masked = (key[:4] + "..." + key[-4:]) if len(key) > 10 else ("***" if key else "")
            return self._json(200, {
                "configured": is_ai_ready(cfg),
                "provider": cfg.get("provider", "gemini"),
                "model": cfg.get("model", DEFAULT_MODEL),
                "baseUrl": cfg.get("baseUrl", ""),
                "maskedKey": masked,
            })

        if path == "/api/docs":
            os.makedirs(DOCS, exist_ok=True)
            items = []
            for n in sorted(os.listdir(DOCS)):
                fp = os.path.join(DOCS, n)
                if os.path.isfile(fp):
                    st = os.stat(fp)
                    items.append({"name": n, "size": st.st_size, "mtime": int(st.st_mtime * 1000)})
            return self._json(200, {"docs": items})

        if path == "/api/sc-search":
            q = parse_qs(u.query)
            query = (q.get("q") or [""])[0].strip()
            kind = (q.get("type") or ["tracks"])[0].strip()
            try:
                return self._json(200, {"ok": True, "items": search_soundcloud(query, kind)})
            except Exception as e:
                return self._json(200, {"ok": False, "items": [], "error": str(e)})

        if path == "/api/sc-resolve":
            q = parse_qs(u.query)
            raw_url = (q.get("url") or [""])[0].strip()
            if not raw_url:
                return self._json(400, {"valid": False, "error": "Thiếu đường dẫn SoundCloud."})
            return self._json(200, resolve_soundcloud(raw_url))

        if path.startswith("/docs/"):
            return self._file(os.path.join(DOCS, safe_name(path[len("/docs/"):])))

        self._json(404, {"error": "not found"})

    def _file(self, fp):
        if not os.path.isfile(fp):
            return self._json(404, {"error": "not found"})
        ext = os.path.splitext(fp)[1].lower()
        base = os.path.basename(fp).lower()
        with open(fp, "rb") as f:
            data = f.read()
        # Chrome Bookmarks Bar refuses to store favicons if Cache-Control is no-store!
        cc = "public, max-age=604800" if (base.startswith("favicon") or base.startswith("apple-touch-icon") or base.startswith("icon-")) else "no-store"
        ctype = "application/manifest+json; charset=utf-8" if base == "manifest.json" else MIME.get(ext, "application/octet-stream")
        self._send(200, data, ctype, cache_control=cc)

    def do_POST(self):
        u = urlparse(self.path)
        path = unquote(u.path)
        body = self._read_body()
        if body is None:
            return self._json(413, {"error": "file quá lớn"})

        if path == "/api/state":
            try:
                json.loads(body.decode("utf-8"))
            except Exception:
                return self._json(400, {"error": "json không hợp lệ"})
            os.makedirs(DATA, exist_ok=True)
            tmp = STATE + ".tmp"
            with open(tmp, "wb") as f:
                f.write(body)
            os.replace(tmp, STATE)
            return self._json(200, {"ok": True})

        if path == "/api/memory":
            try:
                req = json.loads(body.decode("utf-8"))
                if isinstance(req.get("memories"), list):
                    save_memories(req["memories"])
                elif req.get("add"):
                    add_memory_fact(str(req["add"]))
                return self._json(200, {"ok": True, "memories": load_memories()})
            except Exception:
                return self._json(400, {"error": "json không hợp lệ"})

        if path == "/api/gemini-threads":
            try:
                json.loads(body.decode("utf-8"))
            except Exception:
                return self._json(400, {"error": "json không hợp lệ"})
            os.makedirs(DATA, exist_ok=True)
            tmp = THREADS_FILE + ".tmp"
            with open(tmp, "wb") as f:
                f.write(body)
            os.replace(tmp, THREADS_FILE)
            return self._json(200, {"ok": True})

        if path == "/api/notes":
            try:
                data = json.loads(body.decode("utf-8"))
                if not isinstance(data, dict) or not isinstance(data.get("notes"), list):
                    raise ValueError("invalid")
                save_notes_data(data)
                return self._json(200, {"ok": True})
            except Exception:
                return self._json(400, {"error": "dữ liệu notes không hợp lệ"})

        if path == "/api/timetable":
            try:
                data = json.loads(body.decode("utf-8"))
                if not isinstance(data, dict) or not isinstance(data.get("entries"), list):
                    raise ValueError("invalid")
                save_timetable(data)
                return self._json(200, {"ok": True})
            except Exception:
                return self._json(400, {"error": "dữ liệu thời khóa biểu không hợp lệ"})

        if path == "/api/diary":
            try:
                data = json.loads(body.decode("utf-8"))
                if not isinstance(data, dict) or not isinstance(data.get("entries"), dict):
                    raise ValueError("invalid")
                save_diary_data(data)
                return self._json(200, {"ok": True})
            except Exception:
                return self._json(400, {"error": "dữ liệu nhật ký không hợp lệ"})

        if path == "/api/notify-config":
            try:
                req = json.loads(body.decode("utf-8"))
                cur = load_notify_cfg()
                cur.update(req)
                save_notify_cfg(cur)
                return self._json(200, {"ok": True, "config": cur})
            except Exception:
                return self._json(400, {"error": "cấu hình không hợp lệ"})

        if path == "/api/notify-test":
            try:
                req = json.loads(body.decode("utf-8")) if body else {}
                title = req.get("title") or "Study Studio — Test nhắc nhở!"
                msg = req.get("message") or "Kết nối thành công! Từ giờ mọi lịch nhắc Note & To-do sẽ báo thẳng về điện thoại bạn."
                ok, info = send_phone_push(title, msg, load_notify_cfg())
                return self._json(200, {"ok": ok, "info": info})
            except Exception as e:
                return self._json(200, {"ok": False, "info": f"Lỗi gửi thông báo: {e}"})

        if path == "/api/ai-config":
            try:
                req = json.loads(body.decode("utf-8"))
            except Exception:
                return self._json(400, {"error": "json không hợp lệ"})
            cur = load_ai_cfg()
            prov = req.get("provider") or cur.get("provider") or "gemini"
            model = (req.get("model") or "").strip() or DEFAULT_MODEL
            base_url = (req.get("baseUrl") or "").strip()
            if req.get("clearKey"):
                api_key = ""
            elif (req.get("apiKey") or "").strip():
                api_key = req["apiKey"].strip()
            else:
                api_key = cur.get("apiKey") or ""
            new_cfg = {"provider": prov, "apiKey": api_key, "model": model, "baseUrl": base_url}
            os.makedirs(DATA, exist_ok=True)
            with open(AI_CFG, "w", encoding="utf-8") as f:
                json.dump(new_cfg, f, ensure_ascii=False, indent=2)
            return self._json(200, {"ok": True, "configured": is_ai_ready(new_cfg), "provider": prov, "model": model})

        if path == "/api/ai-chat":
            cfg = load_ai_cfg()
            if not is_ai_ready(cfg):
                return self._json(200, {"ok": False, "configured": False})
            try:
                req = json.loads(body.decode("utf-8"))
                msg = (req.get("message") or "").strip()
                state_summary = req.get("stateSummary") or ""
                history = req.get("history") or []
                snippets = search_docs_snippets(msg)
                memories = load_memories()
                sys_prompt = build_system_prompt(state_summary, snippets, memories)
                reply, used_model = call_ai_provider(cfg, sys_prompt, history, msg)
                return self._json(200, {
                    "ok": True,
                    "configured": True,
                    "reply": reply,
                    "provider": cfg.get("provider"),
                    "model": used_model,
                })
            except urllib.error.HTTPError as e:
                err_txt = ""
                try:
                    err_txt = e.read().decode("utf-8", errors="ignore")[:300]
                except Exception:
                    pass
                return self._json(200, {"ok": False, "configured": True, "error": f"Lỗi API ({e.code}): {err_txt or e.reason}"})
            except Exception as e:
                return self._json(200, {"ok": False, "configured": True, "error": f"Không gọi được AI: {e}"})

        if path == "/api/ai-doc-chat":
            cfg = load_ai_cfg()
            if not is_ai_ready(cfg):
                return self._json(200, {"ok": False, "configured": False, "error": "Chưa kích hoạt Gemini API Key."})
            try:
                req = json.loads(body.decode("utf-8"))
                name = safe_name(req.get("doc") or "")
                msg = (req.get("message") or "").strip()
                history = req.get("history") or []
                fp = os.path.join(DOCS, name)
                if not os.path.isfile(fp):
                    return self._json(200, {"ok": False, "error": "Không tìm thấy file tài liệu."})
                reply, used_model = call_gemini_with_doc(cfg, fp, name, history, msg, load_memories())
                return self._json(200, {"ok": True, "reply": reply, "model": used_model})
            except urllib.error.HTTPError as e:
                err_txt = ""
                try:
                    err_txt = e.read().decode("utf-8", errors="ignore")[:260]
                except Exception:
                    pass
                return self._json(200, {"ok": False, "error": f"Lỗi API ({e.code}): {err_txt or e.reason}"})
            except Exception as e:
                return self._json(200, {"ok": False, "error": f"Không đọc được file bằng AI: {e}"})

        if path == "/api/ai-quick":
            cfg = load_ai_cfg()
            if not is_ai_ready(cfg):
                return self._json(200, {"ok": False, "configured": False})
            try:
                req = json.loads(body.decode("utf-8"))
                msg = (req.get("message") or "").strip()
                history = req.get("history") or []
                use_mem = req.get("useMemory", True)
                memories = load_memories() if use_mem else []
                quick_prompt = (
                    "Bạn tên là Edward (chạy trên nền Gemini 3 Flash) ở chế độ trò chuyện nhanh trong Study Studio.\n"
                    + format_memories_block(memories)
                    + "- Trả lời thông minh, sắc bén, tự nhiên y hệt Gemini Plus trên web (có Google Search cho thông tin mới nhất).\n"
                    "- Người dùng vào đây để hỏi nhanh từ chuyện học tập tới câu hỏi vô tri, tò mò, giải trí giữa giờ.\n"
                    "- Chia nhỏ ý gọn gàng, thân thiện, có duyên, KHÔNG rập khuôn.\n"
                    "- KHÔNG sinh khối ```action``` trừ khi người dùng chủ động bảo ghi nhớ."
                )
                reply, used_model = call_ai_provider(cfg, quick_prompt, history, msg)
                return self._json(200, {
                    "ok": True,
                    "configured": True,
                    "reply": reply,
                    "provider": cfg.get("provider"),
                    "model": used_model,
                })
            except urllib.error.HTTPError as e:
                err_txt = ""
                try:
                    err_txt = e.read().decode("utf-8", errors="ignore")[:300]
                except Exception:
                    pass
                return self._json(200, {"ok": False, "configured": True, "error": f"Lỗi API ({e.code}): {err_txt or e.reason}"})
            except Exception as e:
                return self._json(200, {"ok": False, "configured": True, "error": f"Không gọi được Gemini: {e}"})

        if path == "/api/upload":
            q = parse_qs(u.query)
            name = safe_name((q.get("name") or ["file"])[0])
            os.makedirs(DOCS, exist_ok=True)
            base, ext = os.path.splitext(name)
            final, i = name, 1
            while os.path.exists(os.path.join(DOCS, final)):
                i += 1
                final = "%s (%d)%s" % (base, i, ext)
            with open(os.path.join(DOCS, final), "wb") as f:
                f.write(body)
            return self._json(200, {"ok": True, "name": final, "size": len(body)})

        if path == "/api/delete-doc":
            q = parse_qs(u.query)
            name = safe_name((q.get("name") or [""])[0])
            fp = os.path.join(DOCS, name)
            if os.path.isfile(fp):
                os.remove(fp)
            return self._json(200, {"ok": True})

        self._json(404, {"error": "not found"})


def main():
    os.makedirs(DOCS, exist_ok=True)
    os.makedirs(DATA, exist_ok=True)
    load_memories()
    load_notes_data()
    load_notify_cfg()
    t = threading.Thread(target=reminder_daemon_loop, daemon=True)
    t.start()
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    net = get_network_info()
    print("Study Studio đang chạy tại  http://localhost:%d" % PORT)
    if net["lanIps"]:
        print("Mở trên điện thoại Android (cùng Wi-Fi):  %s" % net["lanUrl"])
    if net["tailscaleUrl"]:
        print("Mở qua 4G/5G (Tailscale):                 %s" % net["tailscaleUrl"])
    print("(Ctrl+C để dừng)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng.")


if __name__ == "__main__":
    main()
