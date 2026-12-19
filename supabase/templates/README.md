# Plantillas de correo de Supabase Auth

Correos que envía Supabase Auth (por el SMTP propio de Resend, remitente
`no-responder@motorepuestoscanos.com`). Diseño y textos aprobados por el usuario el 19-dic-2026.
Supabase alojado **no lee estos archivos**: se pegan a mano en el dashboard. Si se cambia uno aquí,
hay que volver a pegarlo.

| Archivo         | Plantilla en Supabase | Asunto                                           | Se envía cuando                                                                              |
| --------------- | --------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `recovery.html` | **Reset password**    | `Crea tu nueva contraseña · Motorepuestos Canos` | Alguien pide el enlace en `/admin/recuperar-clave` (`resetPasswordForEmail`).                |
| `invite.html`   | **Invite user**       | `Te invitamos al panel de Motorepuestos Canos`   | Accesos invita a un empleado (Edge Function `panel-accesos`) o se invita desde el dashboard. |

Las demás plantillas (Confirm signup, Magic link, Change email address, Reauthentication) y los
avisos de seguridad **no se usan**: el registro está apagado, el panel entra solo con contraseña y
no se cambia el correo. Se dejan como están.

## Variables

- `{{ .ConfirmationURL }}`: enlace de un solo uso. Aparece cuatro veces: botón, botón para Outlook de
  escritorio (VML), y el enlace en texto (dirección y texto visible). Termina en
  `/admin/definir-clave` (recuperación y Accesos pasan `redirectTo`; desde el dashboard vuelve a la
  Site URL y `AuthCallbackRedirect` lleva a esa misma página).
- `{{ .Email }}`: la cuenta.
- `{{ .Data.display_name }}`: nombre visible (`user_metadata.display_name`). Lo tienen los empleados
  creados desde Accesos; los administradores invitados desde el dashboard no, y el saludo queda en
  «Hola:» (`{{ if .Data.display_name }}…{{ else }}Hola:{{ end }}`).

## Plazo del enlace

Los dos correos dicen «vence en 24 horas»: debe coincidir con **Email OTP Expiration** en
_Authentication → Sign In / Providers → Email_ (86400 s desde el 19-dic). Si cambia ese valor, se
cambian los textos aquí, la constante de `supabase/tests/email-templates.test.ts` y se vuelven a
pegar.

## Imágenes

Solo los logos de `public/correo/` (PNG 360 × 168, se muestran a 180 × 84), con URL absoluta del
dominio: `logo-canos-correo-claro.png` (letras negras sobre recuadro claro, por defecto y para Gmail,
que invierte los colores en su app pero no las imágenes) y `logo-canos-correo-oscuro.png` (letras
blancas, para Apple Mail y Outlook.com en modo oscuro, que leen `prefers-color-scheme`). Salen de
los originales de `data/contenido/` (`canoslogo2.png` y `canoslogo1.png`). Deben estar publicados en
el dominio **antes** de pegar las plantillas. Sin rastreo ni imágenes de otros dominios.

## Texto plano

Supabase alojado tiene un solo campo HTML por plantilla: no admite versión de texto plano.

## Cómo pegarlas

1. Supabase → proyecto `uqcqafnyiguwrgykbqxx` → _Authentication → Emails → Templates_.
2. Pestaña **Reset password**: en _Subject_ el asunto de la tabla; en _Message body_ (vista de
   código, no la vista previa) borrar todo y pegar el contenido completo de `recovery.html`
   (desde `<!DOCTYPE html>` hasta `</html>`). _Save changes_.
3. Pestaña **Invite user**: lo mismo con `invite.html` y su asunto.
4. Probar (ver `supabase/README.md`, «Plantillas de correo»).

`supabase/tests/email-templates.test.ts` (corre con `npm test`) revisa las variables, que las imágenes
sean del dominio y existan en `public/correo/`, los enlaces y el plazo. Prettier no las formatea
(`.prettierignore`): los comentarios condicionales de Outlook son frágiles.
