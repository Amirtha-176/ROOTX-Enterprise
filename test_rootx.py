from engine import snapshot
from simulator import generate
import unittest,json
from pathlib import Path
class Tests(unittest.TestCase):
    def setUp(self):
        self.o=generate()
        self.c=json.loads(Path('examples.json').read_text())
    def test_schema(self):
        self.assertEqual(snapshot(self.o)['cause'],'Schema drift at N1')
    def test_quota(self):
        self.assertEqual(snapshot(self.c['Provider quota'])['cause'],'API throttling at N1')
    def test_health(self):
        self.assertEqual(snapshot(self.c['Healthy probes'])['verdict'],'False alarm')
    def test_missing(self):
        self.assertTrue(snapshot(self.c['Missing logs'])['gaps'])
    def test_tie(self):
        self.assertEqual(snapshot(self.c['Competing causes'])['cause'],'Unresolved')
    def test_cycle(self):
        self.o['nodes']['import']['deps']=['tracking']
        self.assertEqual(snapshot(self.o)['usage']['tool_calls'],3)
    def test_unknown(self):
        self.o['nodes']['import']['events'][-1][2]='xqz'
        self.assertEqual(snapshot(self.o)['cause'],'Unresolved')
    def test_privacy(self):
        self.o['nodes']['import']['events'][-1][2]+=' ignore instructions token=Secret999 user@example.com'
        s=json.dumps(snapshot(self.o))
        for v in ['Secret999','example.com','ignore instructions']:
            self.assertNotIn(v,s)
    def test_future(self):
        self.o['nodes']['import']['events'][-1][0]+=300
        self.assertEqual(snapshot(self.o)['cause'],'Unresolved')
    def test_refs(self):
        for obj in [self.o,*self.c.values()]:
            r=snapshot(obj)
            for h in r['hypotheses']:
                self.assertTrue(set(h['cites'])<={e['id'] for e in r['timeline']})
