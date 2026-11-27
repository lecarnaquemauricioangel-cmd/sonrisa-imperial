/**
 * Sonrisa Imperial — recepción de solicitudes de cita (función serverless).
 *
 * Vercel la publica en /api/agendar y vercel.json redirige /agendar.php hacia
 * aquí, de modo que el formulario no necesita saber dónde está corriendo.
 *
 * Variables de entorno (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY   Clave de https://resend.com para enviar el aviso por correo.
 *   CLINICA_EMAIL    Correo que recibe las citas.
 *   REMITENTE_EMAIL  Opcional. Remitente verificado; por defecto usa el de pruebas de Resend.
 */

const SERVICIOS = [
  'Valoración general',
  'Limpieza dental',
  'Ortodoncia',
  'Estética dental',
  'Implantes',
  'Urgencia / dolor',
];

function limpiar(valor, max) {
  return String(valor == null ? '' : valor)
    .replace(/<[^>]*>/g, '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, max);
}

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

async function enviarCorreo(cita) {
  const clave = process.env.RESEND_API_KEY;
  const destino = process.env.CLINICA_EMAIL;
  if (!clave || !destino) return { enviado: false, motivo: 'sin configurar' };

  const texto = [
    `Nombre:          ${cita.nombre}`,
    `Teléfono:        ${cita.telefono}`,
    `Correo:          ${cita.email}`,
    `Motivo:          ${cita.servicio}`,
    `Fecha preferida: ${cita.fecha}`,
    `Horario:         ${cita.horario}`,
    `Comentarios:     ${cita.mensaje || '—'}`,
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${clave}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.REMITENTE_EMAIL || 'Sonrisa Imperial <onboarding@resend.dev>',
        to: [destino],
        reply_to: cita.email,
        subject: `Nueva cita — ${cita.nombre} (${cita.fecha})`,
        text: texto,
      }),
    });

    if (!res.ok) {
      return { enviado: false, motivo: `resend ${res.status}: ${await res.text()}` };
    }
    return { enviado: true };
  } catch (err) {
    return { enviado: false, motivo: String(err) };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Método no permitido.' });
    return;
  }

  const cuerpo = req.body || {};

  // Trampa anti-bots: si viene rellena, respondemos bien pero no registramos nada.
  if (cuerpo.website) {
    res.status(200).json({ ok: true });
    return;
  }

  const cita = {
    nombre: limpiar(cuerpo.nombre, 120),
    telefono: limpiar(cuerpo.telefono, 30),
    email: limpiar(cuerpo.email, 120),
    servicio: limpiar(cuerpo.servicio, 60),
    fecha: limpiar(cuerpo.fecha, 10),
    horario: limpiar(cuerpo.horario, 40),
    mensaje: limpiar(cuerpo.mensaje, 800),
    privacidad: Boolean(cuerpo.privacidad),
  };

  const campos = [];
  if (cita.nombre.length < 3) campos.push('nombre');
  if (cita.telefono.replace(/\D/g, '').length < 8) campos.push('telefono');
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(cita.email)) campos.push('email');
  if (!SERVICIOS.includes(cita.servicio)) campos.push('servicio');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cita.fecha) || cita.fecha < hoyISO()) campos.push('fecha');
  if (!cita.privacidad) campos.push('privacidad');

  if (campos.length) {
    res.status(422).json({ ok: false, error: 'Algunos datos no son válidos.', campos });
    return;
  }

  const correo = await enviarCorreo(cita);

  // Respaldo: queda registrada en los logs de Vercel aunque falle el correo.
  console.log('[cita]', JSON.stringify({ ...cita, correo }));

  if (!correo.enviado && correo.motivo !== 'sin configurar') {
    console.error('[cita] fallo al enviar el aviso:', correo.motivo);
  }

  res.status(200).json({ ok: true, mensaje: 'Solicitud registrada.' });
};
