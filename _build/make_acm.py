"""Genera un ACM de Veltri por asesora (Lorena y Moni), cada uno con sus ACM guardados aparte.
La organización (pendientes, entregados, historial) vive en acm.html del panel."""
import re
B = '/home/claude/asistia-panel/'
src = open(B + '_build/acm-veltri-src.html', encoding='utf-8').read()

AG = {
  'lorena': dict(db='acm-veltri', aj='acm_ajustes', nombre='Lorena Becker', tel='+54 9 11 5144-8875', mail='lorena@veltripropiedades.com.ar', fb='acm_fallback'),
  'moni': dict(db='acm-veltri-moni', aj='acm_ajustes_moni', nombre='Mónica Feltrinelli', tel='+54 9 11 5045-3972', mail='moni@veltripropiedades.com.ar', fb='acm_fallback_moni', foto=open(B + '_build/moni_foto.txt').read()),
}

def rep(s, a, b, n=None):
    c = s.count(a)
    assert c, a[:80]
    if n is not None: assert c == n, (a[:60], c)
    return s.replace(a, b)

for key, d in AG.items():
    s = src
    s = rep(s, "indexedDB.open('acm-veltri',1)", f"indexedDB.open('{d['db']}',1)", 1)
    s = rep(s, "ls('acm_ajustes')", f"ls('{d['aj']}')")
    s = rep(s, "ls('acm_fallback'", f"ls('{d['fb']}'")
    s = rep(s, "asesora:{nombre:'Lorena Becker',telefono:'+54 9 11 5144-8875',email:'lorena@veltripropiedades.com.ar',foto:''}",
            f"asesora:{{nombre:'{d['nombre']}',telefono:'{d['tel']}',email:'{d['mail']}',foto:'{d.get('foto','')}'}}", 1)
    # la clave de Apify se comparte entre las dos asesoras
    s = rep(s, "if(!AJ.token&&DEFAULT_TOKEN)AJ.token=DEFAULT_TOKEN;",
            "if(!AJ.token){try{AJ.token=localStorage.getItem('acm_token')||(JSON.parse(localStorage.getItem('acm_ajustes')||'{}').token)||''}catch(e){}}if(!AJ.token&&DEFAULT_TOKEN)AJ.token=DEFAULT_TOKEN;", 1)
    s = rep(s, "delete AJ._foto;ls(", "delete AJ._foto;try{if(AJ.token)localStorage.setItem('acm_token',AJ.token)}catch(e){}ls(", 1)
    # estados: terminado = entregado
    s = rep(s, "b.textContent=t?'Terminado':'Pendiente';", "b.textContent=t?'Entregado':'Pendiente';", 1)
    s = rep(s, "Pasar este ACM al historial como terminado", "Marcar este ACM como entregado", 1)
    s = rep(s, "if($('#pTerm').checked&&A.estado!=='terminado'){A.estado='terminado';guardar()}",
            "if($('#pTerm').checked&&A.estado!=='terminado'){A.estado='terminado';A.entregado=Date.now();guardar()}", 1)
    # abrir uno puntual (#id) o crear uno nuevo (#nuevo) desde el panel
    s = rep(s, "const ult=todos.find(x=>x.estado==='pendiente')||todos[0];\n  if(ult)cargar(ult,true);else cargar(ejemplo());",
            "const h=decodeURIComponent(location.hash.slice(1)); if(h==='nuevo'){await cargar(nuevoAcm());try{history.replaceState(null,'','#'+A.id)}catch(e){}try{window.AsistiaLog&&AsistiaLog.add({tipo:'acm',agente:'%AG%',titulo:'ACM nuevo',detalle:'Se empezó un ACM',ref:A.id})}catch(e){}return} const pedido=h&&todos.find(x=>x.id===h); if(pedido){cargar(pedido,true);return} const ult=todos.find(x=>x.estado==='pendiente')||todos[0]; if(ult)cargar(ult,true);else cargar(ejemplo());", 1)
    # encabezado: sin "Mis ACM", "+ Nuevo" ni "Marcar terminado" (eso está en el panel)
    s = s.replace('</head>', '''<style id="panel-acm">#bMis,#bNuevo,#bEstado{display:none!important}
.pback{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:rgba(255,255,255,.14);color:#fff;text-decoration:none;font-weight:600;font-size:14px;white-space:nowrap}.pback:hover{background:rgba(255,255,255,.24)}
.badge.term{background:#e1f5ee!important;color:#085041!important}</style>
<meta name="robots" content="noindex,nofollow">
</head>''', 1)
    s = rep(s, '<header>', '<header><a class="pback" href="../acm.html">← Mi panel</a>', 1)
    s = rep(s, '<title>', f'<title>ACM {d["nombre"].split()[0]} · ', 1) if '<title>' in s else s
    if d.get('foto'):
        s = rep(s, 'ASSETS.asesora', '(window.FOTO_DEF||ASSETS.asesora)')
        s = s.replace('</head>', "<script>window.FOTO_DEF='" + d['foto'] + "'</script>\n</head>", 1)
    s = s.replace('%AG%', key)
    s = s.replace('</body>', '''<script src="../assets/historial.js"></script>
<script>document.getElementById('pOk').addEventListener('click',function(){try{var t=(A.portada.direccion||'ACM sin dirección')+(A.portada.localidad?' · '+A.portada.localidad:'');AsistiaLog.add({tipo:'acm',agente:'%s',titulo:t,detalle:'PDF descargado'+(document.getElementById('pTerm').checked?' · marcado entregado':''),ref:A.id})}catch(e){}})</script>
</body>''' % key, 1)
    open(B + f'acm/{key}.html', 'w', encoding='utf-8').write(s)
    print(key, len(s))

# el link viejo sigue funcionando
open(B + 'acm/veltri.html', 'w', encoding='utf-8').write('<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=lorena.html"><link rel="canonical" href="lorena.html"><title>ACM Veltri</title><a href="lorena.html">Abrir el ACM de Lorena</a>\n')
