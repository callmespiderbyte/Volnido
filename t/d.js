const L=require('./lib'),fs=require('fs');(async()=>{const{b,p,errs}=await L.start(1440,900,{acceptDownloads:true});p.setDefaultTimeout(4000);const W=n=>p.waitForTimeout(n||250);const J=(f,a)=>p.evaluate(f,a);
await p.goto('file:///home/user/verve/out/prototype.html');await W(400);await J(()=>{act.obsample();draw()});
const step=async(n,f,o)=>{const k=errs.length;try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n').slice(0,3).join(' | '))}await W(400);await L.shot(p,n,o);if(errs.length>k)console.log(n,errs.slice(k))};
console.log(await J(()=>[...document.querySelectorAll('.bar.two')].map(n=>[n.outerHTML,...[...n.children].map(x=>x.getBoundingClientRect().left+' '+x.getBoundingClientRect().width)])));
await step('d1',async()=>{await p.click('nav a[href="#money"]');await p.click('.sub3 >> text=Details');await p.setInputFiles('[data-file=logo]','logo.svg');await W(600)},{fullPage:true});
console.log(await J(()=>[S.biz.acc,S.biz.lg,FILES[S.biz.logo]&&[FILES[S.biz.logo].w,FILES[S.biz.logo].h]]));
await step('d2',async()=>{await J(()=>{S.iv=S.inv.find(i=>i.st=='review').id;const i=find('inv',S.iv);i.lines=[{t:'Icon set',x:'– Twelve icons\n– Two sizes',k:'fix',q:1,r:900},{t:'Extra round',k:'hr',q:3,r:80}];i.ch='Please transfer the amount in EUR. Bank charges are paid by the client.';issue(i);draw()})},{fullPage:true});
const pdf=await J(async()=>{const x=await pdfOf(find('inv',S.iv));return await b64(x)});fs.writeFileSync('s/inv.pdf',Buffer.from(pdf,'base64'));
const pdf2=await J(async()=>{const i=structuredClone(find('inv',S.iv));i.lines=Array.from({length:24},(_,k)=>({t:'Item '+(k+1)+' with a rather long description that wraps over the line because it goes on and on',x:'– one\n– two',k:'fix',q:1,r:10*k}));return await b64(await pdfOf(i))});fs.writeFileSync('s/inv2.pdf',Buffer.from(pdf2,'base64'));
await step('d3',async()=>{await p.click('#plus')});
await step('d4',async()=>{const t=await p.$$('#pay .seg3 button, #pay .chip');console.log(await J(()=>[...document.querySelectorAll('#pay button')].map(x=>x.textContent)));await p.click('#pay >> text=Client')});
await b.close()})()
