/* Mensaje de resumen del ACM para copiar y mandarle a la agente. Sirve para los ACM de Moni, Lorena y Romina, en venta y alquiler.
   Se arma solo con los datos del ACM; no envía nada. */
(function(){
const t=v=>String(v??'').trim();
const val=v=>{const n=aNum(v);return n>0?n:NaN};
const plata=(n,m)=>(m==='$'?'$ ':'USD ')+(m==='USD'&&n<100?n.toLocaleString('es-AR',{maximumFractionDigits:1}):Math.round(n).toLocaleString('es-AR'));
const nombre=()=>{const n=t(A.asesora&&A.asesora.nombre).split(/\s+/)[0]||'';return /^m[oó]nica$/i.test(n)?'Moni':n};
const sinP=s=>t(s).replace(/^[-•]\s*/,'').replace(/[.:;]+$/,'');
const prim=s=>String(s||'').split('\n').map(sinP).filter(Boolean)[0]||'';

function datos(){
  const alq=A.operacion==='alquiler',pr=A.precios||{},mon=pr.moneda==='$'?'$':'USD',P=A.propiedad||{};
  const esCuadro=typeof calcCuadro==='function';
  const D={alq,mon,pub:val(pr.publicacion),est:val(esCuadro?pr.estimado:pr.cierre),esCuadro,n:0};
  if(esCuadro){const c=calcCuadro();
    if(c&&c.filas.length){D.n=c.filas.length;D.precios=c.filas.map(f=>f.p);D.ppm=prom(c.filas.map(f=>f.ppm));D.sup=c.hp;D.dias=c.filas.map(f=>val(f.c.dias)).filter(x=>x>0);
      const e=c.filas.filter(f=>EST[f.c.cond]&&EST[P.cond]).map(f=>EST[f.c.cond]-EST[P.cond]);D.mejor=e.filter(x=>x>0).length;D.peor=e.filter(x=>x<0).length}
  }else{const c=calcPrecios();const L=(A.comparables||[]).filter(x=>(x.moneda||'USD')===mon&&val(x.precio)>0&&val(x.sup)>0);
    if(L.length){D.n=L.length;D.precios=L.map(x=>val(x.precio));D.ppm=c?c.ppm:prom(L.map(x=>val(x.precio)/val(x.sup)));D.sup=val(P.sup);D.dias=L.map(x=>val(x.dias)).filter(x=>x>0)}}
  return D}

function armar(){
  const D=datos(),mes=D.alq?' por mes':'',m=n=>plata(n,D.mon),po=A.portada||{},L=[];
  const dir=[t(po.direccion),t(po.localidad)].filter(Boolean).join(', ');
  const nom=nombre();
  L.push('Hola'+(nom?' '+nom:'')+'! Ya está listo el ACM de '+(D.alq?'alquiler':'venta')+(dir?' de *'+dir+'*':'')+'.','');
  if(D.pub>0)L.push('*'+(D.alq?'Alquiler sugerido para publicar: ':'Precio sugerido para publicar: ')+m(D.pub)+mes+'*');
  if(D.est>0&&D.est!==D.pub)L.push((D.esCuadro?(D.alq?'Alquiler estimado: ':'Valor estimado de venta: '):(D.alq?'Se pueden evaluar ofertas desde ':'Cierre estimado: '))+m(D.est)+mes);
  const R=[];
  if(D.n){const a=Math.min(...D.precios),b=Math.max(...D.precios);
    R.push(D.n===1?'Se comparó con 1 propiedad de la zona, publicada a '+m(a)+mes+' ('+m(D.ppm)+' por m²).'
      :'Se comparó con '+D.n+' propiedades de la zona, publicadas '+(a===b?'a '+m(a):'entre '+m(a)+' y '+m(b))+mes+'. En promedio, '+m(D.ppm)+' por m².');
    if(D.pub>0&&D.sup>0&&D.ppm>0){const x=D.pub/D.sup,d=Math.round((x/D.ppm-1)*100);
      let s='Con el precio sugerido, el m² queda en '+m(x)+': '+(Math.abs(d)<=3?'en línea con lo publicado':Math.abs(d)+' % por '+(d<0?'debajo':'encima')+' de lo publicado')+'.';
      if(d<-3&&D.mejor>D.n/2)s+=' Tiene en cuenta que '+(D.mejor===D.n?'los comparables están':'la mayoría de los comparables está')+' en mejor estado.';
      if(d>3&&D.peor>D.n/2)s+=' Tiene en cuenta que la propiedad está en mejor estado que '+(D.peor===D.n?'los comparables':'la mayoría de los comparables')+'.';
      R.push(s)}
    if(D.dias.length){const q=Math.round(prom(D.dias)),lento=D.alq?60:180,uno=D.dias.length===1;
      R.push((uno?'El aviso del que hay datos lleva ':'Esos avisos llevan en promedio ')+q+(q===1?' día publicado':' días publicado'+(uno?'':'s'))+(q>=lento?': es bastante, conviene no salir por encima del precio sugerido.':'.'))}}
  const f=A.foda||{};if(f.incluir!==false){const a=prim(f.fortalezas),b=prim(f.debilidades);if(a)R.push('A favor: '+a+'.');if(b)R.push('A tener en cuenta: '+b+'.')}
  if(D.alq){const c=A.condiciones||{},q=[t(c.plazo)&&'contrato de '+t(c.plazo),t(c.ajuste)&&'actualización '+t(c.ajuste).replace(/^Cada/,'cada')].filter(Boolean);if(q.length)R.push('Condiciones sugeridas: '+q.join(', ')+'.')}
  if(R.length)L.push('','*En resumen:*',...R.map(x=>'• '+x));
  L.push('','Te paso el informe completo en PDF. Si querés cambiar algo, avisame.');
  return L.join('\n').replace(/\n{3,}/g,'\n\n')}

/* ventana */
const st=document.createElement('style');st.textContent='#mMsj textarea{width:100%;box-sizing:border-box;min-height:330px;font:15px/1.5 inherit;font-family:inherit;padding:12px;resize:vertical}#mMsj .msb{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}#mMsj .msf{color:#8a2626;font-size:13px;margin:0}#mMsj .msf:empty{display:none}@media(max-width:820px){#bMsj{display:none}}@media print{#mMsj{display:none!important}}';document.head.append(st);
const M=document.createElement('div');M.className='modal';M.id='mMsj';
M.innerHTML='<div class="box"><h2 style="margin:0"></h2><p class="hint">Se armó con los datos de este ACM. Podés cambiar lo que quieras antes de copiarlo.</p><p class="msf"></p><textarea aria-label="Mensaje de resumen"></textarea><div class="msb"><button type="button" data-m="x">Cerrar</button><button type="button" data-m="r">Volver a armarlo</button><button type="button" class="pri" data-m="c">Copiar mensaje</button></div></div>';
document.body.append(M);
const T=M.querySelector('textarea');let ult={};
function abrirMsj(){if(!A)return;const D=datos(),nuevo=armar();
  M.querySelector('h2').textContent='Mensaje para '+(nombre()||'la agente');
  const F=[!(D.pub>0)&&'el precio de publicación',!D.n&&'los comparables con precio y m²',!t(A.portada.direccion)&&'la dirección'].filter(Boolean);
  M.querySelector('.msf').textContent=F.length?'Al ACM le falta: '+F.join(', ')+'. El mensaje sale sin eso.':'';
  if(ult.id!==A.id||ult.auto!==nuevo){T.value=nuevo;ult={id:A.id,auto:nuevo}}
  M.classList.add('on')}
async function copiar(){let ok=false;try{await navigator.clipboard.writeText(T.value);ok=true}catch(e){T.focus();T.select();try{ok=document.execCommand('copy')}catch(e2){}}
  toast(ok?'Mensaje copiado: pegalo en el chat':'No se pudo copiar solo: el texto quedó seleccionado, tocá Ctrl + C',3500)}
M.addEventListener('click',e=>{if(e.target===M){M.classList.remove('on');return}const b=e.target.closest('[data-m]');if(!b)return;
  if(b.dataset.m==='x')M.classList.remove('on');else if(b.dataset.m==='r'){T.value=armar();toast('Mensaje armado de nuevo')}else copiar()});
const bt=document.createElement('button');bt.type='button';bt.id='bMsj';bt.textContent='Mensaje';bt.title='Resumen para copiar y mandarle a la agente';bt.onclick=abrirMsj;
document.getElementById('bPdf').before(bt);
/* al terminar: primero se abre la ventana de guardar el PDF y, al cerrarla, queda el mensaje listo */
document.getElementById('pOk').addEventListener('click',()=>setTimeout(abrirMsj,700));
window.AcmMensaje={armar,abrir:abrirMsj};
})();
