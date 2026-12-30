// A stand-in for the Mac shell: same messages, same files, served to Chromium.
const L=require('./lib'),fs=require('fs'),path=require('path');
exports.open=async(dir,app,ver,o={})=>{const old=ver=='0.1.0';for(const d of['files','backups','Downloads'])fs.mkdirSync(dir+'/'+d,{recursive:true});const df=()=>old||!fs.existsSync(dir+'/verve-data.json')?dir+'/data.json':dir+'/verve-data.json';const log=[];
 const S=await L.start(1440,900,o);const{c,p}=S;const ans=(i,v)=>p.evaluate(([i,v])=>__r(i,v),[+i,v]).catch(()=>{});
 await c.exposeFunction('__post',async s=>{const k=s.indexOf('\n'),m=s.slice(0,k),a=s.slice(k+1);log.push(s.slice(0,60));const[x,...r]=a.split('\n');
  if(m=='save'){JSON.parse(a);const d=new Date().toISOString().slice(0,10);fs.writeFileSync(old?dir+'/data.json':dir+'/verve-data.json',a);if(!fs.existsSync(`${dir}/backups/${d}.json`))fs.writeFileSync(`${dir}/backups/${d}.json`,a)}
  if(m=='put'){if(!/^[\w .-]+$/.test(x))throw Error('bad put '+x);fs.writeFileSync(dir+'/files/'+x,Buffer.from(r.join(''),'base64'))}
  if(m=='backups')ans(x,JSON.stringify(fs.readdirSync(dir+'/backups')));
  if(m=='keep'){const t=`${dir}/backups/${r[0]}.json`;if(!fs.existsSync(t))fs.copyFileSync(df(),t);ans(x,1)}
  if(m=='saveas'){fs.writeFileSync(dir+'/Downloads/'+r[0],Buffer.from(r[1],'base64'));ans(x,1)}
  if(m=='pickdir')ans(x,dir+'/exp');if(m=='autoexp'){fs.mkdirSync(r[0],{recursive:true});fs.writeFileSync(r[0]+'/'+r[1],Buffer.from(r[3],'base64'));ans(x,1)}
  if(m=='aikey'){S.keys??={};const k=r.slice(1).join('\n');S.keys[r[0]]=k;ans(x,/^[!-~]*$/.test(k)?1:0)}if(m=='ailist'||m=='ai'){const f=S.ai||(()=>[0,'']);const[c,j]=S.keys?.[r[0]]||r[0]=='ollama'?await f(m,r[0],r[1],r.slice(2).join('\n')):[1,''];ans(x,c+'\n'+(typeof j=='string'?j:JSON.stringify(j)))}
  if(m=='view'){(S.opened??=[]).push(r);ans(x,fs.existsSync(dir+'/files/'+r[0])?1:0)}
  // word by word: S.ai answers as before, S.stream(body, line=>) can send pieces itself
  if(m=='aistream'){const b=r.join('\n'),put=l=>p.evaluate(([i,t])=>__s(i,t),[+x,l+'\n']).catch(()=>{});if(S.stream){const c=await S.stream(b,put,+x);ans(x,c)}else{const[c,j]=await(S.ai||(()=>[0,'']))('ai','ollama',JSON.parse(b).model,b);if(c==200){await put(JSON.stringify({done:true,...(typeof j=='string'?JSON.parse(j):j)}));ans(x,'200\n')}else ans(x,c+'\n'+(typeof j=='string'?j:JSON.stringify(j)))}}
  if(m=='aihalt')(S.halted??=[]).push(+x);
  if(m=='dl')fs.writeFileSync(dir+'/Downloads/'+x,Buffer.from(r[0],'base64'))});
 await c.addInitScript(()=>{window.webkit={messageHandlers:{v:{postMessage:s=>window.__post(s)}}}});
 await c.route('http://verve.test/**',async r=>{const u=decodeURIComponent(new URL(r.request().url()).pathname);let b,t='application/octet-stream';if(u=='/data.js'){b=`window.VERVE={version:"${ver}",built:"x",os:"${o.os||"mac"}",data:${fs.existsSync(df())?fs.readFileSync(df(),'utf8'):'null'}}`;t='text/javascript'}else{const f=/^\/(files|backups)\//.test(u)?dir+u:app+u;if(!fs.existsSync(f))return r.fulfill({status:404,body:''});b=fs.readFileSync(f);t={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||t}return r.fulfill({body:b,contentType:t})});
 await p.goto('http://verve.test/index.html');await p.waitForTimeout(600);return Object.assign(S,{log,dir})};
