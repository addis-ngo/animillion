const assert=require('node:assert/strict'),{questions,play,norm,match}=require('./public/rules'),bank=require('./bank.json'),vm=require('node:vm'),fs=require('node:fs')
assert.equal(new Set(bank.prompts.map(q=>q.id)).size,621)
const castData=JSON.parse(fs.readFileSync('data/questions/casts.json','utf8'))
const castById=new Map(castData.map(q=>[q.id,q]))
for(const q of castData.filter(q=>q.sourceCastIds)) {
 const expected=new Set(q.sourceCastIds.flatMap(id=>Object.values(castById.get(id).answers).flat()))
 const actual=new Set(Object.values(q.answers).flat())
 assert.deepEqual([...actual].sort(),[...expected].sort(),`${q.id} must include every source cast answer`)
}

for (const q of bank.prompts.filter(q => Number(q.id.slice(1)) >= 1)) {
 const byTier = Object.fromEntries(['common', 'uncommon', 'rare', 'mythic', 'legendary'].map(tier => [tier, q.answers.filter(answer => answer.rarity === tier).length]))
 assert.equal(byTier.legendary, 1, `${q.id} must have exactly one legendary answer`)
 assert(byTier.common >= 2 && byTier.uncommon >= 2, `${q.id} needs multiple common and uncommon answers`)
 assert(byTier.rare >= 1 && byTier.mythic >= 1, `${q.id} needs both rare and mythic answers`)
}
for(let q of bank.prompts){
 let keys=new Set()
 for(let a of q.answers)for(let s of [a.name,...a.aliases]){
  let k=norm(s);assert(k&&!keys.has(k));keys.add(k)
 }
 assert.equal(new Set(q.answers.map(x=>x.rarity)).size,5)
}
assert.equal(match(bank.prompts[0],'Ichgio').hint,'Ichigo Kurosaki')
assert.equal(match(bank.prompts[9],'Elric').ans?.name,'Edward Elric')
assert.equal(match(bank.prompts.find(q=>q.id==='p031'),'stanley').ans?.name,'Stanley Snyder')
assert.equal(match(bank.prompts.find(q=>q.id==='p031'),'snyder').ans?.name,'Stanley Snyder')
assert.equal(match(bank.prompts.find(q=>q.id==='p084'),'zangetsu').ans?.name,'Zangetsu')
assert.equal(match(bank.prompts.find(q=>q.id==='p302'),'sinon').ans?.name,'Sinon')
assert.equal(match({category:'casts',answers:[{name:'Anna Smith',aliases:[]},{name:'John Smith',aliases:[]}]},'smith').ambiguous,true)
assert.equal(match({category:'specific',answers:[{name:'Moonblade (Bleach)',aliases:[]}]},'moonblade').ans?.name,'Moonblade (Bleach)')
const tierTotals=bank.prompts.flatMap(q=>q.answers).reduce((totals,a)=>(totals[a.rarity]++,totals),{common:0,uncommon:0,rare:0,mythic:0,legendary:0})
assert(tierTotals.rare+tierTotals.mythic>tierTotals.common+tierTotals.uncommon+tierTotals.legendary)
let last=[]
for(let day=20807;day<20907;day++){
 let qs=questions(bank,day),ids=qs.map(q=>q.id)
 assert.equal(new Set([...last.flat(),...ids]).size,last.length*7+7)
 last.push(ids);if(last.length>6)last.shift()
 for(let mode of ['answer','skip','timeout']){
 let s=null,now=day*86400000+18000000
 for(let index=0;index<7;index++){
 let cmd={index,day,action:'start'}
 s=play(bank,s,cmd,now).state
 assert.equal(s.deadline,now+25000)
 cmd.action=mode;cmd.input=qs[index].answers.find(a=>a.rarity==='legendary').name
 if(mode==='timeout')now+=25001
 s=play(bank,s,cmd,now).state;s=play(bank,s,cmd,now).state
 assert.equal(s.rows.length,index+1)}
 assert.equal(s.total,mode==='answer'?7000:0)}
}
let ctx={save(){},restore(){},translate(){},fillRect(...a){assert(a.every(Number.isFinite))}}
vm.runInNewContext(fs.readFileSync('public/art.js','utf8')+';routes.forEach((r,n)=>r.forEach(([d])=>{for(let width of [300,480])for(let run of [true,false])scene({width,getContext:()=>mock},n,+d,2,run,[])}))',{mock:ctx})
console.log('Bank, 100 daily schedules, 300 runs, and all route draw calls passed.')
const routeVM={mock:ctx}
vm.runInNewContext(require('fs').readFileSync('public/art.js','utf8')+';this.arc=arc;this.landmarks=routes[2]',routeVM)
assert.equal(routeVM.landmarks.length,9)
for(let [i,[distance]] of routeVM.landmarks.entries()){
 assert.equal(routeVM.arc(2,+distance),i)
 if(i)assert.equal(routeVM.arc(2,distance-1),i-1)
 for(let frame of [0,1,2,5,8])routeVM.scene({width:360,getContext:()=>ctx},2,+distance,frame,true,[],frame*104)
}
assert.equal(routeVM.arc(2,7000),8)
console.log('All nine Deku landmarks, boundary crossings and moving previews passed.')
for(let n of [3,4,6]){
 const d=+routeVM.landmarks[n][0]
 const snapshot=t=>{
  let out=[]
  const draw={...ctx,fillRect(...a){assert(a.every(Number.isFinite));out.push([this.fillStyle,...a])}}
  routeVM.scene({width:300,getContext:()=>draw},2,d,t,false,[])
  return out
 }
 const first=snapshot(0), second=snapshot(1.08)
 for(const color of [['#91132d','#c5b58e'],['#ffda46','#193979'],['#b7e2ed','#206bed','#ffe091','#b9426e','#d28e60']][[3,4,6].indexOf(n)]){
  const byColor=frame=>frame.filter(row=>row[0]===color)
  assert(byColor(first).length)
  assert.notDeepEqual(byColor(first),byColor(second))
 }
}
console.log('Character motion passed on the three updated stages.')
for(const [n,colors] of [[0,['#134d88','#364fb4']],[4,['#ffda46','#193979']],[5,['#633e89','#ac3341']],[6,['#104b3e','#28715c']]]){
 for(const width of [300,480])for(const time of [0,1.08,2.5]){
  const pixels=[]
  const draw={...ctx,fillRect(x,y,w,h){pixels.push([this.fillStyle,x,y,w,h])}}
  routeVM.scene({width,getContext:()=>draw},2,+routeVM.landmarks[n][0],time,false,[])
  for(const color of colors)assert(pixels.some(([c,x,y])=>c===color&&x>=0&&x<width&&y>=0&&y<142))
  if(n===4){
   const fist=pixels.find(([c,x,y,w,h])=>c==='#f4b884'&&w===9&&h===4&&y<40)
   assert(fist,'All Might keeps his fist raised')
  }
 }
}
console.log('Updated campus, victory, villa and forest scenes passed at both widths.')
for(const width of [300,480]){
 const layers=[]
 const draw={...ctx,fillRect(...pos){layers.push(this.fillStyle)}}
 routeVM.scene({width,getContext:()=>draw},2,5000,1,false,[])
 for(const color of ['#12437a','#b1d6ef','#ffe64267','#fff77252','#193e38'])assert(layers.includes(color))
}
console.log('Flying campus and translucent shield layers passed.')
const dayIndex=20807, startTime=dayIndex*86400000+18000000+120000
assert.equal(play(bank,null,{action:'sync'},dayIndex*86400000+17999999).state.day,dayIndex-1)
assert.equal(play(bank,null,{action:'sync'},dayIndex*86400000+18000000).state.day,dayIndex)
const finished={day:dayIndex,rows:questions(bank,dayIndex).map(q=>({prompt:q.prompt,points:100})),total:700,deadline:0}
const replay={action:'replay',day:dayIndex,index:7}
let again=play(bank,finished,replay,startTime)
assert.equal(again.state.total,700)
assert.equal(again.state.rows.length,7)
assert.equal(again.state.deadline,0)
for(const width of [300,480]){
 function frame(n,t){
  let pixels=[]
  const draw={...ctx,fillRect(...args){pixels.push([this.fillStyle,...args])}}
  routeVM.scene({width,getContext:()=>draw},2,+routeVM.landmarks[n][0],t,false,[])
  return pixels
 }
 let shield=frame(8,0).filter(([c])=>c==='#ffe64267')
 assert(shield.length&&shield.every(([,x,y])=>x>width-110&&x<width&&y<75))
 assert(frame(5,0).some(([c])=>c==='#c6d9ec'))
 assert(frame(7,0).some(([c,x,y,w])=>c==='#ffffff'&&x>width*.6&&w===19))
 assert(frame(4,0).some(([c])=>c==='#ffef83'))
}
console.log('Replay, shield position, Eri, scope glint and costume tests passed.')
// Every crossed landmark scrolls in order, including exact endpoints.
for(let id=1;id<3;id++){
 for(let start=0;start<=6000;start+=50){
  for(const step of [100,300,600,850,1000]){
   let end=start+step,plan=routeVM.travelPlan(id,start,end)
   let last=start,visited=new Set(),previous=plan.from
   for(let elapsed=0;elapsed<plan.len;elapsed+=25){
    const frame=routeVM.travelFrame(plan,elapsed)
    assert(frame.d>=last&&frame.d<=end)
    assert(frame.pan>=0&&frame.pan<=1)
    assert(frame.index>=previous&&frame.index<=previous+1)
    if(frame.pan>0)visited.add(frame.index+1)
    previous=frame.index;last=frame.d
   }
   assert.equal(visited.size,plan.to-plan.from)
   const final=routeVM.travelFrame(plan,plan.len)
   assert.equal(final.d,end);assert.equal(final.index,plan.to);assert.equal(final.pan,0)
  }
 }
}
console.log('970 movement paths passed including multi-landmark runs.')
for (const width of [300,360,480,900]) {
 let last=width
 for(let i=0;i<=100;i++){
  const {left,right,span}=routeVM.joinLayout(width,i/100)
  assert(left<=last && right-left===span && span<=32 && span>0)
  if(i===0)assert.equal(left,width)
  if(i===100)assert.equal(right,0)
  last=left
 }
}
assert(!fs.readFileSync('index.html','utf8').includes('id="place"'))
const ichigo=vm.runInNewContext(fs.readFileSync('public/art.js','utf8')+';routes[1]',{})
assert.deepEqual(Array.from(ichigo,r=>r[1]),['Agent of the Shinigami','Soul Society','Arrancar Invasion','Turn Back the Pendulum','Hueco Mundo','Fake Karakura','Final Getsuga','The Lost Agent (Fullbring)','Thousand Year Blood War'])
ichigo.forEach(([d],i)=>{
 assert.equal(routeVM.arc(1,+d),i)
 if(i)assert.equal(routeVM.arc(1,d-1),i-1)
 assert.equal(+d,+routeVM.landmarks[i][0])
})
assert(!/Custom runner|randomColors|The Last Train/.test(fs.readFileSync('src/App.tsx','utf8')))
console.log('Ichigo route and both runner schedules passed.')
for(const width of [300,320,480,900]){
 const cast={};vm.runInNewContext(fs.readFileSync('public/art.js','utf8')+';this.install=f=>{spirit=f}',cast)
 const paint=cast.spirit
 for(const [stage,names] of [[0,['rukia','orihime']],[1,['byakuya']],[2,['grimmjow']],[3,['shinji','hiyori']],[4,['ulquiorra']],[6,['aizen']],[8,['yhwach']]]){
  const frames=[]
  for(const time of [0,.8,2.5,5,7.8]){
   const seen=[]
   cast.install((name,...args)=>{
    seen.push(name)
    const pixels=[]
    ctx.fillRect=(x,y,w,h)=>{assert(x>=0&&x+w<=width&&y>=0&&y+h<=142);pixels.push([x,y])}
    paint(name,...args)
    ctx.fillRect=()=>{}
    assert(pixels.length>20)
    const bottom=Math.max(...pixels.map(p=>p[1]))
    if(name==='rukia')assert(bottom<=43)
    if(name==='yhwach')assert(bottom<108)
    frames.push(bottom)
   })
   cast.scene({width,getContext:()=>ctx},1,+ichigo[stage][0],time,false,null)
   assert.deepEqual(seen,names)
  }
  if(stage===2||stage===6||stage===8)assert(new Set(frames).size>1)
 }
}
console.log('Nine Bleach sprites and airborne motion passed at four widths.')
