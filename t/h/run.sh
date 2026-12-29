cd /home/user/verve/t/h
F="$(gnustep-config --objc-flags | sed 's/-MMD\|-MP//g')"; gcc $F -w -c h.m -o h.o; gcc -g '-DAI_BASE(l,t)="http://127.0.0.1:8099" t' -Ddlopen=h_dlopen -Ddlsym=h_dlsym -c ../../mac/main.c -o m.o; gcc -rdynamic m.o h.o -o hh -lgnustep-gui -lgnustep-base -lobjc -lm -lpthread
mkdir -p "/tmp/hh/Library/Application Support" /tmp/hh/Downloads
HOME=/tmp/hh DISPLAY=:77 timeout -k 1 ${STREAM:-10} stdbuf -oL ./hh > o.txt 2>&1 </dev/null; echo exit $?; grep -v "offsets for style" o.txt | cut -c1-300 | head -${1:-120}; find /tmp/hh -type f | grep -v GNUstep
