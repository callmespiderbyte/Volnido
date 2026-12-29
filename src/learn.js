// ---- Tutorials: short lessons on the real app. Each step points at the real thing and waits until it's done.
// A step: go = how to get there, q = what to point at, x = what it says, ok = done (moves on by itself). Without ok, there's a Next button.
const sheetOn=(...k)=>!$('#pay').hidden&&!$('#pay').classList.contains('st')&&k.includes(A?.kind),setOn=t=>!$('#pay').hidden&&$('#pay').classList.contains('st')&&(!t||ST==t)
const lesPick=(...l)=>l.map(q=>document.querySelector(q)).find(n=>n?.offsetWidth)
const L_add=k=>()=>{if(!sheetOn(k))openAdd({kind:k})},L_set=t=>()=>{if(!setOn(t)){ST=t;PO='';lookSheet();if(t=='data')loadBK()}},L_money=t=>()=>{if(page()!='money'||S.mtab!=t||S.iv||!$('#pay').hidden){go('money');S.mtab=t;draw()}},L_tasks=()=>{if(page()!='work'||S.tab!='tasks'||S.at||S.task||!$('#pay').hidden){go('work');S.tab='tasks';S.who=[];draw()}},L_task=()=>{if(!S.task){L_tasks();const t=openT()[0];if(t){act.task(t.id);draw()}}},L_hub=()=>{if(page()!='hub'||S.iv||!$('#pay').hidden)go('hub')},L_edit=()=>{L_hub();if(!S.arr){S.arr=true;draw()}},L_inv=()=>{if(!S.iv){const i=S.inv.find(i=>i.st=='review');act.bill('','');if(i&&!S.iv)S.iv=i.id;draw()}}
const L_plus=(k,x)=>[{go:L_hub,q:'#plus',x:'Press the plus button. Everything new starts here.',ok:()=>sheetOn('task','project','client','inv','note','cost')},{go:L_add('task'),q:`#pay [data-a=set][data-i="kind:${k}"]`,x,ok:()=>sheetOn(k)}]
const LES=[
 ['biz','Set up your business','Your details, logo, tax and bank, for every invoice',()=>(S.biz.name||S.biz.person)&&S.biz.address&&S.biz.iban,[
  {go:L_money('details'),q:'.fld:has(#country)',x:'Your country sets the currency, tax year and wording. Check that it’s right.'},
  {go:L_money('details'),q:'.fld:has([data-bz=name])',x:'Add your business name, or just your own. It saves as you type.'},
  {go:L_money('details'),q:'label:has([data-bz=address])',x:'Your address goes on every invoice.'},
  {go:L_money('details'),q:'#dlogo',x:'Add a logo if you have one. Your invoices pick up its colour.'},
  {go:L_money('details'),q:'.fld:has([data-bz=tax])',x:'Add your tax number. Below it, say if you charge tax on top of your prices.'},
  {go:L_money('details'),q:'.fld:has([data-bz=iban])',x:'Clients pay into this account, so check it twice.'},
  {go:L_money('details'),q:'.fld:has([data-num])',x:'Choose how your invoice numbers look and how many days clients have to pay.'}]],
 ['client','Add a client','Who they are and how they pay you',()=>Object.keys(S.clients).length,[
  ...L_plus('client','Choose Client.'),
  {go:L_add('client'),on:()=>sheetOn('client'),q:'#pay [data-f=t]',x:'Type their name. The contact, email and address can wait until you send an invoice.'},
  {go:L_add('client'),on:()=>sheetOn('client'),q:'#pay .chips:has([data-i="dir:0"])',x:'Do you send them invoices, or do they just pay you? This decides what you see for them later.'},
  {go:L_add('client'),on:()=>sheetOn('client'),q:'#pay .chips:has([data-i="tx:0"])',x:'Choose Already taxed if the money you get is all yours, such as a salary.'},
  {go:L_add('client'),on:()=>sheetOn('client'),q:'#pay .chips:has([data-i="mode:many"])',x:'One job keeps everything on the client. Several projects gives each its own page.'},
  {go:L_add('client'),on:()=>sheetOn('client'),q:'#pay [data-a=save]',x:'Press Add client.',ok:s=>Object.keys(S.clients).length>s.clients},
  {q:'#v h1',x:'This is their page. Projects, invoices, notes and emails for them collect here.'}]],
 ['proj','Add a project','With a price, a client and a deadline',()=>S.projects.some(p=>!p.solo),[
  ...L_plus('project','Choose Project.'),
  {go:L_add('project'),on:()=>sheetOn('project'),q:'#pay [data-f=t]',x:'Give the project a name.'},
  {go:L_add('project'),on:()=>sheetOn('project'),q:'#pay [data-a=pko]',x:'Choose the client. You can also add a new one here.'},
  {go:L_add('project'),on:()=>sheetOn('project'),q:'#pay .chips:has([data-i="price:fee"])',x:'Say how it’s paid. You only see the boxes that answer needs.'},
  {go:L_add('project'),on:()=>sheetOn('project'),q:'#pay .lf:has([data-f=end])',x:'Add an end date if there is one. It shows up on your Hub.'},
  {go:L_add('project'),on:()=>sheetOn('project'),q:'#pay [data-a=save]',x:'Press Add project.',ok:s=>S.projects.length>s.projects},
  {q:'#v h1',x:'This is the project’s page. Tasks, time, money and notes for it are all here.'}]],
 ['tasks','Plan your tasks','Add one in a line, then open it',()=>S.tasks.length,[
  {go:L_tasks,q:'.adq',x:'Type a task and press Enter. Add @client, #project or due fri to file it in one go.',ok:s=>S.tasks.length>s.tasks},
  {go:L_tasks,q:'#v .tk .t',x:'Open a task by clicking its name.',ok:()=>S.task},
  {go:L_task,q:'#task .side,#task [data-due]',x:'Give it a due date. It then shows up on your Hub at the right time.'},
  {go:L_task,q:'#task [data-sub]',x:'Split bigger tasks into small steps here.'},
  {go:L_task,q:'#task [data-st]',x:'Move it along here: backlog, in progress, review or done.'},
  {go:L_task,q:'#task [data-a=tclose]',x:'Close the task. Everything is already saved.',ok:()=>!S.task},
  {go:L_tasks,q:'#v [data-a=tab][data-i=board]',x:'The board shows the same tasks in columns. You can drag them from one to the next.'}]],
 ['timer','Use the timer','Start, stop and add time you forgot',()=>S.tasks.some(t=>(t.log||[]).length),[
  {when:()=>!openT().length,go:L_tasks,q:'.adq',x:'The timer runs on a task, so add one first. Type it and press Enter.',ok:()=>openT().length},
  {go:L_tasks,q:'#v [data-a=run]',x:'Press Start next to a task.',ok:()=>S.run},
  {q:()=>lesPick('#rail .tf','#rail .tfb','#clock .num',`#v [data-a=run][data-i="${S.run?.id}"]`),x:'The time runs here, on every page. It pauses by itself when you’re away.'},
  {q:()=>lesPick('#rail .tb [data-a=run]','#clock [data-a=stop]',`#v [data-a=run][data-i="${S.run?.id}"]`),x:'Press Stop. The time is saved on the task.',ok:()=>!S.run},
  {go:L_task,q:'#task [data-addt]',x:'Forgot to start it? Open the task and type the time here, such as 90, 1:30 or 9:00 to 10:30.'}]],
 ['inv','Send an invoice','From an empty page to the client’s inbox',()=>S.inv.some(i=>i.st!='review'),[
  {go:L_money('overview'),q:'#v [data-a=bill][data-i=""]',x:'Press New invoice.',ok:()=>S.iv},
  {go:L_inv,q:'#v [data-a=pko]',x:'Choose who it’s for. Their address fills itself in.'},
  {go:L_inv,q:()=>$('#v [data-ln="0:t"]')?.closest('li,.ln,.row,tr')||$('#v [data-ln="0:t"]'),x:'Write what you did and the price. Add more lines below if you need them.'},
  {go:L_inv,q:'#v [data-iv=terms]',x:'Choose how long they have to pay.'},
  {go:L_inv,q:'#v [data-a=send]',x:'When it’s ready, press Send. Your own email opens with the message written, and you attach the PDF. Not ready yet? Press Next.'},
  {go:L_inv,q:'#v [data-a=svdr],#v .bk',x:'Drafts save by themselves. Go back whenever you like.'},
  {go:L_money('book'),q:'#v .tools:has([data-a=inby])',x:'All your invoices are here. When one is paid, press Mark as paid and the money counts towards your month.'}]],
 ['paid','Record money received','For clients who pay you without an invoice',()=>S.pays.some(x=>x.st=='in')||S.inv.some(i=>i.st=='paid'),[
  {go:L_money('overview'),q:'#v [data-a=rcv][data-i="newc:"]',x:'Press Money received. If you sent an invoice, use Mark as paid on that invoice instead.',ok:()=>sheetOn('rec')},
  {go:()=>{if(!sheetOn('rec'))act.rcv('newc:')},on:()=>sheetOn('rec'),q:'#pay [data-f=c]',x:'Choose who paid you.'},
  {go:()=>{if(!sheetOn('rec'))act.rcv('newc:')},on:()=>sheetOn('rec'),q:'#pay [data-f=amt]',x:'Type the amount that arrived, then check the day.'},
  {go:()=>{if(!sheetOn('rec'))act.rcv('newc:')},on:()=>sheetOn('rec'),q:'#pay [data-a=save]',x:'Press the button to save it. If nothing has arrived yet, skip this step.',ok:s=>S.pays.filter(x=>x.st=='in').length>s.pays},
  {when:()=>sheetOn('split'),q:'#pay ul',x:'This is the split. You can change what each goal gets from this payment.'},
  {when:()=>sheetOn('split'),q:'#pay .act [data-a=close]',x:'Press OK when you’re happy with it.',ok:()=>!sheetOn('split')},
  {go:L_money('overview'),q:'#v .arrv',x:'Arrived shows what you have to live on this month, after tax and savings.'}]],
 ['goal','Add a savings goal','And choose what each payment puts in',()=>S.pots.length,[
  {go:L_money('overview'),q:'#v .adq',x:'Type what you’re saving for, how much you need and the share of each payment that goes to it. Then press Add.',ok:s=>S.pots.length>s.pots},
  {go:L_money('overview'),q:()=>document.querySelector(`#v [data-a=open][data-i="${S.pots.at(-1)?.id}"]`),x:'Open the goal to change it.',ok:()=>S.pots.some(p=>p.id==S.open)},
  {go:L_pot,q:'#v .st:has([data-pc])',x:'This is its usual share. When money arrives, you can still change the amount for that payment.'},
  {go:L_pot,q:'#v [data-a=pmv]',x:'Moved money yourself? Add it or take it out here.'}]],
 ['hub','Customise your Hub','Choose what you see first',()=>LOOK.hub,[
  {go:L_hub,q:'#cust',x:'Press Add or edit widgets.',ok:()=>S.arr},
  {go:L_edit,q:'#gal',x:'These aren’t on your Hub yet. Click one to add it, or drag it where you want it.'},
  {go:L_edit,q:'#v [data-w]',x:'Drag a box by its dots to move it. The cross takes it away, and you can always add it back.'},
  {go:L_edit,q:'#gal [data-a=arr]',x:'Press Done.',ok:()=>!S.arr},
  {when:()=>innerWidth>=SIDE,go:L_hub,q:'#side',x:'This opens and closes the sidebar. It stays with you on every page and holds up to five widgets.'}]],
 ['ai','Set up the AI Assistant','Ask questions and let it prepare changes',()=>APP&&aiOn(),[
  {go:L_hub,q:'#look',x:'Open Settings.',ok:()=>setOn()},
  {go:L_set('look'),q:'#pay [data-a=lt][data-i=ai]',x:'Choose AI Assistant.',ok:()=>setOn('ai')},
  {when:()=>!!APP,go:L_set('ai'),q:'#pay .chips:has([data-a=aip])',x:'Choose the service you want to use.'},
  {when:()=>!!APP&&!aiOn(),go:L_set('ai'),q:'#pay #olw,#pay .st-f:has(#aikey),#pay .st-r:has(#aikey),#pay #aikey',x:'Connect Ollama, which is free, or choose another one and save your key. The company behind the key bills it for what you use.',ok:()=>aiOn()},
  {when:()=>!APP,go:L_set('ai'),q:'#pay .st-b',x:'In the app, you add your own key here. In this prototype it uses your own Claude account.'},
  {when:()=>aiOn(),go:L_hub,q:'#aib',x:'It lives here from now on. It never changes anything until you press OK.'}]],
 ['safe','Back up and export','Where your data is and how to take it with you',()=>LOOK.ax?.last,[
  {go:L_hub,q:'#look',x:'Open Settings.',ok:()=>setOn()},
  {go:L_set('look'),q:'#pay [data-a=lt][data-i=data]',x:'Choose Data and updates.',ok:()=>setOn('data')},
  {go:L_set('data'),q:'#pay .st-r:has([data-a=po][data-i=rs])',x:'There’s a backup for each day you use the app. Go back to one here if something goes wrong.'},
  {go:L_set('data'),q:'#pay .st-r:has([data-a=expall])',x:'This gives you one zip with everything: spreadsheets, invoice PDFs and your files. Import brings one back.'},
  {go:L_set('data'),q:'#pay .axc',x:'Or let it save that zip to a folder by itself, every week or month.'}]]]
function L_pot(){L_money('overview')();const p=S.pots.find(p=>p.id==S.open)||S.pots.at(-1);if(p&&S.open!=p.id){S.open=p.id;draw()}}
let LS=null,HT='faq'
const lesOf=id=>LES.find(x=>x[0]==id),lesDone=x=>!!(LOOK.les?.[x[0]]??((APP||!ME.sample)&&x[3]())),lesMark=(id,v)=>{LOOK={...LOOK,les:{...LOOK.les,[id]:v}};keep()},lesNext=()=>LES.find(x=>!lesDone(x))
const tutHtml=(R,B)=>{const n=LES.filter(lesDone).length;return `<div class="leh"><p>${n==LES.length?'All done. You can do any of them again.':'Learn by doing. Each one takes about a minute, and what you add is real.'}</p><div class="bar"><i style="width:${n/LES.length*100}%"></i></div><p class="dim">${n} of ${LES.length} done</p></div><ul class="lel">${LES.map(x=>{const d=lesDone(x);return `<li class="${d?'on':''}"><button class="lec" data-a="lemark" data-i="${x[0]}" role="checkbox" aria-checked="${d}" aria-label="${x[1]}" title="${d?'Mark as not done':'Mark as done'}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></button><div><span>${x[1]}</span><small>${x[2]}</small></div><button class="stb" data-a="lego" data-i="${x[0]}">${d?'Do it again':'Start'}</button></li>`}).join('')}</ul><h3>Getting started</h3>${R('Take the tour','A one minute look at what’s where',B('retour','Start'))}${R('Go through setup again','Update your business, add a project or change your monthly target',B('resetup','Start'))}`}
const lesCount=()=>({clients:Object.keys(S.clients).length,projects:S.projects.length,tasks:S.tasks.length,pots:S.pots.length,pays:S.pays.filter(x=>x.st=='in').length})
const lesEl=()=>{const q=LS?.st?.q,n=typeof q=='function'?q():q&&[...document.querySelectorAll(q)].find(n=>n.offsetWidth),up=!$('#pay').hidden?'#pay':S.task?'#task':'';return n?.offsetWidth&&(!up||n.closest(up))&&(!LS.st.on||LS.st.on())?n:null}
function lesson(id){const x=lesOf(id);if(!x)return;TR=null;if(AIO)aiShow(false);shut();LS={x,k:-1,seen:[]};lesStep(1);clearInterval(LS.t);LS.t=setInterval(lesTick,150)}
function lesStep(d){const l=LS.x[4];if(d<0){const b=LS.seen.pop();if(b==null)return;LS.k=b}else{if(LS.k>=0)LS.seen.push(LS.k);let k=LS.k+1;const c=lesCount();while(l[k]&&(l[k].when&&!l[k].when()||l[k].ok?.(c)))k++;LS.k=k}
  LS.st=l[LS.k];LS.at='';if(!LS.st){LS.end=1;lesMark(LS.x[0],1);return lesCard()}
  LS.c=lesCount();LS.man=!!LS.st.ok?.(LS.c);if(!lesEl()&&LS.st.go)LS.st.go();lesCard();lesShow()}
function lesShow(){LS.due=0;if($('#pay').getAnimations?.().some(a=>a.playState=='running')){LS.due=1;return lesAt()}const n=lesEl();if(!n)return;const r=n.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)n.scrollIntoView({block:r.height>innerHeight*.6?'start':'center'});if(!LS.st.ok){const i=n.matches('input,textarea,select')?n:n.querySelector('input:not([type=file]):not([type=range]):not([type=date]),textarea');i?.focus({preventScroll:true})}lesAt()}
function lesCard(){const n=$('#tour'),l=LS.x[4],st=LS.st,nx=LS.end&&lesNext();n.hidden=false;n.className='les'+(LS.end?' fin':'')
  const steps=l.filter((s,i)=>i==LS.k||LS.seen.includes(i)||i>LS.k&&(!s.when||s.when())),at=steps.indexOf(st)+1
  n.innerHTML=`<div class="tr-s ${st?.ok?'do':''}" hidden></div><div class="tr-c" role="dialog" aria-label="${LS.x[1]}">${LS.end?`<h2>${LS.x[1]}: done</h2><p>${nx?`Next up: ${nx[1]}.`:'That was the last one. You know your way around now.'}</p><div class="ob-b">${nx?`<button class="go" data-a="lego" data-i="${nx[0]}">Start the next one</button>`:''}<button class="go ${nx?'out':''}" data-a="leall">All tutorials</button><button class="lnk" data-a="leend">Close</button></div>`:`<div class="leb"><span>${LS.x[1]}</span><span>${at} of ${steps.length}</span></div><p aria-live="polite">${st.x}</p><p class="dim lem" hidden>That part isn’t on screen right now.</p><div class="ob-b">${st.ok&&!LS.man?'<button class="go out" data-a="leskip">Skip this step</button>':`<button class="go" data-a="leskip">${_k('Next','button')}</button>`}<button class="go lego" data-a="leback" hidden>Take me there</button>${LS.seen.length?'<button class="lnk" data-a="leprev">Back</button>':''}<button class="lnk" data-a="leend">End</button></div>`}</div>`;lesAt()}
// Keeps the ring on the real thing, wherever it moves, and moves on once the step is done
function lesTick(){if(!LS)return;if(O||TR)return lesEnd();if(LS.end)return;if(LS.due)lesShow();const ok=!!LS.st.ok?.(LS.c);if(ok&&!LS.man)return lesStep(1);LS.man&&=ok;lesAt()}
function lesAt(){if(!LS)return;const s=$('#tour .tr-s'),c=$('#tour .tr-c');if(!c)return;const n=LS.end?null:lesEl(),W=c.offsetWidth,H=c.offsetHeight,P=6;let x,y
  if(!LS.end){const m=$('#tour .lem'),g=$('#tour .lego');m.hidden=!!n;g.hidden=!!n||!LS.st.go;s.hidden=!n}
  if(!n){x=(innerWidth-W)/2;y=LS.end?(innerHeight-H)/2:innerHeight-H-24}else{const r=n.getBoundingClientRect(),b={l:r.left-P,t:Math.max(4,r.top-P),r:r.right+P,b:Math.min(innerHeight-4,r.bottom+P)};Object.assign(s.style,{left:b.l+'px',top:b.t+'px',width:b.r-b.l+'px',height:Math.max(0,b.b-b.t)+'px',borderRadius:LS.st.q=='#plus'?'50%':'14px'})
    const cl=(v,m)=>Math.max(16,Math.min(m,v)),yy=cl(b.t,innerHeight-H-16),xx=cl(b.l,innerWidth-W-16);if(b.r+18+W<innerWidth-16){x=b.r+18;y=yy}else if(b.b+18+H<innerHeight-10){x=xx;y=b.b+18}else if(b.t-18-H>10){x=xx;y=b.t-18-H}else if(b.l-18-W>16){x=b.l-18-W;y=yy}else{x=innerWidth-W-16;y=b.t>innerHeight/2?16:innerHeight-H-16}}
  const k=Math.round(x)+','+Math.round(y);if(LS.at!=k){LS.at=k;c.style.left=Math.round(x)+'px';c.style.top=Math.round(y)+'px'}}
function lesEnd(){if(!LS)return;clearInterval(LS.t);LS=null;const n=$('#tour');n.hidden=true;n.className='';n.innerHTML=''}
addEventListener('resize',lesAt);addEventListener('scroll',lesAt,{passive:true,capture:true})
Object.assign(act,{lego(id){if(LS)lesEnd();lesson(id);return 1},leskip(){lesStep(1);return 1},leprev(){lesStep(-1);return 1},leback(){LS.st.go?.();lesShow();return 1},leend(){lesEnd();return 1},leall(){lesEnd();ST='help';HT='tut';lookSheet();return 1},
 lemark(id){const x=lesOf(id);lesMark(id,lesDone(x)?0:1);const y=$('#pay').scrollTop;lookSheet();$('#pay').scrollTop=y;document.querySelector(`#pay [data-a=lemark][data-i="${id}"]`)?.focus({preventScroll:true});return 1},ht(k){HT=k;HQ=null;lookSheet();return 1}})
