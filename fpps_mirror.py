#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fpps_mirror.py
ดาวน์โหลดซอร์สเว็บทั้งเว็บ (HTML / CSS / JS / รูป / ไฟล์แนบ) มาเก็บในเครื่อง
และทำสำเนาที่เปิดดูแบบออฟไลน์ได้  ค่าเริ่มต้นตั้งไว้สำหรับ https://www.fpps.or.th/

ทำไมต้องเขียนเฉพาะ (จากการตรวจหน้าเว็บจริง):
  * ลิงก์และรูปส่วนใหญ่ของเว็บนี้ถูกสร้างด้วย document.write('<a href=\\"...\\">')
    ใน <script>  ตัวแยก HTML ทั่วไปจะเห็นแค่ 2 ลิงก์ สคริปต์นี้จึงสแกนข้อความดิบ
    ทั้งไฟล์ รวมถึงสตริงใน JavaScript และรูป rollover (เช่น pichead2a1.gif)
  * เว็บเข้ารหัสภาษาไทยแบบ windows-874 (cp874) ไม่ใช่ UTF-8
  * หน้าเป็น PHP แบบมี query เช่น index.php?topic=contact, news.php?detail=n123.news
    ซึ่งตั้งชื่อไฟล์ตรง ๆ ไม่ได้ (Windows ห้ามใช้ ?) จึงแปลงเป็น index_topic=contact.html

ติดตั้ง (ครั้งเดียว):
    pip install requests

วิธีใช้:
    python fpps_mirror.py                         # โหลดทั้งเว็บ fpps.or.th
    python fpps_mirror.py --max-pages 20          # ลองแค่ 20 หน้าก่อน
    python fpps_mirror.py --exclude "/webboard/"  # ข้ามเว็บบอร์ด
    python fpps_mirror.py --utf8                  # แปลงไฟล์ใน site/ เป็น UTF-8 (เปิดใน VS Code ไทยไม่เพี้ยน)
    python fpps_mirror.py https://example.com/    # ใช้กับเว็บอื่นก็ได้

ผลลัพธ์ (โฟลเดอร์ mirror_www.fpps.or.th/):
    raw/           ซอร์สต้นฉบับ ไบต์ตรงตามที่เซิร์ฟเวอร์ส่งมา ไม่แก้อะไรเลย (ไว้แกะโค้ด)
    site/          สำเนาที่แก้ลิงก์ให้ชี้ไฟล์ในเครื่อง → ดับเบิลคลิก site/index.html เปิดดูออฟไลน์
    report.csv     รายการ URL → ไฟล์ สถานะ ชนิด ขนาด (เปิดด้วย Excel ได้)
    manifest.json  ข้อมูลสำหรับรันต่อ

หยุดกลางคัน (Ctrl+C) ได้ รันคำสั่งเดิมอีกครั้งจะทำต่อ ไฟล์ที่โหลดแล้วไม่โหลดซ้ำ (ใช้ --fresh ถ้าจะโหลดใหม่หมด)

ข้อจำกัด: ได้เฉพาะสิ่งที่เซิร์ฟเวอร์ส่งให้เบราว์เซอร์ (HTML/CSS/JS/รูป/ไฟล์)
ไม่ได้โค้ด PHP ฝั่งเซิร์ฟเวอร์หรือฐานข้อมูล เพราะไม่มีวิธีดึงจากภายนอก
"""

import argparse
import codecs
import csv
import hashlib
import html
import json
import os
import posixpath
import re
import shutil
import sys
import time
from collections import deque
from urllib import robotparser
from urllib.parse import quote, unquote, urldefrag, urljoin, urlsplit, urlunsplit

try:
    import requests
    from requests.adapters import HTTPAdapter
    from urllib3.util.retry import Retry
except ImportError:  # pragma: no cover
    sys.exit("ต้องติดตั้ง requests ก่อน:  pip install requests")

DEFAULT_START = "https://www.fpps.or.th/"
DEFAULT_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/124.0 Safari/537.36 site-mirror/1.0")

# ---------------------------------------------------------------------------
# การเข้ารหัสตัวอักษร
# ---------------------------------------------------------------------------
ENCODING_ALIASES = {
    "windows-874": "cp874", "x-windows-874": "cp874", "ms874": "cp874",
    "tis-620": "cp874", "tis620": "cp874", "iso-8859-11": "cp874", "iso8859-11": "cp874",
}
META_CHARSET_RE = re.compile(rb"""<meta[^>]+charset\s*=\s*["']?\s*([A-Za-z0-9_\-:.]+)""", re.I)
META_CHARSET_STR_RE = re.compile(r"""(<meta[^>]+charset\s*=\s*["']?\s*)([A-Za-z0-9_\-:.]+)""", re.I)


def norm_encoding(name):
    if not name:
        return None
    n = name.strip().strip("\"'").lower()
    n = ENCODING_ALIASES.get(n, n)
    try:
        codecs.lookup(n)
        return n
    except LookupError:
        return None


def detect_encoding(content, content_type_header, fallback):
    m = re.search(r"""charset\s*=\s*["']?([^;"'\s]+)""", content_type_header or "", re.I)
    if m and norm_encoding(m.group(1)):
        return norm_encoding(m.group(1))
    m = META_CHARSET_RE.search(content[:8192])
    if m and norm_encoding(m.group(1).decode("ascii", "ignore")):
        return norm_encoding(m.group(1).decode("ascii", "ignore"))
    try:
        content.decode("utf-8")
        return "utf-8"
    except UnicodeDecodeError:
        return fallback


# ---------------------------------------------------------------------------
# หาการอ้างอิง URL ในข้อความ (ตำแหน่ง start,end ใช้ทั้งค้นหาและแก้ลิงก์)
# ---------------------------------------------------------------------------
# 1) แอตทริบิวต์ ทั้งแบบปกติ href="x" และแบบอยู่ในสตริง JS href=\"x\"
ATTR_RE = re.compile(
    r"""\b(?:href|src|background|lowsrc|longdesc|poster)\s*=\s*"""
    r"""(?:(?P<q>\\?["'])(?P<v1>[^"'\\<>\r\n]*)(?P=q)|(?P<v2>[^\s"'\\<>`]+))""",
    re.I)
# 2) สตริงในเครื่องหมายคำพูดที่ลงท้ายด้วยนามสกุลไฟล์ (รูป rollover, window.open('x.php?...'))
ASSET_EXT = (r"(?:gif|jpe?g|png|bmp|webp|svg|ico|tiff?|css|js|json|xml|txt|pdf|docx?|xlsx?|pptx?|"
             r"odt|ods|zip|rar|7z|gz|mp3|wav|mp4|wmv|avi|flv|swf|woff2?|ttf|eot|otf|php|html?|aspx?)")
QUOTED_RE = re.compile(
    r"""(?P<q>\\?["'])(?P<v>[^"'\\\s<>()]*?\.""" + ASSET_EXT +
    r"""(?:\?[^"'\\\s<>]*)?(?:\#[^"'\\\s<>]*)?)(?P=q)""",
    re.I)
# 3) CSS url(...) และ @import
CSS_URL_RE = re.compile(r"""url\(\s*(?P<q>["']?)(?P<v>[^"')\s]+)(?P=q)\s*\)""", re.I)
CSS_IMPORT_RE = re.compile(r"""@import\s+(?P<q>["'])(?P<v>[^"']+)(?P=q)""", re.I)

SKIP_PREFIXES = ("#", "javascript:", "mailto:", "tel:", "data:", "about:", "file:", "ftp:", "{", "$")


def _inside_tag(text, pos):
    """True ถ้าตำแหน่ง pos อยู่ภายใน <tag ...> (กันจับ JS อย่าง img.src = x)"""
    return text.rfind("<", 0, pos) > text.rfind(">", 0, pos)


def find_refs(text, kind):
    """คืน list ของ (start, end, value) เรียงตามตำแหน่ง ไม่ซ้อนทับกัน"""
    spans = {}
    if kind == "html":
        for m in ATTR_RE.finditer(text):
            if m.group("v1") is not None:
                spans[(m.start("v1"), m.end("v1"))] = m.group("v1")
            elif _inside_tag(text, m.start()):
                spans[(m.start("v2"), m.end("v2"))] = m.group("v2")
    if kind in ("html", "js"):
        for m in QUOTED_RE.finditer(text):
            spans.setdefault((m.start("v"), m.end("v")), m.group("v"))
    if kind in ("html", "css"):
        for rx in (CSS_URL_RE, CSS_IMPORT_RE):
            for m in rx.finditer(text):
                spans.setdefault((m.start("v"), m.end("v")), m.group("v"))
    out, last_end = [], -1
    for (s, e), v in sorted(spans.items()):
        if s >= last_end and v.strip():
            out.append((s, e, v))
            last_end = e
    return out


def clean_ref(value, kind):
    v = value.strip()
    if kind == "html":
        v = html.unescape(v)
    v = v.replace("\\/", "/")
    if not v or v.lower().startswith(SKIP_PREFIXES):
        return None
    return v


# ---------------------------------------------------------------------------
# ตั้งชื่อไฟล์ในเครื่องจาก URL
# ---------------------------------------------------------------------------
DYNAMIC_EXT = {"", ".php", ".php3", ".php4", ".php5", ".phtml", ".asp", ".aspx", ".jsp", ".cgi", ".pl"}
ILLEGAL_RE = re.compile(r'[<>:"\\|?*\x00-\x1f]')
QUERY_SAFE_RE = re.compile("[^\\w.\\-=฀-๿]+", re.U)   # เก็บตัวอักษรไทย (รวมสระ/วรรณยุกต์)
RESERVED = {"con", "prn", "aux", "nul"} | {"com%d" % i for i in range(1, 10)} | {"lpt%d" % i for i in range(1, 10)}
CT_EXT = {
    "image/gif": ".gif", "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
    "image/svg+xml": ".svg", "image/x-icon": ".ico", "image/vnd.microsoft.icon": ".ico",
    "image/bmp": ".bmp", "text/css": ".css", "application/javascript": ".js",
    "text/javascript": ".js", "application/x-javascript": ".js", "application/json": ".json",
    "text/plain": ".txt", "text/xml": ".xml", "application/xml": ".xml", "application/pdf": ".pdf",
    "application/msword": ".doc", "application/zip": ".zip", "application/x-shockwave-flash": ".swf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/vnd.ms-excel": ".xls", "application/vnd.ms-powerpoint": ".ppt",
    "audio/mpeg": ".mp3", "video/mp4": ".mp4", "font/woff": ".woff", "font/woff2": ".woff2",
}


def sanitize_segment(seg):
    seg = ILLEGAL_RE.sub("_", seg).rstrip(" .")
    if not seg or seg in (".", ".."):
        seg = "_"
    if seg.split(".")[0].lower() in RESERVED:
        seg = "_" + seg
    if len(seg) > 150:
        stem, ext = posixpath.splitext(seg)
        seg = stem[:130] + "_" + hashlib.sha1(seg.encode("utf-8")).hexdigest()[:8] + ext[:15]
    return seg


def unquote_smart(s, fallback="cp874"):
    """ถอด %XX — ลอง UTF-8 ก่อน ถ้าไม่ใช่ (เช่น query ภาษาไทยแบบ windows-874) ใช้ fallback"""
    try:
        return unquote(s, encoding="utf-8", errors="strict")
    except UnicodeDecodeError:
        return unquote(s, encoding=fallback, errors="replace")


def local_name_for(url, is_html, content_type, fallback="cp874"):
    p = urlsplit(url)
    path = unquote_smart(p.path or "/", fallback)
    if path.endswith("/"):
        path += "index.html"
    segs = [sanitize_segment(s) for s in path.split("/") if s not in ("", ".")]
    if not segs:
        segs = ["index.html"]
    dirs, name = segs[:-1], segs[-1]
    stem, ext = posixpath.splitext(name)
    qpart = ""
    if p.query:
        q = QUERY_SAFE_RE.sub("_", unquote_smart(p.query, fallback)).strip("_")
        if len(q) > 80:
            q = q[:60] + "_" + hashlib.sha1(p.query.encode("utf-8")).hexdigest()[:10]
        qpart = "_" + q
    if is_html:
        if ext.lower() in (".html", ".htm"):
            name = stem + qpart + ext
        elif ext.lower() in DYNAMIC_EXT:
            name = stem + qpart + ".html"
        else:
            name = stem + ext + qpart + ".html"
    else:
        if ext.lower() in DYNAMIC_EXT:
            name = stem + qpart + CT_EXT.get(content_type, "")
        else:
            name = stem + qpart + ext
    return "/".join(dirs + [sanitize_segment(name)])


# ---------------------------------------------------------------------------
# ตัว mirror
# ---------------------------------------------------------------------------
class Mirror:
    def __init__(self, args):
        self.args = args
        start = args.url if "://" in args.url else "https://" + args.url
        sp = urlsplit(start)
        self.scheme = sp.scheme.lower()
        self.host = (sp.hostname or "").lower()
        self.port = sp.port
        bare = self.host[4:] if self.host.startswith("www.") else self.host
        self.site_hosts = {bare, "www." + bare}
        self.start_url = self.canonical(start, "utf-8")
        self.out = os.path.abspath(args.out or ("mirror_" + self.host))
        self.raw_dir = os.path.join(self.out, "raw")
        self.site_dir = os.path.join(self.out, "site")
        self.manifest_path = os.path.join(self.out, "manifest.json")
        self.excludes = [re.compile(x) for x in (args.exclude or [])]
        self.records = {}   # canonical url -> dict
        self.aliases = {}   # url ที่ถูก redirect -> url ปลายทาง
        self.taken = {}     # ชื่อไฟล์ (lower) -> url
        self.session = self._make_session()
        self.robots = None
        self.delay = args.delay
        self.net_requests = 0

    # ---------- เครือข่าย ----------
    def _make_session(self):
        s = requests.Session()
        s.headers.update({"User-Agent": self.args.user_agent,
                          "Accept-Language": "th,en;q=0.8"})
        kw = dict(total=self.args.retries, connect=self.args.retries, read=self.args.retries,
                  backoff_factor=1.0, status_forcelist=(429, 500, 502, 503, 504),
                  respect_retry_after_header=True)
        try:
            retry = Retry(allowed_methods=frozenset(["GET", "HEAD"]), **kw)
        except TypeError:                     # urllib3 รุ่นเก่า (< 1.26)
            retry = Retry(method_whitelist=frozenset(["GET", "HEAD"]), **kw)
        adapter = HTTPAdapter(max_retries=retry)
        s.mount("http://", adapter)
        s.mount("https://", adapter)
        return s

    def load_robots(self):
        if self.args.ignore_robots:
            return
        robots_url = urlunsplit((self.scheme, self._netloc(), "/robots.txt", "", ""))
        try:
            r = self.session.get(robots_url, timeout=self.args.timeout)
            self.net_requests += 1
        except requests.RequestException as e:
            print("  (อ่าน robots.txt ไม่ได้: %s — ทำต่อโดยไม่จำกัด)" % e)
            return
        if r.status_code == 200 and "html" not in r.headers.get("Content-Type", ""):
            rp = robotparser.RobotFileParser()
            rp.parse(r.text.splitlines())
            self.robots = rp
            cd = rp.crawl_delay(self.args.user_agent) or rp.crawl_delay("*")
            if cd and cd > self.delay:
                self.delay = float(cd)
                print("  robots.txt ขอ crawl-delay = %ss" % cd)
            print("  พบ robots.txt — จะเคารพกฎในไฟล์ (ใช้ --ignore-robots เพื่อข้าม)")
        else:
            print("  ไม่มี robots.txt (HTTP %s) — ไม่มีข้อจำกัด" % r.status_code)

    def _netloc(self):
        default = (self.scheme == "http" and self.port in (None, 80)) or \
                  (self.scheme == "https" and self.port in (None, 443))
        return self.host if default else "%s:%s" % (self.host, self.port)

    # ---------- URL ----------
    def canonical(self, url, page_encoding):
        """ทำ URL ให้อยู่ในรูปมาตรฐาน คืน None ถ้าไม่ใช่เว็บเดียวกัน"""
        try:
            p = urlsplit(url)
            port = p.port
        except ValueError:
            return None
        if p.scheme.lower() not in ("http", "https"):
            return None
        host = (p.hostname or "").lower()
        if host not in self.site_hosts:
            return None
        if port not in (None, 80, 443) and port != self.port:
            return None
        path = quote(p.path or "/", safe="/%:@!$&'()*+,;=-._~")
        path = posixpath.normpath(path) + ("/" if path.endswith("/") and path != "/" else "")
        if not path.startswith("/"):
            path = "/" + path
        path = path.replace("//", "/")
        query = p.query
        if query:
            parts = [kv for kv in query.split("&")
                     if kv.split("=", 1)[0].lower() not in ("phpsessid", "jsessionid", "sid_session")]
            query = "&".join(parts)
            try:
                query = quote(query, safe="=&%/:@!$'()*+,;-._~?", encoding=page_encoding, errors="replace")
            except LookupError:
                query = quote(query, safe="=&%/:@!$'()*+,;-._~?")
        return urlunsplit((self.scheme, self._netloc(), path, query, ""))

    def resolve(self, url):
        seen = 0
        while url in self.aliases and seen < 10:
            url = self.aliases[url]
            seen += 1
        return url

    def allowed(self, url):
        for rx in self.excludes:
            if rx.search(url):
                return False, "excluded"
        if self.robots is not None and not self.robots.can_fetch(self.args.user_agent, url):
            return False, "robots.txt"
        return True, ""

    def assign_local(self, url, is_html, content_type, sha1):
        name = local_name_for(url, is_html, content_type, self.args.fallback_encoding)
        stem, ext = posixpath.splitext(name)
        candidate, n = name, 2
        while candidate.lower() in self.taken and self.taken[candidate.lower()] != url:
            other = self.records.get(self.taken[candidate.lower()], {})
            if other.get("sha1") == sha1:      # เนื้อหาเหมือนกันทุกไบต์ (เช่น / กับ /index.php) ใช้ไฟล์เดียวกัน
                return candidate
            candidate = "%s~%d%s" % (stem, n, ext)
            n += 1
        self.taken[candidate.lower()] = url
        return candidate

    # ---------- manifest / resume ----------
    def load_manifest(self):
        if self.args.fresh or not os.path.exists(self.manifest_path):
            return
        try:
            with open(self.manifest_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except (OSError, ValueError):
            return
        self.aliases = data.get("aliases", {})
        kept = 0
        for url, rec in data.get("records", {}).items():
            if rec.get("ok") and os.path.exists(os.path.join(self.raw_dir, rec["local"])):
                self.records[url] = rec
                self.taken[rec["local"].lower()] = url
                kept += 1
        if kept:
            print("  พบงานเดิม %d ไฟล์ — จะใช้ไฟล์ในเครื่องแทนการโหลดซ้ำ (--fresh เพื่อโหลดใหม่)" % kept)
        self.cached_urls = set(self.records)

    def save_manifest(self):
        os.makedirs(self.out, exist_ok=True)
        tmp = self.manifest_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump({"start_url": self.start_url, "records": self.records, "aliases": self.aliases},
                      f, ensure_ascii=False, indent=1)
        os.replace(tmp, self.manifest_path)

    # ---------- ดาวน์โหลด ----------
    def read_raw(self, rec):
        with open(os.path.join(self.raw_dir, *rec["local"].split("/")), "rb") as f:
            return f.read()

    def fetch(self, url):
        """โหลด url คืน (record, content bytes หรือ None)"""
        if url in getattr(self, "cached_urls", ()) and url in self.records:
            rec = self.records[url]
            return rec, self.read_raw(rec), True
        rec = {"url": url, "ok": False}
        try:
            r = self.session.get(url, timeout=self.args.timeout, stream=True, allow_redirects=True)
            self.net_requests += 1
        except requests.RequestException as e:
            rec.update(status=0, error=type(e).__name__ + ": " + str(e)[:200])
            return rec, None, False
        try:
            final = self.canonical(r.url, "utf-8") or r.url
            if final != url and r.history:
                if self.canonical(r.url, "utf-8") is None:
                    rec.update(status=r.status_code, error="redirect ออกนอกเว็บ: " + r.url[:200])
                    return rec, None, False
                self.aliases[url] = final
                if final in self.records:          # ปลายทางโหลดไปแล้ว ใช้ไฟล์เดิม
                    return self.records[final], self.read_raw(self.records[final]), False
                url = final
                rec["url"] = url
            rec["status"] = r.status_code
            ctype = r.headers.get("Content-Type", "")
            rec["content_type"] = ctype.split(";")[0].strip().lower()
            if r.status_code != 200:
                rec["error"] = "HTTP %d" % r.status_code
                return rec, None, False
            limit = int(self.args.max_file_mb * 1024 * 1024)
            clen = r.headers.get("Content-Length")
            if clen and clen.isdigit() and int(clen) > limit:
                rec["error"] = "ใหญ่เกิน --max-file-mb (%s bytes)" % clen
                return rec, None, False
            chunks, size = [], 0
            for chunk in r.iter_content(65536):
                chunks.append(chunk)
                size += len(chunk)
                if size > limit:
                    rec["error"] = "ใหญ่เกิน --max-file-mb"
                    return rec, None, False
            content = b"".join(chunks)
        except requests.RequestException as e:
            rec.update(error=type(e).__name__ + ": " + str(e)[:200])
            return rec, None, False
        finally:
            r.close()

        ct = rec["content_type"]
        path_ext = posixpath.splitext(urlsplit(url).path)[1].lower()
        head = content[:600].lstrip().lower()
        is_html = ct in ("text/html", "application/xhtml+xml") or (
            not ct and (head.startswith(b"<!doctype html") or head.startswith(b"<html")))
        is_css = ct == "text/css" or (path_ext == ".css" and not is_html)
        is_js = ("javascript" in ct or path_ext == ".js") and not is_html
        rec.update(ok=True, size=len(content), is_html=is_html, is_css=is_css, is_js=is_js,
                   sha1=hashlib.sha1(content).hexdigest())
        if is_html or is_css or is_js:
            rec["encoding"] = detect_encoding(content, ctype, self.args.fallback_encoding)
        rec["local"] = self.assign_local(url, is_html, ct, rec["sha1"])
        dest = os.path.join(self.raw_dir, *rec["local"].split("/"))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "wb") as f:
            f.write(content)
        self.records[url] = rec
        return rec, content, False

    def extract_links(self, rec, content):
        kind = "html" if rec.get("is_html") else "css" if rec.get("is_css") else "js" if rec.get("is_js") else None
        if not kind:
            return []
        enc = rec.get("encoding") or self.args.fallback_encoding
        text = content.decode(enc, "surrogateescape")
        found = []
        for _, _, raw in find_refs(text, kind):
            v = clean_ref(raw, kind)
            if not v:
                continue
            absu = urljoin(rec["url"], urldefrag(v)[0])
            canon = self.canonical(absu, enc)
            if canon:
                found.append(canon)
        return found

    def crawl(self):
        os.makedirs(self.raw_dir, exist_ok=True)
        first = self.resolve(self.start_url)
        queue = deque([first])
        queued = {first}
        done = set()
        skipped = {}
        failed = {}
        pages = 0
        i = 0
        t0 = time.time()
        try:
            while queue:
                url = queue.popleft()
                if url in done:
                    continue
                ok, why = self.allowed(url)
                if not ok:
                    skipped[url] = why
                    continue
                # จำกัดจำนวนหน้า (นับเฉพาะ HTML) — เดาจากนามสกุลก่อนโหลด
                ext = posixpath.splitext(urlsplit(url).path)[1].lower()
                looks_page = ext in DYNAMIC_EXT or ext in (".html", ".htm")
                if looks_page and self.args.max_pages and pages >= self.args.max_pages \
                        and url not in self.records:
                    skipped[url] = "เกิน --max-pages"
                    continue
                rec, content, from_cache = self.fetch(url)
                i += 1
                if not rec.get("ok"):
                    failed[url] = rec
                    print("[%4d] %-6s %s  (%s)" % (i, rec.get("status", "ERR"), short(url), rec.get("error")))
                elif rec["url"] not in done:            # (redirect ไปหน้าที่ทำแล้ว → ข้าม)
                    done.add(rec["url"])
                    queued.add(rec["url"])
                    if rec.get("is_html"):
                        pages += 1
                    kind = "html" if rec["is_html"] else "css" if rec["is_css"] else "js" if rec["is_js"] else "file"
                    print("[%4d] %-6s %-4s %s  (%s)%s" % (
                        i, rec["status"] if not from_cache else "cache", kind, short(rec["url"]),
                        human(rec["size"]), "" if not rec.get("encoding") else " " + rec["encoding"]))
                    for link in self.extract_links(rec, content):
                        link = self.resolve(link)
                        if link not in queued:
                            queued.add(link)
                            queue.append(link)
                if not from_cache and self.delay:
                    time.sleep(self.delay)
                if i % 25 == 0:
                    self.save_manifest()
        except KeyboardInterrupt:
            print("\n*** หยุดตามคำสั่ง — บันทึกงานไว้แล้ว รันคำสั่งเดิมอีกครั้งเพื่อทำต่อ ***")
        self.save_manifest()
        self.failed, self.skipped = failed, skipped
        self.elapsed = time.time() - t0

    # ---------- สร้างสำเนาออฟไลน์ ----------
    def map_ref(self, raw, kind, base_url, src_local, enc):
        v = clean_ref(raw, kind)
        if not v:
            return None
        target, frag = urldefrag(v)
        if not target:
            return None
        canon = self.canonical(urljoin(base_url, target), enc)
        if not canon:
            return None                      # ลิงก์ภายนอก ปล่อยไว้ตามเดิม
        canon = self.resolve(canon)
        rec = self.records.get(canon)
        if rec and rec.get("ok"):
            rel = posixpath.relpath(rec["local"], posixpath.dirname(src_local) or ".")
            new = quote(rel, safe="/=._-~!$()*+,;@")
        elif "://" in target:
            return None                      # ไม่ได้โหลด และเดิมเป็น URL เต็มอยู่แล้ว
        else:
            new = canon                      # ไม่ได้โหลด → ชี้กลับไปเว็บจริง
        return new + ("#" + frag if frag else "")

    def rewrite(self, rec, content):
        kind = "html" if rec["is_html"] else "css"
        enc = rec.get("encoding") or self.args.fallback_encoding
        text = content.decode(enc, "surrogateescape")
        out, last = [], 0
        for s, e, raw in find_refs(text, kind):
            new = self.map_ref(raw, kind, rec["url"], rec["local"], enc)
            if new is None or new == raw:
                continue
            out.append(text[last:s])
            out.append(new)
            last = e
        out.append(text[last:])
        text = "".join(out)
        if self.args.utf8:
            if kind == "html":
                text = META_CHARSET_STR_RE.sub(lambda m: m.group(1) + "utf-8", text)
            return text.encode("utf-8", "replace")
        return text.encode(enc, "surrogateescape")

    def build_site(self):
        if os.path.isdir(self.site_dir):
            shutil.rmtree(self.site_dir)
        n = 0
        for url, rec in self.records.items():
            if not rec.get("ok"):
                continue
            src = os.path.join(self.raw_dir, *rec["local"].split("/"))
            dst = os.path.join(self.site_dir, *rec["local"].split("/"))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            if rec.get("is_html") or rec.get("is_css"):
                with open(src, "rb") as f:
                    data = self.rewrite(rec, f.read())
                with open(dst, "wb") as f:
                    f.write(data)
            elif rec.get("is_js") and self.args.utf8:
                with open(src, "rb") as f:
                    data = f.read().decode(rec.get("encoding") or self.args.fallback_encoding, "replace")
                with open(dst, "wb") as f:
                    f.write(data.encode("utf-8"))
            else:
                shutil.copyfile(src, dst)
            n += 1
        return n

    def write_report(self):
        path = os.path.join(self.out, "report.csv")
        with open(path, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(["url", "status", "type", "encoding", "size_bytes", "local_file", "note"])
            for url, rec in self.records.items():
                w.writerow([url, rec.get("status", "cache"), rec.get("content_type", ""),
                            rec.get("encoding", ""), rec.get("size", ""), rec.get("local", ""), ""])
            for url, rec in self.failed.items():
                w.writerow([url, rec.get("status", 0), rec.get("content_type", ""), "", "", "",
                            rec.get("error", "")])
            for url, why in self.skipped.items():
                w.writerow([url, "", "", "", "", "", "ข้าม: " + why])
        return path


def short(url, n=90):
    sp = urlsplit(url)
    s = sp.path + ("?" + sp.query if sp.query else "")
    return s if len(s) <= n else s[: n - 3] + "..."


def human(n):
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return ("%d %s" % (n, unit)) if unit == "B" else ("%.1f %s" % (n, unit))
        n /= 1024.0


def main(argv=None):
    ap = argparse.ArgumentParser(
        description="ดาวน์โหลดซอร์สเว็บทั้งเว็บมาเก็บในเครื่อง + ทำสำเนาเปิดดูออฟไลน์ (ค่าเริ่มต้น: fpps.or.th)")
    ap.add_argument("url", nargs="?", default=DEFAULT_START, help="หน้าเริ่มต้น (ค่าเริ่มต้น %(default)s)")
    ap.add_argument("--out", help="โฟลเดอร์ผลลัพธ์ (ค่าเริ่มต้น mirror_<ชื่อโดเมน>)")
    ap.add_argument("--delay", type=float, default=0.5, help="หน่วงระหว่างคำขอ วินาที (ค่าเริ่มต้น 0.5)")
    ap.add_argument("--max-pages", type=int, default=0, help="จำกัดจำนวนหน้า HTML (0 = ไม่จำกัด)")
    ap.add_argument("--exclude", action="append", metavar="REGEX",
                    help='ข้าม URL ที่ตรง regex ใส่ได้หลายครั้ง เช่น --exclude "/webboard/"')
    ap.add_argument("--utf8", action="store_true", help="แปลง HTML/CSS/JS ใน site/ เป็น UTF-8 (raw/ ยังเป็นต้นฉบับ)")
    ap.add_argument("--fresh", action="store_true", help="ไม่ใช้ไฟล์ที่โหลดไว้ก่อน โหลดใหม่ทั้งหมด")
    ap.add_argument("--ignore-robots", action="store_true", help="ไม่อ่าน robots.txt")
    ap.add_argument("--timeout", type=float, default=30, help="timeout ต่อคำขอ วินาที (ค่าเริ่มต้น 30)")
    ap.add_argument("--retries", type=int, default=3, help="ลองใหม่เมื่อเน็ตหลุด/เซิร์ฟเวอร์ error (ค่าเริ่มต้น 3)")
    ap.add_argument("--max-file-mb", type=float, default=100, help="ข้ามไฟล์ที่ใหญ่กว่านี้ (MB, ค่าเริ่มต้น 100)")
    ap.add_argument("--fallback-encoding", default="cp874",
                    help="encoding ที่ใช้เมื่อเว็บไม่ระบุ (ค่าเริ่มต้น cp874 = windows-874 ภาษาไทย)")
    ap.add_argument("--user-agent", default=DEFAULT_UA, help="User-Agent ที่ส่งไปกับคำขอ")
    args = ap.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass

    m = Mirror(args)
    print("เริ่มที่ : %s" % m.start_url)
    print("บันทึกไว้: %s" % m.out)
    m.load_manifest()
    m.load_robots()
    m.crawl()
    print("\nกำลังสร้างสำเนาออฟไลน์ (site/) ...")
    n = m.build_site()
    report = m.write_report()
    m.save_manifest()

    pages = sum(1 for r in m.records.values() if r.get("ok") and r.get("is_html"))
    total = sum(r.get("size", 0) for r in m.records.values() if r.get("ok"))
    start_rec = m.records.get(m.resolve(m.start_url))
    print("\n================ สรุป ================")
    print("หน้า HTML      : %d" % pages)
    print("ไฟล์ทั้งหมด     : %d  (%s)" % (n, human(total)))
    print("โหลดไม่สำเร็จ   : %d" % len(m.failed))
    print("ข้าม           : %d" % len(m.skipped))
    print("คำขอผ่านเน็ต    : %d   เวลา %.0f วินาที" % (m.net_requests, m.elapsed))
    print("ซอร์สต้นฉบับ    : %s" % m.raw_dir)
    if start_rec:
        print("เปิดดูออฟไลน์   : %s" % os.path.join(m.site_dir, *start_rec["local"].split("/")))
    print("รายงาน         : %s" % report)
    return 0 if start_rec else 1


if __name__ == "__main__":
    sys.exit(main())
