<div align="center">

<img src="docs/assets/banner.svg" alt="Monway" width="100%" />

### Tu dinero y el de tu hogar, en orden

Anotá tus gastos e ingresos del día a día y organizate mejor, por tu cuenta o con las personas con las que vivís.

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-F0A020?style=flat-square)

</div>

---

## Qué es

Monway es una aplicación para administrar el dinero personal y del hogar. Permite registrar ingresos y gastos, controlar los pagos pendientes y organizar el presupuesto de cada mes de forma sencilla. También podés crear un grupo de hogar para administrar los gastos compartidos y saber quién pagó cada uno, separados de tus gastos personales. La aplicación registra y avisa, pero no realiza pagos ni emite facturas.

## Funcionalidades previstas

| | |
|---|---|
| **Gastos** | Del día a día y recurrentes, con calendario de vencimientos |
| **Ingresos** | Sueldos, cobros y facturas emitidas |
| **Monotributo** | Seguimiento del tope anual y de la cuota |
| **Medios de pago** | Cuentas, tarjetas, billeteras y efectivo |
| **Hogar** | Gastos compartidos, quién pagó y roles por miembro |

## Estado

- [x] Proyecto frontend y acceso conectado (registro, login, Google y cierre de sesión)
- [x] Estructura de la app y navegación
- [ ] Sistema de diseño
- [x] Base del backend y usuario con correo
- [x] Espacio activo: Personal y hogares en la ruta, con su menú de espacio
- [x] Hogares: crear, editar, miembros, roles, invitaciones por enlace y QR, salir, transferir y eliminar
- [x] Medios de pago: cuentas, tarjetas, billeteras y efectivo
- [ ] Cuentas: recuperar contraseña y perfil
- [x] Gastos recurrentes: lista, alta, edición, baja, historial de montos y "Ya lo pagué"
- [x] Ingresos: lo que cobrás y la condición fiscal, con la cuota del monotributo
- [x] Primeros pasos: bienvenida, 3 pasos salteables, Listo y los pendientes en Inicio
- [x] Gastos del día a día: cargar en Personal o en un hogar, con cuotas y dólares, editar, eliminar, pasar a un hogar y ver cada mes
- [ ] Inicio: ya muestra lo gastado, los próximos vencimientos y los últimos gastos; falta Libre este mes
- [ ] Facturas, tope del monotributo y reportes

## Cómo empezar

Necesitás **Node.js 22.22.2 o superior** y [**uv**](https://docs.astral.sh/uv/) (instala Python solo).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

La app queda disponible en `http://localhost:5173`. Para registrarte y entrar tiene que estar corriendo el backend en el puerto 8000.

Si cambia la API, con el backend corriendo se regeneran los tipos con `npm run api:gen`.

### Backend

```bash
cd backend
cp .env.example .env   # completá SECRET_KEY; para Google, ver docs/auth.md
uv sync
uv run python manage.py migrate
uv run python manage.py createsuperuser
uv run python manage.py runserver
```

La documentación de la API queda en `http://127.0.0.1:8000/api/docs` y el panel en `http://127.0.0.1:8000/admin/`. Las pruebas se corren con `uv run pytest` y la revisión de tipos con `uv run mypy .`.

## Documentación

- [Arquitectura](docs/architecture.md): stack, estructura, decisiones técnicas y convenciones
- [Diseño](docs/design.md): medidas de los controles y componentes de la interfaz
- [Autenticación](docs/auth.md): sesión, datos del registro, errores y cómo publicar
- [Plan de la aplicación](docs/plan-monway.md): referencia inicial de vistas, reglas de negocio e hitos, no es documentación oficial
- [Guía para agentes](AGENTS.md): reglas del dominio y de la interfaz
