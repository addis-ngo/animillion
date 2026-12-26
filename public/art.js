const routes=[
,
'0|Agent of the Shinigami,300|Soul Society,700|Arrancar Invasion,1200|Turn Back the Pendulum,1800|Hueco Mundo,2500|Fake Karakura,3300|Final Getsuga,4100|The Lost Agent (Fullbring),5000|Thousand Year Blood War',
'0|Entrance Exams|ua,300|USJ Arc|usj,700|U.A. Sports Festival|sports,1200|Hero Killer Arc|alleys,1800|Kamino Ward|kamino,2500|Shie Hassaikai|villa,3300|Paranormal Liberation Arc|battle,4100|Dark Deku|storm,5000|Final War|fortress'
].map(s=>s.split(',').map(x=>x.split('|')))
const arc=(id,d)=>routes[id].findLastIndex(a=>+a[0]<=d)
const ink='#1c1935',white='#fff8e2',round=Math.round,{sin,cos,abs,floor}=Math
let ctx
let pixelMap=null
function box(x,y,w,h,c){
 if(pixelMap){
  const {cx,cy,X,Y,scale}=pixelMap
  const left=round((x-cx)*scale),top=round((y-cy)*scale)
  w=Math.max(1,round((x+w-cx)*scale)-left);h=Math.max(1,round((y+h-cy)*scale)-top)
  x=X+left;y=Y+top
 }
 ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
function dot(x,y,r,c,h=r){for(let i=-h;i<=h;i++){let a=round(r*Math.sqrt(1-i*i/h/h));box(x-a,y+i,a*2+1,1,c)}}
function line(x,y,X,Y,w,c){let k=Math.max(abs(X-x),abs(Y-y),1);for(let i=0;i<=k;i++)box(x+(X-x)*i/k-w/2,y+(Y-y)*i/k-w/2,w,w,c)}
function limb(x,y,X,Y,w,c){line(x,y,X,Y,w+2,ink);line(x,y,X,Y,w,c)}
// Player-supplied Ichigo pixel-art sprites (idle = sword on back, run = 6-frame animated pixel stride).
const ichigoArt={
 idle:{src:'/assets/aistudio/image_74f1ea62.png',p:15.9,ox:3,oy:7,cols:64,rows:63,isBlack:false,tol:20,centerX:25,frames:null},
 run:{src:'/assets/aistudio/image_5d681625.png',p:13.55,ox:9,oy:8,cols:74,rows:74,isBlack:true,tol:6,centerX:18,frames:null}
}
function ichigoRLE(pixelMap){
 const rows=new Map()
 for(const [key,col] of pixelMap){
  const comma=key.indexOf(','),x=+key.slice(0,comma),y=+key.slice(comma+1)
  if(!rows.has(y))rows.set(y,[])
  rows.get(y).push([x,col])
 }
 const spans=[]
 for(const [y,list] of rows){
  list.sort((a,b)=>a[0]-b[0])
  for(let i=0;i<list.length;){
   const x=list[i][0],col=list[i][1]
   let w=1
   while(i+w<list.length&&list[i+w][0]===x+w&&list[i+w][1]===col)w++
   spans.push([x,y,w,col])
   i+=w
  }
 }
 return spans
}
function ichigoHex(c){return '#'+c.map(v=>Math.max(0,Math.min(255,round(v))).toString(16).padStart(2,'0')).join('')}
function ichigoDarken(c,f){return [c[0]*f,c[1]*f,c[2]*f]}
function ichigoIdleFrames(sp){
 return [0,1,2,3].map(idx=>{
  const breathe=[0,-1,-1,0][idx],wave=[0,0,-1,-1][idx]
  const out=new Map(),put=(x,y,c)=>{if(c)out.set(round(x)+','+round(y),ichigoHex(c))}
  for(let y=39;y<sp.h;y++)for(let x=0;x<sp.w;x++){
   const c=sp.px[y][x];if(!c||(x<=6&&y>=15))continue;put(x,y,c)
  }
  if(breathe<0)for(let x=0;x<sp.w;x++){
   const c=sp.px[39][x];if(!c||x<=6)continue;put(x,38,c)
  }
  for(let y=0;y<39;y++)for(let x=0;x<sp.w;x++){
   const c=sp.px[y][x];if(!c||(x<=6&&y>=15))continue;put(x,y+breathe,c)
  }
  for(let y=15;y<sp.h;y++)for(let x=0;x<=6;x++){
   const c=sp.px[y][x];if(!c)continue;put(x+(y>=27?wave:0),y+breathe,c)
  }
  return ichigoRLE(out)
 })
}
function ichigoRunFrames(sp){
 const isRibbon=(x,y)=>y>=31&&y<=45&&x<=5
 const isBlade=(x,y)=>y>=40&&y<=51&&x>=12+(y-40)*2
 const isFist=(x,y)=>y>=32&&y<=37&&x>=26&&x<=31
 const poses=[[8,-2,27,0],[9,-5,22,0],[16,-2,18,-1],[27,0,8,-2],[22,0,9,-5],[18,-1,16,-2]]
 return [0,1,2,3,4,5].map(idx=>{
  const bob=[0,-2,-3,0,-2,-3][idx],swBob=[0,-1,-2,0,-1,-2][idx],swTip=[0,0,-1,0,-1,0][idx]
  const leanTop=[2,3,2,2,3,2][idx],armDx=[1,0,-1,-1,0,1][idx],phase=idx*Math.PI/3
  const leanAt=y=>y<=17?leanTop:Math.max(0,round(leanTop*(1-(y-17)/22)))
  const bladeDx=leanAt(39)
  const out=new Map(),put=(x,y,c)=>{if(c)out.set(round(x)+','+round(y),ichigoHex(c))}
  const rx0=6+leanAt(32),ry0=31+bob
  for(let i=0;i<15;i++){
   const wave=round(sin(phase-i*.6)*(i<2?0:1.35)),lift=round(-i*.14)
   const x=rx0-i,y=ry0+wave+lift
   if(i===0){put(x,y,[18,17,22]);put(x,y+1,[225,214,158]);put(x,y+2,[18,17,22])}
   else{
    const col=i<11?(i%4===2?[246,239,198]:[232,222,168]):[192,182,134]
    put(x,y,col)
    if(i<12)put(x,y+1,i%3===1?[184,176,128]:[220,210,156])
   }
  }
  const drawLeg=(anchorX,footX,footLift,isRear)=>{
   const shade=isRear?.78:1,hipY=39+bob,footY=54+bob+footLift,len=footY-hipY
   const dark=ichigoDarken([16,15,22],shade),robe=ichigoDarken([28,27,36],shade),fold=ichigoDarken([58,56,66],shade)
   for(let i=0;i<=len;i++){
    const f=i/Math.max(1,len),y=hipY+i,cx=round(anchorX+(footX-anchorX)*f)
    const hw=i>=len-2?3:2+(f>.35?1:0)
    if(i>=len-2)for(let dx=-hw;dx<=hw+1;dx++){
     const c=i===len-1?(dx===-hw||dx===hw+1?dark:dx===0?robe:ichigoDarken([235,232,238],shade)):dark
     put(cx+dx,y,c)
    }else for(let dx=-hw;dx<=hw;dx++)put(cx+dx,y,dx===-hw||dx===hw?dark:dx===-1||dx===1?fold:robe)
   }
  }
  const [rfx,rlift,ffx,flift]=poses[idx]
  if(idx<3){drawLeg(16,rfx,rlift,true);drawLeg(21,ffx,flift,false)}
  else{drawLeg(21,ffx,flift,true);drawLeg(16,rfx,rlift,false)}
  for(let y=38;y<=41;y++)for(let x=13;x<=25;x++){
   const c=sp.px[y][x];if(!c||isBlade(x,y))continue;put(x,y+bob,c)
  }
  for(let y=0;y<=39;y++){
   const lean=leanAt(y)
   for(let x=0;x<sp.w;x++){
    const c=sp.px[y][x];if(!c||isRibbon(x,y)||isFist(x,y))continue;put(x+lean,y+bob,c)
   }
  }
  for(let y=31;y<=38;y++){
   const lean=leanAt(y)
   for(let x=25;x<=32;x++){
    const c=sp.px[y][x];if(!c||!isFist(x,y))continue;put(x+lean+armDx,y+bob,c)
   }
   if(armDx>0&&y>=32&&y<=34)put(26+lean,y+bob,y===32?[190,190,200]:[22,21,26])
  }
  for(const [bx,by,bc] of [[12,39,[20,19,24]],[13,39,[58,56,66]],[14,39,[58,56,66]],[15,39,[20,19,24]]])put(bx+bladeDx,by+swBob,bc)
  for(let y=40;y<=51;y++)for(let x=0;x<sp.w;x++){
   const c=sp.px[y][x];if(!c||!isBlade(x,y))continue
   put(x+bladeDx,y+swBob+(x>28?swTip:0),c)
  }
  return ichigoRLE(out)
 })
}
function loadIchigoSheet(spec,build){
 if(typeof Image==='undefined'||typeof document==='undefined')return
 const img=new Image()
 img.onload=()=>{
  const W=img.naturalWidth||1024,H=img.naturalHeight||1024
  const off=document.createElement('canvas');off.width=W;off.height=H
  const octx=off.getContext('2d',{willReadFrequently:true});octx.drawImage(img,0,0,W,H)
  const data=octx.getImageData(0,0,W,H).data
  const {p,ox,oy,cols,rows,isBlack,tol}=spec
  const sample=(gx,gy)=>{
   const cx=round(ox+(gx+.5)*p),cy=round(oy+(gy+.5)*p),rs=[],gs=[],bs=[]
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const x=Math.max(0,Math.min(W-1,cx+dx)),y=Math.max(0,Math.min(H-1,cy+dy)),i=(y*W+x)*4
    rs.push(data[i]);gs.push(data[i+1]);bs.push(data[i+2])
   }
   rs.sort((a,b)=>a-b);gs.sort((a,b)=>a-b);bs.sort((a,b)=>a-b)
   return [rs[12],gs[12],bs[12]]
  }
  const grid=Array.from({length:rows},(_,gy)=>Array.from({length:cols},(_,gx)=>sample(gx,gy)))
  const isBg=c=>isBlack?(c[0]<=tol&&c[1]<=tol&&c[2]<=tol):(c[0]>=255-tol&&c[1]>=255-tol&&c[2]>=255-tol)
  const bg=Array.from({length:rows},()=>Array(cols).fill(false)),q=[]
  for(let x=0;x<cols;x++)q.push([x,0],[x,rows-1])
  for(let y=0;y<rows;y++)q.push([0,y],[cols-1,y])
  while(q.length){
   const [x,y]=q.pop()
   if(x<0||y<0||x>=cols||y>=rows||bg[y][x]||!isBg(grid[y][x]))continue
   bg[y][x]=true;q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  let minx=cols,maxx=0,miny=rows,maxy=0
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!bg[y][x]){
   if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y
  }
  const w=maxx-minx+1,h=maxy-miny+1
  const px=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>bg[y+miny][x+minx]?null:grid[y+miny][x+minx]))
  spec.h=h;spec.frames=build({w,h,px})
 }
 img.src=spec.src
}
loadIchigoSheet(ichigoArt.idle,ichigoIdleFrames)
loadIchigoSheet(ichigoArt.run,ichigoRunFrames)
function drawIchigoSprite(t,run){
 const spec=run?ichigoArt.run:ichigoArt.idle
 if(!spec.frames)return false
 const idx=run?floor(t*10)%spec.frames.length:floor(t*2.5)%spec.frames.length
 const spans=spec.frames[idx],dx=-spec.centerX,dy=1-spec.h
 for(let i=0;i<spans.length;i++){
  const [x,y,w,c]=spans[i]
  ctx.fillStyle=c;ctx.fillRect(x+dx,y+dy,w,1)
 }
 return true
}
// Player-supplied Paranormal Liberation Arc sprites (Gigantomachia + all 8 League of Villains members).
const plfArt={giant:null,league:null}
function extractSharpSprite(data,W,x0,y0,x1,y1,targetH,bgTol,edgeDarkTrim,flip=false,useAlpha=false,keepDarkOutline=false){
 const bw=x1-x0+1,bh=y1-y0+1,cell=bh/targetH,cols=Math.max(1,round(bw/cell)),rows=targetH
 const grid=Array.from({length:rows},()=>Array(cols))
 const bg=Array.from({length:rows},()=>Array(cols).fill(false))
 for(let gy=0;gy<rows;gy++){
  const sy0=floor(y0+gy*cell),sy1=Math.max(sy0,Math.min(y1,floor(y0+(gy+1)*cell)-1))
  for(let gx=0;gx<cols;gx++){
   const sx0=floor(x0+gx*cell),sx1=Math.max(sx0,Math.min(x1,floor(x0+(gx+1)*cell)-1))
   const bins=new Map();let bgCount=0,total=0
   for(let y=sy0;y<=sy1;y++)for(let x=sx0;x<=sx1;x++){
    const i=(y*W+x)*4,r=data[i],g=data[i+1],b=data[i+2],a=data[i+3];total++
    if(useAlpha?a<128:Math.max(r,g,b)<=bgTol){bgCount++;continue}
    const k=((r>>4)<<8)|((g>>4)<<4)|(b>>4)
    let e=bins.get(k);if(!e){e={n:0,r:0,g:0,b:0};bins.set(k,e)}
    e.n++;e.r+=r;e.g+=g;e.b+=b
   }
   if(bgCount>total*.52)grid[gy][gx]=useAlpha?null:[0,0,0]
   else{
    let best=null;for(const e of bins.values())if(!best||e.n>best.n)best=e
    grid[gy][gx]=best?[round(best.r/best.n),round(best.g/best.n),round(best.b/best.n)]:(useAlpha?null:[0,0,0])
   }
  }
 }
 if(useAlpha){
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!grid[y][x])bg[y][x]=true
 }else{
  const isBg=c=>!c||Math.max(c[0],c[1],c[2])<=bgTol,q=[]
  for(let x=0;x<cols;x++)q.push([x,0],[x,rows-1])
  for(let y=0;y<rows;y++)q.push([0,y],[cols-1,y])
  while(q.length){
   const [x,y]=q.pop()
   if(x<0||y<0||x>=cols||y>=rows||bg[y][x]||!isBg(grid[y][x]))continue
   bg[y][x]=true;q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  if(keepDarkOutline){
   for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++){
    if(!bg[y][x])continue
    const n=(!bg[y-1][x]?1:0)+(!bg[y+1][x]?1:0)+(!bg[y][x-1]?1:0)+(!bg[y][x+1]?1:0)
    if(n>=3){bg[y][x]=false;grid[y][x]=[10,14,12]}
   }
  }
 }
 if(edgeDarkTrim>0){
  const clr=[]
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!bg[y][x]&&grid[y][x]&&Math.max(...grid[y][x])<=edgeDarkTrim){
   if((x>0&&bg[y][x-1])||(x<cols-1&&bg[y][x+1])||(y>0&&bg[y-1][x])||(y<rows-1&&bg[y+1][x]))clr.push([x,y])
  }
  for(const [x,y] of clr)bg[y][x]=true
 }
 let minx=cols,maxx=0,miny=rows,maxy=0
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!bg[y][x]){
  if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y
 }
 const w=maxx-minx+1,h=maxy-miny+1,spans=[]
 for(let y=0;y<h;y++){
  for(let x=0;x<w;){
   const sx=flip?w-1-x:x
   if(bg[y+miny][sx+minx]){x++;continue}
   const col=ichigoHex(grid[y+miny][sx+minx]);let run=1
   while(x+run<w){
    const nsx=flip?w-1-(x+run):x+run
    if(bg[y+miny][nsx+minx]||ichigoHex(grid[y+miny][nsx+minx])!==col)break
    run++
   }
   spans.push([x,y,run,col]);x+=run
  }
 }
 return {w,h,spans}
}
function loadPlfAssets(){
 if(typeof Image==='undefined'||typeof document==='undefined')return
 const load=(src,cb)=>{
  const img=new Image()
  img.onload=()=>{
   const W=img.naturalWidth,H=img.naturalHeight
   const off=document.createElement('canvas');off.width=W;off.height=H
   const octx=off.getContext('2d',{willReadFrequently:true});octx.drawImage(img,0,0,W,H)
   cb(octx.getImageData(0,0,W,H).data,W)
  }
  img.src=src
 }
 load('/assets/aistudio/image_266eb7c8.png',(data,W)=>{
  plfArt.giant=extractSharpSprite(data,W,114,21,545,466,52,10,22,false)
 })
 load('/assets/aistudio/image_84772510.png',(data,W)=>{
  plfArt.league={
   shigaraki:extractSharpSprite(data,W, 140, 42, 345,399,44,4,0,true),
   kurogiri: extractSharpSprite(data,W, 517, 37, 817,397,44,4,0,true),
   dabi:     extractSharpSprite(data,W, 969, 39,1207,399,44,4,0,true),
   toga:     extractSharpSprite(data,W,1414, 53,1619,399,42,4,0,true),
   twice:    extractSharpSprite(data,W, 156,501, 331,827,40,4,0,true),
   compress: extractSharpSprite(data,W, 558,456, 768,827,45,4,0,true),
   spinner:  extractSharpSprite(data,W, 944,489,1190,827,41,4,0,true),
   magne:    extractSharpSprite(data,W,1445,490,1596,827,41,4,0,true)
  }
 })
}
loadPlfAssets()
// Player-supplied sprites for Yhwach, Ulquiorra, Deku, Stain, All Might, and Lady Nagant.
const batch3Art={yhwach:null,ulquiorra:null,aizen:null,dekuIdle:null,dekuRun:null,stain:null,allmight:null,nagant:null,eri:null,overhaul:null,ginjo:null,fktCrowd:null}
function spansToGrid(sp){
 const g=Array.from({length:sp.h},()=>Array(sp.w).fill(null))
 for(let i=0;i<sp.spans.length;i++){
  const [x,y,w,c]=sp.spans[i]
  for(let k=0;k<w;k++)g[y][x+k]=c
 }
 return g
}
function gridToSpans(g){
 const h=g.length,w=g[0].length,spans=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;){
  const col=g[y][x];if(!col){x++;continue}
  let run=1;while(x+run<w&&g[y][x+run]===col)run++
  spans.push([x,y,run,col]);x+=run
 }
 return {w,h,spans}
}
function extractLightBgSprite(data,W,H,targetH,flipX=false){
 const isNearBg=(x,y)=>{
  const i=(y*W+x)*4,r=data[i],g=data[i+1],b=data[i+2],a=data[i+3]
  if(a<128)return true
  return r>=230&&g>=230&&b>=230&&abs(r-g)<=10&&abs(g-b)<=10
 }
 const bg=new Uint8Array(W*H),q=[]
 for(let x=0;x<W;x++)q.push(x,(H-1)*W+x)
 for(let y=0;y<H;y++)q.push(y*W,y*W+W-1)
 while(q.length){
  const idx=q.pop();if(bg[idx])continue
  const x=idx%W,y=(idx/W)|0
  if(!isNearBg(x,y))continue
  bg[idx]=1
  if(x>0)q.push(idx-1);if(x+1<W)q.push(idx+1);if(y>0)q.push(idx-W);if(y+1<H)q.push(idx+W)
 }
 // Trim outer 1-2px neutral anti-aliasing fringe touching transparent background.
 for(let pass=0;pass<2;pass++){
  const kill=[]
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const idx=y*W+x;if(bg[idx]||!(bg[idx-1]||bg[idx+1]||bg[idx-W]||bg[idx+W]))continue
   const i=idx*4,r=data[i],g=data[i+1],b=data[i+2]
   const mn=Math.min(r,g,b),mx=Math.max(r,g,b)
   if(mn>=120&&mx-mn<=20)kill.push(idx)
  }
  for(const idx of kill)bg[idx]=1
 }
 let minx=W,maxx=0,miny=H,maxy=0
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!bg[y*W+x]){
  if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y
 }
 const bw=maxx-minx+1,bh=maxy-miny+1,cell=bh/targetH,cols=Math.max(1,round(bw/cell)),rows=targetH
 const g=Array.from({length:rows},()=>Array(cols).fill(null))
 for(let gy=0;gy<rows;gy++){
  const sy0=floor(miny+gy*cell),sy1=Math.max(sy0,Math.min(maxy,floor(miny+(gy+1)*cell)-1))
  for(let gx=0;gx<cols;gx++){
   const rx=flipX?cols-1-gx:gx
   const sx0=floor(minx+rx*cell),sx1=Math.max(sx0,Math.min(maxx,floor(minx+(rx+1)*cell)-1))
   const bins=new Map();let bgCount=0,total=0
   for(let y=sy0;y<=sy1;y++)for(let x=sx0;x<=sx1;x++){
    total++
    if(bg[y*W+x]){bgCount++;continue}
    const i=(y*W+x)*4,r=data[i],gr=data[i+1],b=data[i+2]
    const k=((r>>4)<<8)|((gr>>4)<<4)|(b>>4)
    let e=bins.get(k);if(!e){e={n:0,r:0,g:0,b:0};bins.set(k,e)}
    e.n++;e.r+=r;e.g+=gr;e.b+=b
   }
   if(bgCount>total*.52)continue
   let best=null;for(const e of bins.values())if(!best||e.n>best.n)best=e
   if(best)g[gy][gx]=ichigoHex([best.r/best.n,best.g/best.n,best.b/best.n])
  }
 }
 return gridToSpans(g)
}
function buildDekuSprites(raw){
 const g=spansToGrid(raw),W=g[0].length,H=g.length
 // Keep the crisp white sole line visible on the front (right) sneaker above the bottom outline.
 if(H===52&&W>=26){
  for(let x=20;x<=25&&x<W;x++)g[H-2][x]='#f5f5f7'
 }
 const idle=gridToSpans(g)
 // Build crisp 6-frame animated pixel run cycle reusing the exact right-facing upper body + sneakers.
 const OUT='#000000',PNT='#1eab60',PSH='#000000',RED='#f60000',RSH='#a80000',WHT='#f5f5f7',CUF='#a8a8a8'
 const waist=33,bobs=[0,-1,-2,0,-1,-2]
 const poses=[
  [[13,44],[ 6,49],true, [21,44],[26,54],false],
  [[16,45],[11,51],true, [19,45],[17,54],false],
  [[10,44],[ 4,47],true, [24,43],[30,50],false],
  [[21,44],[26,54],false,[13,44],[ 6,49],true ],
  [[19,45],[17,54],false,[16,45],[11,51],true ],
  [[24,43],[30,50],false,[10,44],[ 4,47],true ]
 ]
 const run=poses.map(([bk,bf,bl,fk,ff,fl],f)=>{
  const bob=bobs[f],FW=42,FH=56,ox=6,oy=4+bob
  const buf=Array.from({length:FH},()=>Array(FW).fill(null))
  const put=(x,y,c)=>{x=round(x);y=round(y);if(x>=0&&x<FW&&y>=0&&y<FH)buf[y][x]=c}
  const rect=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c)}
  const seg=(x0,y0,x1,y1,thick,c)=>{
   const dx=x1-x0,dy=y1-y0,n=Math.max(1,Math.ceil(Math.max(abs(dx),abs(dy))*2)),r=floor(thick/2)
   for(let i=0;i<=n;i++){
    const k=i/n,x=round(x0+dx*k),y=round(y0+dy*k)
    for(let yy=-r;yy<=thick-1-r;yy++)for(let xx=-r;xx<=thick-1-r;xx++)put(x+xx,y+yy,c)
   }
  }
  const drawLeg=(hx,hy,kx,ky,fx,fy,front,lift)=>{
   const col=front?PNT:PSH,syEnd=fy-2
   seg(hx,hy,kx,ky,6,OUT);seg(kx,ky,fx,syEnd,5,OUT)
   seg(hx,hy,kx,ky,4,col);seg(kx,ky,fx,syEnd,3,col)
   const sx=round(fx-3),sy=round(fy-4)
   if(lift){
    rect(sx-1,sy-1,8,7,OUT);rect(sx,sy,6,4,front?RED:RSH)
    rect(sx+1,sy,3,2,CUF);rect(sx,sy+4,6,1,front?WHT:CUF)
   }else{
    rect(sx-1,sy-1,10,6,OUT);rect(sx,sy,8,3,front?RED:RSH)
    rect(sx+2,sy,3,2,CUF);rect(sx,sy+3,8,1,front?WHT:CUF)
   }
  }
  drawLeg(ox+11,oy+waist,ox+bk[0],bk[1],ox+bf[0],bf[1],false,bl)
  drawLeg(ox+13,oy+waist,ox+fk[0],fk[1],ox+ff[0],ff[1],true,fl)
  rect(ox+7,oy+waist,11,2,OUT);rect(ox+8,oy+waist,9,1,PNT)
  for(let y=0;y<=waist;y++){
   const lean=y<23?1:0
   for(let x=0;x<W;x++){const c=g[y][x];if(c)put(ox+x+lean,oy+y,c)}
  }
  return gridToSpans(buf)
 })
 return {idle,run}
}
function loadBatch3Assets(){
 if(typeof Image==='undefined'||typeof document==='undefined')return
 const load=(src,cb)=>{
  const img=new Image()
  img.onload=()=>{
   const W=img.naturalWidth,H=img.naturalHeight
   const off=document.createElement('canvas');off.width=W;off.height=H
   const octx=off.getContext('2d',{willReadFrequently:true});octx.drawImage(img,0,0,W,H)
   cb(octx.getImageData(0,0,W,H).data,W,H)
  }
  img.src=src
 }
 load('/assets/aistudio/image_b4ab4217.png',(data,W)=>{
  batch3Art.yhwach=extractSharpSprite(data,W,182,89,1136,956,72,0,0,false,true,false)
 })
 load('/assets/aistudio/image_70896f92.png',(data,W,H)=>{
  const deku=buildDekuSprites(extractLightBgSprite(data,W,H,52,true))
  batch3Art.dekuIdle=deku.idle
  batch3Art.dekuRun=deku.run
 })
 load('/assets/aistudio/image_6a14dc14.png',(data,W)=>{
  batch3Art.ulquiorra=extractSharpSprite(data,W,294, 51, 470,416,48,1,0,false,false,false)
  batch3Art.stain=extractSharpSprite(data,W,934, 39,1364,423,52,1,0,false,false,false)
  batch3Art.allmight=extractSharpSprite(data,W,387,477, 644,936,74,1,0,false,false,false)
  const rawNagant=extractSharpSprite(data,W,759,510,1148,943,56,1,0,false,false,false)
  // Flip only Lady Nagant's head (rows 0..13) horizontally so she looks left down her rifle at Deku.
  const ng=spansToGrid(rawNagant),hTop=0,hBot=13,hL=18,hR=Math.min(ng[0].length-1,41)
  for(let y=hTop;y<=hBot;y++){
   const row=ng[y].slice(hL,hR+1).reverse()
   for(let x=hL;x<=hR;x++)ng[y][x]=row[x-hL]
  }
  batch3Art.nagant=gridToSpans(ng)
 })
 load('/assets/aistudio/image_165eee22.png',(data,W)=>{
  batch3Art.eri=extractSharpSprite(data,W,59,305,399,997,38,0,0,false,true,false)
  batch3Art.overhaul=extractSharpSprite(data,W,478,28,1464,997,68,0,0,false,true,false)
 })
 load('/assets/aistudio/image_8f6565ba.png',(data,W)=>{
  batch3Art.aizen=extractSharpSprite(data,W,98,133,1157,1083,74,4,0,false,false,false)
 })
 load('/assets/aistudio/image_3611ec40.png',(data,W)=>{
  batch3Art.ginjo=extractSharpSprite(data,W,372,189,958,1083,52,0,0,false,true,false)
 })
 load('/assets/aistudio/image_d423fb7d.png',(data,W,H)=>{
  batch3Art.fktCrowd=extractFktCrowd(data,W,H)
 })
}
function extractFktCrowd(data,W,H){
 const isW=(x,y)=>{const i=(y*W+x)*4;return data[i]>=244&&data[i+1]>=244&&data[i+2]>=244}
 const vis=new Uint8Array(W*H),cid=new Int32Array(W*H).fill(-1),comps=[]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const idx=y*W+x;if(vis[idx]||isW(x,y))continue
  const id=comps.length;let minx=x,maxx=x,miny=y,maxy=y,area=0
  const q=[[x,y]];vis[idx]=1;cid[idx]=id
  while(q.length){
   const [cx,cy]=q.pop();area++
   if(cx<minx)minx=cx;if(cx>maxx)maxx=cx;if(cy<miny)miny=cy;if(cy>maxy)maxy=cy
   if(cx+1<W){const ni=cy*W+cx+1;if(!vis[ni]&&!isW(cx+1,cy)){vis[ni]=1;cid[ni]=id;q.push([cx+1,cy])}}
   if(cx>0){const ni=cy*W+cx-1;if(!vis[ni]&&!isW(cx-1,cy)){vis[ni]=1;cid[ni]=id;q.push([cx-1,cy])}}
   if(cy+1<H){const ni=(cy+1)*W+cx;if(!vis[ni]&&!isW(cx,cy+1)){vis[ni]=1;cid[ni]=id;q.push([cx,cy+1])}}
   if(cy>0){const ni=(cy-1)*W+cx;if(!vis[ni]&&!isW(cx,cy-1)){vis[ni]=1;cid[ni]=id;q.push([cx,cy-1])}}
  }
  if(area>40)comps.push({id,minx,miny,maxx,maxy,area})
 }
 const large=comps.filter(c=>c.area>=200),small=comps.filter(c=>c.area<200),alias={}
 for(const s of small){
  const sx=(s.minx+s.maxx)/2,sy=(s.miny+s.maxy)/2;let best=null,bd=1e9
  for(const l of large){
   const d=Math.hypot((l.minx+l.maxx)/2-sx,(l.miny+l.maxy)/2-sy)
   if(d<bd){bd=d;best=l}
  }
  if(best){
   alias[s.id]=best.id
   best.minx=Math.min(best.minx,s.minx);best.maxx=Math.max(best.maxx,s.maxx)
   best.miny=Math.min(best.miny,s.miny);best.maxy=Math.max(best.maxy,s.maxy)
  }
 }
 large.sort((a,b)=>floor(a.miny/90)-floor(b.miny/90)||a.minx-b.minx)
 // Build crisp native 2x2-downsampled sprites with exterior white flood-fill (keeps white haori coats solid).
 return large.map(c=>{
  const cw=c.maxx-c.minx+1,ch=c.maxy-c.miny+1,nw=Math.ceil(cw/2),nh=Math.ceil(ch/2)
  const grid=Array.from({length:nh},()=>Array(nw).fill(null))
  const bg=Array.from({length:nh},()=>Array(nw).fill(false))
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
   let r=0,g=0,b=0,n=0
   for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
    const sy=c.miny+y*2+dy,sx=c.minx+x*2+dx
    if(sy>c.maxy||sx>c.maxx)continue
    const k=cid[sy*W+sx]
    if(k===c.id||alias[k]===c.id){const i=(sy*W+sx)*4;r+=data[i];g+=data[i+1];b+=data[i+2];n++}
   }
   if(n)grid[y][x]=ichigoHex([round(r/n),round(g/n),round(b/n)])
  }
  const q=[]
  for(let x=0;x<nw;x++)q.push([x,0],[x,nh-1])
  for(let y=0;y<nh;y++)q.push([0,y],[nw-1,y])
  while(q.length){
   const [x,y]=q.pop()
   if(x<0||y<0||x>=nw||y>=nh||bg[y][x]||grid[y][x])continue
   bg[y][x]=true;q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  const spans=[]
  for(let y=0;y<nh;y++)for(let x=0;x<nw;){
   if(bg[y][x]){x++;continue}
   const col=grid[y][x]||'#f4f6fb';let run=1
   while(x+run<nw&&!bg[y][x+run]&&(grid[y][x+run]||'#f4f6fb')===col)run++
   spans.push([x,y,run,col]);x+=run
  }
  return {w:nw,h:nh,spans}
 })
}
function drawFktUnit(sp,cx,foot,sc,flipX){
 if(!sp)return
 const dw=Math.max(1,round(sp.w*sc)),dh=Math.max(1,round(sp.h*sc))
 const x0=round(cx-dw/2),y0=round(foot-dh)
 for(let i=0;i<sp.spans.length;i++){
  const [sx,sy,sw,col]=sp.spans[i]
  const px=flipX?sp.w-sx-sw:sx
  const rx=round(px*sc),ry=round(sy*sc),rw=Math.max(1,round((px+sw)*sc)-rx),rh=Math.max(1,round((sy+1)*sc)-ry)
  ctx.fillStyle=col;ctx.fillRect(x0+rx,y0+ry,rw,rh)
 }
}
function drawFktCrowd(W,t,d=2500){
 const list=batch3Art.fktCrowd;if(!list||list.length<35)return
 const wide=W>=420,mid=W>=360
 const sc=wide?.72:mid?.62:.54
 const bossSc=wide?.86:mid?.74:.64
 // Compute exact visible electric poles (shifted crossarm y=77) and tiled house roof ridges (y=98..107) from d.
 const poles=[],roofs=[]
 const pa=d*.42
 for(let j=floor(pa/154)-1;j*154-pa<W;j++){
  const px=round(j*154-pa)
  if(px>=18&&px<=W-14)poles.push({x:px+2,y:77})
 }
 const ha=d*.32
 for(let j=floor(ha/76)-1;j*76-ha<W;j++){
  const hx=round(j*76-ha),idx=((j%97)+97)%97,hy=114+idx*13%10-16
  if(hx+32>=16&&hx+32<=W-16)roofs.push({x:hx+32,y:hy})
 }
 const allyPoles=poles.filter(p=>p.x<=W*.58)
 const allyRoofs=roofs.filter(r=>r.x<=W*.55)
 // Helper: subtle glowing foothold beneath airborne fighters in the sky.
 const airFoot=(x,y,col='#e8f8ff66',r=7)=>dot(round(x),round(y)+1,round(r*sc)+2,col,2)
 // Helper: crisp close-quarters sword/fist clash spark right at the contact point (NO projectiles).
 const clash=(cx,cy,phase=0,col='#fffef0',alt='#ffe17a')=>{
  const s=sin(t*11+phase)
  if(s<-.15)return
  const r=s>.45?4:2
  box(round(cx)-r,round(cy),r*2+1,1,col)
  box(round(cx),round(cy)-r,1,r*2+1,col)
  box(round(cx)-1,round(cy)-1,1,1,alt);box(round(cx)+1,round(cy)+1,1,1,alt)
 }
 // Subtle physical lunge motion for melee fighters so everyone feels locked in close combat.
 const lunge=(amp,spd,ph)=>round(sin(t*spd+ph)*amp)
 // Three villain duels spread evenly across the open sky (all facing LEFT toward their attackers):
 // Tosen (32) upper-center sky, Gin (33) mid-lower right, Aizen (34) far-right commanding center.
 const tx=round(W*(wide?.58:.53))+lunge(2,4.2,0),ty=round(44+sin(t*2.4)*2)
 const gx=round(W*(wide?.70:.68))+lunge(2,4.8,1.5),gy=round(88+sin(t*2.6+1)*2)
 const ax=round(W*(wide?.90:.89))+lunge(1,3.2,.8),ay=round(66+sin(t*1.9+.4)*2)
 // Subtle spiritual pressure glow immediately behind Aizen (34), Gin (33), and Tosen (32).
 dot(ax,ay-round(18*bossSc),round(20*bossSc),'#a268ff38',round(18*bossSc))
 dot(ax,ay-round(18*bossSc),round(12*bossSc),'#efe6ff44',round(12*bossSc))
 dot(gx,gy-round(16*sc),round(11*sc),'#d8f3ff28',round(10*sc))
 dot(tx,ty-round(16*sc),round(11*sc),'#c98cff26',round(10*sc))
 airFoot(tx,ty,'#d599ff70',8)
 airFoot(gx,gy,'#e8f8ff70',8)
 airFoot(ax,ay,'#cf9cff78',10)
 // Left/mid perches on the actual electric poles & tiled rooftops (4 fighters ready or leaping into the fight).
 const rSlot=(idx,dx,fx,fy)=>{
  const rf=allyRoofs[idx]
  if(rf)return [rf.x+dx,rf.y+2,false]
  return [round(W*fx),round(fy),true]
 }
 const p0=allyPoles[0],p1=allyPoles[1]
 // Soi Fon (16) crouched on left electric pole (or hovering at pole line).
 const sfX=p0?p0.x:round(W*.17),sfY=p0?p0.y+2:round(76+sin(t*2.8)*2)
 if(!p0)airFoot(sfX,sfY,'#9ef7ff66',6);else dot(sfX,sfY+1,round(6*sc),'#18203266',2)
 drawFktUnit(list[16],sfX,sfY,sc,false)
 // Yumichika (10) poised on second electric pole (or hovering between poles).
 const ymX=p1?p1.x:round(W*.34),ymY=p1?p1.y+2:round(74+sin(t*2.5+.7)*2)
 if(!p1)airFoot(ymX,ymY,'#f7c9ff66',6);else dot(ymX,ymY+1,round(6*sc),'#18203266',2)
 drawFktUnit(list[10],ymX,ymY,sc,false)
 // Momo (17) & Ikkaku (9) standing on actual tiled rooftops facing the battle.
 const [moX,moY,moAir]=rSlot(wide?1:0,wide?0:4,.13,104)
 if(moAir)airFoot(moX,moY);else dot(moX,moY+1,round(7*sc),'#18203255',2)
 drawFktUnit(list[17],moX,moY,sc,false)
 const [ikX,ikY,ikAir]=rSlot(wide?2:1,wide?-6:0,.38,104)
 if(ikAir)airFoot(ikX,ikY);else dot(ikX,ikY+1,round(7*sc),'#18203255',2)
 drawFktUnit(list[9],ikX,ikY,sc,false)
 // Close-quarters sky melee vs TOSEN (32): Komamura (21) & Hisagi (19).
 const koX=tx-round(wide?27:22)+lunge(3,4.2,1.2),koY=round(46+sin(t*2.1+.3)*2)
 const hiX=tx-round(wide?18:15)+lunge(2,5.0,2.4),hiY=round(66+sin(t*2.7+1.1)*2)
 airFoot(koX,koY,'#f7e8cc77',9);airFoot(hiX,hiY,'#e8f8ff66',7)
 drawFktUnit(list[21],koX,koY,sc,false)
 drawFktUnit(list[19],hiX,hiY,sc,false)
 // Close-quarters sky melee vs GIN (33): Rangiku (15), Toshiro (14) & Izuru (18).
 const rgX=gx-round(wide?41:32)+lunge(2,3.9,.5),rgY=round(86+sin(t*2.3+.8)*2)
 const tsX=gx-round(wide?21:18)+lunge(3,5.2,1.8),tsY=round(78+sin(t*2.5+.2)*2)
 const izX=gx-round(wide?17:14)+lunge(2,4.4,2.9),izY=round(104+sin(t*2.2+1.6)*2)
 airFoot(rgX,rgY,'#ffe8f266',7);airFoot(tsX,tsY,'#9cf2ff88',7);airFoot(izX,izY,'#e8f8ff66',7)
 drawFktUnit(list[15],rgX,rgY,sc,false)
 drawFktUnit(list[18],izX,izY,sc,false)
 drawFktUnit(list[14],tsX,tsY,sc,false)
 // Close-quarters sky melee vs AIZEN (34): Ukitake (24), Yoruichi (7), Shunsui (25), Yamamoto (26), Urahara (6).
 const ukX=ax-round(wide?52:40)+lunge(2,3.8,1.0),ukY=round(64+sin(t*2.0+.9)*2)
 const yoX=ax-round(wide?42:32)+lunge(3,5.6,.3),yoY=round(40+sin(t*2.9+.4)*2)
 const shX=ax-round(wide?20:17)+lunge(3,5.1,2.0),shY=round(39+sin(t*2.4+1.3)*2)
 const yaX=ax-round(wide?24:19)+lunge(3,4.6,.7),yaY=round(64+sin(t*2.1+1.9)*2)
 const urX=ax-round(wide?24:19)+lunge(2,4.3,2.7),urY=round(94+sin(t*2.3+.6)*2)
 airFoot(ukX,ukY,'#e8f8ff66',7);airFoot(yoX,yoY,'#d8b4ff77',7)
 airFoot(shX,shY,'#ffd8f077',7);airFoot(yaX,yaY,'#ffba5999',8);airFoot(urX,urY,'#a8ffd877',7)
 drawFktUnit(list[24],ukX,ukY,sc,false)
 drawFktUnit(list[7],yoX,yoY,sc,false)
 drawFktUnit(list[25],shX,shY,sc,false)
 drawFktUnit(list[26],yaX,yaY,sc,false)
 drawFktUnit(list[6],urX,urY,sc,false)
 // Draw Tosen (32), Gin (33), and Aizen (34) facing LEFT directly into the physical clashes!
 drawFktUnit(list[32],tx,ty,sc,true)
 drawFktUnit(list[33],gx,gy,sc,true)
 drawFktUnit(list[34],ax,ay,bossSc,true)
 // Tight physical blade-on-blade clash sparks right where each melee pair meets.
 clash(round((koX+tx)/2),round(ty-16*sc),0,'#fffef0','#ffdf78')
 clash(round((tsX+gx)/2),round(gy-16*sc),1.7,'#f2fcff','#9cf2ff')
 clash(round((shX+ax)/2),round(ay-31*bossSc),2.8,'#fff8e6','#ff9ad5')
 clash(round((yaX+ax)/2),round(ay-18*bossSc),4.1,'#fff9e0','#ffb347')
 clash(round((urX+ax)/2),round(ay-4*bossSc),5.2,'#eafff8','#88ffcf')
}
loadBatch3Assets()
function drawDekuSprite(t,run){
 const sp=run?batch3Art.dekuRun&&batch3Art.dekuRun[floor(t*12)%batch3Art.dekuRun.length]:batch3Art.dekuIdle
 if(!sp)return false
 if(run){
  drawPlfSprite(sp,1,1,1,false)
  return true
 }
 // Idle pose with gentle 1px breathing bob on upper body above the waist.
 const lift=sin(t*2.8)<0?-1:0,x0=round(-sp.w/2),y0=round(-sp.h)
 for(let i=0;i<sp.spans.length;i++){
  const [x,y,w,c]=sp.spans[i],dy=y<33?lift:0
  ctx.fillStyle=c;ctx.fillRect(x0+x,y0+y+dy,w,1)
  if(lift&&y===33)ctx.fillRect(x0+x,y0+y-1,w,1)
 }
 return true
}
function drawPlfSprite(sp,cx,foot,scale=1,flipX=false){
 const x0=round(cx-sp.w*scale/2),y0=round(foot-sp.h*scale),spans=sp.spans
 for(let i=0;i<spans.length;i++){
  const [x,y,w,c]=spans[i]
  const rx=flipX?sp.w-x-w:x
  ctx.fillStyle=c;ctx.fillRect(x0+rx*scale,y0+y*scale,w*scale,scale)
 }
}
// Shared hit timing so Gigantomachia recoils right as the League strikes land.
function plfGiantPos(c,t){
 const hitA=Math.max(0,sin(t*4.2-.8))>.9?1:0
 const hitB=Math.max(0,sin(t*3.1+.6))>.9?1:0
 const recoil=hitA*-2+hitB*2
 const stomp=round((1-cos(t*2.1))*1.5)
 return {x:c+24+recoil,foot:128+stomp,hit:hitA||hitB}
}
function drawPlfGiant(c,t){
 if(!plfArt.giant)return false
 const g=plfGiantPos(c,t)
 dot(g.x,129,44,'#10231b66',4)
 drawPlfSprite(plfArt.giant,g.x,g.foot,2,false)
 // Brief impact spark flash & ground shockwave when attacks connect.
 if(g.hit){
  const fx=g.x-8+round(sin(t*23)*8),fy=g.foot-48+round(cos(t*19)*10)
  for(let k=0;k<6;k++){const a=k*1.047+t*5;line(fx,fy,fx+cos(a)*8,fy+sin(a)*8,1,'#fff7b8')}
  dot(fx,fy,3,'#ffffff',3)
 }
 const shock=(t*1.15)%1
 if(shock<.45){
  const r=round(22+shock*55)
  box(g.x-r,129,r*2,2,shock<.2?'#f4d9a699':'#8d9e7055')
  for(let i=0;i<5;i++){
   const px=g.x-28+i*14+round((i-2)*shock*20),py=127-round(sin(shock/.45*Math.PI)*(6+(i%2)*6))
   box(px,py,3,2,'#b8906e')
  }
 }
 return true
}
function drawPlfLeague(c,t){
 const L=plfArt.league
 if(!L)return false
 const g=plfGiantPos(c,t),tx=g.x,ty=g.foot-52
 const spark=(x,y,r,c1,c2='#ffffff')=>{
  box(x-r,y,r*2+1,1,c1);box(x,y-r,1,r*2+1,c1)
  dot(x,y,Math.max(1,round(r*.38)),c2)
 }
 const slashArc=(x,y,dir,p,c1,c2)=>{
  for(let i=0;i<11;i++){
   const a=-1.1+i*.22+p*.4,sx=x+round(cos(a)*11*dir),sy=y+round(sin(a)*11)
   box(sx,sy,i>3&&i<8?2:1,2,i>2&&i<9?c2:c1)
  }
 }
 const portal=(px,py,r,spin)=>{
  dot(px,py,r+2,'#340e59aa',round((r+2)*1.3))
  dot(px,py,r,'#120624',round(r*1.3))
  for(let i=0;i<8;i++){
   const a=spin+i*.785,ox=px+round(cos(a)*(r+1)),oy=py+round(sin(a)*(r+1)*1.25)
   box(ox,oy,2,2,i%2?'#a94eff':'#f8d84c')
  }
 }
 // 1. Mr. Compress (mid-left): arcing glossy cyan marbles into Gigantomachia's chest.
 {
  const cx=c-68,cf=118+(sin(t*3.2)>.5?-1:0)
  dot(cx,cf,10,'#0d1e1766',2)
  drawPlfSprite(L.compress,cx,cf,1,true)
  for(let i=0;i<2;i++){
   const p=(t*1.45+i*.5)%1
   if(p<.8){
    const u=p/.8,mx=round(cx+11+(tx-16-cx-11)*u),my=round(cf-24+(ty-18-cf+24)*u-sin(u*Math.PI)*22)
    dot(mx,my,3,'#2ea8ff',3);dot(mx-1,my-1,1,'#ffffff',1)
   }else{
    const u=(p-.8)/.2
    spark(tx-16,ty-18,round(2+u*6),'#62e4ff','#ffffff')
   }
  }
 }
 // 3. Spinner (upper-mid-left): leaping right into Gigantomachia's face/shoulder with sword arcs.
 {
  const p=(t*1.35)%1,lunge=sin(p*Math.PI)
  const sx=round(c-34+lunge*24),sf=round(108-lunge*24)
  if(lunge>.35)for(let k=1;k<=3;k++)box(sx-k*6,sf-20+k*2,4,2,'#c92943')
  drawPlfSprite(L.spinner,sx,sf,1,true)
  if(lunge>.5){
   slashArc(sx+13,sf-21,1,lunge,'#9ea9bd','#ffffff')
   spark(sx+22,sf-19,3,'#ffdf68')
  }
 }
 // 4. Toga (upper-right): acrobatic dive from the right slashing into Gigantomachia's back/head.
 {
  const p=(t*1.65+.45)%1,arc=sin(p*Math.PI)
  const lx=round(c+84-arc*26),ly=round(104-arc*28)
  drawPlfSprite(L.toga,lx,ly,1,false)
  if(arc>.45){
   slashArc(lx-12,ly-16,-1,p*3,'#ff5e8a','#ffffff')
   spark(lx-18,ly-14,3,'#ff7fa3','#ffffff')
  }
 }
 // 5. Dabi (front-left, flame hand already points RIGHT without double-flip!): roaring Cremation stream!
 {
  const dx=c-58,df=140+(sin(t*4)>.5?-1:0)
  dot(dx,df,11,'#0d1e1766',2)
  const fx0=dx+11,fy0=df-24,fx1=tx-8,fy1=ty+6
  const n=12
  for(let i=0;i<=n;i++){
   const u=i/n,bx=round(fx0+(fx1-fx0)*u),by=round(fy0+(fy1-fy0)*u+sin(t*14+i*.9)*(1.5+u*3.5))
   const r=round(2+u*4+(sin(t*17+i)>0?1:0))
   dot(bx,by,r,'#146bff99',round(r*.75))
   dot(bx,by,Math.max(1,r-1),'#35c6ff',Math.max(1,r-2))
   if(i%2===0)dot(bx,by,Math.max(1,r-3),'#e6ffff',1)
  }
  drawPlfSprite(L.dabi,dx,df,1,false)
  for(let k=0;k<4;k++){
   const age=(t*2.6+k*.25)%1,ex=round(fx1-4+sin(t*11+k*3)*10),ey=round(fy1-4-age*18)
   ctx.fillStyle=age<.45?'#a8ffff':'#2290ff'
   ctx.fillRect(ex,ey,age<.5?2:1,2)
  }
 }
 // 7. Shigaraki (front-center): lunging right underneath the flame stream into Gigantomachia's leg.
 {
  const p=(t*1.15+.2)%1,dash=sin(p*Math.PI)
  const sx=round(c-26+dash*24),sf=round(140-Math.pow(dash,2)*8)
  dot(sx,141,11,'#0d1e1766',2)
  if(dash>.4)for(let k=1;k<=3;k++)box(sx-k*6,sf-18+(k%2)*6,4,2,'#c4dce888')
  drawPlfSprite(L.shigaraki,sx,sf,1,true)
  if(dash>.68){
   const hx=sx+14,hy=sf-22
   for(let k=0;k<5;k++){
    const a=-.9+k*.45
    line(hx,hy,hx+cos(a)*(8+dash*10),hy+sin(a)*(8+dash*10),1,k%2?'#d6284c':'#e8eef2')
   }
   spark(hx+4,hy,4,'#ff4a6e','#fff4d6')
  }
 }
 // 8. Twice (front-right): lunging left into Gigantomachia's leg/back with a Double echo trail.
 {
  const p=(t*1.55+.7)%1,dash=sin(p*Math.PI)
  const wx=round(c+78-dash*22),wf=round(140-dash*20)
  dot(wx,141,9,'#0d1e1766',2)
  if(dash>.35){
   ctx.globalAlpha=.42
   drawPlfSprite(L.twice,wx+10,wf+4,1,true)
   ctx.globalAlpha=1
  }
  drawPlfSprite(L.twice,wx,wf,1,true)
  if(dash>.55){
   slashArc(wx-11,wf-20,-1,p*4,'#60d8ff','#ffffff')
   spark(wx-18,wf-18,3,'#fff8e2','#ffffff')
  }
 }
 return true
}
function runner(canvas,id,x,y,t,run,colors){
if((id===2&&colors&&colors.hdDeku)||(id===1&&colors&&colors.hdIchigo))return
ctx=canvas.getContext('2d');ctx.save();ctx.translate(round(x),round(y))
if(id===1&&drawIchigoSprite(t,run)){ctx.restore();return}
if(id===2&&drawDekuSprite(t,run)){ctx.restore();return}
let b=id===1,m=id===2,p=t*(run?11:3),a=run?sin(p):.38,h=run?round(abs(cos(p))*3):0,
u=run?4:0,v=-21-h+(run?0:round(sin(p))),[skin,hair,coat,pants,shoe]=b?['#ffcb90','#ff821c','#25233a','#272339','#faf4d2']:['#ffd29d','#099d6e','#acbbbf','#05875f','#f02a35']
function leg(s){
let z=(run?a:.57)*s,k=z*6+2,Y=-10-h+abs(z)*2,f=z*(run?13:14),F=-3-(run?Math.max(0,s*cos(p))*9:0)
limb(0,v+5,k,Y,b?9:6,pants);limb(k,Y,f,F,b?7:5,pants)
box(f-3,F-3,10,6,ink);box(f-2,F-2,8,4,shoe);box(f-2,F+1,8,1,white);box(f+1,F-2,2,1,white)
}
leg(-1);leg(1)
if(b)for(let i=1;i<27;i++)box(-4-i,v+3-i*.26+sin(i*.28-p*.6)*2,2,3,white)
function arm(s){
let l=run?-a*s*9:s*6,e=u+l,E=v-2+abs(l)*.25,j=run?e+4:b?8:m?e+4:e+1,J=run?E-(l>0?7:2):b?v+1:m?E-7:E+5
limb(u,v-8,e,E,5,coat);limb(e,E,j,J,4,coat);dot(j,J,3,ink);dot(j,J,2,skin)
if(b&&s===1){let X=j+29,Y=J-(run?10:21);line(j,J,X,Y,5,ink);line(j,J,X,Y,3,'#bac1db');line(j,J+1,X,Y,2,'white');line(X,Y,X+3,Y-4,2,white);line(j,J,j+5,J-3,3,ink)}
}
arm(-1);limb(0,v+1,u,v-8,11,coat);line(-5,v+3,5,v+3,2,b?white:ink)
line(u-4,v-8,-4,v,2,b?'#474358':m?'#718490':ink)
if(m)line(u+4,v-8,4,v,3,'#ff2531')
if(b)line(u+4,v-10,2,v-5,2,white)
arm(1)
ctx.translate(u+1,v-17)
dot(0,0,9,ink,9);box(-4,-3,13,10,skin);box(-2,7,9,2,skin);box(-6,1,2,4,skin)
box(4,0,4,4,white);box(6,0,2,4,ink);if(t%3.8<.14)box(4,0,4,3,skin)
box(4,-1,4,1,ink);box(6,6,2,1,ink)
if(m)for(let i=0;i<3;i++)box(1+i*2,4+i%2,1,1,'#935453')
let shade=b?'#b63d21':m?'#004938':ink
for(let w=2;w>=0;w-=2){
let c=w?ink:hair
dot(-1,-6,9+w,c,6+w);box(-10-w,-6,6+w,9+w,c)
for(let i=0;i<7;i++){
let X=-9+i*3;line(X,-6,X+(i-3)*1.25,-10-(i%3)*2+abs(i-3),3+w,c)
line(X,-5,X-2,(i>4?-3:1)-(i%3)*2,2+w,c)}
}
line(-10,2,-6,-4,3,shade);line(-7,-8,-2,-11,2,b?'#ffd75b':m?'#49ef9c':'#ffffff55');box(2,-9,3,2,'#ffffff55')
box(2,0,7,6,skin);box(4,0,4,5,white);box(6,1,2,4,ink);box(4,-1,5,1,ink)
if(m){box(6,2,1,2,hair);box(2,4,1,1,ink);box(3,5,1,1,ink)}
if(t%3.8<.14){box(4,0,4,5,skin);box(4,3,4,1,ink)}
if(b){box(-7,19,3,3,'#726c87');box(8,17,4,3,skin)}
ctx.restore()
}
// Draw the hero route in depth order. Major landmarks stay in frame even on mobile.
// Original pixel poses adapted from the player's four reference images.
// Anchors are expressed in screen pixels so thin lines survive at game resolution.
function combatArt(t,flare){
 const cream=white,black='#100f21',steel='#818399',light='#e5e6e4',skin='#f4b884',brown='#ac5e45',red='#db183d',gold='#ffda46',navy='#193979',coal='#343246'
 function head(x,y,r,c){dot(x,y,r+1,black);dot(x,y,r,c)}
 function spike(x,y,X,Y,w,c){
  for(let i=0;i<w;i++)line(x+i-w/2,y,X,Y,1,c)
 }
 function stain(x,y){
  if(batch3Art.stain){
   const sway=round(sin(3*t)*0.7),bob=round(cos(t*2.4)*0.6)
   drawPlfSprite(batch3Art.stain,x+sway,y+26+bob,1,false)
   return
  }
  const sway=sin(3*t),X=x+round(sway),Y=y+round(cos(t*3))
  // Paired swords and loose mask wraps.
  for(let a of [-1,1]){
   line(X+6,Y+8,X+14+a*3,Y-6+a*4,3,black)
   line(X+6,Y+9,X+16+a*3,Y+19-a*3,2,steel)
   for(let j=0;j<16;j++)box(X+a*(5+sin(j*.32+t)*3),Y-j,2,2,'#e1d2a9')
  }
  for(let i=0;i<2;i++)for(let j=0;j<23;j++){
   let v=Y+i*10-2+sin(j*.35-5*t+i)*j*.17
   box(X-j,v,2,3,'#91132d');box(X-j,v,2,1,red)
  }
  limb(x+7,y+17,x+1,y+25,5,coal);limb(x+1,y+25,x+10,y+25,3,steel)
  limb(X+4,Y+9,x+7,y+17,8,coal);limb(x+6,y+17,x-5,y+16,6,coal)
  limb(x-5,y+16,x-7,y+25,4,steel);box(x-11,y+25,7,2,black)
  limb(X+1,Y+7,X-3,Y+12,4,skin);limb(X-3,Y+12,X-6,Y+19,3,coal)
  box(X-8,Y+18,4,2,light);box(X-9,Y+20,4,3,skin)
  profile(X,Y-1,t,black,'#434057',skin,ink,'wild')
  box(X-10,Y-5,20,3,'#91132d');box(X-10,Y-3,17,3,'#c5b58e')
  line(X+2,Y-6,X+14,Y-16,3,'#efe3b7');line(X+14,Y-16,X+11,Y-23,2,'#efe3b7')
  box(X+1,Y-2,4,1,black);box(X-9,Y,4,2,white)
  box(X-8,Y-2,5,1,black);box(X-9,Y+3,11,4,'#91132d');box(X-7,Y+3,6,1,white)
 }
 function victory(c){
  const x=c-19,b=round(sin(t*2)),y=72+b,blue='#0c2148'
  if(batch3Art.allmight){
   box(c-34,119,68,15,coal);box(c-34,119,68,2,steel)
   drawPlfSprite(batch3Art.allmight,c,119+b,1,false)
   return
  }
  box(c-34,119,68,15,coal);box(c-34,119,68,2,steel)
  // Raised fist remains above the head throughout the breathing cycle.
  dot(x,118,27,black,4)
  for(let s of [-1,1]){
   let k=x+s*10,f=x+s*15
   limb(x,91,k,103,8,blue);limb(k,103,f,116,6,black)
   line(k+s*2,103,f+s*2,116,2,gold);line(f,116,f+s*5,117,3,gold)
   box(k-4,102,8,2,red);box(k-3,104,6,1,white)
  }
  limb(x,89,x+2,y,15,blue);dot(x+1,y,15,black,8);dot(x+1,y,14,navy,7)
  for(let s of [-1,1]){
   line(x+s*12,y-3,x,y+4,4,red);line(x+s*12,y-5,x,y+2,2,white)
   line(x+s*8,y+9,x+s*8,88,2,red)
  }
  box(x-9,87,19,4,gold);box(x-2,87,5,4,white)
  limb(x-11,y,x-17,y+10,6,blue);limb(x-17,y+10,x-19,y+20,5,brown);head(x-19,y+21,3,skin)
  limb(x+12,y,x+19,y-16,8,navy);limb(x+19,y-16,x+22,y-33,6,brown)
  line(x+20,y-17,x+23,y-32,2,skin)
  head(x+22,y-36,5,brown);box(x+18,y-40,9,4,skin)
  for(let j=0;j<3;j++)box(x+20+2*j,y-40,1,3,brown)
  // Layered royal-blue suit, chest star, gold bracers and swept hair.
  const royal='#293c9a',trim='#f39226',bright='#ffef83'
  for(let s of [-1,1]){
   line(x+s*4,92,x+s*10,100,4,navy)
   line(x+s*5,93,x+s*9,99,2,royal)
   line(x+s*8,92,x+s*12,96,3,red);line(x+s*7,92,x+s*11,96,2,white)
   line(x+s*10,106,x+s*14,115,5,trim);line(x+s*10,106,x+s*13,114,3,gold)
   line(x+s*13,115,x+s*19,117,2,bright)
   line(x+s*4,y+5,x+s*2,y+14,4,royal)
   line(x+s*8,y+7,x,y+13,2,red)
   line(x+s*12,y-4,x,y+3,5,red);line(x+s*12,y-5,x,y+1,2,white)
   line(x+s*6,y-1,x,y+7,2,white)
  }
  box(x-2,87,5,4,red);box(x-1,88,3,2,white)
  dot(x-11,y,5,royal,4);box(x-14,y-3,6,2,'#4b68bc')
  for(let [a,b,c,d] of [[-17,11,-19,17],[19,-18,22,-29]]){
   line(x+a,y+b,x+c,y+d,7,trim);line(x+a,y+b,x+c,y+d,5,gold)
   line(x+a-1,y+b,x+c-1,y+d,2,bright)
   line(x+a-4,y+b-2,x+a+3,y+b+2,2,red)
  }
  dot(x-1,y-13,10,ink,11);dot(x-1,y-13,9,trim,10)
  dot(x-1,y-12,8,brown,8);dot(x-3,y-13,6,skin,7)
  for(let s of [-1,1]){
   line(x-1+s*3,y-18,x-2+s*11,y-27,4,ink)
   line(x-2+s*11,y-27,x-3+s*12,y-35,2,ink)
   line(x-1+s*3,y-18,x-2+s*11,y-27,3,gold)
   line(x-2+s*11,y-27,x-3+s*12,y-35,1,bright)
   line(x-2+s*4,y-19,x-2+s*10,y-26,1,bright)
  }
  for(let i=0;i<4;i++)line(x+3,y-20+i*2,x+10+i,y-16+i*3,2,i%2?trim:gold)
  line(x-6,y-21,x+3,y-20,3,bright)
  line(x-9,y-16,x-4,y-13,3,black);line(x+4,y-16,x-2,y-13,3,black)
  box(x-8,y-14,2,1,'#89f6ff');box(x,y-14,2,1,'#89f6ff')
  box(x-4,y-12,2,2,brown);box(x-7,y-10,10,4,ink)
  box(x-6,y-10,8,2,'#ffffff');box(x-5,y-8,6,1,white)
 }
 function overhaul(x){
  const y=88+round(sin(t*2)),coat='#34543c',purple='#633e89',pale='#a479bb'
  dot(x,137,21,'#392738',3)
  for(let s of [-1,1]){
   limb(x+s*3,109,x+s*6,122,6,coal);limb(x+s*6,122,x+s*8,133,5,'#212331')
   limb(x+s*8,134,x+s*13,136,3,light)
  }
  limb(x,109,x,y,14,coal);box(x-8,107,16,3,'#684734');box(x-5,107,4,2,'#e2be73')
  limb(x-8,y+1,x-13,105,6,coat);limb(x-13,106,x-14,111,3,white)
  for(let j=0;j<12;j++)line(x+1+j,y,x+j+4,y+16,2,coat)
  line(x+2,y+3,x+4,y+16,1,'#172e29')
  for(let j=-4;j<=4;j++){
   let h=y-4-abs(j)*2
   head(x+3*j,h,5,purple);spike(x+3*j,h,x+4*j,h-8-j%2,6,purple)
   box(x+3*j-2,h-3,2,2,pale)
  }
  profile(x-3,y-16,t,'#402634','#875760',skin,'#9d6429','wild')
  line(x+2,y-14,x-7,y-11,2,black)
  for(let j=0;j<10;j++){
   box(x-13,y-13+j,15-j,1,black)
   box(x-12,y-13+j,13-j,1,'#ac3341')
   box(x-14,y-13+j,2,1,'#ebb94a')
   box(x-j,y-13+j,1,1,gold)
  }
  box(x-9,y-11,3,3,gold);box(x-8,y-10,1,1,black)
  for(let j=0;j<3;j++){box(x-12,y-12+3*j,1,1,white);box(x-4,y+2+j*4,2,2,'#171d29')}
  line(x+7,y+2,x+13,y+14,2,'#53724e')
  let h=y+1+round(2*sin(t*2))
  limb(x+10,y+2,x+17,h+5,7,coat);limb(x+17,h+5,x+20,h,5,light)
  head(x+20,h,4,white)
  for(let j=0;j<4;j++)limb(x+21,h-2+j,x+27+(j%3)*2,h-7+j*4,2,light)
  limb(x+17,h,x+14,h+5,2,white)
 }
 function giant(c){
  if(drawPlfGiant(c,t))return
  const dark='#482733',rock='#9a5545',tan='#d28e60',sand='#f2bb80'
  let f=(1-cos(t*2.7))/2,x=c+39-round(12*f),y=62+round(f*7)
  for(let s of [-1,1]){
   limb(x,100,x+22*s,107,19,dark);limb(x+22*s,107,x+28*s,126,14,rock)
   line(x+22*s,109,x+27*s,121,5,tan)
  }
  limb(x,98,x,y,34,dark)
  dot(x,y,35,black,21);dot(x,y,33,dark,20)
  for(let i=0;i<11;i++)spike(x-29+i*6,y-10,x-36+i*7,y-24-i%3*4,12,dark)
  for(let s of [-1,1]){
   dot(x+s*11,y+6,12,rock,10);dot(x+s*10,y+4,10,tan,6)
   for(let j=0;j<3;j++)dot(x+s*6,y+17+j*6,5,rock,2)
   let X=x+s*29,Y=y-4,elbow=X+s*13,fy=s===1?111:100-round(32*f),fx=s===1?X+7:X-17-round(24*f)
   limb(X,Y,elbow,Y+23,15,rock);limb(elbow,Y+23,fx,fy,15,dark)
   dot(X,Y,12,tan);dot(X+2,Y-4,8,sand,5);line(elbow,Y+23,fx,fy,9,rock)
   head(fx,fy,10,tan);for(let j=0;j<4;j++)box(fx-8+j*4,fy-4,3,9,rock)
  }
  let h=x-11
  head(h,y-19,14,dark);dot(h-2,y-17,10,tan,11)
  for(let j=0;j<7;j++)spike(h-10+j*4,y-24,h-15+j*5,y-34-j%3*3,9,dark)
  for(let j=0;j<4;j++)line(h-8+j*4,y-27,h-4+j*3,y-22,1,dark)
  for(let a of [-1,1]){
   let e=h-4+5*a
   box(e-3,y-21,6,5,white);box(e-2,y-21,3,5,black)
  }
  line(h-12,y-22,h-4,y-19,3,black);line(h+5,y-22,h-3,y-19,3,black)
  box(h-9,y-19,3,1,white);box(h,y-19,3,1,white)
  dot(h-4,y-12,10,dark,6);box(h-12,y-14,15,3,cream)
  for(let j=0;j<5;j++)box(h-12+j*3,y-14,1,3,rock)
  if(f>.78)flare(x-70,fyTarget(f),round((f-.78)*57))
 }
 function fyTarget(f){return 100-round(32*f)}
 function league(c){
  if(drawPlfLeague(c,t))return
  // Shigaraki, Dabi, Toga, Twice and Spinner.
  for(let j=0;j<5;j++){
   let x=c-86+j*17+round(4*sin(t*3+j)),y=109-(j%2)*33-round(abs(sin(t*3+j))*10)-(j===3?round(22*(1-cos(t*2.7))/2):0)
   let color=[coal,black,'#c49e74',black,'#673c55'][j],hair=['#b7e2ed','#181323','#ffe091','#302943','#b9426e'][j]
   for(let s of [-1,1])limb(x,y+5,x+s*5,y+13+round(s*sin(t*4+j)*3),3,coal)
   limb(x,y+5,x+2,y-3,7,color);limb(x,y,x-7,y+4,2,color);limb(x+2,y-3,x+9,y-5,3,color)
   scaledAt(0,0,x+2,y-10,.68,()=>{
    profile(0,0,t,hair,['#f4fcff','#414266','#fff2ba','#57546a','#ff83ac'][j],[skin,'#976c94',skin,black,'#81b352'][j],ink,j===2?'bob':j===3?'swept':'wild',1)
    if(j===1){box(0,3,8,4,'#563555');box(4,4,3,1,white)}
   })
   if(j===0){for(let a of [-1,1]){
     line(x+2+a*2,y-15,x+2+a*6,y-23,2,'#91132d')
     line(x+2+a*6,y-23,x+2+a*8,y-18,1,red)
     line(x+a*5,y-4,x+a*10,y-11,1,'#b53150')
    }
    for(let i=0;i<4;i++)box(x+i*2,y-12+i%2,1,7,light);box(x+2,y-8,5,3,light);box(x-3,y-3,9,2,red)}
   if(j===1){for(let k=0;k<8;k++){let a=t*5+k*.78;box(x+10*cos(a),y+6+5*sin(a),2,3,k%2?'#a245e5':'#00ceff')}
    for(let i=0;i<14;i++){let X=x+9+i*3,Y=y-6+sin(t*8+i)*3+i*.46;dot(X,Y,3,'#206bed');dot(X,Y,1,'#6dfcff')}}
   if(j===1){box(x+2,y-7,6,2,'#512348');for(let k=0;k<3;k++)box(x+2+k*2,y-8,1,2,'#c6a9ba')}
   if(j===4){line(x-3,y-14,x-8,y-22,3,'#b9426e');box(x+4,y-8,6,2,'#64933e')}
   if(j===2){for(let a of [-1,1])dot(x+2+a*5,y-13,3,hair);box(x-2,y-4,9,3,navy);box(x+2,y-2,2,4,red);line(x+10,y-6,x+14,y-11,1,light)}
   if(j===3){box(x-2,y-10,9,3,white);box(x+5,y-10,1,3,ink);box(x+2,y-10,1,3,black);line(x-3,y-4,x+3,y+3,1,white);line(x+4,y-4,x-2,y+3,1,white)}
   if(j===4){box(x-1,y-1,6,6,light);for(let i=0;i<13;i++)box(x-i,y-4+2*sin(i*.35+t*4),1,2,red)
    box(x-3,y-4,11,3,red);line(x+10,y-4,x+19,y-21,3,steel);line(x+11,y-5,x+20,y-20,1,white)}
  }
 }
 return {stain,victory,overhaul,giant,league}
}

// Pixel-grid scaling keeps tiny outlines legible without smoothing.
function scaledAt(cx,cy,X,Y,scale,draw){
 const previous=pixelMap
 pixelMap={cx,cy,X,Y,scale}
 try{draw()}finally{pixelMap=previous}
}
function eri(x,t){
 if(batch3Art.eri){
  dot(x,137,10,'#351d3066',2)
  drawPlfSprite(batch3Art.eri,x,138+round(sin(t*2.4)*.6),1,false)
  return
 }
 const hair='#c6d9ec',shade='#8299b7',dress='#ede5d5',skin='#fdd3b4'
 const y=109+round(sin(t*2.6))
 dot(x,137,11,'#351d30',2)
 for(let a of [-1,1]){
  limb(x+a*3,130,x+a*3,136,2,white)
  box(x+a*3-1,133,2,1,shade);box(x+a*3-1,136,3,2,skin)
 }
 dot(x,y+4,9,ink,13);dot(x,y+4,8,shade,12)
 for(let a of [-1,1]){
  limb(x+a*5,y+2,x+a*8,y+12,2,white)
  box(x+a*8-1,y+12,2,2,skin)
  line(x+a*6,y-3,x+a*9,y+9,2,hair)
 }
 for(let i=0;i<17;i++){
  let w=3+floor(i/4)
  box(x-w-1,y+5+i,2*w+3,1,ink);box(x-w,y+5+i,2*w+1,1,dress)
  box(x+w-2,y+5+i,2,1,'#bfb4a3')
 }
 box(x-7,y+22,15,1,ink)
 dot(x,y-3,9,ink,10);dot(x,y-3,8,hair,9);dot(x,y-2,6,skin,6)
 for(let a of [-1,1]){
  line(x,y-10,x+a*6,y-6,3,hair);line(x+a*7,y-6,x+a*7,y+6,2,hair)
  box(x+a*3-2,y-3,4,4,'#fffefa');box(x+a*3-1,y-3,2,3,'#ac3553')
  box(x+a*3-2,y-4,4,1,'#573847')
 }
 box(x-1,y+2,2,1,'#a5675a')
 line(x-5,y-8,x-9,y-14,3,ink);line(x-5,y-8,x-9,y-14,2,'#f4dec5')
 box(x-8,y-12,2,1,'#926c55');box(x,y+7,1,2,'#927d65')
}
function rooftop(W,t,glareOnly=false){
 const x=round(W*.76),bob=round(sin(t*2)),y=55+bob,violet='#50306e',hair='#392d72',pink='#d854a7',skin='#ffc8a3'
 const slope=(117-y)/(x-W*.14),aim=k=>round(y+k*slope)
 const sx=batch3Art.nagant?x-22:x-18,sy=batch3Art.nagant?67+bob:aim(18)-5
 if(glareOnly){
  const radius=3+round(6*Math.pow((1+cos(t*4))/2,6))
  dot(sx,sy,radius+2,'#defaff44')
  dot(sx,sy,3,'#ccfaffaa')
  box(sx-radius,sy,2*radius+1,1,'#ffffff');box(sx,sy-radius,1,2*radius+1,'#ffffff')
  dot(sx,sy,2,'#ffffff')
  return
 }
 // A ledge in front of the distant city, behind the rain.
 box(x-27,82,76,53,'#101629');box(x-30,80,81,4,'#42516f');box(x-30,80,81,1,'#b9d3ea')
 for(let j=0;j<3;j++)for(let i=0;i<5;i++){
  box(x-22+i*14,90+j*13,10,9,'#293558');box(x-22+i*14,90+j*13,8,2,'#415375')
 }
 if(batch3Art.nagant){
  drawPlfSprite(batch3Art.nagant,x+2,81+bob,1,false)
  return
 }
 // Kneeling, forward knee up, rear shin flat on the roof.
 limb(x+8,69,x-6,66,5,'#292038');limb(x-6,66,x-9,78,4,'#bab8d4')
 limb(x+8,69,x+4,77,6,'#272243');limb(x+4,77,x+21,78,4,'#8885aa')
 limb(x+8,68,x+2,y+2,10,violet)
 for(let j=0;j<9;j++)box(x+3,y+9+j,11+j,1,violet)
 line(x+5,y+17,x+22,y+17,1,'#ecb76c')
 box(x+1,y+8,13,3,'#863149');box(x+4,y+8,4,3,'#f2b668')
 for(let j=0;j<3;j++){
  let bend=round(2*sin(t*3+j))
  limb(x+4,y-13+j*3,x+15+j*2,y-5+bend+j*3,4,hair)
  line(x+4,y-13+j*3,x+15+j*2,y-5+bend+j*3,1,pink)
 }
 profile(x,y-7,t,hair,pink,skin,violet,'bob')
 line(x+3,y-17,x+11,y-9,2,pink);line(x+11,y-9,x+16,y-7,1,'#fc98d3')
 box(x-6,y-6,2,2,'#9149d5');box(x+5,y+7,4,4,'#e2a14d')
 line(x-7,y-16,x+3,y-19,2,pink)
 limb(x+3,y+2,x-6,y+6,4,skin);limb(x-6,y+6,x-17,aim(17),3,skin)
 limb(x,y,x-37,aim(37),3,'#554250')
 line(x-3,y-1,x-36,aim(36)-1,1,'#dda268')
 limb(x-35,aim(35),x-41,aim(41),3,'#28334d')
 line(x-13,aim(13),x-13,aim(13)-5,2,ink)
 limb(x-8,aim(8)-5,sx,sy,3,'#585d7c')
}

function heroWorld(W,stage,D,t){
 const cast=combatArt(t,flare)
 const dusk=stage===3||stage===7, ash=[4,8].includes(stage)
 const [sky,haze,cloud,back,wall,road]=[
 '0c3976 58b1eb e7f4ff 729dc1 325780 687a99',
 '193958 91c9db c3effe 488999 204660 365373',
 '46b6f8 d6f8ff ffffee 759bcc 2b4267 834d52',
 '312550 d45367 964465 4f355b 251f3b 423246',
 'b8514b ffd489 f68a65 9e5352 492e40 584154',
 '5aabe3 ffdfa7 fff0c5 9e7971 542e38 846066',
 '3a7f9b fff2b4 ffe8a1 698955 244539 62472d',
 '101931 556585 313a56 334360 141d34 263550',
 '699bcb f3e7cf ddecfa 806176 393247 484057'
 ][stage].split(' ').map(x=>'#'+x)
 const edge='#191a30',cream='#fff3ce', C=round(W*.61+sin(D*.007)*W*.045)
 let seed=3245
 const pick=n=>{seed=seed*16807%2147483647;return seed%n}
 function band(step,speed,draw){
  const scroll=D*speed
  for(let j=floor(scroll/step)-1;j<=(scroll+W)/step+1;j++){
   seed=98431+(j+3)*45971;draw(round(j*step-scroll),j)
  }
 }
 function fill(x,y,w,h,c,s){box(x,y,w,h,c);box(x,y,w,2,s)}
 function flare(x,y,r){
  for(let j=0;j<10;j++){let a=j*.628;line(x,y,x+cos(a)*r,y+sin(a)*r*(j%2?.6:1),2,'#ffb53a')}
  dot(x,y,round(r*.48),'#ffe560');dot(x,y,round(r*.34),'#fffde4')
 }
 function roof(x,y,w,h){
  for(let j=0;j<h;j++){let a=w-h*2+j*2;box(x-a,y+j,a*2,1,j%3?'#273044':'#45536a')}
  box(x-w,y+h,w*2,3,edge);box(x-w+3,y+h+3,w*2-6,2,'#a95537')
  for(let s of [-1,1])line(x+s*(w-9),y+h,x+s*(w+3),y+h-4,3,edge)
 }
 function windows(x,y,cols,rows,dx,dy,c){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)box(x+i*dx,y+j*dy,dx-2,dy-2,c)
 }
 for(let j=0;j<16;j++){
  let a='#';for(let i of [1,3,5])a+=round((parseInt(sky.slice(i,i+2),16)*(15-j)+parseInt(haze.slice(i,i+2),16)*j)/15).toString(16).padStart(2,'0')
  box(0,j*8,W,15,a)
 }
 if(stage===4||stage===6)dot(C+55,57,21,cream)
 for(let i=0;i<(stage===7?38:13);i++){
  let x=(pick(W)+W*4-t*(stage===7?7:2)-D*.035)%(W+80)-40,y=pick(44)+5
  for(let j=0;j<4;j++)dot(x+j*12,y-pick(8),15+pick(17),stage===7&&i%2?wall:cloud,5+pick(stage===7?18:8))
 }
 if(stage===7&&t%5.3<.23){
  let x=C+41;line(x,4,x-18,35,2,white);line(x-18,35,x-7,32,2,white);line(x-7,32,x-22,69,1,white)
  box(0,0,W,142,'#beeaff35')
 }
 if(stage!==6&&stage!==0)band(23,.12,x=>{
  let y=(ash?69:stage===7?25:83)+pick(35)
  fill(x,y,21,140-y,back,wall);box(x+3,y-6,2,7,back)
  for(let i=0;i<3;i++)for(let j=y+5;j<114;j+=7)box(x+i*6+3,j,3,4,dusk&&!pick(5)?'#ffd895':wall)
 })
 box(0,113,W,30,road)
 if(stage===0){
  // Two blue curtain-wall towers, a recessed glass connector and the blue gate.
  const deep='#092951',glass='#134d88',trim='#b9d4de'
  fill(C-30,61,60,69,glass,trim)
  for(let i=0;i<7;i++)box(C-21+7*i,61,1,64,trim)
  fill(C-24,68,48,22,deep,white);windows(C-22,71,6,2,8,9,glass)
  for(let side of [-1,1]){
   for(let j=0;j<100;j++){
    let x=C+side*(17+floor(j/45)),w=64+floor(j/7)
    box(side<0?x-w:x,8+j,w,1,j%9===0?deep:['#113667','#154c89','#1a60a2','#2574b4'][floor(j/25)])
    let shine=round(28+12*sin(t*.35)+j*.32)
    if(side===1&&j>9&&j<53&&j%9)box(x+shine,8+j,10,1,'#4babe0')
    for(let i=0;i<=8;i++)box(x+side*round(i*w/8),8+j,2,1,i===0?deep:trim)
   }
   fill(C+(side<0?-84:15),6,69,4,'#607888',white)
  }
  box(C-20,119,40,23,'#955d4b');box(C-20,116,40,5,deep)
  band(17,.26,x=>{
   if(abs(x-C)<24)return
   let y=84+pick(14)
   box(x,y,3,37,'#362831')
   for(let i=0;i<8;i++){
    let X=x+pick(24)-12,Y=y+pick(17)-9
    dot(X,Y,9,'#113c38',6);dot(X-2,Y-3,6,'#347445',4);box(X-4,Y-6,5,2,'#97bf50')
   }
  })
  for(let side of [-1,1]){
   let x=side<0?0:C+28,w=side<0?C-28:W-C-28
   fill(x,101,w,41,'#e6d7ad','#ae9358')
   box(x,103,w,9,'#548c84')
   for(let i=0;i<w;i+=23){box(x+i,103,2,9,'#af9360');box(x+i,112,2,30,'#b1a180')}
   for(let [width,col] of [[10,deep],[8,'#364fb4'],[2,'#b8ddff']]){
    line(C+side*30,141,C+side*30,101,width,col)
    line(C+side*30,101,C+side*19,92,width,col)
    line(C+side*19,92,C,92,width,col)
   }
  }
  box(C-10,87,20,10,deep)
  for(let i of [-8,-3,1,6])box(C+i,88,2,8,'#ffdf53')
  box(C-7,94,6,2,'#ffdf53');box(C+1,88,6,2,'#ffdf53');box(C+1,92,6,1,'#ffdf53')
 }
 if(stage===1){
  // Curved structural ribs, oculus and disaster simulation zones
  box(0,0,W,93,'#5088a5')
  for(let j=0;j<20;j++){
   let a=(j-10)*.155
   line(C,0,C+sin(a)*W*.8,85,3,'#163650')
   line(C,0,C+sin(a)*W*.8+3,85,1,'#89c5d5')
  }
  for(let y of [16,35,61])for(let x=0;x<W;x++){
   let Y=y-((x-C)/W)**2*60;box(x,Y,1,4,wall);box(x,Y,1,1,cloud)
  }
  dot(C,0,76,edge,23);dot(C,0,67,cloud,19);dot(C,0,57,'#efffff',16)
  box(0,70,W,6,wall);box(0,76,W,2,cloud)
  for(let x=0;x<W;x+=24)box(x,76,3,35,wall)
  for(let j=0;j<5;j++){let x=C+48+j*19,h=25+pick(30);fill(x,116-h,18,h,'#565777',cream);windows(x+2,120-h,3,4,5,6,edge);dot(x+6,112-h,6,'#ff6935',9);dot(x+7,114-h,3,'#ffdc59',6)}
  box(0,104,C-27,37,'#318abd');for(let j=0;j<40;j++)box(pick(C-30),106+pick(29),9,1,cloud)
  let x=C-80;fill(x-23,99,51,9,edge,'#f76050');fill(x-13,91,27,8,white,wall);box(x,77,2,15,edge)
  dot(C,120,77,'#d4c9ae',14);dot(C,120,60,wall,10);dot(C,120,49,cloud,8)
  for(let j=0;j<5;j++)dot(C,110-j*6,14-j*2,'#e4feff',5)
  for(let a of [-1,1])for(let j=0;j<32;j++)box(C+a*j,94-j+j*j*.055,2,3,cloud)
  for(let j=0;j<6;j++)fill(C-33-j*6,126+j*3,66+j*12,3,back,cloud)
 }
 if(stage===2){
  // Oval grandstands with spectators, pennants and central scoreboard
  for(let x=0;x<W;x++){
   let y=round(53-((x-C)/W)**2*92)
   box(x,y,1,122-y,wall);box(x,y,1,5,white)
   for(let j=y+8;j<117;j+=3)box(x,j,1,2,[back,cream,'#ef5a45','#6bbce3',edge][pick(5)])
   for(let j of [27,46])box(x,y+j,1,4,cloud)
   if(x%32===0){box(x,y-14,1,14,wall);for(let i=0;i<11;i++)box(x+i,y-14+sin(i*.4+t*3),1,7,x%64?'#f54843':'#4077ea')}
  }
  fill(C-42,36,84,33,edge,white);box(C-38,41,76,24,'#234177')
  for(let j=0;j<3;j++){box(C-30,45+j*6,18+j*4,3,'#ffce42');box(C+7,45+j*6,24-j*4,3,'#ef665b')}
  for(let a of [-1,1]){let x=C+a*101;box(x,16,4,51,wall);box(x-14,12,32,17,edge);windows(x-12,14,5,3,6,5,white)}
  fill(0,110,W,14,'#3767a1',cream);box(0,124,W,18,'#70b54f');box(C-71,119,142,10,'#e2d4ba');fill(0,132,W,10,'#dd775e',white)
 }
 if(stage===3){
  band(128,.68,(x,j)=>{
   let style=(j+30)%4;box(x,12,72,128,wall);fill(x+5,18,61,123,['#683647','#3f365a','#633141','#313250'][style],edge)
   windows(x+10,24,4,4,13,15,edge);windows(x+11,25,4,3,13,14,['#fca85c','#87bada','#ff976f','#806392'][style]);if(style%2)for(let k=0;k<3;k++){box(x,41+k*14,68,3,edge);line(x+6,41+k*14,x+30,27+k*14,2,edge)}
   for(let a=0;a<10;a++)box(x+6,87+a*5,59,2,edge)
   box(x+8,74,53,13,'#c93254');windows(x+12,77,6,1,8,8,'#ffd9a6')
   for(let i=0;i<24;i++){box(x+72+i,25+i*2,1,116-i*3,'#392238');box(x+127-i,35+i,1,105-i*2,'#201c33')}
   box(x+95,76,10,42,edge);line(x+72,141,x+96,118,1,back);line(x+104,118,x+127,141,1,back)
   for(let i=0;i<11;i++)dot(x+87+pick(25),128+pick(13),pick(4)+1,'#811c30',1)
   for(let a of [76,115]){fill(x+a,119,11,18,'#537074','#a2aca3');box(x+a-1,117,13,3,'#87918c');box(x+a+2,122,2,13,'#293c4b')}
   if(W>=400&&(j+3)%3===1&&abs(x+99-W*.14)>36)cast.stain(x+99,94)
   else if(x+99>W*.49&&x+99<W*.49+128&&W<400)cast.stain(x+99,94)
   line(x,9,x+127,50,1,edge);box(x+70,48,10,31,'#de3250');windows(x+72,51,1,4,8,7,cream)
  })
 }
 if(stage===5){
  band(33,.16,x=>{box(x,42,4,69,wall);for(let j=0;j<6;j++)dot(x,38+12*j,7+j*2,j%2?'#2f5b51':'#274744',12)})
  // Back upper story + busted roof with a gaping hole for Overhaul to burst out of.
  {
   let y=45,w=73
   fill(C-w,y,w*2,46,cream,wall)
   for(let i=-w+6;i<w-10;i+=17){box(C+i,y,3,39,wall);windows(C+i+4,y+6,3,3,4,6,'#b78554')}
   roof(C,y-19,w+10,17)
   if(batch3Art.overhaul){
    const rise=round(sin(t*2.8)*1.5),sway=round(cos(t*1.9))
    // Wide dark blasted hole cavity carved through the upper roof ridge & ceiling.
    box(C-38,26,76,20,'#18111c')
    box(C-30,25,60,28,'#110c15')
    box(C-44,35,88,12,'#18111c')
    box(C-36,44,72,15,'#140d18')
    // Subtle dark interior edge & dust backlight behind Overhaul.
    dot(C,48,30,'#c8ab8a38',10)
    // Broken rafters angling into the cavity behind him.
    for(const [rx,ry,tx,ty] of [[-41,28,-28,42],[40,28,28,42],[-31,26,-19,38],[30,26,19,38]]){
     line(C+rx,ry,C+tx,ty,3,'#633a27');line(C+rx,ry,C+tx,ty,1,'#b2764c')
    }
    // Overhaul bursting upward straight out of the hole, facing Deku on the left.
    drawPlfSprite(batch3Art.overhaul,C+2+sway,71+rise,1,true)
    // Jagged front roof rim hugging his lower legs so he erupts cleanly out of the hole.
    for(let i=-46;i<=40;i+=6){
     const jag=abs(i+2)<24?54+((i*7)&3):abs(i+2)<34?48+(i&3):42+((i*3)&3)
     const h=Math.max(3,60-jag)
     box(C+i,jag,7,h,'#273044')
     box(C+i,jag,7,2,'#45536a')
     box(C+i,jag+2,5,2,'#18111c')
    }
    // Shattered wooden beams jutting outward on the left and right rims of the hole.
    line(C-47,43,C-34,33,3,'#6e3f28');line(C-46,42,C-35,34,1,'#c78955')
    line(C+47,43,C+34,32,3,'#6e3f28');line(C+46,42,C+35,33,1,'#c78955')
    line(C-35,51,C-25,44,2,'#824d31');line(C+35,51,C+25,44,2,'#824d31')
    // Eave trim along outer intact edges of the upper roof.
    box(C-83,43,39,3,edge);box(C+45,43,38,3,edge)
    box(C-80,46,36,2,'#a95537');box(C+45,46,35,2,'#a95537')
    // Airborne roof tiles and billowing dust puffs erupting outward around the breach.
    for(let k=0;k<8;k++){
     const ang=(k<4?-1:1)*(0.75+(k%4)*0.22),cy=((t*18+k*9)%26)
     const dx=round(ang*(28+cy*1.05)),dy=round(42-cy*0.95+cy*cy*0.026)
     box(C+dx,dy,k%2?4:3,2,k%3?'#273044':'#45536a')
     if(k%2)box(C+dx,dy+2,2,1,'#824d31')
    }
    for(let k=0;k<6;k++){
     const s=k%2?1:-1,px=C+s*(28+k*5)+round(sin(t*3+k)*3),py=50-round(((t*12+k*7)%14))
     dot(px,py,5+(k%3),'#e3d0b555',4)
    }
   }
  }
  // Lower story stays intact below the breached upper roof.
  {
   let y=78,w=123
   fill(C-w,y,w*2,46,cream,wall)
   for(let i=-w+6;i<w-10;i+=17){box(C+i,y,3,39,wall);windows(C+i+4,y+6,3,3,4,6,'#b78554')}
   roof(C,y-19,w+10,17)
   // A subtle dark rubble ledge where the front roof lip covers Overhaul's lower legs.
   if(batch3Art.overhaul){
    for(let i=-32;i<=32;i+=11){
     box(C+i,59,6,3,'#1a1e2e');box(C+i+2,61,4,2,'#5e3b29')
    }
   }
  }
  fill(0,108,W,34,'#e5c59f',edge)
  for(let x=0;x<W;x+=14)box(x,107,3,4,wall)
  box(C-47,100,94,42,'#642e2b');for(let j=-44;j<45;j+=5)box(C+j,103,2,39,edge)
  roof(C,84,63,14);box(C-1,103,3,39,edge)
  for(let a of [-1,1]){dot(C+a*39,113,5,'#fb4b2e',9);box(C+a*39-5,112,10,3,'#ffad51');dot(C+a*6,123,2,'#d49b4a')}
  // Scattered slate chips on the ground from the roof blast.
  if(batch3Art.overhaul){
   for(const [dx,dy,sw] of [[-58,136,5],[-44,139,4],[34,137,5],[49,134,4],[22,140,3],[-31,134,3]]){
    box(C+dx,dy,sw,2,'#273044');box(C+dx,dy-1,sw-1,1,'#45536a')
   }
  }else{
   scaledAt(C,137,C+12,137,.78,()=>cast.overhaul(C))
  }
  eri(C-13,t)
 }
 if(stage===6){
  // Three bands of evergreens frame a sunlit clearing.
  function fir(x,y,h,base,lit){
   let w=round(h*.2)
   box(x-2,y-h,5,h,'#332e30')
   for(let j=0;j<7;j++){
    let top=y-h+round(j*h*.12),height=round(h*.24)
    for(let i=0;i<height;i++){
     let a=round(w*(.42+j*.105)*i/height)+((i+j)%3===0?1:0)
     box(x-a,top+i,2*a+1,1,base)
     box(x-a,top+i,a+1,1,lit)
    }
   }
  }
  for(let x=0;x<W;x++){
   let y=round(50+13*sin((x+D*.06)/53)+6*cos(x/15))
   box(x,y,1,143-y,'#6ba398')
  }
  band(9,.09,x=>fir(x,105,32+pick(43),'#3f776e','#539482'))
  band(21,.26,x=>fir(x,126,50+pick(58),'#184c4b','#28715c'))
  for(let i=0;i<7;i++){
   let x=C+110-i*41
   for(let j=0;j<110;j++)box(x-j*.62,j+14,10+j*.09,1,'#fff69a16')
  }
  fill(0,119,W,24,'#244331','#597b36')
  for(let a of [-1,1]){
   fir(C+a*105,135,112,'#092e32','#104b3e')
   fir(C+a*129,140,128,'#102b33','#153f3b')
  }
  cast.giant(C)
  cast.league(C)
  for(let a of [-1,1])fir(C+a*100,140,39,'#0a3f39','#178050')
  band(15,.79,x=>{
   dot(x,139,11,'#102d34',8);dot(x-4,135,7,'#29623e',4)
   for(let j=0;j<6;j++)box(x+pick(12)-5,129+pick(7),3,2,'#75983e')
  })
  for(let i=0;i<19;i++){
   let x=(W*20+i*83-12*t%W-D*.25)%W
   box(x,(i*29+t*7)%138,2,1,'#fff6af')
  }
 }
 if(ash){
  band(53,.24,(x,j)=>{
   let y=55+pick(56)
   for(let i=0;i<5;i++){let Y=y+pick(11);box(x+i*9,Y,9,137-Y,wall);box(x+i*9,Y-6,1,9,edge);for(let v=Y+4;v<115;v+=9)box(x+i*9+1,v,5,6,edge)}
   for(let i=0;i<5;i++)dot(x+3*sin(t+i)+i*2,y-i*6,pick(6)+4,'#4a36536b')
  })
  if(stage===4){
   dot(C,81,89,'#ffc58070',46)
   cast.victory(C)
  }
  if(stage===8){
   scaledAt(C,71,W-62,55,.55,()=>{
   // Elliptical airborne platform, with rear and front shield panels.
   let y=round(71+sin(t*1.6)*3)
   const posts=Array.from({length:17},(_,i)=>{
    const a=Math.PI*(i+.35)/8
    return [round(C-77*cos(a)),round(y-27*sin(a))]
   })
   for(let i=-2;i<=2;i++)line(C-63,y+i*6,C-103,y+3+i*2,2,edge)
   dot(C-103,y+5,16,edge,8);dot(C-103,y+2,15,'#526078',8)
   fill(C-110,y-10,13,12,'#354257','#98aec2')
   for(let j=10;j>=0;j--)dot(C,y+j,83,j%4?'#30344d':edge,32)
   dot(C,y,81,'#193e38',31);dot(C,y,76,'#9ebf52',28)
   for(let i=0;i<160;i++){
    let a=i*.03927
    dot(C+79*cos(a),y+29*sin(a),2,i%3?'#23613e':'#548544')
   }
   function barrier(start){
    for(let i=start;i<start+8;i++){
     const [x,h]=posts[i],[X,H]=posts[i+1],n=abs(X-x)
     for(let j=0;j<n;j++){
      let Y=h+(H-h)*j/n
      box(x+Math.sign(X-x)*j,Y-35,1,35,i%2?'#ffe64267':'#fff77252')
     }
     line(x,h-35,X,H-35,1,'#ffed7d')
     line(x,h-35,C,y-64,1,'#373442')
    }
    for(let i=start;i<=start+8;i++){
     let [x,h]=posts[i]
     line(x,h,x,h-36,3,edge);box(x,h-35,1,35,'#7f7357')
    }
   }
   barrier(0)
   dot(C,y+4,29,'#6c933e',6)
   fill(C-20,y-17,40,22,'#286399','#e4e2cb')
   for(let side of [-1,1]){
    let x=C+(side<0?-21:4)
    fill(x,y-32,17,35,'#12437a','#fbf2cf')
    for(let j=0;j<7;j++)box(x,y-29+j*5,17,1,'#122a4b')
    for(let j=0;j<5;j++)box(x+j*4,y-30,1,33,'#b1d6ef')
   }
   fill(C-23,y,46,6,'#d5cab7',white);box(C-4,y+1,8,5,edge)
   barrier(8);dot(C,y-64,4,edge,3)
   })
  }
  band(14,.68,x=>{let y=124+pick(13);fill(x,y,14,142-y,wall,back);line(x,y+3,x+11,y-6,3,edge);box(x+3,y+4,7,5,edge)})
 }
 if(stage===7){
  band(41,.32,x=>{let y=30+pick(64);fill(x,y,37,102,wall,edge);for(let j=y+4;j<128;j+=6)for(let a=0;a<5;a++)box(x+3+6*a,j,4,3,pick(11)?back:'#ffb74c')})
  box(0,130,W,12,wall)
  band(92,.62,x=>{box(x,75,3,67,edge);box(x,75,19,3,edge);box(x+11,78,9,2,white);for(let j=0;j<54;j++)box(x+15-j/4,80+j,j/2,1,'#d6f4fa18');box(x+6,136,18,1,haze)})
  rooftop(W,t)
  for(let i=0;i<155;i++){let y=(t*101+i*57)%144,x=(100*W+i*113-(t*39)%(W*2))%W;line(x,y,x-4,y+10,1,'#b7e0fc85')}
  rooftop(W,t,true)
 }
 fill(0,142,W,32,edge,cream);box(0,144,W,10,road);box(0,155,W,4,wall)
 band(39,1,x=>{box(x,144,2,10,edge);box(x+2,145,19,1,back);box(x+10,163,27,2,wall);if(stage===7)box(x+8,150,13,1,'#7c95bc')})
 return sky
}

// Include every crossed landmark, even when the run stops exactly on one.
function joinLayout(width,pan){
 const span=Math.min(32,Math.max(22,round(width*.07)))
 const left=width-round((width+span)*pan)
 return {left,right:left+span,span}
}
function travelPlan(id,start,end){
 const from=arc(id,start),to=arc(id,end)
 const points=end-start,count=to-from
 const len=1200+points*3.5+count*1000
 const cuts=[]
 for(let j=1;j<=count;j++){
  const at=+routes[id][from+j][0]
  const center=(at-start)/points*(len-1000*count-1100)+550+(j-.5)*1000
  cuts.push({at,center})
 }
 return {from,to,start,end,cuts,len}
}
function travelFrame(plan,elapsed){
 const {from,start,end,len,cuts}=plan
 const p=Math.max(0,Math.min(elapsed/len,1))
 // Brief acceleration and coast with constant speed through the middle.
 const ramp=.12
 let u=p<ramp?p*p/(2*ramp):p>1-ramp?1-ramp-(1-p)**2/(2*ramp):p-ramp/2
 u/=1-ramp
 const clock=u*len
 let index=from,pan=0
 for(const cut of cuts){
  const fraction=(clock-cut.center+675)/1350
  if(fraction>=1){index++;continue}
  if(fraction>0)pan=fraction*fraction*(3-2*fraction)
  break
 }
 // Align the distance readout with the landmark as it passes the runner.
 let prev=0,meters=start
 for(const cut of cuts){
  if(cut.at===end)break
  const moment=cut.center+345
  if(clock<moment)return {d:meters+(cut.at-meters)*(clock-prev)/(moment-prev),index,pan}
  prev=moment;meters=cut.at
 }
 return {d:elapsed>=len?end:meters+(end-meters)*(clock-prev)/(len-prev),index,pan}
}
function scene(cv,id,d,t,run,colors,scroll=0,stage=arc(id,d),backgroundOnly=false){
ctx=cv.getContext('2d')
const skyColor=(id===2?heroWorld:bleachWorld)(cv.width,stage,d+scroll,t)
if(!backgroundOnly)drawPlayer(cv,id,t,run,colors)
return skyColor
}
function drawPlayer(cv,id,t,run,colors){
ctx=cv.getContext('2d')
const W=cv.width
let seed=45
function R(n){seed=seed*16807%2147483647;return floor(n*seed/2147483647)}
let X=round(W*.14)
dot(X,143,20,'#46244488',3)
if(run&&id===2){for(let i=0;i<6;i++)line(X-i*7,126+sin(i+t*34)*6,X-i*7-7,126+sin(i+1+t*34)*6,1,'#5bffce')}
if(run)for(let j=0;j<12;j++)box(X-14-R(42),140-R(20),R(11)+2,2,id===2?'#72ffdc':white)
runner(cv,id,X,142,t,run,colors)

}

// Each skyline has a fixed landmark and scrolling layers at three depths.
function bleachWorld(W,n,d,t){
 const [top,base,far,shade,lit,glow]=[
 '4063b6 ffd28c 987ca0 403959 ffc789 fff4bb',
 '439fd8 e2ffff 749cc2 393660 fff3dd ffa391',
 '214899 90dbe6 5271a2 1d294d b8d5ec 6ffff0',
 '18202c 3b4a5e 2a3545 1a222e 9aa6b5 ffdf9e',
 '090b21 424678 34375c 23243d c7d8ed f5ffff',
 '329efa c0f3ff 88bbd5 385670 fff9dc fffac4',
 '114777 e9efdb 918369 675545 fff9e3 ffffff',
 '141926 2b55a8 253647 161e2b 62787e 9cb5b6',
 '720529 ff4142 9a1636 341532 d5e3fb f8ffff'
 ][n].split(' ').map(s=>'#'+s)
 const X=round(W*.69),wrap=(x,w)=>(x%w+w)%w
 function layer(step,speed,fn){
  const a=d*speed
  for(let j=floor(a/step)-1;j*step-a<W;j++)fn(round(j*step-a),wrap(j,97))
 }
 function band(a,b,f){return '#'+[1,3,5].map(i=>round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')}
 for(let y=0;y<120;y+=4)box(0,y,W,4,band(top,base,Math.min(1,y/100)))
 box(0,120,W,22,shade)
 if(n===2||n===4||n===7||n===8){
  for(let i=0;i<110;i++)box(wrap(i*137-d*.035,W),i*i%89,1,1,sin(t*2+i)>.6?glow:far)
 }else if(n!==3){
  if(n!==6)dot(round(W*.26),48,21,glow)
  if(n!==6)layer(89,.055,(x,i)=>{
   let y=16+i*31%46
   for(let j=0;j<5;j++)box(x+j*5,y+j*2,44-j*4,2,j<2?lit+'90':glow+'70')
  })
 }
 function block(x,y,w,c,windows){
  box(x,y,w,142-y,c);box(x+3,y-4,w/2,4,c);box(x+w-4,y-10,1,10,c)
  box(x,y,w,2,windows)
  for(let a=4;a<w-2;a+=5)for(let b=y+5;b<138;b+=7)
   if(wrap(a*3+b,13)>3)box(x+a,b,3,4,windows)
 }
 function roof(x,y,r,c){
  for(let h=0;h<10;h++){
   const w=r-15+round(h*h*.19)
   box(x-w,y+h,w*2,1,h%3?c:far)
  }
  box(x-r,y+10,r*2,2,ink)
  for(const s of [-1,1])line(x+s*(r-8),y+10,x+s*(r+3),y+6,2,c)
 }
 function hall(x,y,r){
  box(x-r+5,y+8,2*r-10,142-y,lit)
  for(let i=-r+7;i<r-5;i+=9){
   box(x+i,y+10,2,131-y,shade);box(x+i+2,y+15,6,10,far)
   box(x+i+4,y+15,1,10,shade)
  }
  box(x-r+4,y+11,2*r-8,3,shade);roof(x,y,r,shade)
 }
 if([0,2].includes(n)){
  layer(19,.09,(x,i)=>block(x,55+i*37%38,18,far,base+'70'))
  layer(39,.22,(x,i)=>block(x,79+i*23%31,37,shade,i%3?far:lit))
 }
 if(n===0){
  // Karakura, the family clinic and overhead power lines.
  for(let s=0;s<2;s++){
   const x=X-60+s*9,y=70-s*26,w=120-s*18
   box(x-2,y-2,w+4,54,shade);box(x,y,w,51,lit)
   box(x-4,y,w+8,4,'#445d86')
   for(let i=6;i<w-12;i+=19){
    box(x+i,y+9,14,17,shade);box(x+i+1,y+10,12,14,glow)
    box(x+i+6,y+10,1,14,shade);box(x+i,y+13,14,1,shade)
   }
  }
  box(X-60,98,120,44,lit);box(X-65,92,130,7,'#467e91')
  for(let i=-2;i<=2;i++){box(X+i*21-9,105,18,37,shade);box(X+i*21-8,107,16,25,'#91ccdc')}
  box(X-16,72,32,23,white);box(X-3,75,6,17,'#ed4647');box(X-9,81,18,5,'#ed4647')
  layer(168,.39,x=>{
   for(let h=0;h<2;h++)for(let i=0;i<168;i++)box(x+i,39+5*h+11*sin(i*.0187),1,1,shade)
   box(x,34,3,108,shade);box(x-8,38,20,2,shade)
   for(let j=0;j<6;j++)dot(x+16+j*6,134-j%3*4,9,j%2?'#385269':'#49676b')
  })
 }else if(n===3){
  // Visoreds' abandoned warehouse hideout: corrugated walls, steel trusses, high windows, light shafts, shutter bay, crates & drums.
  const wallDk='#242d3b',wallMd='#313d4f',wallLt='#415066',beamDk='#151b26',beamMd='#2c3647',beamHi='#57667d'
  const crateDk='#543824',crateMd='#7c5233',crateLt='#9e6d45',rust='#7e3c2e',drumTeal='#2e5e68'
  const floorDk='#28313e',floorMd='#3c4654',floorLt='#525f70'
  // Solid warehouse back wall & corrugated vertical sheet-metal ribs.
  box(0,0,W,20,beamDk);box(0,20,W,100,wallMd);box(0,118,W,24,floorMd)
  layer(12,.08,x=>{box(x,20,2,98,wallDk);box(x+2,20,1,98,wallLt)})
  // Horizontal wall panel seam & lower dark wainscoting stripe.
  box(0,66,W,2,beamDk);box(0,68,W,1,wallLt)
  box(0,104,W,14,wallDk);box(0,103,W,2,beamHi)
  // High clerestory industrial grid windows casting soft diagonal light shafts across the warehouse.
  layer(116,.08,(x,i)=>{
   const wy=28,ww=54,wh=24
   box(x-2,wy-2,ww+4,wh+4,beamDk)
   box(x,wy,ww,wh,'#96b8c9')
   box(x,wy,ww,6,'#c9e4ee')
   box(x+4,wy+2,16,wh-4,'#e8f6fa')
   // Steel window mullions.
   for(let mx=13;mx<ww;mx+=13)box(x+mx,wy,2,wh,beamDk)
   box(x,wy+11,ww,2,beamDk)
   box(x-2,wy+wh+2,ww+4,2,beamHi)
   // Angled volumetric dust-filled sunbeam streaming downward.
   for(let k=0;k<88;k++){
    const sx=x+k*.42,sy=wy+wh+k
    if(sy<142)box(sx,sy,ww*.94,1,i%2?'#ffeec414':'#cce8ff12')
   }
  })
  // Large corrugated roll-up shutter bay door anchored behind the hideout floor.
  layer(260,.16,x=>{
   const dx=x+40,dw=88,dy=56,dh=62
   box(dx-5,dy-4,dw+10,dh+4,beamDk);box(dx-3,dy-2,dw+6,dh+2,beamMd)
   for(let y=dy;y<dy+dh;y+=4){box(dx,y,dw,3,'#465366');box(dx,y,dw,1,'#5f7087');box(dx,y+3,dw,1,'#27303f')}
   // Subtle weathered caution stripes along the door bottom bar.
   box(dx-3,dy-5,dw+6,4,'#d99f2b')
   for(let sx=0;sx<dw+4;sx+=10)box(dx-3+sx,dy-5,5,4,'#1c1f2b')
   box(dx+dw/2-2,dy+dh-6,4,3,'#b8c2d1')
  })
  // Soaring ceiling I-beam steel roof trusses & hanging amber pendant lamps.
  box(0,16,W,4,beamMd);box(0,19,W,2,beamDk);box(0,15,W,1,beamHi)
  layer(48,.18,(x,i)=>{
   line(x,0,x+24,16,2,beamMd);line(x+24,16,x+48,0,2,beamMd)
   box(x+23,0,2,16,beamDk)
   if(i%3===1){
    const lx=x+24
    box(lx,20,2,13,beamDk)
    box(lx-6,33,14,3,beamMd);box(lx-8,35,18,2,beamDk)
    box(lx-3,37,8,2,'#ffdf8e');box(lx-1,37,4,1,'#fff9dc')
    dot(lx+1,40,11,'#ffcf6b1c',5)
    for(let k=0;k<46;k++)box(lx-5-k*.28,39+k*1.6,12+k*.56,2,'#ffda8209')
   }
  })
  // Poured concrete floor slabs with expansion joints & sunlit dust patches.
  box(0,118,W,2,beamDk);box(0,120,W,2,floorLt)
  layer(52,.44,(x,i)=>{
   line(x,120,x-14,142,2,floorDk)
   box(x+14,126+(i%3)*4,18,2,floorLt)
   if(i%2===0)box(x+8,131,26,3,'#ffefc418')
  })
  // Stacked wooden shipping crates & industrial oil drums along the warehouse perimeter.
  layer(158,.36,(x,i)=>{
   const crate=(cx,cy,w,h)=>{
    box(cx,cy,w,h,beamDk);box(cx+1,cy+1,w-2,h-2,crateMd)
    box(cx+2,cy+2,w-4,2,crateLt);box(cx+2,cy+h-4,w-4,2,crateDk)
    line(cx+3,cy+3,cx+w-4,cy+h-4,2,crateDk)
    box(cx+1,cy+1,w-2,1,crateLt)
   }
   const drum=(dx,dy,c)=>{
    box(dx,dy,14,22,beamDk);box(dx+1,dy+2,12,18,c)
    box(dx+2,dy+2,3,18,c===rust?'#ad5d46':'#4b8591')
    box(dx,dy+7,14,2,beamDk);box(dx,dy+14,14,2,beamDk)
    box(dx+1,dy+1,12,2,'#8b95a6')
   }
   if(i%2===0){
    crate(x+4,104,26,20);crate(x+32,108,20,16);crate(x+14,88,20,16)
    drum(x+58,102,rust)
   }else{
    drum(x+8,102,drumTeal);drum(x+24,102,rust)
    crate(x+44,100,24,24)
   }
  })
  // Heavy riveted floor-to-ceiling steel H-pillars passing behind the runner & Visoreds.
  layer(144,.28,x=>{
   box(x,0,12,126,beamDk)
   box(x+2,0,4,126,beamMd)
   box(x+6,0,2,126,beamHi)
   // Knee braces linking pillar to ceiling girder.
   line(x,34,x-14,19,3,beamMd);line(x+12,34,x+26,19,3,beamMd)
   // Bolted concrete base plate.
   box(x-3,120,18,6,beamMd);box(x-3,120,18,1,beamHi)
  })
  // Subtle sunlit dust motes drifting across the warehouse air.
  for(let i=0;i<24;i++){
   const x=wrap(i*119+sin(i+t)*5-d*.14,W),y=26+i*19%102+sin(i+t*1.3)*3
   box(x,y,1,1,sin(i*1.7+t*1.6)>0?'#fff2c6':'#d8e8f580')
  }
 }else if(n===1){
  layer(42,.12,(x,i)=>dot(x,105,48,far,34+i*11%25))
   for(let h=0;h<95;h++){
    let r=9+floor(h*.22)
    box(X-r,22+h,2*r,1,white);box(X+2,22+h,r-2,1,'#b9c7dc')
    if(h%14===0)box(X-r,22+h,r*2,1,far)
   }
   box(X-12,19,24,4,shade);box(X-6,14,12,5,white)
   for(let i=-3;i<=3;i++)box(X+i*3,16,1,4,ink)
  layer(66,.25,(x,i)=>hall(x,85+i*17%19,36))
   for(let s of [-1,1]){box(X+s*33-4,79,9,63,'#962941');box(X+s*33-3,79,3,63,'#ee5740')}
   box(X-49,75,98,6,'#cc3542');box(X-53,72,106,4,ink);box(X-43,89,86,4,'#ba2c40')
   box(X-5,78,10,14,ink);box(X-3,80,6,10,'#ffbd58')
 }else if(n===2){
  // A jagged Garganta opens over the rooftops.
  const moonX=round(W*.24);for(let j=-19;j<=19;j++)for(let k=-19;k<=19;k++)if(j*j+k*k<=361&&(j+7)**2+(k+6)**2>324)box(moonX+j,35+k,1,1,white)
  for(let j=-87;j<=87;j++){
   let r=round((1-abs(j/88))**.65*33)+floor(3*sin(j*1.2)),y=round(51-j*.13)
   box(X+j,y-r-2,1,2*r+4,glow);box(X+j,y-r,1,2*r+1,'#080819')
   if(j%6===0)for(const s of [-1,1])box(X+j,y+s*(r-4),2,5,white)
  }
  for(let j=0;j<5;j++)box(X-45+j*13,49+sin(t+j)*4,24,1,'#523775')
  layer(78,.49,x=>{box(x,119,79,24,ink);box(x,117,79,3,lit);box(x+8,104,26,13,shade);box(x+6,103,30,2,lit)})
 }else if(n===4){
  dot(X-68,35,20,glow);dot(X-75,29,19,band(top,base,.29))
  dot(X,100,81,lit,41);dot(X,99,73,'#8593b3',35)
  for(let i=-3;i<=3;i++){
   let x=X+i*21,y=34+abs(i)*10
   box(x-5,y,10,106-y,lit);box(x+1,y,4,106-y,'#8593b3');box(x-6,y,12,2,white)
  }
  box(X-87,88,174,23,lit);box(X-8,91,16,19,shade)
  box(0,107,W,35,lit)
  layer(63,.24,(x,i)=>{dot(x,116,55,'#93a2c2',8+i%8);dot(x+9,120,54,lit,10)})
  layer(104,.55,(x,i)=>{
   let y=91+i%4*6
   line(x,139,x+3,y,3,white)
   for(let s of [-1,1]){line(x+2,y+18,x+s*12,y+10,2,white);line(x+s*12,y+10,x+s*17,y,1,white)}
   box(x-14,139,24,2,far)
  })
 }else if(n===5){
  // Elevated sky-battle view of Fake Karakura: wide blue sky, low distant towers, full tiled roofs, upper windows, no stone walls.
  layer(121,.09,(x,i)=>{
   for(let j=0;j<6;j++)dot(x+7*j,24+i*19%34,6+j%3*4,'#fffefa',4+j%3*4)
   box(x-12,28+i*19%34,65,4,'#d5f2ff')
  })
  layer(19,.09,(x,i)=>block(x,92+i*37%24,18,far,base+'70'))
  layer(39,.22,(x,i)=>block(x,106+i*23%20,37,shade,i%3?far:lit))
  layer(76,.32,(x,i)=>{
   const y=114+i*13%10,roof=['#426797','#b64e3c','#365878'][i%3]
   box(x,y,65,142-y,'#fff1cc');box(x+48,y,17,142-y,'#ceb991')
   for(let k=0;k<16;k++){
    box(x+12-k,y-16+k,41+2*k,1,k%4?roof:shade)
    box(x+13-k,y-16+k,3,1,lit)
   }
   box(x-5,y,76,3,shade);box(x,y+3,65,3,'#daad7c')
   // Top row of windows visible beneath the eaves; stone walls are below the frame.
   for(let a=0;a<2;a++){
    let u=x+6+22*a,v=y+9,wh=Math.min(14,142-v)
    if(wh>2){
     box(u,v,16,wh,shade);box(u+1,v+1,14,Math.max(1,wh-3),'#7fc1d5')
     box(u+7,v,2,Math.max(1,wh-1),white)
     if(wh>7)line(u+2,v+7,u+6,v+2,1,'#cfffff')
    }
   }
   box(x+51,y-20,5,20,shade);box(x+42,y-19,22,1,shade)
  })
  layer(154,.42,x=>{
   box(x,73,4,69,shade);box(x-9,77,22,2,shade)
   for(let j=0;j<154;j++)for(let a=0;a<2;a++)box(x+j,76+a*6+9*sin(j*Math.PI/154),1,1,shade)
  })
 }else if(n===6){
  layer(126,.05,(x,i)=>{
   for(let j=0;j<48;j++)box(x+j*2,24+i*37%45-j*.23,3,1+sin(j*.064)*3,'#dcf7ff90')
  })
  layer(48,.11,(x,i)=>{
   let h=66+i*23%13
   for(let j=0;j<53;j++){
    const w=7+floor(j*.93)
    box(x-w,h+j,w*2,1,'#a7a69a');box(x-w,h+j,w,1,'#ccc9b6')
    box(x+w*.4,h+j,3+j*.4,1,'#8d8e87')
   }
  })
  for(let z=0;z<2;z++)layer(z?52:34,z?.3:.16,(x,i)=>{
   let y=(z?96:82)+i*17%9,w=z?52:34
   box(x,y,w,142-y,z?'#b09b72':'#b4ad96')
   for(let j=0;j<w;j+=4){
    let q=(i*17+j*7)%13
    box(x+j,y+q*.36,4,142-y,z?['#836d55','#c1ae7e','#d8c78e','#a38e66'][q%4]:'#d4cbb0')
    box(x+j,y,4,q+3,z?'#eddfa9':'#ece7d1')
    box(x+j,y+q+3,1,9+q,'#f6edc0')
   }
   box(x,y-2,w,3,'#f7edc9');box(x,y+1,3,140-y,'#746650')
  })
 }else if(n===7){
  // Pixel-art moonlit Xcution mansion matching the attached reference image.
  const skyTop='#141926',skyMid='#1e3162',skyLow='#2b55a8'
  const treeDk='#0d121d',treeMd='#172230',treeLt='#25374a'
  const wallDk='#4b5c62',wallMd='#677d82',wallLt='#8ba2a4',wallHi='#b0c2bf'
  const roofDk='#565a4c',roofMd='#7c8067',roofHi='#a4a788'
  const winDk='#2a2829',winFrame='#485a60',doorDk='#6b4c32',doorLt='#96704c'
  const bushDk='#34464b',bushMd='#526b6e',bushLt='#7a9696'
  const lawnDk='#1f2a31',lawnMd='#32424a',pathMd='#54666c',pathLt='#778c8f'
  // Layered night sky band & subtle drifting cloud wisp.
  for(let y=0;y<96;y+=3)box(0,y,W,3,band(skyTop,y<54?skyMid:skyLow,y<54?y/54:(y-54)/42))
  for(let i=0;i<28;i++)box(wrap(i*137-d*.025,W),i*19%52,1,1,sin(t*1.8+i)>.4?'#d8e6f8':'#5c78a8')
  const mx=round(W*.61)
  const cloud=(cx,cy,cw)=>{
   box(cx,cy,cw,4,'#3e5478');box(cx+5,cy-3,cw-10,4,'#556f94');box(cx+11,cy-5,cw-22,3,'#6b88ad')
  }
  cloud(wrap(mx-56-t*1.4,W+80)-40,14,38)
  cloud(wrap(mx+86-t*1.1,W+80)-40,26,28)
  // Soft rounded forest tree clusters flanking left & right across the horizon.
  const tree=(cx,base,r,tall)=>{
   box(cx-3,base-tall,6,tall,treeDk)
   dot(cx,base-tall+4,r,treeDk,round(r*.88))
   dot(cx-round(r*.45),base-tall+13,round(r*.72),treeMd,round(r*.68))
   dot(cx+round(r*.45),base-tall+11,round(r*.76),treeDk,round(r*.7))
   dot(cx,base-tall+16,round(r*.65),treeLt,round(r*.5))
   box(cx-round(r*.6),base-tall+10,round(r*.35),3,treeLt)
  }
  layer(76,.18,(x,i)=>{
   if(abs(x-mx)<118)return
   tree(x,118,22+(i%3)*4,64+(i%4)*7)
  })
  // Immediate framing trees just behind the mansion's left & right edges.
  tree(mx-110,118,27,82)
  tree(mx-136,118,21,62)
  tree(mx+106,118,25,78)
  tree(mx+134,118,22,66)
  // Moonlit lawn spanning full width behind the road.
  box(0,112,W,30,lawnDk)
  for(let i=0;i<38;i++){
   box(wrap(i*53-d*.35,W),114+(i*13)%26,9+(i%5)*4,2,i%3?lawnMd:'#42545c')
  }
  // Left moonlit rock silhouette on the lawn.
  box(mx-98,121,24,4,wallDk);box(mx-94,118,16,4,wallMd);box(mx-91,117,9,2,wallLt)
  // Distant straight lawn hedge behind the trees on the right.
  box(mx+80,104,W-mx,12,'#141d26')
  // --- Mansion structure centered at mx ---
  // Left annex wing (two stories with dark multi-pane windows).
  box(mx-95,62,38,54,wallDk);box(mx-95,62,38,2,wallLt)
  // Sloped left annex roof.
  for(let j=0;j<8;j++)box(mx-98+j*2,62-j,42-j*2,1,j%2?roofDk:roofMd)
  // Two gridded windows on left wing.
  for(const wy of [73,94]){
   box(mx-84,wy,13,13,winFrame);box(mx-83,wy+1,11,11,winDk)
   for(let gx=3;gx<11;gx+=3)box(mx-83+gx,wy+1,1,11,winFrame)
   for(let gy=3;gy<11;gy+=3)box(mx-83,wy+gy,11,1,winFrame)
  }
  // Tall octagonal turret tower rising behind the left side of the roof.
  box(mx-63,21,20,32,wallDk);box(mx-56,21,6,32,wallMd);box(mx-63,21,2,32,wallLt)
  for(let j=0;j<13;j++){
   const tw=round(j*.88)+1
   box(mx-53-tw,8+j,tw*2,1,j<6?roofHi:roofMd)
   box(mx-53-tw,8+j,round(tw*.7),1,roofDk)
  }
  box(mx-53,3,1,6,wallHi) // turret spire finial
  // Warm arched glowing window inside the turret.
  box(mx-57,26,8,10,winFrame);box(mx-56,27,6,8,doorDk);box(mx-55,28,4,6,'#b89866')
  // Twin chimneys above the hipped main roof.
  for(const cx of [mx-24,mx+34]){
   box(cx-3,24,7,14,wallMd);box(cx-3,24,2,14,wallLt);box(cx-4,23,9,2,wallHi)
  }
  // Main hipped roof with moonlit sheen across the right ridge.
  for(let j=0;j<20;j++){
   const hw=46+j*2
   box(mx+2-hw,30+j,hw*2,1,j===0?wallDk:roofDk)
   if(j>0){
    box(mx-6,30+j,hw-4,1,j%4?roofMd:roofDk)
    box(mx+8+round(j*.7),30+j,round(hw*.62),1,j<12?roofHi:roofMd)
   }
  }
  // Main two-story facade body.
  box(mx-68,50,140,66,wallDk);box(mx-66,52,136,64,wallMd)
  // Upper dark recessed veranda interior.
  box(mx-62,55,128,24,winDk);box(mx-62,55,128,3,'#1a1e26')
  // Lower dark recessed porch interior.
  box(mx-62,86,128,28,winDk);box(mx-62,86,128,3,'#1a1e26')
  // Subtle arched windows inside upper & lower verandas.
  for(const wx of [-54,-38,-8,10,28,48]){
   box(mx+wx,60,9,17,'#222428');box(mx+wx+1,59,7,1,'#222428')
   box(mx+wx+1,62,7,12,'#363438');box(mx+wx+4,60,1,16,winFrame)
   if(wx!==-8&&wx!==10){
    box(mx+wx,91,9,18,'#222428');box(mx+wx+1,90,7,1,'#222428')
    box(mx+wx+1,93,7,13,'#343032');box(mx+wx+4,91,1,17,winFrame)
   }
  }
  // Iconic warm golden-brown double front doors.
  box(mx-11,88,26,28,wallMd);box(mx-9,90,22,26,doorDk)
  box(mx-7,92,8,22,doorLt);box(mx+3,92,8,22,doorLt)
  box(mx-6,94,6,8,doorDk);box(mx+4,94,6,8,doorDk)
  box(mx-6,104,6,8,doorDk);box(mx+4,104,6,8,doorDk)
  box(mx-1,103,1,2,wallHi);box(mx+4,103,1,2,wallHi) // door handles
  // Sweeping upper cornice & curved projecting central balcony overhang.
  box(mx-72,49,148,4,wallLt);box(mx-72,49,148,1,wallHi)
  box(mx-28,47,60,4,wallLt);box(mx-22,45,48,3,wallHi)
  // Upper-to-lower sweeping balcony balustrade (curved center bay).
  box(mx-70,79,144,6,wallMd);box(mx-70,79,144,2,wallLt)
  box(mx-30,80,64,7,wallLt);box(mx-26,78,56,2,wallHi);box(mx-28,85,60,2,wallDk)
  // Slender white colonnade columns spanning upper veranda & lower porch.
  for(const colX of [-65,-52,-30,-17,-5,9,21,34,56,69]){
   const curved=colX>=-20&&colX<=24
   box(mx+colX,52,2,27,curved?wallHi:wallLt)
   box(mx+colX,85,2,29,curved?wallHi:wallLt)
   box(mx+colX-1,52,4,2,wallHi);box(mx+colX-1,85,4,2,wallHi)
  }
  // Stone front steps & porch threshold directly beneath the double doors.
  box(mx-16,113,36,4,wallMd);box(mx-14,112,32,2,wallLt);box(mx-17,116,38,2,wallDk)
  // Row of rounded moonlit bushes hugging both sides of the front porch.
  for(const bx of [-68,-54,-40,-26,24,38,52,66]){
   dot(mx+bx,111,8,bushDk,6);dot(mx+bx-1,109,6,bushMd,4);box(mx+bx-3,106,5,2,bushLt)
  }
  // Perspective moonlit stone walkway leading straight toward the foreground curb.
  for(let y=117;y<142;y++){
   const k=(y-117)/24,hw=round(16+k*32)
   box(mx+2-hw,y,hw*2,1,pathMd)
   box(mx+2-hw+3,y,hw*2-6,1,y%4?pathLt:pathMd)
   box(mx+2-hw,y,2,1,wallLt);box(mx+hw,y,2,1,wallLt)
  }
 }else{
  // Wandenreich ice spires against a blood-red sky.
  dot(X,55,41,'#ff9687');dot(X,55,38,'#d61e3b')
  layer(20,.13,(x,i)=>box(x,61+i*37%44,18,82,far))
  function spire(x,y,r){
   for(let h=0;h<142-y;h++){
    const w=Math.min(r,floor(h*.32))
    box(x-w,y+h,w+1,1,lit);box(x+1,y+h,w,1,'#7890cf')
   }
   box(x-1,y-7,2,12,glow);box(x-4,y-4,8,2,glow)
   box(x-r-2,y+3*r,r*2+5,3,white)
   for(let i=-1;i<=1;i++)box(x+i*5-1,y+3*r+6,3,18,shade)
  }
  for(let i=-3;i<=3;i++)spire(X+i*22,15+abs(i)*16,i?10:16)
  box(X-80,103,160,39,lit);dot(X,118,13,shade);box(X-13,118,27,24,shade)
  for(let j=0;j<10;j++)box(X-78+j*16,98,9,6,white)
  layer(29,.37,(x,i)=>{
   let h=12+i*11%23
   for(let j=0;j<h;j++){box(x+j*.27,141-j,(h-j)*.44,1,'#819cde');box(x+j*.27,141-j,2,1,glow)}
  })
 }
 box(0,142,W,32,ink);box(0,142,W,2,n===7?'#8ba2a4':white);box(0,144,W,9,far);box(0,154,W,5,shade)
 layer(43,1,x=>{box(x,144,2,9,ink);box(x+2,144,1,8,lit);box(x+7,151,19,1,shade);box(x+11,161,29,2,shade)})
 if(n!==7)for(let j=0;j<42;j++){
  let rise=n===2
  box(wrap(j*133-d*.6-t*12,W),wrap(j*71+t*(rise?-17:11),141),n===3?1+j%2:2+j%3,1+j%2,n===3?"#ffeec440":n===6?"#fff7df80":n===1?'#ffa3c6':glow)
 }
 spiritCast(n,X,W,t,d)
 return top
}
// Shared pixel profile. All faces use the runner's eye line and dark stepped outline.
function profile(x,y,t,hair,shine,skin,eye,style='short',dir=-1){
 const X=a=>x+dir*a
 const mark=(a,b,w,h,c)=>box(X(a)-(dir<0?w-1:0),y+b,w,h,c)
 const stroke=(a,b,c,d,w,color)=>line(X(a),y+b,X(c),y+d,w,color)
 dot(x,y,10,ink,10);mark(-4,-5,14,12,ink);mark(-3,6,11,3,ink)
 mark(-5,-5,13,11,skin);mark(-2,5,9,3,skin);mark(-3,6,3,1,'#dd9273')
 const sharp=style==='wild',long=style==='long'
 for(const edge of [1,0]){
  let c=edge?ink:hair
  dot(X(-1),y-6,10+edge,c,7+edge)
  mark(-11-edge,-6,7+edge,11+edge,c)
  if(sharp)for(let j=-3;j<=3;j++)stroke(j*3,-7,j*4-3,-14-abs(j%2)*3+abs(j),3+edge*2,c)
  if(long)stroke(-8,-2,-10,11,5+2*edge,c)
  stroke(-5,-6,-4,3,4+edge*2,c)
  stroke(-1,-8,1,style==='swept'?-4:1,3+edge*2,c)
  stroke(4,-8,sharp?6:9,-4,3+edge*2,c)
 }
 stroke(-8,-7,-4,-10,2,shine);mark(-3,-11,4,2,shine)
 mark(-10,-4,2,4,shine);mark(-4,2,2,3,skin)
 if(style==='bob')stroke(-6,1,-8,9,3,hair)
 mark(1,-2,7,7,skin);mark(3,-1,5,5,"#ffffff");mark(5,-1,2,5,ink);mark(5,1,2,2,eye)
 mark(3,-2,6,1,ink);mark(5,5,2,1,ink)
 if(t%4<.13){mark(3,-1,5,4,skin);mark(3,1,5,1,ink)}
}
// Indexed sprites adapted from the supplied sheet. Dots are transparent.
const sheet12={
 "rukia": [
  [
   "#010101",
   "#050000",
   "#00000a",
   "#070700",
   "#050507",
   "#050309",
   "#050409",
   "#0a0a00",
   "#09070a",
   "#07070e",
   "#0a0911",
   "#0d0c13",
   "#0f0d18",
   "#15141e",
   "#1b1927",
   "#211e25",
   "#22212e",
   "#24232b",
   "#3b241d",
   "#262437",
   "#292931",
   "#2d2c35",
   "#2f2f39",
   "#352f33",
   "#31303a",
   "#363541",
   "#3f3e4c",
   "#505060",
   "#685755",
   "#835945",
   "#5c5b6c",
   "#5f5d70",
   "#656476",
   "#696779",
   "#6a6979",
   "#706e73",
   "#797274",
   "#a67153",
   "#807b7c",
   "#8c888b",
   "#c78d66",
   "#c38e70",
   "#d89e78",
   "#b0aeaf",
   "#e0ad87",
   "#c1b3ad",
   "#c0bec0",
   "#f2bd93",
   "#c3c2c4",
   "#f1c198",
   "#d4d1d1",
   "#fdd2af",
   "#fed5ad",
   "#fed9b5",
   "#e4e2e2",
   "#f6e6db",
   "#f6eee7",
   "#faf9f9",
   "#fdf9f7",
   "#fdfcfc"
  ],
  [
   "..................99999.......",
   "................99aaaaa99.....",
   "...............9dcmlourcd9....",
   "..............9bllmlllovua9...",
   ".............9cumllllllovua9..",
   "............9aywlmmoollbpuq99.",
   "............9axwxyxyull0gkxc9.",
   "...........9dqqvwxxvlkdt8gqe9.",
   "...........9dpmmpmmllk0G0flp9.",
   "...........9dmllmmkld0QQE00k9.",
   "...........9ddmlk0l00f64I00k9.",
   "............96ef9k1FIWaUG00o9.",
   ".............9999vdLRRgTL3q9..",
   "..............999op0RRRRR0e9..",
   ".............9drf9dp4QRR8g9...",
   "............9duh99996997a69...",
   ".............9999omm0G9999....",
   "...............9lldll0J99.....",
   "..............96llkbll8l99....",
   ".............9alkll9llak99....",
   "............9blklll99hhh9b9...",
   "............9elklml999999mb9..",
   "............9ekXVVX9OKXX9899..",
   "............9eX0BE499Db0X99...",
   ".............950QQI9l838XLd9..",
   ".............99sQQP999999Nc9..",
   "...........9999aQQG9kk9h999...",
   "..........9acHV9ii99kk9k19....",
   "........99ccVVz9999kll9k999...",
   "......99bbVXKc9999kll99k9k99..",
   ".....99dVVVe999ll9kkl99k9k9...",
   "...99dcVVCb999llk9llk99k9k99..",
   "..9cbVVS999.9clllkll9.9ml9mc9.",
   ".9cVVMe29..9dlll0lll99blm9lc9.",
   "9gXVea99...9klld0lla99flk9ld9.",
   "9jgb99.....99ll9llm9.9fll9ld9.",
   ".999........9999llm9.9fkk999..",
   "............9cD9999...999ACc9.",
   "............9dXVVV59.9bKXVVK69",
   "............9ddddc69.9abcccc49",
   ".............999999...9999999."
  ]
 ],
 "orihime": [
  [
   "#010101",
   "#050101",
   "#07070e",
   "#0a060c",
   "#060814",
   "#0c0a15",
   "#1c0d0f",
   "#120f1c",
   "#191625",
   "#3c1609",
   "#26212a",
   "#58210b",
   "#473d42",
   "#853312",
   "#842f27",
   "#983d13",
   "#97401f",
   "#aa4718",
   "#9a423c",
   "#655e60",
   "#bf551c",
   "#ab4345",
   "#b04f49",
   "#d86922",
   "#787478",
   "#c05351",
   "#d0645e",
   "#f0812d",
   "#f28430",
   "#f68a33",
   "#d68957",
   "#f58e36",
   "#969193",
   "#f98e35",
   "#fa8f35",
   "#ca8d6a",
   "#fc973c",
   "#9d999c",
   "#b09c92",
   "#eb7f79",
   "#fea24b",
   "#aaa7a8",
   "#f98b89",
   "#e6a97f",
   "#b5b1b2",
   "#fb928d",
   "#f8a593",
   "#d1bcaf",
   "#f7bb91",
   "#faba96",
   "#c9c7c7",
   "#fed7ae",
   "#fed8b3",
   "#fedcba",
   "#ebdada",
   "#fce4d3",
   "#fcdae7",
   "#fee8eb",
   "#f6f6f6",
   "#f8f8f8"
  ],
  [
   ".............222222......",
   "...........2285422522....",
   "..........2755txttt352...",
   ".........27srsxxttttt22..",
   "........22kEtsttvvtttA72.",
   "........25AEEEhEAxxtxA32.",
   ".......25AAnnEAEyfAybyA72",
   ".......27ykKVhxvftybzfv72",
   ".......22tKVqUsftxbHM9v82",
   ".......25xhULdrfhb0NM1s72",
   ".......23tnd9dr9zV2Rz0t82",
   "......27rskbPhtHRV0Rz0c2.",
   "......22rrkbPgsQRRQQP272.",
   "....227tsskd6frRQQRQP22..",
   "...275yxsrhd9bsiMQQR52...",
   "..22xxtkshhd00s622222....",
   ".25ytthsshd1ppgvpi32.....",
   "2a1yyhsrhh0mGJDgGll22....",
   "22yxfnsrhb6JJGDeJJDG22...",
   "22y9frrhh0DGJGeqJJDG22...",
   "22y0srfhh1iipp1llll622...",
   ".271shhhdd0ee0ipJJl22....",
   ".251r2hhdd3RN0elGJp152...",
   "..22s2hhb5zRm0ocaaa0H52..",
   "...2722k32QQQ0WXXWW1R52..",
   "....2.2524RQz0XXwWB0H52..",
   ".......2.2221SWWwWFI22...",
   "........22oowWXWBWBW02...",
   ".......25FSXwWWWIWjW22...",
   ".......25WXBWWXBXWjW22...",
   "......25XXWBWWXFWWjWF22..",
   ".....25WWXBWXWXBWWjOX22..",
   ".....27WXWFXWWBWWXjIW22..",
   "......25WwXXXXBWWWjOX22..",
   ".......222wXWXjXWW3I42...",
   "......21jz2222222231a2...",
   "......27XXXX52.27LXWX82..",
   "......25888822.27778782..",
   ".......222222...222222..."
  ]
 ],
 "byakuya": [
  [
   "#010101",
   "#0a0000",
   "#070202",
   "#030307",
   "#070007",
   "#050505",
   "#080800",
   "#080505",
   "#060509",
   "#09060c",
   "#07070e",
   "#0b0a09",
   "#0b0911",
   "#0f0d14",
   "#13111a",
   "#171521",
   "#1d1c27",
   "#222128",
   "#26252e",
   "#2a2932",
   "#2d2c34",
   "#31303a",
   "#3b3a48",
   "#4c4a59",
   "#58585e",
   "#5d5d6f",
   "#766054",
   "#767377",
   "#777579",
   "#858283",
   "#bd8460",
   "#928f91",
   "#9b9799",
   "#cf946d",
   "#96a1a1",
   "#a19e9f",
   "#a79f9b",
   "#a8a6a7",
   "#e0a476",
   "#cfb29e",
   "#b9bebd",
   "#e9bb98",
   "#c9c8c8",
   "#e0c7b6",
   "#fbcca2",
   "#d2d4d4",
   "#fed4ac",
   "#fed7b0",
   "#d9d9da",
   "#d3dede",
   "#fedab7",
   "#feddbc",
   "#e2e2e1",
   "#e7e5e5",
   "#fee9d5",
   "#eeeeed",
   "#ecf0ef",
   "#eef2f1",
   "#f6f6f6",
   "#f9f9f9"
  ],
  [
   "...................aaa.........",
   ".................aaed8aaa......",
   "................add0TQddda.....",
   "...............acJWXvtWVdaa....",
   "..............acljjioXvvXsea...",
   ".............acgee9jieXWvXtga..",
   "..............aXXXXcjheWdzkaa..",
   ".............aarsrznmkj9mmimca.",
   "...........aa9XWXWcjnh0cgndmha.",
   "..........aenB0edGmlkeLK0hnfma.",
   "..........acaanhhgfjgCLLI0m5ma.",
   "...........aaaniheb5hL7c5ui0ja.",
   "...........acpihfcFhiOSaPu05ka.",
   "..........afojhhe0OLwPPOOL88ja.",
   ".........ajpfdlfe05xHPOPPOdaja.",
   "........a9l00mff00070FPOPaaaea.",
   "...aaaaaaac0mgf08BNWG71aaa..a..",
   "..adcRMMaa0nfh5vXXXyWXu5pca....",
   ".aeXWWWWXXc850XW005XBymB0ya....",
   "afWWWWXWXXWXXXG07jh0XJ2q0Vea...",
   ".adXWGdeEVVUUGg0jjj5QWg0etha...",
   ".aaXGdaa9aUVEj5jjjk0zWhilega...",
   ".acVea..aa8000cjjjj0EX0ji0Efa..",
   "..aea...anld00kjjj80XW0gi0Eda..",
   "...a...adnde0kkjjj57WX0000sla..",
   "......adpcaa7kkkjk0kXE0BXBaGfa.",
   "......a8gaaahhXXXX0BX70XkWaGda.",
   ".......aaadtXXdIx17XW6WWaWawAfa",
   ".........addaaKKI5wXoaTWaXaaWfa",
   "..........aa.aKLK0XWbaaa.a.aXfa",
   "...........aaaaaazWX5jkhajaaia.",
   "..........a3wwvvvWWW5kjaaja1ca.",
   "........aahXWzXXgWWW0kkaaiala..",
   ".......a4dWXwXWWgXX0dka.ajala..",
   ".......agXXXWWWdXWW0jja.ajajaa.",
   ".......a8eacXWXnWWa2jja.ajj5kfa",
   "........aaac08oXWWaaja..akk0jfa",
   "..........adiiaaaaiaka..akk0kfa",
   "...........aaaajhjjaja..alk03a.",
   "...........afznaaaa.a...aaa4iaa",
   "...........agXWWWfa....aeEERRha",
   "...........aggfgffa....afgeffha",
   "............aaaaaa......aaaaaa."
  ]
 ],
 "grimmjow": [
  [
   "#010000",
   "#000007",
   "#040206",
   "#050505",
   "#040904",
   "#090709",
   "#07070e",
   "#0b0a13",
   "#13111e",
   "#1a1928",
   "#212029",
   "#2c282e",
   "#242e4a",
   "#704d3b",
   "#555256",
   "#3d4e74",
   "#795f54",
   "#3f6191",
   "#6e6b74",
   "#4a6c9f",
   "#996d56",
   "#567bb3",
   "#b77a59",
   "#8c8789",
   "#c0815d",
   "#6086ba",
   "#688fc4",
   "#9b928f",
   "#c99371",
   "#a39fa1",
   "#a8a5a6",
   "#aba7a9",
   "#83acdc",
   "#e5aa7e",
   "#b3b1b2",
   "#bbb9bd",
   "#f3ba8e",
   "#9ec3f0",
   "#ccc9c9",
   "#fcc99a",
   "#a6c9f2",
   "#abcbf2",
   "#aaccf5",
   "#accef5",
   "#fdd1a7",
   "#b2d2f5",
   "#b5d3f5",
   "#b1d3fa",
   "#b6d4f6",
   "#b5d4f8",
   "#b9d5f6",
   "#b8d6f9",
   "#b3d8fd",
   "#bbd8f8",
   "#bdd9f9",
   "#badafd",
   "#bfddfc",
   "#edeced",
   "#f6f6f6",
   "#f9f8f9"
  ],
  [
   ".........66..........",
   ".....66.69766666.....",
   "....67766cU783786....",
   "....67Qb56JNR7a66....",
   "..6662jNJMqKKKJ5666..",
   ".6876KJqFOPKOOMO6686.",
   ".67TNOJJKKSqSRqPqT66.",
   "..66pOMJKJRNpPhqJK66.",
   ".67wJqqGBwpppEjLp6c6.",
   "69JGHFplllisfjjfGE596",
   ".67ppEEEBlsDDsi7lJ26.",
   "..61pqppqhDDDDAd2E26.",
   ".68qqjc7hhDA05Ab2w26.",
   "..661lbohssDcIx2686..",
   "...68l6AXXXXIDD3696..",
   "..68f9j4tryuDII766...",
   "...66666XWrkII76.....",
   "....626a0gX6666......",
   "...68zXaa3km6626.....",
   "..67WWuWWy3xm486.....",
   "..63XWWCWW0DAoz66....",
   ".67WWWXrXW0DmD026....",
   "6b2XXWz0XX3moo0a6....",
   "66XWCr0tWW0DAs0V66...",
   "67XXWz3tW0o50x3yi76..",
   ".69Vab004gxb5g04e66..",
   "..66aoD55775570x66...",
   "..636DDI5XWWWVtd66...",
   "...66dDx0WWWWrW56....",
   "....66m0WWWWCnW016...",
   "...68t3WWWWW2eXW6....",
   "...62tXWWWWu0uWW26...",
   "..67tWWWWWW5uuWWt66..",
   "..62WXWWWWW0uuWWX76..",
   ".67XXWWtWXu0uuXvX56..",
   "67rWWXWXWW6nuuWuXu76.",
   "6bXWWWtWXV6vuuWuXX86.",
   "6a8CWXtXWt6vvuXuXe76.",
   ".66630tXVt66vuX6666..",
   "..6ev036666.666bn966.",
   ".69XXXX866..68zXWX86.",
   ".68999886...68888886.",
   "..666666.....666666.."
  ]
 ],
 "ulquiorra": [
  [
   "#000000",
   "#000000",
   "#000000",
   "#000000",
   "#000000",
   "#000200",
   "#110f13",
   "#26232a",
   "#252529",
   "#323233",
   "#373737",
   "#3a3939",
   "#393a3a",
   "#3c3b3b",
   "#6d6362",
   "#5f7165",
   "#7a6a61",
   "#827a7a",
   "#8e8e8e",
   "#919090",
   "#a3a6a5",
   "#c6c6c5",
   "#c8c7c6",
   "#d1c6c2",
   "#ccc7ca",
   "#e5e5e5",
   "#f2f1ed",
   "#fffffc",
   "#ffffff",
   "#ffffff",
   "#ffffff",
   "#ffffff"
  ],
  [
   ".........................",
   "..........gggg.........ff",
   ".........bnnnneee.....f.h",
   "........ameen.m.mhe.fhe.h",
   "........64776o.g.ngddde.h",
   ".......5877776..f..nbe.nf",
   "......58879984f.ol.h...h.",
   "......488888764..oc..nf..",
   "......488888773f.ooohg...",
   ".....26677786749.frrng...",
   ".....2667786e403o9rrre...",
   "....1666776hre0fo65ere...",
   "....4246771mrqe3go53rg...",
   "....5.4971gh113g531ennf..",
   "...5..2981nglfflng23bef..",
   "......4982nngfmqrrn1kb...",
   ".....64482hngrqqrr13cf...",
   ".....6..2482gnqqrg0e..f..",
   ".........9c43gnng3a0bbf..",
   ".......beiaijj9djhac.....",
   "......ajikorkji9ipjaa....",
   "......cprqorrrpjrslkc....",
   ".....dlsssqsssskssqlb....",
   "....aosssiqsssslsshlk52..",
   "...disttidlttttkttdi5k2..",
   "...citttd9dhlqqdpjb2k2...",
   "...cdottm9b05200002f2....",
   "....acktth0204004125f5...",
   ".....akph0o00jjhlih555...",
   ".....ado2plbhmtqtptlc....",
   ".....642dcbklttquupuki...",
   "....336jmmuuluuiqupupk...",
   "...5339mmqupuuqimupuulj..",
   "..3453kmouupuulcjuvovpj..",
   "..3349mlpvmvvpicjvvkpqk..",
   ".05pdkmmvvlvvoiacovijab..",
   ".0..cmmmvlvvvkb09kib9d...",
   "....acjpvivvpja011ddh.a..",
   ".....aed9cvvjdb.133551a..",
   ".....c111a9cb1...........",
   ".....coqaqj91............",
   "......bbib91............."
  ]
 ],
 "shinji": [
  [
   "#030302",
   "#0c0b0b",
   "#1b0e07",
   "#121212",
   "#20201f",
   "#361c0f",
   "#381c12",
   "#3c2111",
   "#3b1f16",
   "#2d2723",
   "#3c2c20",
   "#3c3125",
   "#4c2d1b",
   "#323231",
   "#363635",
   "#3a3939",
   "#3d3d3d",
   "#573c26",
   "#6d3c22",
   "#494441",
   "#6e4835",
   "#8b4220",
   "#86472e",
   "#784f39",
   "#a04d28",
   "#83563e",
   "#b05729",
   "#98603a",
   "#9a6947",
   "#b26b36",
   "#ce722e",
   "#b17c4c",
   "#cf7d3f",
   "#ad8b6a",
   "#e58b33",
   "#e08c40",
   "#ea9439",
   "#c49764",
   "#ec993f",
   "#d19f6a",
   "#a19f9e",
   "#dda271",
   "#e7b77f",
   "#ceb9a6",
   "#f2c583",
   "#e7c69c",
   "#f5ce8a",
   "#f8d18b",
   "#f8d390",
   "#f3cb9f",
   "#cbcac8",
   "#f7d494",
   "#f8d9a1",
   "#fad9ab",
   "#ded8ce",
   "#fbdfba",
   "#fdf0c7",
   "#fdf2cf",
   "#f1f0ef",
   "#fdf5e1"
  ],
  [
   ".............npppppppp........",
   "...........9pRVQRLMLLKnk......",
   "..........bTUUPMLMMMLMMMsh....",
   ".........ksUUURMPMMMMMMMLsh...",
   ".........nVUUUUUVPLMPPMMLPh...",
   "........bIUxUUUUVVURQTUKMUTp..",
   ".......hpTDvPTUPUUVVNJUUVUXp..",
   ".......hIQvKLLLLTPKUJFUVVVUp..",
   ".......hIFvMLMBKLMvPGGTBUKGRn.",
   ".......kMvLKIKsMMKpPGBKsMPsPn.",
   "......nBLvMKBLsKLKnIDBKsLMsPn.",
   ".....9IIIPPKvKsKLPkhpBIrLPrMn.",
   ".....aKKvMPvKLsKLLnzthksMKpMn.",
   "....bsIIILKvLLvKKKnGDBE6kGsIh.",
   "....kKIkKLBBMFvKLMkGNWW1wisk..",
   "....kIpnLIsKKDvMLLkJTXW2JF0...",
   ".......kknnFKBsKMMkTTTRRRT0...",
   "...........0kphnPPkTTTTTTr4...",
   "............0czhkkwTTTRND0....",
   "...........0i2BGFvvwRTTN0.....",
   "........010iqc2GFFF0aGT0......",
   "......50outiqqq0TN012000......",
   ".....0iuuoCqmqq2HJ0l22........",
   ".....0AAAwCCloo01011q52.......",
   ".....0CAAAoCACC0f490ut2.......",
   "....0oACCClCAAA04ee1iuo0......",
   "....0qqAACiAqACC0fediul20.....",
   "....0qqAAyiuoACA0eff0cyu2.....",
   "....0qqAAAmq1CAA0ffd1hzm0.....",
   "...0uCCAACm1lyAC0fed1czl0.....",
   "..0uACCCAyi0AACA0eee1iy0......",
   ".0lCCooooA0luzAy0eef37q0......",
   "0oAyl225810oowAi0eee901y0.....",
   "0lAq8ooyAyl0qzA0feddd41Cl0....",
   ".07oooCCAAC1ouA03443332tCi0...",
   "..0ooAACAuu0ool00000001iqCi...",
   "...0qAAy000iql1OWWWEWW000w0...",
   "...0ACy0wJG0701WWWWEWW1GG00...",
   "....0550NTTT01900110010GN0....",
   "......281TTb0dd3f11f43g011....",
   ".......60FJ0ded1e11f93gf00....",
   ".........00fed13e11f93ff30....",
   "........01fff114f13g43gg1g0...",
   "........01ef333f411g43gg1f0...",
   ".......0ggf1113g310fffgg3f0...",
   ".......0gg311dgf110ffggg1g0...",
   ".......0gg13gfe1100ge33g1g0...",
   ".......0gj3gffe1101gd33g1g0...",
   ".......0ggfgg41100ef913g1g0...",
   "......00gffff41101gg413g1g0...",
   ".....01ffgg1e31101fg113g1g0...",
   "....0ffggf13g41003g1113g1g0...",
   "...0gggf133ge3100j1114fg3d0...",
   "..0eef31111g310.011114gfg0....",
   ".09ff41111fg310.01114ee9g0....",
   ".0eee31111gg10...0119fd3e0....",
   ".0g311131ggg10...013ggd1e0....",
   ".0311111fgg110...0fff913g00...",
   "..011fffff130....0ff4111gg0...",
   "..03ffffff110...0ge111111gg0..",
   ".09ggfffff110...0311111111g0..",
   ".0fedeedfe101....0111110001...",
   ".10001000001.....000000EOO11..",
   "..0OS3SSO10.......10111ESj313.",
   "..0WWSOSOW0........0OOOO0OSWS0",
   "...0000011..........0000.3000."
  ]
 ],
 "hiyori": [
  [
   "#060303",
   "#0d0908",
   "#180a09",
   "#211913",
   "#321311",
   "#2f2219",
   "#521516",
   "#372b1f",
   "#522620",
   "#67191d",
   "#701f20",
   "#4f3b2d",
   "#861e20",
   "#684635",
   "#9e2425",
   "#7a3f31",
   "#b22324",
   "#784e3b",
   "#bb2a29",
   "#b72c2d",
   "#7d5c43",
   "#c52d2b",
   "#c22e2e",
   "#cc2c2b",
   "#b43c36",
   "#ca322f",
   "#7b6354",
   "#cf3835",
   "#a06a48",
   "#d14d4a",
   "#8a7c6f",
   "#b37d4c",
   "#aa7f56",
   "#af7e54",
   "#bb8756",
   "#cb8d56",
   "#b7906e",
   "#cb9a61",
   "#d88a73",
   "#d39f63",
   "#daac6d",
   "#ddac77",
   "#e2ab87",
   "#bab3b0",
   "#e8bb83",
   "#c7c2c1",
   "#f1cb8e",
   "#e7bfae",
   "#f4d09b",
   "#f5d3b0",
   "#d8d6d5",
   "#fad7b4",
   "#fae0b4",
   "#fae1c0",
   "#e8e1d9",
   "#fcecbf",
   "#fceec5",
   "#fcf0ce",
   "#f2efee",
   "#f9f9f8"
  ],
  [
   "..........7b.........................",
   "........3FTMAb...............2.......",
   ".........5DQVVx7............7B7......",
   "..........5FMTUwb...........bKF3.....",
   ".....kqqqqqsDKUVd...........bVI3b77..",
   "..bFLVUUUVUTBETTI1.........3MTybKKMzb",
   ".2BNTKIIVUTUKFEUV75..355555sTFvIUVF7.",
   "..557dBDDETUTQETDre3dQTTQKdfoEIVVB7..",
   "......3BMTUTTUVcnnr4TTUKIKKx7eTTD3b..",
   ".....hMVUVUTUTR6gni6UTTVTEMQM8gMTVB5.",
   "...7xUVTIIFVUTTs6c8FUUTUDVTTUEbBMFTM5",
   "...dVVKDDBTUUQCgr6zDETUDTUUUDzvbMDkvz",
   "..3Mzd77xTTTIy9ng8ITQFFDTUUhsUUbMMb5.",
   ".3B75..5VTIBFEfa7zFUTUzUUThEvsUbxNF7.",
   "......5TVIBzID7vDDEETQyVVdzKKdVs5vF3.",
   "......vTIy7wFk7DDDEEFvQUhyRRRdzT35x..",
   ".....3FQv77Eh77DDDDddsUksGBIPdBM5....",
   ".....7Kx3.5y3.bDDDhGRsBsIuqdzhFh5....",
   ".....5B5...7..bkDDdRFPhMMXS4Dhd2.....",
   "...............3kEhMPPdPRXWfPf1......",
   "................0bEhhRkPPPRPPM0......",
   "..............00ng11kzPPPPPRP1.......",
   "...........50aoW6ii6uDDFRPPN1........",
   "...........1oLXrl6n9qNC01NR30........",
   "..........0gXGpmpae1NM005103.........",
   "..........0gXGmpll90Pv090............",
   ".........04XCtm9en1oCe0e01...........",
   "........02tXrmm96p1JfH0cp0...........",
   ".......0cOXllig09aHXOS0lm0...........",
   "......0CXWrlme24e1XXXX0r42...........",
   "......1XCca6640cl1XXXJ0n0............",
   ".......1Xplc206i2JJJJ0a61............",
   ".......0mXliic0i1JJJ00p60............",
   "......0nnmi9cc0e1XXO00pli1...........",
   "......0ene0001e0SXXH10c6n2...........",
   ".......0e0zFk2g1WJJWS00041...........",
   "........00NRPA1OXXXOu1GM1............",
   ".........00RQQR000000hPP1............",
   "........0eS1RS0cplicp410.............",
   "........0Xne02allnnmmpm0.............",
   ".......1eXimcaapp44lllmm00...........",
   ".......0Xrpllpppg04lllllmi0..........",
   ".......0Xlppllp40.00966llni0.........",
   "......0cXlppple0...04eicmnnr0........",
   ".....12XXllppj0.....0cc99nnm0........",
   "....21tXlmlmgc0......009lppp0........",
   "....4rXCnnlm64.......0anllpa0........",
   "...0XXte9990.........0lllll2.........",
   "...0Xt999990........6llllnec2........",
   "..01Wm999990........4lllll6n0........",
   "..1n8aa99g60........06nll4602........",
   ".0n9oSSOig0..........0p200g0.........",
   ".0atOSSOO0............0sIG0..........",
   "..00000A1.............0IVX0000.......",
   "..0OXXH1.............0qOO11OXX.......",
   ".0HSSSS0.............0a321OXXOO1.....",
   "0impjjm0.............0jmGgLSOJJ0.....",
   "1SXWWWS0.............0WSHppmjjm0.....",
   "2SWWWXO0.............0WSHSWWWWO0.....",
   ".000001...............003111011......"
  ]
 ],
 "aizen": [
  [
   "#07070e",
   "#353636",
   "#3a3942",
   "#393846",
   "#513831",
   "#3c3945",
   "#3d3b42",
   "#4a3c37",
   "#3c3b48",
   "#3d3c46",
   "#563a31",
   "#403d44",
   "#424240",
   "#3e3c4b",
   "#563e37",
   "#593e36",
   "#434248",
   "#533f3c",
   "#573f39",
   "#5c3e36",
   "#43434c",
   "#45454a",
   "#484549",
   "#47444c",
   "#484946",
   "#62433a",
   "#63453a",
   "#4a4850",
   "#4e4a4d",
   "#63473e",
   "#4d4b51",
   "#66483c",
   "#66473e",
   "#6a473e",
   "#744636",
   "#6b483f",
   "#6c4a3f",
   "#515054",
   "#6b4b41",
   "#4f4e5b",
   "#524f57",
   "#6e4b40",
   "#6e4f3d",
   "#704c3e",
   "#6e4d41",
   "#555459",
   "#734f43",
   "#545361",
   "#57555d",
   "#765246",
   "#7b5447",
   "#7d5548",
   "#805849",
   "#7f594a",
   "#935c43",
   "#966245",
   "#b77c57",
   "#fdd9b6",
   "#e4e2e2",
   "#f9f8f9"
  ],
  [
   "...............000.....................0000..............",
   "..............00000...................000000.............",
   ".............00WXX00.................010XX000............",
   ".............00UUUX00................00XUUX00............",
   ".............00XXXX00................00XXXX00............",
   ".............00WXX00.....0000000......00XX00.............",
   "..............000W00....000000000.....0U000..............",
   "...............00X000..000ewCIFH000..00X00........0......",
   ".....0000......00XX00.00hAF111xOP000.00X0.......0000.....",
   "....00XXU0.....002X000011aCFz114QR0.00XX00.....00XX00....",
   "....0WXXX00.....00XX00iqja4KKv114NO000XX0.....00XXXX00...",
   "....0VRMU00.....00XX00011111tp0101P00XXX00....00XRRX00...",
   "....0WXXX0000...00XXX014111f10U0U0p0XXXW0....000XXXX00...",
   "....00110XV000...00XX00111110VV0V040XXX00..000MX0Ml00....",
   ".....0000WXX0000.00XXX011000S000U010XXX000000XXX0000.....",
   "........00XXXX00000XXW010VG1UV0VU00XXXX0000XXXX00........",
   "........00XXXXXX000WX0010VU4VV0VU00XXX100XXXXXX00........",
   ".........00XXXXXXX00XX00000VVVVVV0XXXV0XXXXXXX00.........",
   "..000....00XXXXXXXX00XXU000TUVVVU0XXX0XXXXXXXX00....00...",
   ".00000....00XXXXXXXX1BX0VXXW0UVV0XXX0XXXXXXXX00....0000..",
   "000XX00...00XXXXXXXXX0U0mUVW1y0000X0XXXXXXXXX0....00XX00.",
   "00XXXX00...00XXXXXXXXX100XXX1WU0XX0XXXXXXXXX00...00XXXX00",
   "00XUUW0000.000XXXXXXXX0LD0XXM000XW0XXXXXXXX000.0000XUUX00",
   "001XX1R00000000XXXXXX0MWW0UXMWX0X10XXXXXXX00000000UMXX00.",
   ".0000XXXXX000000XXXXW1W8d10XM100X0M0WXXXW000000XXXX0000..",
   "..0001XXXXXXXXW000XX0928200XM1W0X0230XX000XXXXXXXXX000...",
   "....00MXXXXXXXXXX1011k1R010XU100X0011001XXXXXXXXXX00.....",
   "....00EXXXXXXXXXXXW011W0000XR000X00WW0XXXXXXXXXXXX00.....",
   ".....00XXXXXXXXXXXu0XX00sW0XUUXRX0W0X70XXXXXXXXXX00......",
   ".....00XXXXXXXXXXX0VV00XXU1W0X0WWMXX0V0XXXXXXXXXX00......",
   "......00XXXXXXXXXU0V00WXXUX11X0X0X1XX000WXXXXXXX00.......",
   "......00XXXXXXXU00000XXXWWXc00.00XUXXX0000XXXXXX00.......",
   ".......00XXXXU00UU0XXXXWUXXo01000XXUXXX0U000WXX00........",
   "........000000UUU0XXXXXUUXW001010XXUXXXX0UUU0000.........",
   "........0000WXXU0XXXXXXUWXX0010100XUXXXXX0UXXb000........",
   ".......000XXXXU0XXXXXXUXXXX0110100XXUXXXXX0UXXXW00.......",
   "......000XXXXU0XXXXXXXUXXXX0100100XXRXXXXXX0UXXXX00......",
   ".....01UXXXX60XXXXXXXRXXXM00100100XXXMXXXXXX00WXXU00.....",
   "....00gXXXX00MXXXXXXX0WXXU00100100XXXMUXXXXXX000XX00.....",
   "...00UXXX1000XXXXXXX5XXXXM01100100XXXX0XXXXXX0000XX00....",
   "...00UXJ0000XXX00XXX1XXXW0010.01010XXXXrXX00XX0000X00....",
   "..001XX00000XX0000XX0XXXW0010.01010XXXXnXX000X0000WX10...",
   "..002W000001X00.000XXXXXW0110.01010WXXXXW0000000.00X10...",
   "..001W000.0000...0000XXXW0110.010100XXX0000.0010.00X10...",
   "..00100...000.....0000000000...0000.0000.0...000..0110...",
   "..0010.....0........00UUUU0...00UUU0000.......0....000...",
   "...000.............00XXXXX00..00XXXXX00.............0....",
   "....0..............000000000..00000000...................",
   "....................0000000....000000...................."
  ]
 ]
}
const SHEET_KEYS='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
function sheetActor(name,x,foot,t,scale,flip=true){
 const [palette,rows]=sheet12[name],w=rows[0].length,h=rows.length
 const breathe=sin(t*2.6+x*.01)>.2?1:0
 const width=round(w*scale),height=round(h*scale)
 for(let j=0;j<height;j++){
  const row=rows[Math.min(h-1,floor((j+.5)*h/(height+(j<height*.64?breathe:0))))]
  for(let a=0;a<width;){
   const index=i=>row[floor((i+.5)*w/width)]
   const c=index(a)
   let b=a+1
   while(b<width&&index(b)===c)b++
   if(c!=='.')box(x-round(width/2)+(flip?width-b:a),foot-height+j+1,b-a,1,palette[SHEET_KEYS.indexOf(c)])
   a=b
  }
 }
}
function spirit(name,x,foot,t,scale=1){
 if(name==='ulquiorra'&&batch3Art.ulquiorra){
  drawPlfSprite(batch3Art.ulquiorra,x,foot,1,false)
  return
 }
 if(name==='aizen'&&batch3Art.aizen){
  drawPlfSprite(batch3Art.aizen,x,foot,1,true)
  return
 }
 if(name==='yhwach'&&batch3Art.yhwach){
  drawPlfSprite(batch3Art.yhwach,x,foot,1,true)
  return
 }
 if(name!=='yhwach'){
  const flip=name!=='shinji'
  sheetActor(name,x,foot,t,scale,flip)
  if(name==='ulquiorra'){
   box(x-5,foot-32,3,1,'#00c980');box(x-4,foot-31,1,4,'#11835d')
  }
  return
 }
 scaledAt(0,0,round(x),round(foot),scale,()=>{
 const snow='#fafbff',wind=round(2*sin(3*t))
 // A windblown, eye-covered mantle, white collar and long dark hair.
 const black='#0a0913',gold='#f8e78e',fold='#242136'
 for(let i=0;i<50;i++){
  let width=round(13+i*.47),r=round(5*sin(i*.22+t*3))
  box(-10-i*.16,-47+i,width+10+r,1,black)
 }
 for(let j=0;j<7;j++){
  let a=14+j*4+round(3*sin(t*2+j)),b=-64+j*9
  line(3,-23,a,b,10,black);line(a,b,a+6,b-10,5,black)
  line(a+6,b-10,a+12,b-16+wind,2,black)
  for(let k=0;k<2;k++){
   let h=a-2-k*7,v=b+5+k*9
   dot(h,v,3,gold,5);dot(h,v,1,black,3);box(h-1,v-3,2,1,white)
  }
 }
 for(let i=0;i<12;i++){
  let a=i*4-17,b=round(4*sin(t*3+i))
  line(a,-8,a+6+b,3+b,5,black);line(a+6+b,3+b,a+16+b,5+b,2,black)
 }
 for(let j=0;j<4;j++)line(4+j*5,-20,10+j*6,-4+wind,1,fold)
 for(let s of [-1,1]){
  limb(0,-14,5*s,1,5,'#242439')
  line(s*12,-37,0,-20,5,snow);line(s*10,-35,0,-23,2,'#c1c5d0')
 }
 box(-1,-21,2,15,snow)
 dot(0,-45,12,black,14);dot(-2,-42,8,'#b18b65',10)
 for(let s of [-1,1]){
  line(0,-56,s*9,-45,6,black);line(s*9,-46,s*12,-35,4,black)
  line(0,-54,s*7,-47,1,'#413849')
  line(s*2,-44,s*7,-46,2,black)
  box(s*4-2,-43,3,1,'#f05754')
  line(-2,-39,s*8,-37,3,black)
  line(s*8,-37,s*10,-34,2,black)
 }
 line(1,-55,-5,-43,2,black);line(0,-43,-2,-40,1,'#755541')
 box(-4,-36,7,1,white);line(-4,-34,0,-30,3,'#674637')
 line(4,-34,0,-30,3,'#674637');box(-1,-33,2,4,'#372532')
 })
}
function spiritCast(n,X,W,t,d=0){
 const ground=(name,x,s)=>{dot(x,140,15,'#20182f66',2);spirit(name,x,139,t,s)}
 if(n===0){spirit('rukia',X-14,42,t,1);ground('orihime',X-83,1.13)}
 if(n===1)ground('byakuya',X,1.1)
 if(n===2){
  const f=Math.min(1,1.25-1.25*cos(t*Math.PI/4))
  spirit('grimmjow',X+10-f*21,68+f*31+sin(t*3)*3,t,.76+.47*f)
 }
 if(n===3){ground('shinji',X-40,.78);ground('hiyori',X+13,.76)}
 if(n===4)ground('ulquiorra',X-43,1.19)
 if(n===5)drawFktCrowd(W,t,d)
 if(n===6)spirit('aizen',X,92+sin(t*2)*4,t,1.32)
 if(n===7&&batch3Art.ginjo){
  const sp=batch3Art.ginjo,gx=round(W*.46),gy=140
  dot(gx,141,15,'#0d142077',2)
  // Gentle 1px upper-body breathing bob while legs, boots, and sword tip stay firmly grounded.
  const lift=sin(t*2.4)<0?-1:0,x0=round(gx-sp.w/2),y0=round(gy-sp.h)
  for(let i=0;i<sp.spans.length;i++){
   const [x,y,w,c]=sp.spans[i]
   const fx=sp.w-x-w,dy=y<28?lift:0
   ctx.fillStyle=c;ctx.fillRect(x0+fx,y0+y+dy,w,1)
   if(lift&&y===28)ctx.fillRect(x0+fx,y0+y-1,w,1)
  }
  // Periodic silver glint sliding vertically along Ginjo's broad Cross of Scaffold blade.
  const p=(t*.45)%1
  if(p<.35){
   const gyGlint=y0+28+round((p/.35)*19),bx=x0+round(sp.w*.24)
   box(bx,gyGlint,4,1,'#eef8ffcc')
  }
 }
 if(n===8)spirit('yhwach',batch3Art.yhwach?Math.min(W-44,round(W*.82))+round(sin(t*.91)*5):W*(.32+.055*sin(t*.91)),batch3Art.yhwach?76+4*sin(t*1.8):92+6*sin(t*1.8),t,1.04)
}
