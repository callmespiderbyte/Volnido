#!/usr/bin/env python3
"""Builds Offlance.exe on any system. Run build.py in the folder above first. Needs: pip install ziglang pillow.
WebView2.h and WebView2Loader.dll come from Microsoft's Microsoft.Web.WebView2 package on nuget.org."""
import base64,os,re,struct,subprocess as sp,sys,zipfile
from PIL import Image
W=os.path.dirname(os.path.abspath(__file__));O=W+'/../out';VER='0.9.5';T='--test' in sys.argv;B=O+'/win';os.makedirs(B,exist_ok=True)
pak=b''
for d,_,fs in sorted(os.walk(O+'/app')):
    for f in sorted(fs):
        n=os.path.relpath(os.path.join(d,f),O+'/app').replace(os.sep,'/').encode()
        if f.endswith('.woff2'):continue
        b=open(os.path.join(d,f),'rb').read()
        # WebView2 can drop fonts a stylesheet asks for while the page opens, so they travel inside the stylesheet
        if f=='font.css':b=re.sub(rb'url\(([\w-]+\.woff2)\)',lambda m:b'url(data:font/woff2;base64,'+base64.b64encode(open(os.path.join(d,m[1].decode()),'rb').read())+b')',b)
        pak+=struct.pack('<II',len(n),len(b))+n+b
open(B+'/app.pak','wb').write(pak);open(B+'/loader.bin','wb').write(open(W+'/WebView2Loader.dll','rb').read())
Image.open(W+'/../mac/Offlance.icns').convert('RGBA').save(B+'/verve.ico',sizes=[(s,s) for s in(16,24,32,48,64,128,256)])
v=VER.replace('.',',')+',0'
open(B+'/verve.rc','w').write(f'''1 ICON "verve.ico"
1 RCDATA "app.pak"
2 RCDATA "loader.bin"
1 24 {{ "<?xml version=""1.0"" encoding=""UTF-8""?><assembly xmlns=""urn:schemas-microsoft-com:asm.v1"" manifestVersion=""1.0""><trustInfo xmlns=""urn:schemas-microsoft-com:asm.v3""><security><requestedPrivileges><requestedExecutionLevel level=""asInvoker"" uiAccess=""false""/></requestedPrivileges></security></trustInfo><dependency><dependentAssembly><assemblyIdentity type=""win32"" name=""Microsoft.Windows.Common-Controls"" version=""6.0.0.0"" processorArchitecture=""*"" publicKeyToken=""6595b64144ccf1df"" language=""*""/></dependentAssembly></dependency><compatibility xmlns=""urn:schemas-microsoft-com:compatibility.v1""><application><supportedOS Id=""{{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}}""/></application></compatibility></assembly>" }}
1 VERSIONINFO FILEVERSION {v} PRODUCTVERSION {v}
{{ BLOCK "StringFileInfo" {{ BLOCK "040904b0" {{ VALUE "FileDescription", "Offlance" VALUE "ProductName", "Offlance" VALUE "CompanyName", "Jomiro Eming Design Lab" VALUE "ProductVersion", "{VER}" VALUE "FileVersion", "{VER}" VALUE "OriginalFilename", "Offlance.exe" }} }} BLOCK "VarFileInfo" {{ VALUE "Translation", 0x409, 1200 }} }}
''')
Z=[sys.executable,'-m','ziglang'];sp.run(Z+['rc','/fo',B+'/verve.res','--',B+'/verve.rc'],check=True,cwd=B)
exe=B+('/test.exe' if T else '/Offlance.exe')
sp.run(Z+['cc','-target','x86_64-windows-gnu','-O2','-Wall','-Wextra','-Wno-unknown-pragmas','-I',W,'-municode','-s',*(['-DTEST','-DAI_BASE(l,t)="http://127.0.0.1:8099" t','-DOLPORT=8098','-Wl,--subsystem,console'] if T else ['-Wl,--subsystem,windows']),'-o',exe,W+'/main.c',B+'/verve.res',*('-l'+x for x in('ole32','oleaut32','uuid','shell32','shlwapi','comdlg32','crypt32','user32','gdi32','advapi32','winhttp','ws2_32'))],check=True)
if not T:
    with zipfile.ZipFile(f'{O}/Offlance-{VER}-windows-test.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.write(exe,'Offlance/Offlance.exe')
        for a,b in(('setup.txt','Setup instructions (Windows).txt'),('WebView2 licence.txt','WebView2 licence.txt')):z.writestr('Offlance/'+b,open(W+'/'+a,encoding='utf-8').read().replace('\r\n','\n').replace('\n','\r\n'))
print(os.path.getsize(exe))
