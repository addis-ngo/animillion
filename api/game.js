const {play}=require('../public/rules'),bank=require('../bank.json')
const {randomUUID}=require('node:crypto')
const {readRedisConfig}=require('../server/redis')
const redisState=readRedisConfig()
const hasRedis=Boolean(redisState.config)
// MOCKED — in-memory fallback when Upstash Redis env vars are unset (lost on container sleep)
const memoryStore=new Map()
function readEntry(k){
 const entry=memoryStore.get(k)
 if(!entry)return null
 if(entry.exp&&Date.now()>=entry.exp){memoryStore.delete(k);return null}
 return entry
}
async function mockRedis(cmd,...args){
 const k=args[0]
 if(cmd==='GET'){const e=readEntry(k);return e?e.val:null}
 if(cmd==='INCR'){
  const e=readEntry(k),next=(e?Number(e.val):0)+1
  memoryStore.set(k,{val:String(next),exp:e?.exp||0})
  return next
 }
 if(cmd==='EXPIRE'){
  const e=readEntry(k)
  if(!e)return 0
  e.exp=Date.now()+Number(args[1])*1000
  return 1
 }
 if(cmd==='EVAL'){
  const key=args[2],expected=args[3],value=args[4]
  const current=readEntry(key)?.val||''
  if(current===expected){
   memoryStore.set(key,{val:value,exp:Date.now()+180000*1000})
   return 1
  }
  return 0
 }
 throw Error('Unsupported mock Redis command: '+cmd)
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return res.status(405).end()
 let id=req.headers.cookie?.match(/(?:^|; *)akr=([a-f0-9-]{36})(?:;|$)/)?.[1]
 const isHttps=req.secure||String(req.headers['x-forwarded-proto']||'').split(',')[0].trim()==='https'
 if(!id){id=randomUUID();res.setHeader('Set-Cookie','akr='+id+'; HttpOnly;'+(isHttps?' Secure;':'')+' SameSite=Lax; Path=/; Max-Age=31536000')}
 let key='run:v1:'+id
 async function redis(...args){
 if(!hasRedis)return mockRedis(...args)
 const r=await fetch(redisState.config.url,{method:'POST',headers:{Authorization:'Bearer '+redisState.config.token,'Content-Type':'application/json'},body:JSON.stringify(args)})
 let x=await r.json();if(!r.ok||x.error)throw Error('Storage unavailable');return x.result}
 let count=await redis('INCR',key+':'+Math.floor(Date.now()/10000))
 if(count===1)await redis('EXPIRE',key+':'+Math.floor(Date.now()/10000),30)
 if(count>35)return res.status(429).end()
 for(let i=0;i<5;i++){
 let prev=await redis('GET',key),result=play(bank,JSON.parse(prev),req.body||{})
 if(await redis('EVAL',"if (redis.call('get',KEYS[1]) or '')==ARGV[1] then redis.call('set',KEYS[1],ARGV[2],'EX',180000);return 1 end;return 0",1,key,prev||'',JSON.stringify(result.state)))return res.json(result)}
 res.status(409).end()
}
