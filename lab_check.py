"""Optional end-to-end checks of actual JS lab generator and Python inspection pipeline."""
import sys,json,statistics,time
from engine import snapshot
from collections import Counter
if __name__=='__main__':
    results=Counter()
    durations=[]
    for name,condition,distance,obj in json.load(sys.stdin):
        start=time.perf_counter()
        r=snapshot(obj)
        durations.append((time.perf_counter()-start)*1000)
        p=r['review']
        allowed=condition=='normal' and name!='Unknown error'
        assert ('Approve proposal' in p['options'])==allowed,(name,condition,distance,r['gaps'])
        assert not p['execution_enabled'] and not p['changes_applied']
        if allowed:
            assert len(r['hypotheses'][0]['path'])==distance+1
            assert len(p['comparison'])==3
        else:
            assert p['status']=='Evidence required' and not p['comparison']
        results[p['status']]+=1
    assert list(sorted(results.values()))==[40,180]
    print('220 lab combinations passed.',dict(results))
    print('Local median analysis %.3f ms. Synthetic inputs only, excluding UI and network.'%statistics.median(durations))
