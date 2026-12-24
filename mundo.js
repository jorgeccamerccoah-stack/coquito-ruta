/* Mundo Coquito: tres agentes revisan los datos del día y se les ve trabajar en un depósito isométrico.
   - Solo leen. No cambian ventas, dinero ni rutas.
   - Trabajan con reglas fijas (AGENTES[..].pasos): cada paso hace de verdad su revisión al terminar la animación.
   - No reciben nada de «Mi negocio» de los distribuidores.
   - Nunca escribir aquí nombres de personas: el repositorio es público. */
window.CQMundo = (() => {
  'use strict';

  /* ===== 1. Reglas de revisión ===== */
  const c2 = n => Math.round((+n || 0) * 100) / 100;
  const nf = n => (+n || 0).toLocaleString('es-PE', { maximumFractionDigits: 2 });
  const sol = n => (n < 0 ? '−' : '') + 'S/ ' + Math.abs(+n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const suma = (L, f) => c2(L.reduce((a, x) => a + (+f(x) || 0), 0));
  const min = h => { const [a, b] = String(h || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0) };
  const pl = (n, uno, varios) => nf(n) + ' ' + (n === 1 ? uno : varios);
  const limpio = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const otroDia = (f, d) => { const x = new Date(f + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10) };
  const fd = f => String(f || '').split('-').reverse().slice(0, 2).join('/');
  const ventas = (P, f) => (P.deposito || []).filter(v => v.fecha === f && v.estado !== 'ANULADA');
  const gastos = (P, f) => (P.gastos || []).filter(g => g.fecha === f && g.ruta === 'Depósito');
  const quien = v => (v.cliente || v.tipo || 'Cliente') + (v.unidad ? ' · ' + v.unidad : '');
  /* una venta de varios tamaños son varias filas con el mismo inicio de id */
  const cuentas = L => new Set(L.map(v => String(v.id).replace(/-[pv](10|5|45)$/, ''))).size;
  const bien = t => ({ ok: t, av: [] }), aviso = (av, ok) => av.length ? { av } : { ok, av: [] };

  const AGENTES = [
    { k: 'uku', n: 'Ukuku', rol: 'Depósito', bio: 'Oso de anteojos. Carga balones y revisa cada venta.', col: '#2F80ED',
      pasos: [
        { t: 'Contar lo vendido', en: 'estante', f: (P, f) => { const V = ventas(P, f); return bien(V.length ? `${pl(cuentas(V), 'venta', 'ventas')}, ${pl(suma(V, v => v.cantidad), 'balón', 'balones')}, ${sol(suma(V, v => v.total))}` : 'Todavía no hay ventas en el depósito') } },
        { t: 'Buscar ventas repetidas', en: 'mesaD', f: (P, f) => {
          const V = ventas(P, f).filter(v => v.cantidad > 0 && (v.dni || v.cliente)).sort((a, b) => min(a.hora) - min(b.hora)), av = [], ya = new Set();
          V.forEach((a, i) => { for (let j = i + 1; j < V.length; j++) { const b = V[j]; if (min(b.hora) - min(a.hora) > 10) break; if (ya.has(b.id)) continue;
            if ((a.dni || limpio(a.cliente)) === (b.dni || limpio(b.cliente)) && (a.unidad || '') === (b.unidad || '') && a.balon === b.balon && a.cantidad === b.cantidad && a.total === b.total) { ya.add(b.id); av.push({ t: 'Dos ventas iguales', d: `${quien(a)}: ${nf(a.cantidad)} de ${a.balon} por ${sol(a.total)}, a las ${a.hora} y a las ${b.hora}. Si es una sola, anula la otra.` }) } } });
          return aviso(av, 'Ninguna venta repetida') } },
        { t: 'Comparar los precios', en: 'balanza', f: (P, f) => {
          const av = [], T = (P.deposito || []).filter(v => v.estado !== 'ANULADA' && v.cantidad > 0 && v.precio > 0);
          const comun = L => { const m = {}; let k = 0; L.forEach(v => { m[v.precio] = (m[v.precio] || 0) + 1; if (m[v.precio] > (m[k] || 0)) k = v.precio }); return +k };
          for (const v of T.filter(v => v.fecha === f)) {
            const suyas = v.dni ? T.filter(x => x.dni === v.dni && x.balon === v.balon && x.fecha < f) : [], grupo = T.filter(x => x.tipo === v.tipo && x.balon === v.balon && x.id !== v.id);
            const L = suyas.length >= 3 ? suyas : v.tipo !== 'Distribuidor' && grupo.length >= 5 ? grupo : null; if (!L) continue;
            const p = comun(L), dif = Math.abs(v.precio - p);
            if (dif >= Math.max(3, p * .06)) av.push({ t: 'Precio fuera de lo normal', d: `${quien(v)}, ${v.hora}: ${v.balon} a ${sol(v.precio)}. Lo común es ${sol(p)}.` }) }
          return aviso(av, 'Los precios son los de siempre') } },
        { t: 'Mirar los Yape', en: 'mesaD', f: (P, f) => {
          const M = new Map(); for (const v of ventas(P, f).filter(v => v.tipo === 'Distribuidor')) { const k = quien(v), m = M.get(k) || { y: 0, ef: 0 }; m.y += (+v.yape || 0) + (+v.banco || 0); m.ef += +v.efectivo || 0; M.set(k, m) }
          const av = [...M].filter(([, m]) => m.y <= 0 && m.ef > 0).map(([k, m]) => ({ t: 'Pagó todo en efectivo', d: `${k}: ${sol(m.ef)} sin Yape ni banco. Confirma que fue así.` }));
          return aviso(av, M.size ? 'Todos los distribuidores tienen su Yape o banco' : 'Hoy no hay ventas a distribuidores') } },
        { t: 'Ver los pedidos', en: 'puerta', f: P => { const L = (P.pedidos || []).filter(p => p.estado === 'pendiente'); return aviso(L.length ? [{ t: pl(L.length, 'pedido por atender', 'pedidos por atender'), d: L.slice(0, 5).map(p => `${p.cliente} (${fd(p.fecha)})`).join(', ') + (L.length > 5 ? ' y más.' : '.') }] : [], 'Ningún pedido esperando') } }
      ], ocio: [['fogata', 'Un matecito y sigo'], ['pila', 'Estos vacíos, bien ordenados'], ['arbol', 'Falta una estrella más'], ['estante', 'Todo en su sitio']] },

    { k: 'cen', n: 'Centavo', rol: 'Caja', bio: 'Cuy contador. No se le escapa ni una moneda.', col: '#1E9E63',
      pasos: [
        { t: 'Contar el efectivo', en: 'cajaF', f: (P, f) => { const e = suma(ventas(P, f), v => v.efectivo), r = suma((P.rendRec || []).filter(x => x.fecha === f), x => x.paraCaja), g = suma(gastos(P, f), x => x.monto); return bien(`Depósito ${sol(e)}, rendiciones ${sol(r)}, gastos ${sol(g)}`) } },
        { t: 'Revisar el origen de los gastos', en: 'mesaC', f: (P, f) => {
          const L = gastos(P, f).filter(g => !/^DEP:(P:|REN:|YAPE:)/.test(g.rutaId || '')), s = suma(L, g => g.monto);
          return aviso(L.length ? [{ t: pl(L.length, 'gasto sin decir de quién salió', 'gastos sin decir de quién salió'), d: `Suman ${sol(s)}: ${L.slice(0, 4).map(g => (g.nota || g.tipo || 'gasto') + ' ' + sol(g.monto)).join(', ')}${L.length > 4 ? ' y más' : ''}. Se corrige en Oficina → Gastos.` }] : [], 'Todos los gastos dicen de dónde salieron') } },
        { t: 'Buscar pagos a Llamagas mal puestos', en: 'archivo', f: (P, f) => aviso(gastos(P, f).filter(g => /llama ?gas/.test(limpio(g.nota + ' ' + g.tipo))).map(g => ({ t: 'Pago a Llamagas puesto como gasto', d: `${sol(g.monto)}, ${g.hora}. Es pago al proveedor: va en Caja del día.` })), 'Ningún pago a Llamagas entre los gastos') },
        { t: 'Buscar gastos repetidos', en: 'mesaC', f: (P, f) => { const m = {}; gastos(P, f).forEach(g => { const k = limpio(g.tipo + '|' + g.nota) + '|' + g.monto + '|' + g.rutaId; (m[k] = m[k] || []).push(g) }); return aviso(Object.values(m).filter(L => L.length > 1).map(L => ({ t: 'Gasto anotado ' + L.length + ' veces', d: `${L[0].nota || L[0].tipo}, ${sol(L[0].monto)}: ${L.map(g => g.hora).join(' y ')}.` })), 'Ningún gasto repetido') } },
        { t: 'Mirar el cuadre de caja', en: 'cajaF', f: (P, f, hoy) => {
          const N = { DEP: 'Depósito', REN: 'Rendiciones' }, av = [], C = (P.cajaMovs || []).filter(m => m.tipo === 'cierre' && m.fecha <= f && m.fecha >= otroDia(f, -2));
          C.forEach(m => { const d = c2(m.monto - m.debe); if (Math.abs(d) >= .5) av.push({ t: `${d > 0 ? 'Sobró' : 'Faltó'} dinero el ${fd(m.fecha)}`, d: `${N[m.de] || m.de}: contaron ${sol(m.monto)} y debía haber ${sol(m.debe)}. Diferencia ${sol(d)}.` }) });
          const a = f === hoy ? otroDia(f, -1) : f; if (ventas(P, a).length && !(P.cajaMovs || []).some(m => m.tipo === 'cierre' && m.fecha === a)) av.push({ t: `La caja del ${fd(a)} no se cuadró`, d: 'Hubo ventas y nadie guardó lo contado. Se hace en Oficina → Caja del día.' });
          return aviso(av, C.length ? 'Lo contado coincide' : 'Todavía no hay cuadres guardados') } }
      ], ocio: [['fogata', 'Uno, dos, tres… ya perdí la cuenta'], ['plantaC', 'Bebe agüita, plantita'], ['arbol', '¿Hay algo para mí?'], ['cajaF', 'Otra vuelta de llave, por si acaso']] },

    { k: 'hue', n: 'Huella', rol: 'Rutas', bio: 'Llama viajera. Conoce todos los caminos de Espinar.', col: '#D9489B',
      pasos: [
        { t: 'Ver quién está en la calle', en: 'mapa', f: (P, f) => { const L = (P.rutas || []).filter(r => r.fecha === f), a = L.filter(r => !r.cierre); return bien(!L.length ? 'No salió ninguna ruta' : a.length ? `En la calle: ${a.map(r => r.ruta).join(', ')}` : `${pl(L.length, 'ruta, ya cerrada', 'rutas, ya cerradas')}`) } },
        { t: 'Buscar rutas sin cerrar', en: 'radio', f: (P, f) => aviso((P.rutas || []).filter(r => !r.cierre && r.fecha < f && r.fecha >= otroDia(f, -10)).map(r => ({ t: `Ruta sin cerrar del ${fd(r.fecha)}`, d: `${r.ruta}, ${r.repartidor}.` })), 'Ninguna ruta vieja quedó abierta') },
        { t: 'Buscar rendiciones por recibir', en: 'radio', f: P => { const n = +P.rendAbiertas || 0; return aviso(n ? [{ t: pl(n, 'rendición por recibir', 'rendiciones por recibir'), d: 'Falta que la oficina las revise y las reciba en Rendir cuenta.' }] : [], 'Todas las rendiciones están recibidas') } },
        { t: 'Comparar lo rendido', en: 'mapa', f: (P, f) => aviso((P.rendRec || []).filter(r => r.fecha <= f && r.fecha >= otroDia(f, -6) && +r.diferencia <= -.5).map(r => ({ t: `Faltó dinero en ${r.ruta}`, d: `${fd(r.fecha)}, ${r.repartidor}: ${sol(-r.diferencia)}.` })), 'Nadie quedó con faltante en 7 días') },
        { t: 'Revisar los fiados', en: 'patio', f: P => { const L = (P.fiados || []).filter(x => x.estado === 'pendiente'); return aviso(L.length ? [{ t: pl(L.length, 'fiado por cobrar', 'fiados por cobrar'), d: `Suman ${sol(suma(L, x => x.monto))}: ${L.slice(0, 4).map(x => x.cliente).join(', ')}${L.length > 4 ? ' y más' : ''}.` }] : [], 'Nadie debe nada') } },
        { t: 'Ver los balones por entregar', en: 'patio', f: P => { const L = (P.pendientes || []).filter(x => x.estado === 'abierto' && x.entregar > (x.entregado || 0)), n = suma(L, x => x.entregar - (x.entregado || 0)); return aviso(L.length ? [{ t: pl(n, 'balón por entregar', 'balones por entregar'), d: L.slice(0, 5).map(x => `${x.cliente} (${nf(x.entregar - (x.entregado || 0))})`).join(', ') + (L.length > 5 ? ' y más.' : '.') }] : [], 'No se debe ningún balón') } }
      ], ocio: [['fogata', 'Qué rico calorcito'], ['pasto', 'Ichu fresco, mi favorito'], ['patio', '¿Ya se oye el camión?'], ['arbol', 'Ese pompón combina conmigo']] }
  ];
  /* todo de una vez, sin animación (para pruebas y para «Terminar ya») */
  const revisar = (P, f, hoy) => AGENTES.map(a => a.pasos.map(p => { try { return p.f(P, f, hoy) } catch (e) { return { error: 1, av: [] } } }));

  /* ===== 2. Dibujo pixel art ===== */
  const BD = '#1E1B2E', TW = 16, TH = 8, GX = 17, GY = 15, OX = GY * TW + 8, OY = 78, WW = (GX + GY) * TW + 16, WH = (GX + GY) * TH + OY + 34;
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g] };
  const PX = (w, h) => { const g = new Array(w * h).fill(0), L = { w, h, g,
    p(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) g[y * w + x] = c; return L },
    r(x, y, a, b, c) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) L.p(x + i, y + j, c); return L },
    e(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) L.p(x, y, c); return L },
    borde() { const o = g.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!o[y * w + x] && ((x && o[y * w + x - 1]) || (x < w - 1 && o[y * w + x + 1]) || (y && o[(y - 1) * w + x]) || (y < h - 1 && o[(y + 1) * w + x]))) g[y * w + x] = BD; return L },
    lz() { const [c, q] = lienzo(w, h); g.forEach((v, i) => { if (v) { q.fillStyle = v; q.fillRect(i % w, i / w | 0, 1, 1) } }); return c } }; return L };
  const px = (x, y, z = 0) => [OX + (x - y) * TW, OY + (x + y) * TH - z];
  /* polígono sin suavizado */
  function poli(g, P, c) { g.fillStyle = c; let a = 1e9, b = -1e9; for (const p of P) { a = Math.min(a, p[1]); b = Math.max(b, p[1]) }
    for (let y = Math.floor(a); y < Math.ceil(b); y++) { const m = y + .5; let l = 1e9, r = -1e9; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] <= m) !== (q[1] <= m)) { const x = p[0] + (m - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); l = Math.min(l, x); r = Math.max(r, x) } }); l = Math.round(l); r = Math.round(r); if (r > l) g.fillRect(l, y, r - l, 1) } }
  const claro = (h, k) => { if (h.length < 7) h = '#' + [...h.slice(1)].map(c => c + c).join(''); const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('') };
  /* bloque: cara de arriba, izquierda (mira al frente-izquierda) y derecha */
  function caja(g, x, y, z, w, d, h, c, l, r) { l = l || claro(c, -.18); r = r || claro(c, -.34);
    poli(g, [px(x, y + d, z + h), px(x + w, y + d, z + h), px(x + w, y + d, z), px(x, y + d, z)], l);
    poli(g, [px(x + w, y, z + h), px(x + w, y + d, z + h), px(x + w, y + d, z), px(x + w, y, z)], r);
    poli(g, [px(x, y, z + h), px(x + w, y, z + h), px(x + w, y + d, z + h), px(x, y + d, z + h)], c) }
  /* cuadro pegado a la pared del fondo derecha (y fijo) o izquierda (x fijo) */
  const enY = (g, x, y, z, w, h, c) => poli(g, [px(x, y, z + h), px(x + w, y, z + h), px(x + w, y, z), px(x, y, z)], c);
  const enX = (g, x, y, z, d, h, c) => poli(g, [px(x, y, z + h), px(x, y + d, z + h), px(x, y + d, z), px(x, y, z)], c);

  const balonPx = (c = '#2F80ED') => { const L = PX(11, 15); L.r(2, 4, 7, 9, c).r(1, 5, 9, 7, c).r(2, 5, 1, 7, claro(c, .45)).r(8, 5, 2, 7, claro(c, -.25)).r(1, 8, 9, 2, '#F4F8FF').r(8, 8, 2, 2, '#CFDDF2').r(3, 1, 5, 2, '#A9B8CC').r(3, 3, 1, 1, '#A9B8CC').r(7, 3, 1, 1, '#A9B8CC').r(3, 13, 5, 1, claro(c, -.4)); return L.borde().lz() };

  /* ===== personajes: de pie, cabeza grande. dir: 0 frente, 1 espalda; q: cuadro 0–3; pose ===== */
  const cacheB = {};
  function bicho(k, atras, q, pose, cosa) {
    const id = k + (atras ? 1 : 0) + q + pose + (cosa || ''); if (cacheB[id]) return cacheB[id];
    const L = PX(36, 46), an = pose === 'anda', b = an && q % 2 ? -1 : pose === 'hace' && q % 2 ? 1 : 0, F = 43;
    const pie = (x, w, c, alto, up) => { L.r(x, F - alto - (up ? 2 : 0), w, alto, c); L.r(x - (atras ? 0 : 0), F - 2 - (up ? 2 : 0), w + (atras ? 0 : 1), 2, claro(c, -.35)) };
    const u1 = an && q === 0, u2 = an && q === 2, bz = pose === 'hace' ? (q % 2 ? -4 : 0) : 0, sw = an ? (q === 0 ? -1 : q === 2 ? 1 : 0) : 0;
    if (k === 'uku') { const m = '#3B2B33', m2 = '#54404A', cr = '#F0D9AE', az = '#2F6FD6';
      pie(11, 5, m, 7, u1); pie(19, 5, m, 7, u2);
      L.e(17.5, 30 + b, 9, 8, m); L.r(10, 25 + b, 15, 9, az); L.r(10, 33 + b, 15, 1, claro(az, -.3));
      if (!atras) { L.r(17, 25 + b, 2, 9, claro(az, .35)); L.r(20, 27 + b, 3, 3, '#FFC83D') } else L.r(12, 28 + b, 11, 3, '#fff');
      if (cosa !== 'balon') { L.e(8.5, 29 + b + bz + sw, 2.6, 4.6, m); L.e(26.5, 29 + b + bz - sw, 2.6, 4.6, m) }
      L.e(10, 8 + b, 3.6, 3.6, m); L.e(25, 8 + b, 3.6, 3.6, m); if (!atras) { L.e(10, 8.5 + b, 1.6, 1.6, '#A9787A'); L.e(25, 8.5 + b, 1.6, 1.6, '#A9787A') }
      L.e(17.5, 15 + b, 10.5, 9, m); L.e(14, 10 + b, 4, 2, m2);
      if (!atras) { L.e(14.5, 14 + b, 4, 4.2, cr); L.e(23.5, 14 + b, 4, 4.2, cr); L.e(14.8, 14.5 + b, 2.6, 2.8, m); L.e(23.2, 14.5 + b, 2.6, 2.8, m); L.r(15, 13 + b, 2, 3, '#0E0B16').r(23, 13 + b, 2, 3, '#0E0B16').p(15, 13 + b, '#fff').p(23, 13 + b, '#fff'); L.e(19.5, 19.5 + b, 4.6, 3.2, cr); L.r(18, 17 + b, 4, 2, '#0E0B16'); L.r(19, 20 + b, 2, 1, '#8E5A4A') } }
    if (k === 'cen') { const n = '#E08A3C', w = '#FFF6E6', v = '#1E9E63';
      pie(12, 4, n, 4, u1); pie(19, 4, w, 4, u2);
      L.e(17.5, 34 + b, 8.5, 6.5, n); L.r(11, 30 + b, 13, 8, v); if (!atras) { L.r(15, 30 + b, 5, 8, '#fff'); L.r(17, 31 + b, 1, 4, '#E5383B') } else L.r(11, 35 + b, 13, 1, claro(v, -.3));
      if (cosa !== 'bolsa') { L.e(9.5, 33 + b + bz + sw, 2.2, 3.6, n); L.e(25.5, 33 + b + bz - sw, 2.2, 3.6, w) }
      L.e(17.5, 21 + b, 11, 9, n); if (!atras) L.e(21, 22 + b, 6.5, 8, w); L.e(8.5, 15 + b, 3.4, 3, '#C06A5A'); L.e(26.5, 15 + b, 3.4, 3, '#C06A5A'); L.e(8.8, 15.5 + b, 1.8, 1.6, '#F2A39A'); L.e(26.2, 15.5 + b, 1.8, 1.6, '#F2A39A');
      if (!atras) { L.r(13, 19 + b, 3, 3, '#0E0B16').r(23, 19 + b, 3, 3, '#0E0B16').p(13, 19 + b, '#fff').p(23, 19 + b, '#fff'); L.r(19, 22 + b, 3, 2, '#E27D86').r(19, 25 + b, 1, 2, '#fff').r(21, 25 + b, 1, 2, '#fff').r(18, 24 + b, 5, 1, '#C98A6B'); L.r(9, 14 + b, 18, 2, '#176B45').r(11, 16 + b, 17, 1, '#4FD69C') } else L.r(9, 15 + b, 18, 2, '#176B45');
      L.r(10, 13 + b, 15, 1, claro(v, .2)) }
    if (k === 'hue') { const w = '#FBF3E4', s = '#E3D2B8', r = '#D9489B', t = '#22A5B8';
      pie(12, 4, s, 9, u1); pie(19, 4, w, 9, u2);
      L.e(17.5, 31 + b, 9, 7, w); L.r(10, 27 + b, 15, 9, r); L.r(10, 29 + b, 15, 2, t).r(10, 32 + b, 15, 1, '#FFC83D'); for (let i = 10; i < 25; i += 3) L.r(i, 36 + b, 1, 2, '#FFC83D');
      if (cosa !== 'rollo') { L.e(9, 30 + b + bz + sw, 2.2, 4.2, w); L.e(26, 30 + b + bz - sw, 2.2, 4.2, s) }
      L.r(13, 14 + b, 9, 14, w).r(13, 14 + b, 2, 13, s); L.r(12, 23 + b, 11, 3, '#E5383B');
      L.r(10, 1 + b, 3, 7, w).r(21, 1 + b, 3, 7, w); if (!atras) L.r(11, 3 + b, 1, 4, '#F2A9A0').r(22, 3 + b, 1, 4, '#F2A9A0'); L.e(9.5, 8 + b, 2, 2, r); L.e(25.5, 8 + b, 2, 2, t);
      L.e(17.5, 12 + b, 7.5, 6.5, w); L.e(17.5, 6.5 + b, 5, 3, w); L.e(16, 6 + b, 2, 1.4, '#fff');
      if (!atras) { L.r(14, 11 + b, 2, 3, '#0E0B16').r(22, 11 + b, 2, 3, '#0E0B16').p(14, 11 + b, '#fff').p(22, 11 + b, '#fff').p(13, 10 + b, '#0E0B16').p(24, 10 + b, '#0E0B16'); L.e(19.5, 16 + b, 4, 2.8, s); L.r(18, 15 + b, 1, 1, '#8E6A55').r(21, 15 + b, 1, 1, '#8E6A55').r(18, 17 + b, 4, 1, '#B98B74') } }
    if (k === 'zor') { const n = '#C8693A', o = '#9C4A26', c = '#F6E7CF';
      pie(13, 3, o, 6, u1); pie(19, 3, o, 6, u2); L.e(6, 30 + b, 4, 7, n); L.e(5, 25 + b, 2.6, 3, c);
      L.e(17, 33 + b, 6.5, 6.5, n); L.e(20, 34 + b, 3, 4, c);
      L.r(9, 11 + b, 4, 6, n).r(22, 11 + b, 4, 6, n).r(10, 13 + b, 2, 3, c).r(23, 13 + b, 2, 3, c); L.e(17.5, 21 + b, 9, 7, n); L.e(23, 24 + b, 5.5, 3, c); L.r(27, 22 + b, 2, 2, '#0E0B16'); L.r(10, 18 + b, 16, 4, '#33283F'); L.r(15, 19 + b, 2, 2, '#FFE27A').r(22, 19 + b, 2, 2, '#FFE27A'); L.r(11, 27 + b, 13, 3, '#7B3FA0').r(9, 28 + b, 3, 6, '#7B3FA0') }
    if (NAV() && k !== 'zor') { const y = { uku: 3, cen: 9, hue: 0 }[k] + b, x = k === 'hue' ? 13 : 12; L.r(x, y + 2, k === 'hue' ? 9 : 11, 2, '#fff'); L.r(x + 1, y, k === 'hue' ? 7 : 9, 2, '#E5383B'); if (y > 0) L.r(x + 3, y - 1, 6, 1, '#E5383B'); L.r(x + (k === 'hue' ? 8 : 10), y, 3, 3, '#fff') }
    if (cosa === 'hoja') { L.r(21, 30 + b, 8, 9, '#fff').r(22, 32 + b, 6, 1, '#9FB0C8').r(22, 34 + b, 5, 1, '#9FB0C8').r(22, 36 + b, 6, 1, '#E5383B') }
    if (cosa === 'bolsa' && !atras) { L.e(18, 36 + b, 5.5, 4.5, '#C99A4B'); L.r(16, 30 + b, 5, 2, '#8E6A2E'); L.r(17, 34 + b, 3, 4, '#FFE08A') }
    if (cosa === 'rollo' && !atras) { L.r(9, 29 + b, 18, 4, '#F2E2BC').r(9, 29 + b, 2, 4, '#C9A86A').r(25, 29 + b, 2, 4, '#C9A86A') }
    L.borde(); const c = L.lz();
    if (cosa === 'balon') { const g = c.getContext('2d'); g.drawImage(balonPx(), 12, 24 + b) }
    return cacheB[id] = c }
  const NAV = () => { const d = new Date(Date.now() - 5 * 36e5), m = d.getUTCMonth(), x = d.getUTCDate(); return m === 11 || (m === 0 && x <= 6) };

  /* ===== 3. El lugar ===== */
  const SITIOS = { // x, y donde se para · hacia dónde mira (dx, dy)
    estante: [1, 8, -1, 0], mesaD: [3, 7, 0, 1], balanza: [4, 10, 0, -1], puerta: [6, 10, 1, 0], pila: [7, 12, -1, 0],
    cajaF: [1, 1, -1, 0], mesaC: [3, 1, 0, 1], archivo: [4, 1, 0, -1], plantaC: [1, 4, 0, 1],
    mapa: [8, 1, 0, -1], radio: [9, 1, 0, 1], patio: [11, 7, 1, 0], pasto: [12, 12, 0, 1],
    tablero: [8, 7, 0, -1], tablero0: [7, 7, 0, -1], tablero2: [9, 7, 0, -1], fogata: [10, 10, 1, 0], fogata2: [11, 11, 0, -1], fogata3: [12, 10, -1, 0], arbol: [14, 9, 0, 1] };
  const FUERA = new Set(); let OBJ = [], SUELO = null, LUCES = [];
  const tapa = (x, y, w = 1, d = 1) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) FUERA.add((x + i) + ',' + (y + j)) };
  /* objeto fijo: se dibuja una vez en su propio recorte */
  function cosa(x, y, f, o = {}) { const [c, g] = lienzo(WW, WH); f(g); const d = g.getImageData(0, 0, WW, WH).data; let a = WW, b = WH, r = 0, s = 0;
    for (let j = 0; j < WH; j++) for (let i = 0; i < WW; i++) if (d[(j * WW + i) * 4 + 3]) { if (i < a) a = i; if (i > r) r = i; if (j < b) b = j; if (j > s) s = j }
    const [k, q] = lienzo(Math.max(1, r - a + 1), Math.max(1, s - b + 1)); q.drawImage(c, -a, -b); const O = { x, y, z: x + y, c: k, sx: a, sy: b, ...o }; OBJ.push(O); return O }
  const pega = (g, c, x, y, z = 0) => { const [a, b] = px(x, y, z); g.drawImage(c, Math.round(a - c.width / 2), Math.round(b - c.height + 2)) };
  let azar = 7; const rnd = () => (azar = (azar * 16807) % 2147483647) / 2147483647;

  function construir() { OBJ = []; FUERA.clear(); LUCES = []; azar = 7;
    const [c, g] = lienzo(WW, WH); SUELO = c; const nav = NAV();
    /* bloque de tierra bajo todo */
    caja(g, 0, 0, -26, GX, GY, 26, '#7FA65A', '#7A5236', '#5E3E2B');
    for (let i = 0; i < 90; i++) { const L = rnd() < .5, t = rnd() * (L ? GX : GY), z = -4 - rnd() * 20, [a, b] = L ? px(t, GY, z) : px(GX, t, z); g.fillStyle = L ? (rnd() < .5 ? '#8E6243' : '#69462E') : (rnd() < .5 ? '#6E4A33' : '#4E3323'); g.fillRect(a | 0, b | 0, 2 + rnd() * 4 | 0, 2) }
    for (let i = 0; i < GX * 2; i++) { const [a, b] = px(i / 2, GY); g.fillStyle = '#5F8A42'; g.fillRect(a | 0, b | 0, 7, 2 + rnd() * 4 | 0) } for (let i = 0; i < GY * 2; i++) { const [a, b] = px(GX, i / 2); g.fillStyle = '#4E7437'; g.fillRect((a | 0) - 7, b | 0, 7, 2 + rnd() * 4 | 0) }
    const losa = (x, y, c1, c2) => { poli(g, [px(x, y), px(x + 1, y), px(x + 1, y + 1), px(x, y + 1)], (x + y) % 2 ? c1 : c2) };
    for (let x = 0; x < GX; x++) for (let y = 0; y < GY; y++) {
      if (x < 6 && y < 6) { losa(x, y, '#D9A468', '#D19A5D'); for (let k = 1; k < 3; k++) { const [a, b] = px(x, y + k / 3), [m, n] = px(x + 1, y + k / 3); g.fillStyle = '#BC8449'; for (let i = 0; i < 16; i += 1) g.fillRect(a + i | 0, b + i / 2 | 0, 1, 1) } }
      else if (x < 12 && y < 6) losa(x, y, '#7CC4BE', '#6FB8B2');
      else if (x < 6 && y < 13) losa(x, y, '#B9C0CC', '#AFB7C4');
      else if (x >= 12 && y < 8) losa(x, y, '#8C8FA0', '#878A9B');
      else if (x < 12 && y < 9 || (x === 6 || x === 7) && y < 13 || y === 8) losa(x, y, '#E3CDA4', '#DBC398');
      else { losa(x, y, nav ? '#E9F1F8' : '#8DB765', nav ? '#DFE9F3' : '#86B05F'); if (rnd() < .6) { const [a, b] = px(x + rnd(), y + rnd()); g.fillStyle = nav ? '#C6D6E6' : '#6E9A4A'; g.fillRect(a | 0, b | 0, 3, 1) } } }
    /* rayas del patio de camiones */
    for (const y of [1, 4, 7]) for (let x = 12; x < GX; x += 1) poli(g, [px(x + .1, y - .06), px(x + .7, y - .06), px(x + .7, y + .06), px(x + .1, y + .06)], '#F2C94C');
    /* alfombra andina al centro */
    [['#B3261E', 0], ['#F2B233', .22], ['#1F7A8C', .4], ['#B3261E', .7]].forEach(([k, m]) => poli(g, [px(7 + m, 6.7 + m * .6), px(10 - m, 6.7 + m * .6), px(10 - m, 8.3 - m * .6), px(7 + m, 8.3 - m * .6)], k));

    const crema = '#F3E8D2', H = 46, az = '#2459B8';
    /* paredes del fondo */
    cosa(-3, -3, g => { caja(g, -.25, -.25, 0, .25, 13.25, H, '#fff', '#D8CBB0', '#EADDC2'); caja(g, -.25, -.25, 0, 12.25, .25, H, '#fff', '#EADDC2', '#D8CBB0');
      enX(g, 0, 0, 0, 13, H - 2, '#E7DABF'); enY(g, 0, 0, 0, 12, H - 2, crema); enX(g, 0, 0, 0, 13, 9, claro(az, -.12)); enY(g, 0, 0, 0, 12, 9, az); enX(g, 0, 0, 9, 13, 1, '#fff'); enY(g, 0, 0, 9, 12, 1, '#fff');
      /* tejas */
      for (let i = 0; i < 24; i++) { const [a, b] = px(i / 2, -.1, H); g.fillStyle = i % 2 ? '#C8553D' : '#B34730'; g.fillRect(a | 0, (b | 0) - 2 + (i % 2 ? 0 : 0), 8, 5) } for (let i = 0; i < 26; i++) { const [a, b] = px(-.1, i / 2, H); g.fillStyle = i % 2 ? '#B34730' : '#9C3B27'; g.fillRect((a | 0) - 8, (b | 0) - 2, 8, 5) }
      /* mapa de rutas */
      enY(g, 6.8, 0, 14, 3, 25, '#6B4423'); enY(g, 6.95, 0, 16, 2.7, 21, '#F2E2BC');
      const M = [[7.3, 31], [7.8, 27], [8.3, 30], [8.7, 24], [8.2, 20], [9.2, 29], [9.3, 21]]; g.fillStyle = '#B98B4E'; for (let i = 0; i < M.length - 1; i++) { const [a, b] = px(M[i][0], 0, M[i][1]), [m, n] = px(M[i + 1][0], 0, M[i + 1][1]); for (let t = 0; t <= 1; t += .09) g.fillRect(a + (m - a) * t | 0, b + (n - b) * t | 0, 1, 1) } M.forEach(([x, z], i) => { const [a, b] = px(x, 0, z); g.fillStyle = ['#E5383B', '#2F80ED', '#1E9E63'][i % 3]; g.fillRect((a | 0) - 1, (b | 0) - 1, 3, 3) });
      /* reloj de la caja, ventana y repisa */
      enY(g, 1, 0, 18, 1.6, 17, '#fff'); enY(g, 1.12, 0, 19.5, 1.36, 14, '#9BD3F2'); enY(g, 1.75, 0, 19.5, .1, 14, '#fff'); enY(g, 1.12, 0, 26, 1.36, 1.2, '#fff');
      enY(g, 10.4, 0, 18, 1.2, 17, '#fff'); enY(g, 10.52, 0, 19.5, .96, 14, '#9BD3F2'); enY(g, 10.52, 0, 26, .96, 1.2, '#fff');
      enX(g, 0, 3, 18, 1.6, 15, '#fff'); enX(g, 0, 3.12, 19.5, 1.36, 12, '#86BEDD'); enX(g, 0, 3.75, 19.5, .1, 12, '#fff');
      enX(g, 0, 6.6, 28, 4, 9, '#fff'); enX(g, 0, 6.7, 29, 3.8, 7, '#2F80ED') });
    /* letrero del depósito */
    LUCES.push([1.8, .3, 26, 34, 'v'], [11, .3, 26, 30, 'v'], [.3, 3.8, 26, 34, 'v']);
    /* tabiques bajos */
    const tab = (x, y, w, d) => { cosa(x + w / 2 - .5, y + d / 2 - .5, g => { caja(g, x, y, 0, w, d, 15, '#fff', '#EADDC2', '#D8CBB0'); }) };
    for (let y = 0; y < 4; y++) { tab(5.9, y, .2, 1) } for (let x = 0; x < 4; x++) { tab(x, 5.9, 1, .2) } tab(11.9, 0, .2, 1); tab(11.9, 1, .2, 1); tab(11.9, 2, .2, 1);

    /* CAJA */
    cosa(0, 1, g => { caja(g, .05, .7, 0, .85, 1.3, 25, '#5C6B84', '#46546B', '#39465A'); enX(g, .9, .82, 3, 1.06, 19, '#71829E'); const [a, b] = px(.9, 1.35, 13); g.fillStyle = '#FFC83D'; g.fillRect((a | 0) - 3, (b | 0) - 3, 6, 6); g.fillStyle = '#8E6A2E'; g.fillRect((a | 0) - 1, (b | 0) - 1, 2, 2) }, { toca: 'La caja fuerte. Centavo no dice la clave.' }); tapa(0, 0, 1, 3);
    const mesa = (x, y, c, extra) => { cosa(x + .5, y, g => { for (const [a, b] of [[.1, .15], [1.75, .15], [.1, .75], [1.75, .75]]) caja(g, x + a, y + b, 0, .13, .13, 10, claro(c, -.3)); caja(g, x, y + .05, 10, 2, .9, 3, c); extra(g) }, { z: x + y + .75 }); tapa(x, y, 2, 1) };
    mesa(2, 2, '#A5673F', g => { caja(g, 2.25, 2.3, 13, .55, .4, 7, '#3E4A63'); caja(g, 2.25, 2.2, 20, .55, .12, 5, '#9BE7C4', '#2A3346'); for (let i = 0; i < 4; i++) caja(g, 3 + i * .2, 2.3 + (i % 2) * .25, 13, .17, .17, 3 + i * 2 % 5, '#FFD45C'); caja(g, 3.35, 2.65, 13, .4, .25, 2, '#8FD19E') });
    cosa(4, -.2, g => { caja(g, 3.5, .02, 0, 1.6, .55, 28, '#8E5A36'); for (let z = 4; z < 26; z += 8) { enY(g, 3.6, .57, z, 1.4, 6, '#5F3A22'); for (let i = 0; i < 6; i++) enY(g, 3.65 + i * .22, .575, z, .17, 5, ['#E5383B', '#2F80ED', '#FFC83D', '#1E9E63', '#F4F8FF', '#9B5DE5'][(i + z) % 6]) } }); tapa(3, 0, 2, 1);
    cosa(1, 5, g => maceta(g, 1.5, 5.4)); tapa(1, 5); cosa(5, 0, g => maceta(g, 5.5, .5)); tapa(5, 0);
    /* RUTAS */
    mesa(8, 2, '#C98A4B', g => { caja(g, 8.2, 2.3, 13, .7, .4, 7, '#3E4A63'); enY(g, 8.28, 2.7, 15, .28, 3, '#FFC83D'); const [a, b] = px(8.3, 2.3, 20); g.fillStyle = '#C7D0DE'; g.fillRect(a | 0, (b | 0) - 14, 1, 14); g.fillStyle = '#E5383B'; g.fillRect((a | 0) - 1, (b | 0) - 16, 3, 3); caja(g, 9.1, 2.25, 13, .6, .55, 1, '#F2E2BC'); caja(g, 9.65, 2.6, 13, .2, .2, 4, '#E5383B') });
    cosa(10.5, 0, g => maceta(g, 11.4, 1.4)); tapa(11, 1); cosa(6.4, 1, g => { caja(g, 6.25, .9, 0, .8, 1.2, 9, '#D9489B'); caja(g, 6.25, .9, 9, .25, 1.2, 10, '#E86DB1') }); tapa(6, 1, 1, 1);
    /* DEPÓSITO: estante con balones, mesa, balanza */
    const B = balonPx();
    for (let y = 7; y < 11; y++) { cosa(-.2, y, g => { caja(g, .05, y, 0, .85, 1, 2, '#6B7A94'); pega(g, B, .5, y + .32, 2); pega(g, B, .5, y + .8, 2); caja(g, .05, y, 18, .85, 1, 2, '#8494AF'); pega(g, B, .5, y + .32, 20); pega(g, B, .5, y + .8, 20); if (y === 10) caja(g, .05, y + .93, 0, .85, .08, 36, '#5C6B84') }, { toca: 'Balones llenos, listos para salir.' }) } tapa(0, 7, 1, 4);
    mesa(2, 8, '#7C8BA6', g => { caja(g, 2.2, 8.3, 13, .6, .4, 1, '#F4F8FF'); caja(g, 2.95, 8.35, 13, .5, .35, 6, '#3E4A63'); caja(g, 2.95, 8.3, 19, .5, .1, 5, '#9BD3F2', '#2A3346'); caja(g, 3.6, 8.5, 13, .2, .2, 4, '#FFC83D') });
    cosa(4, 9, g => { caja(g, 4.1, 9.1, 0, .8, .8, 4, '#4A5670'); caja(g, 4.2, 9.2, 4, .6, .6, 1, '#C7D0DE'); caja(g, 4.15, 9.12, 4, .1, .1, 18, '#8494AF'); caja(g, 4.05, 9.05, 21, .5, .15, 7, '#fff', '#F4F8FF', '#8494AF'); pega(g, B, 4.55, 9.55, 5) }, { toca: 'La balanza. Aquí se compara cada precio.' }); tapa(4, 9);
    cosa(1.5, 11.5, g => { caja(g, 1, 11.1, 0, 1.9, 1.7, 3, '#B98B4E'); for (const [a, b] of [[1.35, 11.4], [1.95, 11.4], [2.55, 11.4], [1.35, 12.05], [1.95, 12.05], [2.55, 12.05], [1.35, 12.65], [1.95, 12.65], [2.55, 12.65]]) pega(g, B, a, b, 3) }, { toca: 'Una paleta recién llegada.' }); tapa(1, 11, 2, 2);
    /* TABLERO de avisos */
    cosa(8, 5.6, g => { caja(g, 7.15, 6.05, 0, .14, .14, 32, '#6B4423'); caja(g, 9.7, 6.05, 0, .14, .14, 32, '#6B4423'); caja(g, 7, 6.05, 11, 3, .16, 23, '#8E5A36', '#6B4423'); enY(g, 7.12, 6.22, 13, 2.76, 19, '#D9B27C'); enY(g, 7.12, 6.22, 29, 2.76, 3, '#2459B8') }, { tab: 1, z: 14.4 }); tapa(7, 6, 3, 1);
    /* patio: fogata, bancos, árbol, faroles, letrero, ichu */
    cosa(11, 10, g => { caja(g, 11.15, 10.15, 0, .7, .7, 4, '#6B7280'); caja(g, 11.28, 10.28, 4, .44, .44, 1, '#2B2B3A') }, { fuego: 1, toca: 'El calor de Espinar en diciembre.' }); tapa(11, 10); LUCES.push([11.5, 10.5, 8, 62, 'f']);
    const tronco = (x, y, w, d) => { cosa(x + w / 2 - .5, y + d / 2 - .5, g => caja(g, x, y, 0, w, d, 6, '#B07A4B', '#7A4B2A', '#94623A')); tapa(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(d)) }; tronco(9.2, 11.3, .5, 1.3); tronco(13.3, 10.2, .5, .7);
    cosa(14.2, 10.2, g => { nav ? pino(g, 14.7, 10.8) : queuna(g, 14.7, 10.8) }, { arb: nav, toca: nav ? '¡Feliz Navidad, familia Coquito!' : 'Una queuña de las alturas.' }); tapa(14, 10); if (nav) LUCES.push([14.7, 10.8, 30, 40, 'n']);
    if (nav) { cosa(13.4, 11.4, g => { caja(g, 13.5, 11.4, 0, .6, .6, 8, '#E5383B'); caja(g, 13.74, 11.39, 0, .12, .62, 8.4, '#FFC83D'); caja(g, 14.2, 11.7, 0, .5, .5, 6, '#2F80ED'); caja(g, 14.4, 11.69, 0, .1, .52, 6.4, '#fff') }, { toca: 'Son para la noche. No se abren todavía.' }); tapa(13, 11, 2, 1); cosa(15.4, 13, g => muneco(g, 15.7, 13.4), { toca: 'Se derrite si le hablas mucho.' }); tapa(15, 13) }
    for (const [x, y] of [[6.5, 13.6], [12.4, 8.5], [16.4, 8.5]]) { cosa(x - .5, y - .5, g => { caja(g, x - .12, y - .12, 0, .24, .24, 3, '#3E4A63'); caja(g, x - .05, y - .05, 3, .1, .1, 31, '#3E4A63'); caja(g, x - .16, y - .16, 33, .32, .32, 6, '#FFE9A8', '#FFD45C', '#F2B233'); caja(g, x - .2, y - .2, 39, .4, .4, 2, '#3E4A63') }); tapa(Math.floor(x), Math.floor(y)); LUCES.push([x, y, 34, 58, 'l'], [x, y, 0, 40, 'l']) }
    for (let i = 0; i < 20; i++) { const x = 8 + rnd() * 8.7, y = 9.2 + rnd() * 5.6; if (FUERA.has((x | 0) + ',' + (y | 0)) || (x < 13 && x > 9 && y < 13)) continue; cosa(x - .5, y - .5, g => { const [a, b] = px(x, y); for (let k = -3; k < 4; k++) { g.fillStyle = k % 2 ? '#D9B45A' : '#B8933F'; g.fillRect((a | 0) + k, (b | 0) - 6 - (k * k * 5 % 4), 1, 6 + (k * k * 5 % 4)) } }) }
    /* cartel de entrada */
    cosa(9.5, 13.6, g => { caja(g, 8.6, 14.2, 0, .15, .15, 25, '#6B4423'); caja(g, 11.6, 14.2, 0, .15, .15, 25, '#6B4423'); caja(g, 8.4, 14.2, 18, 3.6, .18, 12, '#fff', az); texto(g, 'COQUITO', 9.05, 14.4, 26) }); for (let i = 8; i < 12; i++) tapa(i, 14);
    tapa(12, 1, 5, 2); tapa(12, 4, 5, 2);
    OBJ.forEach(o => o.fijo = 1) }
  function maceta(g, x, y) { caja(g, x - .25, y - .25, 0, .5, .5, 7, '#C8553D'); const [a, b] = px(x, y, 8); [['#2FA365', 0, -6, 8, 8], ['#1D7345', -6, -3, 6, 6], ['#3FBF7A', 3, -8, 6, 6], ['#1D7345', 1, -12, 5, 6]].forEach(([c, i, j, w, h]) => { g.fillStyle = c; g.fillRect((a | 0) + i - 2, (b | 0) + j, w, h) }) }
  function pino(g, x, y) { const [a, b] = px(x, y); g.fillStyle = '#6B4423'; g.fillRect((a | 0) - 3, (b | 0) - 8, 6, 8); for (let t = 0; t < 4; t++) for (let i = 0; i < 14; i++) { const w = (4 - t) * 3.2 + i * -.8 + 9 - t; if (w < 1) continue; const Y = (b | 0) - 8 - t * 11 - i; g.fillStyle = BD; g.fillRect((a - w - 1) | 0, Y, w * 2 + 2 | 0, 1); g.fillStyle = '#1D7345'; g.fillRect((a - w) | 0, Y, w * 2 | 0, 1); g.fillStyle = '#2FA365'; g.fillRect((a - w) | 0, Y, w * .9 | 0, 1); if (i === 0 || i === 1) { g.fillStyle = '#F4F8FF'; for (let k = -w; k < w; k += 5) g.fillRect(a + k | 0, Y, 3, 1) } }
    const s = (b | 0) - 58; g.fillStyle = '#FFC83D'; g.fillRect((a | 0) - 1, s - 5, 3, 9); g.fillRect((a | 0) - 4, s - 2, 9, 3) }
  function queuna(g, x, y) { const [a, b] = px(x, y); g.fillStyle = '#A5532F'; g.fillRect((a | 0) - 2, (b | 0) - 18, 5, 18); [[0, -30, 15, 10], [-9, -24, 10, 7], [9, -25, 10, 7]].forEach(([i, j, r, q], n) => { for (let k = -q; k <= q; k++) { const w = r * Math.sqrt(1 - k * k / q / q); g.fillStyle = k < 0 ? '#5F9A4A' : '#477A38'; g.fillRect(a + i - w | 0, b + j + k | 0, w * 2 | 0, 1) } }) }
  function muneco(g, x, y) { const L = PX(17, 25); L.r(4, 15, 9, 8, '#F4F8FF').r(3, 16, 11, 6, '#F4F8FF').r(4, 8, 9, 7, '#F4F8FF').r(3, 21, 11, 2, '#CFDDF2').r(5, 2, 7, 5, '#2F3A56').r(3, 7, 11, 1, '#2F3A56').r(5, 5, 7, 1, '#E5383B').p(7, 10, BD).p(10, 10, BD).r(9, 12, 3, 1, '#F28C28').r(4, 14, 9, 2, '#E5383B').p(8, 18, BD).p(8, 21, BD); pega(g, L.borde().lz(), x, y) }
  /* letras 3×5 para el cartel, siguiendo la pared */
  const GL = { C: [7, 4, 4, 4, 7], O: [7, 5, 5, 5, 7], Q: [7, 5, 5, 7, 1], U: [5, 5, 5, 5, 7], I: [7, 2, 2, 2, 7], T: [7, 2, 2, 2, 2] };
  function texto(g, t, x, y, z) { const [a, b] = px(x, y, z); g.fillStyle = '#fff'; [...t].forEach((l, i) => GL[l].forEach((f, j) => { for (let k = 0; k < 3; k++) if (f & (4 >> k)) { g.fillRect((a | 0) + i * 5 + k, (b | 0) + (i * 5 >> 1) + j, 1, 1) } })) }

  /* camión celeste con balones; avanza por el eje x */
  let CAM = null; function camion() { if (CAM) return CAM; const [c, g] = lienzo(100, 90), ox = OX, oy = OY; g.translate(-ox + 34, -oy + 46);
    const rue = (x, y) => { const [a, b] = px(x, y, 3); for (let k = -4; k <= 4; k++) { const w = Math.sqrt(20 - k * k); g.fillStyle = '#23242F'; g.fillRect(a - w * .8 | 0, b + k | 0, w * 1.6 | 0, 1) } g.fillStyle = '#C7D0DE'; g.fillRect((a | 0) - 1, (b | 0) - 1, 3, 3) };
    caja(g, 0, 0, 4, 3.4, 1.5, 3, '#3E4A63'); rue(.6, 1.5); rue(2.7, 1.5);
    for (const [a, b] of [[.35, .35], [.95, .35], [1.55, .35], [.35, .85], [.95, .85], [1.55, .85], [.35, 1.35], [.95, 1.35], [1.55, 1.35]]) pega(g, balonPx(), a, b, 7);
    caja(g, 0, 1.42, 7, 2.05, .08, 6, '#fff', '#2F80ED'); caja(g, 0, 1.42, 15, 2.05, .08, 1, '#fff', '#C7D0DE'); caja(g, 1.98, 0, 7, .08, 1.5, 12, '#5B9DF5');
    caja(g, 2.1, 0, 7, 1.3, 1.5, 9, '#4C94F2', '#2F80ED', '#2468C4'); caja(g, 2.1, 0, 16, .95, 1.5, 10, '#EAF3FF', '#2F80ED', '#2468C4'); enY(g, 2.25, 1.5, 17, .65, 7, '#BFE6FA'); enX(g, 3.05, .12, 17, 1.26, 7, '#9BD3F2');
    enX(g, 3.4, .1, 9, .25, 3, '#FFE27A'); enX(g, 3.4, 1.15, 9, .25, 3, '#FFE27A'); enX(g, 3.4, .45, 8, .6, 2, '#C7D0DE');
    if (NAV()) { enX(g, 3.42, .55, 11, .4, 5, '#1D7345') }
    return CAM = c }

  /* ===== 4. Vida ===== */
  let nodo = null, cv, cx, esc = 2, cam = [0, 0], libreCam = false, sigue = '', op = null, P = null, hoy = '', dia = '', raf = 0, ult = 0, T = 0, ag = [], notas = [], camiones = [], globos = [], zorro = null, ciclo = 0, prox = 0, errRed = '', cargando = false, abierto = '', nieve = [], quieto = false, sale = 0;
  let capa, cq, luz, lq;
  const busca = (a, b) => { const k = (x, y) => x + ',' + y, ini = k(...a), fin = k(...b), de = { [ini]: null }, Q = [a]; while (Q.length) { const [x, y] = Q.shift(); if (k(x, y) === fin) break; for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + i, Y = y + j, z = k(X, Y); if (X < 0 || Y < 0 || X >= GX || Y >= GY || z in de || FUERA.has(z)) continue; if (pared(x, y, X, Y)) continue; de[z] = [x, y]; Q.push([X, Y]) } }
    if (!(fin in de)) return [b]; const R = []; let p = b; while (p && k(...p) !== ini) { R.unshift(p); p = de[k(...p)] } return R };
  const pared = (x, y, X, Y) => { if (Y === y) { const m = Math.max(x, X); if (m === 6 && y < 4) return true; if (m === 12 && y < 3) return true } else { const m = Math.max(y, Y); if (m === 6 && x < 4) return true } return false };

  function nacer() { ag = AGENTES.map((A, i) => { const s = SITIOS[['mesaD', 'mesaC', 'radio'][i]]; return { A, x: s[0], y: s[1], dx: s[2], dy: s[3], ruta: [], est: 'nada', paso: -1, R: [], sac: 0, t: 0, dur: 0, fin: false, cosa: '' } }) }
  const decir = (a, t, tipo, ms) => { a.glo = { t, tipo: tipo || '', h: T + (ms || 3200) } };
  const irA = (a, s, luego) => { const q = SITIOS[s]; a.ruta = busca([Math.round(a.x), Math.round(a.y)], [q[0], q[1]]); a.meta = s; a.luego = luego; a.est = 'va'; if (quieto) { a.x = q[0]; a.y = q[1]; a.ruta = [] } };
  function nota(a, t, av) { notas.unshift({ h: new Date(Date.now() - 5 * 36e5).toISOString().slice(11, 16), a: a.A.n, c: a.A.col, t, av }); notas.length = Math.min(notas.length, 14); pintaLado() }

  function empezar() { ag.forEach((a, i) => { a.paso = -1; a.R = []; a.fin = false; a.cosa = ''; a.est = 'espera'; a.t = T + i * 700 }); ciclo++; pintaLado() }
  function hecho(a) { const p = a.A.pasos[a.paso]; let r; try { r = p.f(P, dia, hoy) } catch (e) { r = { error: 1, av: [] } } a.R[a.paso] = r;
    const n = r.av.length; decir(a, r.error ? 'No pude revisar esto' : n ? (n > 1 ? n + ' avisos: ' : '') + r.av[0].t : r.ok, n || r.error ? 'mal' : 'bien', 3400); nota(a, r.error ? p.t + ': no se pudo revisar' : n ? r.av[0].t + (n > 1 ? ` y ${n - 1} más` : '') : r.ok, n) }
  function piensa(a) { // qué hace después
    if (!P) { a.est = 'espera'; a.t = T + 900; return }
    if (!a.fin) { a.paso++; const p = a.A.pasos[a.paso];
      if (p) { a.cosa = a.A.k === 'uku' && a.paso === 0 ? 'balon' : a.A.k === 'cen' && a.paso === 0 ? 'bolsa' : a.A.k === 'hue' && a.paso === 0 ? 'rollo' : ''; irA(a, p.en, () => { a.cosa = ''; a.est = 'hace'; a.t0 = T; a.dur = quieto ? 500 : 2400 + Math.random() * 1500; a.sigue = () => { hecho(a); a.est = 'espera'; a.t = T + 1500 } }); pintaLado(); return }
      a.cosa = 'hoja'; irA(a, ['tablero0', 'tablero', 'tablero2'][ag.indexOf(a)], () => { a.est = 'hace'; a.t0 = T; a.dur = quieto ? 300 : 1300; a.cosa = ''; a.sigue = () => { a.fin = true; const n = avisos(a).length; decir(a, n ? `Dejé ${pl(n, 'aviso', 'avisos')} en el tablero` : '¡Todo en orden!', n ? 'mal' : 'bien'); a.est = 'espera'; a.t = T + 2600; pintaLado() } }); return }
    const O = a.A.ocio, o = O[Math.random() * O.length | 0]; let s = o[0]; if (s === 'fogata') s = ['fogata', 'fogata2', 'fogata3'][ag.indexOf(a)];
    if (ag.some(b => b !== a && b.meta === s)) { a.est = 'espera'; a.t = T + 1500; return }
    irA(a, s, () => { decir(a, o[1]); a.est = 'espera'; a.t = T + 6000 + Math.random() * 7000 }) }
  const avisos = a => a.R.flatMap(r => r ? r.av : []);
  function terminarYa() { if (!P) return; ag.forEach(a => { if (a.fin) return; for (let i = 0; i < a.A.pasos.length; i++) if (!a.R[i]) { try { a.R[i] = a.A.pasos[i].f(P, dia, hoy) } catch (e) { a.R[i] = { error: 1, av: [] } } } a.paso = a.A.pasos.length - 1; a.cosa = 'hoja'; a.est = 'espera'; a.t = T }); pintaLado() }

  function mueve(dt) {
    for (const a of ag) {
      if (a.est === 'va') { let v = dt * .0026; while (v > 0 && a.ruta.length) { const [X, Y] = a.ruta[0], dx = X - a.x, dy = Y - a.y, d = Math.abs(dx) + Math.abs(dy); if (d > .001) { a.dx = Math.sign(Math.round(dx * 100)); a.dy = Math.sign(Math.round(dy * 100)); if (a.dx) a.dy = 0 } if (d <= v) { a.x = X; a.y = Y; a.ruta.shift(); v -= d } else { a.x += Math.sign(dx) * Math.min(v, Math.abs(dx)); a.y += dx ? 0 : Math.sign(dy) * v; v = 0 } }
        if (!a.ruta.length) { const s = SITIOS[a.meta]; a.dx = s[2]; a.dy = s[3]; const f = a.luego; a.luego = null; f && f() } }
      else if (a.est === 'hace') { if (T - a.t0 > a.dur) { const f = a.sigue; a.sigue = null; a.est = 'espera'; a.t = T + 500; f && f() } }
      else if (a.est === 'espera' && T > a.t) piensa(a) }
    for (const c of camiones) { const m = c.fuera ? 9 : 0; if (c.d !== m) { const k = Math.min(Math.abs(m - c.d), dt * .0022); c.d += Math.sign(m - c.d) * k } }
    if (zorro) { const z = zorro; const [X, Y] = z.p[0] || []; if (X === undefined) { zorro = null; return } const dx = X - z.x, dy = Y - z.y, v = dt * (z.lleva ? .0042 : .003), d = Math.hypot(dx, dy); z.dx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0; z.dy = z.dx ? 0 : Math.sign(dy); if (d <= v) { z.x = X; z.y = Y; z.p.shift(); if (z.p.length === 1 && !z.lleva && !z.susto) { z.lleva = 1; const a = ag[0]; decir(a, '¡Oye, zorro! ¡Ese balón se paga!', 'mal') } } else { z.x += dx / d * v; z.y += dy / d * v } }
    else if (T > sale && !quieto) { sale = T + 9e4 + Math.random() * 12e4; zorro = { x: 16.6, y: 14.4, p: [[12.6, 13.2], [8.2, 12.6], [16.8, 14.6]], dx: -1, dy: 0 } } }

  const hora = () => { const d = new Date(Date.now() - 5 * 36e5); return op && op.hora != null ? op.hora : d.getUTCHours() + d.getUTCMinutes() / 60 };
  /* cuánto es de noche (0 día, 1 noche) y colores del cielo */
  const noche = h => h < 5 || h >= 19 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h >= 17.5 ? (h - 17.5) / 1.5 : 0;
  const mez = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };

  function escena(n) { const g = cq; g.clearRect(0, 0, WW, WH); g.drawImage(SUELO, 0, 0);
    const L = OBJ.map(o => ({ z: o.z, d: () => { g.drawImage(o.c, o.sx, o.sy); if (o.fuego) fuego(g); if (o.tab) tablero(g); if (o.arb) focos(g) } }));
    ag.forEach(a => L.push({ z: a.x + a.y + .3, d: () => { const at = a.dx < 0 || a.dy < 0, fl = a.dy > 0 || a.dx < 0, an = a.est === 'va', q = (T / (an ? 130 : 260) | 0) % 4; const s = bicho(a.A.k, at, an || a.est === 'hace' ? q : 0, an ? 'anda' : a.est === 'hace' ? 'hace' : 'nada', a.cosa); figura(g, s, a.x + .5, a.y + .5, fl, a.A.k === abierto) } }));
    camiones.forEach((c, i) => { if (c.d > 8.5) return; L.push({ z: 13.2 + c.y + c.d + .8, d: () => { const [x, y] = px(12.4 + c.d, c.y + .25); g.globalAlpha = Math.max(0, Math.min(1, (6.2 - c.d) / 3)); g.drawImage(camion(), (x | 0) - 34, (y | 0) - 46 + (c.d % 9 && (T / 90 | 0) % 2 ? 1 : 0)); g.globalAlpha = 1 } }) });
    const nv = P ? Math.min(24, Math.ceil(suma(ventas(P, dia), v => v.cantidad) / 25)) : 0; if (nv) L.push({ z: 18.2, d: () => { caja(g, 5.1, 12.1, 0, 1.8, 1.7, 3, '#B98B4E'); const B = balonVacio(); for (let i = 0; i < nv; i++) { const c = i % 12, z = i / 12 | 0; pega(g, B, 5.4 + (c % 3) * .55, 12.35 + (c / 3 | 0) * .42, 3 + z * 13) } } });
    if (zorro) L.push({ z: zorro.x + zorro.y + .3, d: () => { const z = zorro, s = bicho('zor', 0, (T / 90 | 0) % 4, 'anda'); figura(g, s, z.x, z.y, z.dx < 0 || z.dy > 0); if (z.lleva && !z.susto) { const [x, y] = px(z.x, z.y); g.drawImage(balonPx(), (x | 0) - 5, (y | 0) - 46) } } });
    L.sort((a, b) => a.z - b.z).forEach(o => o.d());
    /* luz de noche */
    if (n > 0) { const q = lq; q.globalCompositeOperation = 'source-over'; q.fillStyle = mez('#ffffff', '#56609C', n); q.fillRect(0, 0, WW, WH); q.globalCompositeOperation = 'lighter';
      for (const [x, y, z, r, t] of LUCES) { const [a, b] = px(x, y, z), R = r * (t === 'f' ? 1 + .06 * Math.sin(T / 90) + .04 * Math.sin(T / 37) : 1), G = q.createRadialGradient(a, b, 0, a, b, R), k = n * .85; G.addColorStop(0, `rgba(255,${t === 'f' ? 170 : 205},${t === 'f' ? 80 : 130},${k})`); G.addColorStop(1, 'rgba(255,170,80,0)'); q.fillStyle = G; q.fillRect(a - R, b - R, R * 2, R * 2) }
      for (const a of ag) { const [x, y] = px(a.x + .5, a.y + .5, 14), G = q.createRadialGradient(x, y, 0, x, y, 30); G.addColorStop(0, `rgba(255,225,180,${n * .4})`); G.addColorStop(1, 'rgba(255,225,180,0)'); q.fillStyle = G; q.fillRect(x - 30, y - 30, 60, 60) }
      q.globalCompositeOperation = 'destination-in'; q.drawImage(capa, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(luz, 0, 0); g.globalCompositeOperation = 'source-over' } }
  let bv = null; const balonVacio = () => bv = bv || balonPx('#7C8BA6');
  function figura(g, s, x, y, fl, sel) { const [a, b] = px(x, y); g.fillStyle = sel ? 'rgba(255,200,61,.75)' : 'rgba(20,16,40,.28)'; for (let k = -4; k <= 4; k++) { const w = 11 * Math.sqrt(1 - k * k / 20); g.fillRect(a - w | 0, (b | 0) + k, w * 2 | 0, 1) }
    g.save(); g.translate(a | 0, (b | 0) + 2); if (fl) g.scale(-1, 1); g.drawImage(s, -18, -45); g.restore() }
  function fuego(g) { const [a, b] = px(11.5, 10.5, 5), f = T / 110 | 0; [['#E5383B', 5, 9], ['#F28C28', 4, 7], ['#FFD45C', 2, 4]].forEach(([c, w, h], i) => { for (let y = 0; y < h; y++) { const k = w * (1 - y / h), d = ((f + y + i) % 3) - 1; g.fillStyle = c; g.fillRect(a - k + (y > 2 ? d : 0) | 0, b - y | 0, Math.max(1, k * 2) | 0, 1) } }) ; for (let i = 0; i < 3; i++) { const t = (T / 1600 + i / 3) % 1; g.fillStyle = `rgba(230,230,240,${.35 * (1 - t)})`; g.fillRect(a + Math.sin(t * 6 + i) * 4 | 0, b - 12 - t * 26 | 0, 3, 3) } }
  function focos(g) { const [a, b] = px(14.7, 10.8), C = ['#FF5A5F', '#FFC83D', '#4DABFF', '#FF8AD8']; [[-10, 12], [2, 11], [12, 13], [-5, 19], [7, 20], [-8, 25], [2, 28], [9, 27], [-4, 35], [4, 37], [0, 44], [-5, 45], [1, 51]].forEach(([x, y], i) => { const on = ((T / 500 | 0) + i) % 4; g.fillStyle = on ? C[i % 4] : '#0f5130'; g.fillRect((a | 0) + x, (b | 0) - y, 2, 2) }) }
  function tablero(g) { let i = 0; ag.forEach(a => { if (!a.fin) return; const n = avisos(a).length, m = Math.max(1, Math.min(5, n)); for (let k = 0; k < m; k++, i++) { const c = i % 8, f = i / 8 | 0; enY(g, 7.22 + c * .33, 6.23, 22 - f * 8, .27, 6, n ? '#FFD45C' : '#B9F0CE'); enY(g, 7.3 + c * .33, 6.24, 26.5 - f * 8, .08, 1.5, '#E5383B') } }) }

  function pinta() { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; if (!libreCam) encuadra() }
    const h = hora(), n = noche(h), K = esc * dpr, g = cx, alba = Math.max(0, 1 - Math.abs(h - 6) / 1.3, 1 - Math.abs(h - 18) / 1.3); g.imageSmoothingEnabled = false;
    if (sigue) { const a = ag.find(a => a.A.k === sigue); if (a) { const [x, y] = px(a.x + .5, a.y + .5, 20), k = quieto ? 1 : .07; cam[0] += (x - cam[0]) * k; cam[1] += (y - cam[1]) * k } }
    const Y = g.createLinearGradient(0, 0, 0, H), c1 = mez(mez('#4FA3E3', '#12163A', n), '#7A4B8C', alba * .5), c2 = mez(mez('#CBEAF7', '#2B3468', n), '#FFB27A', alba * .75); Y.addColorStop(0, c1); Y.addColorStop(1, c2); g.fillStyle = Y; g.fillRect(0, 0, W, H);
    if (n > .3) { for (let i = 0; i < 70; i++) { const x = (i * 7919 % 1000) / 1000 * W, y = (i * 104729 % 1000) / 1000 * H * .7, b = .4 + .6 * Math.abs(Math.sin(T / 900 + i)); g.fillStyle = `rgba(255,255,255,${n * b * .9})`; const s = (i % 7 ? 1 : 2) * dpr; g.fillRect(x | 0, y | 0, s, s) } g.fillStyle = `rgba(255,246,214,${n})`; g.beginPath(); g.arc(W * .84, H * .16, 15 * dpr, 0, 7); g.fill(); g.fillStyle = Y; g.beginPath(); g.arc(W * .84 - 6 * dpr, H * .16 - 4 * dpr, 13 * dpr, 0, 7); g.fill() }
    /* cordillera */
    const S = 3 * dpr; [[.44, .16, mez('#A9C6E2', '#3A4478', n), 1.7, 1], [.58, .11, mez('#7FA3C4', '#2A3262', n), 2.9, 0]].forEach(([b, al, c, f, nv]) => { for (let x = 0; x < W; x += S) { const t = x / W * 10 * f + b * 20 - cam[0] * .002, q = Math.abs((t % 2 + 2) % 2 - 1), y0 = H * b - H * al * (q * .8 + .25 * Math.abs(Math.sin(t * 2.3))), y = Math.floor(y0 / S) * S; g.fillStyle = c; g.fillRect(x, y, S, H - y); if (nv && q > .5) { g.fillStyle = mez('#FFFFFF', '#A9B4E6', n); g.fillRect(x, y, S, Math.floor((q - .5) * H * al * .7 / S) * S) } } });
    if (n < .9) for (let i = 0; i < 4; i++) { const x = ((i * .31 + T / 240000) % 1.2 - .1) * W, y = H * (.08 + i * .06); g.fillStyle = `rgba(255,255,255,${.75 * (1 - n)})`; g.fillRect(x, y, 60 * dpr, 9 * dpr); g.fillRect(x + 12 * dpr, y - 8 * dpr, 30 * dpr, 9 * dpr) }
    escena(n); const ox = Math.round(W / 2 - cam[0] * K), oy = Math.round(H / 2 - cam[1] * K); g.drawImage(capa, ox, oy, WW * K, WH * K);
    /* nieve */
    if (NAV() && !quieto) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 60; i++) { const v = .02 + (i % 5) * .007, x = ((i * 137.5 + T * .008 * (1 + i % 3) + Math.sin(T / 1300 + i) * 14) % (W / dpr)) * dpr, y = ((i * 61.7 + T * v) % (H / dpr)) * dpr, s = (i % 4 ? 2 : 3) * dpr; g.fillRect(x | 0, y | 0, s, s) } }
    /* etiquetas y globos, en alta resolución */
    const aP = (x, y, z) => { const [a, b] = px(x, y, z); return [ox + a * K, oy + b * K] }; const f = 12.5 * dpr;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const caja2 = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill() };
    for (const a of [...ag].sort((a, b) => a.x + a.y - b.x - b.y)) { const [x, y] = aP(a.x + .5, a.y + .5, 0); g.font = `700 ${11 * dpr}px system-ui,sans-serif`; const w = g.measureText(a.A.n).width + 12 * dpr; caja2(x - w / 2, y + 7 * dpr, w, 16 * dpr, 8 * dpr, a.A.col); g.fillStyle = '#fff'; g.fillText(a.A.n, x, y + 15.5 * dpr);
      const alto = y - ({ uku: 42, cen: 37, hue: 46 }[a.A.k]) * K;
      if (a.est === 'hace' && !(a.glo && a.glo.h > T)) { const p = Math.min(1, (T - a.t0) / a.dur), w = 46 * dpr; caja2(x - w / 2 - 2 * dpr, alto - 9 * dpr, w + 4 * dpr, 9 * dpr, 5 * dpr, '#1E1B2E'); caja2(x - w / 2, alto - 7 * dpr, Math.max(5 * dpr, w * p), 5 * dpr, 3 * dpr, '#FFC83D') }
      if (a.glo && a.glo.h > T) globo(g, x, alto, a.glo.t, a.glo.tipo, dpr, W, caja2) }
    globos = globos.filter(q => q.h > T); for (const q of globos) { const [x, y] = q.xy ? [ox + q.xy[0] * K, oy + q.xy[1] * K] : aP(...q.p); globo(g, x, y, q.t, '', dpr, W, caja2) } }
  function globo(g, x, y, t, tipo, dpr, W, cj) { g.font = `600 ${12.5 * dpr}px system-ui,sans-serif`; const mx = 190 * dpr, P = t.split(' '), L = ['']; for (const p of P) { const q = L[L.length - 1] + (L[L.length - 1] ? ' ' : '') + p; if (g.measureText(q).width > mx && L[L.length - 1]) L.push(p); else L[L.length - 1] = q }
    if (L.length > 3) { L.length = 3; L[2] += '…' } const w = Math.max(...L.map(l => g.measureText(l).width)) + 18 * dpr, h = L.length * 16 * dpr + 10 * dpr, X = Math.max(w / 2 + 4 * dpr, Math.min(W - w / 2 - 4 * dpr, x)), Y = Math.max(4 * dpr, y - h - 8 * dpr), c = tipo === 'mal' ? '#FFE3B0' : tipo === 'bien' ? '#D6F5E1' : '#fff';
    cj(X - w / 2 - dpr, Y - dpr, w + 2 * dpr, h + 2 * dpr, 10 * dpr, '#1E1B2E'); cj(X - w / 2, Y, w, h, 9 * dpr, c); g.fillStyle = c; g.beginPath(); g.moveTo(x - 5 * dpr, Y + h - dpr); g.lineTo(x + 5 * dpr, Y + h - dpr); g.lineTo(x, Y + h + 6 * dpr); g.fill(); g.fillStyle = '#1E1B2E'; L.forEach((l, i) => g.fillText(l, X, Y + 13.5 * dpr + i * 16 * dpr)) }
  function encuadra() { const r = cv.getBoundingClientRect(); if (!r.width) return; const k = Math.min(r.width / (WW - 6), r.height / (WH - 26)); esc = r.width < 560 ? Math.max(1, k * 1.1) : Math.max(1, Math.floor(k * 4) / 4); cam = [WW / 2, WH / 2 + 4]; libreCam = false; sigue = '' }

  function vuelta(t) { raf = 0; if (!nodo || !nodo.isConnected || document.hidden) { ult = 0; return } raf = requestAnimationFrame(vuelta); if (ult && t - ult < (quieto ? 400 : 30)) return; const dt = ult ? Math.min(100, t - ult) : 16; ult = t; T += quieto ? 400 : dt; mueve(dt); pinta(); if (T > prox) traer() }
  const arranca = () => { if (!raf && nodo && nodo.isConnected && !document.hidden) raf = requestAnimationFrame(vuelta) };

  async function traer(manual) { if (cargando || !op) return; cargando = true; prox = T + 3e5; if (manual) pintaLado(); let j = null; try { j = await op.leer() } catch (e) { } cargando = false;
    if (!j || j.error) { errRed = j && j.error === 'permiso' ? 'Esta cuenta no puede ver estos datos.' : 'No hay conexión con la hoja. Lo intento de nuevo en un momento.'; prox = T + 45e3; pintaLado(); return }
    errRed = ''; const ini = !P, hoy0 = hoy; P = j; hoy = (j.cajaTodo && j.cajaTodo.fecha) || new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); if (!dia || dia === hoy0) dia = hoy; ponCamiones(ini); empezar() }
  function ponCamiones(ini) { const n = Math.min(2, (P.rutas || []).filter(r => r.fecha === hoy && !r.cierre).length); if (!camiones.length) camiones = [{ y: 1, d: 0 }, { y: 4, d: 0 }]; camiones.forEach((c, i) => { c.fuera = i < n; if (ini && quieto) c.d = c.fuera ? 9 : 0 }) }

  /* ===== 5. Pantalla ===== */
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const CSS = `.mq{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:14px;align-items:stretch}.mq *{box-sizing:border-box}
.mq-v{position:relative;border-radius:18px;overflow:hidden;min-height:560px;height:calc(100vh - 190px);max-height:860px;background:#4FA3E3;box-shadow:0 10px 30px -14px #0007}.mq-v canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}.mq-v canvas:active{cursor:grabbing}
.mq-b{position:absolute;display:flex;gap:6px}.mq-b.a{left:12px;top:12px}.mq-b.z{right:12px;bottom:12px;flex-direction:column}
.mq-b button,.mq-l .mq-ac button{font:700 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:44px;min-width:44px;padding:0 14px;border:0;border-radius:12px;background:rgba(18,22,48,.78);color:#fff;cursor:pointer}.mq-b button[aria-pressed=true]{background:#FFC83D;color:#1B1206}.mq button:focus-visible{outline:3px solid #FFC83D;outline-offset:2px}.mq-b.z button{font-size:20px;padding:0}
.mq-l{display:flex;flex-direction:column;gap:10px;min-width:0}
.mq-r{background:var(--card);border-radius:16px;padding:14px 16px;color:var(--ink)}.mq-r b{font-size:20px;line-height:1.2;display:block}.mq-r p{margin:4px 0 0;color:var(--mut);font-size:14px;line-height:1.4}.mq-ac{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.mq-l .mq-ac button{background:var(--az);color:var(--on,#fff)}.mq-l .mq-ac button.s{background:var(--soft);color:var(--ink)}
.mq-g{background:var(--card);border-radius:16px;overflow:hidden;color:var(--ink)}.mq-g>button{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:68px;padding:8px 14px 8px 8px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.mq-g img{width:52px;height:52px;border-radius:12px;image-rendering:pixelated;object-fit:cover;object-position:50% 0}.mq-g strong{font-size:16px}.mq-g small{display:block;font-size:13px;color:var(--mut);line-height:1.35;margin-top:2px}
.mq-n{min-width:28px;height:28px;padding:0 8px;border-radius:99px;display:grid;place-items:center;font-weight:800;font-size:14px;background:#FFC83D;color:#1B1206}.mq-n.ok{background:var(--okb);color:var(--ok)}.mq-n.w{background:var(--soft);color:var(--mut);font-size:12.5px}
.mq-d{padding:0 14px 12px}.mq-d ul{list-style:none;margin:0;padding:0}.mq-d li{padding:9px 0 9px 24px;position:relative;font-size:14px;line-height:1.4;border-top:1px solid var(--line)}.mq-d li::before{content:'';position:absolute;left:4px;top:14px;width:10px;height:10px;border-radius:99px;background:var(--line)}.mq-d li.ok::before{background:#1E9E63}.mq-d li.av::before{background:#F28C28;border-radius:2px;rotate:45deg}.mq-d li.ya::before{background:#FFC83D}.mq-d li span{display:block;color:var(--mut);overflow-wrap:anywhere}.mq-d li b{font-weight:700}
.mq-t{background:var(--card);border-radius:16px;padding:12px 16px;color:var(--ink);font-size:13.5px;line-height:1.4}.mq-t h3{margin:0 0 6px;font-size:15px;text-transform:none;letter-spacing:0;color:var(--ink)}.mq-t div{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px;padding:4px 0}.mq-t time{color:var(--mut);font-variant-numeric:tabular-nums}
@media(max-width:1080px){.mq{grid-template-columns:minmax(0,1fr)}.mq-v{height:62vh;min-height:360px;max-height:640px}}
html:has(.mq) .cqx-esc{display:none}`;
  const retrato = {}; const cara = k => retrato[k] = retrato[k] || (() => { const [c, g] = lienzo(26, 26); g.fillStyle = AGENTES.find(a => a.k === k).col; g.globalAlpha = .28; g.fillRect(0, 0, 26, 26); g.globalAlpha = 1; g.drawImage(bicho(k, 0, 0, 'nada'), -5, { uku: 0, cen: -7, hue: 1 }[k]); return c.toDataURL() })();
  function pintaLado() { if (!nodo) return; const l = nodo.querySelector('.mq-l'), tot = ag.reduce((s, a) => s + avisos(a).length, 0), fin = P && ag.every(a => a.fin), foco = document.activeElement && l.contains(document.activeElement) ? document.activeElement.dataset.k : '';
    const dT = dia === hoy ? 'hoy' : 'ayer';
    l.innerHTML = `<div class="mq-r" aria-live="polite"><b>${errRed ? 'Sin datos por ahora' : !P ? 'Abriendo el depósito…' : fin ? (tot ? pl(tot, 'cosa por mirar', 'cosas por mirar') + ' de ' + dT : 'Todo en orden ' + dT) : 'Revisando el día de ' + dT + '…'}</b><p>${errRed ? E(errRed) : fin ? 'Tócalos para ver el detalle. Vuelven a revisar cada 5 minutos.' : 'Cada agente revisa sus datos y lleva su informe al tablero.'}</p><div class="mq-ac">${fin || errRed ? '<button data-k="rev">Revisar ahora</button>' : P ? '<button data-k="ya">Ver resultados ya</button>' : ''}</div></div>`
      + ag.map(a => { const n = avisos(a).length, on = abierto === a.A.k, p = a.A.pasos[a.paso]; return `<div class="mq-g"><button data-k="${a.A.k}" aria-expanded="${on}"><img alt="" src="${cara(a.A.k)}"><span><strong>${a.A.n}</strong> · ${a.A.rol}<small>${a.fin ? 'Informe entregado' : p && P ? E(p.t) : P && a.paso >= a.A.pasos.length ? 'Llevando su informe' : E(a.A.bio)}</small></span><span class="mq-n ${n ? '' : a.fin ? 'ok' : 'w'}">${n || (a.fin ? '✓' : `${Math.min(a.R.filter(Boolean).length, a.A.pasos.length)}/${a.A.pasos.length}`)}</span></button>${on ? `<div class="mq-d"><ul>${a.A.pasos.map((p, i) => { const r = a.R[i]; return !r ? `<li class="${i === a.paso ? 'ya' : ''}">${E(p.t)}</li>` : r.error ? `<li>${E(p.t)}<span>No se pudo revisar.</span></li>` : r.av.length ? r.av.slice(0, 8).map(v => `<li class="av"><b>${E(v.t)}</b><span>${E(v.d)}</span></li>`).join('') + (r.av.length > 8 ? `<li class="av">y ${r.av.length - 8} más</li>` : '') : `<li class="ok">${E(p.t)}<span>${E(r.ok)}</span></li>` }).join('')}</ul></div>` : ''}</div>` }).join('')
      + (notas.length ? `<div class="mq-t"><h3>Lo último</h3>${notas.slice(0, 6).map(x => `<div><time>${x.h}</time><span><b style="color:light-dark(${claro(x.c, -.25)},${claro(x.c, .4)})">${x.a}</b> ${E(x.t)}</span></div>`).join('')}</div>` : '');
    nodo.querySelectorAll('[data-dia]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.dia === 'hoy') === (dia === hoy || !dia)));
    if (foco) { const b = l.querySelector(`[data-k="${foco}"]`); b && b.focus({ preventScroll: true }) } }
  function elegir(k) { abierto = abierto === k ? '' : k; sigue = abierto; if (abierto) { libreCam = true; const a = ag.find(a => a.A.k === k); decir(a, a.fin ? (avisos(a).length ? 'Mira lo que encontré' : 'Por aquí, todo bien') : '¡Aquí, trabajando!') } else if (!sigue) encuadra(); pintaLado() }
  function toque(X, Y) { const r = cv.getBoundingClientRect(), x = (X - r.left - r.width / 2) / esc + cam[0], y = (Y - r.top - r.height / 2) / esc + cam[1];
    if (zorro && !zorro.susto) { const [a, b] = px(zorro.x, zorro.y); if (Math.abs(x - a) < 16 && y > b - 48 && y < b + 6) { zorro.susto = 1; zorro.p = [[16.8, 14.6]]; globos.push({ xy: [a, b - 44], t: zorro.lleva ? '¡Está bien, lo devuelvo!' : '¡Me descubriste!', h: T + 2600 }); return } }
    for (const a of [...ag].sort((a, b) => b.x + b.y - a.x - a.y)) { const [i, j] = px(a.x + .5, a.y + .5); if (Math.abs(x - i) < 14 && y > j - 42 && y < j + 8) return elegir(a.A.k) }
    camiones.forEach(c => { if (c.d > .5) return; const [i, j] = px(14, c.y + 1); if (Math.abs(x - i) < 34 && Math.abs(y - j + 8) < 24) globos.push({ xy: [i, j - 30], t: 'Este camión está en casa', h: T + 2600 }) });
    const [p, q] = px(6, 13); if (Math.abs(x - p) < 26 && y > q - 32 && y < q + 10 && P) { const n = suma(ventas(P, dia), v => v.cantidad); globos.push({ xy: [p, q - 34], t: n ? `Vacíos del día. Vendimos ${pl(n, 'balón', 'balones')} en el depósito.` : 'Aquí se apilan los vacíos del día.', h: T + 3400 }); return }
    const [t, u] = px(8.5, 6.2, 22); if (Math.abs(x - t) < 26 && Math.abs(y - u) < 22) { const n = ag.reduce((s, a) => s + avisos(a).length, 0); globos.push({ xy: [t, u - 20], t: n ? `${pl(n, 'nota', 'notas')} en el tablero` : 'Tablero limpio', h: T + 2600 }); return }
    for (const o of [...OBJ].sort((a, b) => b.z - a.z)) if (o.toca && x >= o.sx && x <= o.sx + o.c.width && y >= o.sy && y <= o.sy + o.c.height) { const d = o.c.getContext('2d').getImageData(Math.floor(x - o.sx), Math.floor(y - o.sy), 1, 1).data; if (d[3]) { globos = [{ xy: [o.sx + o.c.width / 2, o.sy], t: o.toca, h: T + 3000 }]; return } } }
  function acercar(k, X, Y) { const r = cv.getBoundingClientRect(), x = X == null ? 0 : X - r.left - r.width / 2, y = Y == null ? 0 : Y - r.top - r.height / 2, e = Math.max(.7, Math.min(5, esc * k)); cam[0] += x / esc - x / e; cam[1] += y / esc - y / e; esc = e; libreCam = true }

  function crear() { nodo = document.createElement('div'); nodo.innerHTML = `<style>${CSS}</style><div class="mq"><div class="mq-v"><canvas role="img" aria-label="Depósito de Coquito visto en diagonal, con los tres agentes trabajando"></canvas><div class="mq-b a"><button data-dia="hoy" aria-pressed="true">Hoy</button><button data-dia="ayer" aria-pressed="false">Ayer</button></div><div class="mq-b z"><button data-z="+" aria-label="Acercar">+</button><button data-z="-" aria-label="Alejar">−</button><button data-z="0" aria-label="Ver todo"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" style="display:block;margin:auto"><path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4"/></svg></button></div></div><div class="mq-l"></div></div>`;
    cv = nodo.querySelector('canvas'); cx = cv.getContext('2d');[capa, cq] = lienzo(WW, WH);[luz, lq] = lienzo(WW, WH); quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; construir(); nacer(); sale = 5e4;
    nodo.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (k === 'rev') { P && !errRed ? traer(true) : traer(true); return } if (k === 'ya') return terminarYa(); if (k) return elegir(k); if (b.dataset.z) return b.dataset.z === '0' ? (abierto = '', encuadra(), pintaLado()) : (sigue = '', acercar(b.dataset.z === '+' ? 1.3 : 1 / 1.3)); if (b.dataset.dia && P) { dia = b.dataset.dia === 'hoy' ? hoy : otroDia(hoy, -1); empezar() } });
    const D = new Map(); let mov = 0, dist = 0; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); mov = D.size > 1 ? 99 : 0; dist = 0 });
    cv.addEventListener('pointermove', e => { const a = D.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY]; D.set(e.pointerId, n); if (D.size === 2) { const [p, q] = [...D.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist) acercar(d / dist, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); dist = d; sigue = ''; return } mov += Math.abs(n[0] - a[0]) + Math.abs(n[1] - a[1]); if (mov > 6) { cam[0] -= (n[0] - a[0]) / esc; cam[1] -= (n[1] - a[1]) / esc; cam[0] = Math.max(0, Math.min(WW, cam[0])); cam[1] = Math.max(0, Math.min(WH, cam[1])); libreCam = true; sigue = '' } });
    const fin = e => { if (D.delete(e.pointerId) && e.type === 'pointerup' && mov <= 6) toque(e.clientX, e.clientY); dist = 0 }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); acercar(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY) }, { passive: false });
    document.addEventListener('visibilitychange', arranca) }

  return {
    /* host: dónde va · o.leer(): promesa con los datos del panel · o.hora: hora fija (solo pruebas) */
    montar(host, o) { op = o; if (!nodo) crear(); host.appendChild(nodo); pintaLado(); arranca() },
    /* al salir de la cuenta no queda ningún dato en memoria */
    olvidar() { P = null; dia = hoy = ''; notas = []; abierto = ''; prox = 0; ag.forEach(a => { a.R = []; a.fin = false; a.paso = -1 }); if (nodo) nodo.remove() },
    revisar, AGENTES, _ver: () => ({ ag, T, P, zorro, camiones }), _zorro: () => { sale = 0 }
  };
})();
