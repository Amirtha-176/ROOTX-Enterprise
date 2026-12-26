"""Advisory comparisons and isolated exercises. No feed handles or executable actions."""
from collections import defaultdict, deque
from contextlib import closing
import sqlite3

# Preferred plan stays in the review. Alternatives are discussion points only.
ALTERNATIVES = {
 'Schema drift':('Reader mapping','Restore the previous schema','Other readers may already expect the new field.','Inventory all readers and verify the old contract with each owner.'),
 'API throttling':('Limit concurrency','Defer nonessential requests','Low-priority shipments could wait longer.','Check queue retention and service deadlines.'),
 'Access control':('Restore one permission','Use a previously verified service identity','The other identity may have wider access.','Compare resource scopes and audit permissions.'),
 'Resource exhaustion':('Shrink worker batches','Reserve more worker capacity','Costs could rise while a leak continues.','Check peak memory and available quota.'),
 'Data quality':('Isolate invalid rows','Hold the whole batch','Valid records would also arrive late.','Check downstream deadlines and retention.'),
 'Pipeline scheduling':('Correct the schedule','Prepare one supervised catch-up run','A competing trigger can duplicate work.','Check locks and completed partitions.'),
 'Cloud availability':('Evaluate failover','Queue work in the original region','The outage could outlast queue retention.','Check retention and current provider status.'),
 'SQL transformation':('Correct the query','Restore the last transformation','Old logic may omit new fields.','Verify compatibility with current input and output schemas.'),
 'Connectivity':('Correct the route','Use a verified alternate endpoint','The replica may be stale.','Check endpoint identity and data freshness.'),
 'Application defect':('Patch the failing path','Return to a compatible release','A prior build may conflict with current data.','Test the prior build against current contracts.')
}

def explain(r,eligible):
    h=next(iter(r['hypotheses']),None)
    parts=[]
    if h:
        known=h['domain']!='Unknown'
        upstream=len(h['path'])>1
        changed=known and len(h['cites'])>len(h['path'])
        parts=[
            dict(label='Recognized error',points=int(known),maximum=1,refs=[h['cites'][-len(h['path'])]]),
            dict(label='Upstream path',points=int(upstream),maximum=1,refs=h['cites'][-len(h['path']):] if upstream else []),
            dict(label='Matching change',points=2*int(changed),maximum=2,refs=h['cites'][:1] if changed else [])]
    children=defaultdict(set)
    for s in r['trace']:
        for dep in s.get('dependencies',[]):children[dep].add(s['read'])
    observed=sorted({e['node'] for e in r['timeline'] if e['kind'] in ('impact','error')})
    reachable={}
    if h and r['cause']!='Unresolved':
        queue=deque([(h['path'][0],0)])
        while queue:
            node,depth=queue.popleft()
            if node in reachable:continue
            reachable[node]=depth
            queue.extend((n,depth+1) for n in sorted(children[node]))
    r['explanation']=dict(points=parts,observed=observed,downstream=reachable,
        scope='Only inspected dependencies are visible. Reachability alone does not confirm disruption.')
    p=r['review']
    p['comparison']=[]
    if eligible:
        name,alt,tradeoff,pre=ALTERNATIVES[h['domain']]
        p['comparison']=[
         dict(name=name,role='Proposed',risk=p['risk'],check=p['validation']),
         dict(name=alt,role='Alternative',risk=tradeoff,check=pre),
         dict(name='Defer and observe',role='Hold',risk='The current disruption may continue while the owner gathers evidence.',check='Confirm impact, retention and escalation deadlines with the owner.')]
        p['selection']='The proposal targets the recorded '+h['domain'].lower()+' evidence at '+h['path'][0]+'. The alternative needs additional checks. Defer if the proposal cannot meet its validation criteria.'
    return r

def experiment(r,capacity,minutes):
    """Fixed synthetic data and SELECT-only queries. This cannot mutate a report or feed."""
    if any(type(x)!=int for x in (capacity,minutes)) or not (1<=capacity<=500 and 1<=minutes<=60):
        raise ValueError
    if not r['review'].get('comparison') or r['review']['decision'] or r.get('origin')!='current':
        raise ValueError
    n=sum(x[1] for x in r.get('series',[])) or 100
    result=dict(rows=n,source='Failed record count' if r.get('series') else '100 hypothetical items',
                capacity=capacity,minutes=minutes,processed=min(n,capacity*minutes),
                pending=max(n-capacity*minutes,0),drain_minutes=(n+capacity-1)//capacity,
                assumption='Assumes the proposal works, no new arrivals and constant throughput. This is a scenario, not a recovery forecast.')
    if r['hypotheses'][0]['domain']=='Schema drift':
        # Read only a generated CTE in an empty private SQLite connection.
        fixture="""WITH RECURSIVE parcels(id,state) AS
          (SELECT 1,'Ready' UNION ALL SELECT id+1,'Ready' FROM parcels WHERE id<?) """
        with closing(sqlite3.connect(':memory:')) as db:
            db.execute('PRAGMA query_only=ON')
            try:
                db.execute(fixture+'SELECT id,status FROM parcels',(n,))
            except sqlite3.OperationalError as exc:
                result['original_query']=str(exc)
            records=db.execute(fixture+'SELECT id,state AS status FROM parcels',(n,)).fetchall()
        result['mapped_rows']=len(records)
        result['unique_ids']=len(set(row[0] for row in records))
        result['mismatches']=sum(row!=(i,'Ready') for i,row in enumerate(records,1))
        result['fixture']='Independent synthetic status/state example. Real field semantics need owner confirmation.'
    return result
