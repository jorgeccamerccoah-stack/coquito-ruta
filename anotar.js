/* Anotar (Inicio de Administración): se escribe como en el Excel y cada línea va a su lugar, por los mismos caminos de siempre
   (gastoDep, ventaDep, porCobrar, sueldo, garantia, cajaMov). Son reglas fijas: no hay inteligencia artificial ni costo por uso.
   Usa de admin.html: D, esc, sol, num, c2, norm, post, cargar, render, toast, hoyL, abiertos, motCuadre, garAb, garTot. Aquí no va ningún nombre. */
window.CQAno = (() => {
  const T = { gasto: ['Gasto', -1], fierro: ['Venta de fierro vacío', 1], debe: ['Cliente que nos debe', -1], pagoD: ['Nos pagaron una deuda', 1], adelanto: ['Adelanto de sueldo', -1], pago: ['Pago de sueldo', -1], garE: ['Dejó garantía', 1], garS: ['Se devolvió una garantía', -1], llama: ['Pago a Llamagas', -1], glpS: ['Se entregó gas que ya estaba pagado', -1], glpE: ['Dejaron gas pagado por adelantado', 1], banco: ['Llevado al banco', -1], dueno: ['Entregado al dueño', -1], sen: ['Sencillo para la ruta', -1], otroE: ['Otro dinero que entró', 1], otroS: ['Otro dinero que salió (no es gasto)', -1] };
  const GT = ['Almuerzo', 'Cena', 'Desayuno', 'Hostal', 'Agua o bebida', 'Combustible', 'Transporte o flete', 'Viático', 'Mantenimiento', 'Útiles y limpieza', 'Servicios (luz, agua, internet)', 'Otro'];
  const GR = [['Desayuno', /\bdes\S*yun/], ['Cena', /\bcenas?\b/], ['Hostal', /\bhos[a-z]{3,}|\bhotel/], ['Viático', /\bviat|\bviast|\bbiatic/], ['Combustible', /\bcomb|petrol|gasolin|\bdies?el/], ['Agua o bebida', /\bagua\b(?! y)|gas[ei]osa|bebida/], ['Mantenimiento', /lavad|engras|llant|\bfoco|repara|mante|\bfreno|aceite|\bfiltro|repuest|parch|soldad|bateria|mecanic|polariz|accesori|manguera|revi[sc]i?.n tec|nivelac|funda de|lentes/], ['Transporte o flete', /\bmoto|taxi|\bflete|pasaje|peaje|cochera|carguio|\benvio/], ['Servicios (luz, agua, internet)', /\bluz\b|internet|bitel|claro|movistar|entel|\brecibo|recarga/], ['Útiles y limpieza', /escoba|deterg|limpi|lejia|tacho|papel|cuadern|lapicer|impres|utiles/], ['Almuerzo', /almu|comida|cons?umo|coms?umo|\bmenu\b|pollo|viver|verdura|\bpan\b|paneton|viscoch|bizcoch|\bcarne|\bqueso|\bleche|gallina|\bpapas?\b|trucha|\bhueso|polla|dul[sc]e|aluerz/]];
  const OT = /\bafp\b|sunat|\brus\b|impuest|comisi|arr?e?nd|alquil|tramite|notari|contador|cocina|cosina|estufa|canje|\bepp\b|detrac|frac+ion|\bgrua|guante|candado|^gastos? |^compra (de )?/;
  const CON = '(?:f\\s*\\/\\s*v|f\\.?v\\b|fierros?|vacios?|glps?\\b|galon\\S*|balon\\S*|vales?|fic?ses?|fices|kg|kilos?|noches?|dias?|personas?)', S = { t: '', ov: {}, hechos: [], f: '', env: false, err: {} };
  let tm = 0;
  const nu = s => { s = String(s); if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return +s.replace(',', '.') || 0 };
  /* lee una línea: qué es, cuánto y de quién */
  function lee(li) {
    const o = { l: li.replace(/^[\s\-•*·]+/, '').replace(/\s+/g, ' ').trim(), k: '', m: 0, n: 1, b: '10', dni: '', nom: '', gt: 'Otro', de: 'DEP', duda: '' };
    let x = norm(o.l).replace(/s\/\.?\s*/g, ' ').replace(/\b\d{1,2}[\/-]\d{1,2}([\/-]\d{2,4})?\b/g, ' ').replace(/\b\d{1,2}:\d{2}\b/g, ' ').replace(/\s+/g, ' ');
    const dn = x.match(/\b(\d{11}|\d{8})\b/); if (dn) { o.dni = dn[1]; x = x.replace(dn[1], ' ') }
    const fv = /f\s*\/\s*v|\bf\.?v\b|fierro|\bvacios?\b/.test(x), cu = x.match(new RegExp('(\\d+)\\s*(?:de (?:10|5|45)\\s*(?:kg)?\\s*)?' + CON)); if (cu) o.n = Math.max(1, +cu[1]);
    const ta = x.match(/(?:x|de)\s*0?(45|5|10)\s*(?:kg|kilos?|k\b)/) || x.match(/(?:x|de)\s*0?(45|5)\b(?=.*\d)/); if (ta) o.b = ta[1];
    /* el monto: el último número que no sea una cantidad, un carro, una ruta o una placa */
    const N = []; let r; const re = /\d+(?:[.,]\d+)*/g; while (r = re.exec(x)) { const a = x.slice(0, r.index), d = x.slice(r.index + r[0].length), v = nu(r[0]); N.push({ v, i: r.index, w: r[0].length, c: new RegExp('^\\s*(?:de (?:10|5|45)\\s*(?:kg)?\\s*)?' + CON).test(d), u: v < 20 && /\b(?:i[sz]u[sz][uo]|ruta|r|unidad|carro|n[°ºo]|numero)\s*$/.test(a), h: /\bh-?\s*$/.test(a) || /\b[a-z]{3}[- ]?$/.test(a) && r[0].length === 3 && !/\b(pan|luz|don|afp|rus|sra|epp|gas|glp)\s*$/.test(a), t: /(?:x|de)\s*0?$/.test(a) && ['45', '5', '05', '10'].includes(r[0]) && fv }) }
    const mu = x.match(/(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?)(?!\s*(?:kg|kilo))/), su = x.match(/\d+(?:\.\d+)?(?:\s*\+\s*\d+(?:\.\d+)?)+/), li2 = N.filter(z => !z.c && !z.u && !z.t && !z.h), lp = li2.length ? li2 : N.filter(z => z.h && !z.c && !z.u);
    if (su) o.m = c2(su[0].split('+').reduce((a, b) => a + nu(b.trim()), 0));
    else if (mu && !(lp.length && lp[lp.length - 1].i > mu.index + mu[0].length)) { o.m = c2(nu(mu[1]) * nu(mu[2])); if (fv && +mu[1] < 200) o.n = +mu[1] }
    else if (lp.length) { o.m = lp[lp.length - 1].v; const c = x.match(/(?:\bc\/u|cada uno|\ba)\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:c\/u|cada uno)/); if (c && fv && o.n > 1 && nu(c[1] || c[2]) === o.m) o.m = c2(o.m * o.n) }
    /* qué es */
    const h = q => q.test(x), sale = h(/devuel|debuel|devol|debol|debeuel|debul|entreg/);
    o.k = h(/canje/) ? 'gasto' : h(/garan?t/) ? (sale ? 'garS' : 'garE') : fv && !h(/debe|deuda/) ? 'fierro'
      : h(/ll?a?ma?gas?\b|llamag|llamgas/) ? 'llama' : h(/\b(glps?|gas|galon\S*|balon\S*)\b.*pag[a]?d|pagad\S*.*\b(glps?|gas|galon|balon)/) ? 'glpS'
      : h(/\b(glps?|gas)\b/) && h(/co[cs]ina|estufa|boda|uso/) ? 'gasto' : h(/\bafp\b|sunat|planilla/) ? 'gasto'
      : h(/adelant/) && !h(/viat|viast|biat/) ? 'adelanto' : h(/sueld|suendo|remuner|quincena|gratific|liquidacion|\bsalario|^pago (de |a )?(la |el )?(sra|srta|srita|sr|senor\S*)\b/) ? 'pago'
      : h(/cancel|pag[oa] (su |la )?deuda|deuda (cobrad|cancel|pagad)|cobr\S* (la |su )?deuda|abono de|abona\b/) ? 'pagoD' : h(/\bdeben?\b|debiendo|\bfiad|\bdeuda/) ? 'debe'
      : h(/(deposit|transfer|llev|abon)\S*.*(bbva|banco|continental|nacion)/) && !h(/comisi/) ? 'banco' : h(/entreg\S*.*(due[nñ]o|jefe)|para el (due[nñ]o|jefe)/) ? 'dueno' : h(/^sencillo|sencillo (para|a) /) ? 'sen' : h(/\brecib\S*.*(due[nñ]o|jefe)|\bsobr[oa]|sobrante|a favor|\bingres|\bentro\b/) ? 'otroE'
      : h(/^(venta|vend)/) && h(/glp|\bgas\b|balon|\bkg\b/) ? 'venta' : '';
    const g = GR.find(z => z[1].test(x)); if (!o.k && (g || OT.test(x))) o.k = 'gasto'; if (o.k === 'gasto') o.gt = g && !/canje|co[cs]ina|estufa/.test(x) ? g[0] : 'Otro';
    if (!o.k) o.duda = 'No sé qué es: elígelo abajo.';
    if (o.k === 'glpS') o.duda = 'Revisa: ¿se entregó hoy, o lo dejaron pagado para después?'; if (o.k === 'fierro' && !h(/vent|vend|compr/)) o.duda = '¿Fue una venta de fierro vacío?'; if (o.k === 'pago' && !h(/sueld|remun|quinc|gratif|liquid|salario/)) o.duda = '¿Es un pago de sueldo?'; if (o.k === 'debe' && h(/falta/)) o.duda = 'Si le faltó a un repartidor, va en Rendir cuenta.';
    /* con Yape */
    if (h(/\byapes?\b|\bplin\b/)) { const y = (D.yapeCtas || []).filter(n => norm(n).split(' ').some(p => p.length > 3 && x.includes(p))); o.de = y.length === 1 ? 'YAPE:' + y[0] : (D.yapeCtas || []).length === 1 ? 'YAPE:' + D.yapeCtas[0] : '?' }
    /* de quién: lo que queda al quitar números y palabras conocidas */
    const yn = o.de.startsWith('YAPE:') ? norm(o.de.slice(5)).split(' ') : [], Q = new Set('venta vende vendio vendieron compro compra lleva f v fv fierro fierros vacio vacios garantia garantias garatia de del la el los las a al por para con en y su se que quedo debe deben debiendo deuda fiado cancela cancelo cancelada pago paga adelanto sueldo sueldos remuneracion quincena mes glp glps gas galon galones balon balones pagado pagados kg kilo kilos x yape plin entrego entrega entregado devuelto devolvio debuelto devolucion devuelta devolver saldo cobro cobrada vales vale fise fices soles sol c u nos le dejo c/u ayer hoy'.split(' '));
    o.nom = o.l.replace(/s\/\.?/gi, ' ').replace(/f\s*\/\s*v/gi, ' ').split(/[\s,;:\/()\-·]+/).filter(w => w && !/\d/.test(w) && !Q.has(norm(w)) && !yn.includes(norm(w))).join(' ').slice(0, 80);
    if (o.k === 'fierro') { const P = ((D.precios || {})['DEPÓSITO'] || {}), E = (D.precios || {})['ESPINAR'] || {}, p = +(((P.bal || {}).vF || {})[o.b] || P.e10 || E['e' + o.b] || E.e10 || 0); if (!o.m && p) { o.m = c2(p * o.n); o.auto = 1 } }
    return o
  }
  const iguales = (a, b) => { const A = norm(a).split(' ').filter(w => w.length > 2), B = norm(b); return A.length && A.some(w => B.includes(w)) };
  /* las líneas con lo que se corrigió a mano */
  function items() {
    const v = {}; return S.t.split('\n').map(l => l.replace(/\t+/g, ' ')).filter(l => /[a-záéíóúñ]/i.test(l)).map(l => {
      const b = norm(l), n = v[b] = (v[b] || 0) + 1, key = b + '#' + n, ov = S.ov[key] = S.ov[key] || {}, o = Object.assign(lee(l), ov.v || {}); o.key = key; o.ov = ov; if (ov.v && ov.v.k) o.duda = '';
      const D1 = D.porCobrar || [], per = ['adelanto', 'pago', 'debe', 'garE'].includes(o.k), e = [];
      if (o.k === 'gasto' && (ov.v || {}).gt === undefined && (ov.v || {}).k) o.gt = (GR.find(z => z[1].test(b)) || ['Otro'])[0];
      if (o.k === 'venta') { o.no = 'Las ventas de gas se registran en Depósito, para que cuenten los balones y los vales.'; return o }
      if (!o.k) e.push('elige qué es'); if (!(o.m > 0)) e.push('falta el monto');
      if (per && o.nom.length < 3) e.push(o.k === 'debe' || o.k === 'garE' ? 'falta el nombre del cliente' : 'falta el nombre de la persona');
      if (['adelanto', 'pago'].includes(o.k)) { const P = (D.personas || []).filter(p => { const W = norm(o.nom).split(' ').filter(Boolean), z = norm(p.nombre).split(' '); return W.length && W.every(w => z.includes(w)) }); if (P.length === 1) { o.per = P[0]; o.nomT = P[0].nombre } else if (P.length > 1) e.push('hay ' + P.length + ' personas con ese nombre: escribe también el apellido') }
      if (o.k === 'pagoD') { o.ab = D1.filter(x => x.saldo > .004 && (o.dni ? x.dni === o.dni : iguales(o.nom, x.cliente))); const s = o.ab.find(x => x.id === o.deu) || (o.ab.length === 1 ? o.ab[0] : null); if (s) { o.deu = s.id; if (o.m > s.saldo + .004) e.push(s.cliente + ' solo debe ' + sol(s.saldo)) } else if (o.ab.length) e.push('elige cuál deuda pagó') }
      if (o.k === 'garS') { o.ab = garAb().filter(g => g.tipo === 'garantia' && (o.dni ? g.dni === o.dni : iguales(o.nom, g.cliente))); const s = o.ab.find(x => x.id === o.deu) || (o.ab.length === 1 ? o.ab[0] : null); if (s) { o.deu = s.id; if (Math.abs(garTot(s) - o.m) > .004) e.push('dejó ' + sol(garTot(s)) + ' de garantía, no ' + sol(o.m)) } else if (o.ab.length) e.push('elige cuál garantía') }
      const y = ['gasto', 'adelanto', 'pago', 'fierro', 'pagoD'].includes(o.k); if (o.de !== 'DEP' && !y && o.k) { e.push(['debe', 'garE', 'garS', 'glpE', 'glpS'].includes(o.k) ? 'esto se anota solo con efectivo' : 'elige «Efectivo»') } else if (o.de === '?') e.push('di a qué Yape');
      if (o.k === 'pagoD' && !(o.ab || []).length && o.de !== 'DEP') e.push('no encuentro esa deuda: anótala antes en Clientes que nos deben');
      if (o.k === 'gasto' && o.m > 20000) e.push('un gasto no puede pasar de S/ 20,000');
      const f = dia(), G = o.k === 'gasto' && (D.gastos || []).some(g => g.fecha === f && g.estado !== 'ANULADA' && g.monto === o.m && (g.tipo === o.gt || norm(g.nota).includes(b))) || ['adelanto', 'pago'].includes(o.k) && ((D.sueldos || {}).movs || []).some(z => z.fecha === f && z.tipo === o.k && z.monto === o.m && iguales(o.nomT || o.nom, z.persona)) || o.k === 'debe' && D1.some(z => z.fecha === f && z.monto === o.m && iguales(o.nom, z.cliente)) || o.k === 'llama' && (D.cajaMovs || []).some(z => z.fecha === f && z.a === 'LLAMAGAS' && z.monto === o.m) || n > 1;
      if (G && !ov.otro) { o.rep = 1; e.push('parece repetido') } o.e = e; o.ef = o.de === 'DEP' && !(o.k === 'debe' && o.ant) ? (T[o.k] ? T[o.k][1] : 0) * o.m : 0; return o
    })
  }
  const dia = () => S.f && abiertos().includes(S.f) ? S.f : hoyL();
  const opc = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
  function que(o) {
    const n = o.nomT || o.nom, u = o.de === 'DEP' ? '' : o.de === '?' ? '' : ' · Yape de ' + o.de.slice(5);
    return ({ gasto: () => ['Gasto · ' + o.gt, o.l], fierro: () => ['Fierro vacío vendido · ' + o.n + ' de ' + o.b + ' kg', [n, o.n > 1 ? sol(o.m / o.n) + ' cada uno' : '', o.auto ? 'precio de tu lista' : ''].filter(Boolean).join(' · ')], debe: () => [n ? n + ' nos debe' : 'Cliente que nos debe', o.ant ? 'de antes: no cambia la caja de hoy' : 'sale del efectivo de ese día; no es gasto'], pagoD: () => ['Pago de deuda' + (o.deu ? ' de ' + (o.ab.find(x => x.id === o.deu) || {}).cliente : ''), o.ab.length ? 'se descuenta de lo que debe' : 'no encuentro su deuda anotada: entra como dinero recibido'], garE: () => ['Garantía de ' + (n || '…'), o.n + (o.n > 1 ? ' balones' : ' balón') + ' de ' + o.b + ' kg'], garS: () => ['Garantía devuelta' + (o.deu ? ' a ' + (o.ab.find(x => x.id === o.deu) || {}).cliente : ''), o.ab.length ? 'trajo su vacío; se le devuelve el dinero' : 'no estaba anotada: sale como dinero devuelto'] }[o.k] || (() => [T[o.k] ? T[o.k][0] + (n && ['adelanto', 'pago'].includes(o.k) ? ' a ' + n : '') : '¿Qué es esto?', o.l]))().map((t, i) => t + (i ? u : ''))
  }
  function fila(o, i) {
    if (o.no) return `<div class="an-i mal"><div class="an-c"><div><b>${esc(o.l)}</b><small>${esc(o.no)}</small></div></div><button type="button" class="btn" data-anv style="margin-top:8px">Ir a la venta de gas</button></div>`;
    const [a, b] = que(o), sg = T[o.k] ? T[o.k][1] : 0, mal = o.e.length, id = 'an' + i, y = ['gasto', 'adelanto', 'pago', 'fierro', 'pagoD'].includes(o.k), cx = (D.yapeCtas || []).map(n => ['YAPE:' + n, 'Yape de ' + n]), c = (l, h) => `<label class="an-l">${l}${h}</label>`, er = S.err[o.key];
    return `<div class="an-i ${mal ? 'mal' : o.duda ? 'dud' : ''}"><div class="an-c"><div><b>${esc(a)}</b><small>${esc(b)}</small></div><b class="an-m ${sg < 0 ? 'neg' : ''}">${o.m ? (sg < 0 ? '− ' : sg ? '+ ' : '') + sol(o.m) : '—'}</b></div>
 ${mal ? `<p class="an-e">${esc(o.e.join(' · ').replace(/^./, z => z.toUpperCase()))}.</p>` : o.duda ? `<p class="an-e d">${esc(o.duda)}</p>` : ''}${er ? `<p class="an-e">No se guardó: ${esc(er)}</p>` : ''}${o.rep ? `<button type="button" class="btn" data-ano="${i}">Es otro distinto, guardar igual</button>` : ''}
 <details ${mal && !o.rep || o.ov.ab ? 'open' : ''} data-and="${i}"><summary>Cambiar</summary><div class="an-g">
 ${c('Qué es', `<select class="inp" data-an="${i}" data-k="k" id="${id}k">${o.k ? '' : '<option value="">Elige…</option>'}${opc(Object.entries(T).filter(([k]) => D.cobros || !['debe', 'pagoD', 'adelanto', 'pago'].includes(k)).map(([k, v]) => [k, v[0]]), o.k)}</select>`)}
 ${o.k === 'gasto' ? c('En qué', `<select class="inp" data-an="${i}" data-k="gt" id="${id}g">${opc(GT.map(g => [g, g]), o.gt)}</select>`) : ''}
 ${['debe', 'adelanto', 'pago', 'garE', 'fierro', 'pagoD', 'garS'].includes(o.k) ? c(['adelanto', 'pago'].includes(o.k) ? 'Persona' : 'Cliente', `<input class="inp" data-an="${i}" data-k="nom" id="${id}n" maxlength="80" value="${esc(o.nom)}" autocomplete="off">`) : ''}
 ${['fierro', 'garE'].includes(o.k) ? c('Balones', `<input class="inp" data-an="${i}" data-k="n" id="${id}c" inputmode="numeric" value="${o.n}">`) + c('Tamaño', `<select class="inp" data-an="${i}" data-k="b" id="${id}b">${opc([['10', '10 kg'], ['5', '5 kg'], ['45', '45 kg']], o.b)}</select>`) : ''}
 ${(o.ab || []).length > 1 ? c(o.k === 'garS' ? 'Cuál garantía' : 'Cuál deuda', `<select class="inp" data-an="${i}" data-k="deu" id="${id}u"><option value="">Elige…</option>${opc(o.ab.map(x => [x.id, x.cliente + ' · ' + sol(o.k === 'garS' ? garTot(x) : x.saldo)]), o.deu)}</select>`) : ''}
 ${c('Monto', `<input class="inp" data-an="${i}" data-k="m" id="${id}m" inputmode="decimal" value="${o.m || ''}" autocomplete="off">`)}
 ${y || o.de !== 'DEP' ? c(sg > 0 ? 'Pagó con' : 'Salió de', `<select class="inp" data-an="${i}" data-k="de" id="${id}d">${o.de === '?' ? '<option value="?">Elige a quién…</option>' : ''}${opc([['DEP', 'Efectivo'], ...(y ? cx : [])], o.de)}</select>`) : ''}
 ${o.k === 'debe' ? `<label class="an-x"><input type="checkbox" data-an="${i}" data-k="ant" id="${id}a" ${o.ant ? 'checked' : ''}> Ya debía de antes</label>` : ''}</div></details></div>`
  }
  let L = [];
  function lista() {
    L = items(); const bien = L.filter(o => !o.no && !o.e.length), ef = c2(bien.reduce((a, o) => a + o.ef, 0)), mal = L.length - bien.length;
    const no = S.t.split('\n').filter(l => /\d/.test(l) && !/[a-záéíóúñ]/i.test(l)); /* un número solo: no se sabe qué es */
    return `${no.length ? `<p class="bad" style="margin:8px 0 0">${no.length === 1 ? 'Esta línea no dice qué es' : 'Estas líneas no dicen qué son'}: <b>${esc(no.slice(0, 4).map(l => l.trim()).join(' · '))}</b>. Escribe también el motivo, por ejemplo «almuerzo 20».</p>` : ''}${L.map(fila).join('')}${L.length ? `<button type="button" class="btn p" id="anS" ${bien.length && !S.env ? '' : 'disabled'} style="width:100%;min-height:52px;font-size:17px;margin-top:10px">${S.env ? 'Guardando…' : bien.length ? 'Guardar ' + (bien.length === 1 ? 'esto' : bien.length + ' anotaciones') : 'Completa lo que falta'}</button><p class="mut" style="margin:8px 0 0;font-size:13.5px;text-align:center" id="anR">${bien.length ? (ef ? 'El efectivo ' + (ef < 0 ? 'baja ' : 'sube ') + '<b>' + sol(Math.abs(ef)) + '</b>.' : 'El efectivo no cambia.') : ''}${mal && bien.length ? ` ${mal === 1 ? 'Queda 1' : 'Quedan ' + mal} por completar: no se guarda${mal === 1 ? '' : 'n'} todavía.` : ''}</p>` : ''}
 ${S.hechos.length ? `<div class="an-h"><b class="good">Guardado ✓</b>${S.hechos.slice(0, 6).map(h => `<div><span>${esc(h[0])}</span><b>${h[1]}</b></div>`).join('')}<small class="mut">Para corregir o anular: los gastos y fierros en Depósito; lo demás en su propia sección.</small></div>` : ''}`
  }
  function css() { if (document.getElementById('an-css')) return; const s = document.createElement('style'); s.id = 'an-css'; s.textContent = `.an-t{width:100%;min-height:92px;resize:vertical;font:inherit;font-size:17px;line-height:1.5}.an-i{border:1px solid var(--line);border-left:4px solid #15803D;border-radius:12px;padding:8px 12px;margin-top:8px}.an-i.dud{border-left-color:#E8A33D}.an-i.mal{border-left-color:#DC2626}.an-c{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.an-c>div{min-width:0;flex:1;overflow-wrap:anywhere}.an-c small{display:block;opacity:.75;font-size:13.5px}.an-m{white-space:nowrap;font-size:17px;font-variant-numeric:tabular-nums}.an-e{margin:6px 0 0;font-size:14px;font-weight:600;color:light-dark(#B91C1C,#FCA5A5)}.an-e.d{color:light-dark(#92400E,#FCD34D)}.an-i details{margin-top:0}.an-i summary{cursor:pointer;font-size:14px;font-weight:600;padding:8px 0 4px;opacity:.8;width:fit-content}.an-g>.an-l:first-child{grid-column:1/-1}#anoF{margin-top:14px}.an-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 10px}.an-l{font-size:13.5px;font-weight:600;display:block;min-width:0}.an-l .inp{margin-top:4px;width:100%}.an-x{display:flex;gap:8px;align-items:center;font-size:15px;min-height:44px}.an-x input{width:20px;height:20px}.an-h{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}.an-h>div{display:flex;justify-content:space-between;gap:10px;padding:4px 0}.an-h span{min-width:0;overflow-wrap:anywhere}.an-h>div b{white-space:nowrap}`; document.head.appendChild(s) }
  function html() {
    css(); const A = abiertos(); if (S.f && !A.includes(S.f)) S.f = '';
    return `<div class="card" id="anoF"><label for="anT"><h3 style="margin:0">Anotar</h3></label><p class="mut" style="margin:4px 0 8px;font-size:14.5px">Escribe como en tu Excel, una cosa por línea. Yo la pongo en su lugar.</p>
 ${A.length ? `<label class="an-l" style="margin-bottom:8px">¿De qué día?<select class="inp" id="anF">${opc([['', 'Hoy, ' + fP(hoyL())], ...A.map(f => [f, fP(f)])], S.f)}</select></label>` : ''}<textarea class="inp an-t" id="anT" autocomplete="off" spellcheck="false" placeholder="almuerzo ruta 2 20&#10;venta 2 f/v 190&#10;Rosa debe 160">${esc(S.t)}</textarea><div id="anL">${lista()}</div></div>`
  }
  function pinta(fo) { const z = $('#anL'); if (!z) return; const a = document.activeElement, va = a && z.contains(a) && a.tagName === 'INPUT' ? a.value : null, id = fo || (a && z.contains(a) ? a.id : ''), p = a && a.selectionStart != null && z.contains(a) ? a.selectionStart : null; z.innerHTML = lista(); ata(); const n = id && document.getElementById(id); if (n && document.activeElement !== n) { if (va != null && n.tagName === 'INPUT' && n.type !== 'checkbox') n.value = va; n.focus({ preventScroll: true }); if (p != null && n.setSelectionRange) try { n.setSelectionRange(p, p) } catch (e) { } } }
  function ata() {
    const z = $('#anL'); z.querySelectorAll('[data-an]').forEach(e => { const tx = e.tagName === 'INPUT' && e.type !== 'checkbox'; e[tx ? 'oninput' : 'onchange'] = () => { const o = L[+e.dataset.an], k = e.dataset.k, v = o.ov.v = o.ov.v || {}; if (k === 'nom') o.per = o.nomT = undefined; v[k] = k === 'm' ? c2(num(e.value)) : k === 'n' ? Math.max(1, Math.round(num(e.value))) : k === 'ant' ? e.checked : e.value.trim(); if (k === 'k') { delete v.deu; if (o.de === '?') delete v.de } o.ov.ab = 1; delete S.err[o.key]; clearTimeout(tm); tm = setTimeout(pinta, tx ? 450 : 0) } });
    z.querySelectorAll('[data-and]').forEach(d => d.ontoggle = () => { L[+d.dataset.and].ov.ab = d.open ? 1 : 0 });
    z.querySelectorAll('[data-ano]').forEach(b => b.onclick = () => { L[+b.dataset.ano].ov.otro = 1; pinta() });
    z.querySelectorAll('[data-anv]').forEach(b => b.onclick = () => { tab = 'dep'; depModo = 'venta'; depF = hoyL(); render(); scrollTo(0, 0) });
    const g = $('#anS'); if (g) g.onclick = guarda
  }
  function bind() { const t = $('#anT'); if (!t) return; const al = () => { t.style.height = 'auto'; t.style.height = Math.min(300, t.scrollHeight + 4) + 'px' }; al(); t.oninput = () => { S.t = t.value; al(); if (S.hechos.length) S.hechos = []; clearTimeout(tm); tm = setTimeout(pinta, 250) }; const f = $('#anF'); if (f) f.onchange = () => { S.f = f.value; pinta() }; ata() }
  /* la orden exacta que se manda al servidor */
  function orden(o, f) {
    const pre = { gasto: 'gd', fierro: 'dep', debe: 'pc', pagoD: 'pc', adelanto: 'su', pago: 'su', garE: 'ga' }[o.k] || 'cm', I = o.ov.id = o.ov.id || {}, ex = f !== hoyL() ? { fecha: f, motivoFecha: motCuadre(f) } : {}, nota = o.l.slice(0, 200);
    const id = I[pre] = I[pre] || pre + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), y = o.de.startsWith('YAPE:') ? o.de.slice(5) : '', cm = (de, a) => ({ accion: 'cajaMov', ...ex, id, de, a, per: '', monto: o.m, nota });
    if (o.k === 'gasto') return { accion: 'gastoDep', ...ex, id, de: o.de, tipo: o.gt, monto: o.m, factura: '', nota };
    if (o.k === 'fierro') return { accion: 'ventaDep', ...ex, id: id + '-v' + o.b, vacio: true, tipo: 'F', dni: o.dni, cliente: o.nom, prod: o.b, cant: 0, precio: 0, fv: o.n, penv: o.m / o.n, yape: y ? o.m : 0, bbva: 0, bn: 0, f20: 0, f43: 0, nota: [nota, y ? 'Yape a ' + y + ' S/ ' + o.m : ''].filter(Boolean).join(' · ') };
    if (o.k === 'debe') return { accion: 'porCobrar', tipo: 'debe', id, dni: o.dni, cliente: o.nom, monto: o.m, detalle: nota, ...(o.ant ? { antigua: true, fecha: f } : ex) };
    if (o.k === 'pagoD' && o.deu) return { accion: 'porCobrar', tipo: 'pago', id, deuda: o.deu, monto: o.m, forma: y ? o.de : 'efectivo', detalle: nota, ...ex };
    if (o.k === 'adelanto' || o.k === 'pago') return { accion: 'sueldo', id, tipo: o.k, persona: o.nomT || o.nom, dni: o.per ? o.per.dni : '', mes: f.slice(0, 7), monto: o.m, de: o.de, detalle: nota, ...ex };
    if (o.k === 'garE') return { accion: 'garantia', ...ex, id, tipo: 'garantia', dni: o.dni, cliente: o.nom, balon: o.b, cant: o.n, monto: c2(o.m / o.n), nota };
    if (o.k === 'garS' && o.deu) return { accion: 'garantiaDev', id: o.deu };
    return ({ llama: () => cm('DEP', 'LLAMAGAS'), glpS: () => cm('DEP', 'GLP'), glpE: () => cm('GLP', 'DEP'), banco: () => cm('DEP', 'BANCO'), dueno: () => cm('DEP', 'DUENO'), sen: () => cm('DEP', 'SENCILLO'), otroE: () => cm('OTRO', 'DEP'), pagoD: () => cm('OTRO', 'DEP') }[o.k] || (() => cm('DEP', 'OTRO')))()
  }
  async function guarda() {
    if (S.env) return; clearTimeout(tm); L = items(); const f = dia(), B = L.filter(o => !o.no && !o.e.length); if (!B.length) return pinta(); S.env = true; S.err = {}; pinta(); const ok = new Set();
    for (const o of B) {
      if (o.k === 'garS' && o.deu && f !== hoyL()) { S.err[o.key] = 'la devolución de una garantía se registra el mismo día.'; continue }
      post.ultimo = ''; if (await post(orden(o, f))) { ok.add(o.key); S.hechos.unshift([que(o)[0], (T[o.k][1] < 0 ? '− ' : '+ ') + sol(o.m)]) } else { S.err[o.key] = post.ultimo ? CQAv.amable(post.ultimo) : 'sin conexión. Vuelve a tocar Guardar (no se duplica).'; if (!post.ultimo) break }
    }
    /* se quitan del cuadro solo las líneas guardadas */
    const v = {}; S.t = S.t.split('\n').filter(l => { if (!/[a-záéíóúñ]/i.test(l)) return false; const b = norm(l.replace(/\t+/g, ' ')), n = v[b] = (v[b] || 0) + 1, k = b + '#' + n; if (ok.has(k)) { delete S.ov[k]; return false } return true }).join('\n');
    S.env = false; if (ok.size) toast(ok.size === 1 ? 'Guardado' : ok.size + ' guardados'); if (document.activeElement) document.activeElement.blur(); await cargar(); render()
  }
  return { html, bind, lee, items: () => L, S }
})();
