/* Mundo Coquito: siete agentes revisan los datos del día y se les ve trabajar en un depósito isométrico.
   - Solo leen. No cambian ventas, dinero ni rutas.
   - Trabajan con reglas fijas (AGENTES[..].pasos): cada paso hace de verdad su revisión al terminar la animación.
   - No reciben nada de «Mi negocio» de los distribuidores.
   - Nunca escribir aquí nombres de personas: el repositorio es público. */
/* del 26 de diciembre al 6 de enero, Año Nuevo */
window.CQAnio = (() => { const d = new Date(Date.now() - 5 * 36e5), m = d.getUTCMonth(), x = d.getUTCDate(); return m === 11 && x >= 26 ? d.getUTCFullYear() + 1 : m === 0 && x <= 6 ? d.getUTCFullYear() : 0 })();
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

  /* compras de tiendas y distribuidores, juntas por DNI (depósito y rutas) */
  const compras = (P, f) => { const M = {}, C = P.clientes || {}; let ini = f;
    for (const v of P.ventas || []) { if (v.estado === 'ANULADA' || !v.dni || !(v.cantidad > 0) || v.fecha > f) continue; if (v.fecha < ini) ini = v.fecha; const c = C[v.dni]; if (!c || !/tienda|distribuidor/.test(c.clase)) continue; (M[v.dni] = M[v.dni] || { n: c.nombre || v.dni, V: [] }).V.push(v) }
    const d = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), L = Object.values(M).map(x => { const D = [...new Set(x.V.map(v => v.fecha))].sort(); return { ...x, D, bal: suma(x.V, v => v.cantidad), cada: D.length > 1 ? d(D[0], D[D.length - 1]) / (D.length - 1) : 0, hace: d(D[D.length - 1], f) } });
    return { L, dias: d(ini, f) + 1 } };
  const pocos = (c, n = 14) => `Hay ${pl(c.dias, 'día', 'días')} de ventas guardadas. Con ${n} ya puedo comparar`;
  /* datos que solo recibe el dueño: _d (seguridad) y _c (compras, si abrió esa sección con su código) */
  const conD = (P, f) => P._d ? f(P._d) : { ok: 'No tengo esos datos aquí', av: [] }, conC = (P, f) => P._c ? P._c.hay ? f(P._c) : bien('Todavía no hay cargas anotadas') : bien('Abre «Compras y costos» con tu código y luego toca Revisar ahora');
  const entradas = (D, f) => { const g = f.split('-').reverse().join('/'); return (D.accesos || []).filter(a => String(a.fecha).startsWith(f) || String(a.fecha).startsWith(g)) };
  const dia_ = (P, f) => { const V = ventas(P, f), R = (P.rendRec || []).filter(x => x.fecha === f), dt = suma(V, v => v.total), rt = suma(R, x => x.total); return { dt, rt, t: c2(dt + rt), b: suma(V, v => v.cantidad) + suma(R, x => x.vendidos || x.bal) } };

  const AGENTES = [
    { k: 'uku', ini: 'mesaD', alto: 70, n: 'Ukuku', rol: 'Depósito', bio: 'Gasista del depósito. Carga balones y revisa cada venta.', col: '#7A33C4',
      pasos: [
        { t: 'Contar lo vendido', ir: 'cua', en: 'estante', f: (P, f) => { const V = ventas(P, f); return bien(V.length ? `${pl(cuentas(V), 'venta', 'ventas')}, ${pl(suma(V, v => v.cantidad), 'balón', 'balones')}, ${sol(suma(V, v => v.total))}` : 'Todavía no hay ventas en el depósito') } },
        { t: 'Buscar ventas repetidas', ir: 'dep', en: 'mesaD', f: (P, f) => {
          const V = ventas(P, f).filter(v => v.cantidad > 0 && (v.dni || v.cliente)).sort((a, b) => min(a.hora) - min(b.hora)), av = [], ya = new Set();
          V.forEach((a, i) => { for (let j = i + 1; j < V.length; j++) { const b = V[j]; if (min(b.hora) - min(a.hora) > 10) break; if (ya.has(b.id)) continue;
            if ((a.dni || limpio(a.cliente)) === (b.dni || limpio(b.cliente)) && (a.unidad || '') === (b.unidad || '') && a.balon === b.balon && a.cantidad === b.cantidad && a.total === b.total) { ya.add(b.id); av.push({ t: 'Dos ventas iguales', d: `${quien(a)}: ${nf(a.cantidad)} de ${a.balon} por ${sol(a.total)}, a las ${a.hora} y a las ${b.hora}. Si es una sola, anula la otra.` }) } } });
          return aviso(av, 'Ninguna venta repetida') } },
        { t: 'Comparar los precios', ir: 'dep', en: 'balanza', f: (P, f) => {
          const av = [], T = (P.deposito || []).filter(v => v.estado !== 'ANULADA' && v.cantidad > 0 && v.precio > 0);
          const comun = L => { const m = {}; let k = 0; L.forEach(v => { m[v.precio] = (m[v.precio] || 0) + 1; if (m[v.precio] > (m[k] || 0)) k = v.precio }); return +k };
          for (const v of T.filter(v => v.fecha === f)) {
            const suyas = v.dni ? T.filter(x => x.dni === v.dni && x.balon === v.balon && x.fecha < f) : [], grupo = T.filter(x => x.tipo === v.tipo && x.balon === v.balon && x.id !== v.id);
            const L = suyas.length >= 3 ? suyas : v.tipo !== 'Distribuidor' && grupo.length >= 5 ? grupo : null; if (!L) continue;
            const p = comun(L), dif = Math.abs(v.precio - p);
            if (dif >= Math.max(3, p * .06)) av.push({ t: 'Precio fuera de lo normal', d: `${quien(v)}, ${v.hora}: ${v.balon} a ${sol(v.precio)}. Lo común es ${sol(p)}.` }) }
          return aviso(av, 'Los precios son los de siempre') } },
        { t: 'Mirar los Yape', ir: 'dep', en: 'mesaD', f: (P, f) => {
          const M = new Map(); for (const v of ventas(P, f).filter(v => v.tipo === 'Distribuidor')) { const k = quien(v), m = M.get(k) || { y: 0, ef: 0 }; m.y += (+v.yape || 0) + (+v.banco || 0); m.ef += +v.efectivo || 0; M.set(k, m) }
          const av = [...M].filter(([, m]) => m.y <= 0 && m.ef > 0).map(([k, m]) => ({ t: 'Pagó todo en efectivo', d: `${k}: ${sol(m.ef)} sin Yape ni banco. Confirma que fue así.` }));
          return aviso(av, M.size ? 'Todos los distribuidores tienen su Yape o banco' : 'Hoy no hay ventas a distribuidores') } },
        { t: 'Ver los pedidos', ir: 'ped', en: 'puerta', f: P => { const L = (P.pedidos || []).filter(p => p.estado === 'pendiente'); return aviso(L.length ? [{ t: pl(L.length, 'pedido por atender', 'pedidos por atender'), d: L.slice(0, 5).map(p => `${p.cliente} (${fd(p.fecha)})`).join(', ') + (L.length > 5 ? ' y más.' : '.') }] : [], 'Ningún pedido esperando') } }
      ], ocio: [['fogata', 'Un matecito y sigo'], ['pila', 'Estos vacíos, bien ordenados'], ['vitrina', 'Los de 5, 10 y 45, en orden'], ['arbol', 'Falta una estrella más'], ['estante', 'Todo en su sitio']] },

    { k: 'cen', ini: 'mesaC', alto: 67, n: 'Centavo', rol: 'Caja', bio: 'La contadora. No se le escapa ni una moneda.', col: '#12805C',
      pasos: [
        { t: 'Contar el efectivo', ir: 'cua', en: 'cajaF', f: (P, f) => { const e = suma(ventas(P, f), v => v.efectivo), r = suma((P.rendRec || []).filter(x => x.fecha === f), x => x.paraCaja), g = suma(gastos(P, f), x => x.monto); return bien(`Ventas ${sol(e)}${r ? ', rutas ' + sol(r) : ''}, gastos ${sol(g)}`) } },
        { t: 'Buscar pagos a Llamagas mal puestos', ir: 'gas', en: 'archivo', f: (P, f) => aviso(gastos(P, f).filter(g => /llama ?gas/.test(limpio(g.nota + ' ' + g.tipo))).map(g => ({ t: 'Pago a Llamagas puesto como gasto', d: `${sol(g.monto)}, ${g.hora}. Es pago al proveedor: va en Depósito → Pago a Llamagas.` })), 'Ningún pago a Llamagas entre los gastos') },
        { t: 'Buscar gastos repetidos', ir: 'gas', en: 'mesaC', f: (P, f) => { const m = {}; gastos(P, f).forEach(g => { const k = limpio(g.tipo + '|' + g.nota) + '|' + g.monto + '|' + g.rutaId; (m[k] = m[k] || []).push(g) }); return aviso(Object.values(m).filter(L => L.length > 1).map(L => ({ t: 'Gasto anotado ' + L.length + ' veces', d: `${L[0].nota || L[0].tipo}, ${sol(L[0].monto)}: ${L.map(g => g.hora).join(' y ')}.` })), 'Ningún gasto repetido') } },
        { t: 'Mirar el cuadre de caja', ir: 'cua', en: 'cajaF', f: (P, f, hoy) => {
          const N = { DEP: 'Depósito', REN: 'Rutas' }, av = [], C = (P.cajaMovs || []).filter(m => m.tipo === 'cierre' && m.fecha <= f && m.fecha >= otroDia(f, -2));
          C.forEach(m => { const d = c2(m.monto - m.debe); if (Math.abs(d) >= .5) av.push({ t: `${d > 0 ? 'Sobró' : 'Faltó'} dinero el ${fd(m.fecha)}`, d: `${N[m.de] || m.de}: contaron ${sol(m.monto)} y debía haber ${sol(m.debe)}. Diferencia ${sol(d)}.` }) });
          const a = f === hoy ? otroDia(f, -1) : f; if (ventas(P, a).length && !(P.cajaMovs || []).some(m => m.tipo === 'cierre' && m.fecha === a)) av.push({ t: `La caja del ${fd(a)} no se cuadró`, d: 'Hubo ventas y nadie guardó lo contado. Se hace en Oficina → Cuadro del día.' });
          return aviso(av, C.length ? 'Lo contado coincide' : 'Todavía no hay cuadres guardados') } }
      ], ocio: [['fogata', 'Uno, dos, tres… ya perdí la cuenta'], ['plantaC', 'Bebe agüita, plantita'], ['arbol', '¿Hay algo para mí?'], ['maquina', '¿Quién se llevó las galletas?'], ['cajaF', 'Otra vuelta de llave, por si acaso']] },

    { k: 'hue', ini: 'radio', alto: 74, n: 'Huella', rol: 'Rutas', bio: 'Repartidora viajera. Conoce todos los caminos de Espinar.', col: '#C25A00',
      pasos: [
        { t: 'Ver quién está en la calle', ir: 'viv', en: 'mapa', f: (P, f) => { const L = (P.rutas || []).filter(r => r.fecha === f), a = L.filter(r => !r.cierre); return bien(!L.length ? 'No salió ninguna ruta' : a.length ? `En la calle: ${a.map(r => r.ruta).join(', ')}` : `${pl(L.length, 'ruta, ya cerrada', 'rutas, ya cerradas')}`) } },
        { t: 'Buscar rutas sin cerrar', ir: 'viv', en: 'radio', f: (P, f) => aviso((P.rutas || []).filter(r => !r.cierre && r.fecha < f && r.fecha >= otroDia(f, -10) && !(P.deposito || []).some(v => v.fecha === r.fecha && String(v.id).startsWith('rd-') && v.cliente === r.repartidor && v.estado !== 'ANULADA')).map(r => ({ t: `Ruta sin cerrar del ${fd(r.fecha)}`, d: `${r.ruta}, ${r.repartidor}.` })), 'Ninguna ruta vieja quedó abierta') },
        { t: 'Buscar reportes en borrador', ir: 'ren', en: 'radio', f: P => { const n = +P.rendAbiertas || 0; return aviso(n ? [{ t: pl(n, 'reporte de unidad en borrador', 'reportes de unidades en borrador'), d: 'Falta terminarlo en Rendir cuenta: mientras tanto no suma en Depósito.' }] : [], 'Todos los reportes de unidades están listos') } },
        { t: 'Revisar quién nos debe', ir: 'deb', en: 'patio', f: P => { const L = (P.porCobrar || []).filter(x => x.saldo > .004); return aviso(L.length ? [{ t: pl(L.length, 'deuda de clientes por cobrar', 'deudas de clientes por cobrar'), d: `Suman ${sol(suma(L, x => x.saldo))}: ${L.slice(0, 4).map(x => x.cliente).join(', ')}${L.length > 4 ? ' y más' : ''}.` }] : [], 'Nadie debe nada') } },
        { t: 'Ver los balones por entregar', ir: 'deu', en: 'patio', f: P => { const L = (P.pendientes || []).filter(x => x.estado === 'abierto' && x.entregar > (x.entregado || 0)), n = suma(L, x => x.entregar - (x.entregado || 0)); return aviso(L.length ? [{ t: pl(n, 'balón por entregar', 'balones por entregar'), d: L.slice(0, 5).map(x => `${x.cliente} (${nf(x.entregar - (x.entregado || 0))})`).join(', ') + (L.length > 5 ? ' y más.' : '.') }] : [], 'No se debe ningún balón') } }
      ], ocio: [['fogata', 'Qué rico calorcito'], ['mesita', 'Un juguito antes de salir'], ['patio', '¿Ya se oye el camión?'], ['arbol', 'Esas luces se ven desde la ruta']] },

    { k: 'cha', ini: 'mostrador', alto: 70, n: 'Chaski', rol: 'Clientes', bio: 'Mensajero de poncho rojo. Sabe quién compra y quién dejó de venir.', col: '#C2264A',
      pasos: [
        { t: 'Ver quién dejó de comprar', ir: 'dis', en: 'mostrador', f: (P, f) => { const c = compras(P, f); if (c.dias < 14) return bien(pocos(c));
          return aviso(c.L.filter(x => x.D.length >= 3 && x.hace > Math.max(7, x.cada * 2.5) && x.hace <= 60).sort((a, b) => b.bal - a.bal).slice(0, 12).map(x => ({ t: `${x.n} no compra hace ${x.hace} días`, d: `Antes compraba cada ${pl(Math.max(1, Math.round(x.cada)), 'día', 'días')}. La última vez fue el ${fd(x.D[x.D.length - 1])}. Vale la pena llamarle.` })), 'Todos los clientes frecuentes siguen comprando') } },
        { t: 'Ver quién compra menos', ir: 'dis', en: 'plaza', f: (P, f) => { const c = compras(P, f); if (c.dias < 28) return bien(pocos(c, 28)); const a = otroDia(f, -13), b = otroDia(f, -27);
          return aviso(c.L.map(x => ({ x, h: suma(x.V.filter(v => v.fecha >= a), v => v.cantidad), p: suma(x.V.filter(v => v.fecha >= b && v.fecha < a), v => v.cantidad) })).filter(o => o.p >= 10 && o.h > 0 && o.h <= o.p * .6).sort((a, b) => (b.p - b.h) - (a.p - a.h)).slice(0, 10).map(o => ({ t: `${o.x.n} bajó sus compras`, d: `${nf(o.h)} balones en las últimas dos semanas; en las dos anteriores fueron ${nf(o.p)}.` })), 'Nadie bajó mucho sus compras') } },
        { t: 'Ver quién compra más', ir: 'dis', en: 'vitrina', f: (P, f) => { const c = compras(P, f), a = otroDia(f, -6), T = c.L.map(x => [x.n, suma(x.V.filter(v => v.fecha >= a), v => v.cantidad)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3); return bien(T.length ? 'En 7 días: ' + T.map(x => `${x[0]} (${nf(x[1])})`).join(', ') : 'Sin compras de tiendas ni distribuidores en 7 días') } },
        { t: 'Contar los clientes de hoy', ir: 'cli', en: 'mostrador', f: (P, f) => { const c = compras(P, f), n = c.L.filter(x => x.V.some(v => v.fecha === f)).length; return bien(n ? pl(n, 'tienda o distribuidor compró', 'tiendas y distribuidores compraron') : 'Todavía no compra ninguna tienda ni distribuidor') } }
      ], ocio: [['mostrador', '¡Pase, casera! ¿Qué va a llevar?'], ['plaza', 'De chasqui a chasqui, la noticia vuela'], ['mesita', 'Un descansito y sigo corriendo'], ['arbol', CQAnio ? '¿Quién pide gas en Año Nuevo? ¡Todos!' : '¿Quién pide gas en Navidad? ¡Todos!']] },

    { k: 'tue', ini: 'taller', alto: 82, n: 'Tuerca', rol: 'Vehículos', bio: 'La mecánica. Cuida los papeles y los arreglos de cada carro.', col: '#12616E',
      pasos: [
        { t: 'Revisar SOAT y papeles', ir: 'veh', en: 'taller', f: (P, f, hoy) => { const L = P.vehiculos || []; return aviso(window.CQAgentes ? CQAgentes.papeles(L, hoy) : [], L.length ? 'Todos los papeles están al día' : 'No hay vehículos anotados') } },
        { t: 'Ver qué falta arreglar', ir: 'veh', en: 'muelle', f: P => aviso(window.CQAgentes ? CQAgentes.arreglos(P.vehiculos || []) : [], 'Ningún carro tiene arreglos anotados') }
      ], ocio: [['taller', 'Este motor canta bonito'], ['muelle', '¿Quién dejó la llave del 12?'], ['fogata', 'Manos frías, motor caliente'], ['patio', 'Llantas infladas, corazón contento']] },

    { k: 'qor', ini: 'mesaQ', alto: 68, solo: 1, n: 'Qori', rol: 'Compras', bio: 'Jefa de planta. Vigila la deuda con Llamagas y la meta del mes.', col: '#8A5A00',
      pasos: [
        { t: 'Mirar la deuda con Llamagas', en: 'mesaQ', f: P => conC(P, c => aviso(c.linea && c.deuda > c.linea * .9 ? [{ t: c.deuda > c.linea ? 'Pasaste la línea de crédito' : 'Queda poca línea de crédito', d: `Debes ${sol(c.deuda)} y la línea es ${sol(c.linea)}.` }] : [], c.deuda ? `Deuda ${sol(c.deuda)}` + (c.linea ? `, disponible ${sol(c2(c.linea - c.deuda))}` : '') : 'No hay deuda anotada')) },
        { t: 'Ver qué pagos vencen', en: 'tanque', f: (P, f, hoy) => conC(P, c => aviso(c.pend.filter(x => x.vence && x.vence <= otroDia(hoy, 5)).map(x => ({ t: x.vence < hoy ? `Pago vencido el ${fd(x.vence)}` : x.vence === hoy ? 'Un pago vence hoy' : `Un pago vence el ${fd(x.vence)}`, d: `Carga N° ${x.num || '-'}: faltan ${sol(x.falta)}.` })), c.pend.length ? `${pl(c.pend.length, 'carga por pagar', 'cargas por pagar')}, ninguna vence en 5 días` : 'Todas las cargas están pagadas')) },
        { t: 'Calcular la meta del mes', en: 'mesaQ', f: (P, f, hoy) => conC(P, c => { if (!c.meta) return bien('Todavía no hay una meta puesta'); const [y, m, d] = hoy.split('-').map(Number), q = new Date(y, m, 0).getDate() - d; return aviso(c.falta && q <= 10 ? [{ t: `Faltan ${nf(Math.ceil(c.falta))} balones para la meta`, d: `Van ${nf(Math.round(c.eq))} de ${nf(c.meta)} y ${q ? `quedan ${pl(q, 'día', 'días')}` : 'hoy termina el mes'}. Si llegas, la bonificación es ${sol(c.bonSi)}.` }] : [], c.falta ? `Van ${nf(Math.round(c.eq))} de ${nf(c.meta)} balones` : `¡Meta cumplida! ${nf(Math.round(c.eq))} balones`) }) },
        { t: 'Comparar precios de compra', en: 'paletas', f: (P, f, hoy) => conC(P, c => aviso(c.cambios.filter(x => x.fecha >= otroDia(hoy, -7)).map(x => ({ t: `${x.a > x.de ? 'Subió' : 'Bajó'} el balón de ${x.t} kg`, d: `Llamagas lo cobraba a ${sol(x.de)} y desde el ${fd(x.fecha)} a ${sol(x.a)}. Revisa tu precio de venta.` })), 'Llamagas no cambió sus precios esta semana')) }
      ], ocio: [['tanque', 'Presión normal, todo tranquilo'], ['paletas', 'Estos salen mañana temprano'], ['muelle', '¿Ya llega el camión de Llamagas?'], ['valvula', 'Una vueltita y listo']] },

    { k: 'pum', ini: 'garita', alto: 70, solo: 1, n: 'Puma', rol: 'Seguridad', bio: 'Vigilante de la garita. Mira quién entra y quién no debería.', col: '#3D4566',
      pasos: [
        { t: 'Revisar contraseñas equivocadas', en: 'garita', f: (P, f) => conD(P, D => { const m = {}; entradas(D, f).filter(a => /incorrect|equivocad/i.test(a.resultado)).forEach(a => { const k = a.nombre || 'DNI ' + a.dni; m[k] = (m[k] || 0) + 1 }); return aviso(Object.entries(m).filter(x => x[1] >= 3).map(([k, n]) => ({ t: `${n} intentos equivocados`, d: `${k}. Puede ser un olvido; pregúntale si fue esa persona.` })), Object.keys(m).length ? 'Hubo algún error al entrar, nada raro' : 'Nadie se equivocó de contraseña') }) },
        { t: 'Mirar equipos nuevos', en: 'porton', f: P => conD(P, D => aviso((D.equipos || []).filter(e => e.estado === 'pendiente').map(e => ({ t: 'Un equipo pide permiso', d: `${e.nombre || 'Equipo sin nombre'}, pedido el ${fd(String(e.pedido || '').slice(0, 10))}. Se aprueba en Equipos aprobados.` })), 'Ningún equipo nuevo esperando')) },
        { t: 'Ver cuentas por aprobar', en: 'garita', f: P => conD(P, D => { const L = (D.usuarios || []).filter(u => u.estado === 'pendiente'); return aviso(L.length ? [{ t: pl(L.length, 'cuenta por aprobar', 'cuentas por aprobar'), d: L.slice(0, 5).map(u => u.nombre).join(', ') + '. Están en Solicitudes.' }] : [], 'Ninguna cuenta esperando') }) },
        { t: 'Revisar las anulaciones', en: 'ronda', f: (P, f) => conD(P, D => { const L = (D.anulaciones || []).filter(a => a.fecha === f), m = {}; L.forEach(a => m[a.quien] = (m[a.quien] || 0) + 1); return aviso(Object.entries(m).filter(x => x[1] >= 5).map(([k, n]) => ({ t: `${n} anulaciones en un día`, d: `${k}. Los motivos están en Anulaciones y motivos.` })), L.length ? pl(L.length, 'anulación, con su motivo', 'anulaciones, con su motivo') : 'Nadie anuló nada') }) },
        { t: 'Buscar entradas de madrugada', en: 'porton', f: (P, f) => conD(P, D => { const L = entradas(D, f).filter(a => /^(entró|ingres)/i.test(a.resultado) && +(String(a.fecha).match(/(\d{1,2}):\d\d/) || [0, 9])[1] < 5); return aviso(L.length ? [{ t: pl(L.length, 'entrada de madrugada', 'entradas de madrugada'), d: [...new Set(L.map(a => `${a.nombre} (${(String(a.fecha).match(/\d{1,2}:\d\d/) || [''])[0]})`))].slice(0, 5).join(', ') + '.' }] : [], 'Nadie entró de madrugada') }) }
      ], ocio: [['porton', 'Alto ahí… ah, eres tú, pasa'], ['ronda', 'Una ronda más y todo tranquilo'], ['muelle', 'Camión revisado'], ['garita', 'Desde aquí se ve todo']] },

    { k: 'kun', ini: 'dirMesa', alto: 68, solo: 1, n: 'Kuntur', rol: 'Dirección', bio: 'El jefe del sombrero. Junta lo de todos y te cuenta el día.', col: '#33345A',
      pasos: [
        { t: 'Sumar todo lo vendido', en: 'dirMesa', f: (P, f) => { const x = dia_(P, f); return bien(x.b || x.t ? `${pl(x.b, 'balón', 'balones')} por ${sol(x.t)}: depósito ${sol(x.dt)} y rutas ${sol(x.rt)}` : 'Todavía no hay ventas') } },
        { t: 'Comparar con el día anterior', en: 'globo', f: (P, f, hoy) => { const a = dia_(P, f), b = dia_(P, otroDia(f, -1)); if (!b.b) return bien('Del día anterior no hay ventas para comparar'); const d = a.b - b.b; return bien(f === hoy ? `Ayer cerró en ${nf(b.b)} balones; hoy vamos ${nf(a.b)}` : `${nf(Math.abs(d))} balones ${d >= 0 ? 'más' : 'menos'} que el día anterior`) } },
        { t: 'Ver si el día cuadró', en: 'dirMesa', f: (P, f) => { const C = (P.cajaMovs || []).filter(m => m.tipo === 'cierre' && m.fecha === f); if (!C.length) return bien('Todavía no se guarda el cuadre'); const d = suma(C, m => m.monto - m.debe); return bien(Math.abs(d) < .5 ? 'La caja cuadró' : `La caja ${d > 0 ? 'tiene de más' : 'tiene de menos'} ${sol(Math.abs(d))}`) } },
        { t: 'Juntar los avisos de todos', en: 'globo', f: (P, f, hoy) => { const L = AGENTES.filter(a => a.k !== 'kun').map(a => [a.n, a.pasos.reduce((s, p) => { try { return s + p.f(P, f, hoy).av.length } catch (e) { return s } }, 0)]).filter(x => x[1]); return bien(L.length ? L.map(x => `${x[0]}: ${x[1]}`).join(', ') : 'Ningún agente tiene avisos') } }
      ], ocio: [['dirMesa', 'Buen trabajo, equipo'], ['globo', 'Desde arriba se ve mejor'], ['azulejo', 'Hoy va a ser un buen día'], ['vitrina', 'Que nunca falte stock']] }
  ];
  /* todo de una vez, sin animación (para pruebas y para «Terminar ya») */
  const revisar = (P, f, hoy) => AGENTES.map(a => a.pasos.map(p => { try { return p.f(P, f, hoy) } catch (e) { return { error: 1, av: [] } } }));

  /* ===== 2. La maqueta =====
     Se modeló en 3D (Blender) y se pasó a pixel art. En la carpeta mundo/: dia.webp y noche.webp (el lugar), clave.png (qué tan adelante está
     cada píxel, para que los muebles tapen a quien pasa por detrás), gente.webp (personajes), camion.webp, moto.webp y balon.webp.
     1 casilla = TW×TH píxeles; las medidas salen de los mismos números con los que se dibujó la maqueta. */
  const DP = 730 / 1096, TW = 32 * DP, TH = 16 * DP, ZP = 32 * Math.SQRT2 * Math.sqrt(3) / 2 * DP, GX = 23, GY = 19, OX = 774 * DP, OY = 300 * DP, WW = 1260, WH = 743, CW = 76, CH = 92, PIEX = 38, PIEY = 80;
  const lienzo = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', o); g.imageSmoothingEnabled = false; return [c, g] };
  const px = (x, y, z = 0) => [OX + (x - y) * TW, OY + (x + y) * TH - z * ZP];
  const NAV = () => { const d = new Date(Date.now() - 5 * 36e5), m = d.getUTCMonth(), x = d.getUTCDate(); return m === 11 || (m === 0 && x <= 6) };
  const IMG = {}; let clave = null, lista = false;
  const RUTA = (() => { try { return document.currentScript && document.currentScript.src ? new URL('mundo/', document.currentScript.src).href : 'mundo/' } catch (e) { return 'mundo/' } })();
  const VER = '5';
  function cargarDibujos() { const A = { dia: 'dia.webp', noche: 'noche.webp', clave: 'clave.png', gente: 'gente.webp', camion: 'camion.webp', balon: 'balon.webp', moto: 'moto.webp' }, dir = window.CQMundoArte;
    return Promise.all(Object.entries(A).map(([k, f]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok() }; i.onerror = no; i.src = dir ? dir[k] : RUTA + f + '?v=' + VER }))).then(() => {
      const [, g] = lienzo(WW, WH, { willReadFrequently: true }); g.drawImage(IMG.clave, 0, 0); const d = g.getImageData(0, 0, WW, WH).data; clave = new Float32Array(WW * WH); for (let i = 0; i < clave.length; i++) clave[i] = d[i * 4] / 255 * 48 - 1; lista = true }) }

  /* ===== 3. El lugar ===== */
  const SITIOS = { // x, y donde se para · hacia dónde mira (dx, dy)
    estante: [1, 8, -1, 0], mesaD: [3, 7, 0, 1], balanza: [4, 10, 0, -1], puerta: [6, 10, 1, 0], pila: [6, 15, 0, 1], vitrina: [4, 13, 0, -1],
    cajaF: [1, 1, -1, 0], mesaC: [3, 1, 0, 1], archivo: [4, 1, 0, -1], plantaC: [1, 4, 0, 1], maquina: [12, 13, -1, 0],
    mapa: [8, 1, 0, -1], radio: [9, 1, 0, 1], patio: [11, 6, 1, 0], mesita: [13, 12, 0, 1],
    tab0: [7, 7, 0, -1], tab1: [8, 7, 0, -1], tab2: [9, 7, 0, -1], tab3: [7, 8, 0, -1], tab4: [8, 8, 0, -1], tab5: [9, 8, 0, -1], tab6: [10, 7, 0, -1], tab7: [10, 8, 0, -1], taller: [18, 5, -1, 0],
    mostrador: [2, 17, 0, 1], plaza: [5, 17, -1, 0], dirMesa: [12, 16, 0, 1], globo: [10, 16, -1, 0], azulejo: [14, 17, 0, 1], mesaQ: [20, 15, 0, 1], tanque: [19, 14, 0, -1], valvula: [17, 13, 0, -1], paletas: [20, 14, 1, 0], muelle: [18, 8, 0, -1], garita: [19, 9, 1, 0], porton: [22, 9, 0, -1], ronda: [7, 15, 0, 1], fogata: [10, 10, 1, 0], fogata2: [11, 11, 0, -1], fogata3: [12, 10, -1, 0], arbol: [12, 11, 1, 0],
    /* casa de descanso. Los asientos llevan además: cuánto se corre del centro (x, y), si se sienta y cuánto se adelanta al mueble */
    cafe: [16, -9, 0, -1], cocina: [17, -9, 0, -1], sofa1: [15, -7, 1, 0, -.22, 0, 1, .95], sofa2: [15, -6, 1, 0, -.22, .05, 1, .95], sofa3: [15, -5, 1, 0, -.22, .1, 1, .95],
    mesaN1: [18, -9, 0, 1, .5, .4, 1, .3], mesaN2: [20, -9, 0, 1, -.1, .4, 1, .3], mesaS1: [18, -6, 0, -1, .5, -.4, 1, .35], mesaS2: [20, -6, 0, -1, -.1, -.4, 1, .35],
    pp1: [17, -4, 1, 0, .1, .2], pp2: [22, -4, -1, 0, -.1, .2], hamaca: [21, -7, 0, 1, .85, -.5, 1, .95], tele: [16, -4, -1, 0],
    /* la calle: mostrador de la bodega, mesa del depósito, emoliente y banca */
    cb0: [2, 19, 0, -1, 0, -.12], cb1: [3, 19, 0, -1, 0, -.12], cb2: [1, 19, 0, -1, 0, -.12], cd0: [3, 9, 0, -1], cd1: [2, 9, 0, -1], emo: [10, 20, 0, -1, .1, -.25], emo2: [11, 20, 0, -1, .1, -.25], banca: [14, 19, 0, 1, 0, -.12, 1, .5], banca2: [15, 19, 0, 1, 0, -.12, 1, .5] };
  const FUERA = new Set();
  for (const [x, y, w, d] of [[0, 0, 1, 3], [2, 2, 2, 1], [8, 2, 2, 1], [2, 8, 2, 1], [3, 0, 2, 1], [1, 5, 1, 1], [5, 0, 1, 1], [11, 1, 1, 1], [6, 0, 1, 3], [0, 7, 1, 6], [4, 9, 1, 1], [2, 11, 4, 2], [7, 6, 3, 1], [11, 10, 1, 1], [9, 11, 1, 2], [13, 10, 1, 1], [8, 12, 3, 3], [11, 13, 1, 2],
    [14, 13, 1, 2], [13, 13, 1, 1], [15, 13, 2, 1], [14, 10, 1, 1], [13, 11, 4, 1], [6, 12, 1, 1], [12, 8, 1, 1], [16, 8, 1, 1], [2, 13, 1, 1], [3, 14, 1, 1], [1, 16, 4, 1], [1, 18, 4, 1], [6, 16, 2, 3], [8, 18, 1, 1], [11, 17, 2, 1], [9, 16, 1, 1], [14, 15, 2, 2], [14, 18, 1, 1], [16, 18, 1, 1], [18, 11, 5, 2], [17, 12, 1, 1], [19, 16, 2, 1], [21, 14, 2, 3], [17, 17, 2, 2], [17, 14, 1, 1], [20, 8, 2, 2], [22, 13, 1, 1], [22, 18, 1, 1],
    [16, -6, 1, 2], [18, -8, 3, 2], [18, -4, 4, 2], [22, -9, 1, 4], [16, -2, 1, 1], [15, -3, 1, 2], [22, -2, 1, 1], [9, 19, 3, 1], [16, 19, 1, 1], [20, 19, 1, 1], [22, 19, 1, 1]]) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) FUERA.add((x + i) + ',' + (y + j));
  /* asientos: solo se pisan para sentarse */
  const ASIENTO = new Set(Object.values(SITIOS).filter(s => s[6]).map(s => s[0] + ',' + s[1]));
  /* por dónde se puede caminar: la manzana y su vereda; la pista solo por el paso de cebra; y la casa de descanso */
  const dentro = (x, y) => x < 0 || x > 22 ? false : y >= 0 ? y <= 20 && !(x >= 12 && y >= 1 && y <= 6 && x !== 18 && x !== 19) : y === -1 ? x >= 14 : y >= -9 && x >= 15;
  /* cosas que responden al tocarlas: x, y, alto, medio ancho y medio alto en píxeles */
  const TOCA = [[.5, 1.4, .7, 22, 24, 'La caja fuerte. Centavo no dice la clave.'], [.5, 9, 1, 48, 38, 'Arriba los de 5 kg, abajo los de 10. Todo en orden.'], [.55, 12, .9, 24, 34, 'Los de 45 kg, para los negocios.'], [4, 12, .7, 42, 30, 'La vitrina: 5, 10 y 45 kg.'], [4.5, 9.5, .6, 14, 22, 'La balanza. Aquí se compara cada precio.'],
    [11.5, 10.5, .2, 16, 14, 'El calor de Espinar en diciembre.'], [14.7, 10.8, 1.2, 26, 38, CQAnio ? '¡Feliz ' + CQAnio + ', familia Coquito!' : '¡Feliz Navidad, familia Coquito!'], [16.2, 11.5, .6, 10, 18, 'Se derrite si le hablas mucho.'], [14.5, 11.8, .2, 26, 10, 'Son para la noche. No se abren todavía.'], [11.4, 13.7, .8, 16, 24, 'Galletas, jugos y nada de fiado.'], [9.3, 13.6, .1, 34, 18, 'Agüita tranquila.'],
    [14.6, 13.4, .5, 24, 18, 'Aquí se cuentan los chistes del día.'], [-.75, -.75, 5.4, 28, 26, 'El árbol más alto de la oficina.'], [6.6, 1.5, .5, 22, 22, 'El sillón de Huella. Casi nunca lo usa.'], [4.3, .3, .8, 26, 26, 'Todos los recibos, por fecha.'],
    [3, 17, .8, 52, 34, 'La bodega de Chaski: gas, abarrotes y buena conversación.'], [9.3, 16.5, .8, 14, 22, 'Kuntur mira todas las rutas desde aquí.'], [12.1, 17.5, .5, 34, 18, 'El escritorio del jefe. Siempre ordenado.'], [20.5, 12.3, 1.2, 62, 38, 'El tanque de GLP. Qori lo revisa cada mañana.'], [22, 15.8, .8, 26, 36, 'Balones de 45 kg recién llenados.'], [20.7, 9.2, .8, 20, 28, 'La garita de Puma. Tiene café.'], [15.2, 16.6, .7, 22, 26, 'Carpetas del jefe. No se tocan.'],
    [15.2, -5.4, .5, 22, 34, 'El sillón. Cabe todo el equipo, si se aprietan.'], [19.7, -7, .7, 34, 20, 'La mesa. Aquí se almuerza y se conversa.'], [20.1, -3.3, .7, 38, 22, 'Va ganando Qori. Siempre va ganando Qori.'], [22.3, -7, .6, 14, 32, 'Cinco minutitos nada más.'], [16, -9.6, 1.1, 12, 18, 'El café más cargado de Espinar.'], [10.8, 19.5, .9, 24, 28, '¡Emoliente calientito, casero!']];
  /* ===== 4. Vida ===== */
  let nodo = null, cv, cx, esc = 2, cam = [0, 0], libreCam = false, sigue = '', op = null, P = null, hoy = '', dia = '', raf = 0, ult = 0, T = 0, ag = [], notas = [], camiones = [], globos = [], zorro = null, ciclo = 0, prox = 0, errRed = '', errArte = false, cargando = false, abierto = '', nieve = [], quieto = false, sale = 0;
  let capa, cq, med, mq, est, eg, mas, mg, mD, tinta = {}, bordeR = 0, bordeB = 0, halo = null, haloN = -1, lento = false, suave = true, medL = 0, nL = 0;
  let gen = [], colas = { cha: [], uku: [] }, moto = null, grupos = [], vivo = true, M_ = 2, fijoK = '', brasa = null, luzF = null, cieloK = '', proxCli = 0, proxMoto = 0, camV = 0;
  const todos = () => gen.length ? ag.concat(gen) : ag;
  const busca = (a, b) => { const k = (x, y) => x + ',' + y, ini = k(...a), fin = k(...b), de = { [ini]: null }, Q = [a], sen = ASIENTO.has(fin); for (let h = 0; h < Q.length; h++) { const [x, y] = Q[h]; if (k(x, y) === fin) break; for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + i, Y = y + j, z = k(X, Y); if (z in de || !dentro(X, Y) || FUERA.has(z) || (ASIENTO.has(z) && !sen) || pared(x, y, X, Y)) continue; de[z] = [x, y]; Q.push([X, Y]) } }
    if (!(fin in de)) return [b]; const R = []; let p = b; while (p && k(...p) !== ini) { R.unshift(p); p = de[k(...p)] } return R };
  const pared = (x, y, X, Y) => { if (Y === y) { const m = Math.max(x, X); if (m === 6 && y < 4) return true; if (m === 12 && y < 3) return true } else { const m = Math.max(y, Y); if (m === 6 && x < 4) return true; if (m === 19 && x !== 5) return true } return false };

  function nacer() { ag = AGENTES.map((A, i) => { const s = SITIOS[A.ini]; return { A, k: A.k, x: s[0], y: s[1], dx: s[2], dy: s[3], ox: 0, oy: 0, tx: 0, ty: 0, ruta: [], est: 'nada', paso: -1, R: [], t: 0, dur: 0, fin: false, cosa: '', ene: .55 + Math.random() * .45, ham: Math.random() * .6, soc: Math.random() } }); gen = []; colas = { cha: [], uku: [] }; moto = null; grupos = [] }
  /* Un solo globo con texto a la vez. Lo que va encontrando cada agente se ve como una señal sobre su cabeza; el detalle está en su tarjeta */
  let charla = 0, auto = false, autoA = '', autoT = 0;
  const decir = (a, t, tipo, ms) => { ag.forEach(b => { if (b.glo && b.glo.t) b.glo = null }); globos = []; a.glo = { t, tipo: tipo || '', h: T + (ms || 3200) } };
  const senal = (a, n) => { a.glo = { n, h: T + 2600 } };
  /* manda a alguien a un sitio con nombre; al llegar se acomoda (se sienta si es un asiento) y sigue con «luego» */
  const irA = (a, s, luego) => { const q = SITIOS[s]; a.ruta = busca([Math.round(a.x), Math.round(a.y)], [q[0], q[1]]); a.meta = s; a.luego = luego; a.est = 'va'; a.sen = 0; a.tx = a.ty = 0; a.q = q; if (quieto) { a.x = q[0]; a.y = q[1]; a.ruta = [] } };
  function nota(a, t, av) { notas.unshift({ h: new Date(Date.now() - 5 * 36e5).toISOString().slice(11, 16), a: a.A.n, c: a.A.col, t, av }); notas.length = Math.min(notas.length, 14); pintaLado() }

  function empezar() { gen = []; grupos = []; colas = { cha: [], uku: [] }; ag.forEach((a, i) => { a.gr = null; a.sirve = null; a.sen = 0; a.tx = a.ty = 0; a.paso = -1; a.R = []; a.fin = false; a.cosa = ''; a.est = 'espera'; a.t = T + i * 450 }); ciclo++; pintaLado() }
  function hecho(a) { const p = a.A.pasos[a.paso]; let r; try { r = p.f(P, dia, hoy) } catch (e) { r = { error: 1, av: [] } } a.R[a.paso] = r;
    const n = r.av.length; senal(a, r.error ? '?' : n); nota(a, r.error ? p.t + ': no se pudo revisar' : n ? r.av[0].t + (n > 1 ? ` y ${n - 1} más` : '') : r.ok, n) }
  function piensa(a) { // qué hace después
    if (!P) { a.est = 'espera'; a.t = T + 900; return }
    if (!a.fin) { a.paso++; const p = a.A.pasos[a.paso];
      if (p) { a.cosa = a.paso === 0 ? 'E' : ''; irA(a, p.en, () => { a.cosa = ''; a.est = 'hace'; a.t0 = T; a.dur = quieto ? 500 : 2400 + Math.random() * 1500; a.sigue = () => { hecho(a); a.est = 'espera'; a.t = T + 1500 } }); pintaLado(); return }
      a.cosa = 'hoja'; irA(a, 'tab' + ag.indexOf(a), () => { a.est = 'hace'; a.t0 = T; a.dur = quieto ? 300 : 1300; a.cosa = ''; a.sigue = () => { a.fin = true; const n = avisos(a).length; senal(a, n); a.est = 'espera'; a.t = T + 2600; pintaLado() } }); return }
    vive(a) }
  /* ===== La vida del lugar =====
     Es una simulación: cada agente tiene energía, hambre y ganas de conversar; según eso y la hora trabaja, toma café, almuerza, juega o duerme siesta.
     Los clientes llegan por la calle, hacen cola y quien atiende deja lo que esté haciendo. Nada de esto se guarda ni usa ni cambia datos reales. */
  const azar = L => L[Math.random() * L.length | 0], libre = (s, a) => !todos().some(b => b !== a && b.meta === s && !(b.est === 'va' && b.q !== SITIOS[s]));
  const gesto = (e, s, ms) => { e.emo = { s, t0: T, h: T + (ms || 1700) } };
  const deNoche = () => { const h = hora(); return h >= 22 || h < 5.5 };
  const espera = (a, ms) => { a.est = 'espera'; a.t = T + ms }, ocupa = (a, ms, f) => { a.est = 'hace'; a.t0 = T; a.dur = ms; a.sigue = f };
  const DESC = new Set(['cafe', 'cocina', 'sofa1', 'sofa2', 'sofa3', 'mesaN1', 'mesaN2', 'mesaS1', 'mesaS2', 'pp1', 'pp2', 'hamaca', 'tele']), enDesc = () => ag.filter(a => DESC.has(a.meta)).length;
  function necesita(a, dt) { const s = dt / 1000, d = DESC.has(a.meta) && a.est !== 'va'; a.ene = Math.max(0, Math.min(1, a.ene + (d ? s / 26 : -s / 280))); a.ham = Math.min(1, a.ham + s / 420); a.soc = Math.min(1, a.soc + s / 150) }

  /* trabajo de cada uno: a dónde va y con qué sale en las manos */
  const TAREAS = {
    uku: [[['pila', 'E'], ['estante', '']], [['estante', 'E'], ['vitrina', '']], [['balanza', '']], [['mesaD', '']]], cen: [[['cajaF', 'E'], ['mesaC', '']], [['archivo', 'hoja'], ['mesaC', '']], [['mesaC', '']]],
    hue: [[['mapa', 'E'], ['muelle', '']], [['radio', '']], [['mapa', '']], [['patio', '']]], cha: [[['maquina', 'E'], ['mostrador', '']], [['mostrador', '']], [['mostrador', '']], [['plaza', '']]],
    qor: [[['paletas', 'E'], ['muelle', '']], [['tanque', '']], [['valvula', '']], [['mesaQ', '']]], pum: [[['garita', 'E'], ['ronda', 'E'], ['porton', '']], [['porton', '']], [['garita', '']]],
    tue: [[['taller', 'E'], ['muelle', '']], [['taller', '']], [['patio', 'E'], ['taller', '']]],
    kun: [[['dirMesa', '']], [['globo', '']], [['dirMesa', 'E'], ['azulejo', '']]] };
  /* conversaciones cortas, de a dos. Son bromas: no hablan de datos del negocio */
  const HABLA = [['¿Café o emoliente?', 'Los dos, hace frío'], ['¿Quién se comió mi pan?', 'Yo solo vi migas…', '¡Fuiste tú!'], [...(CQAnio ? ['¿Ya tienes tus doce uvas?', '¡Y mi maleta amarilla!'] : ['En Navidad hago chocolatada', '¡Yo llevo el panetón!'])], ['¿Escuchaste al zorro anoche?', 'Otra vez quería un balón'], ['Mis botas ya pesan más que yo', 'Las mías ya caminan solas'], ['¿Jugamos un partido?', 'Pero sin llorar'], ['Hoy sí que hace frío', 'Y eso que tengo tres chompas'], ['¿Bailas huayno?', 'Solo cuando nadie mira'], ['Cuenta un chiste', '¿Qué hace un balón en la playa?', '¡Nada!'], ['Mañana traigo queso', '¡Y yo la canchita!'], ['¿Cinco minutitos más?', 'Eso dijiste hace una hora'], ['Qué lindo está el cielo', 'Mañana amanece con helada']];
  const HABLAJ = ['¡Punto!', '¡Esa picó dos veces!', '¡Con efecto!', '¡Revancha!'], DICE = ['Vengo por mi balón', '¿Atienden hasta tarde?', 'Aquí me tratan bien', '¡Buenas, casero!', 'Se me acabó el gas a media sopa'];
  const PAREJA = { charla: [['fogata', 'fogata3'], ['sofa1', 'sofa2'], ['sofa2', 'sofa3'], ['mesaN1', 'mesaS1'], ['mesaN2', 'mesaS2']], comer: [['mesaN1', 'mesaS1'], ['mesaN2', 'mesaS2']], juego: [['pp1', 'pp2']] };
  const GESTOS = { charla: ['😄', '😂', '👍', '🎵', '❤️', '😮', '🤔'], comer: ['😋', '🍲', '🍞', '😄'], juego: ['💪', '😅', '😆', '🎉'] };
  const disponible = b => b.fin && !b.gr && !b.sirve && b.est === 'espera' && !(colas[b.k] || []).length && b.k !== abierto;

  /* decide qué hacer, como cualquiera: lo que más falta le hace en ese momento */
  function vive(a) { a.cosa = ''; a.taza = 0; if (quieto) return espera(a, 6e4); if ((colas[a.k] || []).length) return atiende(a);
    const h = hora(), no = deNoche(), alm = h > 12.2 && h < 14.4, lleno = enDesc() >= (no ? 6 : alm ? 4 : 2), otro = a.k === 'cha' ? 'uku' : a.k === 'uku' ? 'cha' : '', solo = otro && !no && ag.some(b => b.k === otro && DESC.has(b.meta)) ? .2 : 1, d = lleno ? 0 : solo;
    const W = { trabajo: (no ? .25 : 1.5) * (.35 + a.ene), cafe: d * (1 - a.ene) * 1.2, comer: d * a.ham * (alm ? 2 : .45), charla: a.soc * .6 * solo, juego: d * a.soc * (a.ene > .35 ? .35 : 0), siesta: d * (a.ene < .22 ? 1 : no ? .8 : h > 13 && h < 15 ? .25 : .03), tele: d * (no ? .5 : .12) };
    let x = Math.random() * Object.values(W).reduce((s, v) => s + v, 0), q = 'trabajo'; for (const k in W) { x -= W[k]; if (x <= 0) { q = k; break } }
    if (PAREJA[q] && juntos(q, a)) return; if (q === 'siesta' && libre('hamaca', a)) return siesta(a); if (q === 'cafe' || q === 'comer' || q === 'siesta') return cafe(a);
    if (q === 'tele' && libre('tele', a)) return irA(a, 'tele', () => { gesto(a, '📺', 2400); espera(a, 9000 + Math.random() * 6000) });
    trabaja(a, azar(TAREAS[a.k])) }
  function trabaja(a, L, i = 0) { const [s, c] = L[i]; if (!libre(s, a)) { mira(a); return espera(a, 1800) }
    irA(a, s, () => { a.cosa = ''; ocupa(a, 1500 + Math.random() * 2600, () => { a.cosa = c; if (i + 1 < L.length) return trabaja(a, L, i + 1); if (Math.random() < .16 && T > charla && !abierto) { const o = a.A.ocio.find(o => o[0] === s); if (o) { charla = T + 22000; decir(a, o[1]) } } espera(a, 1500 + Math.random() * 4500) }) }) }
  function cafe(a) { const s = ['sofa1', 'sofa3', 'mesaN1', 'mesaS2', 'mesaN2', 'sofa2', 'mesaS1'].find(s => libre(s, a)); if (!s || !libre('cafe', a)) return trabaja(a, azar(TAREAS[a.k]));
    irA(a, 'cafe', () => { gesto(a, '☕', 1900); ocupa(a, 2400, () => irA(a, s, () => { a.taza = 1; a.fase = Math.random() * 3; a.ham *= .5; susto(a); espera(a, 13000 + Math.random() * 9000) })) }) }
  function siesta(a) { irA(a, 'hamaca', () => { a.duerme = 1; const z = () => { if (a.meta !== 'hamaca' || a.est === 'va') { a.duerme = 0; return } gesto(a, '💤', 2600); if (a.ene < .95 && !(colas[a.k] || []).length) ocupa(a, 3600, z); else { a.duerme = 0; gesto(a, '😌'); espera(a, 700) } }; z() }) }
  /* si llega el jefe, el que duerme «estaba pensando» */
  function susto(a) { if (a.k !== 'kun') return; const b = ag.find(b => b.duerme); if (b && !abierto) { b.duerme = 0; b.sigue = null; charla = T + 15000; decir(b, '¡Estaba pensando, jefe!'); espera(b, 2600) } }
  const mira = e => { const [i, j] = azar([[1, 0], [-1, 0], [0, 1], [0, -1]]); if (!e.sen) { e.dx = i; e.dy = j } };

  /* actividades de a dos: se invitan, se esperan y se turnan */
  function juntos(tipo, a) { const L = ag.filter(b => b !== a && disponible(b) && !(tipo !== 'charla' && b.k === 'cha' && a.k === 'uku') && !(b.k === 'uku' && a.k === 'cha')); if (!L.length) return false; const S = PAREJA[tipo].filter(s => (s[0] === 'fogata' || enDesc() < 5) && s.every(x => libre(x))); if (!S.length) return false;
    const b = L.sort((p, q) => q.soc - p.soc)[Math.random() < .7 ? 0 : L.length - 1], s = azar(S), g = { tipo, m: [a, b], n: 0, va: false, fin: 0, prox: 0, tur: 0, tex: null }; grupos.push(g); gesto(a, tipo === 'juego' ? '🏓' : tipo === 'comer' ? '🍲' : '💬');
    [a, b].forEach((e, i) => { e.gr = g; e.cosa = ''; irA(e, s[i], () => { e.est = 'grupo'; if (++g.n === 2) { g.va = true; g.prox = T + 400; g.fin = T + (tipo === 'charla' ? 11000 : 17000) + Math.random() * 7000; if (tipo !== 'juego') g.m.forEach(x => { x.taza = x.sen; x.fase = Math.random() * 3 }); if (tipo !== 'juego' && T > charla && !abierto && !P_oc()) { g.tex = azar(HABLA); g.ti = 0; charla = T + 26000 } } }) }); return true }
  const P_oc = () => grupos.some(g => g.tex);
  function deja(g) { grupos = grupos.filter(x => x !== g); g.m.forEach(e => { if (e.gr !== g) return; e.gr = null; e.taza = 0; if (e.est === 'grupo') espera(e, 400 + Math.random() * 1500); else if (e.est === 'va') { e.luego = () => espera(e, 1500) } }) }
  function grupo(g) { if (!g.va) return; if (T > g.fin && !(g.tex && g.ti < g.tex.length)) { g.m.forEach(e => { e.soc = Math.max(0, e.soc - .8); if (g.tipo === 'comer') e.ham = 0; gesto(e, g.tipo === 'juego' ? '🎉' : '👋') }); return deja(g) }
    if (T < g.prox) return; const e = g.m[g.tur++ % 2]; e.gesto = T + 1200;
    if (g.tex && g.ti < g.tex.length) { decir(e, g.tex[g.ti++], '', 2500); g.prox = T + 2550; if (g.ti === g.tex.length) g.reir = 1; return }
    if (g.tipo === 'juego' && Math.random() < .12 && T > charla && !abierto) { charla = T + 20000; decir(e, azar(HABLAJ), '', 1700) } else if (g.reir) { g.reir = 0; gesto(e, '😂') } else if (Math.random() < .75) gesto(e, azar(GESTOS[g.tipo]), 1500); g.prox = T + 1500 + Math.random() * 1300 }

  /* ---- clientes ---- */
  const va = (c, s, f) => { irA(c, s, f) }, sale_ = c => { const d = c.x > 11 ? 1 : -1, x = Math.random() < .3 ? -d : d; c.meta = ''; c.sen = 0; c.tx = 0; c.ty = -.3; c.ruta = [...busca([Math.round(c.x), Math.round(c.y)], [x > 0 ? 22 : 0, 20]), [x > 0 ? 24 : -2, 20]]; c.est = 'va'; c.q = [0, 0, x, 0, 0, -.3]; c.luego = () => { c.fuera = 1 } };
  function llega(desde) { const der = Math.random() < .5, x = desde == null ? der ? 24 : -2 : desde, k = azar(['v1', 'v2', 'v3', 'v4', 'v2', 'v4']), c = { k, x, y: 20, dx: x > 11 ? -1 : 1, dy: 0, ox: 0, oy: -.3, tx: 0, ty: -.3, ruta: [], est: 'espera', t: T + 200, cosa: '', fase: 0, vel: .0019 + Math.random() * .0006 }; if (gen.some(g => g.k === k)) c.k = ['v1', 'v2', 'v3', 'v4'].find(k => !gen.some(g => g.k === k)) || k;
    const r = Math.random(), z = deNoche(); gen.push(c);
    if (z || r < .1) { c.ruta = [[x > 11 ? -2 : 24, 20]]; c.est = 'va'; c.q = [0, 0, 1, 0, 0, -.3]; c.luego = () => { c.fuera = 1 }; return }
    if (r < .24) { const s = libre('emo') ? 'emo' : libre('emo2') ? 'emo2' : ''; if (s) { va(c, s, () => { gesto(c, '☕', 2200); ocupa(c, 5200, () => { gesto(c, '😋'); sale_(c) }) }); return } }
    const v = r < .68 ? 'cha' : 'uku', s = (v === 'cha' ? ['cb0', 'cb1', 'cb2'] : ['cd0', 'cd1']).find(s => libre(s)); if (!s) { sale_(c); return }
    c.trae = Math.random() < .7; if (c.trae) c.cosa = 'E'; c.v = v; va(c, s, () => { c.cosa = c.trae ? 'E' : ''; c.est = 'cola'; c.des = T; gesto(c, 'balon', 2300); colas[v].push(c) }) }
  /* quien atiende deja todo y corre a su puesto */
  function llama(a) { if (a.gr) deja(a.gr); a.duerme = 0; a.sirve = 1; a.sigue = null; a.taza = 0; a.cosa = ''; if (DESC.has(a.meta) || a.sen) gesto(a, '🏃', 1500); atiende(a) }
  function atiende(a) { const c = colas[a.k][0]; if (!c) { a.sirve = null; return espera(a, 700) } a.sirve = c; const pu = a.k === 'cha' ? 'mostrador' : 'mesaD';
    const da = () => { c.cosa = 'E'; c.lleva = 1; c.gesto = 0; gesto(a, 'moneda', 1700); gesto(c, azar(['😄', '👍', '❤️']), 1900); if (Math.random() < .12 && T > charla && !abierto) { charla = T + 18000; decir(a, azar(['¡Gracias, casera!', '¡Vuelva pronto!', '¡Feliz Navidad!'].slice(0, NAV() ? 3 : 2)), '', 2200) } colas[a.k].shift(); setTimeout_(1500, () => sube(c)); a.sirve = null; ocupa(a, 1500, () => espera(a, 900)) };
    irA(a, pu, () => { a.dx = 0; a.dy = 1; c.gesto = T + 1500; gesto(a, '👋', 1300); ocupa(a, 1700, () => { if (c.trae) { c.cosa = ''; c.trae = 0 } if (a.k === 'cha') return ocupa(a, 1200, da); irA(a, 'estante', () => ocupa(a, 1100, () => { a.cosa = 'E'; irA(a, pu, () => { a.dx = 0; a.dy = 1; ocupa(a, 500, () => { a.cosa = ''; da() }) }) })) }) }) }
  /* con su balón: se va a pie o espera el mototaxi en la banca */
  function sube(c) { if (!deNoche() && Math.random() < .4 && libre('banca') && !gen.some(g => g.pide)) { va(c, 'banca', () => { c.pide = 1; c.cosa = ''; c.est = 'cola'; gesto(c, '🕒', 2600); proxMoto = Math.min(proxMoto, T + 3500) }); return } sale_(c) }
  const plazos = []; const setTimeout_ = (ms, f) => plazos.push({ t: T + ms, f });
  function mototaxi(dt) { if (!moto) { if (T > proxMoto && T > 9000) { proxMoto = T + (deNoche() ? 9e4 : 34e3) + Math.random() * 3e4; const p = gen.find(g => g.pide); moto = { x: -4, y: 21.2, v: .0062, para: p ? 13.2 : Math.random() < .5 && gen.length < topeC() ? 6.4 : null, p } } return }
    const m = moto; if (m.para != null && m.x >= m.para && !m.alto) { m.alto = T + (m.p ? 3600 : 2200); m.v = 0; if (m.p) { const c = m.p; c.pide = 0; c.sen = 0; c.tx = 0; c.ty = 0; c.cosa = 'E'; c.ruta = [[14, 20]]; c.est = 'va'; c.q = [14, 20, 0, 1, 0, .3]; c.luego = () => { c.fuera = 1 } } else llega(m.x + 1.2) }
    if (m.alto && T > m.alto) { m.para = null; m.alto = 0 } if (!m.alto) m.v = Math.min(.0062, m.v + dt * 6e-6); m.x += m.v * dt; if (m.x > 24) moto = null }
  const topeC = () => innerWidth < 900 ? 3 : 5;
  let saludoT = 0;
  function vida(dt) { for (let i = plazos.length; i--;) if (T > plazos[i].t) plazos.splice(i, 1)[0].f();
    const abre = ag.every(a => a.fin);
    if (abre && T > proxCli) { proxCli = T + (deNoche() ? 45e3 : 7500) + Math.random() * (deNoche() ? 5e4 : 9000); if (gen.length < topeC()) llega() }
    if (abre) mototaxi(dt);
    for (const c of gen) { acomoda(c, dt); if (c.est === 'va') { vivo = true; if (camina(c, dt, c.vel)) { const s = c.q; c.dx = s[2]; c.dy = s[3]; c.tx = s[4] || 0; c.ty = s[5] || 0; c.sen = s[6] || 0; const f = c.luego; c.luego = null; c.est = 'espera'; f && f() } } else if (c.est === 'hace') { if (T - c.t0 > c.dur) { const f = c.sigue; c.sigue = null; c.est = 'espera'; f && f() } } else if (c.est === 'cola' && !c.pide && T - c.des > 14000) { c.des = T; gesto(c, '🙄', 1500) } }
    if (gen.some(c => c.fuera)) gen = gen.filter(c => !c.fuera);
    for (const k in colas) { const a = ag.find(b => b.k === k); if (colas[k].length && a.fin && !a.sirve) llama(a) }
    grupos.slice().forEach(grupo);
    if (T > saludoT) { saludoT = T + 700; const L = todos(); for (const a of L) { if (a.est === 'espera' && !a.sen && Math.random() < .12) mira(a); for (const b of L) if (a !== b && a.A && a.est !== 'grupo' && b.est === 'va' && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1.7 && T > (a.sal || 0) && Math.random() < .3) { a.sal = T + 45000; gesto(a, '👋', 1300); if (!b.A || Math.random() < .6) gesto(b, '👋', 1300); break } } } }
  const avisos = a => a.R.flatMap(r => r ? r.av : []);
  function terminarYa() { if (!P) return; ag.forEach(a => { if (a.fin) return; for (let i = 0; i < a.A.pasos.length; i++) if (!a.R[i]) { try { a.R[i] = a.A.pasos[i].f(P, dia, hoy) } catch (e) { a.R[i] = { error: 1, av: [] } } } a.paso = a.A.pasos.length - 1; a.cosa = 'hoja'; a.est = 'espera'; a.t = T }); pintaLado() }

  function camina(a, dt, vel) { let v = dt * vel; while (v > 0 && a.ruta.length) { const [X, Y] = a.ruta[0], dx = X - a.x, dy = Y - a.y, d = Math.abs(dx) + Math.abs(dy); if (d > .001) { a.dx = Math.sign(Math.round(dx * 100)); a.dy = Math.sign(Math.round(dy * 100)); if (a.dx) a.dy = 0 } if (d <= v) { a.x = X; a.y = Y; a.ruta.shift(); v -= d } else { a.x += Math.sign(dx) * Math.min(v, Math.abs(dx)); a.y += dx ? 0 : Math.sign(dy) * v; v = 0 } } return !a.ruta.length }
  const acomoda = (a, dt) => { const k = Math.min(1, dt / 160); a.ox += (a.tx - a.ox) * k; a.oy += (a.ty - a.oy) * k };
  function mueve(dt) { vivo = !!moto || !!zorro;
    for (const a of ag) { acomoda(a, dt); if (a.fin) necesita(a, dt);
      if (a.est === 'va') { vivo = true; if (camina(a, dt, a.sirve ? .0033 : .0021 + .0007 * (a.ene || 1))) { const s = a.q; a.dx = s[2]; a.dy = s[3]; a.tx = s[4] || 0; a.ty = s[5] || 0; a.sen = s[6] || 0; const f = a.luego; a.luego = null; a.est = 'espera'; a.t = T + 500; f && f() } }
      else if (a.est === 'hace') { if (T - a.t0 > a.dur) { const f = a.sigue; a.sigue = null; a.est = 'espera'; a.t = T + 500; f && f() } }
      else if (a.est === 'espera' && T > a.t) piensa(a) }
    if (!quieto && P) vida(dt);
    for (const c of camiones) { const m = c.fuera ? 11 : 0; if (c.d !== m && !(c.d < 6.5 && todos().some(e => e.x > 17 && e.x < 20 && e.y > .4 && e.y < 6.6))) { vivo = true; const k = Math.min(Math.abs(m - c.d), dt * .0022); c.d += Math.sign(m - c.d) * k } }
    if (zorro) { const z = zorro; const [X, Y] = z.p[0] || []; if (X === undefined) { zorro = null; return } const dx = X - z.x, dy = Y - z.y, v = dt * (z.lleva ? .0042 : .003), d = Math.hypot(dx, dy); z.dx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0; z.dy = z.dx ? 0 : Math.sign(dy); if (d <= v) { z.x = X; z.y = Y; z.p.shift(); if (z.p.length === 2 && !z.lleva && !z.susto) { z.lleva = 1; const a = ag[0]; decir(a, '¡Oye, zorro! ¡Ese balón se paga!', 'mal') } } else { z.x += dx / d * v; z.y += dy / d * v } }
    else if (T > sale && !quieto) { sale = T + 9e4 + Math.random() * 12e4; zorro = { x: 5.5, y: 22.9, p: [[5.5, 15.4], [6.2, 12.9], [5.6, 18], [5.5, 23]], dx: 0, dy: -1 } } }

  const hora = () => { const d = new Date(Date.now() - 5 * 36e5); return op && op.hora != null ? op.hora : d.getUTCHours() + d.getUTCMinutes() / 60 };
  /* cuánto es de noche (0 día, 1 noche) y colores del cielo */
  const noche = h => h < 5 || h >= 19 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h >= 17.5 ? (h - 17.5) / 1.5 : 0;
  const mez = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };

  const luzN = n => mez('#ffffff', '#A79BD8', n);
  /* pone un dibujo en el mundo; lo que está más adelante (clave) lo tapa */
  function estampa(g, im, sx, sy, w, h, dx, dy, k, o = {}) { dx = Math.round(dx); dy = Math.round(dy); recorta(im, sx, sy, w, h, dx, dy, k, o); g.globalAlpha = o.a == null ? 1 : o.a; g.drawImage(est, 0, 0, w, h, dx, dy, w, h); g.globalAlpha = 1 }
  function recorta(im, sx, sy, w, h, dx, dy, k, o) { eg.globalCompositeOperation = 'source-over'; eg.clearRect(0, 0, est.width, est.height); if (o.som) sombra(eg, o.fl ? w - PIEX : PIEX, PIEY, 13, 5, o.som); eg.save(); if (o.fl) { eg.translate(w, 0); eg.scale(-1, 1) } eg.drawImage(im, sx, sy, w, h, 0, 0, w, h); eg.restore();
    let hay = false; const D = mD.data, W4 = mas.width; for (let j = 0; j < h; j++) { const Y = dy + j, f = Y * WW, d = j * W4; if (Y < 0 || Y >= WH) { for (let i = 0; i < w; i++) D[(d + i) * 4 + 3] = 0; continue } for (let i = 0; i < w; i++) { const X = dx + i, t = X >= 0 && X < WW && clave[f + X] > k + .3; D[(d + i) * 4 + 3] = t ? 255 : 0; if (t) hay = true } }
    if (hay) { mg.putImageData(mD, 0, 0); eg.globalCompositeOperation = 'destination-out'; eg.drawImage(mas, 0, 0, w, h, 0, 0, w, h) } }
  /* igual, pero cada personaje guarda su propio recorte y solo se rehace cuando cambia de cuadro o de casilla: así cuesta muy poco */
  function pone(g, e, im, sx, sy, w, h, x, y, k, o) { const dx = Math.round(x), dy = Math.round(y), z = [im === IMG.nada ? '' : o.im, sx, sy, dx, dy, k.toFixed(1), o.fl ? 1 : 0, o.som || '', o.tq, M_].join(); let c = e.cv;
    if (!c || e.cvk !== z) { recorta(im, sx, sy, w, h, dx, dy, k, o); if (!c) { c = e.cv = document.createElement('canvas'); e.cx = null } const W = w * M_, H = h * M_; if (c.width !== W || c.height !== H) { c.width = W; c.height = H } e.cx = c.getContext('2d'); e.cx.imageSmoothingEnabled = false; e.cx.globalCompositeOperation = 'copy'; e.cx.drawImage(est, 0, 0, w, h, 0, 0, W, H); e.cvk = z }
    g.globalAlpha = o.a == null ? 1 : o.a; g.drawImage(c, x, y, w, h); g.globalAlpha = 1 }
  /* los dibujos sueltos se tiñen con la luz de la hora */
  function tenido(k, n) { const q = Math.round(n * 12), t = tinta[k]; if (t && t.q === q) return t.c; const im = IMG[k], [c, g] = t ? [t.c, t.g] : lienzo(im.width, im.height, { willReadFrequently: true }); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, im.width, im.height); g.drawImage(im, 0, 0); if (q) { g.globalCompositeOperation = 'multiply'; g.fillStyle = luzN(q / 12); g.fillRect(0, 0, im.width, im.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0) } tinta[k] = { q, c, g }; return c }
  const sombra = (g, x, y, rx, ry, c) => { g.fillStyle = c; for (let k = -ry; k <= ry; k++) { const w = rx * Math.sqrt(1 - k * k / (ry + 1) / (ry + 1)); g.fillRect(Math.round(x - w), Math.round(y) + k, Math.round(w * 2), 1) } };
  const COL = { nada: 0, anda: 1, hace: 5, E: 7, hoja: 11, sienta: 15 }, FILA = { uku: 0, cen: 2, hue: 4, zor: 6, kun: 8, cha: 10, qor: 12, pum: 14, v1: 16, v2: 18, v3: 20, v4: 22, tue: 24 };
  function gente(g, e, k, x, y, dx, dy, pose, q, cosa, n, sel, alfa, mas_) { const at = dx < 0 || dy < 0, fl = dy > 0 || dx < 0, [a, b] = px(x, y);
    pone(g, e, tenido('gente', n), ((cosa && pose !== 'sienta' ? (cosa === 'hoja' ? COL.hoja : COL.E) : COL[pose]) + q) * CW, (FILA[k] + (at ? 1 : 0)) * CH, CW, CH, a - (fl ? CW - PIEX : PIEX), b - PIEY, x + y + (mas_ || 0), { im: 'g', tq: Math.round(n * 12), fl, a: alfa, som: sel ? 'rgba(255,216,74,.9)' : mas_ ? '' : 'rgba(24,16,48,.32)' }) }
  /* lo que no se mueve (edificios, vacíos del día y papelitos del tablero) se arma una vez y se guarda ya agrandado */
  function quietoFijo(n) { const nv = P ? Math.min(24, Math.ceil(suma(ventas(P, dia), v => v.cantidad) / 25)) : 0, nq = Math.round(n * 24), cl = [nv, nq, M_, ag.map(a => a.fin ? avisos(a).length : '-')].join('|'); if (cl === fijoK) return; fijoK = cl; n = nq / 24;
    const g = cq; g.clearRect(0, 0, WW, WH); if (n < 1) g.drawImage(IMG.dia, 0, 0); if (n > 0) { g.globalAlpha = n; g.drawImage(IMG.noche, 0, 0); g.globalAlpha = 1 }
    const B = tenido('balon', n), L = []; for (let i = 0; i < nv; i++) { const c = i % 12; L.push([6.63 + (c % 3) * .46, 16.88 + (c / 3 | 0) * .46, i / 12 | 0]) } L.sort((a, b) => a[2] - b[2] || a[0] + a[1] - b[0] - b[1]).forEach(([x, y, z]) => { const [a, b] = px(x, y, .15 + z * .74); estampa(g, B, 0, 0, 24, 40, a - 12, b - 34, x + y) });
    let ip = 0; const [bx, by] = px(7.15, 6.24, 1.66); g.setTransform(TW, TH, 0, ZP, bx, by); ag.forEach(a => { if (!a.fin) return; const c = avisos(a).length, m = Math.max(1, Math.min(6, c)); for (let k = 0; k < m; k++, ip++) { const i = ip % 7, f = ip / 7 | 0; if (f > 2) return; const X = .1 + i * .385, Y = .06 + f * .32; g.fillStyle = c ? '#FFD84A' : '#7FF0C0'; g.fillRect(X, Y, .3, .25); g.fillStyle = a.A.col; g.fillRect(X + .05, Y + .06, .2, .035); g.fillRect(X + .05, Y + .13, .14, .035) } }); g.setTransform(1, 0, 0, 1, 0, 0);
    med.width = WW * M_; med.height = WH * M_; mq.imageSmoothingEnabled = false; mq.drawImage(capa, 0, 0, med.width, med.height) }
  /* lo que se mueve: fuego, luces, gente, camiones y mototaxi. «g» ya viene con el zoom puesto */
  function escena(g, n) {
    if (n > .2) { if (!brasa) { const [c, h] = lienzo(64, 64), G = h.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,140,50,.3)'); G.addColorStop(1, 'rgba(255,120,40,0)'); h.fillStyle = G; h.fillRect(0, 0, 64, 64); brasa = c } const [a, b] = px(11.5, 10.5, .4), R = 58 + 5 * Math.sin(T / 90) + 3 * Math.sin(T / 37); g.globalCompositeOperation = 'lighter'; g.globalAlpha = n; g.drawImage(brasa, a - R, b - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
    fuego(g); focos(g);
    const L = [], paso = e => e.est === 'va' ? (T / 130 | 0) % 4 : e.sen ? e.taza && (T / 1900 + e.fase | 0) % 3 === 0 ? 1 : 0 : e.est === 'hace' || e.gesto > T ? (T / 300 | 0) % 2 : 0, pose = e => e.est === 'va' ? 'anda' : e.sen ? 'sienta' : e.cosa ? 'anda' : e.est === 'hace' || e.gesto > T ? 'hace' : 'nada';
    for (const a of todos()) { const x = a.x + .5 + a.ox, y = a.y + .5 + a.oy, m = a.sen ? a.q[7] || 0 : 0, al = a.A ? 1 : Math.max(0, Math.min(1, Math.min(a.x + 1.4, 23.4 - a.x) * 1.4, a.alfa == null ? 1 : a.alfa)); if (al > 0) L.push({ z: x + y + m, d: () => gente(g, a, a.k, x, y, a.dx, a.dy, pose(a), a.cosa && a.est !== 'va' ? 0 : paso(a), a.cosa, n, a.A && a.k === abierto, al, m) }) }
    camiones.forEach(c => { const al = Math.max(0, Math.min(1, (9 - c.d) / 2.7)); if (!al) return; const x = 12.7 + c.d, k = x + c.y + 2.5; L.push({ z: k, d: () => { const [a, b] = px(x, c.y), u = c.d && c.d < 11 && (T / 90 | 0) % 2 ? 1 : 0; piso(g, [[x, c.y + 1.75], [x + 3.5, c.y + 1.75], [x + 3.6, c.y + .2], [x + .2, c.y]], .3 * al); pone(g, c, tenido('camion', n), 0, 0, 170, 150, a - 60, b - 72 + u, k, { im: 'c', tq: Math.round(n * 12), a: al }); if (n > .2) faro(g, x + 4.3, c.y + .8, .35 * n * al * (c.d ? 1 : .35), 34) } }) });
    if (moto) { const M = moto, al = Math.max(0, Math.min(1, Math.min(M.x + 3, 23 - M.x) * .8)), k = M.x + M.y + 1.7; L.push({ z: k, d: () => { const [a, b] = px(M.x, M.y), u = M.v && (T / 80 | 0) % 2 ? .6 : 0; piso(g, [[M.x, M.y + 1.4], [M.x + 2.5, M.y + 1.4], [M.x + 2.6, M.y + .2], [M.x + .2, M.y]], .3 * al); pone(g, M, tenido('moto', n), 0, 0, 120, 112, a - 42, b - 62 + u, k, { im: 'm', tq: Math.round(n * 12), a: al }); if (n > .2) faro(g, M.x + 3, M.y + .7, .4 * n * al, 28) } }) }
    const pp = grupos.find(q => q.tipo === 'juego' && q.va); if (pp) L.push({ z: 17.6, d: () => { const p = (T % 900) / 900, i = (T / 900 | 0) % 2, f = i ? 1 - p : p, [a, b] = px(18.5 + f * 3.1, -3.3 + .25 * Math.sin(T / 700), .74 + .34 * Math.abs(Math.sin(p * Math.PI * 2 * .75 + .4))); g.fillStyle = '#fff'; g.fillRect(a - 1, b - 1, 2, 2) } });
    if (zorro) L.push({ z: zorro.x + zorro.y, d: () => { const z = zorro; gente(g, z, 'zor', z.x, z.y, z.dx, z.dy, 'anda', (T / 95 | 0) % 4, z.lleva && !z.susto ? 'balon' : '', n, false, Math.max(0, Math.min(1, (22.9 - z.y) * 1.5))) } });
    L.sort((a, b) => a.z - b.z).forEach(o => o.d()) }
  const piso = (g, Q, a) => { g.fillStyle = `rgba(16,14,36,${a})`; g.beginPath(); Q.forEach((p, i) => { const q = px(...p); i ? g.lineTo(...q) : g.moveTo(...q) }); g.fill() };
  const faro = (g, x, y, a, R) => { const [i, j] = px(x, y, .3); if (!luzF) { const [c, h] = lienzo(64, 64), G = h.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,230,150,1)'); G.addColorStop(1, 'rgba(255,230,150,0)'); h.fillStyle = G; h.fillRect(0, 0, 64, 64); luzF = c } g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(luzF, i - R, j - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' };
  function fuego(g) { const [a, b] = px(11.5, 10.5, .3), f = T / 110 | 0; [['#E5483B', 6, 13], ['#FF9A2E', 4, 10], ['#FFE07A', 2, 6]].forEach(([c, w, h], i) => { for (let y = 0; y < h; y++) { const k = w * (1 - y / h), d = ((f + y + i) % 3) - 1; g.fillStyle = c; g.fillRect(Math.round(a - k + (y > 3 ? d : 0)), Math.round(b) - y, Math.max(1, Math.round(k * 2)), 1) } }); for (let i = 0; i < 3; i++) { const t = (T / 1700 + i / 3) % 1; g.fillStyle = `rgba(200,196,216,${.4 * (1 - t)})`; g.fillRect(Math.round(a + Math.sin(t * 6 + i) * 5), Math.round(b - 15 - t * 32), 3, 3) } }
  function focos(g) { const C = ['#FF6B7A', '#FFD84A', '#7FE3FF', '#E3A0FF']; for (let i = 0; i < 34; i++) { const t = i / 34, w = i * 2.4, R = .98 * (1 - t) + .1, x = 14.7 + R * Math.cos(w), y = 10.8 + R * Math.sin(w); if (x + y < 25.4 || ((T / 450 | 0) + i) % 4) continue; const [a, b] = px(x, y, .5 + t * 1.75); g.fillStyle = '#fff'; g.fillRect(Math.round(a) - 1, Math.round(b) - 1, 2, 2); g.fillStyle = C[i % 4]; g.fillRect(Math.round(a) - 2, Math.round(b), 1, 1); g.fillRect(Math.round(a) + 1, Math.round(b) - 1, 1, 1) } }
  const cj = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill() };

  function pinta() { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; medir(); if (!libreCam) encuadra(!auto && P && r.width < 900) }
    const h = hora(), n = noche(h), K = esc * dpr, g = cx, alba = Math.max(0, 1 - Math.abs(h - 6) / 1.3, 1 - Math.abs(h - 18) / 1.3);
    /* cielo: claro y limpio de día, azul de noche. Va de fondo en la página: el lienzo no lo repinta en cada cuadro */
    const ck = Math.round(n * 60) + '|' + Math.round(alba * 60); if (ck !== cieloK) { cieloK = ck; cv.style.background = `linear-gradient(${mez(mez('#EEF2FA', '#0E1226', n), '#B79BE0', alba * .5)},${mez(mez('#CFD9EC', '#1C2146', n), '#FFC9A8', alba * .6)})` }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    if (n > .3) for (let i = 0; i < 90; i++) { const x = (i * 7919 % 1000) / 1000 * W, y = (i * 104729 % 1000) / 1000 * H, b = .35 + .65 * Math.abs(Math.sin(T / 900 + i)); g.fillStyle = i % 3 ? `rgba(255,255,255,${n * b * .8})` : `rgba(95,242,228,${n * b * .9})`; const s = (i % 5 ? 1.5 : 2.5) * dpr; g.fillRect(x | 0, y | 0, s, s) }
    if (!lista) { g.fillStyle = n > .5 ? '#fff' : '#33204F'; g.font = `600 ${15 * dpr}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText(errArte ? 'No se pudo abrir el dibujo. Revisa la señal y vuelve a entrar.' : 'Preparando el depósito…', W / 2, H / 2); return }
    if (libreCam || sigue) auto = false;
    if (auto && T > autoT) { const L = ag.filter(a => a.A.k !== autoA), b = L.filter(a => !a.fin && a.est !== 'espera'), q = b.length ? b : L, a = q[Math.random() * q.length | 0]; autoA = a.A.k; autoT = T + 7500 }
    if (sigue || auto) { const a = ag.find(a => a.A.k === (sigue || autoA)); if (a) { const [x, y] = px(a.x + .5, a.y + .5, 1), k = quieto ? 1 : Math.min(1, (auto ? .0009 : .0024) * paso_); if (Math.abs(x - cam[0]) + Math.abs(y - cam[1]) > 1) vivo = true; cam[0] += (x - cam[0]) * k; cam[1] += (y - cam[1]) * k } }
    const cX = (W - bordeR * dpr) / 2, cY = (H - bordeB * dpr) / 2, ox = Math.round(cX - cam[0] * K), oy = Math.round(cY - cam[1] * K); M_ = lento || K <= 1.02 ? 1 : K <= 2.02 ? 2 : 3;
    { const [a, b] = [ox + WW * .5 * K, oy + WH * .62 * K], R = WW * .62 * K, q = Math.round(n * 50); if (haloN !== q) { haloN = q; const [c, h] = halo ? [halo, halo.getContext('2d')] : lienzo(256, 256), G = h.createRadialGradient(128, 128, 0, 128, 128, 128); h.clearRect(0, 0, 256, 256); G.addColorStop(0, n > .5 ? `rgba(122,80,220,${.4 * n})` : `rgba(90,100,160,${.22 * (1 - n)})`); G.addColorStop(1, 'rgba(90,80,180,0)'); h.fillStyle = G; h.fillRect(0, 0, 256, 256); halo = c } g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; g.drawImage(halo, a - R, b - R, R * 2, R * 2) }
    quietoFijo(n);
    /* solo se copia la parte que se ve */
    { const x0 = Math.max(0, Math.floor(-ox / K)), y0 = Math.max(0, Math.floor(-oy / K)), x1 = Math.min(WW, Math.ceil((W - ox) / K)), y1 = Math.min(WH, Math.ceil((H - oy) / K)), w = x1 - x0, h = y1 - y0; g.imageSmoothingEnabled = !lento; g.imageSmoothingQuality = 'low';
      if (w > 0 && h > 0) g.drawImage(med, x0 * M_, y0 * M_, w * M_, h * M_, ox + x0 * K, oy + y0 * K, w * K, h * K) }
    g.setTransform(K, 0, 0, K, ox, oy); escena(g, n);
    /* pantalla del segundo piso: lo vendido, en vivo */
    const [sx, sy] = px(.49, 11.4, 2.67 + 1.06); g.setTransform(TW * K, -TH * K, 0, ZP * K, ox + sx * K, oy + sy * K); g.textAlign = 'left'; g.textBaseline = 'middle';
    const V = P ? ventas(P, dia) : [], tx = !P ? 'Conectando…' : V.length ? `${pl(suma(V, v => v.cantidad), 'balón', 'balones')} · ${sol(suma(V, v => v.total))}` : 'Aún sin ventas'; g.font = '600 .3px system-ui,sans-serif'; g.fillStyle = '#8FF5EA'; g.fillText(dia && dia !== hoy ? 'Ayer en el depósito' : 'Hoy en el depósito', 1.35, .3); g.font = '800 .52px system-ui,sans-serif'; g.fillStyle = '#F2FFFD'; g.fillText(tx, 1.35, .72, 8.1); 
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (NAV() && !quieto) { for (let i = 0; i < 70; i++) { const v = .02 + (i % 5) * .007, x = ((i * 137.5 + T * .008 * (1 + i % 3) + Math.sin(T / 1300 + i) * 14) % (W / dpr)) * dpr, y = ((i * 61.7 + T * v) % (H / dpr)) * dpr, s = (i % 4 ? 2 : 3) * dpr; g.fillStyle = n > .5 ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.95)'; if (n < .5) { g.fillStyle = 'rgba(120,140,190,.35)'; g.fillRect((x | 0) + dpr, (y | 0) + dpr, s, s); g.fillStyle = '#fff' } g.fillRect(x | 0, y | 0, s, s) } }
    /* etiquetas y globos, en alta resolución */
    const aP = (x, y, z) => { const [a, b] = px(x, y, z); return [ox + a * K, oy + b * K] }; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (esc >= 1.6) [[5, 3.05], [10, 4.05], [45, 5.05]].forEach(([k, x]) => { const [a, b] = aP(x, 12.72, .02); g.font = `800 ${10.5 * dpr}px system-ui,sans-serif`; cj(g, a - 19 * dpr, b - 2 * dpr, 38 * dpr, 15 * dpr, 8 * dpr, '#FFD33D'); g.fillStyle = '#4A1580'; g.fillText(k + ' kg', a, b + 6 * dpr) });
    for (const a of [...ag].sort((a, b) => a.x + a.y - b.x - b.y)) { const [x, y] = aP(a.x + .5 + a.ox, a.y + .5 + a.oy, 0); g.font = `700 ${11 * dpr}px system-ui,sans-serif`; const w = g.measureText(a.A.n).width + 14 * dpr; cj(g, x - w / 2, y + 8 * dpr, w, 17 * dpr, 9 * dpr, a.A.col); g.fillStyle = '#fff'; g.fillText(a.A.n, x, y + 17 * dpr);
      const alto = y - a.A.alto * K;
      if (a.est === 'hace' && !(a.glo && a.glo.h > T)) { const p = Math.min(1, (T - a.t0) / a.dur), w = 46 * dpr; cj(g, x - w / 2 - 2 * dpr, alto - 9 * dpr, w + 4 * dpr, 9 * dpr, 5 * dpr, '#1E1B2E'); cj(g, x - w / 2, alto - 7 * dpr, Math.max(5 * dpr, w * p), 5 * dpr, 3 * dpr, '#5FF2E4') }
      const G = a.glo && a.glo.h > T ? a.glo : null, na = a.fin ? avisos(a).length : 0;
      if (G && !G.t) signo(g, x, alto, G.n, dpr, Math.min(1, (G.h - T) / 250, (2600 - G.h + T) / 140)); else if (!G && na && a.A.k !== abierto) signo(g, x, alto, na, dpr, 1) }
    for (const a of todos()) if (a.emo && a.emo.h > T && !(a.glo && a.glo.h > T)) { const [x, y] = aP(a.x + .5 + a.ox, a.y + .5 + a.oy, 0); gestoG(g, x, y - (a.A ? a.A.alto : 70) * K + (a.sen ? 6 * K : 0), a.emo, dpr) }
    for (const a of todos()) if (a.glo && a.glo.t && a.glo.h > T) { const [x, y] = aP(a.x + .5 + a.ox, a.y + .5 + a.oy, 0); globo(g, x, y - (a.A ? a.A.alto : 72) * K, a.glo.t, a.glo.tipo, dpr, W) }
    globos = globos.filter(q => q.h > T); for (const q of globos) globo(g, ox + q.xy[0] * K, oy + q.xy[1] * K, q.t, '', dpr, W) }
  /* gesto: un globito con un dibujo (café, risa, sueño, balón, moneda). Dice qué pasa sin llenar el mundo de texto */
  const GES = {};
  function gestoG(g, x, y, e, dpr) { const q = e.s + dpr; let c = GES[q]; if (!c) { const [k, h] = lienzo(36 * dpr, 40 * dpr), R = 14 * dpr, m = 18 * dpr; h.imageSmoothingEnabled = true; h.fillStyle = '#1E1B2E'; h.beginPath(); h.arc(m, m, R + dpr, 0, 7); h.moveTo(m - 6 * dpr, m + 12 * dpr); h.lineTo(m, m + 20 * dpr); h.lineTo(m + 6 * dpr, m + 12 * dpr); h.fill(); h.fillStyle = '#fff'; h.beginPath(); h.arc(m, m, R, 0, 7); h.moveTo(m - 4 * dpr, m + 12 * dpr); h.lineTo(m, m + 17.5 * dpr); h.lineTo(m + 4 * dpr, m + 12 * dpr); h.fill();
      if (e.s === 'balon') h.drawImage(IMG.balon, 0, 0, 24, 40, m - 7.8 * dpr, m - 13 * dpr, 15.6 * dpr, 26 * dpr); else if (e.s === 'moneda') { h.fillStyle = '#C98A12'; h.beginPath(); h.arc(m, m, 9 * dpr, 0, 7); h.fill(); h.fillStyle = '#FFD33D'; h.beginPath(); h.arc(m, m, 7.4 * dpr, 0, 7); h.fill(); h.fillStyle = '#A86E08'; h.fillRect(m - 1.2 * dpr, m - 4 * dpr, 2.4 * dpr, 8 * dpr) } else { h.font = `${15 * dpr}px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif`; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = '#1E1B2E'; h.fillText(e.s, m, m + dpr) } GES[q] = c = k }
    const v = Math.min(1, (e.h - T) / 200, (T - e.t0) / 120), w = c.width * Math.max(.3, v), al = c.height * Math.max(.3, v); g.drawImage(c, Math.round(x - w / 2), Math.round(y - al - 2 * dpr + Math.sin(T / 260) * dpr), w, al) }
  /* señal sobre la cabeza: ✓ todo bien · número = avisos · ? no se pudo revisar */
  function signo(g, x, y, n, dpr, k) { const R = 10.5 * dpr * Math.max(.2, k), Y = y - 13 * dpr; g.fillStyle = '#1E1B2E'; g.beginPath(); g.arc(x, Y, R + 1.5 * dpr, 0, 7); g.fill(); g.fillStyle = n === 0 ? '#1FA873' : '#FFD33D'; g.beginPath(); g.arc(x, Y, R, 0, 7); g.fill(); if (k < .5) return;
    if (n === 0) { g.strokeStyle = '#fff'; g.lineWidth = 2.6 * dpr; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 4.5 * dpr, Y + .5 * dpr); g.lineTo(x - 1.2 * dpr, Y + 3.8 * dpr); g.lineTo(x + 4.8 * dpr, Y - 3.6 * dpr); g.stroke() } else { g.fillStyle = '#2A1200'; g.font = `800 ${13 * dpr}px system-ui,sans-serif`; g.fillText(String(n), x, Y + .8 * dpr) } }
  function globo(g, x, y, t, tipo, dpr, W) { g.font = `600 ${12.5 * dpr}px system-ui,sans-serif`; const mx = 200 * dpr, P = t.split(' '), L = ['']; for (const p of P) { const q = L[L.length - 1] + (L[L.length - 1] ? ' ' : '') + p; if (g.measureText(q).width > mx && L[L.length - 1]) L.push(p); else L[L.length - 1] = q }
    if (L.length > 3) { L.length = 3; L[2] += '…' } const w = Math.max(...L.map(l => g.measureText(l).width)) + 18 * dpr, h = L.length * 16 * dpr + 10 * dpr, X = Math.max(w / 2 + 4 * dpr, Math.min(W - w / 2 - 4 * dpr, x)), Y = Math.max(4 * dpr, y - h - 8 * dpr), c = tipo === 'mal' ? '#FFE3B0' : tipo === 'bien' ? '#D6F5E1' : '#fff';
    cj(g, X - w / 2 - dpr, Y - dpr, w + 2 * dpr, h + 2 * dpr, 10 * dpr, '#1E1B2E'); cj(g, X - w / 2, Y, w, h, 9 * dpr, c); g.fillStyle = c; g.beginPath(); g.moveTo(x - 5 * dpr, Y + h - dpr); g.lineTo(x + 5 * dpr, Y + h - dpr); g.lineTo(x, Y + h + 6 * dpr); g.fill(); g.fillStyle = '#1E1B2E'; L.forEach((l, i) => g.fillText(l, X, Y + 13.5 * dpr + i * 16 * dpr)) }
  /* la isla se centra en lo que dejan libre los cuadros de información */
  function medir() { const l = nodo.querySelector('.mq-l'), v = nodo.querySelector('.mq').getBoundingClientRect(), q = l.getBoundingClientRect(), cel = v.width < 900; bordeR = cel || nodo.classList.contains('mq-solo') ? 0 : v.right - q.left; bordeB = cel ? Math.min(v.height * .62, [...nodo.querySelectorAll('.mq-f,.mq-h')].reduce((a, e) => a + e.getBoundingClientRect().height, 0) + 14) : 0 }
  function encuadra(todo) { const r = cv.getBoundingClientRect(); if (!r.width) return; const w = r.width - bordeR, h = r.height - bordeB - (r.width < 900 ? 56 : 0), k = Math.min(w / (WW - 14), h / (WH - 22)); esc = r.width < 900 && todo !== true ? Math.max(k, Math.min(.85, h / WH)) : k; cam = [WW / 2, WH / 2 - (r.width < 900 ? 28 / esc : 0)]; libreCam = false; sigue = '';
    /* en el celular el mundo se ve de cerca y la cámara pasea de agente en agente; con el botón «Ver todo» se aleja */
    auto = !todo && r.width < 900 && !quieto; if (auto) { esc = Math.max(k, 1.3); autoT = 0 } }

  /* 60 cuadros por segundo en la computadora mientras algo se mueve, 30 en el celular y 15 si no pasa nada. Si el equipo no alcanza, baja solo */
  let paso_ = 16;
  function vuelta(t) { raf = 0; if (!nodo || !nodo.isConnected || document.hidden) { ult = 0; return } raf = requestAnimationFrame(vuelta); const min = quieto ? 400 : !vivo && t > camV ? 62 : suave && innerWidth >= 900 ? 13 : 28; if (ult && t - ult < min) return; const real = ult ? t - ult : 0, dt = ult ? Math.min(100, real) : 16; ult = t; paso_ = dt; T += quieto ? 400 : dt; mueve(dt); pinta();
    if (lista && !quieto && !lento && real && real < 1000 && min < 60) { medL += real; if (++nL === 90) { const m = medL / nL; if (suave && innerWidth >= 900) { if (m > 22) suave = false } else if (m > 48) { lento = true; fijoK = '' } medL = nL = 0 } } if (T > prox && lista) traer() }
  const arranca = () => { if (!raf && nodo && nodo.isConnected && !document.hidden) raf = requestAnimationFrame(vuelta) };

  async function traer(manual) { if (cargando || !op) return; cargando = true; prox = T + 3e5; if (manual) pintaLado(); let j = null; try { j = await op.leer() } catch (e) { } cargando = false;
    if (!j || j.error) { errRed = j && j.error === 'permiso' ? 'Esta cuenta no puede ver estos datos.' : 'No hay conexión con la hoja. Lo intento de nuevo en un momento.'; prox = T + 45e3; pintaLado(); return }
    errRed = ''; const ini = !P, hoy0 = hoy; P = j; hoy = (j.cajaTodo && j.cajaTodo.fecha) || new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); if (!dia || dia === hoy0) dia = hoy; ponCamiones(ini); empezar() }
  function ponCamiones(ini) { const n = Math.min(2, (P.rutas || []).filter(r => r.fecha === hoy && !r.cierre).length); if (!camiones.length) camiones = [{ y: 1.2, d: 0 }, { y: 4.2, d: 0 }]; camiones.forEach((c, i) => { c.fuera = i < n; if (ini && quieto) c.d = c.fuera ? 11 : 0 }) }

  /* ===== 5. Pantalla ===== */
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const CSS = `.mq{position:relative;height:calc(100vh - var(--cqh,60px));height:calc(100dvh - var(--cqh,60px));min-height:420px;overflow:hidden;--mc:light-dark(rgba(255,255,255,.93),rgba(22,24,50,.93));--ms:light-dark(#EDEFF7,#2A2D55);--mi:light-dark(#1F1833,#F1EEFB);--mm:light-dark(#554F6B,#B4B0CE);--ml:light-dark(#E0E1EE,#343765);color:var(--mi);font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}.mq *{box-sizing:border-box}
.mq canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}.mq canvas:active{cursor:grabbing}
.mq button{font:700 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;color:inherit;border:0;cursor:pointer;min-height:44px}.mq button:focus-visible{outline:3px solid #FFD84A;outline-offset:2px}
.mq-b{position:absolute;display:flex;gap:4px;background:var(--mc);padding:4px;border-radius:16px;box-shadow:0 6px 20px -8px #2a1b5066}.mq-b button{min-width:44px;padding:0 14px;border-radius:12px;background:none}.mq-b button[aria-pressed=true]{background:#7A33C4;color:#fff}.mq-b.a{left:16px;top:16px}.mq-b.z{left:16px;bottom:16px}.mq-b.z button{padding:0;font-size:20px}.mq-b.z svg{display:block;margin:auto}
.mq-l{position:absolute;right:16px;top:16px;bottom:16px;width:min(330px,40%);display:flex;flex-direction:column;gap:10px;overflow-y:auto;scrollbar-width:thin;pointer-events:none}.mq-l>*{pointer-events:auto}.mq-l>*,.mq-f{flex:none}
.mq-r,.mq-g,.mq-t{background:var(--mc);border-radius:18px;box-shadow:0 6px 20px -10px #2a1b5066}.mq-r{padding:14px 16px}.mq-r b{font-size:20px;line-height:1.2;display:block}.mq-r p{margin:4px 0 0;color:var(--mm);font-size:14px}.mq-r .mq-nt{font-size:12.5px;margin-top:8px;padding-top:8px;border-top:1px solid var(--ml)}.mq-ac{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.mq-ac button{padding:0 14px;border-radius:12px;background:#7A33C4;color:#fff}
.mq-f{display:grid;gap:10px}.mq .mq-g{overflow:hidden}.mq .mq-g>button{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:62px;padding:5px 14px 5px 6px;background:none;font:inherit;text-align:left}.mq-g img{width:50px;height:50px;border-radius:14px;image-rendering:pixelated;object-fit:cover;background:var(--ms)}.mq-g strong{font-size:16px}.mq-g small{display:block;font-size:13px;color:var(--mm);line-height:1.35;margin-top:2px}.mq-g[data-on] {outline:3px solid #FFD84A;outline-offset:-3px}
.mq-n{min-width:28px;height:28px;padding:0 8px;border-radius:99px;display:grid;place-items:center;font-weight:800;font-size:14px;background:#FFD33D;color:#2A1200}.mq-n.ok{background:light-dark(#D5F3E3,#14503A);color:light-dark(#0F5B3C,#8AF0C2)}.mq-n.w{background:var(--ms);color:var(--mm);font-size:12.5px}
.mq-d{padding:0 14px 12px}.mq-d ul{list-style:none;margin:0;padding:0}.mq-d li{padding:9px 0 9px 24px;position:relative;font-size:14px;border-top:1px solid var(--ml)}.mq-d li::before{content:'';position:absolute;left:4px;top:14px;width:10px;height:10px;border-radius:99px;background:var(--ml)}.mq-d li.ok::before{background:#1FA873}.mq-d li.av::before{background:#F28C28;border-radius:2px;rotate:45deg}.mq-d li.ya::before{background:#FFD33D}.mq-d li span{display:block;color:var(--mm);overflow-wrap:anywhere}
.mq-t{padding:12px 16px;font-size:13.5px}.mq-t h3{margin:0 0 6px;font-size:15px;text-transform:none;letter-spacing:0;color:inherit}.mq-t div{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px;padding:4px 0}.mq-t time{color:var(--mm);font-variant-numeric:tabular-nums}
.mq-o{display:block}.mq-solo .mq-l{display:none}
/* angosto: el mundo sigue llenando la pantalla y los agentes van en una fila abajo */
@media(max-width:1100px){.mq-l{width:300px}}
@container mqw (max-width:899px){.mq-l{left:10px;right:10px;top:auto;bottom:10px;width:auto;max-height:62%;gap:8px;overflow:visible}.mq-r:not([data-e]),.mq-t{display:none}.mq-f{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:104px;overflow-x:auto;gap:8px;padding:3px;scrollbar-width:none}.mq .mq-g>button{grid-template-columns:1fr;justify-items:center;text-align:center;gap:4px;padding:8px 4px 10px;position:relative}.mq-g small{display:none}.mq-g strong{font-size:14px}.mq-g .mq-ro{display:none}.mq-g .mq-n{position:absolute;right:6px;top:6px}.mq-g .mq-d{display:none}.mq-h{display:block!important;background:var(--mc);border-radius:18px;padding:4px 0 0;overflow-y:auto;max-height:42vh;box-shadow:0 6px 20px -8px #2a1b5088}.mq-b.a{left:10px;top:10px}.mq-b.z{left:auto;right:10px;top:10px;bottom:auto}.mq-o{display:none}}
.mq .mq-x{position:absolute;right:4px;top:2px;width:44px;background:none;font-size:24px}.mq-h{display:none;position:relative}.mq-h h3{margin:0;padding:10px 14px 8px;font-size:16px;text-transform:none;letter-spacing:0;color:inherit}
.mq-w{container:mqw/inline-size}
html:has(.mq) .cqx-esc{display:none}html:has(.mq) .cqm .cqm-main,html:has(.mq) .cqm-main{padding:0!important;max-width:none;margin:0}html:has(.mq) .cqm-main .cqm-h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
  const retrato = {}; const cara = k => !lista ? 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' : retrato[k] = retrato[k] || (() => { const [c, g] = lienzo(40, 40); g.fillStyle = { uku: '#DCC8F5', cen: '#CDEFDF', hue: '#FFE0BC', cha: '#FBD3DC', qor: '#FFE9A8', pum: '#CBD3EC', kun: '#D9D6EE', tue: '#C6E9EC' }[k]; g.fillRect(0, 0, 40, 40); g.drawImage(IMG.gente, 18, FILA[k] * CH + { uku: 17, cen: 19, hue: 14, cha: 16, qor: 17, pum: 16, kun: 17, tue: 15 }[k], 40, 40, 0, 0, 40, 40); return c.toDataURL() })();
  function pintaLado() { if (!nodo) return; const l = nodo.querySelector('.mq-l'), sc = l.scrollTop, fx = (l.querySelector('.mq-f') || {}).scrollLeft || 0, tot = ag.reduce((s, a) => s + avisos(a).length, 0), fin = P && ag.every(a => a.fin), foco = document.activeElement && l.contains(document.activeElement) ? document.activeElement.dataset.k : '', dT = dia === hoy ? 'hoy' : 'ayer';
    const det = a => `<ul>${a.A.pasos.map((p, i) => { const r = a.R[i]; return !r ? `<li class="${i === a.paso ? 'ya' : ''}">${E(p.t)}</li>` : r.error ? `<li>${E(p.t)}<span>No se pudo revisar.</span></li>` : r.av.length ? r.av.slice(0, 8).map(v => `<li class="av"><b>${E(v.t)}</b><span>${E(v.d)}</span></li>`).join('') + (r.av.length > 8 ? `<li class="av">y ${r.av.length - 8} más</li>` : '') : `<li class="ok">${E(p.t)}<span>${E(r.ok)}</span></li>` }).join('')}</ul>`, sel = ag.find(a => a.A.k === abierto);
    l.innerHTML = `<div class="mq-r"${errRed ? ' data-e' : ''} aria-live="polite"><b>${errRed ? 'Sin datos por ahora' : !P ? 'Abriendo el depósito…' : fin ? (tot ? pl(tot, 'cosa por mirar', 'cosas por mirar') + ' de ' + dT : 'Todo en orden ' + dT) : 'Revisando el día de ' + dT + '…'}</b><p>${errRed ? E(errRed) : fin ? 'Tócalos para ver el detalle. Vuelven a revisar cada 5 minutos.' : 'Cada agente revisa sus datos y lleva su informe al tablero.'}</p><p class="mq-nt">Los clientes, la calle y los descansos son de adorno. Los avisos y la pantalla del edificio sí salen de tus datos.</p><div class="mq-ac">${fin || errRed ? '<button data-k="rev">Revisar ahora</button>' : P ? '<button data-k="ya">Ver resultados ya</button>' : ''}</div></div>`
      + (sel ? `<div class="mq-h"><h3>${sel.A.n} · ${sel.A.rol}</h3><button class="mq-x" data-k="${sel.A.k}" aria-label="Cerrar">×</button><div class="mq-d">${det(sel)}</div></div>` : '')
      + `<div class="mq-f">${ag.map(a => { const n = avisos(a).length, on = abierto === a.A.k, p = a.A.pasos[a.paso]; return `<div class="mq-g"${on ? ' data-on' : ''}><button data-k="${a.A.k}" aria-expanded="${on}"><img alt="" src="${cara(a.A.k)}"><span><strong>${a.A.n}</strong><span class="mq-ro"> · ${a.A.rol}</span><small>${a.fin ? 'Informe entregado' : p && P ? E(p.t) : P && a.paso >= a.A.pasos.length ? 'Llevando su informe' : E(a.A.bio)}</small></span><span class="mq-n ${n ? '' : a.fin ? 'ok' : 'w'}">${n || (a.fin ? '✓' : `${Math.min(a.R.filter(Boolean).length, a.A.pasos.length)}/${a.A.pasos.length}`)}</span></button>${on ? `<div class="mq-d">${det(a)}</div>` : ''}</div>` }).join('')}</div>`
      + (notas.length ? `<div class="mq-t"><h3>Lo último</h3>${notas.slice(0, 5).map(x => `<div><time>${x.h}</time><span><b style="color:light-dark(${mez(x.c, '#000000', .1)},${mez(x.c, '#ffffff', .5)})">${x.a}</b> ${E(x.t)}</span></div>`).join('')}</div>` : '');
    l.scrollTop = sc; l.querySelector('.mq-f').scrollLeft = fx; nodo.querySelectorAll('[data-dia]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.dia === 'hoy') === (dia === hoy || !dia)));
    if (cv && cv.width) medir();
    if (foco) { const b = l.querySelector(`[data-k="${foco}"]`); b && b.focus({ preventScroll: true }) } }
  function elegir(k) { abierto = abierto === k ? '' : k; sigue = abierto; if (abierto) { libreCam = true; const a = ag.find(a => a.A.k === k); decir(a, a.fin ? (avisos(a).length ? 'Mira lo que encontré' : 'Por aquí, todo bien') : '¡Aquí, trabajando!') } else if (!sigue) encuadra(); pintaLado() }
  const aMundo = (X, Y) => { const r = cv.getBoundingClientRect(); return [(X - r.left - (r.width - bordeR) / 2) / esc + cam[0], (Y - r.top - (r.height - bordeB) / 2) / esc + cam[1]] };
  function toque(X, Y) { const [x, y] = aMundo(X, Y), di = (xy, t, ms) => { globos = [{ xy, t, h: T + (ms || 2800) }] };
    if (zorro && !zorro.susto) { const [a, b] = px(zorro.x, zorro.y); if (Math.abs(x - a) < 20 && y > b - 72 && y < b + 8) { zorro.susto = 1; zorro.p = [[5.5, 23]]; di([a, b - 70], zorro.lleva ? '¡Está bien, lo devuelvo!' : '¡Me descubriste!'); return } }
    for (const a of [...ag].sort((a, b) => b.x + b.y - a.x - a.y)) { const [i, j] = px(a.x + .5, a.y + .5); if (Math.abs(x - i) < 17 && y > j - 68 && y < j + 12) return elegir(a.A.k) }
    for (const c of gen) { const [i, j] = px(c.x + .5, c.y + .5); if (Math.abs(x - i) < 15 && y > j - 66 && y < j + 8) return di([i, j - 70], c.lleva ? '¡Ya tengo mi gas!' : DICE[Math.random() * DICE.length | 0]) }
    for (const c of camiones) { if (c.d > .5) continue; const [i, j] = px(14.4, c.y + .8, .6); if (Math.abs(x - i) < 48 && Math.abs(y - j) < 34) return di([i, j - 34], 'Este camión está en casa') }
    const [p, q] = px(7.1, 17.5, .5); if (Math.abs(x - p) < 40 && Math.abs(y - q) < 26 && P) { const n = suma(ventas(P, dia), v => v.cantidad); return di([p, q - 26], n ? `Vacíos del día. Vendimos ${pl(n, 'balón', 'balones')} en el depósito.` : 'Aquí se apilan los vacíos del día.', 3400) }
    const [t, u] = px(8.5, 6.2, 1.1); if (Math.abs(x - t) < 36 && Math.abs(y - u) < 28) { const n = ag.reduce((s, a) => s + avisos(a).length, 0); return di([t, u - 26], n ? `${pl(n, 'nota', 'notas')} en el tablero` : 'Tablero limpio') }
    for (const [a, b, z, rx, ry, tx] of TOCA) { const [i, j] = px(a, b, z); if (Math.abs(x - i) < rx && Math.abs(y - j) < ry && (NAV() || !/Navidad|noche|derrite/.test(tx))) return di([i, j - ry], tx, 3000) } }
  function acercar(k, X, Y) { const r = cv.getBoundingClientRect(), x = X == null ? 0 : X - r.left - (r.width - bordeR) / 2, y = Y == null ? 0 : Y - r.top - (r.height - bordeB) / 2, e = Math.max(.28, Math.min(5, esc * k)); cam[0] += x / esc - x / e; cam[1] += y / esc - y / e; esc = e; libreCam = true; camV = performance.now() + 400 }

  function crear() { nodo = document.createElement('div'); nodo.className = 'mq-w'; nodo.innerHTML = `<style>${CSS}</style><div class="mq"><canvas role="img" aria-label="Maqueta del depósito de Coquito, la calle con clientes y la casa de descanso, con los siete agentes"></canvas><div class="mq-b a"><button data-dia="hoy" aria-pressed="true">Hoy</button><button data-dia="ayer" aria-pressed="false">Ayer</button></div><div class="mq-b z"><button data-z="+" aria-label="Acercar">+</button><button data-z="-" aria-label="Alejar">−</button><button data-z="0" aria-label="Ver todo"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4"/></svg></button><button class="mq-o" data-z="p" aria-pressed="false" aria-label="Ocultar o mostrar los cuadros de información" title="Ver solo el mundo"><svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="1.5" y="2" width="17" height="14" rx="3"/><path d="M12.5 2v14"/></svg></button></div><div class="mq-l"></div></div>`;
    cv = nodo.querySelector('canvas'); cx = cv.getContext('2d');[capa, cq] = lienzo(WW, WH);[med, mq] = lienzo(2, 2);[est, eg] = lienzo(170, 150, { willReadFrequently: true });[mas, mg] = lienzo(170, 150, { willReadFrequently: true }); fijoK = ''; mD = mg.createImageData(170, 150); quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; nacer(); sale = 5e4;
    cargarDibujos().then(() => { prox = 0; pintaLado() }, () => { errArte = true });
    nodo.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (k === 'rev') { P && !errRed ? traer(true) : traer(true); return } if (k === 'ya') return terminarYa(); if (k) return elegir(k); if (b.dataset.z) return b.dataset.z === 'p' ? (b.setAttribute('aria-pressed', nodo.classList.toggle('mq-solo')), medir(), encuadra()) : b.dataset.z === '0' ? (abierto = '', encuadra(!libreCam ? auto : true), pintaLado()) : (sigue = '', acercar(b.dataset.z === '+' ? 1.3 : 1 / 1.3)); if (b.dataset.dia && P) { dia = b.dataset.dia === 'hoy' ? hoy : otroDia(hoy, -1); empezar() } });
    const D = new Map(); let mov = 0, dist = 0; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); mov = D.size > 1 ? 99 : 0; dist = 0 });
    cv.addEventListener('pointermove', e => { const a = D.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY]; D.set(e.pointerId, n); if (D.size === 2) { const [p, q] = [...D.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist) acercar(d / dist, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); dist = d; sigue = ''; return } mov += Math.abs(n[0] - a[0]) + Math.abs(n[1] - a[1]); if (mov > 6) { cam[0] -= (n[0] - a[0]) / esc; cam[1] -= (n[1] - a[1]) / esc; cam[0] = Math.max(0, Math.min(WW, cam[0])); cam[1] = Math.max(0, Math.min(WH, cam[1])); libreCam = true; sigue = ''; camV = performance.now() + 400 } });
    const fin = e => { if (D.delete(e.pointerId) && e.type === 'pointerup' && mov <= 6) toque(e.clientX, e.clientY); dist = 0 }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); acercar(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY) }, { passive: false });
    document.addEventListener('visibilitychange', arranca) }

  return {
    /* host: dónde va · o.leer(): promesa con los datos del panel · o.hora: hora fija (solo pruebas) */
    montar(host, o) { op = o; if (!nodo) crear(); host.appendChild(nodo); pintaLado(); medir(); arranca() },
    /* al salir de la cuenta no queda ningún dato en memoria */
    olvidar() { P = null; dia = hoy = ''; notas = []; abierto = ''; prox = 0; ag.forEach(a => { a.R = []; a.fin = false; a.paso = -1; a.gr = null; a.sirve = null; a.sen = 0; a.tx = a.ty = 0; a.cosa = '' }); gen = []; grupos = []; colas = { cha: [], uku: [] }; moto = null; fijoK = ''; if (nodo) nodo.remove() },
    revisar, AGENTES, compras, _ver: () => ({ ag, T, P, zorro, camiones, gen, grupos, moto, colas, lento, suave, M_, vivo }), _SITIOS: SITIOS, _busca: busca, _vida: { irA, juntos, cafe, siesta, llega, mira: (x, y, e) => { cam = [...px(x, y)]; esc = e; libreCam = true; sigue = '' }, moto: () => { proxMoto = 0 } }, _zorro: () => { sale = 0 }
  };
})();
