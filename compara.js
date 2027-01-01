/* Este mes contra el anterior (Resumen del dueño): los mismos días de cada mes. Une lo oficial del sistema con el Historial de Excel:
   de cada día se toma la cuenta más completa de las dos, nunca se suman. Solo mira. Usa de dueno.html: esc, sol, nf, hoyISO, CQ, ses, render, ZV. */
window.CQCmp = (() => {
  const S = { k: '', a: null, b: null, va: 0, no: '' }, M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'], r2 = n => Math.round(n * 100) / 100;
  const NO = ['Llamagas', 'GLP pagado', 'Garantías y fierros', 'Deudas y faltantes', 'Entregado a socios', 'Sueldos y adelantos']; /* no son gasto del negocio, o van aparte */
  const ant = m => { const [y, n] = m.split('-').map(Number); return n === 1 ? (y - 1) + '-12' : y + '-' + String(n - 1).padStart(2, '0') }, fin = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
  async function pide(render) {
    const h = hoyISO(), k = h; if (S.va || S.k === k || S.no === k) return; S.va = 1; const m = h.slice(0, 7), p = ant(m), q = (d, a) => CQ.get({ accion: 'resumen', desde: d, hasta: a, zona: '', token: ses.token });
    const [H, A, B] = await Promise.all([CQ.get({ accion: 'historial', token: ses.token }), q(m + '-01', h), q(p + '-01', p + '-' + String(Math.min(+h.slice(8), fin(p))).padStart(2, '0'))]).catch(() => [null]); S.va = 0;
    if (!A || !B || !A.rutas || !B.rutas) { S.no = k; return } const L = (H && H.lista) || [];
    const junta = (mes, R, hasta) => {
      const o = {}, T = { b: 0, v: 0, g: 0, n: 0 }; for (const x of R.rutas) { const z = o[x.fecha] = o[x.fecha] || { b: 0, v: 0, g: 0 }; z.b += x.vendidos || 0; z.v += x.total || 0; z.g += x.gasto || 0 }
      const E = {}; for (const d of L) if (d.f.startsWith(mes) && +d.f.slice(8) <= hasta) E[d.f] = { b: d.b[0] + d.b[1] + d.b[2], v: d.v, g: Object.entries((d.r || {}).g || {}).reduce((a, [c, v]) => a + (NO.includes(c) ? 0 : v), 0) };
      for (const f of new Set([...Object.keys(o), ...Object.keys(E)])) { const a = o[f], b = E[f], x = !a ? b : !b ? a : a.b >= b.b ? a : b; if (!x.b && !x.v) { T.g += x.g; continue } T.b += x.b; T.v += x.v; T.g += x.g; T.n++ } T.v = r2(T.v); T.g = r2(T.g); return T
    };
    const d = +h.slice(8); S.a = { m, ...junta(m, A, d) }; S.b = { m: p, ...junta(p, B, Math.min(d, fin(p))) }; S.k = k; S.d = d; render()
  }
  function css() { if (document.getElementById('cmp-css')) return; const s = document.createElement('style'); s.id = 'cmp-css'; s.textContent = `.cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:10px}.cmp>div{border:1px solid var(--line);border-radius:14px;padding:11px 14px}.cmp span,.cmp small{display:block;font-size:13.5px;opacity:.85}.cmp b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.cmp em{font-style:normal;font-weight:800;opacity:1!important}`; document.head.appendChild(s) }
  function html() {
    if (!S.a || !S.b.n || S.k !== hoyISO()) return ''; css(); const { a, b, d } = S, s0 = n => 'S/ ' + Math.round(n).toLocaleString('es-PE'), N = m => M[+m.slice(5) - 1];
    const c = (t, x, y, f, mal) => { const p = y ? Math.round((x - y) / Math.abs(y) * 100) : null, bien = mal ? p <= 0 : p >= 0; return `<div><span>${t}</span><b>${f(x)}</b><small>${p === null ? 'sin datos antes' : `<em class="${p === 0 ? '' : bien ? 'good' : 'bad'}">${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p)}%</em> antes ${f(y)}`}</small></div>` };
    return `<div class="card"><h3 style="margin-top:0">${N(a.m)[0].toUpperCase() + N(a.m).slice(1)} contra ${N(b.m)}</h3><p class="mut" style="margin:-4px 0 0">Del 1 al ${d} de cada mes</p><div class="cmp">${c('Balones', a.b, b.b, nf)}${c('Venta', a.v, b.v, s0)}${c('Gastos', a.g, b.g, s0, 1)}</div></div>`
  }
  /* la ganancia no va: de los meses de Excel no hay costo del gas, y el costo vive en Compras y costos, con código */
  return { pide, html, dato: () => S }
})();
