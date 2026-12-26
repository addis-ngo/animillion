const tiers=['common','uncommon','rare','mythic','legendary'],meters=[100,300,600,850,1000]
function norm(s){return s.replaceAll('♀','female').replaceAll('♂','male').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}
function edits(a,b){
let M=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i||j))
for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
M[i][j]=Math.min(M[i-1][j]+1,M[i][j-1]+1,M[i-1][j-1]+Number(a[i-1]!==b[j-1]))
if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])M[i][j]=Math.min(M[i][j],M[i-2][j-2]+1)}
return M[a.length][b.length]}
function match(q,input){
let a=norm(input),min=4,best=null
if(!a)return {}
const canonical=new Set(),alias=new Set(),bareMatches=new Set(),short=new Set()
const person=q.category==='casts'||q.category==='specific'&&/member|captain|student|hero|hashira|homunculus|alchemist|espada/i.test(q.prompt)
for(let ans of q.answers){
 const words=[ans.name,...ans.aliases]
 for(let index=0;index<words.length;index++){
let word=words[index],b=norm(word);if(a===b)(index===0?canonical:alias).add(ans)
const bare=word.replace(/\s*\([^)]*\)\s*$/u,'')
if(bare!==word&&a===norm(bare))bareMatches.add(ans)
let len=Math.min(a.length,b.length),cap=len<4?0:len<8?1:len<13?2:3
if(!cap||absDiff(a.length,b.length)>cap)continue
let n=edits(a,b)
if(n>cap||n*4>Math.max(a.length,b.length))continue
if(n<min){min=n;best=ans.name}else if(n===min&&best!==ans.name)best=null
}
 if(person&&a.length>=3){
  const parts=ans.name.replace(/\s*\([^)]*\)\s*$/u,'').split(/[\s-]+/u)
  if(parts.length>1&&parts.some(part=>norm(part)===a))short.add(ans)
 }
}
if(canonical.size===1)return {ans:[...canonical][0]}
if(canonical.size>1)return {ambiguous:true}
if(alias.size===1)return {ans:[...alias][0]}
if(alias.size>1)return {ambiguous:true}
if(bareMatches.size===1)return {ans:[...bareMatches][0]}
if(bareMatches.size>1||short.size>1)return {ambiguous:true}
if(short.size===1)return {ans:[...short][0]}
return {hint:best,ambiguous:!best&&min<4}}
function absDiff(x,y){return Math.abs(x-y)}
function questions(bank,day){
let pools=['casts','letters','themes','specific'].map((c,i)=>{
let p=bank.prompts.filter(x=>x.category===c),seed=2007+i
for(let j=p.length-1;j;j--){seed=seed*16807%2147483647;let z=seed%(j+1);[p[z],p[j]]=[p[j],p[z]]}
let start=day*(i?1:3)+Math.floor((day+3-i)/4)
return Array.from({length:(i?1:3)+Number(day%4===i)},(_,j)=>p[(start+j)%p.length])})
let out=pools.flat();return out.slice(day%7).concat(out.slice(0,day%7))}
function play(bank,state,cmd,now=Date.now(),selectedQuestions=null){
const estOff=-18000000
let day=Math.floor((now+estOff)/86400000),s=state||{day,rows:[],total:0,deadline:0}
if(!selectedQuestions&&s.day!==day&&(s.rows.length===7||!s.deadline&&!s.rows.length||now>=day*86400000-estOff+900000))return play(bank,null,{action:'sync'},now)
let i=s.rows.length,q=(selectedQuestions||questions(bank,s.day))[i],msg='',suggest=''
if(i<7){
let valid=cmd.index===i&&cmd.day===s.day
if(valid&&cmd.action==='start'&&!s.deadline)s.deadline=now+25000
if(s.deadline&&(now>=s.deadline||valid&&['answer','skip'].includes(cmd.action))){
let expired=now>=s.deadline
let graceAnswer=expired&&valid&&cmd.action==='answer'&&now<=s.deadline+3000
let typed=String(cmd.input||'').slice(0,100)
let {ans,hint,ambiguous}=cmd.action==='skip'||(expired&&!graceAnswer)||!typed.trim()?{}:match(q,typed)
let miss=ans?'':expired?"Time's Up":cmd.action==='skip'?'Skipped':''
if(miss||ans){
let points=ans?meters[tiers.indexOf(ans.rarity)]:0
s.rows.push({prompt:q.prompt,name:miss||ans.name,tier:ans?.rarity||'',points});s.total+=points;s.deadline=0
}else if(hint)suggest=hint
else msg=ambiguous?'Try a more specific name.':'Not in today’s list. Try another spelling or answer.'
}}
return {state:s,now,prompt:s.deadline?q.prompt:'',suggest,msg}}
if(typeof module!=='undefined')module.exports={play,questions,match,norm}
