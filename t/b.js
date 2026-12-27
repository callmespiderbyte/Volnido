const L=require('./lib');(async()=>{const{b,p,errs}=await L.start();const W=n=>p.waitForTimeout(n||250);const J=(f,a)=>p.evaluate(f,a);
await p.goto('file:///home/user/verve/out/prototype.html');await W(400);
const step=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n').slice(0,3).join(' | '))}await W();await L.shot(p,n)};
await step('s1',async()=>{await p.click('text=Use it without an account')});
await step('s2',async()=>{await p.fill('[data-ob=name]','Studio Test').catch(()=>{});await p.click('#ob .go')});
await step('s3',async()=>{await p.fill('[data-ob=p]','Alpha');await p.click('[data-a=obpk][data-i=rate]');await p.fill('[data-ob=fee]','80');await p.click('#ob .go')});
await step('s4',async()=>{await p.click('#ob .lnk')});
await step('s5',async()=>{await p.click('#ob .lnk')});
await step('s6',async()=>{await p.click('#ob .lnk')});
await step('s7',async()=>{const x=await p.$$('#ob button');await p.click('[data-a=obend]')});
await step('s8',async()=>{await p.click('[data-a=plok]')});
console.log(errs, await J(()=>({pr:S.projects.map(p=>[p.t,p.rate,p.fee,p.pk,p.c]),next:toGo().map(x=>x[0])})));
await b.close()})()
