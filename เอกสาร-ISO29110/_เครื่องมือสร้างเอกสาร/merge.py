# Joins the six document PDFs into one file with a bookmark per document.
# usage: python merge.py <folder with the PDFs> <output.pdf>
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '.pylib'))
from pypdf import PdfReader, PdfWriter  # noqa: E402

DOCS = [
    ('00_DocumentIndex_Checklist_v1.0.pdf', 'DOC-00 สารบัญเอกสารและเช็กลิสต์'),
    ('01_Agreement_v1.0.pdf', 'DOC-01 ข้อตกลงโครงการ'),
    ('02_ProjectPlan_v1.0.pdf', 'DOC-02 แผนการดำเนินงาน'),
    ('03_MeetingRecord_20261215.pdf', 'DOC-03 บันทึกการประชุม'),
    ('04_SoftwareDesign_Sitemap_v1.0.pdf', 'DOC-04 การออกแบบระบบและผังเว็บไซต์'),
    ('05_UAT_AcceptanceRecord_v1.0.pdf', 'DOC-05 การทดสอบและบันทึกการตรวจรับงาน'),
]

src, out = sys.argv[1], sys.argv[2]
w = PdfWriter()
page = 0
for name, title in DOCS:
    r = PdfReader(os.path.join(src, name))
    for p in r.pages:
        w.add_page(p)
    w.add_outline_item(title=title, page_number=page)
    page += len(r.pages)
w.add_metadata({'/Title': 'เอกสาร ISO/IEC 29110 – โครงการพัฒนาเว็บไซต์ใหม่ สถาบันนโยบายศึกษา (IPPS)'})
w.page_mode = '/UseOutlines'
with open(out, 'wb') as fh:
    w.write(fh)
print(page)
