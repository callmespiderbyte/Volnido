const L=require('./lib');(async()=>{const{b,p,errs}=await L.start();await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(500);console.log('first',errs);
console.log(await p.evaluate(()=>({ob:$('#ob').hidden,page:S.page})));if(!await p.evaluate(()=>$('#ob').hidden)){await L.shot(p,'ob');await p.evaluate(()=>{act.obsample();draw()})}
await p.waitForTimeout(300);await L.shot(p,'hub');
for(const h of['work','money','notes','pulse']){await p.click(`nav a[href="#${h}"]`);await p.waitForTimeout(250);await L.shot(p,h)}
console.log(errs);await b.close()})()
