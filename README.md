# 🦷 Sonrisa Imperial — Landing page de clínica dental

Landing de una sola página para una clínica dental, pensada para **un único objetivo: que el visitante agende una cita**. Se adapta a celulares y funciona tanto en un hosting con PHP como en **Vercel**.

## ✨ Características

- **Diseño adaptable** a celulares, tablets y escritorio, con menú móvil y animaciones al hacer scroll.
- **Formulario de citas** validado **en el navegador y en el servidor**, con un campo trampa (*honeypot*) contra bots.
- **Dos backends con la misma respuesta JSON**, así el frontend no cambia:
  - **PHP** (`agendar.php`): guarda cada cita en `data/citas.csv`, que se abre directo en Excel con los acentos bien.
  - **Vercel** (`api/agendar.js`): función serverless que valida la cita y envía un aviso por correo con [Resend](https://resend.com).
- **Cabeceras de seguridad** y caché de recursos configuradas en `vercel.json`.

## 🧰 Tecnologías

HTML5 · CSS3 · JavaScript · PHP · Vercel Functions · Resend

## 📁 Estructura

```
index.html              Página completa (hero, servicios, nosotros, formulario, footer)
agendar.php             Recibe el formulario, valida y guarda la solicitud (hosting con PHP)
api/agendar.js          Lo mismo como función serverless de Vercel
assets/css/styles.css   Estilos (colores de marca en :root)
assets/js/main.js       Menú móvil, animaciones y validación del formulario
data/.htaccess          Bloquea el acceso web a la carpeta de citas
vercel.json             Redirección del formulario, cabeceras y caché
```

## ▶️ Cómo verla en local

Con XAMPP (Apache encendido), abre `http://localhost/primera%20landing%20page/`.

O con el servidor de PHP:

```bash
php -S localhost:8123
```

## ☁️ Desplegar en Vercel

```bash
npx vercel --prod
```

Para recibir las citas por correo, añade en **Vercel → Settings → Environment Variables**:

| Variable | Para qué |
|---|---|
| `RESEND_API_KEY` | Clave de Resend para enviar el aviso |
| `CLINICA_EMAIL` | Correo que recibe las citas |
| `REMITENTE_EMAIL` | *(opcional)* Remitente propio con dominio verificado |

Sin esas variables el formulario sigue funcionando y la cita queda en los logs de Vercel.

---

👤 **Angel Lecarnaque** · [GitHub](https://github.com/lecarnaquemauricioangel-cmd) · [LinkedIn](https://www.linkedin.com/in/angel-lecarnaque-53483044b)
