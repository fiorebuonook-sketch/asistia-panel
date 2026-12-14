import {pagina} from './_vista.js';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export async function onRequestGet({params,env,request,next}){
  const id=String(params.id||'').toLowerCase();
  if(!/^[a-z0-9-]{3,60}$/.test(id))return next();
  const raw=await env.SEL.get(id);
  if(!raw)return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Selección no disponible</title><body style="font-family:system-ui;background:#0e3430;color:#fff;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;margin:0;padding:24px"><div><b style="letter-spacing:4px">VELTRI PROPIEDADES</b><p style="opacity:.85">Esta selección ya no está disponible.<br>Pedile a tu asesora que te la vuelva a enviar.</p></div>`,{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}});
  const d=JSON.parse(raw);
  const n=d.props.length;
  const tit=d.titulo||(n===1?(d.props[0].titulo||'Propiedad seleccionada'):n+' propiedades seleccionadas');
  const of=(d.agente&&d.agente.oficina)||'Veltri Propiedades';
  const origen=new URL(request.url).origin;
  // si la asesora eligió una imagen de portada, esa es la que se ve al compartir el link
  const conPortada=n>1&&/^data:image\/(jpeg|png|webp);base64,/.test(d.portada||'');
  const img=conPortada?origen+'/img/'+id+'?v='+encodeURIComponent(d.actualizado||''):((d.props.map(p=>(p.fotos||[])[0]).find(u=>u&&/^https?:/.test(u)))||'');
  const desc=[d.props.map(p=>p.zona||p.dir).filter(Boolean)[0],(d.agente&&d.agente.nombre)].filter(Boolean).join(' · ');
  const url=origen+'/'+id;
  const head=`<title>${esc(tit)} · ${esc(of)}</title>
<meta property="og:type" content="website"><meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(tit)} · ${esc(of)}"><meta property="og:description" content="${esc(desc)}">
${img?`<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">`:''}
<meta name="robots" content="noindex,nofollow">`;
  const json=JSON.stringify(d).replace(/</g,'\\u003c');
  return new Response(pagina(head,json),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
