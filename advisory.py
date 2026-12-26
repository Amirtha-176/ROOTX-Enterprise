"""Level 2. Pure, data-only review packages. No credentials or execution tools."""
import uuid
from insights import explain
from datetime import datetime, timezone

# Policy keyed by failure domain, never by case name, message or incident ID.
# Each row defines a proposal, possible side effect, acceptance check and reversal.
POLICY = {
'Schema drift': (
'Confirm the old and new fields have the same meaning. Propose a versioned compatibility mapping for the affected reader, followed by an idempotent replay of missed batches.',
'A field with a different meaning could silently corrupt status values. A replay could duplicate updates.',
'In staging, check both schema versions. Reconcile input IDs, status values and output counts. Require zero missing IDs, duplicates or query errors before review.',
'If any count or value differs, halt the proposed replay, restore the prior compatible reader and contract pair, and reconcile from the last verified checkpoint.'),
'API throttling': (
'Confirm provider limits and propose a per-client concurrency cap with bounded retries, jitter and respect for Retry-After.',
'Excessive retries can amplify throttling. A cap can add queue delay.',
'Replay a representative burst in staging. Verify the quota is respected, retries are bounded and the backlog drains within the service target.',
'If backlog or errors increase, stop the trial and return to the last verified client policy. Preserve queued request IDs.'),
'Access control': (
'Compare the service identity and required resource against the last reviewed access policy. Ask the owner to restore only the verified missing permission.',
'A broad grant can expose unrelated data. A wrong identity can keep the service unavailable.',
'Use a test identity in staging. Require the intended read to succeed and unrelated reads to remain denied.',
'If an unrelated read succeeds, stop the trial, revert the proposed permission and verify prior policy bindings.'),
'Resource exhaustion': (
'Inspect peak usage and propose a smaller worker batch or lower concurrency within the existing capacity budget.',
'Smaller batches may increase queue delay. A memory leak may persist.',
'Repeat a peak batch in staging. Require no worker restarts, memory below the configured ceiling and no sustained queue growth.',
'If throughput falls below target, restore the prior worker settings and resume only from a verified checkpoint.'),
'Data quality': (
'Propose an isolated validation step for suspect records. Preserve the source and route invalid rows to an owner for review.',
'A strict validator can exclude valid records or break totals.',
'Test known good and bad rows. Require every input ID to appear exactly once in the accepted or isolated set.',
'If reconciliation fails, withdraw the proposed validator and recover the original input from the immutable snapshot.'),
'Pipeline scheduling': (
'Review trigger history and job locks. Propose a corrected schedule and a deduplicated recovery plan for missed partitions.',
'Overlapping runs can process a partition twice or overload workers.',
'Simulate two schedule intervals. Require exactly one run per partition and no missed deadlines.',
'On overlap, suspend the proposed schedule, revert to the previous definition and reconcile partition checkpoints.'),
'Cloud availability': (
'Verify service health with the provider. Evaluate a pre-approved fallback region only after confirming replication and residency constraints.',
'Failover can serve stale data, increase latency or violate placement requirements.',
'In an isolated drill, check replication lag, regional policy, read consistency and latency against approved limits.',
'If checks fail, abandon the proposed failover. Return test traffic to the original route only after confirming service health.'),
'SQL transformation': (
'Review the failing transformation against the data contract. Propose a versioned query correction after reproducing the error in staging.',
'Changed joins or casts can drop rows or distort aggregates.',
'Run the candidate query on a reference dataset. Require matching totals, row counts and null handling with no query failures.',
'If totals differ, discard the candidate and restore the previous reviewed query and output snapshot.'),
'Connectivity': (
'Compare the dependency endpoint, DNS and route with the last verified configuration. Propose a narrowly scoped correction for the confirmed mismatch.',
'Misrouting can expose data or interrupt other clients.',
'Test the intended route from staging. Verify endpoint identity and successful requests while unrelated routes stay unchanged.',
'On unexpected routing or rising latency, withdraw the candidate and restore the last verified endpoint configuration.'),
'Application defect': (
'Reproduce the exception with sanitized inputs. Propose a minimal versioned patch for the failing code path with a regression test.',
'A patch could change behavior for other input formats.',
'Run the reproducer and regression suite in staging. Require correct output and no new exceptions.',
'If regressions appear, withdraw the candidate release and return to the last verified compatible build.')
}

def package(r):
    """Augment a report after all data reads have finished."""
    events={e['id']:e for e in r['timeline']}
    h=next(iter(r['hypotheses']),None)
    valid=bool(h and h['cites'] and all(i in events for i in h['cites']))
    clear=(valid and r['verdict']=='Incident' and r['confidence']=='High'
           and h['score']==4 and not r['gaps'] and h['domain'] in POLICY
           and r['cause']==h['domain']+' at '+h['path'][0])
    alarm=r['verdict']=='False alarm'
    if clear:
        action,risk,check,back=POLICY[h['domain']]
        status='Awaiting human approval'
        refs=h['cites']
        reason='A matching change preceded a classified error on the upstream path. The downstream timing is consistent with that explanation.'
        impact='Potentially affected path: '+' → '.join(h['path'])+'. Confirm the actual affected population with the service owner.'
        if r.get('series'):
            failed=sum(row[1] for row in r['series'])
            total=sum(row[0] for row in r['series'])
            impact=f'{failed:,} of {total:,} simulated records failed in {sum(row[1]>0 for row in r["series"])} of {len(r["series"])} batches. Customer impact is unmeasured.'
    else:
        status='No change proposed' if alarm else 'Evidence required'
        refs=list(events)
        reason=('Two separate healthy observations and no observed errors.' if alarm else
                ' '.join(r['gaps']) or 'Insufficient evidence for a high-confidence plan. Confirm the upstream path and collect independent observations.')
        action='Continue observation without a change.' if alarm else 'Withhold remediation. Request fresh read-only evidence and investigate again.'
        risk='An intermittent failure could be missed.' if alarm else 'Acting now could disrupt a healthy dependency.'
        impact='No impact confirmed in this window.' if not r['observations'] or alarm else 'The alerting service has failure evidence. The extent of impact is unknown.'
        check='Check a fresh observation window and independent service health before closing.' if alarm else 'Resolve the evidence gaps and verify the change, error and impact in time order.'
        back='No change proposed. There is nothing to roll back.'
    r['review']={'id':str(uuid.uuid4()),'created_utc':datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'status':status,'decision':None,'execution_enabled':False,'changes_applied':False,
        'rationale':reason,'evidence_ids':refs,'impact':impact,'recommendation':action,'risk':risk,
        'validation':check,'rollback':back,'options':(['Approve proposal','Reject','Request more evidence'] if clear else ['Acknowledge','Request more evidence'])}
    r['agents'].extend([
        dict(name='Remediation planning',method='Evidence threshold and domain policy',result='Proposed' if clear else 'Withheld',detail=reason),
        dict(name='Human review',method='Terminal review gate',result=status,detail='No execution capability')])
    return explain(r,clear)

def markdown(r):
    p=r['review']
    lines=['# RootX review package', '',p['id']+' • '+p['created_utc'],'',
           '**'+p['status']+'**. No change has been applied.','','## Diagnosis','',
           ' | '.join(r[k] for k in ['verdict','severity','cause','confidence'])+' (verdict, severity, cause, confidence).',
           '',p['rationale'],'','Evidence IDs: '+(', '.join(p['evidence_ids']) or 'none')]
    for k in ('impact','recommendation','risk','validation','rollback'):
        lines.extend(['','## '+k.title(),'',p[k]])
    if p['comparison']:
        lines+=['','## Options for discussion','',p['selection'],'']
        for c in p['comparison']:
            lines.append('- **'+c['role']+' / '+c['name']+'**. '+c['risk']+' '+c['check'])
    lines+=['','## Timeline','']
    for e in r['timeline']:
        lines.append(f"- {e['id']} at {e['seconds']} s • {e['kind']} • "+e.get('detail',e['domain']))
    lines+=['','## Human review','',' / '.join(p['options'])+'. The agent stops here. No decision triggers an operation.']
    return '\n'.join(lines)+'\n'
