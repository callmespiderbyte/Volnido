#!/usr/bin/env python3
"""Turns plain translation lists into lang/*.json. python3 tools/tr.py en.txt de.1 de.2 ... out.json
Lists follow the order of en.txt, with a #number line every 50 texts. - leaves a text out, = keeps the English. #P: plurals, forms split by |. #X: English line, then its translation, plural forms split by |."""
import sys,json
en=[l.rstrip('\n').split('\t',1) for l in open(sys.argv[1],encoding='utf-8')];T=[x for k,x in en if k[0]!='P'];P=[x.split(' | ')[0] for k,x in en if k[0]=='P'];un=lambda s:json.loads('"'+s+'"') if '"' not in s else json.loads('"'+s.replace('\\"','"').replace('"','\\"')+'"')
D={};at=None;n=0;X=[]
for f in sys.argv[2:-1]:
    for l in open(f,encoding='utf-8'):
        l=l.rstrip('\n')
        if l.startswith('#') and (l[1:].isdigit() or l in('#P','#X')):
            if at=='T' and n%50 and n!=len(T):print(f,l,'block has the wrong length, at',n)
            if l[1:].isdigit():
                if int(l[1:])!=n and at=='T':print('!! at',l,'count is',n)
                n=int(l[1:]);at='T'
            else:at=l[1:];n=0
            continue
        if at=='T':
            if l=='':print('empty',f,n)
            if l not in('-','='):D[un(T[n])]=un(l)
            if l=='=':D[un(T[n])]=un(T[n])
            n+=1
        elif at=='P':D[un(P[n])]=[un(x) for x in l.split('|')];n+=1
        else:X.append(un(l))
D.update((a,b.split('|') if '|' in b else b) for a,b in zip(X[::2],X[1::2]));json.dump(D,open(sys.argv[-1],'w',encoding='utf-8'),ensure_ascii=False,indent=0);print(sys.argv[-1],len(D))
