// ---- Chats: what was said in the assistant, kept with the other data. CH holds them, outside S, so Undo never touches one.
// Backups and the full export have them too. CHV: the list is open. CHR, CHD: the one being renamed or deleted.
let CH=[],CHV=0,CHR=0,CHD=0,CHN=0
// What is kept of a message. A change that still waits for its OK can't be made later, so it counts as not made.
const chSlim=m=>m.r=='do'?{r:'do',l:m.l.map(({a,t,d})=>({a,t,d})),st:m.st=='ask'?'no':m.st,...(m.k?.length?{k:m.k}:{}),...(m.e?{e:m.e}:{})}:m
const chOf=i=>CH.find(c=>c.id==i)
// Called after every change to the chat
function chKeep(){const M=AI.M.filter(m=>m.r!='err').map(chSlim),me=M.find(m=>m.r=='me');if(!me)return;let c=AI.id&&chOf(AI.id);if(!c){AI.id=1+Math.max(0,...CH.map(c=>c.id));CH.push(c={id:AI.id,t:(me.t||me.f?.[0]||'').replace(/\s+/g,' ').trim().slice(0,60),on:0,M:[]})}const s=JSON.stringify(M);if(JSON.stringify(c.M)==s)return;c.M=JSON.parse(s);c.on=Date.now();if(APP)persist()}
// Going on with an old chat: the AI gets what was said as text, whichever AI it was, and looks everything up again
function chText(M,max){const s=M.map(m=>m.r=='me'?'They: '+[m.t,...(m.f||[]).map(f=>`(file: ${f})`)].filter(Boolean).join(' '):m.r=='it'?'You: '+m.t:m.r=='ls'?'Offlance showed: '+aiDays(String(m.say||'')):m.r=='do'?`(${{done:'Changes made',undo:'Changes made and taken back'}[m.st]||'Changes offered, not made'}: ${m.l.map(x=>x.a+' '+x.t).join('; ')})`:'').filter(Boolean).join('\n');return s.length>max?'…'+s.slice(-max):s}
function chOpen(i){const c=chOf(i);CHV=CHR=CHD=0;if(!c)return aiDraw(1);if(AI.id!=c.id){aiNew();AI.id=c.id;AI.M=JSON.parse(JSON.stringify(c.M));const d=isoOf(new Date(c.on));AI.was=d!=iso&&[AI.M.length,d];AI.old=`[This goes on from an earlier chat, last used on ${aiDays(d)}. Things may have changed since, so look them up again. What was said:\n${chText(c.M,aiLoc()?4000:12000)}\nEnd of the earlier chat.]`}aiDraw(1)}
// The name: one small question after the first answer, never before it. A name typed by the person stays.
const chName1=t=>{t=String(t||'').replace(/<think>[\s\S]*?(<\/think>|$)/g,'').split('\n').map(x=>x.trim()).find(Boolean)||'';t=t.replace(/^(title|name|titel)\s*:\s*/i,'').replace(/^[\s"'“”„«»‘’*#`]+|[\s"'“”„«»‘’*`.]+$/g,'');return t.length>1&&t.length<=60?t:''}
const chOne={claude:[p=>({model:aiModel(),max_tokens:2000,messages:[{role:'user',content:p}]}),r=>(r.content||[]).filter(b=>b.type=='text').map(b=>b.text).join('')],
 openai:[p=>({model:aiModel(),store:false,max_output_tokens:2000,input:p}),r=>(r.output||[]).filter(x=>x.type=='message').flatMap(x=>x.content||[]).map(x=>x.text||'').join('')],
 gemini:[p=>({contents:[{role:'user',parts:[{text:p}]}]}),r=>(r.candidates?.[0]?.content?.parts||[]).filter(x=>x.text&&!x.thought).map(x=>x.text).join('')]}
const chAsk='Give this chat a short name: 2 to 5 words that say what it is about, in the language they write in. Answer with the name only.'
async function chName(q,a){const i=AI.id,c=chOf(i);if(!c||c.n||(c.tr||0)>1||!q&&!a)return;c.tr=(c.tr||0)+1;const p=`${chAsk}\n\nThey wrote: ${q.slice(0,600)}\n\nThe answer: ${a.slice(0,600)}`;let t='';try{
 if(!APP)t=(await SMP([{role:'user',content:p}],{cache:false})).text
 else if(aiLoc()){// The same start as the chat itself, so Ollama has little to read. A new question stops it.
  const b=AIX.ollama.body(),n=CHN=++rid;b.messages.push({role:'user',content:chAsk});b.options={...b.options,num_predict:40};aiParts[n]=x=>{for(const l of x.split('\n'))try{t+=JSON.parse(l).message?.content||''}catch{}};const r=await new Promise(y=>{waits_[n]=y;N('aistream',n+'\n'+JSON.stringify(b))});delete aiParts[n];if(CHN!=n){c.tr--;return}CHN=0;if(!/^200\n/.test(r))t=''}
 else{const[f,g]=chOne[aiP()],r=await askN('ai',`${aiP()}\n${aiModel()}\n${JSON.stringify(f(p))}`);if(/^200\n/.test(r))t=g(JSON.parse(r.slice(4)))}}catch{}
 t=chName1(t);const x=chOf(i);if(!t||!x||x.n)return;x.t=t;x.n=1;if(APP)persist();if(CHV&&!CHR)aiDraw()}
const chHalt=()=>{if(CHN){N('aihalt',CHN+'\n');CHN=0}}
const chDay=c=>{const d=isoOf(new Date(c.on));return d==iso?'Today':aiDay(d)}
const chList=()=>`<ul class="chl">${[...CH].sort((a,b)=>b.on-a.on).map(c=>`<li>${CHR==c.id?`<div class="chr"><input class="f" data-chr="${c.id}" value="${esc(c.t)}" maxlength="60" aria-label="Name" autocomplete="off"><button class="stb" data-a="chsv">Save</button></div>`:`<button class="cho" data-a="cho" data-i="${c.id}" ${AI.id==c.id?'aria-current="true"':''}>${esc(c.t)||'Chat'}</button>`}${CHD==c.id?`<p class="chd" role="alert">Delete this chat? Older backups may still have it.</p><div class="chb"><button class="redb" data-a="chdel" data-i="${c.id}">Delete</button><button class="lnk" data-a="chdq" data-i="0">Cancel</button></div>`:`<div class="chb"><small>${chDay(c)}</small>${CHR==c.id?'':`<button class="lnk" data-a="chren" data-i="${c.id}" aria-label="Rename ${esc(c.t)}">Rename</button>`}<button class="lnk" data-a="chdq" data-i="${c.id}" aria-label="Delete ${esc(c.t)}">Delete</button></div>`}</li>`).join('')}</ul>`
function chSave(){const n=$('[data-chr]'),c=n&&chOf(n.dataset.chr),t=n?.value.replace(/\s+/g,' ').trim();CHR=0;if(c&&t&&t!=c.t){c.t=t;c.n=2;if(APP)persist()}aiDraw();if(c)$(`[data-a=chren][data-i="${c.id}"]`)?.focus({preventScroll:true})}
Object.assign(act,{chats(){CHV=1;CHR=CHD=0;aiDraw();$('#aim').scrollTop=0;$('.cho')?.focus({preventScroll:true});return 1},chback(){CHV=CHR=CHD=0;aiDraw(1);$('#aiq').focus({preventScroll:true});return 1},cho(i){chOpen(i);$('#aiq').focus({preventScroll:true});return 1},
 chren(i){CHD=0;CHR=+i;aiDraw();const n=$('[data-chr]');n?.focus();n?.select();return 1},chsv(){chSave();return 1},chdq(i){CHR=0;CHD=+i;aiDraw();$('[data-a=chdel]')?.focus({preventScroll:true});return 1},
 chdel(i){CH=CH.filter(c=>c.id!=i);CHD=0;if(AI.id==i)aiNew();if(!CH.length)CHV=0;if(APP)persist(1);aiDraw();tell('Deleted');return 1}})
document.addEventListener('keydown',e=>{if(!e.target.dataset?.chr||e.isComposing||e.key!='Enter'&&e.key!='Escape')return;e.preventDefault();e.stopImmediatePropagation();if(e.key=='Enter')chSave();else{const i=CHR;CHR=0;aiDraw();$(`[data-a=chren][data-i="${i}"]`)?.focus({preventScroll:true})}},true)
