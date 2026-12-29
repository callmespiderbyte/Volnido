#!/usr/bin/env python3
"""Builds Offlance.app and the disk image on any system. Run build.py in the folder above first.
Needs: pip install ziglang, xorriso, and rcodesign (path in RCODESIGN) for the free ad hoc signature."""
import os,shutil,struct,subprocess as sp,sys,zlib,plistlib,zipfile
M=os.path.dirname(os.path.abspath(__file__));O=M+'/../out';VER='0.9.4';A=O+'/dmg/Offlance.app/Contents'
shutil.rmtree(O+'/dmg',ignore_errors=True);os.makedirs(A+'/MacOS');os.makedirs(A+'/Resources')
bins=[]
for arch,cpu,sub,al in(('x86_64',0x01000007,3,12),('aarch64',0x0100000c,0,14)):
    f=f'{O}/verve-{arch}';sp.run([sys.executable,'-m','ziglang','cc','-target',arch+'-macos.13.0','-O2','-Wall','-Wextra','-Wl,-s','-o',f,M+'/main.c'],check=True);bins.append((cpu,sub,al,open(f,'rb').read()))
out=bytearray(struct.pack('>II',0xcafebabe,2)+bytes(40));off=0x4000
for i,(cpu,sub,al,b) in enumerate(bins):
    off=(off+0x3fff)//0x4000*0x4000 if i else 0x4000
    out[8+20*i:28+20*i]=struct.pack('>IIIII',cpu,sub,off,len(b),al);out+=bytes(off-len(out))+b;off=len(out)
open(A+'/MacOS/Offlance','wb').write(out);os.chmod(A+'/MacOS/Offlance',0o755)
shutil.copy(M+'/Offlance.icns',A+'/Resources');shutil.copytree(O+'/app',A+'/Resources/app')
plistlib.dump({'CFBundleDevelopmentRegion':'en','CFBundleDisplayName':'Offlance','CFBundleExecutable':'Offlance','CFBundleIconFile':'Offlance','CFBundleIdentifier':'de.jomiro.offlance','CFBundleInfoDictionaryVersion':'6.0','CFBundleName':'Offlance','CFBundlePackageType':'APPL','CFBundleShortVersionString':VER,'CFBundleVersion':VER,'LSApplicationCategoryType':'public.app-category.productivity','LSMinimumSystemVersion':'13.0','NSAppTransportSecurity':{'NSAllowsLocalNetworking':True,'NSExceptionDomains':{'localhost':{'NSExceptionAllowsInsecureHTTPLoads':True}}},'NSDownloadsFolderUsageDescription':'Offlance saves invoice PDFs here so you can attach them to an email.','NSHighResolutionCapable':True,'NSHumanReadableCopyright':'Jomiro Eming Design Lab','NSPrincipalClass':'NSApplication'},open(A+'/Info.plist','wb'))
sp.run([os.environ.get('RCODESIGN','rcodesign'),'sign',O+'/dmg/Offlance.app'],check=True)
shutil.copy(M+'/setup.txt',O+'/dmg/Setup instructions (Mac).txt');os.symlink('/Applications',O+'/dmg/Applications')
img=O+'/verve.img'
if os.path.exists(img):os.remove(img)
sp.run(['xorriso','-as','mkisofs','-quiet','-V','Offlance','-R','-dir-mode','0755','-o',img,O+'/dmg'],check=True)
# Disk image: the ISO in zlib chunks, with Apple's index and trailer
raw=open(img,'rb').read();raw+=bytes(-len(raw)%512);n=len(raw)//512;data=b'';runs=b''
for s in range(0,n,512):
    c=zlib.compress(raw[s*512:(s+512)*512],9);k=min(512,n-s);runs+=struct.pack('>IIQQQQ',0x80000005,0,s,k,len(data),len(c));data+=c
runs+=struct.pack('>IIQQQQ',0xffffffff,0,n,0,len(data),0);crc=zlib.crc32(raw)&0xffffffff
sumf=lambda v:struct.pack('>III',2,32,v)+bytes(124)
mish=b'mish'+struct.pack('>IQQQII',1,0,n,0,520,0)+bytes(24)+sumf(crc)+struct.pack('>I',len(runs)//40)+runs
nm='whole disk (Apple_HFS : 0)';pl=plistlib.dumps({'resource-fork':{'blkx':[{'Attributes':'0x0050','CFName':nm,'Data':mish,'ID':'0','Name':nm}],'plst':[{'Attributes':'0x0050','Data':bytes(1032),'ID':'0','Name':''}]}})
koly=b'koly'+struct.pack('>IIIQQQQQII',4,512,1,0,0,len(data),0,0,1,1)+os.urandom(16)+sumf(zlib.crc32(data)&0xffffffff)+struct.pack('>QQ',len(data),len(pl))+bytes(120)+sumf(zlib.crc32(struct.pack('>I',crc))&0xffffffff)+struct.pack('>IQ',1,n)+bytes(12)
assert len(koly)==512
dmg=f'{O}/Offlance-{VER}.dmg';open(dmg,'wb').write(data+pl+koly)
with zipfile.ZipFile(f'{O}/Offlance-{VER}.zip','w',zipfile.ZIP_DEFLATED) as z:z.write(dmg,f'Offlance-{VER}.dmg')
print(os.path.getsize(dmg),os.path.getsize(dmg[:-3]+'zip'))
