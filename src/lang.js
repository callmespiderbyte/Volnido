// Languages. The source is written in plain English; tools/i18n.js swaps every visible text for _t(number, values) at build time.
// MSG holds the English texts, TRL the translations from lang/*.json in the same order. A text without a translation shows in English.
const LNG={en:'English',de:'Deutsch',fr:'Français',es:'Español',it:'Italiano',pt:'Português',nl:'Nederlands',pl:'Polski',sv:'Svenska',uk:'Українська',ru:'Русский',ja:'日本語',ko:'한국어',zh:'简体中文'},LOCS={en:'en-GB',de:'de-DE',fr:'fr-FR',es:'es-ES',it:'it-IT',pt:'pt-PT',nl:'nl-NL',pl:'pl-PL',sv:'sv-SE',uk:'uk-UA',ru:'ru-RU',ja:'ja-JP',ko:'ko-KR',zh:'zh-CN'}
const PDFF=/*PDFF*/null,MSG=/*MSG*/[],TRL=/*TRL*/{},_L=[],MIX=new Map(MSG.map((m,i)=>[m,i])),fill=(s,a)=>a?s.replace(/\{(\d)\}/g,(m,i)=>a[i]??''):s
let LG='en',LOC='en-GB'
// Japanese, Korean and Chinese: no spaces to break lines at, commas between thousands
const CJK=()=>/^(ja|ko|zh)$/.test(LG)
const _t=(i,a)=>fill(TRL[LG]?.t[i]||MSG[i].split('‖')[0],a),_x=s=>MIX.has(s)?_t(MIX.get(s)):s
// One or several. Polish, Ukrainian and Russian have three forms: one, a few, many. Japanese, Korean and Chinese have one.
const _n=(n,one,other,...a)=>{const f=TRL[LG]?.p[one],c=LG=='pt'||LG=='es'||LG=='it'||LG=='en'?(n==1?'one':'other'):new Intl.PluralRules(LOC).select(n);return fill(f?c=='one'?f[0]:c=='few'?f[1]:f.at(-1):c=='one'?one:other,[n,...a])},many=(n,w)=>_n(n,'{0} '+w,'{0} '+w+'s')
const _and=l=>new Intl.ListFormat(LOC,{type:'conjunction'}).format(l),lc=s=>LG=='de'?s:s.toLocaleLowerCase(LOC),dn_=k=>vatUp(new Date(2024,0,k||7).toLocaleDateString(LOC,{weekday:'long'}))
// Does f in another language and comes back. Only for work that finishes at once.
const inL=(l,f)=>{const a=LG,b=LOC;LG=l;LOC=LOCS[l];try{return f()}finally{LG=a;LOC=b}}
const lgGuess=()=>{for(const l of navigator.languages||[navigator.language]){const k=String(l).slice(0,2).toLowerCase();if(LNG[k])return k}return'en'}
function setLang(l){LG=LNG[l]?l:'en';LOC=LOCS[LG];_L.forEach(f=>f());document.documentElement.lang=LG;document.querySelectorAll('[data-l]').forEach(n=>n.dataset.l.split(' ').forEach(x=>{const[k,i]=x.split(':');if(k!='text')n.setAttribute(k,_t(+i));else{const t=[...n.childNodes].find(c=>c.nodeType==3&&c.data.trim());if(t)t.data=_t(+i)}}))}
// Reads a number however it's typed: 1,234.50, 1.234,50 or 1 234,50
const numOf=v=>{let s=String(v??'').replace(/[^\d.,-]/g,'');const c=s.lastIndexOf(','),d=s.lastIndexOf('.');if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');else if(c>=0||d>=0){const k=c>=0?',':'.',p=s.split(k);s=p.length>2||/^-?[1-9]\d{0,2}$/.test(p[0])&&p[1].length==3&&(k==','?CJK()||LG=='en':!CJK()&&LG!='en')?p.join(''):p.join('.')}return parseFloat(s)}
