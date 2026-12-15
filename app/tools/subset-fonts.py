# 依網站實際用到的文字，產生標題用的 CJK 襯線字型子集（Noto Serif CJK SemiBold，SIL OFL 1.1）。
# 一個檔案取代上百個 unicode-range 分片，避免載入時反覆重新排版；缺字時由 @fontsource 的分片補上。
# 用法：python3 tools/subset-fonts.py <site 目錄> <額外文字檔...>
import sys, re, os, glob, html
from fontTools.ttLib import TTCollection
from fontTools import subset

site = sys.argv[1]
extra = ''.join(open(p, encoding='utf-8').read() for p in sys.argv[2:])
def text_of(files):
    t = ''
    for f in files:
        s = open(f, encoding='utf-8').read()
        s = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', s, flags=re.S)
        # 只收標題與使用襯線字的元素（內文用系統黑體，不需要這個字型）
        parts = re.findall(r'<(h[1-4])[^>]*>(.*?)</\1>', s, flags=re.S)
        parts += re.findall(r'<(b)>(.*?)</b>', s) + re.findall(r'class="(stamp|floor-tag)"[^>]*>(.*?)</', s, flags=re.S)
        parts += re.findall(r'(lang="zh-Hant-TW" style="font)[^>]*>(.*?)</p>', s, flags=re.S)
        t += html.unescape(re.sub(r'<[^>]+>', ' ', ' '.join(x[1] for x in parts)))
    return t
zh = text_of([f for f in glob.glob(f'{site}/**/index.html', recursive=True) if not re.search(r'/(en|ja|admin)/', f)] + [f'{site}/404.html'])
ja = text_of(glob.glob(f'{site}/ja/**/index.html', recursive=True))
SRC = '/usr/share/fonts/opentype/noto/NotoSerifCJK-SemiBold.ttc'
for name, idx, txt in [('jijia-serif-tc', 3, zh + extra), ('jijia-serif-jp', 0, ja + extra)]:
    chars = {c for c in txt if ord(c) > 0x2000} | set('0123456789０１２３４５６７８９、。，．：；！？「」『』（）〈〉《》・ー～—…')
    font = TTCollection(SRC).fonts[idx]
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
    sub = subset.Subsetter(opts); sub.populate(unicodes=[ord(c) for c in chars]); sub.subset(font)
    out = f'{site}/fonts/{name}.woff2'
    font.flavor = 'woff2'; font.save(out)
    print(name, len(chars), 'chars', os.path.getsize(out) // 1024, 'KB')
