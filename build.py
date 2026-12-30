#!/usr/bin/env python3
"""Puts src/ together. out/prototype.html is the browser prototype with the example studio,
out/app/index.html is the page inside the Mac app: no example data, everything local."""
import os,json,re,subprocess,base64
H=os.path.dirname(os.path.abspath(__file__));R=lambda f:open(H+'/src/'+f,encoding='utf-8').read();VER,BUILT='0.9.5','30 Dec 2026'
css,body,js,sample=R('style.css'),R('body.html'),R('app.js'),R('sample.js')
assert js.count('/*SAMPLE*/')==1 and js.count('/*AI*/')==1;js=js.replace('/*AI*/',R('ai.js')+R('ask.js')+R('chats.js')).replace('/*LEARN*/',R('learn.js')+R('imp.js')+R('move.js')+R('mark.js')+R('icons.js')+R('leads.js')+R('einv.js'))
# Languages: tools/i18n.js swaps every visible text for a number; lang/*.json holds the translations by their English text
I=H+'/out/i18n/';os.makedirs(I,exist_ok=True);open(I+'in.js','w',encoding='utf-8').write(js)
subprocess.run(['node',H+'/tools/i18n.js',I+'in.js',H+'/src/body.html',I+'out.js',I+'out.html',I+'messages.json'],check=True)
js=open(I+'out.js',encoding='utf-8').read();body=open(I+'out.html',encoding='utf-8').read();M=json.load(open(I+'messages.json',encoding='utf-8'));TR={}
holes=lambda s:sorted(re.findall(r'\{\w+\}',s))
for l in ('de','fr','es','it','pt','nl','pl','ja','zh','ko','uk','ru','sv'):
    f=H+f'/lang/{l}.json'
    if not os.path.exists(f):continue
    d=json.load(open(f,encoding='utf-8'));miss=[k for k in M['t'] if k not in d]+[k for k,_ in M['p'] if k not in d];old=[k for k in d if k not in M['t'] and k not in [x[0] for x in M['p']]]
    bad=[k for k in M['t'] if k in d and sorted(set(holes(k)))!=sorted(set(holes(d[k])))]+[k for k,_ in M['p'] if k in d and (len(d[k])!={'pl':3,'uk':3,'ru':3,'ja':1,'zh':1,'ko':1}.get(l,2) or any(set(holes(k))-{'{0}'}-set(holes(x)) for x in d[k]))]
    if miss or old or bad:print(l,'missing',len(miss),miss[:5],'unused',len(old),old[:5],'values differ',bad[:20])
    TR[l]={'t':[d.get(k,0) for k in M['t']],'p':{k:d[k] for k,_ in M['p'] if k in d}}
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</','<\\/').replace('\u2028','\\u2028')
lang=R('lang.js');assert '/*MSG*/[]' in lang and '/*TRL*/{}' in lang and '/*PDFF*/null' in lang
js=lang.replace('/*MSG*/[]',J(M['t'])).replace('/*TRL*/{}',J(TR)).replace('/*PDFF*/null',J([base64.b64encode(open(H+f'/fonts/invoice-{w}.ttf','rb').read()).decode() for w in (400,700)]))+js
assert js.count('const ASK={}')==1;js=js.replace('const ASK={}','const ASK='+J(json.load(open(H+'/tools/ask.json',encoding='utf-8'))))  # wordings of everyday questions
os.makedirs(H+'/out/app',exist_ok=True)
page=lambda head,body,js:f'<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n{head}\n<style>\n{css}\n</style>\n</head>\n<body>\n{body}\n<script>\n{js}\n</script>\n</body>\n</html>\n'
META='<meta name="claude:search" content="Clickable prototype of Offlance, a radically minimal app for freelancers. Clients, projects, tasks, timer, invoices, regular income, costs, savings and notes, with widgets you arrange yourself.">'
open(H+'/out/prototype.html','w',encoding='utf-8').write(page('<title>Offlance prototype</title>\n'+META+'\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&display=swap">',body,js.replace('/*SAMPLE*/',sample).replace('/*SAMPLE2*/','seed3();')))
end=re.search(r'<p id="end".*?</p>',body).group()
a=js.replace('/*SAMPLE*/','').replace('/*SAMPLE2*/','')
for u,l in(('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','lib/jspdf.umd.min.js'),('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','lib/jszip.min.js')):assert u in a;a=a.replace(u,l)
assert 'https://' not in a.replace('https://www.w3.org','') or print('check links:',[x[:60] for x in a.split('https://')[1:]])is None
open(H+'/out/app/index.html','w',encoding='utf-8').write(page(f'<title>Offlance</title>\n<link rel="stylesheet" href="lib/font.css">\n<script src="data.js"></script>\n<script>window.VERVE??={{version:"{VER}",built:"{BUILT}",broken:true,data:null}}</script>',body.replace(end,''),a))
print({f:os.path.getsize(H+'/out/'+f)for f in('prototype.html','app/index.html')})
import shutil
shutil.copytree(H+'/mac/lib',H+'/out/app/lib',dirs_exist_ok=True)
