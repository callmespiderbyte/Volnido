#!/usr/bin/env python3
"""add.py texts.json DIR: puts DIR/<language> (one line per text, plural forms split by " | ") into lang/<language>.json"""
import json,os,sys
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));K=json.load(open(sys.argv[1]));P={k for k,_ in json.load(open(H+'/out/i18n/messages.json'))['p']}
for l in sorted(os.listdir(sys.argv[2])):
    v=[x.rstrip('\n') for x in open(f'{sys.argv[2]}/{l}',encoding='utf-8') if x.strip()]
    if len(v)!=len(K):sys.exit(f'{l}: {len(v)} lines, {len(K)} texts')
    f=f'{H}/lang/{l}.json';d=json.load(open(f,encoding='utf-8'))
    for k,x in zip(K,v):d[k]=x.split(' | ') if k in P else x
    json.dump(d,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
