/* Gastos (panel del dueño): todos los gastos oficiales por día, semana, mes o año, con su detalle y su PDF.
   Usa de dueno.html: esc, sol, fP, hoyISO, CQ, CQP, ses, render, toast, gRank, tagT. Solo mira: aquí no se registra nada. */
window.CQGas = (() => {
  let g = 'mes', ref = '', tp = '', qn = '', q = '', todo = false; const C = {}; let pide = '';
  const N = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 12)), I = d => d.toISOString().slice(0, 10), P = f => { const [y, m, d] = f.split('-').map(Number); return N(y, m, d) }, mas = (f, n) => { const d = P(f); d.setUTCDate(d.getUTCDate() + n); return I(d) };
  const tx = (f, o) => P(f).toLocaleDateString('es-PE', { timeZone: 'UTC', ...o }), may = t => t.charAt(0).toUpperCase() + t.slice(1), dL = f => may(tx(f, { weekday: 'long' })) + ' ' + fP(f), r2 = n => Math.round(n * 100) / 100, suma = L => r2(L.reduce((a, x) => a + x.m, 0));
  const hoy = () => hoyISO();
  function rango() {
    const f = ref || hoy(), y = +f.slice(0, 4), m = +f.slice(5, 7);
    if (g === 'dia') return [f, f]; if (g === 'semana') { const a = mas(f, -((P(f).getUTCDay() + 6) % 7)); return [a, mas(a, 6)] }
    return g === 'mes' ? [f.slice(0, 8) + '01', I(N(y, m + 1, 0))] : [y + '-01-01', y + '-12-31']
  }
  const titulo = () => { const [a, b] = rango(); return g === 'dia' ? dL(a) : g === 'semana' ? 'Semana del ' + fP(a) + ' al ' + fP(b) : g === 'mes' ? may(tx(a, { month: 'long', year: 'numeric' })) : 'Año ' + a.slice(0, 4) };
  function mover(n) { const [a, b] = rango(); ref = n < 0 ? mas(a, -1) : mas(b, 1); if (ref > hoy()) ref = hoy(); todo = false; tp = qn = '' }
  const k = () => rango().join('|');
  async function traer(x) { if (pide === x) return; pide = x; const [a, b] = x.split('|'), j = await CQ.get({ accion: 'gastosLista', desde: a, hasta: b, token: ses.token }); pide = ''; C[x] = j && Array.isArray(j.L) ? j : { error: 1 }; render() }
  const quien = x => x.uni ? x.de || 'Unidad' : 'Depósito', nota = x => String(x.n || '').replace(/^AGREGADO DESPUÉS.*?(?: · |$)/, '');
  const filtra = L => { const t = q.trim().toLowerCase(); return L.filter(x => (!tp || x.t === tp) && (!qn || quien(x) === qn) && (!t || [x.t, x.n, quien(x), x.ruta, x.fac, x.por, x.yape].join(' ').toLowerCase().includes(t))) };
  const grupo = (L, f) => { const o = {}; for (const x of L) { const z = o[f(x)] = o[f(x)] || { n: f(x), t: 0, c: 0 }; z.t = r2(z.t + x.m); z.c++ } return Object.values(o).sort((a, b) => b.t - a.t) };
  const orden = L => L.slice().sort((a, b) => (b.f + b.h).localeCompare(a.f + a.h));
  const chip = (a, v, t, on) => `<button type="button" class="chip" data-${a}="${esc(v)}" aria-pressed="${!!on}">${esc(t)}</button>`;
  /* en el año, por mes; en semana y mes, por día */
  const tramos = L => { const o = {}; for (const x of L) { const z = g === 'anio' ? x.f.slice(0, 7) : x.f; o[z] = r2((o[z] || 0) + x.m) } return Object.keys(o).sort().map(z => ({ z, n: g === 'anio' ? may(tx(z + '-01', { month: 'long' })) : dL(z), t: o[z] })) };
  function vista() {
    const x = k(), J = C[x], [, b] = rango();
    const cab = `<div class="card"><div class="seg">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(([v, t]) => `<button data-gsg="${v}" aria-pressed="${g === v}">${t}</button>`).join('')}</div>
 <div class="row" style="justify-content:space-between;gap:8px;margin-top:12px;flex-wrap:nowrap"><button class="btn" data-gsm="-1" aria-label="Anterior" style="min-width:46px;min-height:46px">‹</button><b style="text-align:center;font-size:17px;overflow-wrap:anywhere">${esc(titulo())}</b><button class="btn" data-gsm="1" aria-label="Siguiente" style="min-width:46px;min-height:46px" ${b >= hoy() ? 'disabled' : ''}>›</button></div>
 <div class="row" style="gap:8px;margin-top:10px"><label class="mut" for="gsF">Ir a una fecha</label><input class="inp" type="date" id="gsF" max="${hoy()}" value="${ref || hoy()}" style="max-width:180px">${rango()[0] <= hoy() && b >= hoy() ? '' : '<button class="btn" id="gsH">Volver a hoy</button>'}</div></div>`;
    if (!J) { setTimeout(() => traer(x), 0); return cab + '<div class="card empty">Buscando los gastos…</div>' }
    if (J.error) return cab + '<div class="card empty">No se pudieron traer los gastos. <button class="btn" id="gsR">Volver a intentar</button></div>';
    const A = J.L, L = filtra(A), t = suma(L), U = L.filter(z => z.uni), T = tramos(L), mx = Math.max(1, ...T.map(z => z.t)), hayF = tp || qn || q.trim(), O = orden(L), V = todo ? O : O.slice(0, 60), ti = grupo(A, z => z.t), pe = grupo(A, quien);
    if (!A.length) return cab + `<div class="card empty">No hay gastos en ${g === 'dia' ? 'este día' : g === 'semana' ? 'esta semana' : g === 'mes' ? 'este mes' : 'este año'}.</div>` + (J.sueldos ? sue(J) : '');
    return cab + `<div class="kp gra-k"><div class="kp-main"><span>${hayF ? 'Total de lo que filtraste' : 'Gasto total'}</span><b class="big-n">${sol(t)}</b><span>${L.length} gasto${L.length === 1 ? '' : 's'}</span></div><div><span>De nuestras unidades</span><b>${sol(suma(U))}</b><span>${U.length} en ruta</span></div><div><span>Del depósito</span><b>${sol(r2(t - suma(U)))}</b><span>${L.length - U.length}</span></div><div><span>Pagado con Yape</span><b>${sol(suma(L.filter(z => z.yape)))}</b><span>lo demás, en efectivo</span></div></div>
 <div class="card"><div class="row" style="gap:6px"><span class="mut" style="width:100%">En qué</span>${chip('gst', '', 'Todo', !tp)}${ti.map(z => chip('gst', z.n, z.n, tp === z.n)).join('')}</div><div class="row" style="gap:6px;margin-top:10px"><span class="mut" style="width:100%">Quién</span>${chip('gsp', '', 'Todos', !qn)}${pe.map(z => chip('gsp', z.n, z.n, qn === z.n)).join('')}</div></div>
 <div class="row" style="align-items:stretch"><div class="card" style="flex:1;min-width:260px"><h3>En qué se gastó</h3>${gRank(grupo(L, z => z.t), z => sol(z.t))}</div><div class="card" style="flex:1;min-width:260px"><h3>Quién gastó</h3>${gRank(grupo(L, quien), z => sol(z.t))}</div></div>
 ${g === 'dia' ? '' : `<div class="card"><h3>${g === 'anio' ? 'Mes por mes' : 'Día por día'}</h3>${T.map(z => `<button type="button" class="grk" data-gsd="${z.z}" style="width:100%;background:none;border:0;padding:4px 0;text-align:left;color:inherit;font:inherit;cursor:pointer"><span>${esc(z.n)} ›</span><b>${sol(z.t)}</b><div class="cq-bar"><i style="width:${Math.max(3, z.t / mx * 100)}%"></i></div></button>`).join('')}</div>`}
 <div class="card"><h3>Cada gasto</h3><input class="inp" id="gsQ" value="${esc(q)}" placeholder="Buscar: cena, combustible, un nombre…" autocomplete="off" aria-label="Buscar un gasto" style="margin-bottom:6px;width:100%">
 ${V.map(z => `<div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><div style="min-width:0;overflow-wrap:anywhere"><b>${esc(z.t)}</b>${tagT(z.n)}${nota(z) ? ` · ${esc(nota(z))}` : ''}<div class="mut" style="font-size:13px">${esc([dL(z.f) + (z.h ? ' ' + z.h : ''), z.uni ? quien(z) + (z.ruta ? ', ruta ' + z.ruta : '') : 'Depósito', z.yape ? 'Yape de ' + z.yape : 'Efectivo', z.fac ? 'Comprobante ' + z.fac : 'Sin comprobante', 'Registró ' + z.por].join(' · '))}</div></div><b style="white-space:nowrap">${sol(z.m)}</b></div>`).join('') || '<p class="mut">Ningún gasto con ese filtro.</p>'}
 ${O.length > V.length ? `<button class="btn" id="gsT" style="width:100%;margin-top:10px;min-height:46px">Ver los ${O.length}</button>` : ''}</div>${J.sueldos ? sue(J) : ''}<p class="mut" style="font-size:13px">Solo cuentan los gastos registrados en Depósito y los de cuentas ya terminadas. Los pagos a Llamagas no son gastos.</p>`
  }
  const sue = J => `<div class="card row" style="justify-content:space-between"><span>Aparte: sueldos y adelantos pagados</span><b>${sol(J.sueldos)}</b></div>`;
  const cada = (s, f) => document.querySelectorAll(s).forEach(b => b.onclick = () => { f(b); render() });
  function bind() {
    cada('[data-gsg]', b => { g = b.dataset.gsg; todo = false; tp = qn = '' }); cada('[data-gsm]', b => mover(+b.dataset.gsm)); cada('[data-gst]', b => tp = b.dataset.gst); cada('[data-gsp]', b => qn = b.dataset.gsp);
    cada('[data-gsd]', b => { const z = b.dataset.gsd; if (z.length === 7) { g = 'mes'; ref = z + '-01' } else { g = 'dia'; ref = z } todo = false; scrollTo(0, 0) }); cada('#gsH', () => { ref = '' }); cada('#gsT', () => todo = true); cada('#gsR', () => delete C[k()]);
    const f = document.querySelector('#gsF'); if (f) f.onchange = () => { if (f.value && f.value <= hoy()) { ref = f.value; tp = qn = ''; render() } };
    const i = document.querySelector('#gsQ'); if (i) i.oninput = () => { q = i.value; const p = i.selectionStart; render(); const n = document.querySelector('#gsQ'); if (n) { n.focus(); n.setSelectionRange(p, p) } }
  }
  function pdf() {
    const J = C[k()]; if (!J || J.error) return null; const L = filtra(J.L), t = suma(L), U = suma(L.filter(z => z.uni)), fl = [tp, qn, q.trim()].filter(Boolean), pc = v => t ? Math.round(v / t * 100) + '%' : '-';
    const d = CQP.nuevo({ titulo: 'Gastos · ' + titulo(), sub: ['Gastos oficiales de la empresa' + (fl.length ? ' · solo: ' + fl.join(', ') : '')], hero: [['Gasto total', sol(t), L.length + ' gasto(s)', 'dinero']] });
    d.kpis([['De nuestras unidades', sol(U)], ['Del depósito', sol(r2(t - U))], ['Pagado con Yape', sol(suma(L.filter(z => z.yape)))], ...(J.sueldos ? [['Sueldos, aparte', sol(J.sueldos)]] : [])]);
    const cg = [{ t: '', w: 2.4 }, { t: 'Gastos', w: .7, al: 'r' }, { t: 'Monto', w: 1, al: 'r' }, { t: 'Parte', w: .7, al: 'r' }], fg = f => grupo(L, f).map(z => ({ c: [z.n, z.c, sol(z.t), pc(z.t)] }));
    d.h('En qué se gastó').tabla(cg, fg(z => z.t), { vacio: 'Sin gastos.' }); d.h('Quién gastó').tabla(cg, fg(quien), { vacio: 'Sin gastos.' });
    if (g !== 'dia') d.h(g === 'anio' ? 'Mes por mes' : 'Día por día').tabla([{ t: g === 'anio' ? 'Mes' : 'Día', w: 2.4 }, { t: 'Monto', w: 1, al: 'r' }], tramos(L).map(z => ({ c: [z.n, sol(z.t)] })), { vacio: 'Sin gastos.' });
    d.h('Cada gasto').tabla([{ t: 'Fecha', w: 1.2 }, { t: 'Gasto', w: 1.1 }, { t: 'Detalle', w: 1.8 }, { t: 'Quién', w: 1.6 }, { t: 'Pagó con', w: 1 }, { t: 'Comprobante', w: 1 }, { t: 'Monto', w: .9, al: 'r' }], orden(L).reverse().map(z => ({ c: [fP(z.f) + (z.h ? ' ' + z.h : ''), z.t, nota(z) || '-', quien(z) + (z.ruta ? ', ' + z.ruta : ''), z.yape ? 'Yape de ' + z.yape : 'Efectivo', z.fac || 'No', sol(z.m)] })), { vacio: 'Sin gastos.' });
    return [d, 'Gastos_' + k().replace('|', '_a_')]
  }
  return { vista, bind, pdf, limpiar() { for (const x in C) delete C[x] } }
})();
