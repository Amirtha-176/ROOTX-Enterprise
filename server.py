import json,sys
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from engine import live,snapshot

ROOT=Path(__file__).parent
def serve(path,demo=False):
    class Handler(BaseHTTPRequestHandler):
        def respond(self,body,mime='application/json',status=200):
            self.send_response(status)
            self.send_header('Content-Type',mime+'; charset=utf-8')
            self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'")
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.end_headers()
            self.wfile.write(body.encode())
        def do_GET(self):
            if self.path in ('/app.js','/style.css'):
                return self.respond((ROOT/self.path[1:]).read_text(encoding='utf8'),'text/css' if self.path.endswith('css') else 'text/javascript')
            if self.path=='/':
                return self.respond((ROOT/'index.html').read_text(encoding='utf8'),'text/html')
            try:
                if self.path=='/live':
                    return self.respond(json.dumps(live(path,demo)))
                if self.path=='/examples':
                    return self.respond((ROOT/'examples.json').read_text())
            except Exception:
                return self.respond('{}',status=503)
            self.respond('{}',status=404)
        def do_POST(self):
            try:
                if self.headers.get('Origin') not in (None,'http://127.0.0.1:8787','http://localhost:8787'):
                    raise ValueError
                size=int(self.headers['Content-Length'])
                if self.path!='/inspect' or not 0<size<=256000:
                    raise ValueError
                result=snapshot(json.loads(self.rfile.read(size)))
            except Exception:
                return self.respond('{}',status=400)
            self.respond(json.dumps(result))
    print('Open http://127.0.0.1:8787',flush=True)
    with ThreadingHTTPServer(('127.0.0.1',8787),Handler) as srv:
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass
if __name__=='__main__':
    serve(sys.argv[1])
