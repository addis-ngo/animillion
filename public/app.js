const $=id=>document.getElementById(id),world=$('world'),pop=$('pop'),panel=$('panel')
const names=[,'Ichigo','Deku'],series=[,'Bleach','My Hero Academia'],palette=['#b9bacc','#69d8ff','#ff5b6e','#bf84ff','#ffcb39']

let id=localStorage.runner==='2'?2:1,colors=null,sound=localStorage.mute!=='1',audio,s,offsetTime=0,busy=false,motion=null,preview=null,lastDay,bubbleState=null
function runnerMetrics(){
 const land=$('land'),deck=$('deck')
 if(!land||!deck)return null
 const width=land.clientWidth,height=land.clientHeight
 if(!width||!height)return null
 const w=Math.max(300,round(174*width/Math.max(1,height))),scale=width/w
 const sky=Math.max(0,round(height/scale)-174)
 return {width,height,rx:round(w*.14)*scale,headY:(sky+(id===2?90:85))*scale,scale}
}
function buildPixelOval(el,color){
 const txt=el.querySelector('.bub-txt')
 if(!txt)return
 const px=3,tw=Math.max(24,txt.offsetWidth),th=Math.max(12,txt.offsetHeight)
 let rx=Math.ceil((tw*.62)/px)+3
 const ry=Math.ceil((th*.82)/px)+3
 if(rx<ry+4)rx=ry+4
 const tailH=5
 const W=(rx*2+1)*px,H=(ry*2+1+tailH)*px,cx=rx,cy=ry
 const ns='http://www.w3.org/2000/svg'
 let svg=el.querySelector('svg.bub-svg')
 if(!svg){
  svg=document.createElementNS(ns,'svg')
  svg.setAttribute('class','bub-svg')
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('shape-rendering','crispEdges')
  el.prepend(svg)
 }
 svg.setAttribute('width',W);svg.setAttribute('height',H)
 svg.setAttribute('viewBox','0 0 '+W+' '+H)
 svg.style.left=Math.round((el.offsetWidth-W)/2)+'px'
 svg.style.top=Math.round((el.offsetHeight-(ry*2+1)*px)/2)+'px'
 svg.textContent=''
 const r=(x,y,w,h,fill)=>{
  const e=document.createElementNS(ns,'rect')
  e.setAttribute('x',x*px);e.setAttribute('y',y*px);e.setAttribute('width',w*px);e.setAttribute('height',h*px);e.setAttribute('fill',fill)
  svg.append(e)
 }
 // Outer dark pixel ellipse silhouette.
 for(let y=-ry;y<=ry;y++){
  const hw=Math.round(rx*Math.sqrt(Math.max(0,1-(y/(ry+.32))**2)))
  if(hw>=0)r(cx-hw,cy+y,hw*2+1,1,'#13152f')
 }
 // Tail outer dark pixels stepping down-left from the bottom-left curve of the oval.
 const tx=Math.max(3,cx-Math.round(rx*.42))
 r(tx-1,cy+ry-1,5,2,'#13152f')
 r(tx-2,cy+ry+1,4,2,'#13152f')
 r(tx-3,cy+ry+3,3,1,'#13152f')
 r(tx-4,cy+ry+4,2,1,'#13152f')
 // Inner rarity-colored pixel ellipse fill.
 for(let y=-(ry-1);y<=ry-1;y++){
  const hw=Math.round((rx-1)*Math.sqrt(Math.max(0,1-(y/(ry-.6))**2)))
  if(hw>=0)r(cx-hw,cy+y,hw*2+1,1,color)
 }
 // Subtle white pixel highlight arc near the top-left of the oval for crisp arcade depth.
 const hy=-(ry-2),hhw=Math.max(2,Math.round((rx-2)*Math.sqrt(Math.max(0,1-(hy/(ry-.5))**2))*.45))
 r(cx-hhw,cy+hy,Math.max(3,hhw),1,'rgba(255,255,255,0.42)')
 // Inner rarity-colored tail pixels seamlessly connected to the oval interior (no dividing seam).
 r(tx,cy+ry-2,3,3,color)
 r(tx-1,cy+ry+1,2,2,color)
 r(tx-2,cy+ry+3,1,1,color)
 el.dataset.ovalExt=Math.round(((ry*2+1)*px-el.offsetHeight)/2+tailH*px)
}
function positionBubble(){
 const b=$('bubble'),m=runnerMetrics()
 if(!b||b.hidden||!m)return
 const svg=b.querySelector('svg.bub-svg')
 const fullW=svg?+svg.getAttribute('width'):b.offsetWidth
 const ext=+(b.dataset.ovalExt||28)
 const minLeft=Math.max(20,Math.round(fullW/2)+8)
 const targetX=m.rx+Math.max(30,24*m.scale)
 const bx=Math.min(m.width-minLeft,Math.max(minLeft,targetX))
 b.style.left=bx+'px'
 // Keep the bottom pixel tip of the stepped tail clearly above the runner's hair.
 b.style.top=Math.max(46,m.headY-ext-4)+'px'
}
function say(text,color='#fffef4',ms=0){
 const el=$('bubble');if(!el)return
 const clean=String(text||'').trim();if(!clean)return
 clearTimeout(bubbleState?.timer);clearTimeout(bubbleState?.hideTimer)
 let txt=el.querySelector('.bub-txt')
 if(!txt){txt=document.createElement('span');txt.className='bub-txt';el.append(txt)}
 txt.textContent=clean.length>38?clean.slice(0,37)+'…':clean
 el.style.setProperty('--bub-bg',color||'#fffef4')
 el.className='pop'
 el.hidden=false
 buildPixelOval(el,color||'#fffef4')
 positionBubble()
 if(ms>0){
  const timer=setTimeout(()=>{el.classList.add('fade')},Math.max(400,ms-260))
  const hideTimer=setTimeout(()=>{el.hidden=true;el.className='';bubbleState=null},ms)
  bubbleState={timer,hideTimer}
 }else{
  bubbleState=null
 }
}
function spawnGain(points,tier){
 const host=$('popups'),m=runnerMetrics()
 if(!host||!m||!points)return
 const col=palette[tiers.indexOf(tier)]||'#ffe16a'
 const pts=round(points/10)
 const x=Math.min(m.width-48,Math.max(54,round(m.rx+Math.max(46,38*m.scale))))
 const y=Math.max(54,round(m.headY+10*m.scale))
 const add=(text,cls,delay)=>{
  const el=document.createElement('span')
  el.className='up-pop'+(cls?' '+cls:'')
  el.textContent=text
  el.style.left=x+'px'
  el.style.top=y+'px'
  el.style.setProperty('--pop-col',col)
  el.style.setProperty('--pop-delay',delay+'ms')
  host.append(el)
  setTimeout(()=>el.remove(),2300+delay)
 }
 add('+'+pts,'',0)
 if(tier)add(label(tier).toUpperCase(),'tier',130)
}
function hideBubble(){
 const el=$('bubble');if(!el)return
 clearTimeout(bubbleState?.timer);clearTimeout(bubbleState?.hideTimer)
 el.hidden=true;el.className='';el.style.removeProperty('--bub-bg');bubbleState=null
}

const label=x=>x.charAt(0).toUpperCase()+x.slice(1)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let settingsOpen=false,wasSignedIn=false,acctBound=false
function beep(f){if(!sound||!window.AudioContext)return;audio??=new AudioContext();let a=audio.createOscillator(),g=audio.createGain();a.type='square';a.frequency.value=f;g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);a.connect(g).connect(audio.destination);a.start();a.stop(audio.currentTime+.18)}
function markSettingsBtn(){
 const btn=$('settings');if(!btn)return
 const st=window.AKAccount?.getState?.()
 const dot=btn.querySelector('.acct-dot')
 const signedIn=Boolean(st?.user)
 btn.classList.toggle('signed-in',signedIn)
 if(dot)dot.hidden=!signedIn
}
function renderSettingsContent(){
 const st=window.AKAccount?.getState?.()||{ready:false,available:false,user:null,profile:null,entitlements:{tier:'free',features:[]},runs:[],busy:false,error:'',syncNote:''}
 const tier=String(st.entitlements?.tier||'free').toUpperCase()
 const soundLabel=sound?'ON':'OFF'
 let acctHtml=''
 if(st.user){
  const displayName=esc(st.user.displayName||'Player')
  const email=esc(st.user.email||'')
  const initial=esc((st.user.displayName||st.user.email||'P').charAt(0).toUpperCase())
  const avatar=st.user.photoURL?'<img class="stg-avatar" src="'+esc(st.user.photoURL)+'" alt="" referrerpolicy="no-referrer">':'<span class="stg-avatar stg-initial">'+initial+'</span>'
  const bestScore=Number(st.profile?.bestScore||0).toLocaleString('en-US')
  const bestDist=Number(st.profile?.bestDistance||0).toLocaleString('en-US')
  const totalRuns=Number(st.profile?.totalRuns||0).toLocaleString('en-US')
  const runsHtml=st.runs.length
   ?'<div class="stg-runs">'+st.runs.slice(0,5).map(r=>'<div class="stg-run"><span class="stg-run-day">'+esc(r.dayKey)+' · '+esc(names[r.characterId]||'Runner')+'</span><b>'+Number(r.score||0)+' pts</b><small>'+Number(r.distance||0).toLocaleString('en-US')+' m'+(r.bestAnswer?' · '+esc(r.bestAnswer):'')+'</small></div>').join('')+'</div>'
   :'<p class="stg-empty">Complete a 7-prompt run to save it here.</p>'
  acctHtml='<div class="stg-profile">'+avatar+'<div class="stg-user"><strong>'+displayName+'</strong><small>'+email+'</small></div></div>'
   +'<div class="stg-stats"><div class="stg-stat"><small>BEST SCORE</small><strong>'+bestScore+'</strong></div><div class="stg-stat"><small>BEST DIST</small><strong>'+bestDist+' m</strong></div><div class="stg-stat"><small>RUNS</small><strong>'+totalRuns+'</strong></div></div>'
   +'<div class="stg-subhead">RECENT RUNS</div>'+runsHtml
   +'<button id="stgSignOut" class="stg-btn" '+(st.busy?'disabled':'')+'>'+(st.busy?'Updating…':'Sign out')+'</button>'
 }else{
  acctHtml='<p class="stg-desc">Sign in with your Google email to save your scores, run history, and future upgrades.</p>'
   +'<button id="stgSignIn" class="stg-google" '+(st.busy||!st.ready?'disabled':'')+'>'
   +'<span class="stg-g" aria-hidden="true">G</span>'
   +(st.busy?'Signing in…':(!st.ready?'Loading account…':'Sign in with Google'))
   +'</button>'
 }
 const feedbackHtml=(st.error?'<p class="stg-err" role="alert">'+esc(st.error)+'</p>':'')
  +(st.syncNote?'<p class="stg-note">'+esc(st.syncNote)+'</p>':'')
 const html=''
  +'<section class="stg-section"><div class="stg-label">ACCOUNT</div><div class="stg-card">'+acctHtml+feedbackHtml+'</div></section>'
  +'<section class="stg-section"><div class="stg-label">PREFERENCES</div><div class="stg-card stg-pref"><div><strong>Sound Effects</strong><small>Arcade beeps &amp; transitions</small></div><button id="stgSound" class="stg-toggle '+(sound?'on':'')+'" aria-pressed="'+sound+'">'+soundLabel+'</button></div></section>'
  +'<section class="stg-section"><div class="stg-label">UPGRADES <span class="stg-tier">'+esc(tier)+'</span></div><div class="stg-card stg-upgrade"><span class="stg-lock" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="2" width="8" height="2"/><rect x="3" y="4" width="2" height="3"/><rect x="11" y="4" width="2" height="3"/><rect x="2" y="7" width="12" height="7"/><rect x="7" y="9" width="2" height="3" fill="#0c172c"/></svg></span><div><strong>Upgrades — Coming Soon</strong><small>Future paid features and unlocks will link directly to your signed-in account.</small></div></div></section>'
 dialog('Settings',html)
 settingsOpen=true
 const soundBtn=$('stgSound')
 if(soundBtn)soundBtn.onclick=()=>{sound=!sound;localStorage.mute=sound?'0':'1';beep(600);renderSettingsContent()}
 const inBtn=$('stgSignIn')
 if(inBtn)inBtn.onclick=()=>{window.AKAccount?.signIn?.()}
 const outBtn=$('stgSignOut')
 if(outBtn)outBtn.onclick=()=>{window.AKAccount?.signOut?.()}
}
function openSettings(){
 renderSettingsContent()
 const st=window.AKAccount?.getState?.()
 if(st?.user&&!st.busy)window.AKAccount?.refresh?.()
}
function bindAccount(){
 if(acctBound||!window.AKAccount)return
 acctBound=true
 window.AKAccount.subscribe(st=>{
  markSettingsBtn()
  const signedIn=Boolean(st.user)
  const justSignedIn=signedIn&&!wasSignedIn
  if(st.ready&&!st.busy){
   wasSignedIn=signedIn
   if(justSignedIn&&st.profile&&s?.rows.length===7&&!s.deadline){
    window.AKAccount.recordCompletedRun(s,id)
   }
  }else if(!signedIn){
   wasSignedIn=false
  }
  if(settingsOpen&&pop.open)renderSettingsContent()
 })
 markSettingsBtn()
}
addEventListener('load',bindAccount)
setTimeout(bindAccount,120)
function change(n){id=n===0?2:n===3?1:n;localStorage.runner=id;$('who').textContent=names[id];$('series').textContent=series[id];beep(490);if(s?.rows.length===7)results()}
$('prev').onclick=()=>change(id-1);$('next').onclick=()=>change(id+1)
$('who').textContent=names[id];$('series').textContent=series[id]
function dialog(title,html){settingsOpen=title==='Settings';pop.innerHTML='<div class="spread"><h2>'+title+'</h2><button id="close" aria-label="Close">×</button></div>'+html;$('close').onclick=closePopup;if(!pop.open)pop.showModal()}
pop.onclose=()=>{preview=null;settingsOpen=false}
function closePopup(){
 if(reduce.matches)return pop.close()
 const a=pop.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 10px'}],{duration:145})
 a.onfinish=()=>pop.close()
}
pop.oncancel=e=>{e.preventDefault();closePopup()}
$('settings').onclick=openSettings
$('help').onclick=()=>{
 settingsOpen=false
dialog('How to play','<p>Answer seven anime prompts. You get 25 seconds each. Try another answer as often as you like until one is accepted or time runs out. Confirm suggested spellings before time expires.</p>'+tiers.map((x,i)=>'<div class="result"><b class="tier-pts">+'+meters[i]+' m</b><span class="tier-key"><i class="tier-dot" style="background:'+palette[i]+'"></i>'+label(x)+'</span></div>').join('')+'<p>Rarity is hand-ranked. Each runner travels the same distance through a different story. Switch between rounds. The daily run resets at midnight UTC.</p><p><small>Character art adapted from player-supplied references, including the My Hero Academia Vigilantes Vol. 2 Villain Organization pixel-art sheet (DeviantArt, Plus Ultra).</small></p>')
}
function choose(n=id){
let a=arc(n,s?.total||0)
preview={n,d:+routes[n][a][0],run:false}
dialog('Choose scenario','<div class="dlg-tabs">'+names.map((v,j)=>'<button data-i="'+j+'" class="'+(j===n?'selected':'')+'">'+v+'</button>').join('')+'</div><div class="dlg-frame"><canvas id="preview" width="360" height="174"></canvas><span class="dlg-tag">'+series[n]+'</span></div><div class="dlg-meta"><div class="dlg-field"><small>LANDMARK</small><select aria-label="Explore route" id="arc">'+routes[n].map(([d,title],j)=>'<option '+(a===j?'selected':'')+' value="'+d+'">'+d+' m · '+title+'</option>').join('')+'</select></div><button id="test" class="dlg-toggle">Preview run</button></div><p class="dlg-hint">Preview any landmark here. Your run keeps its actual distance.</p><button class="primary wide" id="use">Use runner</button>')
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
 positionBubble()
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
if($('points'))$('points').textContent=round(d/10).toLocaleString('en-US')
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
function finish(){motion=null;lock(false);if(s.rows.length===7)return results()
mode('rest');panel.innerHTML='';button('Next prompt  →',()=>{hideBubble();act('start')})}
$('shareBtn').onclick=async()=>{
 if(!s||s.rows.length<7)return
 const text='Anime Krillion #'+(s.day-20807+1)+' · '+s.total+' m\n'+s.rows.map(x=>['⬛','⬜','🟦','🟥','🟪','🟨'][tiers.indexOf(x.tier)+1]).join('')
 try{
  await navigator.clipboard.writeText(text)
  $('shareBtn').textContent='Copied!'
  setTimeout(()=>{if($('shareBtn'))$('shareBtn').textContent='Share'},1600)
 }catch{dialog('Copy result','<textarea readonly>'+text+'</textarea>')}
}
$('answersBtn').onclick=()=>{if(s?.rows.length)recap()}
function results(){
hideBubble()
mode('end')
panel.innerHTML=''
if(TEST_REPLAY){
 button('Play Again',()=>act('replay'))
}
if(s?.rows.length===7&&!s.deadline){
 window.AKAccount?.recordCompletedRun?.(s,id)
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
 if(isMenu(old)&&!isMenu(name))fadeOut($('bar'))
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
 if($('reset'))$('reset').hidden=!done
 if($('shareBtn'))$('shareBtn').hidden=!done
 if($('answersBtn'))$('answersBtn').hidden=!done
 const current=Math.min(7,s.rows.length+(s.deadline||name==='home'?1:0))
 $('counter').textContent=done?'7 OF 7':'PROMPT '+current+' OF 7'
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
if(delta&&!s.deadline){
let x=s.rows.at(-1)
if(x.name&&x.points){
 const col=palette[tiers.indexOf(x.tier)]||'#fffef4'
 say(x.name+'!',col,0)
 spawnGain(x.points,x.tier)
}else{
 hideBubble()
}
if(x.points&&!matchMedia('(prefers-reduced-motion: reduce)').matches){mode('run');lock(true);motion={...travelPlan(id,s.total-x.points,s.total),started:performance.now()};panel.innerHTML='';beep(700);setTimeout(()=>beep(900),125);return}}
if(!s.deadline){
if(s.rows.length)return finish()
hideBubble()
mode('home');panel.innerHTML='<h2>How niche is your anime knowledge?</h2><p>7 prompts. 25 seconds each. Rarer answers take you farther.</p>'
button('Start daily run  ▶',()=>act('start'));return}
mode('play');if(!$('answer')||$('prompt').textContent!==r.prompt){
panel.innerHTML='<h2 id="prompt"></h2><form class="row"><span id="clock">25</span><input id="answer" aria-label="Your answer" autocomplete="off" placeholder="Type an answer…" maxlength="100" required><button class="primary" aria-label="Submit">RUN ➜</button></form><div id="timebar"></div><div id="note"></div>'
$('prompt').textContent=r.prompt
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
if($('clock')){const frac=Math.max(0,Math.min(1,rem/25000)),sec=Math.max(0,Math.ceil(rem/1000));$('clock').textContent=sec;$('clock').style.setProperty('--clock-deg',(frac*360).toFixed(1)+'deg');$('clock').style.setProperty('--clock-fill',sec<=7?'#ff6591':'#6af0ff');$('timebar').style.transform='scaleX('+frac+')'}
if($('reset'))$('reset').textContent='Next run in '+new Date(86400000-now%86400000).toISOString().slice(11,19)
if(s.deadline&&rem<=0||floor(now/86400000)!==lastDay||s.day!==lastDay&&now%86400000>=900000)act('sync')},60)
addEventListener('storage',e=>{if(e.key==='akrun')act('sync')})
addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.repeat&&!pop.open&&$('view').dataset.mode==='rest'&&!busy&&!motion){
  const btn=panel.querySelector('button.primary')
  if(btn){e.preventDefault();btn.click()}
 }
})
act('sync')
