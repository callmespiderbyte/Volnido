const L=require('./lib'),fs=require('fs');(async()=>{const{b,p,errs}=await L.start(1440,900,{acceptDownloads:true});p.setDefaultTimeout(4000);const W=n=>p.waitForTimeout(n||250);const J=(f,a)=>p.evaluate(f,a);
await p.goto('file:///home/user/verve/out/prototype.html');await W(400);await J(()=>{act.obsample();draw()});
const step=async(n,f,o)=>{const k=errs.length;try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n').slice(0,3).join(' | '))}await W(400);await L.shot(p,n,o);if(errs.length>k)console.log(n,errs.slice(k))};
await step('e1',async()=>{await p.click('#plus');await p.click('#pay >> text=Client');await p.fill('[data-f=t]','Museum');await p.click('text=One job');});
await step('e2',async()=>{await p.click('[data-a=save]');await J(()=>{act.goc('Museum');draw()})},{fullPage:true});
await step('e3',async()=>{await p.click('[data-a=reg]')});
await step('e4',async()=>{await p.click('#pay >> text=They just pay me');await p.click('#pay [data-i="same:1"]');await p.fill('#pay [data-f=amt]','2400').catch(()=>{});await p.fill('#pay [data-f=from]','2026-10-15').catch(e=>console.log(e.message))},{fullPage:true});
await step('e5',async()=>{await p.click('#pay .go')},{fullPage:true});
console.log(JSON.stringify(await J(()=>[S.info.Museum,S.pays,S.got])),errs);
await step('e6',async()=>{await J(()=>{go('money');S.mtab='overview';draw()})},{fullPage:true});
await step('e7',async()=>{await p.click('.sub3 >> text=Tax')},{fullPage:true});
await step('e8',async()=>{await p.click('#look');await p.click('#pay .sub3 >> text=Data and updates')});
await step('e9',async()=>{await p.click('[data-a=po][data-i=rs]')});
await step('e10',async()=>{await p.click('#pay .sub3 >> text=Timer and mood');await p.click('[data-a=moon][data-i=on]')});
await step('e11',async()=>{await p.click('#pay .sub3 >> text=What');});
await step('e12',async()=>{await J(()=>{shut();LOOK={...LOOK,mood:{on:1,at:'00:01'},moodLast:''};draw();moodTick()});await p.click('[data-a=feel] >> nth=3')});
await step('e13',async()=>{await p.click('[data-a=feel] >> nth=7');await p.click('[data-a=feel] >> nth=12');await p.click('[data-a=mosave]');await p.click('nav a[href="#pulse"]');await p.click('text=How it feels')},{fullPage:true});
console.log(errs);await b.close()})()
