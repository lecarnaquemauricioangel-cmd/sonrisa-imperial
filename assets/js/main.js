/* Sonrisa Imperial — interacciones de la landing */
(function () {
  'use strict';

  /* ---------- Año del footer ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Header con sombra al hacer scroll ---------- */
  var header = document.getElementById('header');
  var onScroll = function () {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');

  var closeNav = function () {
    nav.classList.remove('is-open');
    toggle.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', closeNav);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav();
  });

  /* ---------- Reveal al entrar en pantalla ---------- */
  var targets = document.querySelectorAll('.section__head, .card, .split__text, .stats, .booking__aside, .form, .hero__content, .hero__card');

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });

    targets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
      io.observe(el);
    });
  }

  /* ---------- Formulario de cita ---------- */
  var form = document.getElementById('bookingForm');
  if (!form) return;

  var status = document.getElementById('formStatus');
  var submitBtn = document.getElementById('submitBtn');
  var fecha = document.getElementById('fecha');

  /* No permitir fechas pasadas; sugerir el día siguiente */
  var hoy = new Date();
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  fecha.min = iso(hoy);
  var maxDate = new Date(hoy.getTime());
  maxDate.setMonth(maxDate.getMonth() + 6);
  fecha.max = iso(maxDate);

  var rules = {
    nombre: function (v) {
      if (!v.trim()) return 'Escribe tu nombre.';
      if (v.trim().length < 3) return 'El nombre es demasiado corto.';
      return '';
    },
    telefono: function (v) {
      var digits = v.replace(/\D/g, '');
      if (!digits) return 'Escribe un teléfono de contacto.';
      if (digits.length < 8) return 'El teléfono debe tener al menos 8 dígitos.';
      return '';
    },
    email: function (v) {
      if (!v.trim()) return 'Escribe tu correo.';
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim())) return 'Revisa el formato del correo.';
      return '';
    },
    servicio: function (v) {
      return v ? '' : 'Selecciona el motivo de la cita.';
    },
    fecha: function (v) {
      if (!v) return 'Elige una fecha.';
      if (v < fecha.min) return 'La fecha no puede ser anterior a hoy.';
      return '';
    },
    privacidad: function (_, el) {
      return el.checked ? '' : 'Necesitamos tu autorización para contactarte.';
    }
  };

  var setError = function (el, message) {
    var field = el.closest('.field');
    var slot = form.querySelector('[data-error-for="' + el.id + '"]');
    if (!field) return;
    field.classList.toggle('has-error', Boolean(message));
    if (slot) slot.textContent = message;
  };

  var validateField = function (el) {
    var rule = rules[el.id];
    if (!rule) return true;
    var message = rule(el.value, el);
    setError(el, message);
    return !message;
  };

  Object.keys(rules).forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('blur', function () { validateField(el); });
    el.addEventListener('input', function () {
      if (el.closest('.field').classList.contains('has-error')) validateField(el);
    });
    el.addEventListener('change', function () { validateField(el); });
  });

  var showStatus = function (message, ok) {
    status.textContent = message;
    status.className = 'form__status is-visible ' + (ok ? 'is-ok' : 'is-error');
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var firstInvalid = null;
    Object.keys(rules).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !validateField(el) && !firstInvalid) firstInvalid = el;
    });

    if (firstInvalid) {
      showStatus('Revisa los campos marcados para continuar.', false);
      firstInvalid.focus();
      return;
    }

    status.className = 'form__status';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando…';

    /* Se envía como formulario clásico. Primero a la función serverless
       (Vercel); si ese endpoint no existe, a agendar.php (XAMPP o un hosting
       con PHP). Ambos responden el mismo JSON. */
    var opciones = {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams(new FormData(form)).toString()
    };

    var enviar = function (destinos) {
      return fetch(destinos[0], opciones).then(function (res) {
        if (res.status === 404 && destinos.length > 1) return enviar(destinos.slice(1));

        return res.text().then(function (texto) {
          /* Solo damos la cita por buena si la respuesta es JSON con ok:true.
             Cualquier otra cosa (página de error, HTML, 403) es un fallo. */
          var data;
          try {
            data = JSON.parse(texto);
          } catch (e) {
            throw new Error('No se pudo registrar la solicitud.');
          }
          if (!data.ok) throw new Error(data.error || 'No se pudo registrar la solicitud.');
          return data;
        });
      });
    };

    enviar([form.action, 'agendar.php'])
      .then(function () {

        var nombre = document.getElementById('nombre').value.trim().split(' ')[0];
        form.classList.add('is-sent');
        showStatus('¡Gracias, ' + nombre + '! Recibimos tu solicitud y te contactamos para confirmar la cita.', true);
        status.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function (err) {
        showStatus(err.message + ' Escríbenos al +52 55 5555 5555.', false);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirmar solicitud';
      });
  });
})();
