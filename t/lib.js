const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const exe=fs.readdirSync('/opt/pw-browsers').filter(x=>/^chromium-/.test(x)).map(x=>['chrome-linux64','chrome-linux'].map(d=>`/opt/pw-browsers/${x}/${d}/chrome`).find(fs.existsSync)).find(Boolean);
exports.start=async(w=1440,h=900,o={})=>{const b=await chromium.launch({executablePath:exe});const c=await b.newContext({viewport:{width:w,height:h},...o});const p=await c.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>m.type()=='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push('C '+m.text()));
 await c.route(/fonts\.googleapis/,r=>r.fulfill({contentType:'text/css',body:fs.readFileSync('/home/user/verve/mac/lib/font.css','utf8').replace(/url\(["']?([^)"']+)/g,'url(https://lib.test/$1')}));
 await c.route(/lib\.test|cdnjs/,r=>r.fulfill({headers:{'access-control-allow-origin':'*'},body:fs.readFileSync('/home/user/verve/mac/lib/'+path.basename(r.request().url()))}));
 return{b,c,p,errs}};
exports.shot=(p,n,o={})=>p.screenshot({path:'/home/user/verve/t/s/'+n+'.png',...o});
