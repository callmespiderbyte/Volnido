// ---- The logo is a power symbol turned upside down. It turns over when the app opens, and switches off when the day is done.
const MKP='<path d="M-29 21.3A36 36 0 1 1 29 21.3M0 -3V40.5"/>',MARK=`<svg class="mrk" viewBox="-46 -46 92 96.5" width="20" height="21" aria-hidden="true">${MKP}</svg>`
const CALM=matchMedia('(prefers-reduced-motion:reduce)');let OFFED=false,eyes=null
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
// While something takes a while: the ring turns once a second. At the end it makes a last half turn and the line slots in.
const WMK='<svg class="mrk wmk" viewBox="-46 -46 92 96.5" width="20" height="21" aria-hidden="true"><path d="M-29 21.3A36 36 0 1 1 29 21.3"/><path d="M0 -3V40.5"/></svg>'
const waitTo=(a,b)=>(1500-(b-a)%1000)%1000,waitEnd=(a,b)=>waitTo(a,b)+1400
// a: when the wait began, b: when it ended. Drawing it again carries on where it was.
function waitRun(s,a,b){if(CALM.matches)return;const[r,l]=s.children,n=Date.now(),R=(d,x)=>({transform:`rotate(${d}deg)`,...x}),go=(e,k,o,t)=>{e.animate(k,o).currentTime=t};if(!b){l.style.opacity=0;return go(r,[R(0),R(360)],{duration:1000,iterations:Infinity},n-a)}
  const w=waitTo(a,b),T=w+1000;go(r,[R(180-w*.36),R(180,{offset:w/T,easing:'cubic-bezier(.33,.67,.6,1)'}),R(360)],{duration:T,fill:'both'},n-b);go(l,[{transform:'translateY(34px)',opacity:0},{transform:'none',opacity:1}],{duration:450,delay:T-50,fill:'both',easing:'cubic-bezier(.25,1.4,.5,1)'},n-b)}
// The same in the middle of the window, for a big import. Gives back what ends it. Short waits show nothing.
function waitOn(){let n=null;const a=Date.now(),t=setTimeout(()=>{n=document.createElement('div');n.className='wton';n.innerHTML=WMK;document.body.append(n);waitRun(n.firstChild,a)},400);return()=>{clearTimeout(t);if(!n)return;if(CALM.matches)return n.remove();const b=Date.now();n.innerHTML=WMK;waitRun(n.firstChild,a,b);n.animate([{opacity:1},{opacity:0}],{duration:250,delay:waitEnd(a,b)+100,fill:'forwards'}).finished.catch(()=>{}).then(()=>n.remove())}}
// Double-click on the logo: a bulb and a string drop in, the string pulls itself, it's dark for a moment, then the light comes back
let LAMP=0
function lamp(){if(LAMP)return;LAMP=1;const n=document.createElement('div'),at=(t,f)=>setTimeout(f,t),c=n.classList,tug=(t,off)=>{at(t,()=>c.add('pull'));at(t+120,()=>c.toggle('off',off));at(t+220,()=>c.remove('pull'))};n.className='lamp';n.setAttribute('aria-hidden','true')
  n.innerHTML='<i></i><div class="hang b"><div class="sw"><svg width="80" height="170" viewBox="0 0 80 170"><circle class="halo" cx="40" cy="112" r="52"/><path d="M40 -90V70M32 70H48V84H32Z"/><path class="glass" d="M32 84C32 94 18 98 18 114A22 22 0 0 0 62 114C62 98 48 94 48 84Z"/></svg></div></div><div class="hang s"><div class="sw"><div class="tug"><svg width="16" height="190" viewBox="0 0 16 190"><path d="M8 -90V164"/><path fill="currentColor" d="M8 164L12 180H4Z"/></svg></div></div></div>'
  document.body.append(n);n.offsetWidth;c.add('in');tug(1000,true);tug(2200,false);at(2700,()=>c.remove('in'));at(3400,()=>{n.remove();LAMP=0})}
document.addEventListener('dblclick',e=>{if(e.target.closest?.('#mk,.abt svg,.ob-top b')){e.preventDefault();lamp()}})
