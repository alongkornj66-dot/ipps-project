#!/usr/bin/env python3
"""
Improved migration: fpps-template (old HTML) → ipps-website (JSON)
Fixes: author extraction, clean excerpts, clean HTML, about pages, dedup
"""
import os, re, json, datetime, html as htmllib
from pathlib import Path

SRC  = Path('/mnt/d/ฝึกงานดินสอ/fpps-template-vscode/fpps-template')
DEST = Path('/mnt/d/ฝึกงานดินสอ/fpps-template-vscode/ipps-website/data')

CAT_MAP = {
    'fromipps':          ('from-ipps',           'articles'),
    'democracy':         ('democracy',            'articles'),
    'article':           ('article',              'articles'),
    'politicsreform':    ('political-reform',     'articles'),
    'socialreform':      ('social-reform',        'articles'),
    'qa':                ('qa',                   'articles'),
    'educationalmedia':  ('educational-media',    'publications'),
    'media':             ('recommended-media',    'publications'),
    'publication':       ('recommended-media',    'publications'),
    'ippsinlastyear':    ('ipps-last-year',       'about'),
    'radioprogram':      ('radio',                'radio'),
    'activities':        ('activities',           'activities'),
    'publicationeng':    ('publications-en',      'english'),
    'radioprogrameng':   ('radio-en',             'english'),
    'educationalmediaeng': ('educational-media-en', 'english'),
    'democracyeng':      ('democracy-en',         'english'),
    'aboutippseng':      ('about-en',             'about'),
}

THAI_MONTHS_RE = r'(?:มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)'


def ts_to_iso(ts: int) -> str:
    try:
        dt = datetime.datetime.fromtimestamp(ts, tz=datetime.timezone.utc) + datetime.timedelta(hours=7)
        return dt.date().isoformat()
    except Exception:
        return ''


def clean_html_content(raw: str) -> str:
    """Clean old-site HTML for embedding in new site's article body."""
    # Remove scripts, styles, comments
    raw = re.sub(r'<script[^>]*>.*?</script>', '', raw, flags=re.DOTALL | re.IGNORECASE)
    raw = re.sub(r'<style[^>]*>.*?</style>', '', raw, flags=re.DOTALL | re.IGNORECASE)
    raw = re.sub(r'<!--.*?-->', '', raw, flags=re.DOTALL)
    # Remove inline event handlers and language attr
    raw = re.sub(r'\s+on\w+=["\'][^"\']*["\']', '', raw, flags=re.IGNORECASE)
    raw = re.sub(r'\s+LANGUAGE=["\'][^"\']*["\']', '', raw, flags=re.IGNORECASE)
    # Remove old-site specific wrappers / nav artifacts
    raw = re.sub(r'var menustatus[^;]*;', '', raw)
    # Rewrite image src to uploads path
    raw = re.sub(r'(?i)src=(["\']?)pubpic/', r'src=\1../uploads/pubpic/', raw)
    raw = re.sub(r'(?i)src=(["\']?)images/', r'src=\1../uploads/images/', raw)
    # Rewrite internal news links
    def rewrite_link(m):
        href = m.group(1) or m.group(2)
        nm = re.match(r'news-n(\d+)\.html', href)
        if nm:
            return f'href="content.html?id=n{nm.group(1)}"'
        return m.group(0)
    raw = re.sub(r'href=(["\'])(news-[^"\']+)\1', rewrite_link, raw)
    raw = re.sub(r"href=(['\"])(news-[^'\"]+)\1", rewrite_link, raw)
    # Clean up old CSS class names that have no meaning in new site (keep structure)
    raw = re.sub(r'\s*class=["\'][^"\']*["\']', '', raw)
    # Remove width/height/bgcolor/align/valign from table elements (let CSS handle it)
    raw = re.sub(r'(?i)\s+(?:width|height|bgcolor|background|cellspacing|cellpadding|border|align|valign|hspace|vspace)=["\']?[^\s>"\'>]*["\']?', '', raw)
    # Collapse excessive whitespace but preserve paragraph breaks
    raw = re.sub(r'\n{3,}', '\n\n', raw)
    raw = re.sub(r'[ \t]+', ' ', raw)
    return raw.strip()


def text_of(raw: str) -> str:
    """Plain text from HTML, with decoded entities."""
    t = re.sub(r'<[^>]+>', ' ', raw)
    t = htmllib.unescape(t)
    return ' '.join(t.split())


def find_main_td(html: str, require_thai: bool = True) -> str:
    """Find the main content TD (largest TD with significant text)."""
    tds = re.findall(r'<td[^>]*>(.*?)</td>', html, re.DOTALL | re.IGNORECASE)
    best, best_len = '', 0
    for td in tds:
        stripped = re.sub(r'<script[^>]*>.*?</script>', '', td, flags=re.DOTALL | re.IGNORECASE)
        t = text_of(stripped)
        has_content = re.search(r'[ก-๙]{5,}', t) if require_thai else len(t) > 100
        if len(t) > best_len and has_content:
            best, best_len = td, len(t)
    return best


def extract_author_from_html(td_html: str) -> str:
    """Extract author name from <div align=right> (first line before any <br>)."""
    m = re.search(r'<div[^>]+align=["\']?right["\']?[^>]*>(.*?)</div>', td_html, re.IGNORECASE | re.DOTALL)
    if not m:
        return ''
    inner = m.group(1)
    # Take only the first line (before <br>)
    first_line = re.split(r'<br\s*/?>|\n', inner, flags=re.IGNORECASE)[0]
    author = text_of(first_line).strip()
    if 2 <= len(author) <= 40 and not re.search(r'http|@|รายละเอียด|อ่านต่อ|ข่าว|สถาบัน', author):
        return author
    return ''


def extract_excerpt(plain: str, title: str, author: str) -> str:
    """Extract clean excerpt, skipping title and author."""
    body = plain
    if title:
        # Normalize and strip
        norm_title = ' '.join(title.split())
        norm_body = ' '.join(body.split())
        if norm_body.startswith(norm_title):
            body = norm_body[len(norm_title):].strip()
    if author:
        norm_author = ' '.join(author.split())
        norm_body2 = ' '.join(body.split())
        if norm_body2.startswith(norm_author):
            body = norm_body2[len(norm_author):].strip()
        # Also skip position/title line after author (short line before real content)
        lines = body.split()
        if lines and len(' '.join(lines[:5])) < 30:
            body = ' '.join(lines[5:])
    body = re.sub(r'^[\s\xa0]+', '', body)
    return body[:200].strip()


def extract_news(filepath: Path, title_hint: str = '') -> dict | None:
    """Extract metadata + content from a news-n*.html file."""
    m = re.match(r'news-n(\d+)\.html', filepath.name)
    if not m:
        return None
    ts = int(m.group(1))
    nid = f'n{ts}'
    date = ts_to_iso(ts)

    try:
        raw = filepath.read_text(encoding='utf-8', errors='replace')
    except Exception:
        return None

    main_td = find_main_td(raw)
    if not main_td:
        return None

    plain = text_of(main_td)
    title = title_hint or ''

    # Fallback: use first line of plain text as title if no hint
    if not title:
        lines = [l for l in re.split(r'\s{3,}|\n', plain) if len(l.strip()) > 5]
        title = lines[0].strip()[:200] if lines else ''

    if not title:
        return None

    author = extract_author_from_html(main_td)
    excerpt = extract_excerpt(plain, title, author)

    # Word count (rough: Thai text, 1 word ≈ 5 chars)
    words = max(1, len(plain) // 5)

    # First content image (not nav/icon images)
    thumb = None
    for img_m in re.finditer(r'(?i)src=(["\']?)pubpic/([^"\'>\s]+)\1', main_td):
        fname = img_m.group(2)
        # Skip tiny nav/button images
        if not re.search(r'(?i)pichead|button|icon|logo|nav|menu|line|gif$', fname):
            thumb = f'../uploads/pubpic/{fname}'
            break
    # Fallback: any pubpic image
    if not thumb:
        img_m = re.search(r'(?i)src=(["\']?)pubpic/([^"\'>\s]+)\1', main_td)
        if img_m:
            thumb = f'../uploads/pubpic/{img_m.group(2)}'

    html_body = clean_html_content(main_td)

    result = {
        'id': nid,
        'title': title,
        'date': date,
        'excerpt': excerpt,
        'thumb': thumb,
        'author': author,
        'words': words,
        'html': html_body,
    }
    return result


# ─────────────────────────────────────────────────────────────────────────────
# Step 1: Build news → topic mapping from all topic-*.html files
# ─────────────────────────────────────────────────────────────────────────────
print('Reading topic files...')
news_to_topic: dict[str, str] = {}
title_from_topic: dict[str, str] = {}

for tf in sorted(SRC.glob('topic-*.html')):
    slug_m = re.match(r'topic-([a-z]+)', tf.name)
    if not slug_m or slug_m.group(1) not in CAT_MAP:
        continue
    slug = slug_m.group(1)
    try:
        content = tf.read_text(encoding='utf-8', errors='replace')
    except Exception:
        continue
    for href, title in re.findall(r'href=["\']?(news-\S+?\.html)["\']?\s*[^>]*>\s*([^\n<]{5,})', content):
        fname = href.split('?')[0]
        if fname not in news_to_topic:
            news_to_topic[fname] = slug
            title_from_topic[fname] = title.strip()

print(f'  Mapped {len(news_to_topic)} news files to categories')

# ─────────────────────────────────────────────────────────────────────────────
# Step 2: Process news-*.html files
# ─────────────────────────────────────────────────────────────────────────────
print('Processing news files...')
news_files = sorted(SRC.glob('news-n*.html'), reverse=True)

items_dir = DEST / 'items'
items_dir.mkdir(exist_ok=True)

items_index = []
seen_ids: set[str] = set()
skipped = 0
processed = 0

for nf in news_files:
    fname = nf.name
    slug = news_to_topic.get(fname)
    if not slug:
        skipped += 1
        continue

    cat, section = CAT_MAP[slug]
    title_hint = title_from_topic.get(fname, '')

    item = extract_news(nf, title_hint)
    if not item or not item['title']:
        skipped += 1
        continue

    nid = item['id']
    if nid in seen_ids:
        skipped += 1
        continue
    seen_ids.add(nid)

    item['cat'] = cat
    item['section'] = section

    # Write detail JSON
    detail = dict(item)
    detail_path = items_dir / f'{nid}.json'
    detail_path.write_text(json.dumps(detail, ensure_ascii=False, indent=2), encoding='utf-8')

    # Index entry (no full html)
    idx = {k: v for k, v in item.items() if k not in ('html', 'words')}
    items_index.append(idx)
    processed += 1

    if processed % 200 == 0:
        print(f'  {processed} done...')

print(f'  Done: {processed} items, {skipped} skipped')

# ─────────────────────────────────────────────────────────────────────────────
# Step 3: Write items.json (sorted newest first)
# ─────────────────────────────────────────────────────────────────────────────
print('Writing items.json...')
items_index.sort(key=lambda x: x.get('date', ''), reverse=True)
(DEST / 'items.json').write_text(
    json.dumps(items_index, ensure_ascii=False, indent=2),
    encoding='utf-8'
)
print(f'  {len(items_index)} entries')

# ─────────────────────────────────────────────────────────────────────────────
# Step 4: Populate about.json from topic-aboutippsthai.html
# ─────────────────────────────────────────────────────────────────────────────
print('Populating about pages...')

def extract_page_html(template_file: Path) -> str:
    try:
        raw = template_file.read_text(encoding='utf-8', errors='replace')
    except Exception:
        return ''
    main_td = find_main_td(raw)
    if not main_td:
        return ''
    return clean_html_content(main_td)

about_th_html = extract_page_html(SRC / 'topic-aboutippsthai.html')
(DEST / 'pages' / 'about.json').write_text(
    json.dumps({'title': 'เกี่ยวกับ IPPS', 'html': about_th_html}, ensure_ascii=False, indent=2),
    encoding='utf-8'
)

def extract_page_html_en(template_file: Path) -> str:
    try:
        raw = template_file.read_text(encoding='utf-8', errors='replace')
    except Exception:
        return ''
    main_td = find_main_td(raw, require_thai=False)
    if not main_td:
        return ''
    return clean_html_content(main_td)

about_en_html = extract_page_html_en(SRC / 'topic-aboutippseng.html')
(DEST / 'pages' / 'about-en.json').write_text(
    json.dumps({'title': 'About IPPS', 'html': about_en_html}, ensure_ascii=False, indent=2),
    encoding='utf-8'
)
print(f'  about.json: {len(about_th_html)} chars')
print(f'  about-en.json: {len(about_en_html)} chars')

# ─────────────────────────────────────────────────────────────────────────────
# Step 5: Update taxonomy.json with all categories and counts
# ─────────────────────────────────────────────────────────────────────────────
print('Updating taxonomy.json...')
tax_path = DEST / 'taxonomy.json'
tax = json.loads(tax_path.read_text(encoding='utf-8'))

NEW_CATS = {
    'from-ipps':        {'th': 'จากสถาบันนโยบายศึกษา', 'en': 'From IPPS',          'section': 'articles',     'url': 'articles.html?cat=from-ipps'},
    'democracy':        {'th': 'ติดตามประชาธิปไตย',     'en': 'Democracy Watch',    'section': 'articles',     'url': 'articles.html?cat=democracy'},
    'political-reform': {'th': 'ปฏิรูปการเมือง',        'en': 'Political Reform',   'section': 'articles',     'url': 'articles.html?cat=political-reform'},
    'social-reform':    {'th': 'ปฏิรูปสังคม',           'en': 'Social Reform',      'section': 'articles',     'url': 'articles.html?cat=social-reform'},
    'qa':               {'th': 'ปุจฉา-วิสัชนา',          'en': 'Q&A',                'section': 'articles',     'url': 'articles.html?cat=qa'},
    'democracy-en':     {'th': 'Democracy',              'en': 'Democracy',          'section': 'english',      'url': 'english.html?cat=democracy-en'},
    'about-en':         {'th': 'About IPPS (English)',   'en': 'About IPPS',         'section': 'about',        'url': 'about.html'},
}
for slug, info in NEW_CATS.items():
    if slug not in tax['cats']:
        tax['cats'][slug] = {'slug': slug, 'count': 0, **info}

# Recount
counts: dict[str, int] = {}
for it in items_index:
    counts[it['cat']] = counts.get(it['cat'], 0) + 1
for slug in tax['cats']:
    tax['cats'][slug]['count'] = counts.get(slug, 0)

tax_path.write_text(json.dumps(tax, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'  {len(tax["cats"])} categories')

# ─────────────────────────────────────────────────────────────────────────────
# Summary
# ─────────────────────────────────────────────────────────────────────────────
print('\n✓ Migration complete!')
cat_counts = {}
for it in items_index:
    cat_counts[it['cat']] = cat_counts.get(it['cat'], 0) + 1
for cat, n in sorted(cat_counts.items(), key=lambda x: -x[1]):
    print(f'  {cat}: {n}')

# Quality check
no_author = sum(1 for it in items_index if not it.get('author'))
has_thumb = sum(1 for it in items_index if it.get('thumb'))
print(f'\nQuality: {has_thumb} with images, {len(items_index)-no_author} with author names')
