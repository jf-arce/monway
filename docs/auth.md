# Autenticación

Sesión de Django con cookies, servida por django-allauth en modo headless. No hay JWT ni refresh tokens, y el frontend no guarda nada en `localStorage`.

## Cookies

| Cookie | Para qué | La lee JavaScript |
|---|---|---|
| `sessionid` | Identifica la sesión. Es un valor al azar, los datos están en la base | No (`HttpOnly`) |
| `csrftoken` | Prueba que el pedido salió de la app | Sí |

El frontend lee `csrftoken` (`frontend/src/lib/csrf.ts`) y la copia en el header `X-CSRFToken`. Django lo exige en los `POST` y `DELETE`, para que otro sitio no pueda usar la sesión: puede hacer que el navegador mande las cookies, pero no leerlas.

Con `DEBUG` apagado las dos son `Secure`. Las cookies, CORS y la duración se configuran en `backend/config/settings.py`.

## Flujo

Las rutas cuelgan de `/_allauth/browser/v1/auth/`.

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    F->>B: GET session
    B-->>F: 401 y cookie csrftoken
    F->>B: POST login o signup (X-CSRFToken)
    B-->>F: 200, cookie sessionid y csrftoken nuevo
    F->>B: GET session
    B-->>F: 200 con el usuario
    F->>B: DELETE session (X-CSRFToken)
    B-->>F: 401, sesión borrada
```

- Un 401 en `GET session` significa que no hay sesión. En `DELETE session` es la respuesta de éxito.
- Un 409 en `login` o `signup` significa que ya había una sesión abierta, y se sigue adelante.
- El router pide la sesión antes de mostrar una pantalla (`frontend/src/app/router.tsx`): las pantallas de la app exigen sesión y las de acceso redirigen a `/personal/home` si ya hay una.
- La respuesta queda en caché hasta entrar o salir. Al salir se vacía toda la caché.

## Duración

30 días desde que se inicia sesión, sin renovarse con el uso (`SESSION_COOKIE_AGE`). Así una sesión robada no dura más que eso, y se sigue la recomendación del NIST de volver a pedir la contraseña como máximo cada 30 días.

Antes de vencer, la sesión se corta al cerrarla, al borrarla de la base o, para las demás sesiones de la cuenta, al cambiar la contraseña.

## Por qué sesión y no JWT

Hay un solo backend, así que no hace falta validar al usuario sin consultar la base. Con sesión el acceso se corta al instante y no hay que resolver rotación ni revocación de tokens.

## Datos del registro

- **Contraseña:** mínimo 8 caracteres, una mayúscula y un número. El backend además rechaza las comunes, las numéricas y las parecidas al email, nombre o apellido.
- **Teléfono:** opcional y sin verificar. Se valida con `phonenumbers` y se guarda en formato E.164. A un celular argentino se le agrega el 9 si falta y se le exige la característica.

Las reglas están en `backend/apps/users/validators.py` y los campos extra en `backend/apps/users/forms.py`. El formulario adelanta algunas en `frontend/src/features/auth/schemas/auth-schemas.ts`. Cómo se arman los formularios está en [design.md](design.md#formularios).

La comparación con los datos de la cuenta se hace en `forms.py`, porque el registro headless de allauth valida la contraseña sin usuario y el validador de Django solo no alcanza.

## Google

El navegador manda un formulario (no un `fetch`, porque se va a Google) a `/_allauth/browser/v1/auth/provider/redirect` con `provider=google`, `process=login`, `callback_url` y `csrfmiddlewaretoken`. Google vuelve a `/accounts/google/login/callback/`, el backend abre la sesión y redirige a `callback_url`. Si falla o se cancela, agrega `?error=` a esa URL y el login muestra el aviso (`features/auth/components/google-sign-in.tsx`). El botón está solo en el login y sirve también para registrarse.

- Quien entra por primera vez queda registrado con el nombre y apellido de Google, sin teléfono ni contraseña.
- Si el email ya tenía cuenta, entra a esa, queda vinculada y **se le borra la contraseña**, porque sin verificación de email pudo haberla creado otra persona. Vale también para el usuario del panel.

Para activarlo hay que crear en Google Cloud Console un ID de cliente OAuth de tipo "Aplicación web", con la URI de redirección `http://localhost:5173/accounts/google/login/callback/`, y cargar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `backend/.env`.

## Volver a una invitación

La pantalla `/invite/:token` es pública: muestra la invitación (hogar, rol y nombre de pila de quien invita) y ofrece **Iniciar sesión** o **Crear cuenta**. Los dos llevan `?next=/invite/<token>`, y después de ingresar, registrarse o volver de Google la app va ahí en lugar de a Inicio (`features/auth/utils/next-path.ts`). `next` solo se acepta si es exactamente `/invite/<token>`: cualquier otro valor se ignora, para que no sirva de redirección a otro sitio. Se conserva al pasar de ingreso a registro y viaja dentro del `callback_url` de Google. El backend no interviene: `callback_url` ya vuelve tal cual (`test_google_login.py`).

`GET /api/invites/{token}` es público a propósito y por eso devuelve lo mínimo: nombre y color del hogar, rol, nombre de pila de quien invita, vencimiento y estado para quien mira. Nunca emails, apellidos ni cantidades. Quien ya es miembro recibe además el id del hogar. `POST /api/invites/{token}/accept` pide sesión y CSRF.

## Después de registrarse

Registrarse, ingresar y entrar con Google terminan en `/personal/home`. Ahí Inicio mira `needs_onboarding` de `/api/users/me` y, si la cuenta todavía no terminó Primeros pasos, la manda a `/onboarding` con `replace`. La decisión está en Inicio y no en el registro porque con Google registrarse e ingresar son el mismo botón; por eso también la ven una vez las cuentas que ya existían. Si `/users/me` falla se muestra Inicio.

Con una invitación (`?next=/invite/<token>`) primero va la invitación, y Primeros pasos aparece recién cuando la persona entra a Inicio de Personal. Entrar a un hogar no lo dispara.

Salir de Primeros pasos (**Lo hago después**, **Terminar después** o llegar a Listo) guarda `onboarding_finished_at` antes de navegar. Si falla, la persona se queda donde está y puede reintentar. El detalle está en [architecture.md](architecture.md#decisiones).

## Errores del servidor

allauth responde con `{ code, param, message }`. `frontend/src/features/auth/utils/show-server-errors.ts` muestra cada error en el campo que indica `param`, o arriba del botón si no hay campo.

Los mensajes propios, en voseo, están en `SERVER_ERRORS` de `frontend/src/features/auth/constants.ts`, por `code`. Un código que no esté ahí muestra el texto de allauth, así que al sumar una regla en el backend hay que agregar su mensaje.

## Publicar

En local el proxy de Vite (`frontend/vite.config.ts`) reenvía `/_allauth`, `/accounts` y `/api` al backend, así que todo es un mismo origen y no hay que configurar nada.

En producción hay dos formas:

| | Subdominios del mismo dominio | Proxy en el hosting del frontend |
|---|---|---|
| Ejemplo | `app.tudominio.com` y `api.tudominio.com` | El hosting reenvía `/_allauth`, `/accounts` y `/api` al backend |
| `VITE_API_URL` | URL de la API | Vacía |
| `FRONTEND_ORIGINS` | Origen del frontend | Origen del frontend |
| `COOKIE_DOMAIN` | `.tudominio.com` | Vacía |
| `ALLOWED_HOSTS` | Dominio de la API | Dominio del backend |

Dos dominios distintos sin proxy no funcionan: el frontend no puede leer `csrftoken` y `sessionid` pasa a ser una cookie de terceros. Los dominios gratuitos de hosting (`*.vercel.app`, `*.up.railway.app`) cuentan como distintos.

## Lo que falta

Antes de que se registre alguien de afuera:

- Enviar correos de verdad: elegir proveedor (hoy `MAILERS` escribe en la consola). Lo necesitan los dos puntos siguientes.
- Recuperar contraseña: el botón está, no hace nada.
- Verificación del email (`ACCOUNT_EMAIL_VERIFICATION = 'none'`). Es el bloque siguiente, antes de abrir la app a gente de afuera. Mientras tanto, aprobar a alguien en un hogar depende de que el Dueño lo reconozca: la pantalla muestra si el email está verificado (solo lo está quien entró con Google) y avisa "Aprobá solo si sabés quién es".
- Términos y privacidad, en los pendientes de [architecture.md](architecture.md#pendientes).

Al publicar:

- Google: sumar la URI de redirección del dominio real y comprobar que Django la arme con `https` detrás del proxy.
- Dominios y variables, como dice [Publicar](#publicar).

Más adelante:

- Si la sesión vence con la app abierta, el frontend no se entera hasta recargar. Cuando haya más pedidos, un 401 tiene que llevar al login.
- Al armar la pantalla de cuenta: pedir la contraseña de nuevo para cambios sensibles (como el email) y agregar "Cerrar sesión en todos los dispositivos". Quien entra con Google no tiene contraseña, así que necesita otra forma de confirmar.
- Token en lugar de cookies para Capacitor.

Sin comprobar:

- El ingreso con Google contra Google real. Las pruebas simulan sus respuestas.
