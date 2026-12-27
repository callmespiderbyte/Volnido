# Needs Java and the Mustang validator with its dependencies (Maven: org.mustangproject:validator) in /tmp/val/lib
cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; mkdir -p /tmp/einvc; javac -cp "/tmp/val/lib/*" -d /tmp/einvc Check.java && java -cp "/tmp/einvc:/tmp/val/lib/*" Check /tmp/einv/*.pdf /tmp/einv/*.xml 2>/tmp/einv/log.txt > /tmp/einv/out.txt; python3 - <<'P'
import re
for b in open('/tmp/einv/out.txt',encoding='utf-8').read().split('=== ')[1:]:
    n,x=b.split('\n',1);print(n.split('/')[-1],re.findall(r'<summary status="(\w+)"',x),re.findall(r'<profile>(.*?)</profile>',x),'pdf',re.findall(r'isCompliant=.?"?(\w+)',x)[:1])
    for m in sorted(set(re.findall(r'<(error|warning|notice|exception)[^>]*?(?:location="([^"]*)")?[^>]*>(.*?)</\1>',x,re.S))):print('  ',m[0],re.sub(r'\s+',' ',m[2])[:260])
    for m in sorted(set(re.findall(r'<rule [^>]*clause="([^"]*)"[^>]*status="failed".*?<description>(.*?)</description>',x,re.S))):print('   PDF/A',m[0],m[1][:200])
P
