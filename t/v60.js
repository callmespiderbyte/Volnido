// Savings: the split per payment, by hand, undo, delete.
const M=require('./mac'),L=require('./lib'),fs=require('fs');let bad=0;const T=(n,a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!=y)bad++;console.log(x==y?'ok  ':'FAIL',n,x==y?'':x+' want '+y)};
(async()=>{const dir='/tmp/v60';fs.rmSync(dir,{recursive:true,force:true});const X=await M.open(dir,'/home/user/verve/out/app','0.9.0'),{p,errs}=X,E=(f,a)=>p.evaluate(f,a),W=(n=120)=>p.waitForTimeout(n);
await E(()=>{obShut();fresh();S.name='x';S.need=3000;S.tax=20;S.guide=false;S.clients.Direct=0;S.info.Direct={pay:{dir:1,taxed:1}};S.clients.Inv=0;shut();S.mtab='overview';go('money')});await W();
await p.fill('#ask','Trip');await p.click('[data-a=qadd]');T('asks amount',await p.innerText('#hint'),'How much do you want to save?');
await p.fill('#qamt','5000');await p.fill('#qpc','120');await p.click('[data-a=qadd]');T('share limit',await p.innerText('#hint'),'Your other goals leave 100% free.');await L.shot(p,'60a');
await p.fill('#qpc','10');await p.press('#qpc','Enter');await W();await p.fill('#ask','Laptop');await p.fill('#qamt','60');await p.click('[data-a=qadd]');await W();
T('goals',await E(()=>S.pots.map(p=>[p.t,p.goal,p.has,p.pc])),[['Trip',5000,0,10],['Laptop',60,0,0]]);
// money received
await p.click('[data-a=rcv][data-i="newc:"]');await p.selectOption('[data-f=c]','Direct');await p.fill('[data-f=amt]','1000');await p.click('#pay [data-a=save]');await W(1800);
const st=()=>E(()=>[S.got,...S.pots.map(p=>p.has)]);T('direct payment fills the goal',await st(),[900,100,0]);await L.shot(p,'60b');
await p.fill('[data-cut]:nth-of-type(1)','250');T('live change',await st(),[750,250,0]);
await p.locator('[data-cut]').nth(1).fill('500');T('not over the goal',await st(),[690,250,60]);await p.locator('[data-cut]').nth(1).press('Tab');T('box corrected',await p.locator('[data-cut]').nth(1).inputValue(),'60');T('to live on',await p.innerText('#splm'),await E(()=>eur(690)));await L.shot(p,'60c');
await p.click('#pay .act [data-a=close]');await W();T('one undo step',await E(()=>past.length),3);await L.shot(p,'60d');
await p.click('#undo');await W();T('undo takes it all back',[...await st(),await E(()=>S.pays.length)],[0,0,0,0]);await E(()=>step(future,past));await W();T('redo',await st(),[690,250,60]);
// undo inside the sheet after a change
await p.click('[data-a=rcv][data-i="newc:"]');await p.selectOption('[data-f=c]','Direct');await p.fill('[data-f=amt]','500');await p.click('#pay [data-a=save]');await W(300);await p.fill('[data-cut]','1');await p.click('#pay [data-a=undo]');await W();T('undo in the sheet',[...await st(),await E(()=>S.pays.length)],[690,250,60,1]);
// invoice, 20% tax
await E(()=>{const i=newInv({c:'Inv',lines:[{t:'Work',k:'fix',q:1,r:1000}]});i.st='sent';i.due=iso;pay(i)});await W(300);T('invoice after tax',await st(),[690+720,330,60]);await p.fill('[data-cut]','0');T('none this time',await st(),[1490,250,60]);T('invoice keeps it',await E(()=>[S.inv[0].cnt,S.inv[0].cuts]),[800,undefined].map(x=>x??null));
await p.fill('[data-cut]','100');await p.click('#pay .act [data-a=close]');await W();await E(()=>{wipeSheet('inv:'+S.inv[0].id);wipeGo()});await W();T('delete invoice',await st(),[690,250,60]);
// not arrived takes savings back; the tax answer changes
await E(()=>{A={k:'pay:'+S.pays[0].id};act.rcv('pay:'+S.pays[0].id);recSave(1)});await W();T('did not arrive',await st(),[0,0,0]);await p.keyboard.press('Escape');await E(()=>act.undo());await W();T('back',await st(),[690,250,60]);
// by hand
await E(()=>{S.open=S.pots[0].id;draw()});await p.click('[data-a=pmv][data-i=in]');await p.fill('#pmn','75,50');await L.shot(p,'60e');await p.click('[data-a=pmgo]');await W();T('added by hand',await st(),[690,325.5,60]);
await p.click('[data-a=pmv][data-i=out]');await p.fill('#pmn','9999');await p.click('[data-a=pmgo]');T('not more than there is',await st(),[690,325.5,60]);await p.fill('#pmn','25.5');await p.click('[data-a=pmgo]');await W();T('taken out',await st(),[690,300,60]);
await E(()=>{S.notes.push({id:S.next++,t:'n',p:'Trip',on:iso,files:[]})});await p.fill('#ptn','Lisbon');await p.press('#ptn','Tab');await W();T('rename',await E(()=>[S.pots[0].t,S.notes[0].p]),['Lisbon','Lisbon']);
await p.click('[data-a=pdel]');await W();T('deleted',await E(()=>S.pots.length),1);await p.click('#undo');await W();T('undo delete',await E(()=>S.pots.length),2);
T('page errors',errs,[]);console.log(bad,'failed');process.exit(bad?1:0)})();
