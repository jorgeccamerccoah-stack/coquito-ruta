/* ¿Para cuántos días alcanza el gas?: último conteo de llenos − lo vendido después + cargas anotadas, entre lo que se vende por día.
   La cuenta la hace el servidor (consulta «alcanza»). La oficina ve solo los días: no cuántos balones debería haber (el conteo es a ciegas); el dueño ve todo.
   Lo usan admin.html (Inicio y Conteo del depósito) y dueno.html (Resumen). Usa esc, fP y CQ de cada página. Solo mira. */
window.CQAlc = (() => {
  const S = { d: null, t: 0, va: 0, no: 0 }, T = ['10', '5', '45'], POCO = 3, VIEJO = 7;
  const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }), dif = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5), n0 = n => Math.round(n).toLocaleString('es-PE');
  const cuando = d => { const x = new Date(hoy() + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + Math.floor(d)); return x.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).replace(',', '') };
  const dTx = d => d < 1 ? 'menos de 1 día' : (x => x === 1 ? '1 día' : x + ' días')(Math.floor(d));
  async function pide(tk, listo) { if (S.no || S.va || (S.d && Date.now() - S.t < 9e5)) return; S.va = 1; let j = null; try { j = await CQ.get({ accion: 'alcanza', token: tk }) } catch (e) { } S.va = 0; S.t = Date.now(); if (j && j.prom) { S.d = j; if (listo) listo() } else if (j && j.error) S.no = 1 }
  const viejo = () => S.d && S.d.conteo ? dif(S.d.conteo.fecha, hoy()) : null;
  /* tamaños que de verdad se venden y tienen conteo */
  const filas = () => !S.d || !S.d.conteo ? [] : T.filter(t => S.d.prom[t] > 0 && S.d.dias[t] !== null).map(t => ({ t, d: S.d.dias[t], p: S.d.prom[t] }));
  const nivel = d => d <= POCO ? 'bad' : d <= POCO + 2 ? 'warn' : 'good';
  function css() { if (document.getElementById('alc-css')) return; const s = document.createElement('style'); s.id = 'alc-css'; s.textContent = `.alc{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-top:10px}.alc>div{border:1px solid var(--line);border-radius:14px;padding:11px 14px}.alc b{display:block;font-size:22px;line-height:1.25}.alc small,.alc span{display:block;font-size:13.5px;opacity:.85}.alc .bad{border-color:#DC2626}.alc .bad b{color:light-dark(#B91C1C,#FCA5A5)}.alc .warn{border-color:#E8A33D}.alc .warn b{color:light-dark(#92400E,#FCD34D)}.alc .good b{color:light-dark(#15803D,#86EFAC)}`; document.head.appendChild(s) }
  const dentro = du => {
    const D = S.d, F = filas(), v = viejo(); if (!D.conteo) return '<p class="mut" style="margin:6px 0 0">Sale solo después del primer conteo.</p>';
    return (F.length ? `<div class="alc">${F.map(x => `<div class="${nivel(x.d)}"><span>${x.t} kg</span><b>${dTx(x.d)}</b><small>${x.d < 1 ? 'se acaba hoy' : 'hasta el ' + esc(cuando(x.d))}</small>${du && D.quedan ? `<small>quedan ${n0(D.quedan[x.t])} · salen ${n0(x.p)} por día</small>` : ''}</div>`).join('')}</div>` : '')
      + `<p class="${v >= VIEJO ? 'bad' : 'mut'}" style="margin:8px 0 0">${v >= VIEJO ? `Conteo de hace ${v} días: vuelve a contar.` : `Según el conteo del ${esc(fP(D.conteo.fecha))}.`}</p>`
  };
  return {
    pide, dato: () => S.d, olvida() { S.t = 0; S.d = null },
    /* tarjeta completa: Conteo del depósito y Resumen del dueño */
    html(du) { if (!S.d || (!S.d.conteo && du)) return ''; css(); return `<div class="card"><h3 style="margin-top:0">Gas para…</h3>${dentro(du)}</div>` },
    /* solo lo urgente, para «Para atender» de Inicio */
    aviso() { const F = filas().filter(x => x.d <= POCO); if (F.length && viejo() < VIEJO) { const m = F.sort((a, b) => a.d - b.d)[0]; return [Math.floor(m.d) || '!', (m.d < 1 ? 'Se acaba hoy el gas de ' : (Math.floor(m.d) === 1 ? 'día' : 'días') + ' de gas de ') + m.t + ' kg: pide a Llamagas', 'cnt', 'Ver', 'dep'] } return null }
  }
})();
