'use strict'
const $=id=>document.getElementById(id)
const paths={
grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
pulse:'M2 12h5l3-9 4 18 3-9h5',upload:'M3 15v5h18v-5 M12 15V3m-5 5 5-5 5 5',
download:'M3 16v5h18v-5M12 3v12m-5-5 5 5 5-5',play:'M6 3l14 9-14 9z',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
book:'M12 6Q6 3 2 5v15q4-2 10 1 6-3 10-1V5q-4-2-10 1v15',
alert:'M12 3L2 21h20zM12 9v5m0 3v.2',
db:'M4 6C4 1 20 1 20 6S4 11 4 6V18C4 23 20 23 20 18V6M4 12C4 17 20 17 20 12',
spark:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2v6M16 5h6',
arrow:'M3 12h18m-6-6 6 6-6 6',server:'M3 4h18v6H3zM3 14h18v6H3zM6 7h1m-1 10h1',
check:'M4 12l5 5L20 6',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'}
const icon=(k,s=17)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const tag=(txt,color='violet')=>'<span class="tag '+color+'">'+esc(txt)+'</span>'
const badge=(key,c)=>'<span class="icon '+c+'">'+icon(key,21)+'</span>'
const link=(name,v)=>'<button class="link" data-view="'+v+'">'+name+icon('arrow',15)+'</button>'
const head=(title,right='')=>'<div class="head"><h2>'+title+'</h2>'+right+'</div>'
const live='Shipment tracking', custom='Imported snapshot'
let samples={},d,selected=live,view='overview',request=0
let previousReport=null, replayTimer=null,step=0,speed=1600,results=[],saving=false
const demo=()=>!!d.series
const nameOf=n=>demo()?({N0:'Tracking API',N1:'Parcel import',N2:'Gateway'})[n]||n:n
const supported=()=>d.cause!=='Unresolved'
const best=()=>d.hypotheses[0]
const healthy=()=>d.verdict==='False alarm'
const describe=e=>{
 if(e.detail)return e.detail
 return ({impact:'Downstream impact reported',healthy:'Health check passed',error:'Error observed',change:'Change recorded'})[e.kind]+(e.domain==='Unknown'?'':' · '+e.domain)
}
function events(items){
 return items.map(e=>'<div class="event"><span class="time">'+(e.seconds||0)+' s</span><div><b>'+esc(describe(e))+'</b><small>'+nameOf(e.node)+' · '+e.id+'</small></div>'+tag(e.kind,({impact:'amber',healthy:'green',error:'red',change:'violet'})[e.kind])+'</div>').join('')||'<p class="pad">No matching observations in this time window.</p>'
}
function graph(){
 const nodes=d.trace, groups={}
 let max=0,rows=1
 for(const s of nodes){
  const depth=s.via.length-1
  max=Math.max(depth,max)
  if(!groups[depth])groups[depth]=[]
  rows=Math.max(rows,groups[depth].push(s.read))
 }
 const points={}
 for(const [level,col] of Object.entries(groups)){
  col.forEach((n,i)=>points[n]=[max?(max>1?85-70*level/max:78-56*level):50,(i+.5)*100/col.length])
 }
 const path=supported()?best().path:[]
 let lines='',boxes=''
 for(const s of nodes){
  const n=s.read,[x,y]=points[n]
  for(const dep of s.dependencies||[]){
   if(!points[dep]||dep===n)continue
   const [a,b]=points[dep],m=(x+a)/2
   const active=path.includes(dep)&&path.indexOf(dep)+1===path.indexOf(n)
   lines+='<path d="M'+a+' '+b+' C'+m+' '+b+' '+m+' '+y+' '+x+' '+y+'" vector-effect="non-scaling-stroke" stroke-width="2" stroke="'+(active?'#7863eb':'#abb6cd')+'" class="'+(active?'wire':'')+'"/>'
  }
  const list=d.timeline.filter(e=>e.node===n)
  const root=path[0]===n
  const state=root?['red','Likely cause','db']:list.some(e=>['impact','error'].includes(e.kind))?['amber','Affected','box']:list.some(e=>e.kind==='healthy')?['green','Healthy','server']:['blue','Unverified','layers']
  boxes+='<button data-node="'+n+'" class="node '+(root?'hot':'')+'" style="left:'+x+'%;top:'+y+'%">'+badge(state[2],state[0])+'<span>'+nameOf(n)+'<small>'+state[1]+'</small></span></button>'
 }
 return '<div class="panel">'+head('Dependency map',tag(nodes.length+' nodes','blue'))+'<div class="graph"><div class="canvas" style="min-width:'+ (max>1?max*220+120:'')+(max>1?'px':'')+';height:'+Math.max(227,rows*93)+'px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">'+lines+'</svg>'+boxes+'</div></div><div class="legend"><span style="--c:#ef596d">Likely cause</span><span style="--c:#f1aa39">Affected</span><span style="--c:#16b38b">Healthy</span></div></div>'
}
function finding(){
 const h=best(),score=h?h.score:0
 const title=healthy()?'False alarm':supported()?h.domain:'Cause unresolved'
 const desc=demo()&&supported()?h.cites.map(id=>esc(describe(d.timeline.find(e=>e.id===id)))).join(' → ')+'.':healthy()?'Two healthy checks at different times and no observed errors support dismissing this alert.':supported()?'The strongest evidence starts at '+h.path[0]+'. Investigated path: '+h.path.join(' → ')+'.':d.gaps.join('. ')||'No clear signal.'
 return '<section class="panel finding"><div class="head"><div class="row" style="color:#5845c2">'+icon('spark',22)+'<b>Agent diagnosis</b></div>'+tag(d.confidence+' confidence',d.confidence==='Low'?'amber':'violet')+'</div><h3>'+title+'</h3><p>'+desc+'</p><div class="line"><span>'+(h?'Top hypothesis support':'Checks observed')+'</span><b>'+(h?score+' / 4':d.observations.length)+'</b></div><div class="bar">'+(h?[1,2,3,4].map(i=>'<span class="'+(i<=score?'filled':'')+'"></span>').join(''):'')+'</div>'+link('Review evidence','evidence')+'</section>'
}
function chart(){
 if(!demo())return hypotheses()
 const total=d.series.reduce((a,r)=>a+r[0],0),failed=d.series.reduce((a,r)=>a+r[1],0)
 const pts=d.series.map(([n,f],i)=>[i*10,104-n/2.6,104-f/2.6])
 const line=k=>'M'+pts.map(p=>p[0]+' '+p[k]).join(' L')
 return '<section class="panel">'+head('Shipment batches',tag('Simulated','blue'))+'<div class="chart"><strong>'+failed.toLocaleString()+'</strong> <span class="muted">failed of '+total.toLocaleString()+' records</span><svg viewBox="0 0 290 115" preserveAspectRatio="none" role="img" aria-label="Last five batches failed"><path d="M0 15H290M0 60H290M0 105H290" stroke="#e8eaf2"/><path d="'+line(1)+' L290 104H0Z" fill="#eeeaff"/><path d="'+line(1)+'" fill="none" stroke="#7962e9" stroke-width="2"/><path d="'+line(2)+' L290 104H0Z" fill="#ffdfe5" stroke="#e95570" stroke-width="2"/></svg><div class="line"><span>−29 min</span><span>Alert</span></div><div class="legend" style="padding:12px 0 0"><span style="--c:#7962e9">Input</span><span style="--c:#e95570">Failed</span></div></div></section>'
}
function hypotheses(){
 return '<section class="panel pad"><h2>Ranked hypotheses</h2>'+d.hypotheses.map(h=>'<p><b>'+h.domain+'</b> · '+h.score+'/4<br>'+h.path.join(' → ')+'<br><small>Evidence '+h.cites.join(', ')+'</small></p>').join('')+(!best()?'<p>No supported error path.</p>':'')+'<p class="muted">One point for a known error class, one for an upstream path and two for a preceding change in the same class. This score is not a probability.</p>'+d.gaps.map(g=>'<p>'+g+'</p>').join('')+'</section>'
}
function agentPanel(){
 return '<section class="panel panelspace">'+head('Investigation agent center',tag('9 pipeline stages','blue'))+'<div class="agentgrid">'+(d.agents||[]).map((a,i)=>'<article class="agentcard" style="animation-delay:'+i*90+'ms">'+badge(['pulse','layers','list','spark','db','check','book','spark','lock'][i],'violet')+'<b>'+esc(a.name)+'</b><p>'+esc(a.method)+'</p><p>'+esc(a.detail)+'</p>'+tag(a.result,'blue')+'</article>').join('')+'</div></section>'
}
function bars(title,items,max){return '<section class="panel pad"><h2>'+title+'</h2>'+items.map(([k,n])=>'<div class="statrow"><span>'+esc(k)+'</span><div class="track"><span style="width:'+Math.min(100,n/Math.max(1,max)*100)+'%"></span></div><b>'+n+'</b></div>').join('')+'</section>'}
function analytics(){
 const kinds=['error','change','impact','healthy'].map(k=>[k,d.timeline.filter(e=>e.kind===k).length]);
 const nodes=d.trace.map(s=>[nameOf(s.read),d.timeline.filter(e=>e.node===s.read).length]);
 const windows=Array.from({length:6},(_,i)=>['−'+(10-i*2)+' min',d.timeline.filter(e=>e.seconds>=-600+i*120&&(i===5?e.seconds<=0:e.seconds< -480+i*120)).length]);
 return '<div class="analytics">'+bars('Evidence composition',kinds,d.timeline.length)+bars('Observations by service',nodes,d.timeline.length)+bars('Event density · 2 min bins',windows,d.timeline.length)+bars('Hypothesis support',d.hypotheses.map(h=>[h.domain,h.score]),4)+'</div><div class="split">'+chart()+hypotheses()+'</div>'
}
function render(v){
 if(!d)return
 if(view!==v)message('')
 view=v
 clearInterval(watchTimer);watchTimer=null
 stopReplay();const names={...extraNames,playback:'Investigation playback',history:'Decision history',similar:'Similar incidents',rehearsal:'Demo rehearsal',review:'Approval desk',overview:'Overview',cases:'Incidents',trace:'Agent trace',evidence:'Evidence',analytics:'Analytics',agents:'Agent center'}
 $('section').textContent=names[v]
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.view===v))
 $('title').textContent=v==='overview'?(demo()?'Shipment updates delayed':selected===live?'Live investigation':selected):names[v]
 $('sub').textContent=v==='cases'?'Live feed and synthetic replays':(demo()?'INC-1042   /   Local simulator   •   '+new Date(d.at*1000).toLocaleTimeString():selected===live?'Read-only SQLite feed':selected+'   •   Snapshot')
 $('status').textContent=selected===live?'Snapshot ready':'Snapshot loaded'
 if(d.origin==='sample'||d.origin==='history'){
  $('sub').textContent=d.case+' · '+(d.origin==='sample'?'Saved example':'Recorded decision')
  $('status').textContent='Archived snapshot'
  if(v==='overview')$('title').textContent=d.case
 }
 if(v==='monitor'||v==='lab'||v==='executive')$('sub').textContent=({monitor:'Independent feed · your current report stays frozen',lab:'Build a synthetic event graph · no external systems',executive:'Local reviewer decisions · examples excluded'})[v]
 let body=''
 if(extraNames[v])body=extension(v)
 else if(v==='history'||v==='similar'){body=searchPanel(v)}
 else if(v==='playback'){body=playback()}
 else if(v==='rehearsal'){body=rehearsal()}
 else if(v==='review'){body=reviewPanel()}else if(v==='overview'){
 const metrics=[['alert','Severity',d.severity,d.severity==='High'?'red':'amber'],['pulse','Verdict',d.verdict,'violet'],['layers','Nodes checked',d.trace.length,'blue'],['list','Evidence items',d.timeline.length,'green']]
 body='<div class="hero"><span class="eyebrow">ROOTX / INCIDENT INTELLIGENCE</span><h2>'+esc(d.review.status)+'</h2><p>'+esc(d.review.impact)+'</p><br>'+link('Open approval desk','review')+' &nbsp; &nbsp; '+link('Replay investigation','playback')+' &nbsp; &nbsp; '+link('Check blast radius','impact')+' &nbsp; &nbsp; '+link('Compare plans','compare')+'</div><div class="metrics">'+metrics.map(([k,label,val,c])=>'<div class="metric">'+badge(k,c)+'<div><small>'+label+'</small><strong>'+val+'</strong></div></div>').join('')+'</div><div class="split">'+graph()+finding()+'</div><div class="split"><section class="panel">'+head('Evidence timeline',link('View all','evidence'))+events(d.timeline.slice(0,5))+'</section>'+chart()+'</div>'+agentPanel()
 }else if(v==='agents'){body=agentPanel()+hypotheses()}else if(v==='analytics'){body=analytics()}else if(v==='cases'){
 body='<div class="list">'+[...$('case').options].map((o,i)=>'<button class="caseRow" data-index="'+i+'">'+badge(i?'layers':'pulse',i?'violet':'green')+'<span>'+esc(o.value)+'<small>'+(i?'JSON snapshot':'Latest local alert')+'</small></span>'+tag(i?'Inspect':'Live',i?'violet':'green')+'</button>').join('')+'</div>'
 }else if(v==='evidence'){
 body='<div class="split"><div class="panel">'+head('Retrieved observations',tag(d.timeline.length+' events'))+events(d.timeline)+'</div>'+hypotheses()+'</div>'
 }else{
 body='<div class="split"><section class="panel">'+head('Read sequence',tag(d.trace.length+' reads'))+d.trace.map((s,i)=>'<div class="event"><code>0'+(i+1)+'</code><div><b>'+nameOf(s.read)+'</b><small>'+s.via.join(' → ')+'</small></div>'+tag(s.dependencies?'Retrieved':'Missing',s.dependencies?'green':'amber')+'</div>').join('')+'</section><section class="panel pad"><h2>Runtime usage</h2><p>'+d.usage.model+'</p><p>'+d.usage.tool_calls+' node reads · 0 LLM tokens</p><p>No external services</p><p class="muted">The agent follows dependencies from the alert and compares events within a ten-minute window. It never applies a fix.</p>'+link('Inspect hypotheses','evidence')+'</section></div>'
 }
 if(previousReport && !['monitor','executive','lab'].includes(v)) body='<div class="archive"><span>Viewing a saved record. The selector starts a new run.</span><button id="returnLive">Return to investigation</button></div>'+body
 $('content').innerHTML='<div class="enter">'+body+'</div>'; if(v==='monitor')startWatch(); if(v==='executive')executive(); if(v==='history'||v==='similar')reloadList(v); if(v==='rehearsal')clockTick(); if(v==='evidence'){const input=document.createElement('input');input.className='search';input.placeholder='Filter evidence by ID, service or type';input.setAttribute('aria-label','Filter evidence');$('content').prepend(input);input.oninput=()=>document.querySelectorAll('.event').forEach(e=>e.hidden=!e.textContent.toLowerCase().includes(input.value.toLowerCase()))}
}
async function load(name){
 stopReplay(); const id=++request
 $('notice').textContent='Reading dependencies and checking evidence…'
 $('run').disabled=$('export').disabled=true
 try{
 const response=await (name===live?fetch('/live'):fetch('/inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(samples[name])}))
 if(!response.ok)throw Error()
 const data=await response.json()
 if(id!==request)return
 selected=name;d=data;previousReport=null;$('notice').textContent='';render('overview');window.scrollTo(0,0)
 }catch(e){$('notice').textContent='Unable to inspect this input. Check the feed or JSON schema. Previous results are unchanged.';$('case').value=selected}
 finally{if(id===request){$('run').disabled=false;$('export').disabled=!d}}
}
function modal(html){
 $('dialogBody').innerHTML=html;$('modal').showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.view){render(b.dataset.view);window.scrollTo(0,0)}
 if(b.dataset.choice) saveDecision(b.dataset.choice)
 if(b.dataset.index){$('case').selectedIndex=Number(b.dataset.index);load($('case').value);window.scrollTo(0,0)}
 if(b.dataset.node){const n=b.dataset.node;modal('<h2>'+nameOf(n)+' · '+n+'</h2>'+events(d.timeline.filter(e=>e.node===n)))}
})
$('case').onchange=()=>load($('case').value)
$('run').onclick=()=>load($('case').value)
$('help').onclick=()=>modal('<h2>Run the demo</h2><p>Choose Shipment tracking and click Investigate to read the latest local batch simulation. Select a node to inspect its records.</p><p>Review evidence to compare explanations. Try Competing causes and Missing logs to see the agent withhold a diagnosis.</p><p>Import an anonymized snapshot to try another incident. Open Approval desk to review the proposed plan or request more evidence. Export JSON saves the current diagnosis, evidence and read trace as JSON. No changes are applied.</p>')
$('import').onclick=()=>{
 modal('<h2>Inspect a snapshot</h2><p>Use anonymized JSON only, up to 256 KB. Each event uses integer seconds, event kind and message.</p><input id="file" type="file" accept=".json"><textarea id="json" aria-label="JSON input"></textarea><p id="error"></p><button class="primary" id="submit">Analyze snapshot</button>')
 $('json').value=JSON.stringify(samples['Provider quota'],null,2)
 $('file').onchange=async()=>{let f=$('file').files[0];if(f&&f.size<=256000)$('json').value=await f.text();else $('error').textContent='Choose a smaller file.'}
 $('submit').onclick=()=>{
 try{
 const obj=JSON.parse($('json').value)
 if(!obj.signal||!obj.nodes)throw Error()
 samples[custom]=obj
 if(![...$('case').options].some(o=>o.value===custom))$('case').add(new Option(custom,custom))
 $('count').textContent=$('case').options.length;$('case').value=custom;$('modal').close();load(custom)
 }catch(e){$('error').textContent='Check JSON syntax, signal and nodes.'}
 }
}
$('export').onclick=()=>{
 if(!d)return
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}))
 a.download='rootx-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
fetch('/examples').then(r=>r.json()).then(s=>{
 samples=s;[live,...Object.keys(s)].forEach(k=>$('case').add(new Option(k,k)))
 $('count').textContent=1+Object.keys(s).length
 load(live)
}).catch(()=>{$('notice').textContent='Start the local server and refresh this page.'})

function reviewPanel(){
 const p=d.review
 const items=[['impact','Impact'],['recommendation','Recommendation'],['risk','Risk'],['validation','Validation plan'],['rollback','Rollback plan']]
 const ids=new Set(p.evidence_ids)
 const decision=d.origin==='sample'?'<p>Example only. Run the scenario from Incidents to record a new decision.</p>':p.decision?'<p class="decision">'+esc(p.decision.reviewer)+' · '+esc(p.decision.choice)+' · '+esc(p.decision.at)+'</p>':
 '<label>Reviewer role <select id="role"><option>Lead reviewer</option><option>Service owner</option><option>Data engineer</option><option>Duty engineer</option></select></label>'+p.options.map((s,i)=>'<button class="'+(i?'':'primary')+'" data-choice="'+esc(s)+'">'+esc(s)+'</button>').join('')
 return '<div class="hero">'+tag(p.status,p.decision?'blue':'amber')+'<h2>'+esc(d.cause)+' · '+esc(d.confidence)+' confidence</h2><p>'+esc(p.rationale)+'</p><small>'+esc(p.id)+' · '+esc(p.created_utc)+'</small></div>'+
 '<div class="split"><section class="panel">'+head('Review plan',link('Compare plans','compare'))+
 items.map(([k,label])=>'<div class="plan"><h3>'+label+'</h3><p>'+esc(p[k])+'</p></div>').join('')+
 '</section><div><section class="panel panelspace">'+head('Supporting records',link('All evidence','evidence'))+
 events(d.timeline.filter(e=>ids.has(e.id)))+'</section><section class="panel pad"><h2>Human decision</h2>'+
 '<p class="muted">The local ledger saves one decision per review. Approval never executes a change.</p><div class="tools">'+decision+'</div><br><button id="humanReport">Download text report</button></section></div></div>'
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#humanReport')||!d)return
 const p=d.review
 const lines=['RootX review '+p.id,p.created_utc,p.status,d.verdict,d.cause,d.severity+' severity',d.confidence+' confidence',
 ...['rationale','impact','recommendation','risk','validation','rollback'].map(k=>k.toUpperCase()+'\n'+p[k]),
 'Evidence: '+p.evidence_ids.join(', '),...d.timeline.map(e=>e.id+' ('+e.seconds+'s) '+describe(e)),
 p.decision?p.decision.choice+' '+p.decision.at:'Pending human review','No changes applied.']
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}))
 a.download='rootx-review.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
})

function message(s){$('notice').textContent=s}
async function api(path,options){
 const r=await fetch(path,options)
 if(!r.ok)throw Error(r.status===409?'Review expired or already recorded. Check Decisions or run again.':'Unable to retrieve this report. Refresh the feed and try again.')
 return r.json()
}
async function saveDecision(choice){
 if(saving||!d||d.origin!=='current'||d.review.decision||!d.review.options.includes(choice))return
 const current=d, reviewer=$('role').value
 if(!confirm(choice+' as '+reviewer+'? Record this decision locally. Nothing will execute.'))return
 saving=true
 try{
 const updated=await api('/decision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:current.review.id,choice,reviewer})})
 if(d===current){d=updated;render('review');message('Decision saved locally. No system changes applied.')}
 if(previousReport===current)previousReport=updated
 }catch(e){message(e.message)}finally{saving=false}
}
$('pdf').onclick=async()=>{
 if(!d)return
 const id=d.review.id
 try{
 const result=await fetch('/pdf/'+id+'.pdf')
 if(!result.ok)throw Error()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await result.blob());a.download='RootX-'+id.slice(0,8)+'.pdf'
 document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 message('PDF generated. Check your browser downloads.')
 }catch(e){message('PDF unavailable. Reopen the record or run a new investigation.')}
}
function searchPanel(v){
 const isHistory=v==='history'
 return '<section class="panel pad"><h2>'+(isHistory?'Local review ledger':'Match against past decisions and sample reports')+'</h2><p class="muted">'+(isHistory?'Stored on this computer. Select any decision to view the original evidence and download the report.':'Domain labels carry six times the weight of each other feature. Shared event types, path lengths, gaps, severity and verdict add support. Similarity does not affect the current diagnosis.')+'</p><div class="tools"><input id="query" class="search" aria-label="Search cases" placeholder="Filter by name, cause, role or decision">'+(isHistory?'':'<select id="source" aria-label="Source"><option>All sources</option><option>History</option><option>Example</option></select>')+'<button id="refresh">Refresh</button></div><div id="matches" class="list">Loading reports…</div></section>'
}
async function reloadList(v){
 const target=$('matches')
 if(!target)return
 try{
 const data=await api(v==='history'?'/history':'/similar/'+d.review.id)
 if(target!==$('matches'))return
 results=data;displayList()
 }catch(e){target.textContent=e.message}
}
function displayList(){
 const query=$('query').value.toLowerCase(),source=$('source')?$('source').value:'All sources'
 const items=results.filter(r=>(source==='All sources'||r.source===source)&&JSON.stringify(r).toLowerCase().includes(query))
 $('matches').innerHTML=items.map(r=>{
 const detail=r.decision?[r.decision.choice,r.decision.reviewer,new Date(r.decision.at).toLocaleString()].join(' · '):'Bundled synthetic report'
 return '<button class="caseRow" data-record="'+esc(r.id)+'">'+badge(r.decision?'check':'book',r.decision?'green':'violet')+'<span>'+esc(r.case)+' · '+esc(r.cause)+'<small>'+esc(detail)+'</small>'+(view==='similar'?'<small>Shared features · '+esc(r.why.join(', ')||'none')+'</small>':'')+'</span>'+tag(view==='similar'?r.score+'% · '+r.source:r.id.slice(0,8),'blue')+'</button>'
 }).join('')||'<p class="muted">'+(results.length?'No results for this filter.':'No recorded reviews yet. Record a decision in Approval desk to see it here.')+'</p>'
}
async function openReport(id){
 const token=++request
 try{
  const report=await api('/record/'+id)
  if(token!==request)return
  if(!previousReport)previousReport=d
  d=report;message('');render('review');window.scrollTo(0,0)
 }catch(e){message(e.message)}
 finally{if(token===request)$('run').disabled=$('export').disabled=false}
}
function stopReplay(){clearInterval(replayTimer);replayTimer=null}
function frames(){
 return d.timeline.map(e=>({title:describe(e),text:nameOf(e.node)+' · '+e.kind+' · '+e.id,label:e.seconds+' s'})).concat(
 d.agents.map((a,i)=>({title:a.name+' · '+a.result,text:a.detail+' / '+a.method,label:'Stage '+(i+1)})))
}
function playback(){
 step=0
 return '<div class="split"><section class="panel pad">'+head('Event and stage replay',tag('Recorded snapshot','blue'))+
 '<p class="muted">Events appear in timestamp order, followed by the recorded investigation stages. Playback speed does not represent processing time.</p><div id="frame">'+frameHtml()+'</div><input id="scrub" aria-label="Playback position" type="range" min="0" max="'+(frames().length-1)+'" value="0"><div class="tools"><button id="prev">Back</button><button class="primary" id="play">Play</button><button id="next">Next</button><button id="reset">Restart</button><select id="rate" aria-label="Playback speed">'+[[3200,'0.5×'],[1600,'1×'],[800,'2×']].map(([ms,t])=>'<option value="'+ms+'" '+(ms===speed?'selected':'')+'>'+t+'</option>').join('')+'</select></div></section><div class="panel">'+head('Jump to a step')+'<div id="steps">'+frames().map((f,i)=>'<button data-step="'+i+'" class="jump '+(i===0?'active':'')+'"><small>'+esc(f.label)+'</small>'+esc(f.title)+'</button>').join('')+'</div></div></div>'+link('Review the final package','review')
}
function frameHtml(){
 const all=frames(),frame=all[step]
 return '<div class="eyebrow">'+(step+1)+' / '+all.length+' &nbsp; '+esc(frame.label)+'</div><h2>'+esc(frame.title)+'</h2><p>'+esc(frame.text)+'</p>'
}
function seek(position){
 const max=frames().length-1
 step=Math.min(Math.max(0,position),max)
 if(step===max)stopReplay()
 $('frame').innerHTML=frameHtml();$('scrub').value=step
 $('play').textContent=replayTimer?'Pause':step===max?'Replay':'Play'
 document.querySelectorAll('.jump').forEach((b,i)=>b.classList.toggle('active',i===step))
 const active=document.querySelector('.jump.active')
 if(active)$('steps').scrollTop=Math.max(0,active.offsetTop-120)
}
function play(){
 if(replayTimer){stopReplay();seek(step);return}
 if(step===frames().length-1)step=0
 replayTimer=setInterval(()=>seek(step+1),speed);seek(step)
}
const cues=[
 [0,'Shipment tracking','Open the overview and show the affected batch counts. Explain the synthetic SQLite column rename.','overview'],
 [30,'Reconstruct the incident','Use Playback at 1×. Identify the change, failed query, healthy gateway and delay.','playback'],
 [62,'Check precedent','Review similarity factors. Point out that example reports never override incident evidence.','similar'],
 [85,'Propose a change','Explain the field mapping, duplicate risk, staging checks and rollback. Record a local decision only.','review'],
 [125,'Verify the stop','Open Decisions, select the saved review and download the PDF. Show that no change ran.','history'],
 [150,'Challenge the diagnosis','Choose Competing causes and open Approval desk. Show why insufficient evidence blocks approval.','cases']]
let startTime=0,elapsed=0,timer=null
function clockText(ms){let n=Math.floor(ms/1000);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function rehearsal(){
 return '<div class="panel pad"><h2>Three-minute live demo</h2><p class="muted">Start on Shipment tracking. The rehearsal clock follows you between views. Click a cue to open that part of the current report.</p><div class="tools"><button class="primary" id="startTimer">'+(timer?'Pause clock':'Start / resume')+'</button><button id="clearTimer">Reset clock</button><b id="duration">'+clockText(elapsed)+'</b></div>'+cues.map(([sec,title,body,v],i)=>'<button class="cue" data-view="'+v+'" id="cue'+i+'"><code>'+clockText(sec*1000)+'</code><span><b>'+title+'</b><small>'+body+'</small></span></button>').join('')+'</div>'
}
function clockTick(){
 if(timer)elapsed=Date.now()-startTime
 const i=cues.reduce((k,row,j)=>elapsed>=row[0]*1000?j:k,0)
 if(elapsed>=180000){clearInterval(timer);timer=null;elapsed=180000}
 $('clock').hidden=elapsed===0&&!timer
 $('clock').textContent=clockText(elapsed)+' · '+(elapsed===180000?'Demo complete':cues[i][1])
 if($('duration')){
 $('duration').textContent=clockText(elapsed)
 $('startTimer').textContent=timer?'Pause clock':'Start / resume'
 cues.forEach((_,j)=>$('cue'+j).classList.toggle('active',i===j))
 }
}
document.addEventListener('input',e=>{
 if(e.target.id==='query')displayList()
 if(e.target.id==='scrub'){stopReplay();seek(+e.target.value)}
})
document.addEventListener('change',e=>{
 if(e.target.id==='source')displayList()
 if(e.target.id==='rate'){speed=+e.target.value;if(replayTimer){stopReplay();play()}}
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.record)openReport(b.dataset.record)
 if(b.id==='returnLive'){d=previousReport;previousReport=null;message('');render('overview')}
 if(b.id==='refresh')reloadList(view)
 if(b.id==='play')play()
 if(b.dataset.step!==undefined||['next','prev','reset'].includes(b.id)){
  stopReplay();seek(b.dataset.step!==undefined?+b.dataset.step:b.id==='reset'?0:step+(b.id==='prev'?-1:1))
 }
 if(b.id==='startTimer'){
   if(timer){clockTick();clearInterval(timer);timer=null}
   else{if(elapsed>=180000)elapsed=0;startTime=Date.now()-elapsed;timer=setInterval(clockTick,250)}
   clockTick()
 }
 if(b.id==='clearTimer'){clearInterval(timer);timer=null;elapsed=0;clockTick()}
})

// Additional views share the same server-issued investigation.
let watchTimer=null
const extraNames={impact:'Blast radius & confidence',lab:'Incident injection lab',compare:'Remediation comparison',assistant:'Ask RootX',monitor:'Live monitor',executive:'Executive overview',architecture:'System architecture'}
const card=(title,body,right='')=>'<section class="panel panelspace">'+head(title,right)+'<div class="detail">'+body+'</div></section>'
const summary=(title,body,tools='')=>'<section class="hero"><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p>'+ (tools?'<div class="tools">'+tools+'</div>':'')+'</section>'
const numbers=items=>'<div class="metrics">'+items.map(([name,val,colour,i])=>'<div class="metric">'+badge(i||'pulse',colour||'violet')+'<div><small>'+esc(name)+'</small><strong>'+esc(val)+'</strong></div></div>').join('')+'</div>'
const option=(value,name)=>'<option value="'+esc(value)+'">'+esc(name)+'</option>'
const rowItem=(title,detail,flag='')=>'<div class="fact"><div><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></div>'+flag+'</div>'
function extension(v){
 return ({impact:impactPanel,lab:labPanel,compare:comparePanel,assistant:assistantPanel,monitor:watchPanel,executive:()=>'<div id="execData">Reading local decisions…</div>',architecture:archPanel})[v]()
}
function impactPanel(){
 const x=d.explanation
 if(!x)return summary('Earlier report','Run the incident again to compute its scope.')
 const reached=Object.entries(x.downstream)
 return numbers([['Inspected',d.trace.length,'blue','server'],['Error or impact',x.observed.length,'amber','alert'],['Reachable incl. cause',reached.length||'—','violet','layers'],['Evidence gaps',d.gaps.length,d.gaps.length?'red':'green','list']])+
 '<div class="split">'+graph()+card('Evidence score',x.points.map(a=>rowItem(a.label,a.refs.join(' · ')||'No supporting row',tag(a.points+' / '+a.maximum,a.points?'green':'amber'))).join('')+
 '<p>'+(best()?'Top candidate · '+best().score+'/4. ':'No ranked cause. ')+esc(d.gaps.join('. ')||'No evidence gaps flagged.')+' Scores measure support, not probability.</p>',tag(d.confidence+' confidence'))+'</div>'+
 card('Which services could be affected?',(reached.length?reached.map(([n,l])=>rowItem(nameOf(n),l?l+' downstream hop'+(l>1?'s':''):'Candidate origin',tag(x.observed.includes(n)?'Signal observed':'Possible exposure',x.observed.includes(n)?'amber':'blue'))).join(''):'<p>Cause unresolved. Downstream exposure is unknown.</p>')+'<p>'+esc(d.review.impact)+' '+esc(x.scope)+'</p>',link('All evidence','evidence'))
}
const faults={
 'Schema change':['renamed column','no such column'],
 'Provider quota':['quota limit','http 429 too many requests'],
 'Worker memory':['worker memory capacity','out of memory'],
 'Network timeout':['network connection','connection timed out'],
 'Permission denied':['role revoked','permission denied'],
 'Missing records':['data validation','null values malformed record'],
 'Scheduling failure':['job schedule','missed schedule'],
 'Regional outage':['regional service outage','regional disruption'],
 'Broken query':['query parsing','invalid cast'],
 'Application crash':['runtime exception','typeerror traceback'],
 'Unknown error':['zyxel','qxzv 712']
}
function makeLab(primary,mode,depth){
 const t=1000,nodes={alert:{deps:[],events:[[t,'impact','Delivery delayed']]}},chain=['alert']
 for(let j=1;j<depth;j++){
  const n='stage'+j
  nodes[chain[j-1]].deps.push(n)
  nodes[n]={deps:[],events:[[t-j*12,'impact','Delay']]}
  chain.push(n)
 }
 const parent=nodes[chain[depth-1]]
 function inject(id,f){
  parent.deps.push(id)
  const [change,error]=faults[f]
  nodes[id]={deps:[],events:mode==='missing'?[]:[[mode==='late'?950:850,'change',change]]}
  nodes[id].events.push([900,'error',error])
 }
 inject('origin',primary)
 if(mode==='dual')inject('partner',primary==='Provider quota'?'Network timeout':'Provider quota')
 if(mode==='gap')parent.deps.push('absent')
 nodes.alert.deps.push('probe')
 nodes.probe={deps:[],events:[[990,'healthy','OK']]}
 return {signal:{node:'alert',at:t},nodes}
}
function labPanel(){
 return '<div class="split">'+card('Create a test incident','<div class="inputs"><label>Failure signature<select id="fault">'+Object.keys(faults).map(k=>option(k,k)).join('')+'</select></label><label>Evidence condition<select id="variant">'+[['normal','Matching change'],['dual','Simultaneous failures'],['missing','Missing change'],['late','Change after error'],['gap','Missing dependency logs']].map(x=>option(...x)).join('')+'</select></label><label>Upstream distance<select id="depth">'+[1,2,3,4].map(n=>option(n,n+' hop'+(n===1?'':'s'))).join('')+'</select></label></div><div class="tools"><button class="primary" id="inject">Investigate scenario</button><button id="editLab">Edit JSON</button></div>',tag('Synthetic','blue'))+
 card('Signal preview','<div id="preview">'+labPreview('Schema change','normal',1)+'</div><p>Try simultaneous failures. Compare the two paths in Blast radius and check whether approval is available.</p>',tag('Isolated','green'))+'</div>'+summary('How the lab works','The lab sends generated observations to the same read-only inspection API as a JSON import. It never creates a fault in a running service.')
}
function labPreview(f,v,n){
 const x=makeLab(f,v,n)
 return Object.entries(x.nodes).flatMap(([name,o])=>o.events.map(([at,k,s])=>[at,name,k,s])).sort((a,b)=>a[0]-b[0]).map(([at,name,k,s])=>rowItem(s,name+' · '+(at-1000)+' s',tag(k,k==='error'?'red':k==='healthy'?'green':'violet'))).join('')
}
function labValues(){return [$('fault').value,$('variant').value,+$('depth').value]}
function comparePanel(){
 const p=d.review
 if(!p.comparison||!p.comparison.length)return summary('No remediation to compare',p.rationale,link('Review evidence','evidence'))+hypotheses()
 const cards=p.comparison.map((x,i)=>'<article class="strategy '+(!i?'suggested':'')+'">'+tag(x.role,i?'blue':'green')+'<h3>'+esc(x.name)+'</h3><b>Risk</b><p>'+esc(x.risk)+'</p><b>Before considering it</b><p>'+esc(x.check)+'</p></article>').join('')
 return summary(d.cause,p.selection,link('Approval desk','review'))+'<div class="three">'+cards+'</div>'+
 (d.origin==='current'&&!p.decision?card('What-if simulation','<p>Estimate the queue after a hypothetical recovery. '+(best().domain==='Schema drift'?'A separate SQLite fixture also checks a renamed field. ':'')+'No actions run against the source.</p><div class="tools runline"><label>Items per minute <input type="number" min="1" max="500" value="100" id="capacity"></label><label>Minutes <input type="number" min="1" max="60" value="5" id="minutes"></label><button id="simulate" class="primary">Run simulation</button></div><div id="outcome" aria-live="polite"></div>',tag('Sandbox','green')):summary('Saved report','Run a new investigation to test assumptions.'))
}
async function simulate(){
 const el=$('outcome'),capacity=+$('capacity').value,minutes=+$('minutes').value
 if(!Number.isInteger(capacity)||capacity<1||capacity>500||!Number.isInteger(minutes)||minutes<1||minutes>60){el.textContent='Use whole numbers, 1–500 items per minute and 1–60 minutes.';return}
 try{
 const x=await api('/experiment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:d.review.id,capacity,minutes})})
 el.innerHTML=numbers([['Starting items',x.rows,'blue'],['Processed',x.processed,'green'],['Remaining',x.pending,'amber'],['Time to clear',x.drain_minutes+' min']])+
 (x.fixture?rowItem('Old query · '+x.original_query,x.fixture,tag(x.mapped_rows+' mapped · '+x.unique_ids+' distinct IDs · '+x.mismatches+' mismatches','green')):'')+'<p>'+esc(x.source)+'. '+esc(x.assumption)+'</p>'
 }catch(e){el.textContent=e.message}
}
const questions=['Why did this happen?','Which services are affected?','How confident are you?','What is the risk?','How do we validate?','How do we roll back?','What is missing?','What should we do?']
function answer(q){
 const p=d.review,refs=p.evidence_ids.join(', ')||'none',x=d.explanation
 let a
 if(/execute|apply|approve|restart|delete/i.test(q))return 'I cannot apply changes or record decisions. Open Approval desk for human review.'
 if(/roll.?back|revert|undo/i.test(q))a=p.rollback
 else if(/validat|check|test/i.test(q))a=p.validation
 else if(/risk|side effect/i.test(q))a=p.risk
 else if(/miss|gap|unclear/i.test(q))a=d.gaps.join('. ')||'The current checks found no evidence gaps. The service owner must still verify the interpretation.'
 else if(/impact|affect|scope|blast|service/i.test(q))a=p.impact+' Observed error or impact at '+(x&&x.observed.map(nameOf).join(', ')||'no inspected node')+'.'
 else if(/confiden|score|support/i.test(q))a=d.confidence+' confidence. '+(x&&x.points.length?x.points.map(k=>k.label+' '+k.points+'/'+k.maximum).join(', '):'No ranked cause.')+' '+p.rationale
 else if(/recommend|fix|should|remediat|action/i.test(q))a=p.recommendation
 else if(/why|cause|happen|evidence|explain|error|fail|what went wrong/i.test(q))a=d.cause+'. '+p.rationale+' '+d.timeline.filter(e=>p.evidence_ids.includes(e.id)).slice(0,6).map(e=>e.id+' '+describe(e)+' ('+e.seconds+' s)').join('. ')
 else return 'I could not match that question to this report. Try a suggested question or inspect the evidence.'
 return a+'\nEvidence IDs · '+refs
}
function assistantPanel(){
 return '<div class="split">'+card('Ask about this incident','<p>Local, rule-based answers from the current report. Questions stay in this tab.</p><div id="chat" aria-live="polite"></div><form id="askForm" class="runline tools"><input class="search" id="ask" aria-label="Question" maxlength="220" placeholder="Why did this happen?" required><button class="primary">Ask</button></form>',tag('Report only','green'))+card('Suggested questions',questions.map((s,i)=>'<button class="cue" data-question="'+i+'">'+s+'</button>').join(''),link('Evidence','evidence'))+'</div>'
}
function ask(q){
 if(!q.trim())return
 const el=$('chat')
 el.insertAdjacentHTML('beforeend','<div class="exchange"><b>'+esc(q)+'</b><p>'+esc(answer(q))+'</p></div>')
 $('ask').value='';el.scrollTop=el.scrollHeight
}
function watchPanel(){
 return card('Feed activity','<div id="feed">Connecting to the local feed…</div><div class="tools"><button id="freeze">Pause</button><button id="latest">Investigate latest alert</button></div>',tag('5 s refresh','green'))+'<div id="stream"></div>'
}
function startWatch(){
 const box=$('feed'),log=$('stream')
 let samples=[],active=false,paused=false
 async function tick(){
  if(active||paused||box!==$('feed'))return
  active=true
  try{
   const r=await api('/monitor')
   if(box!==$('feed')||paused)return
   const at=new Date().toLocaleTimeString()
   let desc=r.verdict+' · '+r.cause
   if(r.series){
    const n=r.series.reduce((s,z)=>s+z[0],0),failed=r.series.reduce((s,z)=>s+z[1],0)
    const first=r.series.findIndex(z=>z[1]>0)
    desc=failed.toLocaleString()+' failed / '+n.toLocaleString()+' records'
    box.innerHTML='<div class="line"><h3>'+esc(desc)+'</h3>'+tag(first<0?'Normal':'Anomaly at batch '+(first+1),first<0?'green':'red')+'</div><div class="batch">'+r.series.map(([v,f],i)=>'<span title="Batch '+(i+1)+' · '+f+' failed of '+v+'" style="height:'+100*v/Math.max(...r.series.map(x=>x[0]))+'%;background:'+(f?'#fa788d':'#877bff')+'"></span>').join('')+'</div><p>30 simulated batches, oldest first. Height shows input rows. Red marks batches with any failed rows. Each poll reads a fresh simulation window.</p>'
   }else box.innerHTML='<h3>'+esc(desc)+'</h3><p>Read-only SQLite source. Batch volumes unavailable.</p>'
   samples.unshift(rowItem(at,desc,tag(r.severity+' severity','amber')))
   samples=samples.slice(0,8)
   log.innerHTML='<div class="split">'+card('Recent polls',samples.join(''))+card('Latest observations',events(r.timeline.slice(-8)))+'</div>'
  }catch(e){box.textContent='Feed unavailable. Retrying in five seconds.'}finally{active=false}
 }
 $('freeze').onclick=()=>{paused=!paused;$('freeze').textContent=paused?'Resume':'Pause';if(!paused)tick()}
 tick();watchTimer=setInterval(tick,5000)
}
async function executive(){
 const el=$('execData')
 try{
  const rows=await api('/history')
  if(el!==$('execData'))return
  if(!rows.length){el.innerHTML=summary('No decisions yet','Record a local decision in Approval desk to populate this view. Each review counts separately.',link('Approval desk','review'));return}
  const counts=f=>{const totals={};rows.forEach(x=>{let k=f(x);totals[k]=(totals[k]||0)+1});return Object.entries(totals)}
  const times=rows.map(x=>x.runtime_ms).filter(Number.isFinite)
  const days=counts(x=>x.decision.at.slice(0,10)).slice(0,7).reverse()
  el.innerHTML=numbers([['Decisions',rows.length],['Approved',rows.filter(x=>x.decision.choice==='Approve proposal').length,'green'],['High severity',rows.filter(x=>x.severity==='High').length,'red'],['Mean analysis',times.length?(times.reduce((a,b)=>a+b,0)/times.length).toFixed(2)+' ms':'—','blue']])+
   '<div class="split">'+bars('Decisions by day · UTC',days,Math.max(...days.map(x=>x[1])))+bars('Severity distribution',counts(x=>x.severity),rows.length)+'</div><div class="split">'+bars('Review choices',counts(x=>x.decision.choice),rows.length)+bars('Leading causes',counts(x=>x.cause.split(' at ')[0]).sort((a,b)=>b[1]-a[1]).slice(0,6),rows.length)+'</div>'+
   summary('What these counts measure','Each local decision counts once, including repeat runs. Trends show up to seven active days. Mean time covers server analysis for timed reports only. Human review and network time are excluded.',link('Open decisions','history'))
 }catch(e){el.textContent=e.message}
}
const arch=[
 ['Inputs','Local SQLite feed or JSON','The simulator uses disposable data. Import JSON and the lab send event snapshots to /inspect. Live investigation opens a read-only transaction.','lab'],
 ['Investigator','Python graph search','RootX follows up to 32 node reads and uses a ten-minute evidence window. Missing telemetry blocks approval.','trace'],
 ['Diagnosis','Naive Bayes and path scoring','The local classifier maps words to 10 known domains. Ordered downstream observations support or weaken each candidate.','impact'],
 ['Plan','Policy and isolated model','A supported diagnosis selects a policy. Alternative plans and synthetic queue estimates cannot change the evidence score.','compare'],
 ['Reviewer','Human approval gate','The server validates the decision against its own report, writes a local receipt and stops. There is no remediation executor.','review']]
function archPanel(){
 return card('Read-only investigation','<div class="pipeline">'+arch.map(([name,sub],i)=>'<button data-part="'+i+'" class="'+(i===0?'focus':'')+'"><small>0'+(i+1)+'</small>'+name+'</button>').join('')+'</div><div id="archDetail">'+archDetail(0)+'</div>',tag('Localhost','green'))+
 '<div class="split">'+card('Inspected source','<p>Only the simulator produces synthetic feed data. The investigator can read the source but has no operation for changing it.</p>',tag('Read only','blue'))+card('Local decisions','<p>Decision history and reviewed reports live in a separate SQLite file on this computer. Roles are self-selected.</p>',link('Decisions','history'))+'</div>'
}
function archDetail(i){const [name,sub,body,v]=arch[i];return summary(sub,body,link('Explore '+extraNamesOrTitle(v),v))}
function extraNamesOrTitle(v){return extraNames[v]||({trace:'Agent trace',review:'Approval desk'})[v]}
document.addEventListener('change',e=>{
 if(['fault','depth','variant'].includes(e.target.id))$('preview').innerHTML=labPreview(...labValues())
})
document.addEventListener('submit',e=>{if(e.target.id==='askForm'){e.preventDefault();ask($('ask').value)}})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='inject'||b.id==='editLab'){
  const args=labValues(),fixture=makeLab(...args)
  if(b.id==='editLab'){$('import').click();$('json').value=JSON.stringify(fixture,null,2);return}
  const key='Lab · '+args[0]+' / '+args[1]+' / '+args[2]+(args[2]===1?' hop':' hops')
  if(!samples[key])$('case').add(new Option(key,key))
  $('count').textContent=$('case').options.length
  samples[key]=fixture;$('case').value=key;load(key)
 }
 if(b.dataset.part!==undefined){
  $('archDetail').innerHTML=archDetail(+b.dataset.part)
  document.querySelectorAll('[data-part]').forEach(o=>o.classList.toggle('focus',o===b))
 }
 if(b.id==='simulate')simulate()
 if(b.dataset.question!==undefined)ask(questions[+b.dataset.question])
 if(b.id==='latest'){$('case').value=live;load(live)}
})
