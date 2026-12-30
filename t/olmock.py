# A stand-in for Ollama on 8098: three pieces, an error, or an answer that never ends
import socketserver,time,re
class H(socketserver.StreamRequestHandler):
    def handle(s):
        n=0
        while (l:=s.rfile.readline().strip()):
            if m:=re.match(rb'content-length: (\d+)',l,re.I):n=int(m[1])
        b=s.rfile.read(n);w=lambda x:(s.wfile.write(x),s.wfile.flush())
        if b'missing' in b:return w(b'HTTP/1.0 404 Not Found\r\n\r\n{"error":"model not found"}')
        w(b'HTTP/1.0 200 OK\r\n\r\n')
        try:
            for k in range(3 if b'slow' not in b else 200):
                t='{"message":{"content":"\u00fc\u65e5%d \\"q\\""}}\n'%k;t=t.encode();w(t[:20]);time.sleep(.15);w(t[20:])
            w(b'{"done":true}')
        except OSError:print('stopped after',k,flush=True)
socketserver.ThreadingTCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('127.0.0.1',8098),H).serve_forever()
