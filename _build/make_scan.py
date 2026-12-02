"""Arma el cuerpo de escaner.html a partir del escáner de la app de Moni, con el estilo del panel."""
import re, shutil
SRC = '/home/claude/fiorebuonook-sketch/misflyers/'
s = open(SRC + 'index.html', encoding='utf-8').read()

i = s.find('<section id="scan"'); j = s.find('</section>', i) + 10
sec = s[i:j]
sec = sec.replace('<section id="scan" hidden>', '<section id="scan">')
sec = re.sub(r'<a class="back"[^>]*>.*?</a>', '', sec)
sec = sec.replace('<h2 class="ch">Escáner a PDF</h2><p class="sub">Sacale foto a DNI, recibos o contratos y armá un PDF prolijo para mandar.</p>',
                  '<h1>Escáner a PDF</h1><p class="lead">Sacale foto a escrituras, DNI o recibos y armá un PDF derecho, blanco y legible.</p>')

a = s.find('<div id="sview">'); b = s.find('<div id="selBar"')
over = s[a:b]

st = re.search(r'<style>(.*?)</style>', s, re.S).group(1)
k1 = st.find('/* escaner */'); k2 = st.find('body.client #scan')
css = st[k1:k2]
css = css.replace('body.scan .nav{display:none}', '')
css = css.replace("font-family:Lora,serif;", '')
extra = [r for r in re.findall(r'[^{}]*\{[^{}]*\}', st) if re.match(r'\s*(\.btn|\.btn svg|\.wa|\.b1|\.b2)\s*\{', r)]
css = '\n'.join(x.strip() for x in extra) + '\n' + css
# paleta del panel
pal = ':root{--g:#0f6e56;--gd:#085041;--g2:#0f6e56;--gold:#1d9e75;--gold2:#9fe1cb;--cream:#f4f6f5;--cream2:#e1f5ee;--ink:#1b1f1e;--mut:#5f6663}'
css = pal + '\n' + css + '''
#scan{max-width:760px;padding:clamp(24px,4vw,44px) 16px 40px}
#scan .lead{margin-bottom:22px}
.sadd .cam{background:var(--g)!important;box-shadow:none!important}
.sadd .cam i{background:#fff!important;color:var(--g)!important}
.sopt,.spg{box-shadow:none!important;border:1px solid #ececec}
.sopt label{color:#0f6e56}
#sbar{background:rgba(255,255,255,.95)!important;border:1px solid #ececec;backdrop-filter:blur(6px)}
.b2{background:#e1f5ee!important;color:#085041!important}
#sgrid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))!important}
'''
body = '<main>' + sec + '</main>\n' + over + '<style>\n' + css + '\n</style>\n<script src="assets/scan.js?v={{V}}"></script>\n</body>\n</html>\n'
open('/home/claude/asistia-panel/_build/escaner.body.html', 'w', encoding='utf-8').write(body)
js = open(SRC + 'scan.js', encoding='utf-8').read()
old = "pdfCache={blob,name,file:new File([blob],name,{type:'application/pdf'}),mb:(blob.size/1048576).toFixed(1)};"
assert old in js
js = js.replace(old, old + "try{window.AsistiaLog&&AsistiaLog.add({tipo:'escaneo',titulo:name,detalle:pages.length+(pages.length===1?' página':' páginas')+' · '+pdfCache.mb+' MB',archivo:blob,nombreArchivo:name})}catch(e){}")
open('/home/claude/asistia-panel/assets/scan.js', 'w', encoding='utf-8').write(js)
print(len(body), 'ok')
