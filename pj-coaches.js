/* ============================================================
   FEROCIA PLAYER PORTAL — Coaches (Account)
   SQL 157 (16 de diciembre) — revisión de seguridad 156, decisión 1A.

   Un coach que usa el código de jugador ya no ve los datos del
   jugador hasta que el jugador ACEPTA aquí.
     · "Requests": coaches que piden permiso → Accept / Not now.
     · "Coaches with access": los que ya pueden ver sus datos →
       Remove (el coach sigue viendo a quien juegue en sus propias
       escaleras o torneos; así lo explica el texto).
   Todo lo decide la base (portal_coaches, portal_coach_responder,
   portal_coach_quitar); esta pieza sólo pinta y llama.
   ============================================================ */

(function () {
  'use strict';

  const P = window.FerociaPortal;
  if (!P) return;
  const { sb, h } = P;
  const $ = (id) => document.getElementById(id);

  const ERRORES = { not_found: 'That request is no longer open.' };
  const textoError = (err) => P.errorTexto(err, ERRORES);

  async function rpc(fn, args) {
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) throw error;
    return data;
  }

  /* Un botón: mientras trabaja, los dos de la fila quedan apagados. */
  function boton(texto, clase, etiqueta, alPulsar) {
    const b = h('button', { type: 'button', class: clase, text: texto, 'aria-label': etiqueta });
    b.addEventListener('click', async () => {
      const fila = b.closest('li');
      const todos = fila ? fila.querySelectorAll('button') : [b];
      todos.forEach((x) => { x.disabled = true; });
      try { await alPulsar(); } catch (e) {
        todos.forEach((x) => { x.disabled = false; });
        P.aviso(textoError(e), true);
      }
    });
    return b;
  }

  function pintar(d) {
    const pend = (d && d.pending) || [];
    const acceso = (d && d.access) || [];
    $('st-coach-req').replaceChildren(...pend.map((c) => h('li', null,
      h('b', { text: c.coach }),
      boton('Accept', 'gm-btn-lime gm-btn-sm', `Accept ${c.coach}`, async () => {
        pintar(await rpc('portal_coach_responder', { p_coach_id: c.coach_id, p_accept: true }));
        P.aviso(`${c.coach} can now see your player details.`);
      }),
      boton('Not now', 'gm-btn-quiet gm-btn-sm', `Decline ${c.coach}`, async () => {
        pintar(await rpc('portal_coach_responder', { p_coach_id: c.coach_id, p_accept: false }));
        P.aviso(`You declined ${c.coach}. They aren't told.`);
      }))));
    $('st-coach-acc').replaceChildren(...acceso.map((c) => h('li', null,
      h('b', { text: c.coach }),
      boton('Remove', 'gm-btn-quiet gm-btn-sm', `Remove access for ${c.coach}`, async () => {
        pintar(await rpc('portal_coach_quitar', { p_coach_id: c.coach_id }));
        P.aviso(`${c.coach} no longer has access to your details.`);
      }))));
    $('st-coach-req-wrap').hidden = !pend.length;
    $('st-coach-acc-wrap').hidden = !acceso.length;
    $('st-coaches').hidden = !pend.length && !acceso.length;
  }

  async function cargar() {
    try { pintar(await rpc('portal_coaches')); } catch (e) {
      /* Sin el SQL 157 o sin ficha vinculada: la sección no se muestra. */
      $('st-coaches').hidden = true;
    }
  }
  P.alEntrar('settings', cargar);
})();
