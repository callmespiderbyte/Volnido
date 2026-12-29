// ---- The logo is a power symbol turned upside down. It turns over when the app opens, and switches off when the day is done.
const MKP='<path d="M-29 21.3A36 36 0 1 1 29 21.3M0 -3V40.5"/>',MARK=`<svg class="mrk" viewBox="-46 -46 92 96.5" width="20" height="21" aria-hidden="true">${MKP}</svg>`
const CALM=matchMedia('(prefers-reduced-motion:reduce)');let OFFED=false,NAP=false,eyes=null
const markOf=s=>[...document.querySelectorAll(s)].find(x=>x.getBoundingClientRect().width)
// Half a turn, from the power symbol to the logo, or back
const markTurn=(m,back,o)=>m.querySelector('path').animate([{transform:'rotate(180deg)'},{transform:'rotate(0)'}],{duration:750,easing:"cubic-bezier(.5,-.25,.25,1.25)",fill:'both',direction:back?'reverse':'normal',...o})
const markOpen=()=>{const m=markOf('.ob-top .mrk')||markOf('#mk .mrk');if(m&&!CALM.matches)markTurn(m,0,{delay:350,fill:'backwards'})}
// The day is done: the logo turns into a power symbol and goes grey, once it can be seen. It comes back on if a task is opened again.
const dayMark=()=>MARK.replace('class="mrk"',`class="mrk dnm${OFFED?' off':''}"`).replace('width="20" height="21"','width="44" height="46"')
function markTick(){eyes?.disconnect();eyes=null;if(!dayDone()){OFFED=false;return}if(OFFED)return;const m=markOf('.dnm');if(!m)return
  eyes=new IntersectionObserver(l=>{if(!l.at(-1).isIntersecting||O)return;eyes?.disconnect();eyes=null;setTimeout(()=>{if(OFFED||!m.isConnected){return m.isConnected||markTick()}OFFED=true;m.classList.add('off')},500)},{threshold:.9});eyes.observe(m)}
// Closing: the logo switches off and the page fades out
function markBye(f){if(CALM.matches)return f();const m=markOf('#mk .mrk'),a=[document.body.animate([{opacity:1},{opacity:0}],{duration:600,delay:250,easing:'ease-in',fill:'forwards'})];if(m)a.push(markTurn(m,1,{}));setTimeout(f,850);setTimeout(()=>a.forEach(x=>x.cancel()),2500)}
// Five clicks on the logo: everything goes dark for a moment, then comes back
function markNap(){if(NAP)return;NAP=true;const n=document.createElement('div'),calm=CALM.matches;n.className='nap';n.setAttribute('aria-hidden','true');n.innerHTML=MARK;document.body.append(n);if(!calm)markTurn(n.firstChild,0,{delay:900})
  n.animate([{opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.84},{opacity:0}],{duration:calm?1400:2600,fill:'both'}).finished.catch(()=>{}).then(()=>{n.remove();NAP=false})}
let taps=[];document.addEventListener('click',e=>{if(!e.target.closest?.('#mk,.abt svg,.ob-top b')){taps=[];return}const n=Date.now();taps=[...taps.filter(x=>n-x<2500),n];if(taps.length>=5){taps=[];markNap()}})
