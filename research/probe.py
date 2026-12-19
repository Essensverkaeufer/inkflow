"""Offline developer probe. Requires inkterop core on PYTHONPATH."""
from pathlib import Path
import math,sys,zipfile,uuid
from inkterop import ir
from inkterop.formats.goodnotes import GoodnotesReader
from inkterop.formats.goodnotes.writer import document_to_goodnotes
from inkterop.formats.goodnotes.wire import split_delimited

def inspect(path):
 with zipfile.ZipFile(path) as z:
  assert sum(i.file_size for i in z.infolist())<32_000_000 and len(z.infolist())<2000
  assert z.testzip() is None
  for i in z.infolist():
   assert not i.filename.startswith('/') and '..' not in i.filename.split('/')
   print(i.filename,i.file_size,i.compress_type)
   if i.filename.startswith('notes/') and not i.is_dir():
    uuid.UUID(i.filename[6:])
    b=z.read(i)
    print('records',len(list(split_delimited(b))),'LZ4',b.count(b'bv41'),b.count(b'bv4-'))
  for member in ('schema.pb','index.notes.pb','index.events.pb'):assert z.read(member)
 d=GoodnotesReader().read(path)
 d.validate()
 for p in d.pages:
  print(p.bounds,len(list(p.strokes())))
  for s in p.strokes():
   assert all(map(math.isfinite,s.x+s.y))
   print(s.tool.family,len(s.x),s.x[:1],s.y[:1],s.color)
 return d
if len(sys.argv)>1:inspect(Path(sys.argv[1]))
else:
 s=ir.Stroke(x=[90.,180.,270.],y=[120.,120.,120.],tool=ir.ToolRef(family=ir.ToolFamily.PEN),color=ir.Color(0.,0.,1.),channels={ir.Channel.WIDTH:[2.]*3})
 p=ir.Page(bounds=ir.Rect(0.,0.,595.28,841.89),point_scale=1.,layers=[ir.Layer(strokes=[s])])
 path=Path('InkFlow-probe.goodnotes')
 with path.open('xb') as f:f.write(document_to_goodnotes(ir.Document(format_id='inkflow',title='InkFlow probe',pages=[p])))
 d=inspect(path)
 assert len(d.pages)==1
 stroke,=d.pages[0].strokes()
 assert all(abs(a-b)<.01 for a,b in zip(s.x+s.y,stroke.x+stroke.y,strict=True))
