// Página que ve el cliente. Todo se dibuja en el navegador a partir de los datos guardados.
export const pagina=(head,json)=>`<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0e3430">
${head}
<style>
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth;scroll-padding-top:60px}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Arial,sans-serif;color:#1d2321;background:#f4f1f0;-webkit-text-size-adjust:100%}
a{color:inherit;text-decoration:none}
.w{max-width:560px;margin:0 auto;background:#fff;min-height:100vh;padding-bottom:20px}
.hero{background:var(--c);color:#fff;padding:22px 20px 22px;position:relative;overflow:hidden}
.hero.foto>*{position:relative}.hero.foto>.hbg,.hero.foto>.hov{position:absolute;inset:0;width:100%;height:100%}.hbg{object-fit:cover}
.hero.foto .hov{background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,.12) 35%,var(--c) 100%)}
.hero.foto small{margin-top:120px}.hero.foto h1,.hero.foto small,.hero.foto .brand{text-shadow:0 2px 10px rgba(0,0,0,.4)}
.brand{font-weight:800;letter-spacing:4px;font-size:14px}.brand span{display:block;font-size:8.5px;letter-spacing:5px;opacity:.75;font-weight:600;margin-top:2px}
.hero small{display:block;margin-top:46px;font-size:10px;letter-spacing:2.5px;font-weight:700;opacity:.8}
.hero h1{font-size:31px;line-height:1.08;margin-top:6px}
.fecha{opacity:.8;margin-top:8px;font-size:14px}
.tabs{position:sticky;top:0;z-index:5;background:#fff;display:flex;gap:6px;padding:10px 14px;border-bottom:1px solid #ece6e4;overflow-x:auto}
.tabs a{flex:none;padding:7px 14px;border-radius:20px;font-size:13px;font-weight:700;background:#f3efee;color:var(--c)}
.tabs a.on{background:var(--c);color:#fff}
.sec{padding:16px 14px 4px}
.h{font-size:11px;letter-spacing:2px;font-weight:800;color:var(--c);margin:6px 2px 12px}
.card{border:1px solid #ece6e4;border-radius:18px;overflow:hidden;margin-bottom:16px;background:#fff}
.car{position:relative;background:#1d2321}
.track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.track::-webkit-scrollbar{display:none}
.track>div{flex:0 0 100%;scroll-snap-align:center;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center}
.track img{width:100%;height:100%;object-fit:cover;display:block}
.track img.v{object-fit:contain;background:#fff}
.n{position:absolute;left:10px;top:10px;width:30px;height:30px;border-radius:50%;background:var(--c);color:#fff;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;z-index:2}
.cnt{position:absolute;right:10px;top:10px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;font-weight:600;padding:4px 10px;border-radius:12px;z-index:2}
.arr{position:absolute;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.9);font-size:20px;line-height:1;cursor:pointer;z-index:2;color:#1d2321}
.arr.l{left:8px}.arr.r{right:8px}
@media (hover:none){.arr{display:none}}
.hint{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.55);color:#fff;font-size:11.5px;padding:4px 10px;border-radius:12px;pointer-events:none;transition:opacity .4s}
.bd{padding:14px 16px 16px}
.tag{display:inline-block;background:var(--c);color:#fff;font-size:10px;font-weight:800;letter-spacing:1px;padding:4px 10px;border-radius:12px}
.tit{font-size:19px;font-weight:800;line-height:1.25;margin-top:8px}
.dir{font-size:13px;color:#666;margin-top:4px}
.pr{color:var(--c);font-weight:800;font-size:24px;margin-top:8px}
.exp{font-size:13px;color:#666}
.chips{display:flex;gap:18px;margin-top:10px;flex-wrap:wrap}.chips div{font-size:11px;color:#666}.chips b{display:block;font-size:17px;color:#1d2321}
details{border-top:1px solid #f0ebe9;margin-top:14px}
summary{list-style:none;cursor:pointer;padding:13px 0 2px;font-weight:700;color:var(--c);font-size:14.5px;display:flex;justify-content:space-between}
summary::-webkit-details-marker{display:none}
summary:after{content:"＋";font-weight:800}details[open] summary:after{content:"－"}
.desc{font-size:14px;line-height:1.6;white-space:pre-line;margin-top:10px}
.st{font-weight:800;font-size:14px;margin:16px 0 6px;color:var(--c)}
.tab div{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:7px 0;border-bottom:1px solid #f3efee}.tab span{color:#666}.tab b{text-align:right}
.feat{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.feat span{background:#f3efee;color:var(--c);font-size:12px;font-weight:600;padding:5px 10px;border-radius:12px}
.map{position:relative;overflow:hidden;border-radius:14px;background:#e8e6e0;margin-top:8px}
.gm{display:block;text-align:center;border:1.5px solid var(--c);color:var(--c);font-weight:700;font-size:14px;padding:10px;border-radius:12px;margin-top:10px}
.cmpw{overflow-x:auto;border:1px solid #ece6e4;border-radius:16px}
table{border-collapse:collapse;width:100%;font-size:13px}
th{padding:8px 4px 4px;min-width:74px}th a{display:block;position:relative;height:52px;border-radius:10px;overflow:hidden}th img{width:100%;height:100%;object-fit:cover}
th .n{width:22px;height:22px;font-size:11px;left:4px;top:4px;border-width:1.5px}
td{padding:10px 4px;text-align:center;border-top:1px solid #f0ebe9;white-space:nowrap}
td.l{text-align:left;color:#666;font-weight:600;padding-left:12px;position:sticky;left:0;background:#fff;font-size:12px}
td.b span{background:#e3efe9;color:var(--c);font-weight:800;border-radius:6px;padding:3px 6px}
.ley{font-size:12px;color:#777;margin:8px 4px 0}
.ag{display:flex;gap:14px;align-items:center;padding:18px 16px;background:#faf6f5;border:1px solid #ece6e4;border-radius:18px}
.ag img{width:64px;height:64px;border-radius:50%;object-fit:cover;flex:none}
.ag b{font-size:17px}.ag .o{color:#666;font-size:13px}.ag a{display:block;color:var(--c);font-weight:700;font-size:14px;margin-top:4px}
.nota{font-size:12px;color:#888;line-height:1.5;margin:14px 4px 0}
.lb{position:fixed;inset:0;background:#000;z-index:20;display:none;flex-direction:column}
.lb.on{display:flex}
.lb .track{flex:1;height:100%}.lb .track>div{aspect-ratio:auto;height:100%}.lb .track img{object-fit:contain}
.lb .x{position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.9);font-size:22px;z-index:3;cursor:pointer}
.lb .cnt{left:12px;right:auto;top:18px}
</style></head><body>
<div class="w" id="app"></div>
<div class="lb" id="lb"><button class="x" aria-label="Cerrar">×</button><span class="cnt" id="lbc"></span><div class="track" id="lbt"></div><button class="arr l" id="lbl">‹</button><button class="arr r" id="lbr">›</button></div>
<script type="application/json" id="data">${json}</script>
<script>
(function(){
var D=JSON.parse(document.getElementById('data').textContent),P=D.props,A=D.agente||{},C=A.color||'#0e3430';
document.documentElement.style.setProperty('--c',C);
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var num=function(s){s=String(s||'').replace(/[^\\d.,]/g,'');if(!s)return null;s=s.replace(/\\./g,'').replace(',','.');var x=parseFloat(s);return isFinite(x)&&x>0?x:null};
var fmt=function(x){return Math.round(x).toLocaleString('es-AR')};
var dirFull=function(d){return [d.dir,d.zona].filter(Boolean).join(' · ')};
var n=P.length;
var oficina=A.oficina||'Veltri Propiedades',pal=oficina.split(' ');
var brand='<div class="brand">'+esc(pal[0].toUpperCase())+(pal.length>1?'<span>'+esc(pal.slice(1).join(' ').toUpperCase())+'</span>':'')+'</div>';
var fecha=new Date(D.actualizado||Date.now()).toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'});
var zonas=P.map(function(d){return (d.zona||'').split(',')[0].trim()}).filter(Boolean);
var mismaZona=zonas.length===n&&zonas.every(function(z){return z===zonas[0]});
var titulo=D.titulo||(n===1?(P[0].titulo||'Propiedad seleccionada'):n+' propiedades'+(mismaZona?' en '+zonas[0]:' seleccionadas'));
function proy(lat,lng,z){var s=256*Math.pow(2,z),x=(lng+180)/360*s,si=Math.sin(lat*Math.PI/180),y=(0.5-Math.log((1+si)/(1-si))/(4*Math.PI))*s;return{x:x,y:y}}
function mapa(W,H,pts){pts=pts.filter(function(p){return p.lat!=null&&p.lat!==''});if(!pts.length)return '';
  var z=16;if(pts.length>1)for(;z>=8;z--){var Q0=pts.map(function(p){return proy(+p.lat,+p.lng,z)});var xs=Q0.map(function(q){return q.x}),ys=Q0.map(function(q){return q.y});if(Math.max.apply(0,xs)-Math.min.apply(0,xs)<=W-70&&Math.max.apply(0,ys)-Math.min.apply(0,ys)<=H-70)break}
  var Q=pts.map(function(p){return proy(+p.lat,+p.lng,z)}),xs=Q.map(function(q){return q.x}),ys=Q.map(function(q){return q.y});
  var cx=(Math.max.apply(0,xs)+Math.min.apply(0,xs))/2,cy=(Math.max.apply(0,ys)+Math.min.apply(0,ys))/2-(pts.length>1?0:14),x0=cx-W/2,y0=cy-H/2,t='';
  for(var tx=Math.floor(x0/256);tx<=Math.floor((x0+W)/256);tx++)for(var ty=Math.floor(y0/256);ty<=Math.floor((y0+H)/256);ty++)t+='<img src="https://tile.openstreetmap.org/'+z+'/'+tx+'/'+ty+'.png" alt="" style="position:absolute;left:'+(tx*256-x0)+'px;top:'+(ty*256-y0)+'px;width:256px;height:256px">';
  var used=[],mk='';pts.forEach(function(p,i){var x=Q[i].x-x0,y=Q[i].y-y0,k=0,OF=[[0,0],[-24,10],[24,10],[0,26],[-24,-16],[24,-16]],x1=x,y1=y;
    while(used.some(function(u){return Math.hypot(u[0]-x,u[1]-y)<26})&&k<5){k++;x=x1+OF[k][0];y=y1+OF[k][1]}used.push([x,y]);
    mk+=p.n?'<a href="#prop-'+p.n+'" style="position:absolute;left:'+(x-16)+'px;top:'+(y-16)+'px;width:32px;height:32px;border-radius:50%;background:'+C+';color:#fff;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px">'+p.n+'</a>'
    :'<svg width="34" height="44" viewBox="0 0 34 44" style="position:absolute;left:'+(x-17)+'px;top:'+(y-42)+'px"><path d="M17 43s15-16 15-27A15 15 0 0 0 2 16c0 11 15 27 15 27z" fill="'+C+'" stroke="#fff" stroke-width="3"/><circle cx="17" cy="16" r="5.5" fill="#fff"/></svg>'});
  return '<div style="position:absolute;left:50%;top:0;width:'+W+'px;height:'+H+'px;margin-left:'+(-W/2)+'px">'+t+mk+'</div><span style="position:absolute;right:0;bottom:0;background:rgba(255,255,255,.85);font-size:10px;color:#555;padding:1px 6px">© OpenStreetMap</span>'}
var gmaps=function(d){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(d.lat!=null&&d.lat!==''?d.lat+','+d.lng:dirFull(d))};
function onl(){return ' onload="if(this.naturalHeight>this.naturalWidth*.95)this.classList.add(\\'v\\')"'}
function carrusel(d,i){var f=d.fotos||[];if(!f.length)return '';
  return '<div class="car" data-i="'+i+'">'+(n>1?'<span class="n">'+(i+1)+'</span>':'')+'<span class="cnt"><span class="ci">1</span> / '+f.length+'</span>'+
  '<div class="track">'+f.map(function(u,k){return '<div><img src="'+esc(u)+'" alt="" referrerpolicy="no-referrer"'+(k>1?' loading="lazy"':'')+onl()+' data-k="'+k+'"></div>'}).join('')+'</div>'+
  (f.length>1?'<button class="arr l" aria-label="Anterior">‹</button><button class="arr r" aria-label="Siguiente">›</button>'+(i===0?'<span class="hint">Deslizá para ver más fotos →</span>':''):'')+'</div>'}
function tabla(d){var T=[['Tipo',d.tipo],['Superficie cubierta',d.cub&&d.cub+' m²'],['Superficie total',d.tot&&d.tot+' m²'],['Ambientes',d.amb],['Dormitorios',d.dorm],['Baños',d.banos],['Cocheras',d.coch],['Antigüedad',d.ant],['Orientación',d.or],['Expensas',d.exp]].filter(function(r){return String(r[1]||'').trim()});
  var ex=String(d.extra||'').split('\\n').map(function(s){return s.trim()}).filter(Boolean);var kv=[],ch=[];
  ex.forEach(function(s){var j=s.indexOf(':');if(j>0)kv.push([s.slice(0,j),s.slice(j+1).trim()]);else ch.push(s)});
  return '<div class="tab">'+T.concat(kv).map(function(r){return '<div><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join('')+'</div>'+(ch.length?'<div class="feat">'+ch.map(function(s){return '<span>'+esc(s)+'</span>'}).join('')+'</div>':'')}
function prop(d,i){var K=[[d.cub,'m² cub.'],[d.tot,'m² tot.'],[d.amb,'amb.'],[d.dorm,'dorm.'],[d.banos,'baños'],[d.coch,'coch.']].filter(function(k){return String(k[0]||'').trim()}).slice(0,4);
  var tieneMapa=d.lat!=null&&d.lat!=='';
  return '<article class="card" id="prop-'+(i+1)+'">'+carrusel(d,i)+'<div class="bd"><span class="tag">'+esc((d.op||'En venta').toUpperCase())+'</span><div class="tit">'+esc(d.titulo||d.tipo||'Propiedad')+'</div>'+
  (dirFull(d)?'<div class="dir">'+esc(dirFull(d))+'</div>':'')+'<div class="pr">'+esc(d.precio||'Consultar precio')+'</div>'+(d.exp?'<div class="exp">Expensas '+esc(d.exp)+'</div>':'')+
  (K.length?'<div class="chips">'+K.map(function(k){return '<div><b>'+esc(k[0])+'</b>'+k[1]+'</div>'}).join('')+'</div>':'')+
  '<details'+(n===1?' open':'')+'><summary>Ver descripción y características</summary>'+(d.desc?'<div class="desc">'+esc(d.desc)+'</div>':'')+'<div class="st">Características</div>'+tabla(d)+
  '<div class="st">Ubicación</div>'+(tieneMapa?'<div class="map mp" data-i="'+i+'" style="height:220px"></div>':'')+'<a class="gm" href="'+gmaps(d)+'" target="_blank" rel="noopener">Ver en Google Maps →</a></details></div></article>'}
function comparar(){var ant=function(s){s=String(s||'').toLowerCase();return /estrenar/.test(s)?0:num(s)};
  var F=[['Precio',function(d){return /usd|u\\$s/i.test(d.precio||'')?num(d.precio):null},'min',function(d){return String(d.precio||'—').replace(/^USD\\s*/i,'')}],
  ['Expensas',function(d){return num(d.exp)},'min',function(d){return d.exp||'—'}],
  ['m² cubiertos',function(d){return num(d.cub)},'max',function(d){return d.cub||'—'}],
  ['USD por m²',function(d){var p=/usd|u\\$s/i.test(d.precio||'')?num(d.precio):null,c=num(d.cub);return p&&c?p/c:null},'min',null],
  ['m² totales',function(d){return num(d.tot)},'max',function(d){return d.tot||'—'}],
  ['Ambientes',function(d){return num(d.amb)},'max',function(d){return d.amb||'—'}],
  ['Dormitorios',function(d){return num(d.dorm)},'max',function(d){return d.dorm||'—'}],
  ['Baños',function(d){return num(String(d.banos||'').match(/\\d+/))},'max',function(d){return d.banos||'—'}],
  ['Cocheras',function(d){return num(d.coch)},'max',function(d){return d.coch||'—'}],
  ['Antigüedad',ant,'min',function(d){return d.ant||'—'}]];
  var rows='';F.forEach(function(r){var v=P.map(r[1]),ok=v.filter(function(x){return x!=null});if(!ok.length)return;
    var uniq=ok.filter(function(x,i){return ok.indexOf(x)===i});var best=uniq.length>1&&ok.length>1?(r[2]==='min'?Math.min.apply(0,ok):Math.max.apply(0,ok)):null;
    rows+='<tr><td class="l">'+r[0]+'</td>'+P.map(function(d,i){var t=r[3]?r[3](d):(v[i]!=null?fmt(v[i]):'—');return '<td class="'+(best!=null&&v[i]===best?'b':'')+'"><span>'+esc(t)+'</span></td>'}).join('')+'</tr>'});
  return '<section class="sec" id="comparar"><div class="h">COMPARATIVA</div><div class="cmpw"><table><tr><th></th>'+P.map(function(d,i){return '<th><a href="#prop-'+(i+1)+'">'+((d.fotos||[])[0]?'<img src="'+esc(d.fotos[0])+'" alt="" referrerpolicy="no-referrer">':'')+'<span class="n">'+(i+1)+'</span></a></th>'}).join('')+'</tr>'+rows+'</table></div><p class="ley">En verde, el mejor valor de cada fila.</p></section>'}
var hayMapa=P.some(function(d){return d.lat!=null&&d.lat!==''});
var port=String(D.portada||'');port=n>1&&(port.indexOf('data:image/')===0||port.indexOf('https://')===0)?port:'';
var h='<header class="hero'+(port?' foto':'')+'">'+(port?'<img class="hbg" src="'+esc(port)+'" alt=""><div class="hov"></div>':'')+brand+'<small>'+(n>1?'SELECCIÓN DE PROPIEDADES':'PROPIEDAD SELECCIONADA')+'</small><h1>'+esc(titulo)+'</h1><div class="fecha">'+esc(fecha)+'</div></header>';
if(n>1)h+='<nav class="tabs"><a href="#props" class="on">Propiedades</a><a href="#comparar">Comparar</a>'+(hayMapa?'<a href="#mapa">Mapa</a>':'')+'<a href="#contacto">Contacto</a></nav>';
h+='<section class="sec" id="props">'+(n>1?'<div class="h">'+n+' PROPIEDADES</div>':'')+P.map(prop).join('')+'</section>';
if(n>1)h+=comparar();
if(n>1&&hayMapa)h+='<section class="sec" id="mapa"><div class="h">DÓNDE ESTÁN</div><div class="map mp" data-all="1" style="height:300px"></div></section>';
h+='<section class="sec" id="contacto"><div class="h">TU ASESORA</div><div class="ag">'+(A.foto?'<img src="'+esc(A.foto)+'" alt="">':'')+'<div><b>'+esc(A.nombre||'')+'</b><div class="o">'+esc(oficina)+'</div>'+(A.tel?'<a href="tel:'+esc(String(A.tel).replace(/[^\\d+]/g,''))+'">'+esc(A.tel)+'</a>':'')+(A.mail?'<a href="mailto:'+esc(A.mail)+'">'+esc(A.mail)+'</a>':'')+'</div></div>'+
 '<p class="nota">Las medidas son orientativas. Las definitivas surgirán del título de propiedad, planos y/o estado parcelario.</p></section>';
document.getElementById('app').innerHTML=h;
function dibujarMapas(){document.querySelectorAll('.mp').forEach(function(m){var W=m.clientWidth,H=m.clientHeight;if(!W||m.dataset.ok===String(W))return;m.dataset.ok=W;
  m.innerHTML=m.dataset.all?mapa(W,H,P.map(function(d,i){return{lat:d.lat,lng:d.lng,n:i+1}})):mapa(W,H,[P[+m.dataset.i]])})}
dibujarMapas();document.addEventListener('toggle',function(){dibujarMapas()},true);window.addEventListener('resize',dibujarMapas);
// carruseles
function idx(tr){return Math.round(tr.scrollLeft/tr.clientWidth)}
document.querySelectorAll('.car').forEach(function(c){var tr=c.querySelector('.track'),ci=c.querySelector('.ci'),hi=c.querySelector('.hint');
  tr.addEventListener('scroll',function(){ci.textContent=idx(tr)+1;if(hi)hi.style.opacity=0},{passive:true});
  var go=function(dl){tr.scrollTo({left:(idx(tr)+dl)*tr.clientWidth,behavior:'smooth'})};
  var l=c.querySelector('.arr.l'),r=c.querySelector('.arr.r');if(l)l.onclick=function(){go(-1)};if(r)r.onclick=function(){go(1)};
  tr.addEventListener('click',function(e){var im=e.target.closest('img');if(im)abrir(P[+c.dataset.i].fotos,+im.dataset.k)})});
// visor a pantalla completa (con botón atrás del celular para cerrar)
var lb=document.getElementById('lb'),lbt=document.getElementById('lbt'),lbc=document.getElementById('lbc'),tot=0;
function abrir(f,k){tot=f.length;lbt.innerHTML=f.map(function(u){return '<div><img src="'+esc(u)+'" alt="" referrerpolicy="no-referrer" loading="lazy"></div>'}).join('');lb.classList.add('on');document.body.style.overflow='hidden';
  requestAnimationFrame(function(){lbt.scrollLeft=k*lbt.clientWidth;lbc.textContent=(k+1)+' / '+tot});history.pushState({lb:1},'')}
function cerrar(){lb.classList.remove('on');document.body.style.overflow='';lbt.innerHTML=''}
lbt.addEventListener('scroll',function(){lbc.textContent=(idx(lbt)+1)+' / '+tot},{passive:true});
lb.querySelector('.x').onclick=function(){history.back()};
document.getElementById('lbl').onclick=function(){lbt.scrollTo({left:(idx(lbt)-1)*lbt.clientWidth,behavior:'smooth'})};
document.getElementById('lbr').onclick=function(){lbt.scrollTo({left:(idx(lbt)+1)*lbt.clientWidth,behavior:'smooth'})};
window.addEventListener('popstate',function(){if(lb.classList.contains('on'))cerrar()});
document.addEventListener('keydown',function(e){if(!lb.classList.contains('on'))return;if(e.key==='Escape')history.back();if(e.key==='ArrowRight')document.getElementById('lbr').click();if(e.key==='ArrowLeft')document.getElementById('lbl').click()});
// pestaña activa
var tabs=document.querySelectorAll('.tabs a');if(tabs.length&&'IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){tabs.forEach(function(t){t.classList.toggle('on',t.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-45% 0px -50% 0px'});
  ['props','comparar','mapa','contacto'].forEach(function(id){var el=document.getElementById(id);if(el)io.observe(el)})}
})();
</script></body></html>`;
