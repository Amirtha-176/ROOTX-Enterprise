"""ROOTX 1.0. Read-only graph search with a multinomial naive Bayes text model."""
from collections import Counter, deque
import math, re, json, sqlite3
from pathlib import Path
from advisory import package

# Small hand-authored training corpus. No service names or incident identifiers.
CORPUS = {
 'Schema drift':['no such column missing field unknown column','schema mismatch dropped column renamed field incompatible contract'],
 'SQL transformation':['sql syntax error near select query','invalid cast division by zero query parsing'],
 'Access control':['permission denied forbidden unauthorized authentication','invalid credentials expired token role revoked access denied'],
 'API throttling':['http 429 too many requests','quota exhausted rate limit exceeded throttled'],
 'Connectivity':['connection refused reset dns failure','network timeout host unreachable connection timed out'],
 'Data quality':['duplicate key null values unexpected','failed validation invalid record malformed data'],
 'Resource exhaustion':['out of memory disk full','cpu saturation capacity exhausted oom killed'],
 'Pipeline scheduling':['missed schedule scheduler failed','job stalled queue backlog worker unavailable'],
 'Cloud availability':['gcp region unavailable service outage','bigquery service unavailable regional disruption'],
 'Application defect':['typeerror traceback exception crash','indexerror nullpointer runtime error attributeerror']}
def words(s):
    return re.findall(r'[a-z0-9]+',s.lower())
counts={k:Counter(words(' '.join(v))) for k,v in CORPUS.items()}
vocab=set().union(*counts.values())
def ambiguous(s):
    # Conservative English guard for negated and hypothetical observations.
    # Keep common negative error idioms such as "no such column" intact.
    s=re.sub(r'\bno such\b','',s.lower())
    return bool(re.search(r"\b(no|never|without|not|false positive|unconfirmed|hypothetical|simulated|would|might|ruled out|absent|resolved|not detected|not observed|did not occur)\b",s))

def classify(s):
    tokens=set(words(s)) & vocab
    def score(k):
        c=counts[k]
        return sum(math.log((c[t]+1)/(sum(c.values())+len(vocab))) for t in sorted(tokens))
    ranked=sorted(counts,key=score,reverse=True)
    if not tokens or score(ranked[0])-score(ranked[1])<0.3:
        return 'Unknown'
    return ranked[0]

def investigate(signal, read):
    # Only ordinal graph positions, times relative to alert and vocabulary are exposed.
    start=signal['node']
    now=signal['at']
    if type(now) is not int or not isinstance(start,str): raise ValueError
    queue=deque([[start]])
    seen={start:0}
    trace=[]
    events=[]
    gaps=[]
    while queue and len(trace)<32:
        path=queue.popleft()
        node=path[-1]
        label='N'+str(seen[node])
        data=read(node)
        trace.append({'read':label,'via':['N'+str(seen[n]) for n in path]})
        if data is None:
            gaps.append('Missing telemetry for '+label)
            continue
        if not isinstance(data['deps'],list) or len(data['deps'])>256 or len(data['events'])>200:
            raise ValueError
        trace[-1]['dependencies']=[]
        for i,row in enumerate(data['events']):
            at,kind,msg=row
            if type(at) is not int or not isinstance(msg,str): raise ValueError
            if kind not in ('error','change','healthy','impact'): raise ValueError
            if not 0<=now-at<=600: continue
            unclear=kind in ('change','error','impact') and ambiguous(msg)
            if unclear and 'Conflicting or hypothetical event text requires confirmation' not in gaps:
                gaps.append('Conflicting or hypothetical event text requires confirmation')
            events.append(dict(id=f'{label}.{i+1}',node=label,seconds=at-now,
                               kind=kind,domain="Unknown" if unclear else classify(msg),
                               source_row=i+1))
        for dep in data['deps']:
            if not isinstance(dep,str): raise ValueError
            if dep not in seen and len(seen)<256:
                seen[dep]=len(seen)
                queue.append(path+[dep])
            elif dep not in seen:
                gaps.append('Dependency limit reached')
            if dep in seen:
                trace[-1]['dependencies'].append('N'+str(seen[dep]))
    if queue:
        gaps.append('Read budget exhausted')
    events.sort(key=lambda e:e['seconds'])
    def select(k,n):
        return [e for e in events if e['kind']==k and e['node']==n]
    impact=select('impact','N0')
    errors=select('error','N0')
    healthy=select('healthy','N0')
    active=bool(impact or errors)
    verdict='Incident' if active else ('False alarm' if len({x['seconds'] for x in healthy})>=2 and not gaps and not any(e['kind']=='error' for e in events) else 'Inconclusive')
    candidates=[]
    by_node={s['read']:[e for e in events if e['node']==s['read'] and e['kind'] in ('error','impact')] for s in trace}
    for step in trace:
        chain=step['via'][::-1]
        for err in select('error',step['read']):
            t=err['seconds']
            evidence=[err['id']]
            for n in chain[1:]:
                downstream=[e for e in by_node[n] if e['seconds']>=t]
                if not downstream:
                    break
                evidence.append(downstream[0]['id'])
                t=downstream[0]['seconds']
            else:
                domain=err['domain']
                changes=[e for e in select('change',err['node']) if e['seconds']<=err['seconds'] and e['domain']==domain]
                if changes:
                    evidence.insert(0,changes[-1]['id'])
                score=2*int(bool(changes) and domain!='Unknown')+int(len(chain)>1)+int(domain!='Unknown')
                candidates.append(dict(domain=domain,path=chain,cites=evidence,score=score))
    candidates.sort(key=lambda x:-x['score'])
    cause='Unresolved'
    confidence='Low'
    if active and candidates:
        best=candidates[0]
        tied=any(x['score']==best['score'] and (x['domain'],x['path'])!=(best['domain'],best['path']) for x in candidates)
        other_unknown=any(x['domain']=='Unknown' and x['path'][0] not in best['path'] for x in candidates)
        if other_unknown:
            gaps.append('An independent upstream error remains unclassified')
        if tied:
            gaps.append('Competing explanations need independent probes')
        elif best['domain']!='Unknown' and not gaps:
            cause=best['domain']+' at '+best['path'][0]
            confidence='High' if best['score']==4 else 'Moderate'
        if best['score']<3:
            gaps.append('Need a matching change record or independent verification')
        if best['domain']=='Unknown':
            gaps.append('Need a more specific error signature')
    elif verdict!='False alarm':
        gaps.append('Need time-aligned errors or independent health checks')
    else:
        confidence='Moderate'
    agents=[
        dict(name='Detection',method='Alert and health-check rules',result=verdict,detail=f'{len(impact)} impact signals; {len(errors)} local errors'),
        dict(name='Topology',method='Bounded breadth-first graph traversal',result='Complete' if not any('limit' in g or 'budget' in g or 'Missing telemetry' in g for g in gaps) else 'Partial',detail=f'{len(trace)} node reads'),
        dict(name='Telemetry',method='Time-window evidence collection',result='Collected',detail=f'{len(events)} observations within 600 seconds'),
        dict(name='Classifier',method='Multinomial naive Bayes',result='Evaluated',detail=f'{sum(e["domain"]!="Unknown" for e in events)} classified observations'),
        dict(name='Causal reasoning',method='Time-ordered dependency paths',result='Ranked',detail=f'{len(candidates)} candidate explanations'),
        dict(name='Verification',method='Competing causes and missing evidence checks',result=confidence,detail=f'{len(gaps)} evidence gaps'),
        dict(name='Reporting',method='Evidence-linked diagnosis',result='Read-only',detail=cause)]
    return dict(agents=agents,verdict=verdict,severity='High' if impact else 'Medium' if errors else 'None' if verdict=='False alarm' else 'Unknown',
                cause=cause,confidence=confidence,observations=[e['id'] for e in impact+errors+healthy],
                hypotheses=candidates,gaps=gaps,timeline=events,trace=trace,
                usage=dict(model='ROOTX multinomial NB 1.0',tool_calls=len(trace),llm_tokens=0,external_services=0))

def snapshot(obj):
    return package(investigate(obj['signal'],obj['nodes'].get))

def live(file,demo=False):
    db=sqlite3.connect(Path(file).resolve().as_uri()+'?mode=ro',uri=True)
    try:
        db.execute('PRAGMA query_only=ON')
        db.execute('BEGIN')
        node,at=db.execute('SELECT node,at FROM alerts ORDER BY at DESC LIMIT 1').fetchone()
        fetched={}
        def read(n):
            row=db.execute('SELECT payload FROM telemetry WHERE node=?',(n,)).fetchone()
            fetched[n]=json.loads(row[0]) if row else None
            return fetched[n]
        result=investigate(dict(node=node,at=at),read)
        if demo:
            result['series']=json.loads(db.execute('SELECT series FROM metrics').fetchone()[0])
            result['at']=at
            # Only the internal simulator can expose its synthetic messages.
            for event in result['timeline']:
                n=int(event['node'][1:])
                source=fetched[('tracking','import','gateway')[n]]
                event['detail']=source['events'][event['source_row']-1][2]
        return package(result)
    finally:
        db.close()
