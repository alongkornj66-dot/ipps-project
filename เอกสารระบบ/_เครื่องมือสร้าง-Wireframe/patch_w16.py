"""Patch W16 (e-Book reader) in the Wireframe Word file: new pictures + new note text. Writes a new docx; the original is untouched."""
import zipfile, re, struct, sys
from xml.sax.saxutils import escape

SRC = "D:/ฝึกงานดินสอ/เอกสาร-ISO29110/04_SoftwareDesign_Wireframe_v1.0.docx"
OUT = sys.argv[1]
IMG = "C:/Users/User/AppData/Local/Temp/claude/s/051374011216/scratchpad/wf/img/"
z = zipfile.ZipFile(SRC)
x = z.read('word/document.xml').decode('utf-8')

def png_size(b):
    return struct.unpack('>II', b[16:24])

new_desk = open(IMG + 'wf-flip.png', 'rb').read()
new_mob = open(IMG + 'wf-flip-m.png', 'rb').read()
EMU_IN = 914400

def resize(xml, rid, w, h, max_h=None):
    # find the drawing that embeds rid and set both extents (wp:extent and a:ext) to the new aspect ratio
    k = xml.find('r:embed="%s"' % rid)
    a = xml.rfind('<w:drawing>', 0, k); b = xml.find('</w:drawing>', k)
    d = xml[a:b]
    cx = int(re.search(r'<wp:extent cx="(\d+)"', d).group(1))
    cy = round(cx * h / w)
    if max_h and cy > max_h:
        cy = max_h; cx = round(cy * w / h)
    d2 = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', '<wp:extent cx="%d" cy="%d"/>' % (cx, cy), d)
    d2 = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', '<a:ext cx="%d" cy="%d"/>' % (cx, cy), d2)
    print(rid, 'extent ->', cx, cy, '(%.2f x %.2f in)' % (cx / EMU_IN, cy / EMU_IN))
    return xml[:a] + d2 + xml[b:]

x = resize(x, 'rId46', *png_size(new_desk))
x = resize(x, 'rId47', *png_size(new_mob), max_h=int(3.8 * EMU_IN))

notes = [
 ('แถบเครื่องมือ: กลับ ชื่อเรื่อง ซูม เต็มจอ และดาวน์โหลด',
  'แถบเครื่องมือ: กลับ ชื่อเรื่อง ดาวน์โหลด หน้าก่อน/ถัดไป ซูม ค้นหาในเล่ม ภาพย่อ เต็มจอ สลับหน้าเดี่ยว/คู่ และเลขหน้า (บน iPhone ไม่มีปุ่มเต็มจอ)'),
 ('พลิกหน้าด้วยการคลิกขอบ ปัด หรือปุ่มลูกศรบนแป้นพิมพ์ บนคอมแสดงสองหน้าคู่ บนมือถือทีละหน้า',
  'พลิกหน้าด้วยการคลิกหรือลากขอบ ปัด หรือปุ่มลูกศร บนคอมแสดงสองหน้าคู่ (สลับเป็นหน้าเดี่ยวได้) จอแคบแสดงทีละหน้า ซูมได้ถึง 2.5 เท่า'),
 ('เลขหน้าปัจจุบัน / ทั้งหมด และช่องไปหน้าที่ต้องการ ไฟล์โหลดผ่าน /api/v1/download ที่ตรวจสิทธิ์และนับยอด',
  'แผงด้านข้าง: ค้นหาข้อความในเล่ม (ได้เลขหน้าที่พบ) และภาพย่อทุกหน้า กดแล้วไปหน้านั้น ไฟล์เฉพาะสมาชิกต้องเข้าสู่ระบบก่อน'),
]
for old, new in notes:
    o = '>' + escape(old) + '</w:t>'
    n = x.count(o)
    if n != 1:
        sys.exit('note match %d: %s' % (n, old[:40]))
    x = x.replace(o, '>' + escape(new) + '</w:t>')

with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as w:
    for info in z.infolist():
        if info.filename == 'word/document.xml':
            data = x.encode('utf-8')
        elif info.filename == 'word/media/image38.png':
            data = new_desk
        elif info.filename == 'word/media/image39.png':
            data = new_mob
        else:
            data = z.read(info.filename)
        w.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
print('wrote', OUT)
