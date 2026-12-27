const{start,shot}=require('./lib');(async()=>{const{b,p,errs}=await start(1440,1000);await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(1700);
const E=f=>p.evaluate(f),log=async(n,f)=>console.log(n,JSON.stringify(await E(f)));
await shot(p,'q1');
// blank studio, logic
await E(()=>{fresh();S.name='x';S.clients.Acme=0;S.info.Acme={email:'a@b.co'};go('work');openAdd({kind:'project',c:'Acme',t:'Site',amt:'1000'})});
await p.click('[data-i="price:fee"]');await p.click('[data-i="A|mid"]');await p.waitForTimeout(100);await shot(p,'q2');
await p.fill('[data-pl$="|amt"] >> nth=0','25%');await p.keyboard.press('Tab');await p.waitForTimeout(80);
await p.fill('[data-pl$="|amt"] >> nth=1','333.33');await p.keyboard.press('Tab');await p.fill('[data-f=end]',await E(()=>plus(60)));await p.keyboard.press('Tab');await p.waitForTimeout(80);await shot(p,'q3');
await p.click('[data-a=save]');await p.waitForTimeout(150);
await log('after add: deposit draft',()=>[S.inv.map(i=>[i.t,i.amt,i.st,i.sd,i.pp]),planOf(S.projects[0]).map(r=>[r.n,r.amt,r.d,!!r.inv]),past.map(x=>x[1])]);
await shot(p,'q4',{fullPage:true});
await E(()=>act.undo());await log('undo',()=>[S.projects.length,S.inv.length,past.length,future.length]);
await E(()=>{step(future,past)});await log('redo',()=>[S.projects.length,S.inv.length]);
await E(()=>{act.deliv(S.inv[0].id);draw()});await log('deleted, not remade',()=>[S.inv.length,billable(S.projects[0]).map(r=>r.amt),toBill().map(x=>[x.k,x.s,x.amt])]);
await E(()=>{S.projects[0].st='done';draw()});await log('done -> one draft',()=>[S.inv.map(i=>[i.t,i.amt,i.lines]),cash(S.projects[0]).rest,toBill().map(x=>[x.t,x.s,x.amt])]);
await E(()=>{S.projects[0].st='active';draw()});await log('reopen keeps',()=>[S.inv.length]);await E(()=>{S.projects[0].st='done';draw()});await log('done again',()=>S.inv.length);
// hourly with deposit, over
await E(()=>{S.projects.push({id:S.next++,t:'Hr',c:'Acme',start:iso,end:plus(20),fee:null,rate:80,hi:10,or:100,pk:'rate',st:'active',note:''});const q=S.projects.at(-1);S.tasks.push({id:S.next++,t:'Work',c:'Acme',p:'Hr',log:[[iso,480]],dep:[],rel:[],st:'progress'});draw();act.gop(q.id);S.edit=true;draw()});
await p.click('.plw [data-i$="|dep"]');await p.waitForTimeout(60);await shot(p,'q5');await log('no draft while editing',()=>S.inv.length);
await p.fill('[data-pl$="|amt"]','200');await p.keyboard.press('Tab');await p.click('[data-a=edit]');await p.waitForTimeout(100);
await log('hourly deposit',()=>[S.inv[0].t,S.inv[0].amt,hoursNote(S.projects[1])]);
await E(()=>{S.tasks[0].log[0][1]=750;S.projects[1].st='done';draw()});await log('hourly final',()=>[S.inv[0].lines,S.inv[0].amt,cash(S.projects[1]),otOf(S.projects[1])]);
await E(()=>act.inv(S.inv[0].id));await p.click('[data-a=addot]');await log('ot',()=>[S.inv[0].amt,cash(S.projects[1]).rest,otOf(S.projects[1]).left]);
// monthly
await E(()=>{const n=new Date(TODAY);S.projects.push({id:S.next++,t:'Mo',c:'Acme',start:iso,end:plus(100),fee:1000,rate:null,pk:'fee',st:'active',note:''});act.gop(S.projects.at(-1).id);S.edit=true;draw()});await p.click('.plw [data-i$=":month"]');await p.waitForTimeout(60);await shot(p,'q6');await log('monthly',()=>planOf(S.projects.at(-1)).map(r=>[r.amt,r.d]));
await p.fill('[data-pl$="|n"]','3');await p.keyboard.press('Tab');await p.fill('[data-pl$="|first"]',await E(()=>plus(-3)));await p.keyboard.press('Tab');await p.click('[data-a=edit]');await log('monthly3',()=>[planOf(S.projects.at(-1)).map(r=>[r.amt,r.d,!!r.inv]),S.inv[0].sd,toBill().map(x=>[x.t,x.d,x.amt])]);
await E(()=>{S.projects.at(-1).st='done';draw()});await log('done, future months stay',()=>[S.inv.length,billable(S.projects.at(-1)).length]);
// hourly monthly
await E(()=>{const q={id:S.next++,t:'HM',c:'Acme',start:plus(-40),end:null,fee:null,rate:50,pk:'rate',st:'active',note:'',pp:{k:'month',parts:[{id:'a',roll:1,at:'date',on:plus(-1)}]}};S.projects.push(q);S.tasks.push({id:S.next++,t:'W2',c:'Acme',p:'HM',log:[[plus(-3),600]],dep:[],rel:[],st:'progress'});draw()});await log('roll',()=>[S.inv[0].t,S.inv[0].amt,planOf(S.projects.at(-1)).map(r=>[r.n,r.amt,r.d])]);
await E(()=>{S.tasks.at(-1).log.push([iso,60]);draw()});await log('roll more',()=>[cash(S.projects.at(-1)).rest,toBill().length]);
// schedule, snooze, follow up
await E(()=>go('hub'));await p.waitForTimeout(100);await shot(p,'q7',{fullPage:true});const n0=await E(()=>toBill().length);await p.click('[data-w=out] .mm');await p.click('#mnu [data-a=msch]');await p.fill('#pay [data-f=on]',await E(()=>plus(20)));await shot(p,'q8');await p.click('#pay [data-a=save]');await p.waitForTimeout(80);console.log('sched',n0,await E(()=>toBill().length));
await p.click('[data-w=out] .mm');await p.click('#mnu [data-a=mnap]');console.log('snooze',await E(()=>toBill().length));
await E(()=>act.follow(S.inv[0].id)).catch(e=>console.log('follow draft',e.message.slice(0,80)));
await E(()=>{shut();LOOK={...LOOK,size:'l'};keep();act.look();ST='look';lookSheet()});await shot(p,'q9');await E(()=>{ST='data';LOOK.ax={ev:'week',dir:'/Users/x/Exports',last:iso};lookSheet()});await shot(p,'q10');await E(()=>{act.obsample();draw()});await p.waitForTimeout(100);await shot(p,'q11');await E(()=>{LOOK.size='s';LOOK.mode='dark';keep();act.goc('Harbour Conf')});await shot(p,'q12');await p.keyboard.press('Control+k');await p.keyboard.type('inv');await shot(p,'q13');
console.log(errs);await b.close()})()
