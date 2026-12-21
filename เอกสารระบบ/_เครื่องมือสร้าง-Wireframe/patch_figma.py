"""usage: python patch_figma.py out.docx   (then swapfont.py to TH SarabunPSK, convert.ps1 for TOC + PDF, swapfont.py back)
Put the Figma wireframe pictures (colour set) into the Wireframe Word file.
W01-W26: new desktop + phone pictures, number column removed from their note tables.
A01-A16: new desktop pictures (the old phone pictures and their numbers stay; there is no new admin phone set).
Common-part table 4.1 loses its letters (5.1 keeps A-B: they are still on the old admin phone pictures). Writes a new docx; the original is untouched."""
import zipfile, re, struct, sys, os, glob, subprocess
from xml.sax.saxutils import escape

SRC = 'D:/ฝึกงานดินสอ/สำรองเอกสาร/wireframe-doc-before-figma-2026-12-21/Wireframe-และคำอธิบายระบบ-IPPS.docx'   # the file before this change
OUT = sys.argv[1]
NEW = 'D:/ฝึกงานดินสอ/ดีไซน์-Figma/Wireframe-Sitemap/ภาพ-สี/'
WORK = 'C:/Users/User/AppData/Local/Temp/wfdoc/pieces/'
CROP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'crop_parts.ps1')
EMU = 9525
DESK_W, DESK_H = 650, 780
PHONE_W, PHONE_H = 300, 930
os.makedirs(WORK, exist_ok=True)

z = zipfile.ZipFile(SRC)
x = z.read('word/document.xml').decode('utf-8')
rels = z.read('word/_rels/document.xml.rels').decode('utf-8')
rid2media = {m.group(1): 'word/' + m.group(2) for m in re.finditer(r'Id="(rId\w+)"[^>]*Target="(media/[^"]+)"', rels)}
media_new = {}      # zip path -> bytes
extra_rels = []
next_doc_id = max(int(i) for i in re.findall(r'<wp:docPr id="(\d+)"', x)) + 1
log = []

def txt(s): return ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', s))

def top_elems(s):
    out = []; pos = 0
    pat = re.compile(r'<(w:p|w:tbl|w:sectPr)[ >]')
    while True:
        m = pat.search(s, pos)
        if not m: break
        tag = m.group(1); start = m.start(); depth = 0; j = start
        for t in re.finditer(r'<(/?)' + tag + r'(?=[ >/])[^>]*?(/?)>', s[start:]):
            if t.group(2) == '/':
                if depth == 0: j = start + t.end(); break
                continue
            depth += 1 if t.group(1) == '' else -1
            if depth == 0: j = start + t.end(); break
        out.append((start, j)); pos = j
    return out

b0 = x.index('<w:body>') + len('<w:body>')
b1 = x.index('</w:body>')
body = x[b0:b1]
spans = top_elems(body)
segs = []; last = 0
for a, b in spans:
    segs.append(body[last:a]); segs.append(body[a:b]); last = b
segs.append(body[last:])
EL = lambda n: 2 * n + 1          # element n -> index in segs

def heading(s):
    m = re.search(r'<w:pStyle w:val="Heading(\d)"', s)
    return int(m.group(1)) if m else 0

def png_size(path):
    b = open(path, 'rb').read(24); return struct.unpack('>II', b[16:24])

def crop(src, n, name):
    r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', CROP, src, str(n), WORK + name],
                       capture_output=True, text=True, encoding='utf-8')
    if r.returncode: sys.exit(r.stderr)
    out = []
    for line in r.stdout.strip().splitlines():
        f, w, h, y0 = line.split('\t'); out.append((f, int(w), int(h)))
    if len(out) != n: sys.exit('crop failed ' + src + r.stdout + r.stderr)
    return out

def fit(w, h, mw, mh):
    s = min(mw / w, mh / h); return round(w * s), round(h * s)

def set_extent(s, rid, cx, cy):
    k = s.find('r:embed="%s"' % rid)
    a = s.rfind('<w:drawing>', 0, k); b = s.find('</w:drawing>', k)
    d = s[a:b]
    d = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', '<wp:extent cx="%d" cy="%d"/>' % (cx, cy), d)
    d = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', '<a:ext cx="%d" cy="%d"/>' % (cx, cy), d)
    return s[:a] + d + s[b:]

def cell_width_px(s, rid):
    k = s.find('r:embed="%s"' % rid)
    a = s.rfind('<w:tc>', 0, k)
    return int(re.search(r'<w:tcW w:w="(\d+)"', s[a:]).group(1)) / 15 - 16

def strip_ids(p): return re.sub(r' w14:(paraId|textId)="[0-9A-F]+"', '', p)

# ---- find screens and the template "desktop (cont.)" label paragraph ----
screens = []; cur = None; sec = 0; cont_label = None
for n in range(len(spans)):
    s = segs[EL(n)]
    hl = heading(s)
    if hl == 1:
        t = txt(s)
        sec = 4 if t.startswith('4.') else 5 if t.startswith('5.') else 0
    if hl in (1, 2):
        cur = None
    if hl == 3 and sec in (4, 5):
        cur = {'code': txt(s).split()[0], 'desk': [], 'phone': []}; screens.append(cur); continue
    if 'แบบคอม (ต่อ)' in txt(s) and cont_label is None: cont_label = strip_ids(s)
    if cur is None: continue
    for rid in re.findall(r'r:embed="(rId\w+)"', s):
        (cur['desk'] if s.startswith('<w:p') else cur['phone']).append((n, rid))

assert cont_label, 'no (cont.) label'
assert len([c for c in screens if c['code'][0] == 'W']) == 26 and len([c for c in screens if c['code'][0] == 'A']) == 16, [c['code'] for c in screens]

for sc in screens:
    c = sc['code']
    d = glob.glob(NEW + ('เว็บ/' if c[0] == 'W' else 'หลังบ้าน/') + c + '-*.png'); assert len(d) == 1, (c, d)
    dw, dh = png_size(d[0])
    slots = sc['desk']
    n = len(slots)   # same number of pictures as before; a long page is scaled down to fit under its heading
    pieces = crop(d[0], n, c + '-d')
    for i, (f, w, h) in enumerate(pieces):
        cx, cy = fit(w, h, DESK_W, DESK_H if i == 0 else 900)
        if i < len(slots):
            en, rid = slots[i]
            media_new[rid2media[rid]] = open(f, 'rb').read()
            segs[EL(en)] = set_extent(segs[EL(en)], rid, cx * EMU, cy * EMU)
        else:   # one more picture after the last desktop picture, with the "(cont.)" label like W02
            en, rid = slots[-1]
            src_p = segs[EL(en)]
            k = len(rid2media) + len(extra_rels) + 1
            nrid = 'rIdWf%d' % k; target = 'media/imagewf%d.png' % k
            extra_rels.append('<Relationship Id="%s" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="%s"/>' % (nrid, target))
            media_new['word/' + target] = open(f, 'rb').read()
            p = strip_ids(src_p).replace('r:embed="%s"' % rid, 'r:embed="%s"' % nrid)
            p = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', '<wp:docPr id="%d" name="Picture %d"' % (next_doc_id, next_doc_id), p)
            p = re.sub(r'<pic:cNvPr id="\d+" name="[^"]*"', '<pic:cNvPr id="0" name="imagewf%d.png"' % k, p)
            next_doc_id += 1
            p = set_extent(p, nrid, cx * EMU, cy * EMU)
            segs[EL(en)] = segs[EL(en)] + cont_label + p
            slots.append((en, nrid))
        log.append('%s desk %d/%d %dx%d' % (c, i + 1, n, cx, cy))
    if c[0] == 'W':
        m = glob.glob(NEW + 'มือถือ/' + c + '-*.png'); assert len(m) == 1, (c, m)
        ph = sc['phone']; assert ph, c
        pieces = crop(m[0], len(ph), c + '-m')
        for (en, rid), (f, w, h) in zip(ph, pieces):
            mw = min(PHONE_W, cell_width_px(segs[EL(en)], rid))
            cx, cy = fit(w, h, mw, PHONE_H)
            media_new[rid2media[rid]] = open(f, 'rb').read()
            segs[EL(en)] = set_extent(segs[EL(en)], rid, cx * EMU, cy * EMU)
            log.append('%s phone %dx%d (cell %d)' % (c, cx, cy, mw))

# ---- remove the number / letter column from note tables ----
def drop_number_column(s):
    out = s; count = 0
    pat = re.compile(r'<w:tblGrid><w:gridCol w:w="620"/><w:gridCol w:w="(\d+)"/></w:tblGrid>')
    while True:
        m = pat.search(out)
        if not m: break
        wide = int(m.group(1)) + 620
        a = out.rfind('<w:tbl>', 0, m.start()); e = out.find('</w:tbl>', m.end()) + len('</w:tbl>')
        t = out[a:e]
        assert t.count('<w:tbl>') == 1, 'nested table inside a note table'
        t = t.replace(m.group(0), '<w:tblGrid><w:gridCol w:w="%d"/></w:tblGrid>' % wide)
        def row(rm):
            r = rm.group(0)
            cm = re.search(r'<w:tc><w:tcPr><w:tcW w:w="620" w:type="dxa"/>.*?</w:tc>', r, re.S)
            assert cm and len(txt(cm.group(0)).strip()) <= 3, txt(r)[:40]
            r = r[:cm.start()] + r[cm.end():]
            return re.sub(r'<w:tcW w:w="\d+" w:type="dxa"/>', '<w:tcW w:w="%d" w:type="dxa"/>' % wide, r, count=1)
        t = re.sub(r'<w:tr[ >].*?</w:tr>', row, t, flags=re.S)
        out = out[:a] + t + out[e:]; count += 1
    return out, count

sec = 0; dropped = 0
for n in range(len(spans)):
    s = segs[EL(n)]
    if heading(s) == 1:
        t = txt(s); sec = 4 if t.startswith('4.') else 5 if t.startswith('5.') else 0
    if heading(s) == 2: sub = txt(s)
    if sec == 4:
        s, k = drop_number_column(s); dropped += k
        if sec == 4:
            s = s.replace('>แบบมือถือ (จอกว้าง 390px) และคำอธิบายตามเลขบนภาพ<', '>แบบมือถือ (จอกว้าง 390px) และคำอธิบาย<')
            s = s.replace('>คำอธิบายตามเลขบนภาพ<', '>คำอธิบาย<')
            s = s.replace('ภาพแบบมือถือ และคำอธิบายตามเลขบนภาพ', 'ภาพแบบมือถือ และคำอธิบาย ภาพชุดเดียวกับในไฟล์ Figma มีป้ายคำอธิบายพร้อมลูกศรอยู่บนภาพ')
        segs[EL(n)] = s
log.append('note tables without number column: %d' % dropped)

body = ''.join(segs)
def once(old, new):
    global body
    k = body.count(old); assert k == 1, (k, old)
    body = body.replace(old, new)
once('>ส่วนหัวและส่วนท้าย (A–D) เหมือนกันทุกหน้า', '>ส่วนหัวและส่วนท้ายเหมือนกันทุกหน้า')
once('>4.1 ส่วนที่ทุกหน้าเว็บมีเหมือนกัน (A–D)<', '>4.1 ส่วนที่ทุกหน้าเว็บมีเหมือนกัน<')
once('>ตัวเลขสีส้มบน wireframe ตรงกับข้อในตาราง "คำอธิบายตามเลขบนภาพ" ของหน้านั้น<',
     '>ตัวเลขสีส้มบนภาพแบบมือถือของหน้าหลังบ้าน (A01–A16) ตรงกับข้อในตาราง "คำอธิบายตามเลขบนภาพ" ของหน้านั้น ส่วนตัวอักษรสีเทา (A–B) คือส่วนที่ทุกหน้าหลังบ้านมีเหมือนกัน อธิบายในหัวข้อ 5.1<')
# legend row "A" (grey letter) -> note tag of the Figma pictures
k = body.find('>ตัวอักษรสีเทาคือส่วนที่ทุกหน้ามีเหมือนกัน'); a = body.rfind('<w:tr ', 0, k); e = body.find('</w:tr>', k)
r = body[a:e]
assert r.count('w:fill="8A94AD"') == 1 and r.count('> A </w:t>') == 1
r = r.replace('w:fill="8A94AD"', 'w:fill="2F4B6E"').replace('> A </w:t>', '> ป้าย </w:t>')
r = re.sub(r'>ตัวอักษรสีเทาคือส่วนที่ทุกหน้ามีเหมือนกัน[^<]*<',
           '>ป้ายสีน้ำเงินพร้อมลูกศรบนภาพ อธิบายส่วนนั้นของหน้าจอ ภาพแบบคอมทุกหน้าและภาพแบบมือถือของหน้าเว็บเป็นชุดเดียวกับในไฟล์ Figma<', r)
body = body[:a] + r + body[e:]
# keep the "desktop (cont.)" caption on the same page as its picture
def keep_next(m):
    p = m.group(0)
    if 'แบบคอม (ต่อ)' not in txt(p) or '<w:keepNext/>' in p: return p
    return p.replace('<w:pPr>', '<w:pPr><w:keepNext/>', 1) if '<w:pPr>' in p else re.sub(r'(<w:p[^>]*>)', r'\1<w:pPr><w:keepNext/></w:pPr>', p, count=1)
body = re.sub(r'<w:p[ >](?:(?!</w:p>).)*แบบคอม \(ต่อ\)(?:(?!</w:p>).)*</w:p>', keep_next, body, flags=re.S)
assert body.count('<w:keepNext/>') >= 1
once('>11 ธันวาคม 2569<', '>21 ธันวาคม 2569<')
once('>ข้อมูลในเอกสารนี้ ณ วันที่ 11 ธันวาคม 2569<', '>ข้อมูลในเอกสารนี้ ณ วันที่ 21 ธันวาคม 2569<')

# ---- sitemap picture from Figma at the top of chapter 3 (same file DOC-04 uses) ----
ADD_SITEMAP = False   # user 21 Dec 2569: the sitemap stays in DOC-04 only, not in the Wireframe document
if ADD_SITEMAP:
    SITEMAP = 'D:/ฝึกงานดินสอ/เอกสาร-ISO29110/_เครื่องมือสร้างเอกสาร/img/sitemap-figma.png'   # made by ดีไซน์-Figma/Wireframe-Sitemap/_เครื่องมือ/sitemap2x.mjs
    arch_rid = [r for r, m in rid2media.items() if m == 'word/media/image2.png'][0]
    paras = list(re.finditer(r'<w:p [^>]*>(?:(?!</w:p>).)*</w:p>', body, re.S))
    arch_p = [m.group(0) for m in paras if 'r:embed="%s"' % arch_rid in m.group(0)][0]
    intro = [m for m in paras if txt(m.group(0)).startswith('เมนูตามผังเว็บไซต์ใน SRS')]
    assert len(intro) == 1
    label = ('<w:p><w:pPr><w:keepNext/><w:spacing w:before="60" w:after="60"/></w:pPr>'
             '<w:r><w:rPr><w:color w:val="F7941D"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t xml:space="preserve">■ </w:t></w:r>'
             '<w:r><w:rPr><w:b/><w:bCs/><w:color w:val="2D378C"/></w:rPr><w:t>ผังเว็บไซต์</w:t></w:r>'
             '<w:r><w:rPr><w:color w:val="5A6380"/></w:rPr><w:t xml:space="preserve">  ภาพเดียวกับในไฟล์ Figma · รหัส W/A ในกล่องตรงกับหน้าจอในบทที่ 4 และ 5</w:t></w:r></w:p>')
    k = len(rid2media) + len(extra_rels) + 1
    nrid = 'rIdWf%d' % k; target = 'media/imagewf%d.png' % k
    extra_rels.append('<Relationship Id="%s" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="%s"/>' % (nrid, target))
    media_new['word/' + target] = open(SITEMAP, 'rb').read()
    p = strip_ids(arch_p).replace('r:embed="%s"' % arch_rid, 'r:embed="%s"' % nrid)
    p = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', '<wp:docPr id="%d" name="Picture %d" descr="ผังเว็บไซต์ (Sitemap) จากไฟล์ Figma"' % (next_doc_id, next_doc_id), p)
    p = re.sub(r'<pic:cNvPr id="\d+" name="[^"]*"', '<pic:cNvPr id="0" name="sitemap-figma.png"', p)
    next_doc_id += 1
    sw, sh = png_size(SITEMAP); cx, cy = fit(sw, sh, DESK_W, 600)
    p = set_extent(p, nrid, cx * EMU, cy * EMU)
    e = intro[0].end()
    body = body[:e] + label + p + body[e:]
    log.append('sitemap %dx%d after chapter 3 intro' % (cx, cy))

x = x[:b0] + body + x[b1:]
rels = rels.replace('</Relationships>', ''.join(extra_rels) + '</Relationships>')
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as w:
    for info in z.infolist():
        f = info.filename
        data = x.encode('utf-8') if f == 'word/document.xml' else rels.encode('utf-8') if f == 'word/_rels/document.xml.rels' else media_new.pop(f, None) or z.read(f)
        w.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
    for f, data in media_new.items():
        w.writestr(f, data, compress_type=zipfile.ZIP_DEFLATED)
print('\n'.join(log)); print('wrote', OUT)
