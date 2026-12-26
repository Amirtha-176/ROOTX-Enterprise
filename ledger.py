"""Local review ledger. Never opens the monitored store for writing."""
from collections import OrderedDict
from contextlib import closing
from datetime import datetime,timezone
from pathlib import Path
from threading import Lock
import json, sqlite3

def signature(report):
    features={}
    for event in report['timeline']:
        features['event: '+event['kind']]=1
        if event['domain']!='Unknown':
            features['domain: '+event['domain']]=6
    for h in report['hypotheses']:
        features['path length: '+str(len(h['path']))]=1
    features['verdict: '+report['verdict']]=1
    features['severity: '+report['severity']]=1
    if report['gaps']:
        features['evidence gaps']=1
    return features

def compare(a,b):
    keys=a.keys()|b.keys()
    common=a.keys()&b.keys()
    score=sum(a[k] for k in common)/sum(max(a.get(k,0),b.get(k,0)) for k in keys)
    return round(score*100,1), sorted(common,key=lambda k:(-a[k],k))

class Ledger:
    def __init__(self,path,archive):
        self.path=Path(path)
        self.path.parent.mkdir(parents=True,exist_ok=True)
        self.lock=Lock()
        self.pending=OrderedDict()
        self.samples={}
        for file in sorted(Path(archive).glob('*.json')):
            r=json.loads(file.read_text(encoding='utf-8'))
            self.samples[r['review']['id']]=r
        with closing(sqlite3.connect(self.path)) as db:
            db.execute('CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY, recorded TEXT, body TEXT)')

    def remember(self,r,name):
        r['case']=name
        r['origin']='current'
        with self.lock:
            self.pending[r['review']['id']]=r
            while len(self.pending)>100:
                self.pending.popitem(last=False)
        return r

    def get(self,key):
        with self.lock:
            if key in self.pending:
                return self.pending[key]
        if key in self.samples:
            return dict(self.samples[key],origin='sample')
        with closing(sqlite3.connect(self.path)) as db:
            row=db.execute('SELECT body FROM reviews WHERE id=?',(key,)).fetchone()
        if not row: raise KeyError
        return json.loads(row[0])

    def decide(self,key,choice,reviewer):
        if reviewer not in ('Lead reviewer','Data engineer','Service owner','Duty engineer'):
            raise ValueError
        with self.lock:
            r=self.pending.get(key)
            if not r: raise KeyError
            p=r['review']
            if choice not in p['options'] or p['decision'] or p['execution_enabled'] or p['changes_applied']:
                raise ValueError
            stamp=datetime.now(timezone.utc).isoformat(timespec='microseconds')
            decision=dict(at=stamp,choice=choice,reviewer=reviewer)
            out=dict(r,origin='history',review=dict(p,status='Review recorded',decision=decision))
            with closing(sqlite3.connect(self.path)) as db, db:
                db.execute('INSERT INTO reviews VALUES(?,?,?)',(key,stamp,json.dumps(out)))
            del self.pending[key]
            return out

    def browse(self,current=None):
        sig=signature(current) if current else None
        rows=[]
        def add(r,source):
            p=r['review']
            if current and current['review']['id']==p['id']: return
            score,why=compare(sig,signature(r)) if sig else (None,[])
            rows.append(dict(id=p['id'],case=r['case'],cause=r['cause'],verdict=r['verdict'],
                             severity=r['severity'],created=p['created_utc'],runtime_ms=r.get('runtime_ms'),decision=p['decision'],source=source,score=score,why=why))
        with closing(sqlite3.connect(self.path)) as db:
            for row in db.execute('SELECT body FROM reviews ORDER BY recorded DESC'):
                add(json.loads(row[0]),'History')
        if current:
            for r in self.samples.values():
                add(r,'Example')
            rows.sort(key=lambda x:-x['score'])
        return rows
