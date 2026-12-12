#!/usr/bin/env python3
"""Đồng bộ toàn bộ giao diện & dữ liệu Study Studio lên Cloudflare Workers + D1 (Miễn phí 24/7)."""
import json
import os
import re
import shutil
import subprocess
import sys
import time

CLOUD_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(CLOUD_DIR)
DATA_DIR = os.path.join(ROOT_DIR, "data")
PUBLIC_DIR = os.path.join(CLOUD_DIR, "public")
WRANGLER_TOML = os.path.join(CLOUD_DIR, "wrangler.toml")

STATIC_FILES = [
    "index.html", "style.css", "logic.js", "app.js",
    "manifest.json", "sw.js", "bg.jpg",
    "favicon.ico", "favicon.png", "favicon-32x32.png", "favicon-16x16.png",
    "apple-touch-icon.png", "icon-192.png", "icon-512.png",
]


def sync_static():
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    for fn in STATIC_FILES:
        src = os.path.join(ROOT_DIR, fn)
        if os.path.isfile(src):
            shutil.copy2(src, os.path.join(PUBLIC_DIR, fn))
    print(f"[1/6] Đã đồng bộ {len(STATIC_FILES)} file giao diện vào cloud/public/")


def build_seed_sql() -> str:
    mapping = {
        "state": "state.json",
        "notes": "notes.json",
        "diary": "diary.json",
        "timetable": "timetable.json",
        "memory": "memory.json",
        "gemini_threads": "gemini_threads.json",
        "notify_config": "notify_config.json",
    }
    now_ms = int(time.time() * 1000)
    lines = []
    for k, fn in mapping.items():
        fp = os.path.join(DATA_DIR, fn)
        if not os.path.isfile(fp):
            continue
        try:
            with open(fp, "r", encoding="utf-8") as f:
                obj = json.load(f)
            raw = json.dumps(obj, ensure_ascii=False)
            esc_val = raw.replace("'", "''")
            lines.append(
                f"INSERT INTO kv_store (key, value, updated_at) VALUES ('{k}', '{esc_val}', {now_ms}) "
                f"ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at;"
            )
        except Exception as e:
            print(f"  (Bỏ qua {fn}: {e})")
    seed_fp = os.path.join(CLOUD_DIR, "seed_data.sql")
    with open(seed_fp, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"[2/6] Đã đóng gói {len(lines)} mục dữ liệu cũ (lịch eHUST, Edward, Note, Diary...) vào seed_data.sql")
    return seed_fp


def run_cmd(args, input_text=None, capture=False):
    cmd = ["npx.cmd" if os.name == "nt" else "npx"] + args
    if capture:
        return subprocess.run(cmd, cwd=CLOUD_DIR, text=True, input=input_text, capture_output=True, encoding="utf-8", errors="ignore")
    return subprocess.run(cmd, cwd=CLOUD_DIR, text=True, input=input_text)


def ensure_d1_database():
    with open(WRANGLER_TOML, "r", encoding="utf-8") as f:
        toml_txt = f.read()
    if "REPLACE_WITH_D1_ID" not in toml_txt:
        print("[4/6] Đã có Cloudflare D1 database_id trong wrangler.toml.")
        return

    print("[4/6] Đang tạo/tìm database Cloudflare D1 (study-studio-db)...")
    res = run_cmd(["wrangler", "d1", "create", "study-studio-db"], capture=True)
    out = (res.stdout or "") + "\n" + (res.stderr or "")
    m = re.search(r'"?database_id"?\s*[:=]\s*"([0-9a-f-]{36})"', out, re.I)
    if not m:
        m = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", out, re.I)
    if not m:
        res2 = run_cmd(["wrangler", "d1", "list", "--json"], capture=True)
        out2 = (res2.stdout or "") + "\n" + (res2.stderr or "")
        try:
            dbs = json.loads(res2.stdout or "[]")
            for db in dbs:
                if db.get("name") == "study-studio-db" and db.get("uuid"):
                    m = re.match(r"(.+)", db["uuid"])
                    break
        except Exception:
            pass
        if not m:
            m = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", out2, re.I)
    if not m:
        print("Không lấy được database_id tự động. Kết quả wrangler:\n", out)
        sys.exit(1)
    db_id = m.group(1)
    toml_txt = toml_txt.replace("REPLACE_WITH_D1_ID", db_id)
    with open(WRANGLER_TOML, "w", encoding="utf-8") as f:
        f.write(toml_txt)
    print(f"      Đã gắn D1 database_id: {db_id}")


def push_secrets():
    ai_fp = os.path.join(DATA_DIR, "ai_config.json")
    gemini_key = ""
    if os.path.isfile(ai_fp):
        try:
            with open(ai_fp, "r", encoding="utf-8") as f:
                gemini_key = (json.load(f).get("apiKey") or "").strip()
        except Exception:
            pass
    if gemini_key:
        print("      Đang mã hóa và đẩy Gemini API Key lên Cloudflare Secret...")
        run_cmd(["wrangler", "secret", "put", "GEMINI_API_KEY"], input_text=gemini_key + "\n", capture=True)

    passcode = input("\n>>> Đặt mật khẩu/PIN riêng cho Study Studio Cloud (gõ mật khẩu bạn thích rồi Enter): ").strip()
    if passcode:
        run_cmd(["wrangler", "secret", "put", "APP_PASSCODE"], input_text=passcode + "\n", capture=True)
        print("      Đã khóa Study Studio Cloud bằng mật khẩu riêng của bạn!")


def ensure_logged_in():
    while True:
        who = run_cmd(["wrangler", "whoami"], capture=True)
        out = (who.stdout or "") + (who.stderr or "")
        if who.returncode == 0 and "You are not authenticated" not in out and "not logged in" not in out.lower():
            print("      ✓ Đã đăng nhập Cloudflare thành công!")
            return
        print("      Đang mở trình duyệt để bấm Allow cho Cloudflare (bấm Allow trong vòng 2 phút nhé)...")
        res = run_cmd(["wrangler", "login"])
        if res.returncode == 0:
            print("      ✓ Đăng nhập Cloudflare thành công!")
            return
        ans = input("\n⚠ Hết thời gian chờ bấm Allow (hoặc vừa mới tạo tài khoản xong). Nhấn Enter để mở lại trang bấm Allow (hoặc gõ q để thoát): ").strip().lower()
        if ans == "q":
            sys.exit(1)


def main():
    sync_static()
    if "--update-only" in sys.argv:
        print("\n[UPDATE] Đang đẩy bản cập nhật giao diện/tính năng mới lên Cloudflare (giữ nguyên 100% dữ liệu trên Cloud)...")
        dep = run_cmd(["wrangler", "deploy"])
        if dep.returncode != 0:
            print("⚠ Update thất bại, thử chạy lại nhé!")
            sys.exit(1)
        print("\n✓ Đã cập nhật Cloud thành công! Mở lại App trên Laptop & Honor Win RT là nhận giao diện mới ngay!")
        return

    build_seed_sql()

    if "--prepare-only" in sys.argv:
        print("Chuẩn bị hoàn tất (--prepare-only).")
        return

    print("\n[3/6] Kiểm tra đăng nhập Cloudflare...")
    ensure_logged_in()

    ensure_d1_database()

    print("[5/6] Đang khởi tạo bảng D1 và đồng bộ toàn bộ dữ liệu cũ lên Cloud...")
    run_cmd(["wrangler", "d1", "execute", "study-studio-db", "--remote", "--file=schema.sql", "-y"])
    run_cmd(["wrangler", "d1", "execute", "study-studio-db", "--remote", "--file=seed_data.sql", "-y"])

    print("\n[6/6] Đang deploy Study Studio 24/7 lên Cloudflare Workers...")
    print("      (Nếu Cloudflare hỏi đăng ký tên miền *.workers.dev lần đầu, bạn cứ bấm Y và Enter nhé!)")
    dep = run_cmd(["wrangler", "deploy"])
    if dep.returncode != 0:
        print("\n⚠ Deploy chưa hoàn tất — kiểm tra dòng báo lỗi ở trên rồi gửi ảnh cho mình fix liền nhé!")
        sys.exit(1)

    push_secrets()

    print("\n============================================================")
    print("  THÀNH CÔNG 100%! STUDY STUDIO CLOUD 24/7 ĐÃ LÊN SÓNG!")
    print("  Lấy link https://study-studio-hieusy.<tên>.workers.dev ở ngay dòng trên!")
    print("============================================================")
    print("1) Laptop: mở link đó trên Chrome -> bấm nút Cài đặt (↓) trên thanh địa chỉ -> Có ngay Icon Desktop (0% RAM chạy ngầm).")
    print("2) Honor Win RT: mở link đó trên Chrome -> bấm ⋮ -> Cài đặt ứng dụng -> Dùng 4G/5G 24/7 kể cả khi tắt laptop!")


if __name__ == "__main__":
    main()
