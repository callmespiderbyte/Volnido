const L=require('./lib');(async()=>{const{b,p,errs}=await L.start(1300,860);await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(400);const E=(f,a)=>p.evaluate(f,a),W=()=>p.waitForTimeout(120);
let bad=0;const T=(n,a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!=y)bad++;console.log(x==y?'ok  ':'FAIL',n,x==y?'':x+' want '+y)};
const blank=()=>E(()=>{fresh();S.name='x';S.need=1050;S.tax=30;S.clients.Reg=0;S.info.Reg={};draw()});
const pay=async(o)=>{await E(()=>act.goc('Reg'));await W();await p.click('[data-a=reg]');for(const k of o.set)await p.click(`#pay [data-i="${k}"]`);if(o.amt)await p.fill('#pay [data-f=amt]',o.amt);if(o.from)await p.fill('#pay [data-f=from]',o.from);if(o.shot)await L.shot(p,o.shot,{fullPage:true});await p.click('#pay [data-a=save]');await W()};
const ym1=await E(()=>ym+'-01');
// A: regular 3000, already taxed
await blank();await pay({set:['dir:1','tx:1','same:1'],amt:'3000',from:ym1,shot:'z1'});await L.shot(p,'z2');
T('A due',await E(()=>S.pays.map(x=>[x.st,x.amt,x.tax])),[['due',3000,'after']]);T('A no draft',await E(()=>S.inv.length),0);T('A not counted yet',await E(()=>S.got),0);
T('A expected',await E(()=>expected()[0]),3000);
await E(()=>{act.to('money')});await W();await L.shot(p,'z3',{fullPage:true});await E(()=>go('hub'));await W();await L.shot(p,'z4');
await p.click('.stb[data-a=rcv]');await W();await L.shot(p,'z5');T('A day',await p.inputValue('#pay [data-f=on]'),ym1);await p.click('#pay [data-a=save]');await W();
T('A got full',await E(()=>[S.got,S.pays[0].st,expected()[0]]),[3000,'in',0]);await L.shot(p,'z6');
await E(()=>act.undo());T('A undo',await E(()=>[S.got,S.pays[0].st]),[0,'due']);await E(()=>step(future,past));T('A redo',await E(()=>S.got),3000);
// change it, not arrived, delete
await E(()=>act.to('money'));await W();await L.shot(p,'z7',{fullPage:true});await E(()=>act.rcv('pay:'+S.pays[0].id));await p.fill('#pay [data-f=amt]','2500');await L.shot(p,'z8');await p.click('#pay [data-a=save]');T('A change',await E(()=>S.got),2500);
await E(()=>act.rcv('pay:'+S.pays[0].id));await p.click('[data-a=recno]');T('A not arrived',await E(()=>[S.got,S.pays[0].st]),[0,'no']);
await E(()=>act.undo());await E(()=>act.rcv('pay:'+S.pays[0].id));await p.click('#pay [data-a=rid]');await L.shot(p,'z9');await p.click('[data-a=ridgo]');T('A wiped, not remade',await E(()=>{accrue();draw();return[S.got,S.pays.length]}),[0,0]);
// next month early
T('A next',await E(()=>moneyIn().map(x=>x.go[0]+x.d)),[await E(()=>'goc'+isoOf(new Date(YR,TODAY.getMonth()+1,1)))].concat(await E(()=>{const d=isoOf(new Date(YR,TODAY.getMonth()+2,1));return d<=plus(62)&&d<=eom?['goc'+d]:[]})));
await E(()=>act.rcv(moneyIn()[0].b[1]));await p.click('#pay [data-a=save]');await W();T('A early',await E(()=>[S.got,S.pays.length,moneyIn()[0].d>isoOf(new Date(YR,TODAY.getMonth()+1,1))]),[3000,1,true]);
// not taxed
await blank();await pay({set:['dir:1','tx:0','same:1'],amt:'1000',from:ym1});await E(()=>{act.rcv('pay:'+S.pays[0].id);act.save()});T('B taxed',await E(()=>S.got),700);
await pay({set:['tx:1']});T('B switch to taxed',await E(()=>[S.got,S.pays.length]),[1000,1]);
await pay({set:['same:0']});T('B stop keeps received',await E(()=>[S.got,S.pays.length,moneyIn().length]),[1000,1,0]);
// started months ago: old months count as in
await blank();await pay({set:['dir:1','tx:1','same:1'],amt:'10',from:await E(()=>isoOf(new Date(YR,TODAY.getMonth()-3,1)))});T('C past',await E(()=>[S.pays.map(x=>x.st),S.got]),[['in','in','in','due'],0]);
// C2: monthly project with invoices, drafts, then switch
await blank();await E(()=>{S.projects.push({id:S.next++,t:'Design',c:'Reg',start:iso,end:null,fee:3000,rate:null,pk:'fee',st:'active',note:'',pp:{k:'month',m:1,open:1,from:ym+'-01',parts:[{id:'a',at:'date',on:ym+'-01'}]}});draw()});
T('D draft',await E(()=>S.inv.map(i=>[i.st,i.amt])),[['review',3000]]);await E(()=>act.goc('Reg'));await W();await L.shot(p,'z10',{fullPage:true});
await pay({set:['dir:1','tx:1'],shot:'z11'});T('D switched',await E(()=>[S.inv.length,S.pays.map(x=>[x.st,x.amt,x.p])]),[0,[['due',3000,'Design']]]);
await E(()=>{draw();draw()});T('D no doubles',await E(()=>[S.inv.length,S.pays.length]),[0,1]);await L.shot(p,'z12',{fullPage:true});
await p.click('.stb[data-a=rcv]');await p.click('#pay [data-a=save]');await W();T('D got',await E(()=>[S.got,S.pays.length,S.inv.length]),[3000,1,0]);
await E(()=>act.gop(S.projects[0].id));await W();await L.shot(p,'z13',{fullPage:true});await p.click('[data-a=edit]');await W();await L.shot(p,'z14',{fullPage:true});await E(()=>{S.edit=false;act.gop(S.projects[0].id);S.projects[0].t='New name';});
await E(()=>act.undo());
await pay({set:['dir:0']});T('D back to invoices',await E(()=>[S.inv.length,S.pays.length]),[0,1]);
// one-off, direct client, project fee finished
await blank();await E(()=>{S.info.Reg.pay={dir:1,taxed:0};S.projects.push({id:S.next++,t:'Logo',c:'Reg',start:iso,end:null,fee:500,rate:null,pk:'fee',st:'active',note:''});draw()});await E(()=>{S.projects[0].st='done';draw()});T('E due',await E(()=>[S.pays.map(x=>[x.st,x.amt]),S.inv.length,moneyIn().length]),[[['due',500]],0,1]);
await E(()=>{act.rcv('pay:'+S.pays[0].id);act.save();draw()});T('E got',await E(()=>[S.got,cash(S.projects[0]).rest,moneyIn().length]),[350,0,0]);
await E(()=>act.gop(S.projects[0].id));await p.click('[data-a=rcv]:text("Money received")');await p.fill('#pay [data-f=amt]','99,50');await p.click('#pay [data-a=save]');T('E extra',await E(()=>[S.got,S.pays.length]),[419.65,2]);
// from Business, choose client
await E(()=>act.to('money'));await W();await p.click('[data-a=rcv]:text("Money received")');await L.shot(p,'z15');await p.click('#pay [data-a=save]');T('F needs client',await E(()=>document.querySelector('#pay [role=alert]').innerText),'Choose a client.');await p.selectOption('#pay [data-f=c]','Reg');await p.fill('#pay [data-f=amt]','100');await p.click('#pay [data-a=save]');T('F',await E(()=>[S.got,S.pays.length]),[489.65,3]);
// other currency
await blank();await E(()=>{S.info.Reg={cur:'USD',pay:{dir:1,taxed:1}};S.projects.push({id:S.next++,t:'US',c:'Reg',start:iso,end:null,fee:500,rate:null,pk:'fee',st:'done',note:''});draw()});await E(()=>act.rcv('pay:'+S.pays[0].id));T('G empty',await p.inputValue('#pay [data-f=amt]'),'');await p.fill('#pay [data-f=amt]','450');await p.click('#pay [data-a=save]');T('G',await E(()=>[S.got,S.pays[0].amt,S.pays[0].home,cash(S.projects[0]).rest]),[450,500,450,0]);
// invoices: delete forever, savings goals
await blank();await E(()=>{S.pots.push({id:S.next++,t:'Car',goal:1000,has:0,pc:10});newInv({c:'Reg',p:'',t:'D',lines:[{t:'x',k:'fix',q:1,r:1000}]});draw();act.gotp(S.inv[0].id);act.save();act.close()});T('H paid',await E(()=>[S.got,S.pots[0].has]),[630,70]);const no=await E(()=>S.inv[0].no);
await E(()=>act.inv(S.inv[0].id));await W();await L.shot(p,'z16',{fullPage:true});await p.click('#v [data-a=rid]');await W();await L.shot(p,'z17');await p.click('#pay .act [data-a=close]');T('H kept',await E(()=>S.inv.length),1);await p.click('#v [data-a=rid]');await p.click('[data-a=ridgo]');await W();T('H gone',await E(()=>[S.inv.length,S.got,S.pots[0].has,S.iv]),[0,0,0,null]);T('H number not reused',await E(n=>noOf()!=n,no),true);await E(()=>act.undo());T('H undo',await E(()=>[S.inv.length,S.got,S.pots[0].has]),[1,630,70]);
// taxed client paying by invoice
await blank();await E(()=>{S.info.Reg.pay={dir:0,taxed:1};newInv({c:'Reg',p:'',t:'D',lines:[{t:'x',k:'fix',q:1,r:1000}]});draw();act.gotp(S.inv[0].id);act.save();act.close()});T('I invoice taxed',await E(()=>S.got),1000);
// retainer by invoice
await blank();await pay({set:['same:1'],amt:'800',from:await E(()=>iso)});T('J retainer',await E(()=>[S.inv.map(i=>[i.st,i.amt]),S.pays.length,moneyIn().length>=2]),[[['review',800]],0,true]);
// older data
await blank();await E(()=>{S.info.Reg={reg:{kind:'sal',amt:3000,every:'month',from:ym+'-01',to:null,tax:'after',net:null,done:iso}};S.clients.Two=0;S.info.Two={reg:{kind:'ret',amt:5,every:'month',from:ym+'-01',to:null,done:iso}};S.pays=[{id:9001,c:'Reg',d:ym+'-01',amt:3000,tax:'after',net:null,st:'in',rcs:[]}];S.got=3000;migrate(2);draw()});T('K migrate',await E(()=>[S.info.Reg.pay,S.info.Two.pay,S.got,S.pays.length,moneyIn().filter(x=>x.now).length]),[{dir:1,taxed:1},{dir:0,taxed:0},3000,1,0]);
// delete client with waiting payment
await blank();await E(()=>{S.info.Reg.pay={dir:1,taxed:0};S.pays.push({id:S.next++,c:'Reg',d:iso,amt:5,tax:'before',net:null,st:'due',rcs:[]});SEL={k:'goc',ids:['Reg'],can:['Reg']};selDrop()});T('L client gone',await E(()=>[Object.keys(S.clients).length,S.pays.length]),[0,0]);
// help, search
await E(()=>act.obsample?.());await E(()=>{go('hub');draw()});await E(()=>act.faq('1'));await W();await L.shot(p,'z18');T('M open',await E(()=>document.querySelectorAll('.fq[open]').length),1);await E(()=>act.close());await p.keyboard.press('Control+k');await p.keyboard.type('already taxed');await W();await L.shot(p,'z19');await p.keyboard.press('Enter');await W();T('M found',await E(()=>document.querySelector('.fq[open] summary')?.innerText),'The money is already taxed');await E(()=>act.close());
// looks with the example studio
await p.reload();await W();await E(()=>{(S.info.Kiosk??={}).pay={dir:1,taxed:1};go('money');draw()});T('N overdue first',await E(()=>{const m=moneyIn();return[m[0].late,m[0].now]}),[true,true]);await W();await L.shot(p,'z20',{fullPage:true});await E(()=>go('hub'));await W();await L.shot(p,'z21',{fullPage:true});await E(()=>openAdd({kind:'client'}));await W();await L.shot(p,'z22',{fullPage:true});await E(()=>act.close());
await p.setViewportSize({width:400,height:780});for(const [n,f] of [['z23',()=>go('money')],['z24',()=>act.goc('Kiosk')]]){await E(f);await W();await L.shot(p,n,{fullPage:true});T(n+' width',await E(()=>document.documentElement.scrollWidth<=400),true)}
await E(()=>{LOOK.mode='dark';keep();go('money');draw()});await W();await L.shot(p,'z25',{fullPage:true});await p.setViewportSize({width:1300,height:860});await E(()=>act.rid('inv:'+S.inv.find(i=>i.st=='paid').id));await W();await L.shot(p,'z26');
T('errors',errs,[]);console.log(bad,'failed');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log('STOP',e.message||e);process.exit(1)})
