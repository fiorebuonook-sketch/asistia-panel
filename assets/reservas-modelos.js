/* Asistia · Reservas: qué datos pide cada formulario y cómo se escriben. Acá no hay datos de clientes ni cláusulas. */
(function () {
  const R = window.Reservas, H = '………………';
  /* campo: [clave, etiqueta, ancho, opciones] · ancho: c=1 ''=2 m=3 a=6 columnas de 6 · ck=casilla
     opciones: si=solo si · doc=solo en ese documento · ver=texto que se muestra abajo · opc=no es obligatorio */
  const LET = v => R.enLetras(v), POL = v => R.poligono(v), USD = v => R.plata(R.num(v), 'USD'), DIA = v => R.dias(v);
  const t = (o, k) => String(o[k] == null ? '' : o[k]).trim(), g = (o, k) => t(o, k) || H;
  const mes = (a, m) => new Date(a, m - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
  const iso = s => s ? s.split('-').map(Number) : null;
  const larga = s => { const f = iso(s); return f ? (f[2] === 1 ? '1º' : f[2]) + ' de ' + mes(f[0], f[1]) + ' de ' + f[0] : ''; };
  const deFirma = s => { const f = iso(s); return f ? (f[2] === 1 ? 'a 1 día' : 'a los ' + f[2] + ' días') + ' del mes de ' + mes(f[0], f[1]) + ' del año ' + f[0] : ''; };
  const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const trato = (p, m, f, x) => p.trato === 'M' ? m : p.trato === 'F' ? f : x;
  const y = l => l.length < 2 ? l.join('') : l.slice(0, -1).join('; ') + '; y ' + l[l.length - 1];
  const MON = { op: [['ARS', '$ Pesos'], ['USD', 'U$S Dólares']] };

  const NOMBRE = ['nombre', 'Nombre y apellido', 'm g'], TRATO = ['trato', 'Trato', '', { op: [['', 'Elegir'], ['M', 'Señor'], ['F', 'Señora']] }], DNI = ['dni', 'DNI', 'm'];
  const DOM = [['calle', 'Domicilio (calle y número)', 'm g'], ['ciudad', 'Ciudad', 'm'], ['partido', 'Partido', 'm']];
  const cuilMal = (l, que) => l.filter(p => p.cuil && p.dni && !p.cuil.replace(/\D/g, '').slice(2, -1).endsWith(p.dni.replace(/\D/g, ''))).map(p => 'El CUIL de ' + (p.nombre || que) + ' no coincide con el DNI.');

  /* ================= RE/MAX Cuore · venta ================= */
  const venta = {
    nombre: 'Reserva de venta', oficina: 'RE/MAX Cuore',
    docs: [['remax-venta', 'Reserva de venta', 'compradores']],
    grupos: { comprador: { t: 'Comprador', campos: [NOMBRE, TRATO, DNI, ['cuil', 'CUIL / CUIT', 'm'], ...DOM, ['prov', 'Provincia', 'm']], nuevo: () => ({ prov: 'Buenos Aires' }) } },
    secs: [
      ['Reserva', [['id', 'ID de la propiedad'], ['fecha', 'Fecha', '', { tipo: 'date' }], ['reserva', 'Monto (U$S)', '', { ver: USD, n: 1 }], ['comision', 'Reserva en comisión', 'ck']]],
      { g: 'comprador' },
      ['Inmueble', [['tipo', 'Tipo', 'm', { op: [['lote', 'Finca, lote o inmueble'], ['ph', 'Propiedad horizontal (PH / depto)']] }],
        ['tipoLote', 'Cómo figura en la escritura', 'm', { op: ['UNA FINCA', 'UN LOTE DE TERRENO', 'UN INMUEBLE'], si: 'lote' }],
        ['iCalle', 'Calle', 'm'], ['iNumero', 'Número', 'm'], ['iEntre1', 'Entre calle', 'm', { si: 'lote', opc: 1 }], ['iEntre2', 'y calle', 'm', { si: 'lote', opc: 1 }],
        ['iCiudad', 'Ciudad'], ['iPartido', 'Partido'], ['codPartido', 'Código de partido', '', { pista: 'Quilmes: 086' }],
        ['planoPH', 'Plano PH', '', { si: 'ph', pista: 'Ej.: 86-12-1985' }], ['ufNumero', 'Unidad funcional N°', '', { si: 'ph', ver: LET }], ['ufDestino', 'Destinada a', '', { si: 'ph', pista: 'vivienda' }], ['ufPoligono', 'Polígono', 'a', { si: 'ph', ver: POL, pista: 'Ej.: 01-02' }],
        ['uc', 'Tiene unidad complementaria (cochera, baulera)', 'ck', { si: 'ph' }], ['ucLetra', 'Letra', '', { si: 'uc' }], ['ucDestino', 'Destinada a', '', { si: 'uc' }], ['ucPoligono', 'Polígono', '', { si: 'uc', ver: POL }],
        ['matricula', 'Matrícula', 'm'], ['partida', 'Partida inmobiliaria', 'm', { pista: '086-123.456/7' }],
        ['gTipo', 'Según título', '', { op: ['lote', 'parcela'] }], ['gDesig0', 'N° de lote o parcela', '', { ver: LET }], ['gManzana0', 'Manzana', '', { ver: LET }], ['gMatricula', 'Matrícula del inmueble general', 'a', { si: 'ph' }],
        ['nCirc', 'Circunscripción'], ['nSecc', 'Sección'], ['nManz', 'Manzana (catastro)'], ['nParc', 'Parcela (catastro)'], ['nUF', 'U.F. (catastro)', '', { si: 'ph' }]]],
      ['Precio y plazos', [['precio', 'Precio de venta (U$S)', 'm', { ver: USD, n: 1 }], ['refuerzo', 'Refuerzo (U$S)', 'm', { ver: USD, n: 1 }], ['boleto', 'Se paga en el boleto (U$S)', 'm', { ver: USD, n: 1 }], ['_saldo', 'Saldo en la escritura', 'm', { calc: 1 }],
        ['diasBoleto', 'Días para el boleto', 'm', { ver: DIA, n: 1 }], ['diasEscritura', 'Días para escriturar', 'm', { ver: DIA, n: 1 }],
        ['escribano', 'Elige escribano', 'm', { op: [['', 'Elegir'], ['compradora', 'Parte compradora'], ['vendedora', 'Parte vendedora']] }], ['gastos', 'Gastos de escritura', 'm', { op: [['comprador', 'Detallados por parte (2.a y 2.b)'], ['ley', 'Según Ley']] }],
        ['hon', 'Honorarios del comprador', 'm', { op: [['3', '3% + IVA'], ['4', '4% (3% + 1% en gastos)'], ['6', '6% (3% + 3% en gastos)']] }], ['_gastos', 'Va en «Gastos y costos»', 'm', { calc: 1 }]]],
      ['Casos especiales', [['reubicacion', 'El propietario necesita reubicarse', 'ck'], ['diasReub', 'Días para reubicarse', 'm', { si: 'reubicacion', ver: DIA, n: 1 }],
        ['tracto', 'Viene de una sucesión (tracto abreviado)', 'ck'], ['autos', 'Autos caratulados', 'a', { si: 'tracto' }], ['juzgado', 'Juzgado', 'm', { si: 'tracto' }], ['deptoJudicial', 'Departamento judicial', 'm', { si: 'tracto' }], ['estadoExp', 'Estado del expediente', 'a', { si: 'tracto', area: 1 }],
        ['g2018', 'El propietario compró de 2018 en adelante', 'ck'], ['sinPlanos', 'La propiedad no tiene planos', 'ck'], ['inventario', 'Se entrega con inventario', 'ck'],
        ['parcelario', 'Lleva estado parcelario antes del boleto (PH modificado)', 'ck'], ['textoParcelario', 'Texto', 'a', { si: 'parcelario', area: 1 }],
        ['locacion', 'Hay un contrato de alquiler vigente', 'ck'], ['textoLocacion', 'Aclaración', 'a', { si: 'locacion', area: 1 }],
        ['particular', 'Aclarar algo más de la propiedad (medidores, suministros…)', 'ck'], ['textoParticular', 'Aclaración', 'a', { si: 'particular', area: 1 }]]]
    ],
    faltan: { gDesig: ['gDesig0', 'N° de lote o parcela'], gManzana: ['gManzana0', 'Manzana'], saldo: ['boleto', 'Saldo (precio y boleto)'], reservaTotal: ['refuerzo', 'Reserva total'], gastosMonto: ['precio', 'Gastos y costos'], fechaLarga: ['fecha', 'Fecha'] },
    nuevo: () => ({ fecha: hoy(), tipo: 'lote', tipoLote: 'UNA FINCA', gTipo: 'lote', diasEscritura: '60', diasReub: '15', gastos: 'comprador', hon: '3', inventario: true, estadoExp: 'encontrándose pendientes los trámites de incorporación del inmueble', textoParcelario: 'de la confección del estado parcelario en forma previa a la firma del boleto de compraventa' }),
    on: (d, k) => k === 'lote' ? d.tipo !== 'ph' : k === 'ph' ? d.tipo === 'ph' : k === 'uc' ? d.tipo === 'ph' && !!d.uc : !!d[k],
    valores(X) {
      const d = X.d, l = X.g.comprador, on = k => venta.on(d, k), n = k => R.num(d[k]), varias = l.length > 1, v = Object.assign({}, d), si = {}, $$ = x => R.plata(x, 'USD');
      v.compradores = (varias ? 'de los Señores ' : trato(l[0], 'del Señor ', 'de la Señora ', 'del Señor/a '))
        + y(l.map(p => `${g(p, 'nombre').toUpperCase()}, con documento nacional de identidad número ${g(p, 'dni')}, CUIL / CUIT ${g(p, 'cuil')}, con domicilio en la calle ${g(p, 'calle')} de la ciudad de ${g(p, 'ciudad')}, partido de ${g(p, 'partido')}, Provincia de ${g(p, 'prov')}`));
      v.quienComision = varias ? 'quienes lo hacen en comisión' : 'quien lo hace en comisión';
      ['reserva', 'precio', 'boleto', 'refuerzo'].forEach(k => { v[k] = $$(n(k)); });
      const saldo = n('precio') && n('boleto') ? Math.max(0, n('precio') - n('boleto')) : 0; v.saldo = $$(saldo);
      v.reservaTotal = n('reserva') && n('refuerzo') ? $$(n('reserva') + n('refuerzo')) : '';
      const gs = Math.round(n('precio') * (d.hon - 3)) / 100; v.gastosMonto = $$(gs);
      ['diasBoleto', 'diasEscritura', 'diasReub'].forEach(k => { v[k] = R.dias(d[k]); });
      v.fechaLarga = deFirma(d.fecha);
      v.gDesig = d.gDesig0 ? (d.gTipo + ' ').toUpperCase() + R.enLetras(d.gDesig0) : ''; v.gManzana = R.enLetras(d.gManzana0);
      v.ufNumero = R.enLetras(d.ufNumero); v.ufPoligono = R.poligono(d.ufPoligono); v.ucPoligono = R.poligono(d.ucPoligono); v.ucLetra = t(d, 'ucLetra').toUpperCase();
      const uc = on('uc'); v.forma = uc ? 'forman' : 'forma'; v.designadas = uc ? 'designadas' : 'designada'; v.inscriptas = uc ? 'inscriptas en las' : 'inscripta en la'; v.matTxt = uc ? 'Matrículas' : 'Matrícula'; v.asienta = uc ? 'asientan las unidades descriptas' : 'asienta la unidad descripta';
      const fem = d.tipoLote === 'UNA FINCA'; v.ubicado = fem ? 'ubicada' : 'ubicado'; v.designado = fem ? 'designada' : 'designado';
      v.letraC = d.reubicacion ? 'c' : 'b'; v.letraD = d.reubicacion ? 'd' : 'c';
      ['comision', 'reubicacion', 'tracto', 'g2018', 'sinPlanos', 'inventario', 'parcelario', 'locacion', 'particular', 'lote', 'ph', 'uc'].forEach(k => { si[k] = on(k); });
      si.entre = !!(d.iEntre1 && d.iEntre2); si.gLey = d.gastos === 'ley'; si.gComprador = !si.gLey; si.gastosExtra = +d.hon > 3;
      const av = cuilMal(l, 'un comprador'), P = n('precio'), res = n('reserva') + n('refuerzo');
      if (P && n('boleto') >= P) av.push('Lo que se paga en el boleto es igual o mayor que el precio.');
      if (P && res > P) av.push('La reserva con el refuerzo supera el precio.');
      else if (n('boleto') && res > n('boleto')) av.push('La reserva con el refuerzo supera lo que se paga en el boleto.');
      if (d.escribano === 'vendedora') av.push('Elige escribano la parte vendedora, pero los gastos de escritura del modelo dicen «designada por la parte compradora». Revisalo en el Word.');
      if (!!d.iEntre1 !== !!d.iEntre2 && si.lote) av.push('Cargaste una sola entrecalle: no va a salir en el formulario.');
      return { v, si, av, calc: { _saldo: saldo ? 'U$S ' + R.cifra(saldo) : '', _gastos: si.gastosExtra ? (gs ? 'U$S ' + R.cifra(gs) : '') : 'No va' } };
    }
  };

  /* ================= RE/MAX Cuore · alquiler (reserva y contrato) ================= */
  const RA = 'remax-alquiler', CO = 'remax-contrato', PERIODO = { 3: 'trimestral', 4: 'cuatrimestral', 6: 'semestral', 12: 'anual' };
  const NAC = ['nac', 'Fecha de nacimiento', '', { tipo: 'date' }], EC = ['ecivil', 'Estado civil', '', { pista: 'soltero, casada con…' }], CUIT = ['cuil', 'CUIL / CUIT', 'm', { doc: CO }];
  const alquiler = {
    nombre: 'Reserva de alquiler', oficina: 'RE/MAX Cuore',
    docs: [[RA, 'Reserva de alquiler', 'inquilinos'], [CO, 'Contrato de alquiler', 'locadores']],
    grupos: {
      inquilino: { t: 'Inquilino', campos: [NOMBRE, TRATO, DNI, CUIT, NAC, EC, ['nacion', 'Nacionalidad', '', { pista: 'argentino/a', opc: 1, doc: RA }], ...DOM.map(c => [c[0], c[1], c[2], { doc: RA }])] },
      propietario: { t: 'Propietario', doc: CO, campos: [NOMBRE, TRATO, DNI, CUIT, NAC, EC, ...DOM] },
      fiador: { t: 'Fiador', doc: CO, si: 'fianza', campos: [NOMBRE, TRATO, DNI, CUIT, ...DOM, ['tel', 'Celular', 'm']] }
    },
    secs: [
      ['Reserva', [['id', 'ID de la propiedad'], ['fecha', 'Fecha', '', { tipo: 'date' }], ['reserva', 'Monto de la reserva', '', { n: 1 }], ['reservaMon', 'Moneda', '', MON], ['comision', 'Reserva en comisión', 'ck'], ['pagare', 'La reserva se deja con pagaré', 'ck']], RA],
      { g: 'propietario' }, { g: 'inquilino' },
      ['Inmueble', [['tipoInm', 'Qué es', 'm', { pista: 'tipo departamento, tipo casa…', doc: CO }], ['iCalle', 'Calle', 'm'], ['iNumero', 'Número, piso y depto', 'm'], ['iCiudad', 'Ciudad', 'm'], ['iPartido', 'Partido', 'm'],
        ['nCirc', 'Circunscripción'], ['nSecc', 'Sección'], ['nManz', 'Manzana'], ['nParc', 'Parcela'], ['partida', 'Partida inmobiliaria', '', { doc: CO }], ['ph', 'Es departamento o PH', 'ck'], ['nSub', 'Subparcela', '', { si: 'ph' }], ['nUF', 'Unidad funcional', '', { si: 'ph' }],
        ['composicion', 'De qué se compone (ambientes, estado, detalles)', 'a', { area: 1, doc: CO }], ['inventarioTxt', 'Inventario', 'a', { area: 1, doc: CO }]]],
      ['Alquiler', [['alquiler', 'Alquiler mensual', 'm', { n: 1 }], ['alqMon', 'Moneda', 'm', MON], ['meses', 'Duración (meses)', 'm', { ver: DIA, n: 1 }], ['cada', 'Ajuste', 'm', { op: [['3', 'Trimestral'], ['4', 'Cuatrimestral'], ['6', 'Semestral'], ['12', 'Anual'], ['0', 'Sin ajuste']] }],
        ['ind', 'Índice', 'm', { si: 'ajuste', op: [['IPC', 'IPC (inflación)'], ['ICL', 'ICL (contratos de locación)'], ['pct', 'Porcentaje fijo'], ['otro', 'Otro']] }], ['pct', 'Porcentaje', 'm', { si: 'esPct', n: 1 }], ['indOtro', 'Cuál', 'm', { si: 'esOtro' }],
        ['deposito', 'Depósito en garantía', 'm', { n: 1 }], ['depMon', 'Moneda', 'm', MON], ['gestoria', 'Estudio y gestoría ($)', 'm', { n: 1, doc: RA }]]],
      ['Contrato', [['desde', 'Empieza', '', { tipo: 'date' }], ['_hasta', 'Termina', '', { calc: 1 }], ['primerPago', 'Primer pago', '', { n: 1, opc: 1 }],
        ['ajusteTxt', 'Cláusula de ajuste (si lo dejás vacío, va el texto de abajo)', 'a', { area: 1, opc: 1 }],
        ['pago', 'Cómo se paga', 'm', { op: [['efectivo', 'Efectivo'], ['transfer', 'Transferencia o depósito']] }], ['cta', 'Cuenta N°', 'm', { si: 'transfer' }], ['banco', 'Banco', 'm', { si: 'transfer' }], ['ctaCuit', 'CUIT del titular', 'm', { si: 'transfer' }], ['cbu', 'CBU', 'a', { si: 'transfer' }],
        ['penal', 'Multa por día si no se va', 'm', { n: 1 }], ['penalMon', 'Moneda', 'm', MON], ['enVenta', 'La propiedad está en venta (se rescinde si se vende)', 'ck'], ['fechaC', 'Fecha de firma', 'm', { tipo: 'date' }], ['lugarFirma', 'Lugar de firma', 'm'], ['fianza', 'Lleva fiadores con propiedad en garantía', 'ck']], CO],
      { g: 'fiador' },
      ['Propiedad en garantía', [['gaCalle', 'Calle y número', 'm g'], ['gaCiudad', 'Ciudad', 'm'], ['gaEntre1', 'Entre calle', 'm'], ['gaEntre2', 'y calle', 'm'], ['gaNom', 'Nomenclatura catastral', 'a'], ['infDom', 'Informe de dominio N°', 'm'], ['infDomF0', 'Fecha', 'm', { tipo: 'date' }], ['infInh', 'Informe de inhibición N°', 'm'], ['infInhF0', 'Fecha', 'm', { tipo: 'date' }]], CO, 'fianza']
    ],
    faltan: { gaCalle: ['gaCalle', 'Garantía: calle'], gaCiudad: ['gaCiudad', 'Garantía: ciudad'], gaEntre1: ['gaEntre1', 'Garantía: entre calle'], gaEntre2: ['gaEntre2', 'Garantía: y calle'], gaNom: ['gaNom', 'Garantía: nomenclatura'], fechaLarga: ['fecha', 'Fecha'], enCiudad: ['iCiudad', 'Ciudad'], mesesPrim: ['meses', 'Duración (meses)'], indice: ['ind', 'Índice'], textoAjuste: ['alquiler', 'Cláusula de ajuste'], primerMes: ['desde', 'Empieza'], hasta: ['desde', 'Empieza'], fechaContrato: ['fechaC', 'Fecha de firma'], infDomF: ['infDomF0', 'Fecha del informe de dominio'], infInhF: ['infInhF0', 'Fecha del informe de inhibición'], penal: ['penal', 'Multa por día'] },
    nuevo: () => ({ fecha: hoy(), reservaMon: 'ARS', alqMon: 'ARS', depMon: 'ARS', penalMon: 'USD', meses: '24', cada: '3', ind: 'IPC', pago: 'efectivo', lugarFirma: 'la ciudad de Quilmes', fianza: true }),
    on: (d, k) => k === 'ajuste' ? d.cada !== '0' : k === 'esPct' ? d.cada !== '0' && d.ind === 'pct' : k === 'esOtro' ? d.cada !== '0' && d.ind === 'otro' : k === 'transfer' ? d.pago === 'transfer' : k === 'efectivo' ? d.pago !== 'transfer' : !!d[k],
    valores(X, doc) {
      const d = X.d, on = k => alquiler.on(d, k), n = k => R.num(d[k]), v = Object.assign({}, d), si = {}, hint = {}, L = X.g;
      const quien = (l, m, f, x, pl) => l.length > 1 ? pl : trato(l[0], m, f, x);
      const nacido = p => trato(p, 'nacido', 'nacida', 'nacido/a') + ' el ' + (larga(p.nac) || H) + ', de estado civil ' + g(p, 'ecivil').replace(/^./, z => z.toLowerCase());
      v.inquilinos = quien(L.inquilino, 'del Señor ', 'de la Señora ', 'del Señor/a ', 'de los Señores ')
        + y(L.inquilino.map(p => `${g(p, 'nombre').toUpperCase()}, ${t(p, 'nacion') || trato(p, 'argentino', 'argentina', 'argentino/a')}, con DNI nº ${g(p, 'dni')}, ${nacido(p)}, con domicilio en la calle ${g(p, 'calle')} de la ciudad de ${g(p, 'ciudad')}, partido de ${g(p, 'partido')}`));
      const parte = p => `${trato(p, 'el Señor', 'la Señora', 'el/la Señor/a')} ${g(p, 'nombre').toUpperCase()}, DNI. ${g(p, 'dni')}, CUIT. ${g(p, 'cuil')}`;
      v.locadores = y(L.propietario.map(p => `${parte(p)}, ${nacido(p)}, ${trato(p, 'domiciliado', 'domiciliada', 'domiciliado/a')} en la calle ${g(p, 'calle')}, de la ciudad de ${g(p, 'ciudad')}, partido de ${g(p, 'partido')}`));
      v.locatarios = y(L.inquilino.map(p => `${parte(p)}, ${nacido(p)}`)) + ', ' + quien(L.inquilino, 'domiciliado', 'domiciliada', 'domiciliado/a', 'domiciliados');
      v.denomLocador = quien(L.propietario, 'denominado', 'denominada', 'denominado/a', 'denominados'); v.denomLocatario = quien(L.inquilino, 'denominado', 'denominada', 'denominado/a', 'denominados');
      v.fiadores = y(L.fiador.map(p => `${parte(p)}, ${trato(p, 'domiciliado', 'domiciliada', 'domiciliado/a')} en la calle ${g(p, 'calle')}, de la ciudad de ${g(p, 'ciudad')}, partido de ${g(p, 'partido')}, teléfono celular ${g(p, 'tel')}`));
      const c = t(d, 'iCiudad'), pa = t(d, 'iPartido'); v.enCiudad = c && pa ? (c.toLowerCase() === pa.toLowerCase() ? 'ciudad y partido de ' + c : 'ciudad de ' + c + ', partido de ' + pa) : '';
      [['reserva', 'reservaMon'], ['alquiler', 'alqMon'], ['deposito', 'depMon'], ['penal', 'penalMon']].forEach(([k, m]) => { v[k] = hint[k] = R.plata(n(k), d[m]); });
      v.gestoria = hint.gestoria = R.plata(n('gestoria'), 'ARS');
      const M = Math.floor(n('meses')), ca = +d.cada; v.meses = R.dias(d.meses); v.mesesPrim = R.dias(ca || M);
      v.periodo = PERIODO[ca] || '';
      v.indice = d.ind === 'IPC' ? 'IPC (índice precios al consumidor)' : d.ind === 'ICL' ? 'ICL (índice contrato de locación)' : d.ind === 'pct' ? (t(d, 'pct') ? 'un porcentaje específico del ' + t(d, 'pct').replace('%', '').trim() + '%' : '') : t(d, 'indOtro');
      const segun = d.ind === 'IPC' ? 'según el Índice de Precios al Consumidor (IPC) que publica el INDEC' : d.ind === 'ICL' ? 'según el Índice para Contratos de Locación (ICL) que publica el Banco Central de la República Argentina' : d.ind === 'pct' ? 'en un ' + (t(d, 'pct').replace('%', '').trim() || H) + '%' : 'según ' + g(d, 'indOtro');
      hint.ajusteTxt = 'las partes pactan que el alquiler se abonará en ' + (d.alqMon === 'USD' ? 'dólares billetes estadounidenses' : 'pesos') + (ca ? ' y se ajustará en forma ' + v.periodo + ' ' + segun + '.' : ', sin actualización.');
      v.textoAjuste = t(d, 'ajusteTxt') || hint.ajusteTxt;
      const f = iso(d.desde); let hasta = '';
      if (f && M) {
        const x = new Date(f[0], f[1] - 1 + M, 1), fin = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(f[2], fin + 1)); x.setDate(x.getDate() - 1);
        v.hasta = x.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }); hasta = v.hasta;
      }
      v.desde = f ? [f[2], f[1]].map(z => String(z).padStart(2, '0')).join('/') + '/' + f[0] : ''; v.primerMes = f ? mes(f[0], f[1]) + ' de ' + f[0] : '';
      let pp = n('primerPago'); const A = n('alquiler');
      if (!pp && f && A) { const dm = new Date(f[0], f[1], 0).getDate(); if (f[2] === 1) { pp = A; hint.primerPago = 'Mes completo: ' + R.cifra(A); } else hint.primerPago = 'Por días sería ' + R.cifra(Math.round(A * (dm - f[2] + 1) / dm)); }
      v.primerPago = R.plata(pp, d.alqMon); si.proporcional = !!pp && pp < A;
      const fc = iso(d.fechaC); v.fechaContrato = fc ? 'el día ' + fc[2] + ' del mes de ' + mes(fc[0], fc[1]) + ' del año ' + fc[0] : '';
      v.fechaLarga = deFirma(d.fecha); v.infDomF = larga(d.infDomF0); v.infInhF = larga(d.infInhF0);
      ['composicion', 'inventarioTxt'].forEach(k => { v[k] = t(d, k).replace(/\.+$/, '').replace(/[.;,]?\s*\n\s*/g, '; '); });
      v.ejemplares = R.dias(2 + (d.fianza ? L.fiador.length : 0));
      ['comision', 'pagare', 'ph', 'ajuste', 'efectivo', 'transfer', 'fianza', 'enVenta'].forEach(k => { si[k] = on(k); });
      const av = cuilMal(L.inquilino, 'un inquilino').concat(cuilMal(L.propietario, 'un propietario'), d.fianza ? cuilMal(L.fiador, 'un fiador') : []);
      if (doc === CO) {
        if (!d.fianza) av.push('Sin fiadores se saca la cláusula de fianza. Si hay seguro de caución u otra garantía, agregala en el Word.');
        if (ca && M % ca) av.push('La duración no es múltiplo del ajuste: revisá los meses.');
        if (d.pago === 'transfer' && t(d, 'cbu') && t(d, 'cbu').replace(/\D/g, '').length !== 22) av.push('El CBU tiene que tener 22 números.');
        if (d.fechaC && d.desde && d.fechaC > d.desde) av.push('La fecha de firma es posterior al comienzo del contrato.');
      }
      return { v, si, av, hint, calc: { _hasta: hasta } };
    }
  };
  window.ReservasModelos = { 'remax-venta': venta, 'remax-alquiler': alquiler };
})();
