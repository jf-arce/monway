# Arquitectura

## Estado actual

Del frontend está el acceso (registro, login y cierre de sesión) y un Inicio provisorio. Recuperar contraseña y Google todavía no funcionan.

Del backend está la base: el proyecto, el usuario propio, `/api/health`, django-allauth configurado (headless) y SQLite en local. Postgres, el resto de la API y el deploy todavía son lo previsto.

Del stack del frontend, `zustand` está instalado pero no se usa. date-fns, `vite-plugin-pwa`, Dexie y Playwright todavía no se instalaron.

## Pendientes

- **Términos y privacidad:** antes de que se registre la primera persona de afuera hay que escribir los textos, pedir la aceptación en el registro (con links a ambos) y guardar la fecha en el usuario. También los pide Google para "Continuar con Google".
- **Seguridad de la cuenta:** al armar la pantalla de cuenta, pedir la contraseña de nuevo para cambios sensibles (como el email) y agregar "Cerrar sesión en todos los dispositivos".

## Estructura

Un solo repositorio con `frontend/`, `backend/` y `docs/`. Un cambio que toca la API y la pantalla va en un solo commit.

## Stack

**Frontend:** PWA con Vite, React, TypeScript, React Router (modo Data: `createBrowserRouter`), TanStack Query, Zustand para estado global del cliente, Tailwind v4 y shadcn/ui sobre Base UI. Formularios con react-hook-form y Zod, fechas con date-fns, sin conexión con `vite-plugin-pwa` y Dexie. Pruebas con Vitest y Playwright. Después de la V1 se empaqueta con Capacitor.

**Backend:** Python 3.15 con uv, Django con Django Ninja y django-allauth (headless), configuración con django-environ. Pruebas con pytest, lint con Ruff y tipos con mypy y django-stubs.

**Infraestructura:** Neon Postgres, Cloudflare R2 para archivos y Railway para el backend y las tareas programadas.

## Decisiones

- **Contrato:** el cliente TypeScript se va a generar desde el OpenAPI del backend, con un script `npm run api:gen` que todavía no existe. Los tipos de la API no se escriben a mano, salvo los de allauth (`features/auth/api/auth-api.ts`), que no está en el OpenAPI de Ninja.
- **Sesión:** cookie de sesión con CSRF en el navegador, token en Capacitor. La sesión dura 30 días desde que se inicia, sin renovarse con el uso. En local el frontend llega a la API por el proxy de Vite, en el mismo origen. Si se publican por separado, van en subdominios del mismo dominio, con `VITE_API_URL`, `FRONTEND_ORIGINS` y `COOKIE_DOMAIN`. CORS limitado al dominio de la app.
- **Permisos:** toda consulta pasa por `scoped_queryset(user, space)` y los roles los decide solo `require_role`. El frontend manda el espacio en `X-Space` y el backend lo valida en cada pedido.
- **Cálculos del mes:** viven en `backend/apps/calculations`, única fuente para Inicio, Resumen y Excel.
- **Archivos:** bucket privado. Se suben y se leen con URLs firmadas, sin pasar por el servidor.
- **Sin conexión:** las escrituras van a una cola en IndexedDB con un `client_id` generado en el cliente. El backend ignora los repetidos.
- **Tareas programadas:** comandos de Django ejecutados por el cron de Railway. Correrlos dos veces no puede duplicar nada.
- **Detalles y formularios:** cada uno tiene URL propia (rutas anidadas) y se muestra en un `Overlay` que elige hoja, diálogo o panel.

## Convenciones del backend

- `config/` es solo la configuración del proyecto. Toda funcionalidad o módulo es una app de Django en `apps/<nombre>/`, creada con `startapp` y registrada en `INSTALLED_APPS` como `apps.<nombre>`. Los nombres van en inglés.
- Cada app define sus endpoints con un `Router` en su `api.py`, y `config/api.py` los registra.
- El usuario es `users.User`: ingresa con correo y no tiene `username`. La contraseña lleva al menos 8 caracteres, una mayúscula y un número. El teléfono es opcional, se valida con `phonenumbers`, se guarda en formato E.164 y no está verificado. En relaciones se usa `settings.AUTH_USER_MODEL`.
- El backend es el que valida; Zod solo adelanta los errores. Si cambia una regla del registro, cambia en `apps/users/validators.py` y en `features/auth/`.
- Las variables de entorno se leen solo en `config/settings.py`. Cada una nueva se suma a `.env.example`.
- Las pruebas van en archivos `test_*.py`.
- Las funciones nuevas llevan tipos en parámetros y retorno. `uv run mypy .` tiene que pasar sin errores.

## Convenciones del frontend

- `src/components/ui/` es shadcn (estilo `base-nova`) ya ajustado al diseño (ver `DESIGN.md`). Los componentes propios van en `src/components/`, fuera de `ui/`. Lo instalado desde otros registros va en su carpeta (`components/reui/`).
- `cn` viene del paquete `cn`. El alias `@/` apunta a `src/`.
- Los tokens son variables CSS en `src/index.css`, no hay `tailwind.config`.
- La app usa el tema oscuro (`class="dark"` en `index.html`). `:root` conserva la paleta neutra de shadcn.
- `primary` es el verde, `accent` el verde profundo y `chart-4` el ámbar (falta un token de aviso propio).

## Organización del frontend

Sigue [Bulletproof React](https://github.com/alan2207/bulletproof-react): el código se agrupa por funcionalidad y las dependencias van en un solo sentido, de lo compartido a las features y de las features a `app/`.

```
src/
├── app/              # armado de la app: providers, router, layouts y páginas
├── components/       # componentes compartidos propios
│   └── ui/           # solo shadcn
├── config/           # rutas (paths.ts) y, cuando hagan falta, env y constantes
├── features/<nombre>/ # todo lo propio de una funcionalidad
├── lib/              # librerías configuradas (query-client, cn)
├── testing/          # lo compartido entre tests
└── main.tsx          # solo monta <App />
```

Dentro de una feature se crean solo las carpetas que se usan: `components/`, `hooks/`, `api/`, `schemas/`, `stores/`, `types/`, `utils/`. Lo mismo vale en `src/` para `hooks/`, `stores/`, `types/` y `utils/` cuando algo lo usa más de una feature.

- Una feature no importa de otra ni de `app/`. Si una pantalla necesita dos (Gastos con medios de pago, por ejemplo), se componen desde `app/` con props o slots.
- El código compartido no importa de `features/` ni de `app/`.
- No hay ciclos. ESLint controla estas tres reglas.
- Sin archivos índice que reexporten: se importa el archivo directo.
- Archivos y carpetas en kebab-case, exports con nombre.
- Las URL van en inglés y se escriben en `config/paths.ts`. Las rutas se declaran en `app/router.tsx`.
- Sin valores hardcodeados: los textos visibles, números y strings con significado van en constantes con nombre. Si son de una feature, en `features/<nombre>/constants.ts`; si los usa más de una, en `config/`. Las clases de Tailwind no cuentan.
- Zustand es para estado del cliente. Lo que viene del servidor va en TanStack Query.
- Zod valida formularios y variables de entorno. No redefine las respuestas de la API, que se tipan con lo generado desde OpenAPI.

## Pruebas del frontend

`npm run test` corre una vez y termina; `npm run test:watch` queda escuchando.

Los tests van en `__tests__/` al lado de lo que prueban. No se prueba todo: la mayoría son de integración, los unitarios quedan para componentes compartidos y lógica compleja, y los e2e (Playwright, en `frontend/e2e/`) para flujos completos.

Para que sigan siendo rápidos:

- Sin esperas fijas (`setTimeout`, sleeps). Usar `findBy` o `waitFor`.
- Con TanStack Query, `retry: false`.
- Los de lógica pura (`.test.ts`) llevan `// @vitest-environment node` para no levantar jsdom.
- No importar `index.css`, sin snapshots, sin cobertura por defecto.
- No repetir en un nivel lo que ya cubre otro.
- Pocos e2e, solo flujos principales.
- No tocar `pool` ni `isolate` hasta que una medición muestre que hace falta.
- No hay globals de Vitest: se importan `test` y `expect`. El `cleanup` está en `testing/setup.ts`.
