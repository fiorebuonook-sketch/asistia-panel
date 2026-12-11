import time, subprocess
B = '/home/claude/asistia-panel/_build/'
OUT = '/home/claude/asistia-panel/'
V = time.strftime('%Y%m%d%H%M')
head = open(B + 'head.html', encoding='utf-8').read()
PAGES = [
    ('index', 'Mi panel', 'INICIO', ''),
    ('escaner', 'Escáner a PDF', 'ESCANER', ''),
    ('pdf', 'Herramientas PDF', 'PDF', ''),
    ('honorarios', 'Honorarios', 'HONORARIOS', ''),
    ('acm', 'ACM', 'ACM', ''),
    ('ficha', 'Ficha para cliente', 'FICHA', ''),
    ('historial', 'Historial', 'HISTORIAL', ''),
]
subprocess.run(['python3', B + 'make_scan.py'], check=True)
subprocess.run(['python3', B + 'make_hon.py'], check=True)
subprocess.run(['python3', B + 'make_acm.py'], check=True)
for name, title, cur, extra in PAGES:
    h = head.replace('{{TITLE}}', title).replace('{{ROOT}}', '').replace('{{V}}', V).replace('{{EXTRA_HEAD}}', extra)
    for k in ('INICIO', 'ESCANER', 'PDF', 'HONORARIOS', 'ACM', 'FICHA', 'HISTORIAL'):
        h = h.replace('{{C_%s}}' % k, ' aria-current="page"' if k == cur else '')
    body = open(B + name + '.body.html', encoding='utf-8').read().replace('{{V}}', V)
    open(OUT + name + '.html', 'w', encoding='utf-8').write(h + body)
print('build', V)
