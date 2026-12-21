# Arquitectura

## Estado actual

Del frontend está el acceso (registro, login, Google y cierre de sesión), la estructura de la app (sidebar en escritorio, barras en el celular y un menú de espacio y cuenta) y el espacio activo en la ruta. Hogar (`/households/:householdId/members`) ya está completo: editar, miembros, roles, invitaciones por enlace y QR, aprobación, salir, transferir y eliminar. Medios de pago (`/personal/payment-methods`, desde Más) también está completo: lista agrupada por tipo, alta, edición y baja, con el efectivo como interruptor. Gastos tiene tres vistas: Fijos (`/personal/expenses`) y Variables (`/personal/expenses/variable`), solo de Personal, con tablero de cards, sugerencias, alta, edición y baja; y Puntuales (`/personal/expenses/daily` y `/households/:householdId/expenses`). Cargar gasto se abre desde cualquier pantalla y Movimientos (`/transactions`) lista cada mes con buscador, filtros y detalle, por ahora solo con lo que salió. Ingresos (`/personal/income`) también: lo que cobrás, con alta, edición y baja, y la condición fiscal (monotributo con su cuota). Primeros pasos (`/onboarding`) también está completo: bienvenida, tres pasos salteables (medios de pago, gastos e ingresos), Listo, y los pendientes en una card de Inicio (Personal). Lo que falta del acceso está en [auth.md](auth.md#lo-que-falta).

Del backend está la base: el proyecto, el usuario propio, `/api/health`, `/api/users/me`, django-allauth configurado (headless) y SQLite en local, más los hogares con sus miembros y la capa de permisos por espacio (`apps/households`) los medios de pago (`apps/payment_methods`, solo Personal: `/api/personal/payment-methods`), las categorías del sistema (`apps/categories`: `GET /api/categories`) los gastos que se repiten (`apps/recurring_expenses`, solo Personal por ahora: `/api/personal/recurring-expenses`), los puntuales en los dos espacios (`apps/expenses`: `/expenses` bajo cada prefijo), las cotizaciones del dólar (`apps/fx_rates`: `GET /api/fx-rates`) y los ingresos (`apps/income`, solo Personal: `/api/personal/income-sources` y `/api/personal/tax-profile`). `/api/users/me` suma `needs_onboarding` y `setup_hidden`, con `POST /api/users/me/onboarding/finish` y `/api/users/me/setup/hide`. Un hogar se crea desde la app (`POST /api/households`, que lo crea junto con su Dueño en una sola transacción) o desde el admin, y se edita, se transfiere y se elimina desde `/api/households/{id}`. Los miembros, los roles y las invitaciones tienen sus rutas debajo de ese prefijo, y las invitaciones tienen además dos rutas fuera del espacio (`/api/invites/{token}`). Postgres, el resto de la API y el deploy todavía son lo previsto.

Del stack del frontend, `zustand` está instalado pero no se usa. `vite-plugin-pwa`, Dexie y Playwright todavía no se instalaron.

## Pendientes

- **Ingresos y monotributo:** registrar cobros, facturas, presupuesto mensual, el tope anual, lo facturado y la recategorización.
- **Gastos:** los que se repiten en un hogar, los vencimientos de cada período, "Ya lo pagué" (que va a completar el monto de un variable con el último y actualizarlo), el historial y el aviso de aumento, Por pagar, Calendario, adjuntar un comprobante y cargar sin conexión. Las categorías propias y ocultar las del sistema tampoco están.
- **Primeros pasos:** el presupuesto mensual y el gasto «Resumen» de cada tarjeta que describe [plan-monway.md](plan-monway.md) no están.
- **Términos y privacidad:** antes de que se registre la primera persona de afuera hay que escribir los textos, pedir la aceptación en el registro (con links a ambos) y guardar la fecha en el usuario. También los pide Google para "Continuar con Google".

## Estructura

Un solo repositorio con `frontend/`, `backend/` y `docs/`. Un cambio que toca la API y la pantalla va en commits separados (la API primero, con sus pruebas, y después la pantalla con los tipos regenerados), como en el historial.

## Stack

**Frontend:** PWA con Vite, React, TypeScript, React Router (modo Data: `createBrowserRouter`), TanStack Query, Zustand para estado global del cliente, Tailwind v4 y shadcn/ui sobre Base UI. Formularios con react-hook-form y Zod, fechas con date-fns, sin conexión con `vite-plugin-pwa` y Dexie. Pruebas con Vitest y Playwright. Después de la V1 se empaqueta con Capacitor.

**Backend:** Python 3.15 con uv, Django con Django Ninja y django-allauth (headless), configuración con django-environ. Pruebas con pytest, lint con Ruff y tipos con mypy y django-stubs.

**Infraestructura:** Neon Postgres, Cloudflare R2 para archivos y Railway para el backend y las tareas programadas.

## Decisiones

- **Contrato:** los tipos del frontend se generan desde el OpenAPI del backend con `npm run api:gen`, que escribe `frontend/src/api/schema.d.ts`. Se corre a mano cada vez que cambia la API, con el backend levantado, y el archivo se commitea. Los pedidos van por `lib/api-client.ts`. `package.json` fuerza con `overrides` que openapi-typescript use el TypeScript del proyecto, porque su `peerDependency` todavía pide la 5. Los tipos de la API no se escriben a mano, salvo los de allauth (`features/auth/api/allauth-client.ts`), que no está en el OpenAPI de Ninja.
- **Sesión:** cookie de sesión con CSRF en el navegador, token en Capacitor. CORS limitado al dominio de la app. El detalle está en [auth.md](auth.md).
- **Permisos:** toda consulta pasa por `scoped_queryset(queryset, space)` y los roles los decide solo `require_role(space, min_role)`, las dos en `apps/households/permissions.py`. El espacio va en la URL, no en un encabezado ni en el estado del cliente: `/personal/...` y `/households/:householdId/...` en el frontend, y los mismos prefijos bajo `/api` (detalle en el punto siguiente).
- **Rutas por espacio:** `PersonalAuth` y `HouseholdAuth` (extienden `SessionAuth` de Ninja, así que conservan el 401 y el CSRF) validan el espacio en cada pedido y dejan un `Space` (usuario, hogar y rol) en `request.auth`. Responden 404 si el hogar no existe, es ajeno o la membresía no está activa. Lo que existe en los dos espacios se registra en dos routers, `space_router` (Personal) y `household_router` (hogar), que `config/api.py` monta en `/personal` y en `/households/{uuid}`, con `url_name_prefix` distinto y `operationId` con el prefijo del espacio. Son dos y no uno montado dos veces porque dos routers de Ninja con la misma ruta no se combinan (el segundo da 405): las operaciones propias del hogar (`PATCH ""`, `DELETE ""`, `/members`, `/invites`, `/transfer`) cuelgan de `household_router`. Los miembros y las invitaciones son sub-routers (`members.py`, `invites_api.py`). `GET /api/personal` y `GET /api/households/{uuid}` devuelven el espacio activo (`kind`, `name`, `role`) y el frontend los usa para validar el acceso. Lo que no depende de un espacio (`/api/users/me`, `GET` y `POST /api/households`, y `/api/invites/{token}`, que usa quien todavía no es miembro) va sin prefijo. Ingresos y medios de pago existen solo en Personal: abiertos bajo un hogar, el frontend redirige a la misma pantalla en Personal. `scoped_queryset` lo respeta con los modelos que no tienen campo `household`: filtra solo por `owner` y, bajo un hogar, no devuelve nada. Una persona puede pertenecer a varios hogares, con un rol distinto en cada uno.
- **Roles al escribir:** `require_role` decide primero, antes de buscar al miembro, para que un 403 no revele si un id existe. Las operaciones que cambian miembros vuelven a leer el rol de quien actúa con la fila bloqueada (`lock_actor`), porque `HouseholdAuth` lo leyó al empezar el pedido y una transferencia puede terminar entremedio. El Dueño nunca se mueve por `PATCH`, invitación ni aprobación: solo por la transferencia, que baja al Dueño y sube al Administrador en una transacción.
- **Invitaciones:** el token (`secrets.token_urlsafe(32)`) se devuelve una sola vez y se guarda solo su SHA-256. Vence a las 48 h (se calcula al leer, sin tarea programada) y se usa una vez: aceptar hace un `UPDATE` condicionado en la misma transacción que crea al miembro pendiente. Una invitación usada solo la ve quien la usó. Aprobar la hace el Dueño; rechazar borra la fila. Salir, quitar y rechazar son la misma baja y no guardan historial.
- **Medios de pago:** el tipo (`account`, `credit_card`, `wallet`, `cash`) no cambia después del alta y el cuerpo es una unión discriminada por `kind` que prohíbe campos de más (el cierre y el vencimiento son solo de tarjetas). El nombre se rechaza con 13 dígitos o más para que nadie guarde el número completo, y el error no devuelve lo escrito. Las billeteras y las tarjetas guardan además un `provider` (`WalletProvider` o `CardBrand`, vacío si la persona escribió el nombre a mano); una restricción de la base impide mezclarlos. Las cuentas y las tarjetas guardan además el `bank` (`Bank`, vacío si no se eligió), también limitado por una restricción de la base. Hay un solo efectivo por persona y darlo de alta dos veces devuelve el mismo. Un medio en uso no se borra (`RESTRICT`): la API responde 409.
- **Categorías:** son del sistema, iguales para todos y sin `owner`; las carga una migración y `GET /api/categories` las lista en orden (`position`), con el nombre del ícono de lucide. El frontend las pide una vez y las pasa por props, porque una feature no importa de otra. Una categoría en uso no se borra (`PROTECT`).
- **Gastos que se repiten:** `RecurringExpense` es la definición ("Alquiler, $420.000, mensual, próximo pago el 5"), no cada vencimiento. `household` nulo es Personal y la API solo expone Personal. El cuerpo es una unión discriminada por `amount_kind` (`fixed` exige importe mayor que 0; en `variable` es el último monto, opcional y mayor que 0; una restricción de la base lo repite). El último monto se carga y se edita a mano, y no se suma como gastado. De `starts_on` y la frecuencia sale la próxima fecha (`recurrence.next_due_on`): cada una se calcula desde `starts_on` y no desde la anterior, así un 31 que cayó en febrero vuelve a ser 31 en marzo. La API devuelve `next_due_on` con la fecha de Argentina. `payment_method` y `category` que no existen o son de otra persona dan el mismo 422. El débito automático exige un medio que no sea efectivo. Un medio en uso no se borra (`RESTRICT`) y la API responde 409 con "Lo usan N gastos." (y, si también lo usan ingresos, los cuenta aparte).
- **Gastos puntuales:** `Expense` es un gasto ya hecho. `owner` es quien lo cargó y `household` nulo es Personal. `paid_by` existe solo en un hogar y apunta al usuario, no a la membresía: si esa persona sale, el gasto queda. En un hogar cada Miembro cambia los que cargó, y el Administrador y el Dueño, todos. El medio es siempre de quien cargó el gasto, así que si pagó otra persona va vacío; los demás miembros ven cuál es, y por eso la API lo devuelve completo dentro del gasto. `client_id` lo genera el cliente y es único por persona: repetir el alta devuelve el mismo gasto. Pasar a un hogar (`POST /api/personal/expenses/{id}/move`) cambia la misma fila y no tiene vuelta. Eliminar un hogar elimina sus gastos.
- **Cuotas:** `InstallmentPlan` guarda solo la cantidad y el mes de la primera, que es el de la compra sin mirar el cierre. Cada mes suma y lista su cuota, y los centavos que sobran van en la primera. Es la cuenta de Puntuales y Movimientos (`apps/calculations/month.py`), no la fórmula de "Libre este mes", que sigue sin decidir.
- **Dólares:** un gasto en dólares copia la cotización, su fuente y el importe en pesos, así que un cambio posterior no lo toca. El formulario sugiere tarjeta con una tarjeta de crédito y oficial con el resto, y se puede escribir a mano. `GET /api/fx-rates?on=` devuelve la última hasta ese día, si no tiene más de 7 días, y antes la busca si falta (`apps/fx_rates/refresh.py`): no hace falta programar nada. Se guarda una por fuente y día, de DolarAPI (hoy) y ArgentinaDatos (días anteriores), que son servicios no oficiales. Las de hoy se renuevan como mucho una vez por hora, y si un servicio falla se reintenta a los 5 minutos y mientras tanto sirve la última guardada o se escribe a mano. Busca hasta un año atrás; `update_fx_rates --days N` completa más.
- **Ingresos:** `IncomeSource` es lo que cobrás (sueldo, jubilación, alquiler, asignaciones u otro, y se puede repetir el tipo). El cuerpo es una unión discriminada por `amount_kind` (`fixed` exige importe mayor que 0 y `varies` lo deja opcional como promedio). La frecuencia suma `irregular` ("Sin fecha fija") a las de los gastos, y en ese caso no lleva `starts_on` ni `next_due_on`; el resto usa `recurrence.next_due_on`. `deposit_to` es un medio propio que no sea tarjeta de crédito, y el aguinaldo (`has_bonus`) solo existe en sueldo y jubilación. Un medio usado por un ingreso tampoco se borra: el 409 cuenta gastos e ingresos ("Lo usan 2 gastos y 1 ingreso."). Crear un ingreso desmarca "No tengo ingresos propios".
- **Condición fiscal:** `TaxProfile` es uno por persona (`GET` y `PUT /api/personal/tax-profile`; sin perfil, el `GET` devuelve el predeterminado sin crearlo). `status` es `none`, `monotributo` o `registered`, así que monotributo y responsable inscripto no conviven. La categoría y la cuota (`fee_cents` y el día de vencimiento `fee_due_day`, de 1 a 31) son solo del monotributo y no vienen precargadas. Con `add_fee_to_expenses` la cuota se vuelve un `RecurringExpense` mensual de la categoría Impuestos, y `TaxProfile.fee_expense` (`SET_NULL`) lo referencia: el `PUT` corre en una transacción con el perfil bloqueado, así sumar, cambiar, quitar o cambiar de condición deja como mucho un gasto. Al cambiar la cuota solo se actualizan el importe y, si cambió el día, la fecha (`recurrence.anchor_for_day` la deja con el día exacto, un 31 incluido); el medio de pago y el débito que la persona le puso al gasto se conservan, pero el importe, la moneda y la frecuencia los manda el perfil y se restablecen. Crear un ingreso y guardar el perfil toman el mismo bloqueo por titular, para que `no_income` no quede marcado con ingresos cargados. Si la persona borra ese gasto desde Gastos, `fee_in_expenses` vuelve a `false`. "No tengo ingresos propios" (`no_income`) es parte del perfil y solo vale sin condición fiscal ni ingresos.
- **Primeros pasos:** `User.onboarding_finished_at` evita mostrarlos más de una vez y `User.setup_hidden_at` descarta la card de Inicio ("No mostrar más"); sin esa fecha, a quien no cargó gastos le quedaría un pendiente eterno. Los dos endpoints responden 204 y repetirlos no cambia la fecha. `needs_onboarding` es `onboarding_finished_at is None`, así que las cuentas que ya existían los ven una vez. **Los pasos hechos no se guardan, se deducen** (`app/hooks/use-first-steps.ts`): hay al menos un medio de pago, un gasto, o algo declarado en ingresos (un ingreso, una condición fiscal distinta de "No facturo", o "No tengo ingresos propios"). Guardarlos aparte se desactualizaría si alguien saltea un paso y lo completa después. Los pasos reutilizan los tableros y los diálogos de cada módulo: los overlays reciben `base` (la pantalla de abajo, `/personal/...` o `/onboarding/...`) y los contenidos compartidos (`app/pages/*-content.tsx`) arman sus rutas con ella; como una feature no importa de otra, todo se compone desde `app/`. Terminar guarda primero y navega después. Inicio decide el redirect desde el componente y no desde un loader: un loader demora la navegación y deja montada la pantalla anterior, que vuelve a pedir lo que `forget` acaba de descartar al salir de un hogar.
- **Cálculos del mes:** viven en `backend/apps/calculations`, única fuente para Puntuales, Movimientos y, cuando existan, Inicio, Resumen y Excel.
- **Archivos:** bucket privado. Se suben y se leen con URLs firmadas, sin pasar por el servidor.
- **Sin conexión:** las escrituras van a una cola en IndexedDB con un `client_id` generado en el cliente. El backend ignora los repetidos.
- **Tareas programadas:** comandos de Django ejecutados por el cron de Railway. Correrlos dos veces no puede duplicar nada.
- **Detalles y formularios:** cada uno tiene URL propia (rutas anidadas, salvo Crear hogar y Cargar gasto, que usan el parámetro `?new=` para abrirse sobre cualquier pantalla: `household`, `expense` (elegir el tipo de gasto), `fixed`, `variable` y `daily`) y se muestra en un `Overlay` (`components/overlay.tsx`). Hoy está el tamaño corto: hoja inferior por debajo de 1024 px y diálogo centrado desde ahí. Al cerrar se anima primero y recién después se navega (`hooks/use-route-overlay.ts`). El panel y el tamaño largo se suman cuando haga falta.

## Convenciones del backend

- `config/` es solo la configuración del proyecto. Toda funcionalidad o módulo es una app de Django en `apps/<nombre>/`, creada con `startapp` y registrada en `INSTALLED_APPS` como `apps.<nombre>`. Los nombres van en inglés.
- Cada app define sus endpoints con un `Router` en su `api.py`, y `config/api.py` los registra.
- El usuario es `users.User`: ingresa con correo, no tiene `username` y usa UUID como clave primaria (la regla para todos los modelos está en [AGENTS.md](../AGENTS.md#reglas-de-dominio)). En relaciones se usa `settings.AUTH_USER_MODEL`. Las reglas de contraseña y teléfono están en [auth.md](auth.md#datos-del-registro).
- El backend es el que valida; Zod solo adelanta los errores. Si cambia una regla del registro, cambia en `apps/users/validators.py` y en `features/auth/`.
- Las variables de entorno se leen solo en `config/settings.py`. Cada una nueva se suma a `.env.example`.
- Las pruebas van en archivos `test_*.py`.
- Las funciones nuevas llevan tipos en parámetros y retorno. `uv run mypy .` tiene que pasar sin errores.

## Convenciones del frontend

- `src/components/ui/` es shadcn (estilo `base-nova`) ya ajustado al diseño (ver [design.md](design.md)). Los componentes propios van en `src/components/`, fuera de `ui/`. Lo instalado desde otros registros va en su carpeta (`components/reui/`).
- Las animaciones de las listas usan `motion` con `LazyMotion` y el componente `m` (`app/provider.tsx`, tiempos en `config/motion.ts`). Se carga en un chunk aparte.
- `cn` viene del paquete `cn`. El alias `@/` apunta a `src/`.
- Los tokens son variables CSS en `src/index.css`, no hay `tailwind.config`.
- La app usa el tema oscuro (`class="dark"` en `index.html`). `:root` conserva la paleta neutra de shadcn.
- `primary` es el verde, `accent` el verde profundo y `warning` el ámbar (`#F0A020`, para pendientes y avisos).

## Organización del frontend

Sigue [Bulletproof React](https://github.com/alan2207/bulletproof-react): el código se agrupa por funcionalidad y las dependencias van en un solo sentido, de lo compartido a las features y de las features a `app/`.

```
src/
├── api/              # tipos generados desde el OpenAPI, no se editan
├── app/              # armado de la app: providers, router, layouts y páginas
├── components/       # componentes compartidos propios
│   └── ui/           # solo shadcn
├── config/           # rutas (paths.ts) y, cuando hagan falta, env y constantes
├── features/<nombre>/ # todo lo propio de una funcionalidad
├── lib/              # librerías configuradas y lo ligado a ellas (query-client, cn, csrf)
├── testing/          # lo compartido entre tests
└── main.tsx          # solo monta <App />
```

Dentro de una feature se crean solo las carpetas que se usan: `components/`, `hooks/`, `api/`, `schemas/`, `stores/`, `types/`, `utils/`. Lo mismo vale en `src/` para `hooks/`, `stores/`, `types/` y `utils/` cuando algo lo usa más de una feature.

- Una feature no importa de otra ni de `app/`. Si una pantalla necesita dos (Gastos con medios de pago, por ejemplo), se componen desde `app/` con props o slots.
- El código compartido no importa de `features/` ni de `app/`.
- No hay ciclos. ESLint controla estas tres reglas.
- Sin archivos índice que reexporten: se importa el archivo directo.
- Archivos y carpetas en kebab-case, exports con nombre.
- Las URL van en inglés y se escriben en `config/paths.ts`, que define el tipo `Space` y arma las rutas de cada uno. Las rutas se declaran en `app/router.tsx`.
- El espacio activo sale de la URL (`hooks/use-space.ts`), sin Zustand ni `localStorage`. `apiGet` recibe un `Space` y arma el prefijo, y las claves de TanStack Query lo incluyen para que los datos de un espacio no se mezclen con los de otro. Cambiar de espacio conserva solo la sección (`switchSpacePath`). El loader de un hogar pide `spaceQuery` y, si da 404, el layout muestra "No encontramos ese hogar" en lugar de la pantalla.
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
- Vitest corre con `pool: 'vmThreads'` y `maxWorkers: 6`: reutiliza los workers sin perder el aislamiento de módulos entre archivos y deja CPU libre. `vmMemoryLimit` reinicia el worker si acumula memoria, y `testTimeout` de 10 s evita fallos falsos con la máquina cargada. No usar `isolate: false`: filtra estado entre archivos (por ejemplo avisos de sonner).
- No hay globals de Vitest: se importan `test` y `expect`. El `cleanup` está en `testing/setup.ts`.
