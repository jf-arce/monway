# Monway

App de finanzas personales y del hogar para Argentina.

Leer `docs/architecture.md` antes de tocar código, `docs/design.md` antes de tocar la interfaz o agregar componentes, y `docs/auth.md` antes de tocar el acceso o la sesión. Los comandos del frontend están en `frontend/package.json` y los del backend en el `README.md`.

## Reglas de dominio

- Dos tipos de espacio, **Personal** y **Hogar**, elegidos con un control global que los formularios no repiten. Una persona puede estar en varios hogares. El espacio activo va en la ruta (`/personal/...`, `/households/:householdId/...`), ver [architecture.md](docs/architecture.md#decisiones). Ingresos, facturas, monotributo y medios de pago son siempre de Personal.
- Importes en centavos enteros, nunca `float`. Fechas en `America/Argentina/Buenos_Aires`.
- Los modelos propios usan UUID como clave primaria (`UUIDField`, `primary_key=True`, `default=uuid.uuid4`, `editable=False`). Nunca se exponen enteros autoincrementales en la API, las URLs ni los encabezados. Las tablas internas de Django que no se exponen pueden seguir con enteros.
- De una tarjeta se guardan como máximo los últimos 4 dígitos. Nunca códigos de seguridad ni claves, y el nombre de un medio de pago tampoco acepta un número completo (13 dígitos o más).
- La app registra y avisa: no ejecuta pagos ni emite facturas.
- La fórmula de "Libre este mes" con tarjetas no está decidida. Preguntar antes de implementarla.

## Reglas de interfaz

- Texto en español rioplatense con voseo. Sin emojis, íconos de línea (lucide).
- Áreas táctiles de 44 px o más y texto de 12 px o más. Contraste AA.
- Los estados no dependen solo del color. Cifras con `tabular-nums`.
- Gastos hay de dos tipos: **Día a día** (algo que ya se pagó) y **Recurrentes** (lo que se repite, con el mismo monto o con uno que cambia). En pantalla: "Gasto del día a día" y "Gasto recurrente"; el + y el botón del sidebar son **Cargar gasto**. **Puntual** no es un tipo sino una marca de los del día a día, para lo aislado o imprevisto. `Expense` (día a día) y `RecurringExpense` (recurrentes) son solo nombres internos.
- Vocabulario fijo: **Gastos** (Todos, Día a día, Recurrentes, Calendario), **Gastado**, **Por pagar**, **Libre este mes**, **Ya lo pagué**, **Ir a pagar**, **Medio de pago**, **Email** (no "Correo"), **Personal**, **Hogar** y los roles **Dueño**, **Administrador**, **Miembro** y **Solo lectura** (fuera de la lista de miembros, "Dueño del hogar").

## Comentarios en el código

No agregues comentarios ni notas que repitan lo que el código ya dice, cuenten el cambio que hiciste o dejen código comentado. Comentá solo lo que no se entiende leyendo el código, como el motivo de una decisión o de una excepción, y en pocas palabras.

## Al terminar un cambio

Si agregaste, modificaste o eliminaste algo, revisá la documentación afectada (`README.md`, `AGENTS.md` y `docs/`) antes de dar la tarea por terminada. Revisar no obliga a editar. Buscá:

- Datos desactualizados o que contradicen al código u otro documento.
- Información repetida: dejala en un solo lugar y enlazala.
- Documentos o secciones sin referencia.
- Texto más largo o enredado de lo necesario. Acortar no es un objetivo en sí: si un tema necesita detalle para entenderse bien, ampliarlo está bien.

Antes de crear un documento nuevo, fijate si el tema entra en uno existente. Si lo creás, enlazalo desde el `README.md`, y desde `AGENTS.md` si hay que leerlo antes de tocar algo.

Cerrá la respuesta diciendo qué actualizaste o que no hizo falta, y si la documentación quedó coherente. Si algo queda pendiente o dudoso, decilo.

`docs/plan-monway.md` sigue siendo una referencia, no documentación oficial, pero actualizalo si durante el desarrollo cambia algo de lo que describe.
