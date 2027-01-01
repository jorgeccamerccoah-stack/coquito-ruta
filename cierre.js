/* Cerrar el día (Administración): una sola lista con lo que falta para terminar. No guarda nada: lee lo ya registrado y lleva a la pantalla donde se arregla.
   Los días sin cerrar quedan 3 días en plazo (abiertos()); después son «No cerrada». Usa de admin.html: abiertos, cieNo, D, ses, tab, render, hoyL, fP, diaF, sol, c2, esc, norm, undDe, undPide, undEst, fiaAvisos, cajaDia, conCaja, cj, CQX, CQAlc, CQCob, pdfDia y bajarPdf. */
window.CQDia = (() => {
  let f = '', env = false, ab = '';
  const ayer = () => { const d = new Date(hoyL() + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toLocaleDateString('en-CA') }, dias = () => [...abiertos(), hoyL()], dia = () => f && dias().includes(f) ? f : (f = hoyL());
  const sinDuenoYape = v => { let t = 0; for (const m of String(v.nota || '').matchAll(/Yape a [^·]+? S\/ ([\d.]+)/g)) t += +m[1]; return c2((+v.yape || 0) - t) };
  /* e: 'ok' listo, 'no' falta, 'va' cargando; ir: a dónde lleva. Textos cortos: el dueño pidió poca lectura y pocos botones */
  function pasos(h) {
    const P = [], rt = (D.rutas || []).filter(r => r.fecha === h), ab_ = rt.filter(r => !r.cierre), U = undDe(h), N = t => norm(t || '').trim(), V = conCaja(h, () => (D.deposito || []).filter(v => v.fecha === h && v.estado !== 'ANULADA'));
    const p = (k, t, falta, d, ir) => P.push({ k, t, e: falta === null ? 'va' : falta ? 'no' : 'ok', d, ir }), nom = L => L.slice(0, 3).join(', ') + (L.length > 3 ? ' y ' + (L.length - 3) + ' más' : '');
    /* si la oficina ya terminó la cuenta de ese repartidor, una ruta que olvidó cerrar en su celular no frena el día */
    const sinC = ab_.filter(r => !(U || []).some(x => N(x.repartidor) === N(r.repartidor) && undEst(x)[0] !== 'w'));
    p('rut', 'Cerrar rutas', ab_.length && !U ? null : sinC.length, nom(sinC.map(r => r.repartidor)), () => tab = 'viv');
    if (!U) p('ren', 'Terminar cuentas de repartidores', null, '');
    else { const L = [...U.filter(x => undEst(x)[0] === 'w').map(x => x.repartidor), ...rt.filter(r => r.cierre && !U.some(x => N(x.repartidor) === N(r.repartidor)) && !V.some(v => N(v.cliente) === N(r.repartidor))).map(r => r.repartidor)]; p('ren', 'Terminar cuentas de repartidores', L.length, nom([...new Set(L)]), () => { renDia = h; renL = null; renId = ''; renD = null; tab = 'ren' }) }
    const A = fiaAvisos().filter(x => x.fecha === h); p('fia', 'Anotar deudas de clientes', A.length, nom(A.map(x => x.cliente + ' ' + sol(x.monto))), () => tab = 'fia');
    const Y = (D.yapeCtas || []).length ? V.map(v => ({ v, m: sinDuenoYape(v) })).filter(x => x.m > .004) : []; p('yap', 'Decir a quién llegó el Yape', Y.length, nom(Y.map(x => (x.v.cliente || 'Cliente final') + ' ' + sol(x.m))), () => { depF = h; depModo = 'rep'; tab = 'dep' });
    if (h === hoyL()) { const C = CQX.cnt.lista; p('cnt', 'Contar balones', C === null ? null : !C.some(x => x.fecha === h), '', () => tab = 'cnt') }
    if (CQCaja.on() && h >= D.cajas.desde) { const L = CQCaja.faltan(h); p('mca', 'Entregar las cajas', L.length, nom(L.map(z => CQCaja.largo(z.n))), () => tab = 'mca') }
    if (D.cajaMov) { const X = cajaDia(h), q = X.DEP, c = q.c, hubo = X.V.length || X.G.length || X.mv.length || q.queda, vj = c && Math.abs(c.debe - q.queda) > .005; p('cua', 'Contar el efectivo y cerrar', hubo && (!c || vj), vj ? 'Cambió después de cuadrar' : 'Debe haber ' + sol(q.queda), () => { cj.f = h; tab = 'cua' }) }
    return P
  }
  /* ---------- Revisa antes de cerrar: gastos que parecen mal anotados. Solo avisa: no traba el cierre ni cambia nada sin un toque ---------- */
  const COM = ['Almuerzo', 'Desayuno', 'Cena'], RT = [['Viático', /\bviat|\bbiatic/], ['Combustible', /\bcomb[a-z]*stible|petrol|gasolin|\bdiesel/], ['Hostal', /hosped|hostal|\bhotel/], ['Mantenimiento', /lavad|engras|llant|parchad|soldad|repara/], ['Transporte o flete', /\bmoto\b|mototaxi|\btaxi|\bflete|peaje/], ['Desayuno', /desayun/], ['Cena', /\bcenas?\b/], ['Almuerzo', /almuer/]];
  const fam = t => COM.includes(t) ? 'comida' : t, limpia = t => norm(String(t || '').replace(/^AGREGADO DESPUÉS.*?(?: · |$)/, '')).replace(/\s+/g, ' ').trim();
  function otroTipo(g) { if (!RT.some(x => x[0] === g.tipo)) return ''; const n = limpia(g.nota), M = RT.filter(x => x[1].test(n)).map(x => x[0]); return M.length && !M.some(t => fam(t) === fam(g.tipo)) ? M[0] : '' }
  const kR = h => 'cq_rev_' + h, vistos = h => { try { return JSON.parse(localStorage.getItem(kR(h)) || '[]') } catch (e) { return [] } };
  function avisos(h) {
    const G = conCaja(h, () => gastosDia(h)).filter(g => g.estado !== 'ANULADA'), O = [], ya = vistos(h), q = g => gNo(g) + ' · ' + sol(g.monto), por = g => g.por ? 'Lo anotó ' + nomC(g.por) : '';
    for (const g of G) {
      if (deRend(g)) continue;
      if (llaRe.test([g.tipo, g.nota].join(' '))) { O.push({ k: 'l-' + g.id, t: 'Pago a Llamagas anotado como gasto', d: q(g), b: llaPasa(g) ? `<button class="btn p" data-glla="${esc(g.id)}">Es pago a Llamagas</button>` : '' }); continue }
      const bo = CQCob.boton(g); if (bo) { O.push({ k: 'd-' + g.id, t: 'Parece un sueldo o una deuda, no un gasto', d: q(g), b: bo }); continue }
      const t = otroTipo(g); if (t) O.push({ k: 't-' + g.id, t: 'El tipo no coincide con el detalle', d: `${q(g)} está en «${g.tipo}»`, b: g.por === ses.nombre ? `<button class="btn p" data-rvt="${esc(g.id)}|${esc(t)}">Pasar a ${esc(t)}</button>` : '', n: g.por === ses.nombre ? '' : por(g) + ': solo esa persona puede cambiar el tipo' })
    }
    G.forEach((a, i) => G.slice(i + 1).forEach(b => { const na = limpia(a.nota), igual = na && na === limpia(b.nota); if (Math.abs(a.monto - b.monto) > .004 || a.monto < 20 || (deRend(a) && deRend(b)) || !(igual || (a.monto >= 50 && a.tipo === b.tipo))) return; O.push({ k: 'r-' + [a.id, b.id].sort().join('_'), t: 'Dos gastos iguales: ¿es el mismo?', d: gNo(a) + ' y ' + gNo(b) + ' · ' + sol(a.monto) + ' cada uno', b: `<button class="btn" data-rvg="1">Ver los gastos</button>`, n: 'Si se repitió, anula uno.' }) }));
    /* la misma venta escrita dos veces: mismo cliente con DNI, unidad, cantidad y total */
    const V = conCaja(h, () => (D.deposito || []).filter(v => v.fecha === h && v.estado !== 'ANULADA' && v.dni && v.cantidad > 0));
    V.forEach((a, i) => V.slice(i + 1).forEach(b => { if (a.dni !== b.dni || (a.unidad || '') !== (b.unidad || '') || a.balon !== b.balon || a.cantidad !== b.cantidad || Math.abs(a.total - b.total) > .004 || depGrupo(a.id) === depGrupo(b.id)) return; O.push({ k: 'v-' + [a.id, b.id].sort().join('_'), t: 'Dos ventas iguales: ¿es la misma?', d: `${a.cliente}: ${vTxt(a)} · ${sol(a.total)}. A las ${a.hora} (${nomC(a.por)}) y a las ${b.hora} (${nomC(b.por)})`, b: `<button class="btn" data-rvv="${esc(a.cliente)}">Ver las ventas</button>`, n: 'Si se repitió, anula una.' }) }));
    return O.filter(x => !ya.includes(x.k))
  }
  function revHtml(h) {
    if (soloVer() || !['hoy', 'plazo'].includes(diaEst(h))) return ''; const O = avisos(h); if (!O.length) return '';
    return `<div class="card" data-rev="${h}" style="border-left:5px solid #F28C28"><h3 style="margin-top:0">Revisa antes de cerrar (${O.length})</h3>${O.map(x => `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${esc(x.t)}</b><div class="mut" style="overflow-wrap:anywhere">${esc(x.d)}</div>${x.n ? `<div class="mut" style="font-size:13.5px">${esc(x.n)}</div>` : ''}<div class="row" style="gap:8px;margin-top:8px">${x.b}<button class="btn" data-rvk="${esc(x.k)}">Está bien así</button></div></div>`).join('')}</div>`
  }
  function revBind() {
    const w = document.querySelector('[data-rev]'); if (!w) return; const h = w.dataset.rev; bLlaX();
    w.querySelectorAll('[data-gpasa]').forEach(b => b.onclick = () => CQCob.mover(b.dataset.gpasa));
    w.querySelectorAll('[data-rvk]').forEach(b => b.onclick = () => { try { localStorage.setItem(kR(h), JSON.stringify([...vistos(h), b.dataset.rvk])) } catch (e) { } render() });
    w.querySelectorAll('[data-rvv]').forEach(b => b.onclick = () => { depN = 'c|' + b.dataset.rvv; depModo = 'venta'; tab = 'dep'; h === hoyL() ? (depF = h, render()) : cuDia(h); const l = document.querySelector('#dnF'); l ? l.scrollIntoView({ block: 'center' }) : scrollTo(0, 0) });
    w.querySelectorAll('[data-rvg]').forEach(b => b.onclick = () => { depF = h; depModo = 'gasto'; tab = 'dep'; render(); scrollTo(0, 0) });
    /* el servidor deja corregir un gasto a quien lo anotó, mandándolo otra vez con su mismo número */
    w.querySelectorAll('[data-rvt]').forEach(b => b.onclick = async () => { const i = b.dataset.rvt.lastIndexOf('|'), g = (D.gastos || []).find(x => x.id === b.dataset.rvt.slice(0, i)), t = b.dataset.rvt.slice(i + 1); if (!g || b.disabled) return; b.disabled = true; b.textContent = 'Guardando…'; post.ultimo = ''; const nt = String(g.nota || '').replace(/^AGREGADO DESPUÉS.*?(?: · |$)/, '');
      const ok = await post({ accion: 'gastoDep', id: g.id, de: gDe0(g), tipo: t, monto: g.monto, factura: g.factura || '', nota: nt }); if (ok) { g.tipo = t; toast('Pasado a ' + t); render(); cargar() } else { b.disabled = false; b.textContent = 'Pasar a ' + t; toast(post.ultimo ? 'No se cambió: ' + post.ultimo : 'Sin conexión: vuelve a tocar.') } })
  }
  function css() { if (document.getElementById('cdd-css')) return; const s = document.createElement('style'); s.id = 'cdd-css'; s.textContent = `.cdd-b{height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin:14px 0 10px}.cdd-b i{display:block;height:100%;background:#15803D;border-radius:9px}.cdd-ok{margin:10px 0 0;color:light-dark(#15803D,#86EFAC)}.cdd-t small{display:block;opacity:.75;font-size:13.5px}`; document.head.appendChild(s) }
  function html() {
    css(); const h = dia(), P = pasos(h), F = P.filter(x => x.e === 'no'), ok = P.filter(x => x.e === 'ok'), va = P.some(x => x.e === 'va'), listo = ok.length === P.length;
    return `<div class="card"><div class="row" style="justify-content:space-between;gap:10px"><h2 style="margin:0">Cerrar el día</h2><div class="seg">${dias().map(k => [k, k === hoyL() ? 'Hoy' : k === ayer() ? 'Ayer' : fP(k).slice(0, 5)]).map(([k, t]) => `<button data-cdf="${k}" aria-pressed="${h === k}">${t}</button>`).join('')}</div></div>
 <div class="cdd-b" role="progressbar" aria-valuemin="0" aria-valuemax="${P.length}" aria-valuenow="${ok.length}" aria-label="Avance"><i style="width:${Math.round(ok.length / P.length * 100)}%"></i></div>
 ${listo ? `<p style="font-size:18px;margin:14px 0" role="status"><b class="good">✓ Día cerrado</b></p><button class="btn p" id="cddP" style="width:100%;min-height:52px" ${env ? 'disabled' : ''}>${env ? 'Preparando…' : 'Bajar PDF del día'}</button>`
        : F.map(x => `<button class="pend-i" data-cdg="${x.k}"><span class="pend-n">!</span><span class="pend-t cdd-t">${x.t}${x.d ? `<small>${esc(x.d)}</small>` : ''}</span><span class="pend-a">›</span></button>`).join('') + (va ? '<p class="mut" style="margin:10px 0 0">Revisando…</p>' : '') + (ok.length ? `<p class="cdd-ok">✓ ${ok.length} de ${P.length} listo</p>` : '')}</div>` + revHtml(h)
  }
  /* la única entrada: una línea en Inicio */
  const linea = () => `${cieNo().length ? `<div class="card" style="border-left:5px solid #C62828;padding:12px 14px"><b class="bad">No cerrada: ${esc(cieNo().map(x => fP(x.f)).join(', '))}</b><div class="mut" style="font-size:13.5px">Pasaron los 3 días. La revisan los dueños.</div></div>` : ''}<button class="pend-i" data-go="cdd">${abiertos().length ? `<span class="pend-n">${abiertos().length}</span>` : ''}<span class="pend-t cdd-t"><b>Cerrar el día</b>${abiertos().length ? `<small>Sin cerrar: ${esc(abiertos().map(k => fP(k).slice(0, 5) + ' (hasta el ' + fP(D.diasAbiertos[k]).slice(0, 5) + ')').join(', '))}</small>` : ''}</span><span class="pend-a">Ver qué falta ›</span></button>`;
  function bind() {
    const h = dia(); revBind(); undPide2(h); if (CQX.cnt.lista === null && !CQX.cnt._c) { CQX.cnt._c = 1; CQ.get({ accion: 'conteos', token: ses.token }).then(j => { CQX.cnt._c = 0; CQX.cnt.lista = (j && j.lista) || []; if (tab === 'cdd') render() }, () => { CQX.cnt._c = 0 }) }
    document.querySelectorAll('[data-cdf]').forEach(b => b.onclick = () => { f = b.dataset.cdf; render() });
    document.querySelectorAll('[data-cdg]').forEach(b => b.onclick = () => { const x = pasos(h).find(p => p.k === b.dataset.cdg); if (x) { x.ir(); render(); scrollTo(0, 0) } });
    const p = $('#cddP'); if (p) p.onclick = async () => { if (env) return; env = true; p.disabled = true; p.textContent = 'Preparando…'; try { await CQP.bajar(...pdfDia(h)) } catch (e) { toast('No se pudo crear el PDF. Vuelve a tocar.') } env = false; if (tab === 'cdd') render() }
  }
  /* las cuentas de unidades de ese día (rendInforme): se vuelve a dibujar al llegar */
  function undPide2(h) { if (undDe(h) && und.de === D) return; if (ab === h) return; ab = h; undPide(h); let n = 0; const t = setInterval(() => { if (undDe(h) || ++n > 60) { clearInterval(t); ab = ''; if (tab === 'cdd' && undDe(h)) render() } }, 250) }
  return { html, bind, linea, revHtml, revBind, avisos, falta: h => pasos(h).filter(x => x.e === 'no' && x.k !== 'cua').map(x => x.t), pasos: () => pasos(dia()) }
})();
