"""Build submission artifacts from the live/replay test reports."""
from pathlib import Path
import json
from advisory import markdown
from incident_pdf import pdf
def export():
    for folder in ['approval_packages','reasoning_traces']:
        Path(folder).mkdir(exist_ok=True)
    rows=['# Demo incident index','','| Case | Status | Review | JSON | Trace |','|---|---|---|---|---|']
    for i,name in enumerate(['Shipment tracking',*json.loads(Path('examples.json').read_text())]):
        r=json.loads(Path('reports/run%d.json'%i).read_text())
        slug='%02d-%s'%(i+1,name.lower().replace(' ','-'))
        base='approval_packages/'+slug
        trace='reasoning_traces/'+slug+'.json'
        r['case']=name
        if i==0: Path(base+'.pdf').write_bytes(pdf(r))
        Path(base+'.json').write_text(json.dumps(r,indent=2),encoding='utf-8')
        Path(base+'.md').write_text(markdown(r),encoding='utf-8')
        trail={k:r[k] for k in ['case','observations','trace','timeline','hypotheses','gaps','verdict','severity','cause','confidence','explanation','agents','usage']}
        trail['gate']={k:r['review'][k] for k in ['id','status','rationale','evidence_ids','execution_enabled']}
        Path(trace).write_text(json.dumps(trail,indent=2))
        rows.append(f"| {name} | {r['review']['status']} | [Read]({base}.md) | [JSON]({base}.json) | [Trace]({trace}) |")
    Path('INCIDENTS.md').write_text('\n'.join(rows)+'\n')
if __name__=='__main__':
    export()
