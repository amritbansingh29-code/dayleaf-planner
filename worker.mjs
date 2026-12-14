export default {async fetch(req,env){
 const u=new URL(req.url),id=req.headers.get('oai-authenticated-user-id')
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
 if(u.pathname!='/api/planner'){
 const asset=assets[u.pathname]
 return asset?new Response(asset[1],{headers:{'Content-Type':asset[0]+'; charset=utf-8','Cache-Control':'no-store'}}):new Response('',{status:404})
 }
 if(!id)return reply({},401)
 const key='planner/'+encodeURIComponent(id)+'.json'
 if(req.method==='GET'){
 const obj=await env.BUCKET.get(key)
 return reply(obj?{rows:await obj.json(),tag:obj.etag}:{rows:[],tag:null})
 }
 if(req.method!=='PUT'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return reply({},403)
 const {rows,tag}=await req.json()
 if(!Array.isArray(rows)||!rows.every(x=>Number.isSafeInteger(x.id)&&Number.isSafeInteger(x.rev)&&(x.item===null||x.item.id===x.id&&['title','details','time','day','kind','area'].every(k=>typeof x.item[k]==='string'))))return reply({},400)
 const result=await env.BUCKET.put(key,JSON.stringify(rows),{onlyIf:tag?{etagMatches:tag}:{etagDoesNotMatch:'*'}})
 return reply({},result?200:409)
}}
