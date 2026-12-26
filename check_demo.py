"""Start the simulator and verify the HTTP interface. Run in the repo directory."""
import subprocess,sys,json
from pathlib import Path
from urllib.request import urlopen
base='http://127.0.0.1:8787'
p=subprocess.Popen([sys.executable,'simulator.py'],stdout=subprocess.PIPE,text=True)
try:
    print(p.stdout.readline(),p.stdout.readline())
    assert b'Incident investigation' in urlopen(base).read()
    samples=json.load(urlopen(base+'/examples'))
    Path('reports').mkdir(exist_ok=True)
    for i,obj in enumerate([None,*samples.values()]):
        response=urlopen(base+'/inspect',json.dumps(obj).encode()) if obj else urlopen(base+'/live')
        d=json.load(response)
        print(i,d['verdict'],d['cause'],d['usage']['tool_calls'])
        assert d['cause']==['Schema drift at N1','Unresolved','Unresolved','API throttling at N1','Unresolved','Access control at N2','Resource exhaustion at N2','Data quality at N2','Pipeline scheduling at N2','Cloud availability at N2','SQL transformation at N2','Connectivity at N2','Application defect at N2'][i]
        Path(f'reports/run{i}.json').write_text(json.dumps(d,indent=2))
finally:
    if sys.platform=='win32':
        p.terminate()
    else:
        p.send_signal(2)
    p.wait(timeout=5)

from collect import export
export()
