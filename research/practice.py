"""Generate a private-use one-page handwriting calibration template."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
w,h=A4
c=Canvas('shared/downloads/InkFlow-A4-Small-Fields.pdf',pagesize=A4)
c.setLineWidth(.85)
c.setTitle('InkFlow | Personal handwriting')
def text(x,y,t,size=11,bold=False,color='#232943'):
 c.setFillColor(HexColor(color));c.setFont('Helvetica-Bold' if bold else 'Helvetica',size);c.drawString(x,h-y,t)
text(32,44,'InkFlow    /    Handwriting sample',22,True)
text(32,70,'Write at your usual size on the blue line. Small letters are fine.')
text(32,87,'Keep each sample inside its box. Leave the gray labels untouched.')
def box(x,y,width,label):
 c.setStrokeColor(HexColor('#C8D1E2'));c.roundRect(x,h-y-96,width,96,6)
 text(x+9,y+19,label,13,True,'#64718B')
 c.setStrokeColor(HexColor('#9FB9DE'));c.line(x+6,h-y-81,x+width-6,h-y-81)
 c.setDash(2,3);c.setStrokeColor(HexColor('#D6DEEB'));c.line(x+6,h-y-72.5,x+width-6,h-y-72.5);c.setDash()
text(32,119,'01     Write each character once',13,True,'#514CBE')
for i,label in enumerate('Halo!Grüße'):
 x=32+i*54
 text(x+13,148,label,12,True,'#64718B')
 c.setStrokeColor(HexColor('#C8D1E2'));c.roundRect(x,h-190,34,28.35,3)
 c.setStrokeColor(HexColor('#9FB9DE'));c.line(x+2,h-183,x+32,h-183)
 c.setDash(1,2);c.setStrokeColor(HexColor('#D6DEEB'));c.line(x+2,h-174.5,x+32,h-174.5);c.setDash()
text(32,244,'02     Write each word twice, the way you take notes',13,True,'#514CBE')
for i,label in enumerate(['Hallo!','Hallo!','Grüße!','Grüße!']):
 box(32+i%2*270,260+i//2*112,261,label)
text(32,526,'03     Optional sentence for spacing and rhythm',13,True,'#514CBE')
box(32,542,531,'Hallo! Viele Grüße aus Berlin.')
text(32,804,'Export this page as a Goodnotes document (.goodnotes) to preserve your pen strokes.',11)
c.save()
