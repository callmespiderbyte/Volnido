const L=require('./lib');(async()=>{const{b,p,errs}=await L.start(1300,900,{deviceScaleFactor:2});await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(300);
await p.evaluate(()=>{LOOK.tst='sheep';LOOK.mon=1;go('hub');act.run(S.tasks.find(t=>!t.done).id);draw()});const el=()=>p.$('[data-w=timer]');
const fake=s=>p.evaluate(s=>{window.live=()=>s;const Z=document.querySelector('.shp');tfTick()},s);
for(const f of[1,2,3]){await p.waitForTimeout(100)}
// jump: call the tick at a full minute
await p.evaluate(()=>{const Z=document.querySelector('.shp');Z.classList.add('jmp')});for(const[k,ms]of[[1,350],[2,400],[3,400]]){await p.waitForTimeout(ms);await (await el()).screenshot({path:`s/j${k}.png`})}
await p.evaluate(()=>{LOOK.mode='dark';LOOK.tst='flip';keep();lookSheet();act.tlook();act.moon('on')});await p.waitForTimeout(200);await p.screenshot({path:'s/j4.png'});console.log(errs);await b.close()})()
