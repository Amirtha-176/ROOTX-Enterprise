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
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tag=(txt,color='violet')=>'<span class="tag '+color+'">'+esc(txt)+'</span>'
const badge=(key,c)=>'<span class="icon '+c+'">'+icon(key,21)+'</span>'
const link=(name,v)=>'<button class="link" data-view="'+v+'">'+name+icon('arrow',15)+'</button>'
const head=(title,right='')=>'<div class="head"><h2>'+title+'</h2>'+right+'</div>'
const live='Shipment tracking', custom='Imported snapshot'
let samples={},d,selected=live,view='overview',request=0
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
 return '<section class="panel panelspace">'+head('Investigation agent center',tag('7 pipeline stages','blue'))+'<div class="agentgrid">'+(d.agents||[]).map((a,i)=>'<article class="agentcard" style="animation-delay:'+i*90+'ms">'+badge(['pulse','layers','list','spark','db','check','book'][i],'violet')+'<b>'+esc(a.name)+'</b><p>'+esc(a.method)+'</p><p>'+esc(a.detail)+'</p>'+tag(a.result,'blue')+'</article>').join('')+'</div></section>'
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
 view=v
 const names={overview:'Overview',cases:'Incidents',trace:'Agent trace',evidence:'Evidence',analytics:'Analytics',agents:'Agent center'}
 $('section').textContent=names[v]
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.view===v))
 $('title').textContent=v==='overview'?(demo()?'Shipment updates delayed':selected===live?'Live investigation':selected):names[v]
 $('sub').textContent=v==='cases'?'Live feed and synthetic replays':(demo()?'INC-1042   /   Local simulator   •   '+new Date(d.at*1000).toLocaleTimeString():selected===live?'Read-only SQLite feed':selected+'   •   Snapshot')
 $('status').textContent=selected===live?'Feed connected':'Snapshot loaded'
 let body=''
 if(v==='overview'){
 const metrics=[['alert','Severity',d.severity,d.severity==='High'?'red':'amber'],['pulse','Verdict',d.verdict,'violet'],['layers','Nodes checked',d.trace.length,'blue'],['list','Evidence items',d.timeline.length,'green']]
 body='<div class="hero"><span class="eyebrow">ROOTX / INCIDENT INTELLIGENCE</span><h2>Operations command center</h2><p>Read-only diagnosis · Evidence-backed reasoning · Local synthetic telemetry</p></div><div class="metrics">'+metrics.map(([k,label,val,c])=>'<div class="metric">'+badge(k,c)+'<div><small>'+label+'</small><strong>'+val+'</strong></div></div>').join('')+'</div><div class="split">'+graph()+finding()+'</div><div class="split"><section class="panel">'+head('Evidence timeline',link('View all','evidence'))+events(d.timeline.slice(0,5))+'</section>'+chart()+'</div>'+agentPanel()+analytics()
 }else if(v==='agents'){body=agentPanel()+hypotheses()}else if(v==='analytics'){body=analytics()}else if(v==='cases'){
 body='<div class="list">'+[...$('case').options].map((o,i)=>'<button class="caseRow" data-index="'+i+'">'+badge(i?'layers':'pulse',i?'violet':'green')+'<span>'+esc(o.value)+'<small>'+(i?'JSON snapshot':'Latest local alert')+'</small></span>'+tag(i?'Inspect':'Live',i?'violet':'green')+'</button>').join('')+'</div>'
 }else if(v==='evidence'){
 body='<div class="split"><div class="panel">'+head('Retrieved observations',tag(d.timeline.length+' events'))+events(d.timeline)+'</div>'+hypotheses()+'</div>'
 }else{
 body='<div class="split"><section class="panel">'+head('Read sequence',tag(d.trace.length+' reads'))+d.trace.map((s,i)=>'<div class="event"><code>0'+(i+1)+'</code><div><b>'+nameOf(s.read)+'</b><small>'+s.via.join(' → ')+'</small></div>'+tag(s.dependencies?'Retrieved':'Missing',s.dependencies?'green':'amber')+'</div>').join('')+'</section><section class="panel pad"><h2>Runtime usage</h2><p>'+d.usage.model+'</p><p>'+d.usage.tool_calls+' node reads · 0 LLM tokens</p><p>No external services</p><p class="muted">The agent follows dependencies from the alert and compares events within a ten-minute window. It never applies a fix.</p>'+link('Inspect hypotheses','evidence')+'</section></div>'
 }
 $('content').innerHTML='<div class="enter">'+body+'</div>'; if(v==='evidence'){const input=document.createElement('input');input.className='search';input.placeholder='Filter evidence by ID, service or type';input.setAttribute('aria-label','Filter evidence');$('content').prepend(input);input.oninput=()=>document.querySelectorAll('.event').forEach(e=>e.hidden=!e.textContent.toLowerCase().includes(input.value.toLowerCase()))}
}
async function load(name){
 const id=++request
 $('notice').textContent='Reading dependencies and checking evidence…'
 $('run').disabled=$('export').disabled=true
 try{
 const response=await (name===live?fetch('/live'):fetch('/inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(samples[name])}))
 if(!response.ok)throw Error()
 const data=await response.json()
 if(id!==request)return
 selected=name;d=data;$('notice').textContent='';render('overview')
 }catch(e){$('notice').textContent='Unable to inspect this input. Check the feed or JSON schema. Previous results are unchanged.';$('case').value=selected}
 finally{if(id===request){$('run').disabled=false;$('export').disabled=!d}}
}
function modal(html){
 $('dialogBody').innerHTML=html;$('modal').showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.view)render(b.dataset.view)
 if(b.dataset.index){$('case').selectedIndex=Number(b.dataset.index);load($('case').value);window.scrollTo(0,0)}
 if(b.dataset.node){const n=b.dataset.node;modal('<h2>'+nameOf(n)+' · '+n+'</h2>'+events(d.timeline.filter(e=>e.node===n)))}
})
$('case').onchange=()=>load($('case').value)
$('run').onclick=()=>load($('case').value)
$('help').onclick=()=>modal('<h2>Run the demo</h2><p>Choose Shipment tracking and click Investigate to read the latest local batch simulation. Select a node to inspect its records.</p><p>Review evidence to compare explanations. Try Competing causes and Missing logs to see the agent withhold a diagnosis.</p><p>Import an anonymized snapshot to try another incident. Export report saves the current diagnosis, evidence and read trace as JSON. No changes are applied.</p>')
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
 $('case').value=custom;$('modal').close();load(custom)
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
