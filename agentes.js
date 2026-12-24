/* Los agentes en el panel de administración: le cuentan al usuario lo que encontraron en los datos que su panel ya tiene.
   - Usan las mismas revisiones que «Mundo Coquito» (mundo.js). No piden nada más al servidor y no cambian ningún dato.
   - «Ya lo revisé» se guarda solo en este equipo (cq_ag_ok).
   - Los faltantes de los repartidores (pasos con priv) los ve solo el dueño.
   - Guía: acompaña paso a paso en la pantalla abierta. Los pasos los define cada página (o.guia); aquí solo se muestran. No llena ni guarda nada.
   - Nunca escribir aquí nombres de personas: el repositorio es público. */
window.CQAgentes = (() => {
  'use strict';
  let o = null, nodo = null, abierto = false, quien = 'uku', dia = '', charla = [], globo = null, tg = 0, ultG = 0, vistos = new Set(), ulD = null, ulT = 0, A = {}, listo = false, reloj = 0;
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = x => +x || 0, c2 = n => Math.round(num(n) * 100) / 100;
  const sol = n => (n < 0 ? '−' : '') + 'S/ ' + Math.abs(num(n)).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nf = n => num(n).toLocaleString('es-PE');
  const pl = (n, a, b) => nf(n) + ' ' + (n === 1 ? a : b), suma = (L, f) => c2(L.reduce((a, x) => a + num(f(x)), 0)), fd = f => String(f).split('-').reverse().slice(0, 2).join('/');
  const hoyF = () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10), antes = f => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) };
  const RUTA = (() => { try { return new URL('.', document.currentScript.src).href } catch (e) { return '' } })();
  const IR = { dep: 'Ver en Depósito', cua: 'Ver el Cuadro del día', ped: 'Ver los pedidos', caj: 'Ir a Caja del día', gas: 'Ver los gastos', dis: 'Ver tiendas y distribuidores', cli: 'Ver los clientes', viv: 'Ver Rutas en vivo', ren: 'Ir a Rendir cuenta', fia: 'Ver los fiados', deu: 'Ver Deudas y pendientes' };
  const HOLA = { uku: 'Reviso las ventas del depósito.', cen: 'Reviso la caja y los gastos.', hue: 'Reviso las rutas y lo que falta entregar.', cha: 'Reviso cómo van comprando los clientes.' };

  /* ---- lo ya revisado, en este equipo ---- */
  /* o.propio: un solo agente con los datos de esa persona (app del repartidor, Mi cuenta). Sin mundo.js y sin «Ayer» */
  const AGS = () => o.propio ? [].concat(o.propio) : CQMundo.AGENTES.filter(a => !a.solo), KS = () => AGS().map(a => a.k);
  const clave = (f, k, v) => { let h = 5381; for (const c of f + k + v.t + v.d) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36) };
  const leeOk = () => { try { return JSON.parse(localStorage.getItem('cq_ag_ok') || '{}') } catch (e) { return {} } };
  const guardaOk = m => { const lim = new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10); for (const k in m) if (m[k] < lim) delete m[k]; try { localStorage.setItem('cq_ag_ok', JSON.stringify(m)) } catch (e) { } };

  /* ---- revisar: {uku:{hoy:[avisos],ayer:[…]},…} ---- */
  function revisa() { const D = o.datos(); if (!D || (!o.propio && !window.CQMundo)) return; const hoy = hoyF(), ok = leeOk(), F = { hoy, ayer: antes(hoy) }; A = { D, F };
    if (o.propio) { for (const a of AGS()) { let L = []; try { L = a.avisos(D) } catch (e) { } A[a.k] = { hoy: L.map(v => { const id = clave(hoy, a.k, v); return { ...v, id, ok: !!ok[id] } }), ayer: [] } } return }
    for (const a of AGS()) { A[a.k] = {}; for (const q in F) A[a.k][q] = a.pasos.flatMap(p => { if (p.priv && !o.dueno()) return []; let r; try { r = p.f(D, F[q], hoy) } catch (e) { return [] } return r.av.map(v => { const id = clave(F[q], a.k, v); return { ...v, ir: p.ir, id, ok: !!ok[id] } }) });
      /* lo que no depende del día (pedidos, fiados…) sale una sola vez, en «Hoy» */
      const h = new Set(A[a.k].hoy.map(v => v.t + v.d)); A[a.k].ayer = A[a.k].ayer.filter(v => !h.has(v.t + v.d)) } }
  const pend = (k, q) => A[k] ? A[k][q].filter(v => !v.ok) : [], total = k => A[k] ? pend(k, 'hoy').length + pend(k, 'ayer').length : 0, todo = () => KS().reduce((s, k) => s + total(k), 0);

  /* ---- preguntas con respuesta calculada al momento ---- */
  const dep = f => (A.D.deposito || []).filter(v => v.fecha === f && v.estado !== 'ANULADA'), gas = f => (A.D.gastos || []).filter(g => g.fecha === f && g.ruta === 'Depósito'), rr = f => (A.D.rendRec || []).filter(x => x.fecha === f);
  const nom = v => (v.cliente || v.tipo || 'Cliente') + (v.unidad ? ' · ' + v.unidad : ''), lista = (L, n = 6) => L.slice(0, n).join('\n') + (L.length > n ? `\ny ${L.length - n} más.` : '');
  const P = {
    uku: [['¿Cuánto vendimos?', f => { const V = dep(f); if (!V.length) return 'Todavía no hay ventas en el depósito.'; const T = ['10', '5', '45'].map(t => [t, suma(V.filter(v => String(v.balon).startsWith(t + ' ')), v => v.cantidad)]).filter(x => x[1]); return `En el depósito, ${pl(suma(V, v => v.cantidad), 'balón', 'balones')} por ${sol(suma(V, v => v.total))}.\n` + T.map(([t, n]) => `${t} kg: ${nf(n)}`).join('\n') }],
      ['¿Quién llevó más?', f => { const M = {}; dep(f).filter(v => v.tipo !== 'Cliente final').forEach(v => { const k = nom(v); M[k] = M[k] || [0, 0]; M[k][0] += num(v.cantidad); M[k][1] += num(v.total) }); const L = Object.entries(M).sort((a, b) => b[1][0] - a[1][0]); return L.length ? lista(L.map(([k, x]) => `${k}: ${pl(x[0], 'balón', 'balones')}, ${sol(x[1])}`), 5) : 'Todavía no hay ventas a tiendas ni distribuidores.' }],
      ['¿Hay pedidos?', () => { const L = (A.D.pedidos || []).filter(p => p.estado === 'pendiente'); return L.length ? lista(L.map(p => `${p.cliente}: ${[[p.k10, 10], [p.k5, 5], [p.k45, 45]].filter(x => x[0]).map(x => `${nf(x[0])} de ${x[1]} kg`).join(', ') || 'sin cantidad'}`)) : 'Ningún pedido esperando.' }]],
    cen: [['¿Qué falta para cuadrar?', (f, q) => { const L = []; const so = pend('cen', q).filter(v => /gasto/i.test(v.t)), y = pend('uku', q).filter(v => v.t === 'Pagó todo en efectivo'), rep = pend('uku', q).filter(v => v.t === 'Dos ventas iguales'), n = num(A.D.rendAbiertas);
        so.forEach(v => L.push('Gastos: ' + v.t.charAt(0).toLowerCase() + v.t.slice(1))); if (y.length) L.push(`Confirmar si ${y.length === 1 ? 'un distribuidor pagó' : y.length + ' distribuidores pagaron'} todo en efectivo`); if (rep.length) L.push(`Revisar ${pl(rep.length, 'venta repetida', 'ventas repetidas')}`); if (n) L.push(`Terminar ${pl(n, 'reporte de unidad', 'reportes de unidades')} en Rendir cuenta`);
        if (!(A.D.cajaMovs || []).some(m => m.tipo === 'cierre' && m.fecha === f)) L.push('Contar el dinero y guardar el cuadre en Caja del día'); return L.length ? L.map((x, i) => `${i + 1}. ${x}`).join('\n') : 'Nada. El cuadre ya está guardado y no veo nada pendiente.' }],
      ['¿Cuánto efectivo debe haber?', f => { const c = o.caja && o.caja(f); return c ? `${sol(c2(c.dep + c.ren))}. Es lo mismo que dice Caja del día.` : 'No pude calcularlo. Míralo en Caja del día.' }],
      ['¿Cuánto entró por Yape?', f => { const y = suma(dep(f), v => v.yape), r = suma(rr(f), x => x.yape), b = suma(dep(f), v => v.banco) + suma(rr(f), x => x.banco); return y || r || b ? `Yape: ${sol(c2(y + r))}\nBancos: ${sol(b)}` : 'No hay Yape ni transferencias anotadas ese día.' }],
      ['¿Cuánto gastamos?', f => { const G = gas(f); return G.length ? `${sol(suma(G, g => g.monto))} en ${pl(G.length, 'gasto', 'gastos')} del depósito.\n` + lista(G.slice().sort((a, b) => b.monto - a.monto).map(g => `${g.nota || g.tipo || 'Gasto'}: ${sol(g.monto)}`), 5) : 'No hay gastos del depósito ese día.' }]],
    hue: [['¿Quién está en la calle?', () => { const L = (A.D.rutas || []).filter(r => r.fecha === A.F.hoy && !r.cierre); return L.length ? lista(L.map(r => `${r.ruta}: ${r.repartidor}${r.salida ? ', salió ' + r.salida : ''}`)) : 'Nadie tiene una ruta abierta hoy.' }],
      ['¿Qué rutas ya cerraron?', f => { const L = (A.D.rutas || []).filter(r => r.fecha === f && r.cierre); return L.length ? lista(L.map(r => `${r.ruta}: ${pl(num(r.vendidos), 'balón', 'balones')}, cerró ${r.cierre}`)) : 'Ninguna ruta cerrada ese día.' }],
      ['¿Quién nos debe?', () => { const L = (A.D.fiados || []).filter(x => x.estado === 'pendiente'); return L.length ? lista(L.map(x => `${x.cliente}: ${sol(x.monto)} (${fd(x.fecha)})`)) : 'Nadie. No hay fiados por cobrar.' }],
      ['¿Qué balones debemos?', () => { const L = (A.D.pendientes || []).filter(x => x.estado === 'abierto' && x.entregar > num(x.entregado)); return L.length ? lista(L.map(x => `${x.cliente}: ${nf(x.entregar - num(x.entregado))}`)) : 'Ninguno. Todo está entregado.' }]],
    cha: [['¿Quién compró más?', f => { const c = CQMundo.compras(A.D, f), m = f.slice(0, 7), L = c.L.map(x => [x.n, suma(x.V.filter(v => v.fecha.startsWith(m)), v => v.cantidad)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); return L.length ? 'Este mes:\n' + lista(L.map(x => `${x[0]}: ${pl(x[1], 'balón', 'balones')}`), 5) : 'Todavía no hay compras de tiendas ni distribuidores este mes.' }],
      ['¿Quién no vino esta semana?', f => { const c = CQMundo.compras(A.D, f), L = c.L.filter(x => x.hace >= 7 && x.D.length > 1).sort((a, b) => b.bal - a.bal); return c.dias < 8 ? `Solo tengo ${pl(c.dias, 'día', 'días')} de ventas guardadas. Pregúntame la próxima semana.` : L.length ? lista(L.map(x => `${x.n}: última compra el ${fd(x.D[x.D.length - 1])}`), 8) : 'Todos los que compran seguido vinieron en estos 7 días.' }],
      ['¿Cuántos compraron?', f => { const L = CQMundo.compras(A.D, f).L.filter(x => x.V.some(v => v.fecha === f)); return L.length ? `${pl(L.length, 'cliente', 'clientes')} entre tiendas y distribuidores:\n` + lista(L.map(x => `${x.n}: ${nf(suma(x.V.filter(v => v.fecha === f), v => v.cantidad))}`), 8) : 'Ninguna tienda ni distribuidor ese día.' }]] };
  const preg = k => o.propio ? AG(k).preg : P[k];

  /* ---- pantalla ---- */
  const CSS = `.ag{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:45;font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;--c:light-dark(#fff,#1B1D3C);--s:light-dark(#F1EFF9,#2A2D55);--i:light-dark(#1F1833,#F1EEFB);--m:light-dark(#554F6B,#B9B5D2);--l:light-dark(#E2DFEF,#383B6B);--p:light-dark(#6D28B8,#B98AF0);color:var(--i)}.ag *{box-sizing:border-box}.ag[hidden]{display:none!important}
.ag button{font:600 14px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;color:inherit;border:0;cursor:pointer;min-height:44px}.ag button:focus-visible{outline:3px solid #FFB800;outline-offset:2px}
.ag-c{display:block;overflow:hidden;position:relative;flex:none}.ag-c i{position:absolute;background-image:url(${RUTA}mundo/caras.webp?v=3);background-repeat:no-repeat;image-rendering:pixelated}
.ag-c.h i{animation:agH .55s steps(1,end) infinite}@keyframes agH{0%{background-position-x:calc(var(--w)*-1)}50%{background-position-x:calc(var(--w)*-2)}}
.ag .ag-b{position:relative;display:block;width:64px;height:64px;padding:0;border-radius:50%;background:light-dark(#E6DAF8,#3B2A63);box-shadow:0 6px 18px -6px #2a1b5099,0 0 0 3px var(--c)}.ag-b .ag-c{width:64px;height:64px;border-radius:50%}.ag-n{position:absolute;right:-4px;top:-4px;min-width:24px;height:24px;padding:0 6px;border-radius:99px;background:#FFD33D;color:#2A1200;font:800 13px/24px system-ui,sans-serif;text-align:center}.ag-n.k{background:#CFF2DF;color:#0F5B3C}
.ag-g{position:absolute;right:0;bottom:78px;width:min(300px,calc(100vw - 28px));background:var(--c);border-radius:18px;padding:12px 14px;box-shadow:0 12px 34px -10px #1a103899,0 0 0 1px var(--l)}.ag-g::after{content:'';position:absolute;right:26px;bottom:-8px;border:8px solid transparent;border-top-color:var(--c);border-bottom:0}.ag-g p{margin:0}.ag-g small{display:block;color:var(--m);font-size:13.5px;margin-top:3px}
.ag-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.ag-a button{padding:0 12px;border-radius:12px;background:var(--s)}.ag-a button.p{background:#6D28B8;color:#fff}
.ag-p{position:absolute;right:0;bottom:0;width:min(400px,calc(100vw - 28px));height:min(640px,calc(100dvh - 90px));display:flex;flex-direction:column;background:var(--c);border-radius:22px;overflow:hidden;box-shadow:0 20px 60px -14px #1a1038b3,0 0 0 1px var(--l)}
.ag-h{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 44px;gap:4px;padding:8px;background:var(--s)}.ag-h button{position:relative;display:grid;justify-items:center;gap:2px;padding:6px 2px;border-radius:14px;background:none;font-size:13.5px}.ag-h button[aria-selected=true]{background:var(--c)}.ag-h .ag-c{width:46px;height:42px}.ag-h .ag-n{right:14%;top:2px;min-width:20px;height:20px;line-height:20px;font-size:12px}.ag-h .x{font-size:24px;align-content:center}
.ag-d{display:flex;gap:6px;padding:10px 14px 0}.ag-d button{padding:0 14px;border-radius:99px;background:var(--s)}.ag-d button[aria-pressed=true]{background:#6D28B8;color:#fff}
.ag-t{flex:1;overflow-y:auto;padding:12px 14px;display:grid;gap:10px;align-content:start}.ag-m{background:var(--s);border-radius:4px 16px 16px 16px;padding:10px 12px;white-space:pre-line;overflow-wrap:anywhere;max-width:94%}.ag-m b{display:block}.ag-m.av{box-shadow:inset 0 0 0 1.5px #F2A93B}.ag-m.y{justify-self:end;background:#6D28B8;color:#fff;border-radius:16px 4px 16px 16px}.ag-m .ag-a button{background:var(--c)}.ag-m .ag-a button.p{background:#6D28B8}.ag-v{background:none!important;color:var(--p)!important;text-decoration:underline;padding:0 4px;justify-self:start}
.ag-q{padding:10px 14px 14px;border-top:1px solid var(--l)}.ag-q p{margin:0 0 6px;color:var(--m);font-size:13px}.ag-q div{display:flex;flex-wrap:wrap;gap:6px}.ag-q button{padding:0 12px;border-radius:99px;background:none;box-shadow:inset 0 0 0 1.5px var(--p);color:var(--p)}
.ag-w{position:absolute;right:76px;bottom:2px;width:min(340px,calc(100vw - 96px));background:var(--c);border-radius:16px;padding:10px 12px;box-shadow:0 10px 28px -10px #1a103880,0 0 0 1px var(--l);border-left:4px solid #FFB800}.ag-wt{padding-right:34px}.ag-wt small{display:block;color:var(--m);font-size:12.5px}.ag-wt b{display:block;font-size:15.5px;line-height:1.25}.ag-wt span{display:block;color:var(--m);font-size:13.5px;margin-top:2px}.ag-wb{display:flex;gap:6px;margin-top:8px}.ag-wb button{padding:0 14px;border-radius:12px;background:var(--s)}.ag-wb button.p{background:#6D28B8;color:#fff}.ag .ag-wx,.ag-barra .ag-wx{position:absolute;right:0;top:0;width:44px;height:44px;background:none;color:var(--m);font-size:20px}
.ag-gl span{display:flex;gap:8px;align-items:flex-start;margin-top:6px;color:var(--m)}.ag-gl i{flex:none;width:22px;height:22px;border-radius:50%;background:var(--c);font:700 12px/22px system-ui,sans-serif;text-align:center}.ag-gl .a{color:var(--i);font-weight:700}.ag-gl .a i{background:#6D28B8;color:#fff}.ag-gl .h i{background:#CFF2DF;color:#0F5B3C}
.ag-foco{outline:4px solid #FFB800!important;outline-offset:3px!important;animation:agF .5s ease-in-out 3 alternate}@keyframes agF{to{outline-offset:8px}}html:has(.ag.g) .cqm-main{padding-bottom:170px!important}
.ag-barra{position:sticky;z-index:4;font:15px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;--c:light-dark(#fff,#1B1D3C);--s:light-dark(#F1EFF9,#2A2D55);--i:light-dark(#1F1833,#F1EEFB);--m:light-dark(#554F6B,#B9B5D2);--l:light-dark(#E2DFEF,#383B6B);color:var(--i);max-width:720px;margin:0 auto;padding:6px 10px 0}.ag-barra[hidden]{display:none}.ag-barra *{box-sizing:border-box}.ag-barra .ag-w{position:relative;right:auto;bottom:auto;width:auto;display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 10px;align-items:center;padding:8px 10px}.ag-barra .ag-c{width:44px;height:44px;border-radius:50%;background:light-dark(#E6DAF8,#3B2A63)}.ag-barra .ag-wb{grid-column:2}.ag-barra .ag-wm .ag-c{width:30px;height:30px}.ag-barra.c .ag-w{grid-template-columns:44px minmax(0,1fr) auto;padding-right:40px}.ag-barra.c .ag-wt{padding:0}.ag-barra.c .ag-wt small,.ag-barra.c .ag-wt span{display:none}.ag-barra.c .ag-wt b{font-size:14.5px}.ag-barra.c .ag-wb{grid-column:3;margin:0}.ag-barra.c .ag-wb button{padding:0 10px}.ag-barra.c .ag-wx{width:38px;top:8px}.ag-barra button{font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:inherit;border:0;cursor:pointer;min-height:44px}.ag-barra button:focus-visible{outline:3px solid #FFB800}.ag-barra .ag-wm{display:flex;align-items:center;gap:8px;margin-left:auto;padding:0 14px 0 6px;border-radius:99px;background:var(--c);box-shadow:0 0 0 1px var(--l)}
html:has(#app input:focus,#app textarea:focus) .ag-barra{position:static}
@media(max-width:640px){.ag-w{right:62px;width:calc(100vw - 84px);padding:8px 10px}.ag-wt span{font-size:13px}.ag .ag-b,.ag-b .ag-c{width:54px;height:54px}.ag-g{bottom:66px}.ag-g::after{right:20px}html:has(input:not([type=checkbox]):not([type=radio]):not([type=button]):focus,textarea:focus) .ag:not(.on){display:none}}
@media(max-width:899px){html:has(.cqm-open) .ag{display:none!important}}
@media(prefers-reduced-motion:reduce){.ag-c.h i,.ag-foco{animation:none}}@media print{.ag,.ag-barra{display:none!important}}`;
  /* cara: recorta la cabeza y el pecho del personaje; z = ancho del recorte */
  const cara = (k, w, h, habla) => { const s = w / 40, y = { uku: 0, cen: 1, hue: 2, cha: 3, kun: 4, qor: 5, pum: 6 }[k]; return `<span class="ag-c${habla ? ' h' : ''}" style="--w:${76 * s}px" aria-hidden="true"><i style="left:${-18 * s}px;top:${-({ uku: 9, cen: 11, hue: 4, cha: 8, kun: 3, qor: 5, pum: 6 }[k] + (h < w ? 9 : 2)) * s}px;width:${76 * s}px;height:${92 * s}px;background-size:${228 * s}px ${644 * s}px;background-position:0 ${-92 * s * y}px"></i></span>` };
  const AG = k => AGS().find(a => a.k === k);

  function pinta() { if (!nodo) return; const D = o.datos(); nodo.hidden = !D || !listo; if (nodo.hidden) return; nodo.classList.toggle('on', abierto); const n = todo(), z = document.activeElement && nodo.contains(document.activeElement) ? document.activeElement.dataset.a : '';
    nodo.classList.toggle('g', !abierto && !globo && !o.barra && !!verG());
    if (!abierto) { const k = globo ? globo.k : G && !o.barra ? G.k : KS().sort((a, b) => total(b) - total(a))[0];
      nodo.innerHTML = (globo ? `<div class="ag-g" role="status"><p><b>${AG(globo.k).n}:</b> ${E(globo.v.t)}</p><small>${E(globo.v.d)}</small><div class="ag-a"><button class="p" data-a="abre" data-k="${globo.k}" data-q="${globo.q}">Ver</button><button data-a="calla">Ahora no</button></div></div>` : !o.barra && verG() ? `<div class="ag-w" role="status">${cuerpoG()}</div>` : '')
        + `<button class="ag-b" data-a="abre" data-k="${k}" aria-label="Agentes: ${n ? pl(n, 'aviso', 'avisos') : 'todo en orden'}" title="${o.propio ? 'Pregúntale a ' + AG(k).n : 'Pregúntales a los agentes'}">${cara(k, 60, 60, !!globo)}<span class="ag-n${n ? '' : ' k'}">${n || '✓'}</span></button>` }
    else { const a = AG(quien), L = A[quien] ? A[quien][dia] : [], V = L.filter(v => !v.ok), R = L.length - V.length, ay = KS().reduce((s, k) => s + pend(k, 'ayer').length, 0), t = nodo.querySelector('.ag-t'), sc = t ? t.scrollTop : 0;
      nodo.innerHTML = `<div class="ag-p" role="dialog" aria-label="Agentes de Coquito"><div class="ag-h" role="tablist" style="grid-template-columns:repeat(${KS().length},minmax(0,1fr)) 44px">${KS().map(k => `<button role="tab" data-a="quien" data-k="${k}" aria-selected="${k === quien}">${cara(k, 46, 42, k === quien)}${AG(k).n}${total(k) ? `<span class="ag-n">${total(k)}</span>` : ''}</button>`).join('')}<button class="x" data-a="cierra" aria-label="Cerrar">×</button></div>
${o.propio ? '' : `<div class="ag-d"><button data-a="dia" data-q="hoy" aria-pressed="${dia === 'hoy'}">Hoy</button><button data-a="dia" data-q="ayer" aria-pressed="${dia === 'ayer'}">Ayer${ay ? ` (${ay})` : ''}</button></div>`}
<div class="ag-t">${G && G.k === quien ? pasosG() : ''}<div class="ag-m">${o.propio ? E(AG(quien).hola) : HOLA[quien]} ${V.length && o.propio ? `Tengo ${pl(V.length, 'cosa', 'cosas')} para contarte:` : V.length ? `Encontré ${pl(V.length, 'cosa', 'cosas')} por mirar${dia === 'ayer' ? ' de ayer' : ''}:` : dia === 'ayer' ? 'De ayer no veo nada pendiente.' : 'Por ahora está todo en orden.'}</div>
${V.slice(0, 12).map(v => `<div class="ag-m av"><b>${E(v.t)}</b>${E(v.d)}<div class="ag-a">${v.bt || IR[v.ir] ? `<button class="p" data-a="ir" data-ir="${v.ir}">${v.bt || IR[v.ir]}</button>` : ''}<button data-a="ok" data-id="${v.id}">${o.propio ? 'Ya lo vi' : 'Ya lo revisé, está bien'}</button></div></div>`).join('')}${V.length > 12 ? `<div class="ag-m">Y ${V.length - 12} más. Cuando revises estas, te muestro el resto.</div>` : ''}
${R ? `<button class="ag-v" data-a="vuelve">${pl(R, 'aviso ya revisado', 'avisos ya revisados')}. Volver a mostrar</button>` : ''}
${charla.filter(c => c.k === quien).map(c => `<div class="ag-m y">${E(c.p)}</div><div class="ag-m">${E(c.r)}</div>`).join('')}</div>
<div class="ag-q"><p>${o.propio ? 'Pregúntame' : 'Pregúntame sobre ' + (dia === 'ayer' ? 'ayer, ' + fd(A.F.ayer) : 'hoy')}</p><div>${preg(quien).map((p, i) => `<button data-a="preg" data-i="${i}">${p[0]}</button>`).join('')}</div></div></div>`;
      nodo.querySelector('.ag-t').scrollTop = sc }
    if (z) { const b = nodo.querySelector(`[data-a="${z}"]`); b && b.focus({ preventScroll: true }) } }
  const baja = () => { const t = nodo.querySelector('.ag-t'); if (t) t.scrollTop = t.scrollHeight };

  /* ---- guía: acompaña el proceso de la pantalla abierta ----
     o.guia() → { id, k: agente, t: título, n: objeto del formulario (si cambia, empieza de nuevo), p: [{ t, d, e: selector, ok(toco), inf, ir() }] }
     ok: función que dice si ese paso ya está · inf: consejo que se lee una vez · ob: obligatorio, no se puede saltar · av: aviso, sale solo si hace falta · sin ok ni inf: paso final (guardar) */
  const lsv = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') } catch (e) { return {} } }, gsv = (k, m) => { try { localStorage.setItem(k, JSON.stringify(m)) } catch (e) { } };
  let G = null, gId = '', gN = null, gT = [], gS = '', barra = null, gR = 0;
  const toco = sel => gT.some(x => x.nodeType && x.matches(sel));
  function calcG() { let g = null; try { g = o.guia ? o.guia() : null } catch (e) { } if (!g) { gId = ''; return null }
    if (g.id !== gId || (g.n || null) !== gN) { gId = g.id; gN = g.n || null; gT = [] }
    const vis = lsv('cq_guia_visto'), p = g.p.filter(Boolean).map(x => { let h = false; try { h = gT.includes(x.t) || (x.inf ? !!vis[g.id + '#' + x.t] : x.ok ? !!x.ok(toco) : false) } catch (e) { } return { ...x, h } }).filter(x => !(x.av && x.h)), i = p.findIndex(x => !x.h);
    return { id: g.id, k: g.k, t: g.t, p, i, no: !!lsv('cq_guia_no')[g.id] } }
  const firmaG = () => G ? [G.id, G.i, G.no, G.i < 0 ? '' : G.p[G.i].t + G.p[G.i].d, G.p.map(x => +x.h).join('')].join('|') : '';
  function sigue() { if (!o || !nodo) return; G = calcG(); const f = firmaG(); if (f === gS) return; gS = f; pintaB(); if (listo) pinta() }
  const cuerpoG = () => { const x = G.p[G.i], n = G.p.length; return `<div class="ag-wt"><small>${E(G.t)}${n > 1 ? ` · ${G.i + 1} de ${n}` : ''}</small><b>${E(x.t)}</b>${x.d ? `<span>${E(x.d)}</span>` : ''}</div><div class="ag-wb">${x.e || x.ir ? '<button class="p" data-a="gir">Llévame</button>' : ''}${x.inf ? '<button data-a="gya">Entendido</button>' : x.ok && !x.ob ? '<button data-a="gya">Ya está</button>' : ''}</div><button class="ag-wx" data-a="gno" aria-label="Ocultar la guía de esta pantalla">×</button>` };
  const verG = () => G && !G.no && G.i >= 0;
  /* en la app del repartidor la guía va arriba, bajo el título: abajo está el botón de guardar */
  function pintaB() { if (!o.barra) return; if (!barra) { const a = o.barra(); if (!a) return; barra = document.createElement('div'); barra.className = 'ag-barra'; barra.addEventListener('click', toca); a.before(barra);
      /* al bajar por la pantalla se queda en una sola línea, para no tapar */
      addEventListener('scroll', () => barra.classList.toggle('c', scrollY > (barra.classList.contains('c') ? 20 : 90)), { passive: true }) }
    const h = document.querySelector('header'); barra.style.top = (h ? h.offsetHeight : 0) + 'px'; barra.hidden = !G || (G.i < 0 && !G.no); if (barra.hidden) { barra.innerHTML = ''; return }
    barra.innerHTML = G.no ? `<button class="ag-wm" data-a="gsi">${cara(G.k, 30, 30)}Guíame</button>` : `<div class="ag-w" role="status">${cara(G.k, 44, 44)}${cuerpoG()}</div>` }
  function lleva() { const x = G && G.p[G.i]; if (!x) return; abierto = false; if (x.ir) x.ir(); const va = () => { if (!x.e) return; const L = [...document.querySelectorAll(x.e)].filter(q => q.offsetParent && !q.closest('.ag,.ag-barra')), el = L.find(q => !q.disabled) || L[0]; if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); if (/^(INPUT|TEXTAREA)$/.test(el.tagName) && !/date|checkbox|radio|file/.test(el.type) && !el.readOnly) el.focus({ preventScroll: true });
      el.classList.add('ag-foco'); setTimeout(() => el.classList.remove('ag-foco'), 2600) }; x.ir ? setTimeout(va, 250) : va(); pinta() }
  const pasosG = () => !G ? '' : `<div class="ag-m ag-gl"><b>${E(G.t)}: te guío</b>${G.p.map((x, i) => `<span class="${x.h ? 'h' : i === G.i ? 'a' : ''}"><i>${x.h ? '✓' : i + 1}</i>${E(x.t)}</span>`).join('')}<div class="ag-a">${G.i >= 0 && (G.p[G.i].e || G.p[G.i].ir) ? '<button class="p" data-a="gir">Llévame</button>' : ''}${G.no || G.i < 0 ? '<button data-a="gsi">Guíame en esta pantalla</button>' : ''}</div></div>`;
  function anota(e) { if (!o || !e.isTrusted && e.type !== 'input' && e.type !== 'change' && e.type !== 'click') return; const b = e.target.closest && e.target.closest('button,input,select,textarea,summary'); if (b && !b.closest('.ag,.ag-barra') && (e.type !== 'click' || !/^(INPUT|TEXTAREA|SELECT)$/.test(b.tagName) || /checkbox|radio/.test(b.type)) && !gT.includes(b)) { gT.push(b); if (gT.length > 60) gT.shift() } clearTimeout(gR); gR = setTimeout(sigue, 180) }

  /* habla solo: una cosa nueva a la vez, nunca mientras escriben ni con una ventana abierta */
  const ocupado = () => { const a = document.activeElement; return document.hidden || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!document.querySelector('dialog[open],.cqok,.cqm-open,#cqUpdM') };
  function habla() { if (abierto || globo || (verG() && gT.length) || ocupado() || Date.now() - ultG < 18e4) return; for (const k of KS()) for (const v of pend(k, 'hoy')) if (!vistos.has(v.id)) { vistos.add(v.id); globo = { k, q: 'hoy', v }; ultG = Date.now(); clearTimeout(tg); tg = setTimeout(() => { globo = null; pinta() }, 15e3); return pinta() } }
  function late() { sigue(); const D = o.datos(); if (!D) { if (abierto || globo) { abierto = false; globo = null } charla = []; A = {}; ulD = null; if (nodo) nodo.hidden = true; return } if (!listo) return;
    if (D !== ulD || Date.now() - ulT > 25e3) { const firma = () => JSON.stringify(KS().map(k => A[k])), an = firma(); ulD = D; ulT = Date.now(); revisa(); if (an !== firma() || nodo.hidden) pinta() } habla() }

  function toca(e) { const b = e.target.closest('button[data-a]'); if (!b) return; const d = b.dataset, f = () => A.F[dia];
    if (d.a === 'abre') { abierto = true; quien = d.k; dia = d.q || 'hoy'; globo = null; clearTimeout(tg); revisa(); pinta(); const x = nodo.querySelector('.x'); x && x.focus({ preventScroll: true }) }
    if (d.a === 'gir') return lleva();
    if (d.a === 'gya' && G && G.i >= 0) { const x = G.p[G.i]; if (x.inf) { const m = lsv('cq_guia_visto'); m[G.id + '#' + x.t] = 1; gsv('cq_guia_visto', m) } else gT.push(x.t); return sigue() }
    if (d.a === 'gno' && G) { const m = lsv('cq_guia_no'); m[G.id] = 1; gsv('cq_guia_no', m); return sigue() }
    if (d.a === 'gsi' && G) { const m = lsv('cq_guia_no'), v = lsv('cq_guia_visto'); delete m[G.id]; for (const q in v) if (q.startsWith(G.id + '#')) delete v[q]; gsv('cq_guia_no', m); gsv('cq_guia_visto', v); abierto = false; gT = []; gS = ''; return sigue() }
    if (d.a === 'calla') { globo = null; clearTimeout(tg); pinta() }
    if (d.a === 'cierra') { abierto = false; pinta() }
    if (d.a === 'quien') { quien = d.k; pinta() }
    if (d.a === 'dia') { dia = d.q; charla = []; pinta() }
    if (d.a === 'ir') { abierto = false; pinta(); o.ir(d.ir, f()) }
    if (d.a === 'ok') { const m = leeOk(); m[d.id] = hoyF(); guardaOk(m); revisa(); pinta() }
    if (d.a === 'vuelve') { const m = leeOk(); A[quien][dia].forEach(v => delete m[v.id]); guardaOk(m); revisa(); pinta() }
    if (d.a === 'preg') { revisa(); const p = preg(quien)[d.i]; let r; try { r = p[1](f(), dia) } catch (x) { r = 'No pude revisarlo. Toca Actualizar e intenta otra vez.' } charla.push({ k: quien, p: p[0], r }); charla = charla.slice(-12); pinta(); baja() } }

  return {
    /* o.datos() datos del panel · o.dueno() ¿es el dueño? · o.ir(sitio, fecha) · o.caja(fecha) → {dep, ren} · o.guia() pasos de la pantalla abierta · o.barra() elemento bajo el que va la guía */
    iniciar(op) { o = op; if (nodo) return; if (o.propio) quien = AGS()[0].k; const pon = () => { listo = true; late() };
      nodo = document.createElement('div'); nodo.className = 'ag'; nodo.hidden = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); document.body.appendChild(nodo); nodo.addEventListener('click', toca); addEventListener('keydown', e => { if (e.key === 'Escape' && abierto && !document.querySelector('dialog[open]')) { abierto = false; pinta(); const b = nodo.querySelector('.ag-b'); b && b.focus() } });
      for (const t of ['click', 'input', 'change']) document.addEventListener(t, anota, true); sigue(); ultG = Date.now() - 15e4; reloj = setInterval(late, 3000);
      if (o.propio || window.CQMundo) pon(); else { const s = document.createElement('script'); s.src = RUTA + 'mundo.js?v=126'; s.onload = pon; document.head.appendChild(s) } },
    _ver: () => A
  };
})();
