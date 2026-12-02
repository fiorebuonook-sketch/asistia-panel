"""Copia las calculadoras de honorarios de las apps de Moni y Patricia dentro del panel.
Se usa la app completa de cada una (así las cuentas y las imágenes son exactamente las mismas)
y se esconde todo lo que no es la calculadora, con una barra arriba para volver al panel."""
import re, shutil, os
OUT = '/home/claude/asistia-panel/honorarios/'
STRIP = '''<style id="panel-strip">
.pstrip{position:sticky;top:0;z-index:40;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#fff;border-bottom:1px solid #ececec;font:600 14px Manrope,system-ui,sans-serif;color:#1b1f1e}
.pstrip a{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;background:#e1f5ee;color:#085041;text-decoration:none;font-weight:700}
.pstrip span{color:#5f6663;font-weight:600}
%s
</style>'''
BAR = '<div class="pstrip"><a href="../honorarios.html">← Mi panel</a><span>Honorarios · %s</span></div>'

def build(src_dir, name, hide, label, keep_files):
    s = open(src_dir + 'index.html', encoding='utf-8').read()
    s = re.sub(r"if\('serviceWorker' in navigator\)navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(\(\)=>\{\}\);?", '', s)
    s = s.replace('</head>', (STRIP % hide) + '\n<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;700&display=swap" rel="stylesheet">\n<meta name="robots" content="noindex,nofollow">\n</head>', 1)
    s = re.sub(r'<body([^>]*)>', lambda m: '<body' + m.group(1) + '>\n' + BAR % label, s, count=1)
    open(OUT + name + '.html', 'w', encoding='utf-8').write(s)
    for f in keep_files:
        if os.path.exists(src_dir + f): shutil.copy(src_dir + f, OUT + f)
    for js in ('calc.js', 'card.js'):
        shutil.copy(src_dir + js, OUT + js.replace('.js', '-' + name + '.js'))
    s = open(OUT + name + '.html', encoding='utf-8').read()
    s = re.sub(r'src="(calc|card)\.js(\?v=[^"]*)?"', lambda m: f'src="{m.group(1)}-{name}.js{m.group(2) or ""}"', s)
    s = re.sub(r'<script src="scan\.js[^"]*"></script>', '', s)
    s = s.replace(f'<script src="calc-{name}.js', f'<script src="../assets/historial.js"></script><script src="calc-{name}.js', 1)
    js = open(OUT + f'calc-{name}.js', encoding='utf-8').read()
    hook = "}).then(b=>{try{window.AsistiaLog&&AsistiaLog.honorarios({agente:'%s',secs,cur:x.cur,cli,dir,internal,tab:st.tab,blob:b})}catch(e){}return b}).then(b=>" % name
    assert js.count('}).then(b=>') == 1, name
    open(OUT + f'calc-{name}.js', 'w', encoding='utf-8').write(js.replace('}).then(b=>', hook))
    open(OUT + name + '.html', 'w', encoding='utf-8').write(s)
    print(name, len(s))

build('/home/claude/fiorebuonook-sketch/misflyers/', 'moni',
      '#splash,.hero,.bar,#flyers,#asig,#card,#scan,.nav,#calc .back,#selBar,.solob,.asb,.quick{display:none!important}body{padding-bottom:20px!important}',
      'Moni · Veltri', ['moni.jpg', 'favicon-32.png', 'apple-touch-icon.png'])
build('/home/claude/fiorebuonook-sketch/mis-flyers/', 'patricia',
      'body>header,.bar,.stats,#flyers,#card,#fioLink,.nav,#calc .back,.quick{display:none!important}body{padding-bottom:20px!important}',
      'Patricia · RE/MAX Cuore', ['patricia.jpg', 'a.jpg'])
