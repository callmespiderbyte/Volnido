import sys
from PIL import Image
o,cols,*f=sys.argv[1:];cols=int(cols);im=[Image.open(x+'.png').convert('RGB') for x in f];w=900;im=[i.resize((w,int(i.height*w/i.width))) for i in im]
rows=[im[i:i+cols] for i in range(0,len(im),cols)];H=sum(max(i.height for i in r)+12 for r in rows);S=Image.new('RGB',(cols*(w+12),H),(200,60,60));y=0
for r in rows:
  for k,i in enumerate(r):S.paste(i,(k*(w+12),y))
  y+=max(i.height for i in r)+12
S.save(o+'.png')
