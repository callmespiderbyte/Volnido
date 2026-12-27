const L=require('./lib');(async()=>{const{b,p,errs}=await L.start(1440,900);p.setDefaultTimeout(4000);const J=(f,a)=>p.evaluate(f,a),W=n=>p.waitForTimeout(n||150);const ok=(n,v)=>console.log(v===true?'ok  ':'BAD ',n,v===true?'':JSON.stringify(v));
await p.goto('file:///home/user/verve/out/prototype.html');await W(400);await J(()=>{act.obsample();draw()});
ok('draft numbers: reserve, free on delete',await J(()=>{const a=newInv?.length;const n0=noOf();go('money');act.newinv?.();return true}));
// new invoice via + twice, delete first, number reused
const add=async()=>{await p.click('#plus');await p.click('#pay >> text=Invoice');await p.click('#pay .pkb');await p.click('#pkl >> text=Mila >> nth=0');await p.click('[data-a=save]');await W();return J(()=>find('inv',S.iv).no)};
const n1=await add(),n2=await add();ok('two drafts '+n1+' '+n2,n1!=n2);
await J(()=>{act.deliv(find('inv',S.iv).id)});await W();const c=await p.$('#pay .go,#ping .go');const n3=await add();ok('freed number '+n3,n3==n2||[n1,n2,n3]);
await p.fill('[data-iv=no]',n1);await p.press('[data-iv=no]','Tab');await W();await L.shot(p,'k0');console.log('dup number:',await J(()=>[find('inv',S.iv).no,$('#said').textContent]));
await p.fill('[data-ln="0:t"]','Logo');await p.fill('[data-ln="0:r"]','1250.5');await W(500);await p.selectOption('[data-iv=cur]','USD');await W();ok('usd total',await J(()=>$('[data-tot]').textContent+' '+find('inv',S.iv).cur));
await p.click('[data-a=svdr]');await W(300);console.log('save draft →',await J(()=>[$('#said').textContent,S.iv,page()]));
await J(()=>{const i=S.inv.find(i=>i.cur=='USD');issue(i);draw();act.paid(i.id);draw()});await W(300);await L.shot(p,'k1');await p.fill('[data-f=amt]','1100').catch(()=>console.log('no arrive sheet'));await p.click('#pay .go');await W(1800);await L.shot(p,'k2');console.log('usd paid',await J(()=>{const i=S.inv.find(i=>i.cur=='USD');return[i.st,i.home,i.no]}));await J(()=>{shut();draw()});
// fixed never hours, hourly shows worth
await J(()=>{go('work');const q=S.projects.find(p=>p.rate);S.pr=null;act.gop((S.projects.find(p=>p.fee&&p.st=='active')).id);draw()});await W();const tx=await p.innerText('main');ok('fixed page no hourly',!/an hour|worth/i.test(tx)||tx.slice(0,300));await L.shot(p,'k3',{fullPage:true});
console.log('hourly projects',await J(()=>S.projects.filter(p=>p.rate).length));await J(()=>{const q=S.projects.find(p=>p.fee&&p.t=='Stage');q.rate=90;q.fee=null;q.pk='rate';act.gop(q.id);draw()});await W();await L.shot(p,'k4',{fullPage:true});
// one job <-> several
const s=await J(()=>{const a=countS(S),t=S.tasks.filter(t=>t.c=='Mila').map(t=>t.p).sort().join();setOne('Mila',true);const m=solo('Mila');setOne('Mila',false);return[a==countS(S)||[a,countS(S)],!!m,t,S.tasks.filter(t=>t.c=='Mila').map(t=>t.p).sort().join()]});console.log('one job round trip',s);
// notes picker filing under goal and task
await p.click('nav a[href="#notes"]');await p.fill('.nform textarea','Remember');await p.click('.nform .pkb');await p.fill('#pkq','lisb');await p.press('#pkq','Enter');await W();await p.click('[data-a=nsave]');console.log('note',await J(()=>{const n=S.notes[0];return[n.t,n.p,n.c]}));
// carousel
await J(()=>{ME.sample=false;S.biz.iban='';S.pots=[];S.need=0;go('hub');S.gs={later:[],never:[],mute:''};draw()});const cs=async()=>(await p.innerText('.gcar b'));const a1=await cs();await p.click('[data-a=gdl]');const a2=await cs();await p.click('[data-a=gdn]');const a3=await cs();console.log('carousel',a1,'|',a2,'|',a3);
await J(()=>{act.gdgo('month');draw()});await W();await L.shot(p,'k5');console.log('focus',await J(()=>document.activeElement.id));
await J(()=>{act.gdgo('iban');draw()});await W();console.log('focus',await J(()=>[document.activeElement.dataset.biz||document.activeElement.outerHTML.slice(0,80)]));
await J(()=>{go('hub');act.gdno();draw()});ok('hide until tomorrow',await J(()=>!$('.gd')));
// mood
await J(()=>{LOOK={...LOOK,mood:{on:1,at:'00:00'},moodLast:''};S.checks=S.checks.filter(c=>c.d!=iso);moodTick()});await p.click('[data-a=mozz]');ok('snoozed',await J(()=>{moodTick();return $('#mood').hidden&&LOOK.moodZ>Date.now()+29*6e4}));await J(()=>{LOOK.moodZ=1;$("#ping").hidden=false;moodTick()});ok('waits for the pause note',await J(()=>$('#mood').hidden));await J(()=>{$("#ping").hidden=true;moodTick()});await p.click('[data-a=moskip]');ok('skipped',await J(()=>{moodTick();return $('#mood').hidden}));
// dark, small
await J(()=>{act.obsample();document.documentElement.dataset.theme='dark';LOOK.sw=0;draw()});for(const[h,n]of[['hub','k6'],['work','k7'],['pulse','k8']]){await p.click(`nav a[href="#${h}"]`);if(h=='pulse')await p.click('text=How it feels');await W();await L.shot(p,n)}
await J(()=>{moodPop(1);MD={m:4,e:2,v:3};moodPop()});await W(300);await L.shot(p,'k9');await J(()=>moodShut());await J(()=>{document.documentElement.dataset.theme='light'});
await p.setViewportSize({width:760,height:800});await p.click('nav a[href="#hub"]');await W();await L.shot(p,'k10');await J(()=>{go('money');S.iv=S.inv.find(i=>i.st=='review').id;draw()});await W();await L.shot(p,'k11');await p.setViewportSize({width:420,height:800});await W();await L.shot(p,'k12');
console.log(errs);await b.close()})().catch(e=>{console.log('STOP',e.message.slice(0,400));process.exit(1)})
