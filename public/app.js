const $=id=>document.getElementById(id),world=$('world'),pop=$('pop'),panel=$('panel')
const names=[,'Ichigo','Deku'],series=[,'Bleach','My Hero Academia'],palette=['#b9bacc','#55cd87','#60b5ff','#bf84ff','#ffcb39']

let id=localStorage.runner==='2'?2:1,colors=null,sound=localStorage.mute!=='1',audio,s,offsetTime=0,busy=false,motion=null,preview=null,lastDay

const label=x=>x.charAt(0).toUpperCase()+x.slice(1)
$('legend').innerHTML=tiers.map((x,i)=>'<span><b style="background:'+palette[i]+'"></b>'+label(x)+'</span>').join('')
function markSound(){$('sound').innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(sound?'M15 9q3 3 0 6M18 5q7 7 0 14':'M16 9l6 6m0-6l-6 6')+'"/></svg>'}
markSound()
function beep(f){if(!sound||!window.AudioContext)return;audio??=new AudioContext();let a=audio.createOscillator(),g=audio.createGain();a.type='square';a.frequency.value=f;g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);a.connect(g).connect(audio.destination);a.start();a.stop(audio.currentTime+.18)}
$('sound').onclick=()=>{sound=!sound;localStorage.mute=sound?'0':'1';markSound();beep(600)}
function change(n){id=n===0?2:n===3?1:n;localStorage.runner=id;$('who').textContent=names[id];$('series').textContent=series[id];beep(490);if(s?.rows.length===7)results()}
$('prev').onclick=()=>change(id-1);$('next').onclick=()=>change(id+1)
$('who').textContent=names[id];$('series').textContent=series[id]
function dialog(title,html){pop.innerHTML='<div class="spread"><h2>'+title+'</h2><button id="close" aria-label="Close">×</button></div>'+html;$('close').onclick=closePopup;if(!pop.open)pop.showModal()}
pop.onclose=()=>preview=null
function closePopup(){
 if(reduce.matches)return pop.close()
 const a=pop.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 10px'}],{duration:145})
 a.onfinish=()=>pop.close()
}
pop.oncancel=e=>{e.preventDefault();closePopup()}
$('help').onclick=()=>{
dialog('How to play','<p>Answer seven anime prompts. You get 25 seconds each. Try another answer as often as you like until one is accepted or time runs out. Confirm suggested spellings before time expires.</p>'+tiers.map((x,i)=>'<div class="result"><b>+'+meters[i]+' m</b>'+label(x)+'</div>').join('')+'<p>Rarity is hand-ranked. Each runner travels the same distance through a different story. Switch between rounds. The daily run resets at midnight UTC.</p><p><small>Character art adapted from player-supplied references, including the My Hero Academia Vigilantes Vol. 2 Villain Organization pixel-art sheet (DeviantArt, Plus Ultra).</small></p>')
}
function choose(n=id){
let a=arc(n,s?.total||0)
preview={n,d:+routes[n][a][0],run:false}
dialog('Choose scenario','<div class="row">'+names.map((v,j)=>'<button data-i="'+j+'" class="'+(j===n?'selected':'')+'">'+v+'</button>').join('')+'</div><canvas id="preview" width="360" height="174"></canvas><div class="row"><strong>'+series[n]+'</strong><button id="test">Preview run</button></div><select aria-label="Explore route" id="arc">'+routes[n].map(([d,title],j)=>'<option '+(a===j?'selected':'')+' value="'+d+'">'+d+' m · '+title+'</option>').join('')+'</select>'+'<p><small>Preview any landmark here. Your run keeps its actual distance.</small></p><button class="primary wide" id="use">Use runner</button>')
pop.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>choose(+el.dataset.i))
$('arc').onchange=e=>{
 const d=+e.target.value
 preview.move=(!reduce.matches&&d>preview.d&&arc(n,d)===arc(n,preview.d)+1)?{...travelPlan(n,preview.d,d),started:performance.now()}:null
 preview.d=d
}
$('test').onclick=()=>{preview.run=!preview.run;$('test').textContent=preview.run?'Show idle':'Preview run'}


$('use').onclick=()=>{change(n);closePopup();if(s.rows.length===7)results()}}
$('edit').onclick=$('choose').onclick=()=>choose()
// Expand the same scene above the skyline and below the running surface.
const incoming=document.createElement('canvas')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function gradient(c,y1,y2,stops){
 const g=c.createLinearGradient(0,y1,0,y2)
 stops.forEach(([p,color])=>g.addColorStop(p,color))
 return g
}
// The two backgrounds occupy disjoint world coordinates. The only pixels
// sampled for the short connecting strip are the two outside columns.
const outgoing=document.createElement('canvas')
const edgeStrip=document.createElement('canvas')
function panorama(canvas,id,d,t,index,progress,sky,scroll=0){
 const w=canvas.width,h=174+sky,c=canvas.getContext('2d')
 function draw(target,stage){
  if(target!==canvas&&(target.width!==w||target.height!==h)){
   target.width=w;target.height=h
  }
  const layer=target.getContext('2d')
  layer.save();layer.translate(0,sky)
  const top=scene(target,id,d,t,false,null,scroll,stage,true)
  layer.restore()
  if(sky)box(0,0,w,sky,top)
 }
 if(progress<=0||index+1>=routes[id].length){draw(canvas,index);return}
 draw(outgoing,index);draw(incoming,index+1)
 const {left,right,span}=joinLayout(w,progress)
 c.drawImage(outgoing,left-w,0)
 c.drawImage(incoming,right,0)
 if(edgeStrip.width!==2||edgeStrip.height!==h){edgeStrip.width=2;edgeStrip.height=h}
 const seam=edgeStrip.getContext('2d')
 seam.drawImage(outgoing,w-1,0,1,h,0,0,1,h)
 seam.drawImage(incoming,0,0,1,h,1,0,1,h)
 c.save()
 c.imageSmoothingEnabled=true
 c.drawImage(edgeStrip,left,0,span,h)
 c.restore()
 ctx=c
 // Continuous sidewalk lip and a shared roadside detail hide cut edges.
 const mid=left+floor(span/2),ground=sky+142
 box(left,ground,span,2,white)
 box(mid-1,ground+2,2,9,ink)
 box(mid-4,ground+3,1,7,'#ffffff40')
 box(mid-1,ground+13,2,5,ink)
 if(index%2===0){
  // A lantern on a stepped stone footing.
  box(mid-5,ground-8,10,8,ink);box(mid-3,ground-7,5,6,'#49526a')
  box(mid-2,ground-69,4,62,ink);box(mid-1,ground-67,1,58,'#707892')
  box(mid-6,ground-80,12,13,ink);box(mid-4,ground-79,8,9,'#ffce78')
  box(mid-2,ground-78,4,7,'#fff8da')
  for(let i=0;i<5;i++)box(mid-2-i,ground-85+i,4+i*2,1,ink)
  box(mid-8,ground-81,16,2,ink)
 }else{
  // Small evergreen between districts, with an opaque silhouette.
  box(mid-2,ground-55,5,55,'#392c40')
  for(let i=0;i<5;i++)for(let j=0;j<23;j++){
   let radius=floor(j*(.37+i*.085)),y=ground-75+i*10+j
   box(mid-radius,y,2*radius+1,1,'#173443')
   box(mid-radius,y,radius,1,j%4?'#2a5857':'#396758')
  }
 }
 for(let i=-2;i<=2;i++){
  const x=mid+i*5,y=ground-3-(i*i+index)%4
  dot(x,y,5,'#233447',3);box(x-3,y-2,5,1,'#647275')
 }
}
function frameWorld(canvas,id,d,t,run,colors,tile){
 const land=$('land'),deck=$('deck'),width=land.clientWidth,height=land.clientHeight
 const w=Math.max(300,round(174*width/Math.max(1,height))),scale=width/w
 const sky=Math.max(0,round(height/scale)-174),base=174+sky
 const h=base+Math.ceil(deck.offsetHeight/scale)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 canvas.style.height=h*scale+'px'
 const c=canvas.getContext('2d')
 panorama(canvas,id,d,t,tile.index,tile.pan,sky)
 if(sky){
  for(let i=0;i<24;i++){
   let x=((w+90)*2+i*79-((d*.05+t*1.4)%(w+90)))%(w+90)-45,y=(i*49)%sky
   if(i%4===0){box(x,y,45,3,'#ffffff21');box(x+10,y-3,19,4,'#ffffff21');box(x+16,y-6,9,3,'#ffffff21');box(x+34,y+5,15,1,'#ffffff33')}
   else {box(x,y,1,5,'#fffac68a');box(x-2,y+2,5,1,'#fffac68a')}
  }
 }
 // Fade through the underside of the track before the first control appears.
 box(0,base,w,h-base,'#10192f')
 c.fillStyle=gradient(c,base-26,base,[[0,'#10192f00'],[.48,'#10192f99'],[1,'#10192f']])
 c.fillRect(0,base-26,w,26)
 for(let i=base-12;i<h;i+=10){
  c.globalAlpha=Math.min(.48,Math.max(0,(i-base+14)/50))
  for(let j=-40-round(d%40);j<w;j+=40){
   let x=j+(i-base+12)%20*2
   box(x,i,38,9,'#16203a');box(x,i,38,1,'#1c2944')
   box(x+4,i+4,9,1,'#10192f')
  }
 }
 c.globalAlpha=1;c.save();c.translate(0,sky)
 drawPlayer(canvas,id,t,run,colors)
 c.restore()
}

let previous=-50
function loop(ms){
requestAnimationFrame(loop);if(ms-previous<33)return;previous=ms
let t=ms/1000,d=s?.total||0
const tile=motion?travelFrame(motion,ms-motion.started):{d,index:arc(id,d),pan:0}
d=tile.d
if(motion&&ms-motion.started>=motion.len)finish()
frameWorld(world,id,d,t,!!motion,colors,tile)
$('score').textContent=round(d).toLocaleString('en-US')+' m'
if(preview&&$('preview')){
 if(preview.run)preview.scroll=(preview.scroll||0)+Math.min(.1,t-(preview.last||t))*75
 preview.last=t
 const cv=$('preview'),m=preview.move
 if(m){
  const tile=travelFrame(m,ms-m.started)
  panorama(cv,preview.n,tile.d,t,tile.index,tile.pan,0,preview.scroll||0)
  drawPlayer(cv,preview.n,t,true,colors)
  if(ms-m.started>=m.len)preview.move=null
 }else scene(cv,preview.n,preview.d,t,preview.run,colors,preview.scroll||0)
}
}
requestAnimationFrame(loop)
function lock(b){document.querySelectorAll('#bar button').forEach(x=>x.disabled=b)}
function button(name,fn){let el=document.createElement('button');el.className='primary wide';el.textContent=name;el.onclick=fn;panel.append(el)}
function finish(){if(motion)fadeOut($('jump'));motion=null;$('jump').hidden=true;lock(false);if(s.rows.length===7)return results()
mode('rest');let r=s.rows.at(-1);panel.innerHTML='<h2>'+r.name+'</h2><p>'+(r.tier?label(r.tier)+' · +'+r.points+' m':'No distance this round')+'</p>';button('Next prompt  →',()=>act('start'))}
$('jump').onclick=finish
function results(){
mode('end')
let best=Math.max(...s.rows.map(r=>tiers.indexOf(r.tier)))
panel.innerHTML='<h2>Run complete · '+s.total+' m</h2><p>'+(best>=0?'Best answer was '+label(tiers[best]):'No matches today')+'</p>'
button('Share result',async()=>{let text='Anime Krillion #'+(s.day-20807+1)+' · '+s.total+' m\n'+s.rows.map(x=>['⬛','⬜','🟩','🟦','🟪','🟨'][tiers.indexOf(x.tier)+1]).join('');try{await navigator.clipboard.writeText(text);panel.querySelector('button').textContent='Copied!'}catch{dialog('Copy result','<textarea readonly>'+text+'</textarea>')}})
panel.insertAdjacentHTML('beforeend','<div class="row"><span class="mini" id="reset"></span><button class="plain" id="details">View answers</button></div>')
$('details').onclick=recap
if(TEST_REPLAY){
 const share=panel.querySelector('.wide')
 const actions=document.createElement('div')
 actions.id='testActions'
 const replay=document.createElement('button')
 replay.className='primary wide'
 replay.textContent='Play Again'
 replay.onclick=()=>act('replay')
 share.className='plain'
 actions.append(replay,share)
 panel.append(actions)
}
}
// Fade outgoing controls at their last screen coordinates, without delaying input.
function fadeOut(el){
 if(!el||reduce.matches||!el.getClientRects().length)return
 const rect=el.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const ghost=el.cloneNode(true)
 const originals=[el,...el.querySelectorAll('*')]
 ;[ghost,...ghost.querySelectorAll('*')].forEach((node,i)=>{
  const css=getComputedStyle(originals[i])
  for(const key of css)node.style.setProperty(key,css.getPropertyValue(key))
  node.removeAttribute('id')
 })
 ghost.inert=true;ghost.setAttribute('aria-hidden','true')
 Object.assign(ghost.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',right:'auto',bottom:'auto',width:rect.width+'px',height:rect.height+'px',transform:'none',margin:'0',pointerEvents:'none',zIndex:6,animation:'none'})
 document.body.appendChild(ghost)
 ghost.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-9px)'}],{duration:175,easing:'ease-in',fill:'forwards'}).finished.then(()=>ghost.remove())
}
function swapUI(name){
 const old=$('view').dataset.mode
 if(name===old||!$('view').dataset.ready||reduce.matches)return
 Array.from(panel.children).forEach(fadeOut)
 const isMenu=x=>['home','rest','end'].includes(x)
 if(isMenu(old)&&!isMenu(name)){fadeOut($('bar'));fadeOut($('legend'))}
}
function mode(name){
 swapUI(name)
 const view=$('view'),logo=$('logo')
 view.dataset.mode=name
 const done=name==='end'
 const resumed=!view.dataset.ready&&s.rows.length&&!done
 view.dataset.ready='1'
 view.classList.toggle('midrun',s.rows.length>0&&!done)
 logo.className=done?'return':name==='home'||(name==='play'&&!s.rows.length)?'':resumed?'away resume':'away'
 const current=Math.min(7,s.rows.length+(s.deadline||name==='home'?1:0))
 $('counter').textContent=done?'RUN COMPLETE':'PROMPT '+current+' OF 7'
 $('blocks').innerHTML=Array.from({length:7},(_,i)=>{
  let r=s.rows[i]
  return r?'<b style="background:'+(palette[tiers.indexOf(r.tier)]||'#59617c')+'"></b>':'<b class="'+(i===current-1?'current':'')+'"></b>'
 }).join('')
}
function recap(){
 dialog('Your answers',s.rows.map(r=>'<div class="result"><small>'+r.prompt+'</small><b>+'+r.points+' m</b>'+r.name+' '+label(r.tier)+'</div>').join('')+'<button class="plain" id="report">Report a missing answer</button>')
$('report').onclick=()=>{dialog('Missing answer','<select id="q">'+s.rows.map(x=>'<option>'+x.prompt+'</option>').join('')+'</select><input placeholder="Missing answer" maxlength="100" id="missing"><button id="copy">Copy report</button><textarea id="reporttext" readonly></textarea>');$('copy').onclick=()=>{$('reporttext').value=[new Date(s.day*86400000).toISOString().slice(0,10),$('q').value,$('missing').value].join(' · ');$('reporttext').select();navigator.clipboard?.writeText($('reporttext').value)}}}
function render(r,delta){
lock(!!s.deadline)
$('date').textContent=new Date(s.day*86400000).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).toUpperCase()
if(delta&&!s.deadline){
let x=s.rows.at(-1)
if(x.points&&!matchMedia('(prefers-reduced-motion: reduce)').matches){mode('run');lock(true);motion={...travelPlan(id,s.total-x.points,s.total),started:performance.now()};$('jump').hidden=false;panel.innerHTML='<h2>'+label(x.tier)+' · +'+x.points+' m</h2><p>'+x.name+'</p>';beep(700);setTimeout(()=>beep(900),125);return}}
if(!s.deadline){
if(s.rows.length)return finish()
mode('home');panel.innerHTML='<h2>How niche is your anime knowledge?</h2><p>7 prompts. 25 seconds each. Rarer answers take you farther.</p>'
button('Start daily run  ▶',()=>act('start'));return}
mode('play');if(!$('answer')||$('prompt').textContent!==r.prompt){
panel.innerHTML='<div class="mini">PROMPT '+(s.rows.length+1)+' OF 7</div><h2 id="prompt"></h2><form class="row"><span id="clock">25</span><input id="answer" aria-label="Your answer" autocomplete="off" placeholder="Type an answer…" maxlength="100" required><button class="primary" aria-label="Submit">RUN ➜</button><button class="plain" type="button" id="skip">Skip</button></form><div id="timebar"></div><div id="note"></div>'
$('prompt').textContent=r.prompt;$('skip').onclick=()=>act('skip')
panel.querySelector('form').onsubmit=e=>{e.preventDefault();act('answer',$('answer').value)}
$('answer').oninput=()=>{fadeOut($('note'));$('note').textContent=''};$('answer').focus({preventScroll:true})}
if($('note').textContent)fadeOut($('note'))
$('note').textContent=r.msg
if(r.suggest){$('note').innerHTML='Did you mean <button id="yes">'+r.suggest+'</button> <button class="plain" id="no">Keep editing</button>';$('yes').onclick=()=>act('answer',r.suggest);$('no').onclick=()=>{fadeOut($('note'));$('note').textContent='';$('answer').focus({preventScroll:true})}}
}
async function act(action,input){
if(busy||motion)return;busy=true
let cmd={action,input,day:s?.day,index:s?.rows.length}
try{
let r
if(window.BANK){
let update=()=>{let a=play(window.BANK,JSON.parse(localStorage.akrun||'null'),cmd);localStorage.akrun=JSON.stringify(a.state);return a}
r=navigator.locks?await navigator.locks.request('akr',update):update()
}else{let resp=await fetch('/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cmd)});if(!resp.ok)throw Error();r=await resp.json()}
let delta=s&&r.state.rows.length>s.rows.length
s=r.state;offsetTime=r.now-Date.now();lastDay=floor(r.now/86400000);render(r,delta)
}catch(e){console.error(e);panel.innerHTML='<p>Couldn’t sync the run.</p>';button('Reconnect',()=>act('sync'));s=null}
finally{busy=false}}
setInterval(()=>{if(!s)return;let now=Date.now()+offsetTime,rem=s.deadline-now
if($('clock')){$('clock').textContent=Math.max(0,Math.ceil(rem/1000));$('timebar').style.transform='scaleX('+Math.max(0,rem/25000)+')'}
if($('reset'))$('reset').textContent='Next run in '+new Date(86400000-now%86400000).toISOString().slice(11,19)
if(s.deadline&&rem<=0||floor(now/86400000)!==lastDay||s.day!==lastDay&&now%86400000>=900000)act('sync')},150)
addEventListener('storage',e=>{if(e.key==='akrun')act('sync')})
act('sync')
