from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen, Request
from urllib.error import HTTPError
from threading import Thread
from concurrent.futures import ThreadPoolExecutor
import unittest,json
from server import build
from challenge import cases
from engine import snapshot

class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.examples=json.loads(Path('examples.json').read_text())
        self.start()
        self.addCleanup(self.stop)

    def start(self):
        self.server=build(Path(self.tmp.name)/'unused.db',port=0,folder=self.tmp.name)
        self.base='http://127.0.0.1:'+str(self.server.server_port)
        self.worker=Thread(target=self.server.serve_forever,args=(.01,))
        self.worker.start()

    def stop(self):
        self.server.shutdown()
        self.worker.join()
        self.server.server_close()

    def call(self,path,payload=None):
        req=Request(self.base+path,None if payload is None else json.dumps(payload).encode())
        with urlopen(req,timeout=5) as r:
            if path.startswith('/pdf/'):return r.read()
            return json.load(r)

    def packet(self,case='Provider quota'):
        r=self.call('/inspect',self.examples[case])
        return dict(id=r['review']['id'],choice='Approve proposal',reviewer='Duty engineer')

    def test_saved_across_server_restarts(self):
        p=self.packet()
        row=self.call('/decision',p)
        self.stop()
        self.start()
        self.assertEqual(row,self.call('/record/'+p['id']))
        self.assertEqual(self.call('/history')[0]['decision']['choice'],p['choice'])
        self.assertFalse(row['review']['changes_applied'] or row['review']['execution_enabled'])

    def test_no_double_decision(self):
        p=self.packet()
        def submit(_):
            try:self.call('/decision',p);return 200
            except HTTPError as e:return e.code
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(submit,[0,1])),[200,409])
        self.assertEqual(len(self.call('/history')),1)

    def test_server_rejects_unsupported_action(self):
        for case in ['Competing causes','Healthy probes','Missing logs']:
            with self.assertRaises(HTTPError) as fail:self.call('/decision',self.packet(case))
            self.assertEqual(fail.exception.code,400)
        self.assertEqual(self.call('/history'),[])

    def test_decision_outcomes(self):
        for choice in ['Reject','Request more evidence','Acknowledge']:
            p=self.packet('Healthy probes' if choice=='Acknowledge' else 'Provider quota')
            r=self.call('/decision',dict(p,choice=choice))
            self.assertEqual(r['review']['decision']['choice'],choice)
            self.assertIs(r['review']['changes_applied'],False)

    def test_no_arbitrary_fields_or_execution(self):
        p=self.packet()
        for route,obj in [('/decision',dict(p,execute=True)),('/decision',dict(p,choice='Run fix')),('/execute',p)]:
            with self.assertRaises(HTTPError):self.call(route,obj)
        self.assertFalse(self.call('/history'))

    def test_similarity_after_restart(self):
        p=self.packet()
        self.call('/decision',p)
        self.stop()
        self.start()
        key=self.packet()['id']
        rows=self.call('/similar/'+key)
        self.assertEqual(rows[0]['id'],p['id'])
        self.assertIn('domain: API throttling',rows[0]['why'])
        self.assertEqual(rows[0]['score'],100)
        self.assertNotIn(key,[r['id'] for r in rows])
        self.assertLess(rows[-1]['score'],rows[0]['score'])

    def test_download(self):
        p=self.packet()
        url='/pdf/'+p['id']+'.pdf'
        first=self.call(url)
        self.call('/decision',p)
        pdf=self.call(url)
        self.assertNotEqual(first,pdf)
        self.assertTrue(pdf.startswith(b'%PDF'))
        self.assertIn(b'Approve proposal'.hex().encode(),pdf)
        self.assertTrue(pdf.endswith(b'%%EOF\n'))

    def test_additional_scenarios(self):
        for title,obj,expected,cause in cases():
            with self.subTest(title=title):
                out=snapshot(obj)
                self.assertEqual(out['review']['status'],expected)
                if cause:self.assertEqual(out['cause'],cause)

    def test_compare_and_sandbox(self):
        r=self.call('/inspect',next(cases())[1])
        self.assertEqual(len(r['review']['comparison']),3)
        body=dict(id=r['review']['id'],capacity=9,minutes=3)
        out=self.call('/experiment',body)
        self.assertEqual([out[k] for k in ('processed','pending','drain_minutes','mapped_rows','unique_ids','mismatches')],[27,73,12,100,100,0])
        self.assertIn('no such column',out['original_query'])
        self.assertEqual(r,self.call('/record/'+body['id']))
        self.assertFalse(self.call('/history'))

    def test_experiment_input_and_gate(self):
        p=self.packet()
        body=dict(id=p['id'],capacity=50,minutes=5)
        for bad in [dict(minutes=-4),dict(capacity=0),dict(capacity=True),dict(capacity=501),dict(sql='anything'),dict(id=self.packet('Competing causes')['id'])]:
            with self.assertRaises(HTTPError):self.call('/experiment',dict(body,**bad))
        self.call('/decision',p)
        with self.assertRaises(HTTPError):self.call('/experiment',body)

    def test_observed_and_reachable(self):
        o=next(cases())[1]
        o['nodes']['sync-117']['deps'].append('secondary')
        o['nodes']['secondary']=dict(deps=['in-42'],events=[])
        r=snapshot(o)
        self.assertEqual(r['explanation']['downstream'],{'N1':0,'N0':1,'N2':1})
        self.assertEqual(r['explanation']['observed'],['N0','N1'])

    def test_support_and_gaps(self):
        for o in [*self.examples.values(),*[c[1] for c in cases()]]:
            r=snapshot(o)
            self.assertEqual(sum(x['points'] for x in r['explanation']['points']),r['hypotheses'][0]['score'] if r['hypotheses'] else 0)
            if r['gaps']:self.assertFalse(r['review']['comparison'])

    def test_independent_unknown(self):
        o=next(cases())[1]
        o['nodes']['sync-117']['deps'].append('partner')
        o['nodes']['partner']=dict(deps=[],events=[[890,'error','zzxx']])
        self.assertEqual(snapshot(o)['review']['status'],'Evidence required')

    def test_negated_error(self):
        o=next(cases())[1]
        o['nodes']['in-42']['events'][-1][-1]='schema mismatch not present'
        self.assertEqual(snapshot(o)['review']['status'],'Evidence required')

    def test_monitor_is_not_a_review(self):
        from simulator import generate
        import sqlite3
        db=sqlite3.connect(Path(self.tmp.name)/'unused.db')
        o=generate()
        db.executescript('CREATE TABLE alerts(node,at);CREATE TABLE telemetry(node,payload);')
        db.execute('INSERT INTO alerts VALUES (?,?)',('tracking',o['signal']['at']))
        db.executemany('INSERT INTO telemetry VALUES (?,?)',[(k,json.dumps(v)) for k,v in o['nodes'].items()])
        db.commit()
        db.close()
        record=self.call('/monitor')
        self.assertEqual(record['cause'],'Schema drift at N1')
        self.assertNotIn('review',record)
        self.assertFalse(self.call('/history'))
