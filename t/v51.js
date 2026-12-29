// AI Assistant in first-time setup, in the tour, and its name.
const M=require('./mac'),L=require('./lib'),fs=require('fs');let bad=0;const T=(n,a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!=y)bad++;console.log(x==y?'ok  ':'FAIL',n,x==y?'':x+' want '+y)};
(async()=>{const dir='/tmp/v51';fs.rmSync(dir,{recursive:true,force:true});const X=await M.open(dir,'/home/user/verve/out/app','0.5.1'),{p,errs}=X,E=(f,a)=>p.evaluate(f,a),W=(n=120)=>p.waitForTimeout(n);
const step=()=>E(()=>{obShut();fresh();S.name='x';O={s:'ai',d:{},err:'',first:1};ob(1)});
await step();await W();await L.shot(p,'51a');
T('Ollama first',await E(()=>[$('.ob-pk [aria-pressed=true]').innerText,!!$('#olc')]),['Ollama',true]);await p.click('[data-a=obaip][data-i=openai]');await W();T('last step',await E(()=>[STEPS.at(-1),SN.ai,$('#aik')||$('[data-ob=aik]').type,$('.ob-pk [aria-pressed=true]').innerText]),['ai','AI Assistant','password','ChatGPT']);
await p.click('.ob-pk button:nth-child(3)');await W();T('service switches',await E(()=>[aiP(),document.body.innerText.includes('Paste your Claude key'),$('.ob-pk').parentElement.querySelector('a').href]),['claude',true,await E(()=>AIS.claude[2])]);
X.ai=async()=>[401,{error:{message:'invalid x-api-key'}}];await p.fill('[data-ob=aik]','sk-wrong-1234');await p.click('[data-a=obnext]');await W(300);
T('refused key stays here',await E(()=>[O.s,O.err.slice(0,9),aiOn(),$('[data-a=obnext]').innerText]),['ai','Anthropic',false,'Continue']);T('refused key not kept',X.keys.claude||'','');await L.shot(p,'51b');
X.ai=async()=>{await W(200);return[200,{data:[{id:'claude-opus-5-6',display_name:'Claude Opus 5.6'}]}]};await p.fill('[data-ob=aik]','sk-good-SECRETKEY');await p.click('[data-a=obnext]');await W(80);
T('checking',await E(()=>[$('[data-a=obnext]').innerText,$('[data-a=obnext]').getAttribute('aria-disabled')]),['Checking','true']);await E(()=>{act.obnext();act.obskip();act.obback()});await W(500);
T('goes on',await E(()=>[O.s,aiOn(),JSON.stringify(O).includes('SECRETKEY'),JSON.stringify([S,LOOK]).includes('SECRETKEY'),$('#aib').hidden]),['done',true,false,false,false]);T('shell has the key',X.keys.claude,'sk-good-SECRETKEY');T('named at the end',await E(()=>document.body.innerText.includes('AI Assistant')),true);await L.shot(p,'51c');
await step();await W();T('saved key isn’t asked again',await E(()=>[!!$('[data-ob=aik]'),document.body.innerText.includes('Your key is saved')]),[false,true]);
await p.click('[data-a=obnext]');await W();T('continue',await E(()=>O.s),'done');
await E(()=>aiSet({has:{},p:'openai'}));await step();await W();await p.click('[data-a=obskip]');await W();T('skip',await E(()=>[O.s,O.sk?.ai]),['done',1]);
await step();await W();await p.click('[data-a=obnext]');await W();T('empty is fine',await E(()=>O.s),'done');
// tour, with and without the button
const walk=()=>E(async()=>{obShut();const r=[];tour(0);for(let i=0;i<14;i++){r.push(TOUR[TR.k][1]);const b=$('[data-a=trnext]')||[...document.querySelectorAll('.tr-b button,#tour button')].at(-1);if(TR.k==TOUR.length-1)break;tour(TR.k+1)}const back=[];while(TR.k>0&&back.length<14){tour(TR.k-1);back.push(TOUR[TR.k][1])}return[r.filter(x=>x=='#aib').length,r.length,back.length,r.at(-1)]});
T('tour without it',await walk(),[0,9,8,'#look']);await E(()=>{aiSet({has:{claude:1},p:'claude'});aiBtn()});T('tour with it',await walk(),[1,10,9,'#look']);
await E(()=>tour(TOUR.findIndex(x=>x[1]=='#aib')));await W(400);await L.shot(p,'51d');
await E(()=>{const n=$("#tour");if(n)n.hidden=true;TR&&act.trx?.();ST='ai';lookSheet()});await W(300);await L.shot(p,'51e');
T('names',await E(()=>[$('#aib').title,[...document.querySelectorAll('#pay [role=tab],#pay button')].some(b=>b.innerText=='AI Assistant')]),['AI Assistant',true]);
T('page errors',errs,[]);console.log(bad,'failed');process.exit(bad?1:0)})();
