const OK_ORIG=['https://fiorebuonook-sketch.github.io','http://localhost:8765','http://localhost:8766'];
const TTL=60*60*24*120; // 120 días desde la última actualización
const cors=o=>({'Access-Control-Allow-Origin':o,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'});
const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'seleccion';
const rnd=()=>{const a='abcdefghijkmnpqrstuvwxyz23456789';let s='';const b=crypto.getRandomValues(new Uint8Array(4));for(const x of b)s+=a[x%a.length];return s};
export async function onRequestOptions({request}){const o=request.headers.get('Origin')||'';return new Response(null,{status:204,headers:OK_ORIG.includes(o)?cors(o):{}})}
export async function onRequestPost({request,env}){
  const o=request.headers.get('Origin')||'';
  if(!OK_ORIG.includes(o))return new Response('No autorizado',{status:403});
  const h=cors(o);
  const txt=await request.text();
  if(txt.length>20e6)return Response.json({error:'Demasiado grande (sacá fotos subidas a mano)'},{status:413,headers:h});
  let b;try{b=JSON.parse(txt)}catch(e){return Response.json({error:'Datos inválidos'},{status:400,headers:h})}
  if(!b||!b.data||!Array.isArray(b.data.props)||!b.data.props.length)return Response.json({error:'Sin propiedades'},{status:400,headers:h});
  let id=String(b.id||'').toLowerCase().replace(/[^a-z0-9-]/g,'');
  if(id){if(!(await env.SEL.get(id,{type:'text'})))id=''}
  if(!id){for(let i=0;i<5;i++){const c=slug(b.nombre)+'-'+rnd();if(!(await env.SEL.get(c)))
    {id=c;break}}}
  b.data.actualizado=new Date().toISOString();
  await env.SEL.put(id,JSON.stringify(b.data),{expirationTtl:TTL});
  const url=new URL(request.url);
  return Response.json({id,url:url.origin+'/'+id},{headers:h});
}
