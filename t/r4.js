const{start,shot}=require('./lib');(async()=>{const{b,p,errs}=await start(1440,1000);await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(400);const E=(f,a)=>p.evaluate(f,a);
await E(()=>openAdd({kind:'project',c:'Mila',t:'Plan'}));await p.click('[data-i="price:fee"]');await p.click('[data-i="A|dep"]');await p.type('[data-f=amt]','800');console.log('live',await p.inputValue('[data-pl$="|amt"]'));await p.keyboard.press('Tab');
await p.click('[data-i="price:rate"]');console.log('hourly',await E(()=>JSON.stringify(A.pp.parts.map(x=>[x.amt,x.pct,x.at]))));await p.click('[data-i="A|own"]');await p.click('[data-a=pladd]');await p.click('[data-a=pldel]');await p.click('[data-i="price:free"]');console.log(await E(()=>A.pp));
await p.click('[data-i="price:fee"]');await p.click('[data-a=save]');await p.waitForTimeout(200);console.log('saved',await E(()=>S.projects.at(-1).t));
// search edge cases
for(const q of ['é (','2026-01','zzz','text size','lisbon']){await p.keyboard.press('Control+k');await p.keyboard.type(q);console.log(q,await E(()=>FD.l.slice(0,3).map(x=>x[2]).join('|')));if(q=='lisbon'||q=='text size'){await p.keyboard.press('Enter');console.log(await E(()=>[page(),S.mtab,S.open,ST,$('#pay').hidden]+''));await E(()=>shut())}else await p.keyboard.press('Escape')}
await p.keyboard.press('Control+k');console.log('recent',await E(()=>FD.l.map(x=>x[2])+''));await p.keyboard.press('Escape');
// every kind opens
const kinds=await E(()=>{const a=findAll(),o={};a.forEach(x=>o[x[0].split(/[:|]/).slice(0,x[0][0]=='f'?2:1).join(':')]??=x[0]);return o});for(const k in kinds){await E(k=>{FD={q:'',l:[[k]],at:0,all:[]};findGo(0)},kinds[k]);await p.waitForTimeout(30);await E(()=>{S.task=null;shut();draw()})}console.log(Object.keys(kinds)+'');
// follow-up mail and overdue menu
await E(()=>go('hub'));await p.click('[data-w=out] .mm[data-i^="s:"]');console.log('menu',await p.innerText('#mnu'));await p.click('#mnu [data-a=follow]');console.log((await p.inputValue('#pay [data-f=body]')).slice(0,120));await p.click('[data-a=mailgo]');await p.waitForTimeout(100);
// all undo steps back
for(let k=0;k<20;k++)await E(()=>past.length&&act.undo());console.log('undone',await E(()=>[past.length,S.projects.length,S.inv.length]+''));
// copy with tasks, 1-job client with plan and hours
await E(()=>{act.copyp(projOf('Harbour Conf','Website').id)});await p.click('[data-ot="0"]');await p.click('[data-a=save]');await p.waitForTimeout(150);console.log('copied',await E(()=>JSON.stringify([S.projects.at(-1),ofProj(S.projects.at(-1)).map(t=>t.t),S.inv.length])));
await E(()=>{S.clients.Solo=0;const q=setOne('Solo',true);q.fee=500;draw();act.goc('Solo');S.edit=true;draw()});await p.click('.plw [data-i$="|dep"]');await p.click('[data-a=edit]');await p.waitForTimeout(150);console.log('solo',await E(()=>JSON.stringify([S.inv[0].t,S.inv[0].lines])));await shot(p,'u1');
console.log(errs);await b.close()})()
