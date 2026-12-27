// Finds every text people can see and swaps it for a lookup, at build time. The source stays in plain English.
// A text with values in it becomes one message, such as "Due {0}", so each language can put the words in its own order.
// node tools/i18n.js in.js body.html out.js out.html messages.json
const acorn=require('./acorn.js'),fs=require('fs'),path=require('path')
const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'i18n.json'),'utf8')),DENY=new Set(cfg.not),ALLOW=new Set(cfg.also),ACC=new Set(cfg.accept),SKIPFN=new Set(cfg.skipFunctions),KEYS=new Set(cfg.keysOnly)
const [,,inF,bodyF,outF,outB,outM]=process.argv,src=fs.readFileSync(inF,'utf8'),ast=acorn.parse(src,{ecmaVersion:'latest'})
const msgs=[],at=new Map,plur=[],pat=new Map,ctx=[]
const id=(s,n)=>{if(!at.has(s)){at.set(s,msgs.length);msgs.push(s);ctx.push(n?src.slice(Math.max(0,n.start-50),n.end+30).replace(/\s+/g,' ').slice(0,220):'')}return at.get(s)}
const plural=(one,other)=>{if(!pat.has(one)){pat.set(one,plur.length);plur.push([one,other])}}
const ATTR=/^(title|aria-label|placeholder|alt|data-help)$/
const isStr=n=>n.type=='Literal'&&typeof n.value=='string'||n.type=='TemplateLiteral'||n.type=='BinaryExpression'&&n.operator=='+'&&(isStr(n.left)||isStr(n.right))
// A string, template or chain of + becomes a flat list: text, or a node
function flat(n){if(n.type=='Literal'&&typeof n.value=='string')return[n.value];if(n.type=='TemplateLiteral')return n.quasis.flatMap((q,i)=>[q.value.cooked,...(n.expressions[i]?[n.expressions[i]]:[])]);if(n.type=='BinaryExpression'&&isStr(n))return[...(isStr(n.left)?flat(n.left):[n.left]),...(isStr(n.right)?flat(n.right):[n.right])];return[n]}
const CODE=/[{}=;#\[\]_|\\]|^[.\/:]|\w:\w|\dpx|^data-|https?:|^--|^[a-z]+-[a-z]+$|\.(js|css|json|csv|png|pdf|txt)\b/
const words=s=>/[A-Za-z]{2}/.test(s)
function isMsg(raw,html){const s=raw.replace(/\0\d+\0/g,'').trim();if(DENY.has(s)||!words(s))return false;if(ALLOW.has(s))return true;if(html)return true;if(ACC.has(raw.trim().replace(/\0\d+\0/g,'{}')))return true;if(CODE.test(s))return false;if(/^[A-Z][a-z’]|^[A-Z] [a-z]/.test(s))return true;return /[a-z’]+ [a-z]/i.test(s)||/\s/.test(raw)&&ALLOW.has(s)}
let out
const js=n=>out(n),lit=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${')
// Splits the list into runs of text between tags, and puts a lookup where a run is a message
function runs(parts,node,force){let st='text',q='',attr='',buf=[],html=parts.some((p,i)=>typeof p=='string'&&(/<\/?[a-z]/i.test(p)||/<\/?$/.test(p)&&i<parts.length-1)),res='',used=0
  const flush=(isAttr)=>{if(!buf.length)return;let l=buf;buf=[];const plain=l=>l.map(p=>typeof p=='string'?lit(p):'${'+js(p)+'}').join('')
    let a='',z='';while(l.length>1&&typeof l[0]!='string'&&typeof l[1]=='string'&&/^[A-Z<]/.test(l[1])&&!/^[A-Z][A-Z]/.test(l[1])){a+=plain([l.shift()])}
    if(typeof l[0]=='string'){const m=l[0].match(/^(?:\s|&nbsp;|[·:,.]\s)+/);if(m&&(/^\s+$/.test(m[0])||html)&&!/^[,.:]/.test(m[0])){a+=lit(m[0]);l[0]=l[0].slice(m[0].length);if(!l[0])l.shift()}}
    if(typeof l.at(-1)=='string'){const m=l.at(-1).match(/\s+$/);if(m){z=lit(m[0]);l[l.length-1]=l.at(-1).slice(0,-m[0].length);if(!l.at(-1))l.pop()}}
    const ex=[];const raw=l.map(p=>typeof p=='string'?p:(ex.push(p),`\0${ex.length-1}\0`)).join('');
    if(!l.length||!isMsg(raw,html&&!isAttr||isAttr||force)){const w=raw.replace(/\0\d+\0/g,'{}');if(words(w)&&!CODE.test(w.replace(/\{\}/g,''))&&!/^[\w-]+$/.test(w)&&process.env.REJ)console.log('rej',JSON.stringify(w),src.slice(Math.max(0,node.start-40),node.end+20).replace(/\s+/g,' ').slice(0,150));res+=a+plain(l)+z;return}
    const key=raw.replace(/\0(\d+)\0/g,'{$1}');used++;res+=a+'${_t('+id(key,node)+(ex.length?',['+ex.map(js).join(',')+']':'')+')}'+z}
  for(const p of parts){if(typeof p!='string'){if(st=='text'||st=='attr')buf.push(p);else res+='${'+js(p)+'}';continue}
    if(!html){buf.push(p);continue}
    for(let i=0;i<p.length;){if(st=='text'){let j=p.slice(i).search(/<[\/a-z!]|<\/?$/i);j=j<0?p.length:i+j;if(j>i)buf.push(p.slice(i,j));i=j;if(i<p.length){flush();st='tag'}}
      else if(st=='tag'){const r=p.slice(i),m=r.match(/^[^>"]*/);res+=lit(m[0]);const w=m[0].match(/([\w-]+)=$/);i+=m[0].length;if(i>=p.length)break;if(p[i]=='>'){res+='>';i++;st='text'}else{res+='"';i++;attr=w?w[1]:'';st=ATTR.test(attr)?'attr':'val'}}
      else{let j=p.indexOf('"',i);if(j<0)j=p.length;if(st=='attr'){if(j>i)buf.push(p.slice(i,j))}else res+=lit(p.slice(i,j));i=j;if(i<p.length){if(st=='attr')flush(1);res+='"';i++;st='tag'}}}}
  flush(st=='attr');return[res,used]}
const FNARG=new Set(cfg.skipArguments),calleeName=c=>c.type=='Identifier'?c.name:c.type=='MemberExpression'&&!c.computed?c.property.name:''
const edits=[];let top=null
function visit(n,p,key,o={}){if(!n||typeof n.type!='string')return
  if(isStr(n)&&!(p?.type=='BinaryExpression'&&p.operator=='+'&&isStr(p))){const parts=flat(n);const skip=o.skip||p?.type=='Property'&&key=='key'||p?.type=='MemberExpression'&&key=='property'
    // inner expressions are handled when they are printed
    if(skip){if(o.keys&&parts.length==1&&typeof parts[0]=='string'&&words(parts[0])&&/^[A-Z]|^sales tax$/.test(parts[0])&&!DENY.has(parts[0]))id(parts[0],n);parts.forEach(x=>typeof x!='string'&&visit(x,n,'x',o));return}
    n._run={parts,force:o.force};parts.forEach(x=>typeof x!='string'&&visit(x,null,'x',{...o,force:0}));return}
  if(n.type=='CallExpression'){const f=calleeName(n.callee);visit(n.callee,n,'callee',o)
    if(f=='many'||f=='_n'){const a=n.arguments,v=x=>x?.type=='Literal'?x.value:x?.type=='ConditionalExpression'?null:null;const each=(x,g)=>x.type=='ConditionalExpression'?(each(x.consequent,g),each(x.alternate,g)):x.type=='Literal'&&g(x.value);if(f=='many')each(a[1],w=>plural('{0} '+w,'{0} '+w+'s'));else plural(v(a[1]),v(a[2]));visit(a[0],n,'a',o);a.slice(f=='many'?2:3).forEach(x=>visit(x,n,'a',o));if(a[1]?.type=='ConditionalExpression')visit(a[1].test,n,'t',o);return}
    if(f=='soft'&&n.arguments[1]){visit(n.arguments[0],n,'a',o);visit(n.arguments[1],n,'a',{...o,force:1});return}
    if(f=='_d'){n._k=id(n.arguments[0].value,n);n._d=1;return}
    if(f=='_k'){const k=n.arguments;n._k=id(k[0].value+'‖'+k[1].value,n);k.slice(2).forEach(x=>visit(x,n,'a',o));return}
    n.arguments.forEach((x,i)=>visit(x,n,'arg',FNARG.has(f)||FNARG.has(f+'/'+i)?{...o,skip:1}:o));return}
  if(o.force&&n.type=='BinaryExpression'&&/[=<>]/.test(n.operator)){visit(n.left,n,'left',{...o,force:0});visit(n.right,n,'right',{...o,force:0});return}
  if(n.type=='FunctionDeclaration'&&SKIPFN.has(n.id.name))o={...o,skip:1}
  if(n.type=='VariableDeclarator'&&n.id.type=='Identifier'){if(SKIPFN.has(n.id.name))o={...o,skip:1};if(KEYS.has(n.id.name))o={...o,skip:1,keys:1};if(cfg.allValues.includes(n.id.name))o={...o,force:1}}
  if(n.type=='AssignmentExpression'&&n.left.type=='Identifier'&&n.left.name=='why'){visit(n.right,n,'right',{...o,force:1});return}
  if(n.type=='AwaitExpression'&&o.skip){}
  for(const k in n){if(k=='type'||k=='start'||k=='end'||k[0]=='_')continue;const v=n[k];if(Array.isArray(v))v.forEach((x,i)=>x&&visit(x,n,k,n.type=='ArrayExpression'&&o.tool&&i<2?{...o,skip:1}:o));else if(v&&typeof v=='object'&&v.type)visit(v,n,k,n.type=='VariableDeclarator'&&n.id.name=='AIT'?{...o,ait:1}:o)}}
// AIT: names and descriptions are for the model, everything inside the functions is for the person
function visitAIT(d){const arr=d.init.callee.object;arr.elements.forEach(e=>{e.elements.forEach((x,i)=>visit(x,e,'el',x.type.includes('Function')?{}:{skip:1}))})}
for(const s of ast.body){if(s.type=='VariableDeclaration'){for(const d of s.declarations)d.id.name=='AIT'?visitAIT(d):visit(d,s,'d')}else visit(s,ast,'s')}
// Print: source as it is, with the marked nodes replaced
out=n=>{let r='',pos=n.start;const go=m=>{if(!m||typeof m.type!='string')return;if(m._k!=null){r+=src.slice(pos,m.start)+'_t('+m._k+(m.arguments.length>2?',['+m.arguments.slice(2).map(js).join(',')+']':'')+')';pos=m.end;return}if(m._run){const[t,u]=runs(m._run.parts,m,m._run.force),same=!u&&!hasRun(m._run.parts);r+=src.slice(pos,m.start);if(same)r+=src.slice(m.start,m.end);else{const one=/^\$\{(_t\(\d+\))\}$/.exec(t);r+=one?one[1]:'`'+t+'`'}pos=m.end;return}
    const ch=[];for(const k in m){if(k=='type'||k[0]=='_')continue;const v=m[k];if(Array.isArray(v))v.forEach(x=>x&&x.type&&ch.push(x));else if(v&&typeof v=='object'&&v.type)ch.push(v)}
    if(m.type=='Property'&&m.shorthand){return}
    ch.sort((a,b)=>a.start-b.start).forEach(go)};
  go(n);return r+src.slice(pos,n.end)}
const hasRun=ps=>ps.some(p=>typeof p!='string'&&(function f(m){if(!m||typeof m.type!='string')return false;if(m._run||m._k!=null)return true;for(const k in m){if(k[0]=='_'||k=='type')continue;const v=m[k];if(Array.isArray(v)?v.some(f):v&&typeof v=='object'&&f(v))return true}return false})(p))
// Top-level values that hold text are worked out again when the language changes
const live=new Set(cfg.live);const uses=(n,test)=>{let hit=false;(function f(m,p,key){if(hit||!m||typeof m.type!='string'||/Function/.test(m.type)&&!cfg.eager)return;if(test(m,p,key)){hit=true;return}for(const k in m){if(k=='type')continue;if(k=='_run')continue;const v=m[k];if(Array.isArray(v))v.forEach(x=>f(x,m,k));else if(v&&typeof v=='object')f(v,m,k)}})(n);return hit}
let code='',last=0;for(const s of ast.body){code+=src.slice(last,s.start);last=s.end;if(s.type!='VariableDeclaration'){code+=out(s);continue}
  const re=[],t=s.declarations.map(d=>{const before=msgs.length,i=d.init?out(d.init):'';const n=d.id.type=='Identifier'?d.id.name:'';
    const eager=d.init&&n&&!cfg.notLive.includes(n)&&(uses(d.init,m=>m._run&&/_t\(/.test(out(m)))||uses(d.init,(m,p,k)=>m.type=='Identifier'&&live.has(m.name)&&!(p?.type=='MemberExpression'&&k=='property'&&!p.computed)&&!(p?.type=='Property'&&k=='key')))
    if(eager){live.add(n);re.push(n+'='+i)}return src.slice(d.id.start,d.id.end)+(d.init?'='+i:'')})
  code+=(re.length?'let ':s.kind+' ')+t.join(',')+(re.length?'':src[s.end-1]==';'?';':'')+(re.length?`;_L.push(()=>{${re.join(';')}})`:'')}
code+=src.slice(last)
// The fixed parts of the page
let body=fs.readFileSync(bodyF,'utf8').replace(/<([a-z]\w*)([^>]*)>([^<]*)/g,(m,tag,at_,t)=>{let x=[];at_.replace(/(title|aria-label)="([^"]+)"/g,(_,k,v)=>x.push(k+':'+id(v)));if(words(t)&&!/^(svg|path)$/.test(tag))x.push('text:'+id(t.trim()));return x.length?`<${tag}${at_} data-l="${x.join(' ')}">${t}`:m})
fs.writeFileSync(outF,code);fs.writeFileSync(outB,body);fs.writeFileSync(outM,JSON.stringify({t:msgs,p:plur,ctx,live:[...live]},null,0))
