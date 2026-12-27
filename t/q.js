const L=require('./lib');(async()=>{const{b,p,errs}=await L.start();p.setDefaultTimeout(4000);await p.goto('file:///home/user/verve/out/prototype.html');await p.waitForTimeout(400);await p.evaluate(()=>{act.obsample();go('money');S.mtab='details';draw()});
const s=p.locator('main select').filter({hasText:'My own way'});console.log(await s.innerText());
await p.evaluate(()=>{shut();draw();tour(0)});for(let i=0;i<9;i++){const t=await p.evaluate(()=>$('#tour').hidden?'':$('.tr-c').innerText.replace(/\n+/g,' | '));if(!t)break;console.log(t);await p.click('#tour .go');await p.waitForTimeout(150)}
console.log(errs);await b.close()})()
