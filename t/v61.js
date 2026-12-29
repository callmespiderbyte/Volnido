// Tutorials: every lesson done by hand, step by step. The ring has to be on something real and the card never on top of it.
const M=require('./mac'),L=require('./lib'),fs=require('fs');let bad=0;const T=(n,a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!=y)bad++;if(x!=y||process.argv[3])console.log(x==y?'ok  ':'FAIL',n,x==y?'':x+' want '+y)};
(async()=>{const w=+process.argv[2]||1440,dir='/tmp/v61'+w;fs.rmSync(dir,{recursive:true,force:true});const X=await M.open(dir,'/home/user/verve/out/app','0.9.3'),{p,errs}=X,E=(f,a)=>p.evaluate(f,a),W=(n=120)=>p.waitForTimeout(n);await p.setViewportSize({width:w,height:900});
X.ai=async()=>[200,{data:[{id:'gpt-6.2-sol'}]}];
await E(()=>{obShut();fresh();S.name='x';S.need=3000;S.tax=20;S.guide=false;shut();$('#pay').hidden=true;go('hub')});await W();
const click=q=>p.click(q),fill=(q,v)=>p.fill(q,v),plus=k=>[()=>click('#plus'),()=>click(`#pay [data-i="kind:${k}"]`)];
const D={biz:[],client:[...plus('client'),()=>fill('#pay [data-f=t]','Alpha'),,,,()=>click('#pay [data-a=save]')],
 proj:[...plus('project'),()=>fill('#pay [data-f=t]','Site'),async()=>{await click('#pay [data-a=pko]');await W();await p.keyboard.type('Alpha');await p.keyboard.press('Enter')},()=>click('#pay [data-i="price:fee"]'),,()=>click('#pay [data-a=save]')],
 tasks:[async()=>{await fill('#ask','Write brief');await p.press('#ask','Enter')},()=>click('#v .tk .t'),,,,()=>click('#task [data-a=tclose]')],
 timer:[()=>click('#v [data-a=run]'),,()=>E(()=>{const n=lesEl();n.click()})],
 inv:[()=>click('#v [data-a=bill]')],
 paid:[()=>click('#v [data-a=rcv][data-i="newc:"]'),()=>p.selectOption('#pay [data-f=c]','Alpha'),()=>fill('#pay [data-f=amt]','500'),()=>click('#pay [data-a=save]'),,()=>click('#pay .act [data-a=close]')],
 goal:[async()=>{await fill('#ask','Trip');await fill('#qamt','900');await fill('#qpc','10');await click('[data-a=qadd]')},()=>E(()=>lesEl().click())],
 hub:[()=>click('#cust'),,,()=>click('#gal [data-a=arr]')],
 ai:[()=>click('#look'),()=>click('#pay [data-i=ai]'),,async()=>{await click('[data-a=aip][data-i=openai]');await fill('#aikey','sk-test-123456');await click('[data-a=aisave]')}],
 safe:[()=>click('#look'),()=>click('#pay [data-a=lt][data-i=data]')]};
// the goal first, so the money lesson shows the split
const order=['biz','client','proj','tasks','timer','inv','goal','paid','hub','ai','safe'];
for(const id of order){await E(()=>{ST='help';HT='tut';lookSheet()});await click(`#pay [data-a=lego][data-i=${id}]`);let n=0;
 for(;n<14;n++){await W(650);const r=await E(()=>{if(!LS)return null;if(LS.end)return{end:1};const n=lesEl(),c=$('#tour .tr-c').getBoundingClientRect(),b=n?.getBoundingClientRect();return{k:LS.k,ok:!!LS.st.ok,found:!!n,over:b?Math.max(0,Math.min(c.right,b.right)-Math.max(c.left,b.left))*Math.max(0,Math.min(c.bottom,b.bottom)-Math.max(c.top,b.top))/(b.width*b.height):0,off:c.left<0||c.top<0||c.right>innerWidth||c.bottom>innerHeight,seen:b&&b.top<innerHeight-20&&b.bottom>20}});
  if(!r){T(id+' stopped early',0,1);break}if(r.end){await L.shot(p,`61_${id}_end`);break}
  T(`${id} ${n+1}`,[r.found,r.over<.02,r.off,r.seen],[true,true,false,true]);await L.shot(p,`61_${id}_${n+1}`);
  const f=D[id][n];if(f)await f();if(!r.ok){await W(80);await click('#tour [data-a=leskip]')}}
 T(id+' done',await E(i=>[LOOK.les[i],!!LS?.end],id),[1,true]);await click('#tour [data-a=leall]');await W();T(id+' ticked',await E(i=>[document.querySelector(`[data-i=${i}].lec`).ariaChecked,!!LS,ST],id),['true',false,'help'])}
await L.shot(p,'61_list');T('all of them',await p.innerText('.leh .dim'),'11 of 11 done');
T('what was made',await E(()=>[Object.keys(S.clients),S.projects.length,S.tasks.length,S.pays.length,S.pots.map(p=>[p.has,p.pc])]),[['Alpha'],1,1,1,[[40,10]]]);
// untick, skip, back, off screen, end
await click('[data-a=lemark][data-i=client]');T('untick',await p.innerText('.leh .dim'),'10 of 11 done');await click('#pay [data-a=lego][data-i=client]');await W(200);T('starts over',await E(()=>LS.k),0);
await click('#tour [data-a=leskip]');await W(300);await click('#tour [data-a=leskip]');await W(300);T('skipping opens the next part',await E(()=>[LS.k,!!lesEl()]),[2,true]);await click('#tour [data-a=leprev]');await W(300);T('back stays put',await E(()=>[LS.k,$('#tour [data-a=leskip]').innerText]),[1,'Next']);
await click('#pay .x');await W(300);T('closed: says so',await E(()=>[$('.lem').hidden,$('.lego').hidden]),[false,false]);await L.shot(p,'61_lost');await click('.lego');await W(300);T('takes me there',await E(()=>[!!lesEl(),$('.lego').hidden]),[true,true]);
await click('#tour [data-a=leend]');await W();T('ended',await E(()=>[LS,$('#tour').hidden]),[null,true]);
T('kept',await E(()=>LOOK.les.client),0);T('found by search',await E(()=>{shut();findOpen();FD.q='savings goal';findDraw();const r=FD.l.some(x=>x[0]=='l:goal');findShut();return r}),true);
T('page errors',errs,[]);console.log(w,bad,'failed');process.exit(bad?1:0)})();
