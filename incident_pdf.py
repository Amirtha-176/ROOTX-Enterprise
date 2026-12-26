"""Minimal paginated PDF report using built-in PDF fonts. No external service."""
import textwrap

def pdf(r):
    pages=[]
    p=r['review']
    def line(x,y,s,size=11,bold=False,color='0.09 0.15 0.25'):
        s=str(s).replace('→','->').replace('•','-').replace('·','-').replace('−','-')
        encoded=s.encode('cp1252','replace').hex()
        pages[-1].append(f'BT {color} rg /F{1+int(bold)} {size} Tf {x} {842-y} Td <{encoded}> Tj ET')
    purple='0.31 0.22 0.75'
    muted='0.26 0.34 0.45'
    def page():
        pages.append([])
        line(42,42,'RootX    /    INCIDENT REVIEW',12,True,purple)
        line(476,42,f'PAGE   {len(pages):02d}',10,True,muted)
        line(42,63,p['id']+'     |     '+p['created_utc'],9,False,muted)
        pages[-1].append('0.78 0.81 0.9 RG 42 766 m 552 766 l S 42 50 m 552 50 l S')
        line(42,814,'ADVISORY ONLY     /     No change executed. Validation and rollback are proposed steps.',10,True,purple)
        return 108
    y=page()
    def block(name,body):
        nonlocal y
        rows=textwrap.wrap(str(body),79) or ['None']
        if y+47+len(rows)*15>785: y=page()
        line(42,y,name,12,True,purple)
        y+=19
        for row in rows:
            if y>778:y=page()
            line(42,y,row)
            y+=15
        y+=13
    line(42,y,r.get('case','Incident report'),21,True)
    y+=29
    line(42,y,r['verdict']+'   /   '+r['severity']+' severity   /   '+r['confidence']+' confidence',12,True,muted)
    y+=35
    decision=p['decision']
    block('Human review',(' | '.join([decision['choice'],decision['reviewer'],decision['at']]) if decision else p['status']+' - '+', '.join(p['options'])))
    block('Diagnosis',r['cause']+'. '+p['rationale'])
    for k in ('impact','recommendation','risk','validation','rollback'):
        block({'risk':'Risk','validation':'Validation plan','rollback':'Rollback plan'}.get(k,k.title()),p[k])
    y=page()
    if p.get('comparison'):
        block('Why this proposal',p['selection'])
        for c in p['comparison'][1:]:
            block(c['role']+' / '+c['name'],c['risk']+' '+c['check'])
    block('Supporting records',', '.join(p['evidence_ids']) or 'No relevant observations were retrieved.')
    block('Evidence gaps',' / '.join(r['gaps']) or 'None flagged by the current checks.')
    block('Model and usage',r['usage']['model']+'   |   '+str(r['usage']['tool_calls'])+' node reads   |   0 runtime LLM tokens')
    block('Read sequence',' / '.join(s['read'] for s in r['trace']))
    for h in r['hypotheses'][:8]:
        block(h['domain']+'   /   '+str(h['score'])+' of 4 support',' -> '.join(h['path'])+'     |     '+', '.join(h['cites']))
    if len(r['hypotheses'])>8:block('More hypotheses','See the JSON report for the complete list.')
    block('Timeline','Time is relative to the alert. Evidence IDs use node number and source row.')
    for e in r['timeline']:
        block(e['id']+'    /    '+str(e['seconds'])+' s    /    '+e['kind'],e.get('detail',e['domain']))
    objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+str(len(pages))+' /Kids ['+' '.join(f'{5+2*i} 0 R' for i in range(len(pages)))+'] >>']
    for font in ['Helvetica','Helvetica-Bold']:
        objects.append(f'<< /Type /Font /Subtype /Type1 /BaseFont /{font} /Encoding /WinAnsiEncoding >>')
    for i,commands in enumerate(pages):
        stream='\n'.join(commands)+'\n'
        objects.extend([f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {6+2*i} 0 R >>',
                        f'<< /Length {len(stream)} >>\nstream\n{stream}endstream'])
    out=bytearray(b'%PDF-1.4\n')
    offsets=[]
    for i,obj in enumerate(objects,1):
        offsets.append(len(out))
        out.extend(f'{i} 0 obj\n{obj}\nendobj\n'.encode())
    start=len(out)
    out.extend(('xref\n0 %d\n0000000000 65535 f \n'%(len(objects)+1)).encode())
    for offset in offsets:out.extend(f'{offset:010d} 00000 n \n'.encode())
    out.extend(f'trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n'.encode())
    return bytes(out)
