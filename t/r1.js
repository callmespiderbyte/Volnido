const{start,shot}=require('./lib');(async()=>{const{b,p,errs}=await start(1440,1000);await p.addInitScript(()=>{try{localStorage.setItem('verve-seen','1')}catch{}});await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(500);console.log(errs);
await shot(p,'r1');
const R=await p.evaluate(()=>S.projects.filter(p=>p.hi).map(p=>[p.t,(pm(p)/60).toFixed(1),p.hi,p.st,otOf(p),cash(p).rest]));console.log(JSON.stringify(R));
console.log(await p.evaluate(()=>JSON.stringify(toBill().map(x=>[x.k,x.d,x.t,x.s,x.amt]))));
await p.click('[data-w=out] .mm');await p.waitForTimeout(150);await shot(p,'r2');
await p.keyboard.press('Escape');
await p.evaluate(()=>act.gop(projOf('Harbour Conf','Website').id));await p.waitForTimeout(150);await shot(p,'r3',{fullPage:true});
await p.click('[data-a=edit]');await p.waitForTimeout(150);await shot(p,'r4',{fullPage:true});
await p.evaluate(()=>act.gop(projOf('Brandt','Report').id));await p.waitForTimeout(150);await shot(p,'r5');
await p.click('[data-a=bill]');await p.waitForTimeout(200);await shot(p,'r6',{fullPage:true});
await p.click('[data-a=addot]');await p.waitForTimeout(200);console.log(await p.evaluate(()=>JSON.stringify([find('inv',S.iv).lines,cash(projOf('Brandt','Report')).rest])));
await p.keyboard.press('Control+k');await p.waitForTimeout(100);await shot(p,'r7');await p.keyboard.type('harb');await p.waitForTimeout(100);await shot(p,'r8');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForTimeout(100);console.log(await p.evaluate(()=>[S.at,S.iv,LOOK.rec]+''));
await p.evaluate(()=>{act.to('bud')});await p.waitForTimeout(100);await shot(p,'r9',{fullPage:true});
await p.evaluate(()=>act.copyp(projOf('Lumen','Packaging').id));await p.waitForTimeout(100);await shot(p,'r10',{fullPage:true});
console.log(errs);await b.close()})()
