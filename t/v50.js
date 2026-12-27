// 0.5: languages. Run after python3 build.py
const L=require('./lib'),fs=require('fs');(async()=>{let bad=0;const ok=(n,c,x)=>{if(!c){bad++;console.log('FAIL',n,JSON.stringify(x)?.slice(0,400))}else console.log('ok  ',n)};
const{b,p,errs}=await L.start(1300,900);await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(300);
// numbers and days
const T={de:['morgen','freitag'],fr:['demain','vendredi'],es:['mañana','viernes'],it:['domani','venerdì'],pt:['amanhã','sexta'],nl:['morgen','vrijdag'],pl:['jutro','piątek']};
const en=await p.evaluate(()=>[whenOf('tomorrow'),whenOf('friday')]);
for(const l in T){const r=await p.evaluate(([l,t])=>{act.lang(l);return{h:document.documentElement.lang,d:t.map(whenOf),n:numOf('1.234,50'),m:numOf('1234.5'),nav:document.querySelector('header nav').textContent}},[l,T[l]]);ok(l+' days',r.d[0]==en[0]&&r.d[1]==en[1],[r,en]);ok(l+' number',r.n==1234.5&&r.m==1234.5,r);ok(l+' lang',r.h.startsWith(l),r)}
await p.evaluate(()=>act.lang('en'));ok('back to English',(await p.evaluate(()=>document.querySelector('header nav').textContent)).includes('Business'));
// client language: paper, mail, sent stays

const cp=require('child_process'),W={de:'Rechnung',fr:'Facture',es:'Factura',it:'Fattura',pt:'Fatura',nl:'Factuur',pl:'Faktura',en:'Invoice'};
for(const l in W){const r=await p.evaluate(async l=>{S=structuredClone(SAMPLE);migrate(2);act.lang('en');const i=S.inv.find(i=>i.st=='review'&&i.c);(S.info[i.c]??={}).lang=l;const m=['send','remind','follow'].map(k=>(mail(k,i,i.c),structuredClone(A))).map(x=>typeof x=='string'?x:JSON.stringify(x)),lang=lgOf(i);i.lines[0].t+=' żółw';const buf=async()=>{const o=await pdfOf(i),u=new Uint8Array(o.arrayBuffer?await o.arrayBuffer():o);let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)};const pdf=await buf();issue(i);S.info[i.c].lang=l=='de'?'fr':'de';return{m,A:JSON.stringify(A),lang,after:lgOf(i),pdf,ui:LG}},l);
 fs.writeFileSync('/tmp/pdf/'+l+'.pdf',Buffer.from(r.pdf,'base64'));const t=cp.execSync('pdftotext -layout /tmp/pdf/'+l+'.pdf -').toString();ok(l+' pdf',t.toLowerCase().includes(W[l].toLowerCase())&&t.includes('żółw'),t);ok(l+' sent keeps',r.lang==l&&r.after==l&&r.ui=='en',[r.lang,r.after,r.ui]);console.log(r.m[1]||r.A)}
// language survives saving, and restart text
await p.evaluate(()=>act.lang('pl'));await p.reload();await p.waitForTimeout(400);console.log('after reload',await p.evaluate(()=>LG));
console.log(errs);console.log(bad,'failed');await b.close()})()
