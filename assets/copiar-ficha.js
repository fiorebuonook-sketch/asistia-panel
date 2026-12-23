(async()=>{
const T=s=>String(s==null?'':s).replace(/[ \t ]+/g,' ').trim();
const txt=s=>{const e=document.querySelector(s);return e?T(e.innerText):''};
const nf=n=>{const x=Number(String(n).replace(/[^\d.,]/g,'').replace(/\./g,'').replace(',','.'));return isFinite(x)&&x>0?(Math.round(x*100)/100).toLocaleString('es-AR'):''};
const nn=x=>x?Number(x).toLocaleString('es-AR',{maximumFractionDigits:2}):'';
const cap=s=>String(s||'').replace(/(^|\s)\S/g,c=>c.toUpperCase());
const old=document.getElementById('asistia-copia');if(old)old.remove();
const box=document.createElement('div');box.id='asistia-copia';
box.style.cssText='position:fixed;right:16px;top:16px;z-index:2147483647;background:#fff;color:#1d2321;font:15px/1.4 system-ui,Arial,sans-serif;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.3);padding:18px;width:320px;border-top:6px solid #0e3430';
box.innerHTML='<b style="font-size:16px">Asistia · Copiar ficha</b><div id="ac-m" style="margin:10px 0">Leyendo el aviso…</div>';
document.body.appendChild(box);const M=h=>box.querySelector('#ac-m').innerHTML=h;
const cerrar='<button id="ac-x" style="margin-top:8px;border:0;background:none;color:#666;cursor:pointer;font:inherit">Cerrar</button>';
const fin=()=>{const x=box.querySelector('#ac-x');if(x)x.onclick=()=>box.remove()};
let d=null;
try{
const h=location.hostname;
if(/argenprop\.com/.test(h)){
  const mas=[...document.querySelectorAll('a,button,div,span')].find(e=>/^\s*Ver \d+ fotos? m[aá]s\s*$/i.test(e.textContent)&&e.children.length<3);
  if(mas){mas.click();await new Promise(r=>setTimeout(r,1800));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}
  const html=document.documentElement.innerHTML;
  const ids=[...new Set(html.match(/static-content\/\d+\/[0-9a-f-]{36}/gi)||[])];const c={};ids.forEach(x=>{const f=x.split('/')[1];c[f]=(c[f]||0)+1});
  const fol=(Object.entries(c).sort((a,b)=>b[1]-a[1])[0]||[])[0];
  const fotos=ids.filter(x=>x.split('/')[1]===fol).map(x=>'https://www.argenprop.com/'+x+'.jpg');
  const lis=[...document.querySelectorAll('.property-main-features li, ul.property-features li')].map(e=>T(e.innerText)).filter(Boolean);
  const kv=k=>{const l=lis.find(s=>s.toLowerCase().startsWith(k.toLowerCase()+':'));return l?T(l.slice(l.indexOf(':')+1)):''};
  const fx=re=>{const l=lis.find(s=>re.test(s));return l?(l.match(/[\d.,]+/)||[''])[0]:''};
  const precio=txt('.titlebar__price');const pm=precio.match(/(USD|U\$S|\$)\s*([\d.]+)/i);
  const m=document.querySelector('[data-latitude]');
  const ll=v=>v?Number(String(v).replace(',','.')):null;
  const nombres=[...document.querySelectorAll('.form-details-heading, .property-contact__name, [class*=publisher] h2, [class*=publisher] h3, [class*=inmobiliaria], .form-details-heading a')].map(e=>T(e.innerText)).filter(s=>s&&s.length<80);
  const extra=lis.filter(s=>!/^(cant\.|precio|tipo de|sup\.|expensas|orientaci|antig)/i.test(s)&&!/^\d/.test(s)&&!/^(casa|departamento|ph|terreno|local|oficina)$/i.test(s)&&!/^(a estrenar|excelente|muy bueno|bueno|regular|norte|sur|este|oeste|noreste|noroeste|sudeste|sudoeste)$/i.test(s));
  const ant=lis.find(s=>/estrenar/i.test(s))?'A estrenar':(kv('Antigüedad')||((lis.find(s=>/^\d+\s*años?$/i.test(s))||'')));
  const op=/alquiler temporal/i.test(document.title)?'Alquiler temporario':(/alquiler/i.test(location.pathname)?'En alquiler':'En venta');
  d={fuente:'argenprop',link:location.href.split('?')[0].split('#')[0],op,tipo:kv('Tipo de Unidad')||lis[0]||'',titulo:txt('h1'),dir:txt('.titlebar__address'),zona:'',
    precio:pm?((pm[1]==='$'?'$ ':'USD ')+nf(pm[2])):precio,exp:kv('Expensas'),
    cub:fx(/cubierta/i),tot:fx(/terreno|total/i),amb:kv('Cant. Ambientes')||fx(/ambiente/i),dorm:kv('Cant. Dormitorios')||fx(/dormitorio/i),
    banos:kv('Cant. Baños')||fx(/baño/i),coch:kv('Cant. Cocheras')||fx(/cochera/i),ant,or:({N:'Norte',S:'Sur',E:'Este',O:'Oeste',NE:'Noreste',NO:'Noroeste',SE:'Sudeste',SO:'Sudoeste'})[kv('Orientación').toUpperCase()]||kv('Orientación'),
    desc:(document.querySelector('.section-description--content')||{}).innerText||'',extra:[...new Set(extra)],fotos,lat:m?ll(m.dataset.latitude):null,lng:m?ll(m.dataset.longitude):null,nombres};
  const pt=s=>[...document.querySelectorAll(s)].map(e=>T(e.textContent)).filter(Boolean);
  d.contacto={inmo:pt('.form-details-heading')[0]||nombres[0]||'',agente:pt('.property-contact__name')[0]||'',tel:pt('.form-detail-phone-number'),mail:''};
  const bc=[...document.querySelectorAll('.breadcrumb a, [class*=breadcrumb] a')].map(e=>T(e.innerText)).filter(Boolean);
  if(bc.length)d.zona=bc.slice(-2).reverse().map(x=>x.replace(/^(countries y barrios cerrados|barrios cerrados|countries)\s+en\s+/i,'').replace(/(^|\s)\S/g,c=>c.toUpperCase()).replace(/\s(De|Del|La|Las|El|Los|Y)\s/g,m=>m.toLowerCase())).join(', ').replace(/\bla Plata\b/,'La Plata');
}else if(/remax\.com\.ar/.test(h)){
  const st=document.getElementById('ng-state');if(!st)throw new Error('recargá la página (F5) y volvé a tocar el botón.');
  const S=JSON.parse(st.textContent);let o=null;
  for(const k in S){const v=S[k]&&S[k].b&&S[k].b.data;if(v&&v.totalRooms!==undefined&&v.photos){o=v;break}}
  if(!o||(o.slug&&!location.pathname.includes(o.slug)))throw new Error('recargá la página (F5) y volvé a tocar el botón.');
  const cur=(o.currency&&o.currency.value)||'USD';
  const gl=o.geo||{};const lab=x=>x&&(typeof x==='string'?x:(x.label||x.value||x.name))||'';
  const tipo=lab(o.type);const ops=lab(o.operation);
  const ya=o.yearBuilt?new Date().getFullYear()-o.yearBuilt:null;
  const nombres=[];const ag=o.associate||{};if(ag.name)nombres.push(ag.name);if(ag.office&&ag.office.name)nombres.push(ag.office.name);
  (o.listBroker||[]).forEach(b=>{if(b.name)nombres.push(b.name);if(b.office&&b.office.name)nombres.push(b.office.name)});
  [...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/(Col|CPI|CMCP\w*|CUCICBA)\s*\.?\s*\d+/.test(e.textContent||'')).forEach(e=>{const s=T(e.textContent);if(s.length<160)nombres.push(...s.split(/[,:]/).map(T).filter(x=>x.length>3))});
  const keep=['Vestidor','Jardín','Patio','Lavadero','Toilet'];const feats=(o.features||[]).filter(f=>f.category!=='environments'||keep.includes(T(f.value))).map(f=>T(f.value).replace(/^ComYAmen/,'')).filter(Boolean);
  d={fuente:'remax',link:location.href.split('?')[0].split('#')[0],op:/alquiler/i.test(ops)?'En alquiler':'En venta',tipo:tipo?tipo[0].toUpperCase()+tipo.slice(1).replace(/_/g,' '):'',
    titulo:T(o.title).toLowerCase().replace(/^./,c=>c.toUpperCase()),dir:T(o.displayAddress),zona:[...new Set([lab(gl.privatecommunitie)||lab(gl.neighborhood),lab(gl.citie)].filter(Boolean).map(cap))].join(', '),
    precio:o.priceExposure&&o.price?(cur==='USD'?'USD ':'$ ')+nn(o.price):'Consultar precio',
    exp:o.expensesPrice?((o.expensesCurrency&&o.expensesCurrency.value)==='USD'?'USD ':'$ ')+nn(o.expensesPrice):'',
    cub:o.dimensionCovered?nn(o.dimensionCovered):'',tot:o.dimensionLand?nn(o.dimensionLand):(o.dimensionTotalBuilt?nn(o.dimensionTotalBuilt):''),
    amb:o.totalRooms?String(o.totalRooms):'',dorm:o.bedrooms?String(o.bedrooms):'',banos:o.bathrooms?String(o.bathrooms)+(o.toilets?' + toilette':''):'',coch:o.parkingSpaces?String(o.parkingSpaces):'',
    ant:ya!=null?(ya<=0?'A estrenar':ya+(ya===1?' año':' años')):'',or:'',desc:o.description||'',
    extra:[o.dimensionSemicovered?'Superficie semicubierta: '+nn(o.dimensionSemicovered)+' m²':'',o.aptCredit?'Apto crédito':'',...feats].filter(Boolean),
    fotos:(o.photos||[]).slice().sort((a,b)=>(a.position||0)-(b.position||0)).map(p=>'https://d1acdg20u0pmxj.cloudfront.net/'+String(p.value).replace(/\/([^\/]+)$/,'/1080xAUTO/$1')),
    lat:o.location&&o.location.coordinates?o.location.coordinates[1]:null,lng:o.location&&o.location.coordinates?o.location.coordinates[0]:null,nombres:[...new Set(nombres)]};
  const tels=[],mails=[],mirar=(x,k,n)=>{if(x==null||n>4)return;if(typeof x==='object'){for(const c in x)if(!/^(office|photo|slug|id)$/i.test(c))mirar(x[c],isNaN(c)&&!/^(value|number|primary)$/i.test(c)?c:k,n+1);return}
    const s=T(x);if(/mail/i.test(k)&&/^\S+@\S+\.\S+$/.test(s))mails.push(s);else if(/phone|whats|tel|cel|mobile/i.test(k)&&s.replace(/\D/g,'').length>=8)tels.push(s)};
  const per=ag.name?ag:(o.listBroker||[])[0]||{},ofi=per.office||ag.office||{};mirar(per,'',0);if(!tels.length&&!mails.length)mirar(ofi,'',0);
  d.contacto={inmo:T(ofi.name),agente:T(per.name),tel:[...new Set(tels)],mail:mails[0]||''};
}else{throw new Error('este botón funciona en avisos de Argenprop y RE/MAX.')}
if(!d.fotos.length&&!d.titulo)throw new Error('no encontré los datos del aviso. Esperá que cargue del todo y volvé a tocar el botón.');
const json='ASISTIA-FICHA:'+JSON.stringify(d);
M('<div style="font-weight:700">'+(d.titulo||'Propiedad').replace(/</g,'&lt;')+'</div><div style="color:#666;font-size:13px">'+(d.precio||'')+' · '+d.fotos.length+' fotos</div>'+
  '<button id="ac-c" style="margin-top:12px;width:100%;border:0;border-radius:10px;background:#0e3430;color:#fff;font:700 15px system-ui,Arial;padding:12px;cursor:pointer">Copiar ficha</button>'+cerrar);
fin();
box.querySelector('#ac-c').onclick=async e=>{let ok=false;try{await navigator.clipboard.writeText(json);ok=true}catch(err){const ta=document.createElement('textarea');ta.value=json;document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}
  M(ok?'<div style="font-weight:700;color:#0e3430">✓ Ficha copiada</div><div style="font-size:13.5px;color:#444;margin-top:4px">Ahora andá al panel de Asistia, hacé clic en el cuadro de los links y pegá con <b>Ctrl+V</b>.</div>'+cerrar:'No se pudo copiar. Probá de nuevo.'+cerrar);fin()};
window.__asistiaFicha=d;
}catch(e){M('<span style="color:#791f1f">No pude leer el aviso: '+String(e.message||e).replace(/</g,'&lt;')+'</span>'+cerrar);fin()}
})();
