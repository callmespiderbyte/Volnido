const L=require('./lib'),fs=require('fs');(async()=>{const{b,p,errs}=await L.start(1440,900,{acceptDownloads:true});p.setDefaultTimeout(4000);const W=n=>p.waitForTimeout(n||250);const J=(f,a)=>p.evaluate(f,a);
await p.goto('file:///home/user/verve/out/prototype.html');await W(400);await J(()=>{act.obsample();draw()});
const step=async(n,f,o)=>{const k=errs.length;try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n').slice(0,3).join(' | '))}await W(400);await L.shot(p,n,o);if(errs.length>k)console.log(n,errs.slice(k))};
await step('c1',async()=>{await p.click('#cust')});
await step('c2',async()=>{const g=await p.$('[data-gal=proj]')||await p.$('button.gcard');const a=await g.boundingBox();await p.mouse.move(a.x+50,a.y+50);await p.mouse.down();await p.mouse.move(a.x+80,a.y-100,{steps:5});await p.mouse.move(700,300,{steps:8});await W(100);await L.shot(p,'c2b');await p.mouse.up()});
await step('c3',async()=>{const h=await p.$('.cols [data-w=out] .grip');const a=await h.boundingBox();await p.mouse.move(a.x+10,a.y+15);await p.mouse.down();await p.mouse.move(a.x,a.y+60,{steps:4});await p.mouse.move(1250,420,{steps:8});await W(100);await p.mouse.up()});
console.log(await J(()=>JSON.stringify([rail(),hubL()])));
await step('c4',async()=>{await p.click('[data-w=today] .x2');await p.click('#gal .go')});
await step('c5',async()=>{await p.click('nav a[href="#money"]');await p.click('text=Invoices')});
await step('c6',async()=>{await J(()=>{const i=S.inv.find(i=>i.st=='review');act.iv?act.iv(i.id):(S.iv=i.id);draw()})},{fullPage:true});
await step('c7',async()=>{await p.click('.lx');await p.fill('textarea.lx','First detail\nSecond detail');await p.click('.paper .pkb')});
await step('c8',async()=>{await p.keyboard.press('Escape');await p.click('[data-a=addln]')},{fullPage:true});
await step('c9',async()=>{await J(()=>{S.iv=S.inv.find(i=>i.st=='sent').id;draw()})},{fullPage:true});
console.log(errs);await b.close()})()
