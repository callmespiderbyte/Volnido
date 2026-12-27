import http.server,json,sys
class H(http.server.BaseHTTPRequestHandler):
    def r(s,m):
        n=int(s.headers.get('Content-Length') or 0);b=s.rfile.read(n).decode()
        o=json.dumps({'m':m,'path':s.path,'key':[s.headers.get(k) for k in('x-api-key','Authorization','x-goog-api-key','anthropic-version')],'len':n,'body':b[:80],'q':'“ü🐦"\\'},ensure_ascii=False).encode()
        if 'bad' in b:s.send_response(401)
        else:s.send_response(200)
        s.send_header('Content-Length',str(len(o)));s.end_headers();s.wfile.write(o)
    def do_GET(s):s.r('GET')
    def do_POST(s):s.r('POST')
    def log_message(s,*a):pass
http.server.ThreadingHTTPServer(('127.0.0.1',8099),H).serve_forever()
