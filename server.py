import json,sys,os,time
from insights import experiment
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from engine import live,snapshot
from ledger import Ledger
from incident_pdf import pdf

ROOT=Path(__file__).parent
def build(path,demo=False,port=8787,folder=None):
    home=Path(folder or os.getenv('ROOTX_HOME') or Path.home()/'.rootx')
    ledger=home/'reviews.sqlite3'
    if ledger.resolve()==Path(path).resolve():raise ValueError('Choose a separate history path')
    store=Ledger(ledger,ROOT/'approval_packages')
    catalog=json.loads((ROOT/'examples.json').read_text())
    class Handler(BaseHTTPRequestHandler):
        def respond(self,body,mime='application/json',status=200):
            raw=isinstance(body,bytes)
            self.send_response(status)
            self.send_header('Content-Type',mime if raw else mime+'; charset=utf-8')
            if raw:self.send_header('Content-Disposition','attachment; filename="RootX-'+self.path.split('/')[-1]+'"')
            self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'")
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.end_headers()
            self.wfile.write(body if raw else body.encode())
        def allowed(self):
            hosts=('127.0.0.1:'+str(self.server.server_port),'localhost:'+str(self.server.server_port))
            return self.headers.get('Host') in hosts and self.headers.get('Origin') in (None,*('http://'+h for h in hosts))
        def capture(self,reader,title):
            start=time.perf_counter()
            report=reader()
            report['runtime_ms']=round((time.perf_counter()-start)*1000,3)
            return store.remember(report,title)
        def do_GET(self):
            if not self.allowed():return self.respond('{}',status=403)
            if self.path in ('/app.js','/style.css','/'):
                f,m={'/':('index.html','text/html'),'/style.css':('style.css','text/css'),'/app.js':('app.js','text/javascript')}[self.path]
                return self.respond((ROOT/f).read_text(encoding='utf8'),m)
            try:
                if self.path=='/live':
                    result=self.capture(lambda:live(path,demo),'Shipment tracking' if demo else 'SQLite feed')
                elif self.path=='/monitor':
                    last=live(path,demo)
                    result={k:last[k] for k in ('series','at','timeline','verdict','cause','severity') if k in last}
                elif self.path=='/examples':result=catalog
                elif self.path=='/history':result=store.browse()
                elif self.path.startswith('/similar/'):result=store.browse(store.get(self.path[9:]))
                elif self.path.startswith('/record/'):result=store.get(self.path[8:])
                elif self.path.startswith('/pdf/') and self.path.endswith('.pdf'):
                    return self.respond(pdf(store.get(self.path[5:-4])),'application/pdf')
                else:raise KeyError
            except KeyError:return self.respond('{}',status=404)
            except Exception:return self.respond('{}',status=503)
            self.respond(json.dumps(result))
        def do_POST(self):
            if not self.allowed():return self.respond('{}',status=403)
            if self.path not in ('/inspect','/decision','/experiment'):return self.respond('{}',status=404)
            try:
                size=int(self.headers['Content-Length'])
                if not 0<size<=256000:raise ValueError
                body=json.loads(self.rfile.read(size))
                if self.path=='/experiment':
                    if set(body)!={'id','capacity','minutes'}:raise ValueError
                    result=experiment(store.get(body['id']),body['capacity'],body['minutes'])
                elif self.path=='/decision':
                    if set(body)!=set(('id','choice','reviewer')):raise ValueError
                    try:result=store.decide(body['id'],body['choice'],body['reviewer'])
                    except KeyError:return self.respond('{}',status=409)
                else:
                    title=next((k for k,v in catalog.items() if body==v),'Custom snapshot')
                    result=self.capture(lambda:snapshot(body),title)
            except Exception:return self.respond('{}',status=400)
            self.respond(json.dumps(result))
    return ThreadingHTTPServer(('127.0.0.1',port),Handler)

def serve(path,demo=False):
    with build(path,demo) as srv:
        print('Open http://127.0.0.1:8787',flush=True)
        try:srv.serve_forever()
        except KeyboardInterrupt:pass
if __name__=='__main__':serve(sys.argv[1])
