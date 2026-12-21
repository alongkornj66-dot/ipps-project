"""usage: swapfont.py in.docx out.docx FROM TO  - renames a font in every XML part (like fontswap.js, either direction)"""
import zipfile, sys
src, dst, a, b = sys.argv[1:5]
z = zipfile.ZipFile(src)
n = 0
with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as w:
    for info in z.infolist():
        data = z.read(info.filename)
        if info.filename.endswith('.xml') or info.filename.endswith('.rels'):
            s = data.decode('utf-8')
            if a in s:
                s = s.replace(a, b); n += 1
            data = s.encode('utf-8')
        w.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
print('parts changed', n)
