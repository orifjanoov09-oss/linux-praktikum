# Builds public/fonts/okina-*.woff2: a tiny fallback face that maps U+02BB (Uzbek okina) to the
# source font's own quoteleft glyph and keeps U+02BC. Golos Text and JetBrains Mono lack U+02BB.
# Usage: pip install fonttools brotli
#        python scripts/build-okina-fonts.py <GolosText[wght].ttf> public/fonts/okina-sans.woff2 "Okina Sans"
#        python scripts/build-okina-fonts.py <JetBrainsMono[wght].ttf> public/fonts/okina-mono.woff2 "Okina Mono"
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
src, out, family = sys.argv[1], sys.argv[2], sys.argv[3]
f = TTFont(src)
opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = []; opts.name_IDs = ['*']; opts.notdef_outline = True
s = subset.Subsetter(opts); s.populate(unicodes=[0x2018, 0x2BC]); s.subset(f)
for t in f['cmap'].tables:
    if t.isUnicode():
        t.cmap[0x2BB] = t.cmap[0x2018]
        del t.cmap[0x2018]
name = f['name']
for rec in name.names:
    if rec.nameID in (1, 16, 21): rec.string = family
    elif rec.nameID in (3,): rec.string = family + ';subset'
    elif rec.nameID in (4,): rec.string = family + ' Regular'
    elif rec.nameID in (6, 25): rec.string = family.replace(' ', '')
f.flavor = 'woff2'
f.save(out)
