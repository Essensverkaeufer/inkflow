from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import json
class Pen(BasePen):
 def add(self,c,*ps): self.path+=c+' '.join(str(v) for x,y in ps for v in (x,-y))
 def _moveTo(self,p):self.add('M',p)
 def _lineTo(self,p):self.add('L',p)
 def _qCurveToOne(self,p,q):self.add('Q',p,q)
 def _closePath(self):self.add('Z')
d={}
for suffix in ['ext-','']:
 f=TTFont('node_modules/@fontsource/caveat/files/caveat-latin-'+suffix+'400-normal.woff')
 g=f.getGlyphSet()
 for i,n in f.getBestCmap().items():
  p=Pen(g);p.path='';g[n].draw(p)
  if p.path:d[chr(i)]=[p.path,g[n].width]
print(f['head'].unitsPerEm,[(x,d.get(x,['',0])[1]) for x in 'aäöüßẞ§€•²'])
json.dump(d,open('src/demo.json','w'))
