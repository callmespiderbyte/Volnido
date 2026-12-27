const M=require('./mac'),L=require('./lib'),fs=require('fs');const D='/tmp/vd';fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);
(async()=>{ // 1. data made by the real 0.1.0 page, seeded with the full example studio through its own save code
let o=await M.open(D,'/home/user/verve/t/oldapp','0.1.0');
const seed=fs.readFileSync('/home/user/verve/proto-0.1.html','utf8');
{const P=await L.start();await P.p.goto('file:///home/user/verve/t/proto1.html');await P.p.waitForTimeout(500);const s=await P.p.evaluate(()=>JSON.stringify(S));fs.writeFileSync('/tmp/seed.json',s);await P.b.close()}
await o.p.evaluate(async s=>{obShut?.();S={...S,...JSON.parse(s)};O=null;S.papers=[];const mk=async(n,t,b)=>{const id='f'+(++fid);FILES[id]={blob:new Blob([b],{type:t}),url:'x'};return id};S.papers.push({f:await mk('a','application/pdf','PDFDATA'),n:'contract.pdf',k:'official',d:'2026-05-01'});S.spent[0].rcs=[{f:await mk('a','application/pdf','RECEIPT'),n:'r.pdf',d:'2026-01-15'}];const c=document.createElement('canvas');c.width=600;c.height=200;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,200);g.fillStyle='#b4231f';g.fillRect(40,40,300,120);const id='f'+(++fid);FILES[id]={img:true,w:600,h:200,url:c.toDataURL('image/png')};S.biz.logo=id;draw();await persist(1)},fs.readFileSync('/tmp/seed.json','utf8'));
await o.p.waitForTimeout(800);const old=fs.readFileSync(D+'/data.json','utf8');const d=JSON.parse(old);console.log('0.1.0 errs',o.errs,'v',d.v,d.S.v,'gm',d.gm,'files',Object.keys(d.files),fs.readdirSync(D+'/files'),'inv',d.S.inv.length,'drafts',d.S.inv.filter(i=>i.st=='review').map(i=>i.no));await o.b.close();
// 2. open in 0.2
o=await M.open(D,'/home/user/verve/out/app','0.3.0');await o.p.waitForTimeout(700);await L.shot(o.p,'f1');
console.log('0.2 errs',o.errs,o.log.map(x=>x.split('\n').slice(0,3).join(',').slice(0,45)));
const chk=await o.p.evaluate(()=>({cnt:countS(S),inv:S.inv.map(i=>i.no+':'+i.st),nx:[S.biz.nextFor,S.biz.next],acc:S.biz.acc,logo:!!FILES[S.biz.logo],pap:FILES[S.papers[0].f]?.blob?.size,rc:FILES[S.spent[0].rcs[0].f]?.blob?.size,got:S.got}));console.log(chk);
console.log('old file untouched',fs.readFileSync(D+'/data.json','utf8')==old,'backup same',fs.readFileSync(D+'/backups/before-0.3.0.json','utf8')==old,fs.readdirSync(D+'/backups'));
await o.p.click('[data-a=plok] >> nth=1');for(const h of['work','money','notes','pulse']){await o.p.click(`nav a[href="#${h}"]`);await o.p.waitForTimeout(150)}
await o.p.evaluate(()=>{S.tasks.push({...S.tasks[0],id:S.next++,t:'New in 0.2'});draw()});await o.p.waitForTimeout(500);
// 3. export, then wreck, then restore from zip and from backup
await o.p.click('#look');await o.p.click('#pay .sub3 >> text=Data and updates');await o.p.waitForTimeout(300);await o.p.click('[data-a=expall]');await o.p.waitForTimeout(3500);console.log(o.errs,o.log.slice(-3),await o.p.evaluate(()=>$('#said').textContent+(window.LASTE||'')));console.log(fs.readdirSync(D+'/Downloads'));
await L.shot(o.p,'f2');const zip=D+'/Downloads/'+fs.readdirSync(D+'/Downloads')[0];const before=await o.p.evaluate(()=>countS(S));
await o.p.evaluate(()=>{S.tasks=[];S.inv=[];draw()});await o.p.waitForTimeout(400);
await o.p.click('[data-a=po][data-i=rs]');await o.p.waitForTimeout(200);await L.shot(o.p,'f3');await o.p.setInputFiles('[data-rs]',zip);await o.p.waitForTimeout(200);await L.shot(o.p,'f4');await o.p.click('[data-a=rsgo]');await o.p.waitForTimeout(1500);
const after=await o.p.evaluate(()=>[countS(S),FILES[S.papers[0].f]?.blob?.size,!!FILES[S.biz.logo],S.biz.logo,$('#said').textContent]);console.log('zip restore',before==after[0],after,o.errs);await L.shot(o.p,'f5');
await o.p.click('#look');await o.p.waitForTimeout(300);await o.p.click('[data-a=po][data-i=rs]');await o.p.click('[data-i="rs:before-0.3.0.json"]');await o.p.click('[data-a=rsgo]');await o.p.waitForTimeout(1200);console.log('old backup',await o.p.evaluate(()=>[countS(S),FILES[S.papers[0].f]?.blob?.size,$('#said').textContent]),fs.readdirSync(D+'/backups'),o.errs);
await o.b.close();
// 4. reopen, quiet; 5. newer data; 6. broken data
o=await M.open(D,'/home/user/verve/out/app','0.3.0');console.log('reopen',o.errs,await o.p.evaluate(()=>[countS(S),$('#pay').hidden,$('#ob').hidden]));await o.b.close();
const good=fs.readFileSync(D+'/verve-data.json','utf8');fs.writeFileSync(D+'/verve-data.json',JSON.stringify({...JSON.parse(good),v:3,app:'0.9.0'}));const nw=fs.readFileSync(D+'/verve-data.json','utf8');o=await M.open(D,'/home/user/verve/out/app','0.3.0');await o.p.waitForTimeout(500);await L.shot(o.p,'f6');console.log('newer kept',fs.readFileSync(D+'/verve-data.json','utf8')==nw,o.log,o.errs);await o.b.close();
fs.writeFileSync(D+'/verve-data.json',good.slice(0,500));o=await M.open(D,'/home/user/verve/out/app','0.3.0');await L.shot(o.p,'f7');await o.p.click('[data-a=brk2]');await o.p.waitForTimeout(300);await o.p.click('[data-i="rs:before-0.3.0.json"]');await o.p.click('[data-a=rsgo]');await o.p.waitForTimeout(1200);await L.shot(o.p,'f8');console.log('broken then restored',o.errs.length,await o.p.evaluate(()=>[countS(S),$('#ob').hidden,$('#pay').hidden]),fs.readFileSync(D+'/verve-data.json','utf8').length);await o.b.close();
})().catch(e=>{console.log(e);process.exit(1)})
