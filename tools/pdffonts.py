#!/usr/bin/env python3
"""Fonts for invoice PDFs in Cyrillic, Japanese, Korean and Chinese: fixed weight, common characters only, as lib/pdf-xx.js.
Needs fonttools and the variable fonts from github.com/google/fonts (OFL): Onest.ttf, NotoSansJP.ttf, NotoSansKR.ttf, NotoSansSC.ttf. python3 tools/pdffonts.py folder"""
import sys,os,io,base64
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools import subset
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=H+'/mac/lib/'
def enc(codec,rng):
    s=set()
    for a in rng:
        for b in range(0xa1,0xff):
            try:s|=set(map(ord,bytes([a,b]).decode(codec)))
            except UnicodeDecodeError:pass
    return s
latin=set(range(0x20,0x7f))|set(range(0xa0,0x180))|set(range(0x218,0x21c))|{0x1e9e}|set(range(0x2010,0x2027))|{0x2030,0x2032,0x2033,0x2039,0x203a,0x20ac,0x20b4,0x20bd,0x20a9,0x2116,0x2122,0x2212,0xd7}
cyr=set(range(0x400,0x460))|{0x490,0x491}
full=set(range(0x3000,0x3020))|set(range(0xff01,0xff5f))|{0xffe0,0xffe5}
sets={'cyr':('Onest',(400,700),latin|cyr),
 'ja':('NotoSansJP',(450,),latin|cyr|full|set(range(0x3041,0x3100))|enc('euc_jp',range(0xa1,0xf5))|{0xff61+i for i in range(63)}),
 'ko':('NotoSansKR',(450,),latin|cyr|full|set(range(0xac00,0xd7a4))|set(range(0x3131,0x318f))),
 'zh':('NotoSansSC',(450,),latin|cyr|full|enc('gb2312',range(0xa1,0xf8)))}
for k in sys.argv[2:] or sets:
    n,ws,u=sets[k];out=[]
    for w in ws:
        f=inst(TTFont(f'{sys.argv[1]}/{n}.ttf'),{'wght':w});o=subset.Options();o.layout_features=[];o.hinting=False;o.name_IDs=[0,1,2,3,4,5,6,13,14];o.notdef_outline=True;o.drop_tables+=['GSUB','GPOS','GDEF','BASE','vhea','vmtx','VORG','STAT','DSIG']
        s=subset.Subsetter(o);s.populate(unicodes=u);s.subset(f);b=io.BytesIO();f.save(b);out.append(b.getvalue())
    open(f'{O}pdf-{k}.js','w').write(f'(window.PDFX??={{}}).{k}='+repr([base64.b64encode(x).decode() for x in out]).replace("'",'"')+'\n');print(k,[len(x) for x in out],len(f.getBestCmap()))
