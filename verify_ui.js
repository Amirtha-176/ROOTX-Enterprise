// Optional Node test for the actual render functions. API behavior has separate tests.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},listeners=[],el=()=>({value:'',options:[],add(o){this.options.push(o)},prepend(){},setAttribute(){},classList:{toggle(){}}})
const document={getElementById(id){return elements[id] ||=el()},createElement:el,querySelectorAll(){return []},querySelector(){return null},
addEventListener(type,fn){if(type==='click')listeners.push(fn)}}
const ctx=vm.createContext({document,clearInterval,Option:class{constructor(k){this.value=k}},fetch:()=>new Promise(()=>{}),window:{scrollTo(){}},confirm:()=>true})
vm.runInContext(fs.readFileSync('app.js','utf8'),ctx)
const render=s=>vm.runInContext(s,ctx)
for(let i=0;i<13;i++){
 ctx.input=JSON.parse(fs.readFileSync('reports/run'+i+'.json'))
 render('d=input')
 for(const v of ['overview','review','analytics','agents','trace','evidence','cases','history','similar','rehearsal','playback']){
    render('render("'+v+'")')
    assert(!elements.content.innerHTML.includes('undefined'))
 }
 render('seek(99999)')
 assert.equal(render('step'),ctx.input.timeline.length+ctx.input.agents.length-1)
 render('seek(-1)')
 assert.equal(render('step'),0)
 render("render('review')")
 assert.equal(elements.content.innerHTML.includes('data-choice="Approve proposal"'),ctx.input.review.options.includes('Approve proposal'))
}
console.log('143 view renders, replay boundaries and review options passed')
for(const t of [0,30,62,85,125,150,180,181]){
 render('elapsed='+(t*1000)+';clockTick()')
 const label=t>=180?'Demo complete':render('cues.filter(c=>c[0]<='+t+').pop()[1]')
 assert(elements.clock.textContent.endsWith(label))
}
assert.equal(elements.duration.textContent,'03:00')
console.log('Six clock cues and three-minute stop passed')
const scenarios=[]
for (const f of render('Object.keys(faults)')){
 for (const m of ['normal','dual','gap','missing','late']){
  for(let depth=1;depth<=4;depth++){
   ctx.signature=f;ctx.mode=m;ctx.depth=depth
   scenarios.push([f,m,depth,render('makeLab(signature,mode,depth)')])
  }
 }
}
for(let i=0;i<13;i++){
 ctx.input=JSON.parse(fs.readFileSync('reports/run'+i+'.json'))
 render('d=input')
 for(const v of render('Object.keys(extraNames)')){
  const body=render("extension('"+v+"')")
  assert(!body.includes('undefined'))
 }
 assert(render("answer('why did this happen?')").includes('Evidence IDs'))
 assert(render("answer('apply fix')").includes('cannot'))
}
console.log('91 additional view bodies and report assistant checks passed')
if(process.argv.includes('--matrix')){
 const run=require('node:child_process').spawnSync(process.env.PYTHON||'python',['lab_check.py'],{encoding:'utf8',input:JSON.stringify(scenarios)})
 if(run.error)throw run.error
 console.log(run.stdout)
 assert.equal(run.status,0,run.stderr)
}
