#!/usr/bin/env python3
"""New languages: python3 tools/new.py list.txt folder ja zh ... Lists in folder/xx.a, xx.b ... follow list.txt, with its #n lines every 50 and #P for plurals, forms split by |. Writes lang/xx.json and says where a block is off."""
import sys,re,glob,json,os
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));un=lambda s:json.loads('"'+s.replace('"','\\"')+'"')
def blocks(ls):
    B={};k=None
    for l in ls:
        if re.fullmatch(r'#(\d+|P)',l):k=l[1:];B[k]=[]
        elif k:B[k].append(l)
    return B
rd=lambda f:open(f,encoding='utf-8').read().rstrip('\n').split('\n')
E=blocks(rd(sys.argv[1]))
for l in sys.argv[3:]:
    T=blocks([x for f in sorted(glob.glob(f'{sys.argv[2]}/{l}.?')) for x in rd(f)]);D={}
    for k,v in E.items():
        t=T.get(k,[])
        if len(t)!=len(v):print(l,k,'has',len(t),'needs',len(v));continue
        for a,b in zip(v,t):D[un(a.split(' | ')[0]) if k=='P' else un(a)]=[un(x) for x in b.split('|')] if k=='P' else un(b)
    json.dump(D,open(f'{H}/lang/{l}.json','w',encoding='utf-8'),ensure_ascii=False,indent=0);print(l,len(D))
