# Diseño

Reglas y medidas de la interfaz. El tono de los textos y el vocabulario fijo están en [AGENTS.md](../AGENTS.md).

## Consistencia

- Las pantallas nuevas se arman con los componentes de `components/ui` y `components/`, y siguen el estilo de las que ya existen.
- No cambiar el tamaño de un control con clases sueltas en una pantalla. Si hace falta otra variante, se agrega al componente y se anota acá.
- Solo se rompe la consistencia si algo muy específico lo necesita sí o sí. En ese caso, dejar un comentario en el código con el motivo.

## Títulos

Los títulos de pantalla usan `Title` (`components/title.tsx`), con `as="h2"` si no es el principal.

## Estructura de pantalla

- El contenido de todas las secciones ocupa todo el ancho (Primeros pasos no, porque es un recorrido aparte), con padding lateral de 20 px en celular, 32 px desde `sm` y 40 px desde `lg`.
- Las columnas se deciden por el ancho del contenido (`@container`, `@4xl`) y no por el de la ventana, porque el sidebar se contrae. Por debajo, una columna. El orden del DOM es el de lectura en las dos.
- `PageHeader` (`components/page-header.tsx`): `Title`, con un avatar a la izquierda si hace falta, y una acción a la derecha, que baja de línea si no entra.
- Las secciones usan `Card` de shadcn, una sola superficie sin cards adentro. `CardSection` (`components/card-section.tsx`) suma la región y, arriba de la card, el título (16 px, peso medio), el contador y una acción. El encabezado mide lo mismo con botón o sin él, salvo en las secciones `compact` (sin acción, como Medios de pago), donde no reserva el alto de un botón y el título queda a 16 px de la card. El padding es de 16 px en celular y 24 px desde `sm` (`--card-spacing`, ajustado en `card.tsx`). Entre secciones van 16 px.
- Filas con `Item` (mínimo 64 px) dentro de `CardRow`, y `CARD_ROWS` en el contenedor: el texto queda alineado con el padding de la card, el divisor ocupa el ancho del contenido y el fondo de hover sobresale. En una fila, el avatar, el texto, la insignia y los botones comparten el centro. Nombre y detalle van en 14 px con interlineado de 20 px, y las insignias en 12 px. Una fila es enlace, con flecha, solo si hay algo para hacer ahí. Íconos con `IconTile`, estados vacíos con `Empty`.
- `Badge`: solo `default`, `outline`, `secondary`, `primary-light`, `warning-light`, `warning` (lleno, para lo que apura) y `destructive-light`, en tamaños `default`, `lg` y `xl` (los menores tienen texto de menos de 12 px). `RoleBadge` muestra siempre ícono y texto.
- **Totales:** `StatCard` y `StatGrid` (`components/stat-card.tsx`): nombre, cifra grande, un detalle y un ícono con color según el tono. La grilla reparte todo el ancho entre las que haya, así no quedan huecos.
- `ConfirmDialog` (`components/confirm-dialog.tsx`, sobre `alert-dialog`) para confirmar acciones destructivas. Si la acción falla queda abierto y muestra el error.
- `Avatar` suma el tamaño `xl` (64 px).

## Medios de pago

`/personal/payment-methods`. Primero la sección Efectivo con un `Switch`, que es fija, y debajo una `CardSection` por tipo (Cuentas, Tarjetas de crédito, Billeteras) con filas `Item` que no son enlaces: cada una tiene un lápiz que abre la edición y un tachito que confirma y elimina. Alta y edición van en `Overlay` con URL propia (`/new` y `/:methodId`); el alta elige el tipo con `Tabs` (Cuenta, Crédito y Billetera), con una línea de ayuda corta debajo que cambia según el tipo, y la edición no, porque el tipo no cambia. El cierre y el vencimiento de una tarjeta se eligen con un selector del 1 al 31 (`DaySelect`), porque se repiten todos los meses y no necesitan mes ni año. Los últimos 4 dígitos son un campo de texto numérico que ignora todo lo que no sea un dígito y no usa `autocomplete="cc-number"`, para que el navegador no ofrezca el número completo. Si el medio está en uso, el diálogo de eliminar explica por qué no se puede.

Con 5 medios o más (sin contar Efectivo) aparece arriba de los grupos la misma barra de Miembros: buscador por nombre y selector múltiple de **Tipo** (Cuenta, Tarjeta de crédito, Billetera), con las mismas reglas, el mismo ancho (256 px) y el mismo **Limpiar filtros** sin resultados. Los grupos sin coincidencias se ocultan y Efectivo no se filtra (`method-filters.tsx`).

### Billeteras, marcas y bancos

En Billetera se elige el proveedor de una lista con buscador (`ProviderCombobox`, agrupada, con alias como "DolarApp" para ARQ). **Otra** va al final y deja el proveedor vacío. El nombre siempre se ve: con una opción de la lista se completa solo ("ARQ (DolarApp)") y se puede cambiar, así la misma billetera se carga más de una vez ("ARQ global" y "ARQ local"); con **Otra** se escribe a mano. El backend guarda además su `provider`. En Tarjeta se elige primero el banco emisor y después la marca, las dos con el mismo desplegable con buscador; en Cuenta, el banco. Los dos son opcionales ("Sin banco"), el nombre siempre se ve y se sugiere solo con la marca y el banco ("Visa Banco Provincia"), hasta que la persona lo cambia. En la lista de medios, el logo del banco tiene prioridad sobre el de la marca. Las listas y los alias están en `features/payment-methods/providers.ts`.

Los logos son archivos en `frontend/public/provider-logos/`, con el nombre que indica el campo `logo` de cada opción. `ProviderIcon` los muestra en un cuadrado redondeado de 40 px y, si la opción no tiene archivo, muestra su inicial. Para sumar un logo se copia el archivo a esa carpeta y se escribe su nombre en `providers.ts`. Los de Mercado Pago, PayPal, Binance, Wise, Payoneer y las marcas de tarjeta salen de Simple Icons (CC0) y los demás de los sitios de cada marca. Los de los bancos salen de los sitios de cada banco y de Wikimedia Commons, recortados al símbolo. Faltan los de Naranja X, Personal Pay, Cuenta DNI, MODO, Claro Pay, Prex, Buenbit, las tarjetas Naranja y Cabal, y los bancos Supervielle, Patagonia y Credicoop.

## Gastos

En Personal, tres pestañas que son rutas: **Todos** (`/personal/expenses`, la entrada a Gastos), **Día a día** (`/personal/expenses/daily`) y **Recurrentes** (`/personal/expenses/recurring`). Un hogar tiene solo Todos, sin pestañas. El mes (`?month=`) viaja en los enlaces de las pestañas, aunque solo lo usa Todos; a la derecha de las pestañas (debajo en celular) va su selector, con **Volver a este mes** si se está en otro. En la línea del título va el botón verde **Cargar gasto**; en celular (por debajo de 768 px) va debajo de las pestañas, a todo el ancho (en un hogar, nada con solo lectura): en Todos pregunta el tipo y en las otras dos abre su alta, porque la pestaña ya lo dice. Sin gastos lo reemplaza la card punteada (`components/add-card.tsx`), que Primeros pasos muestra siempre porque no tiene otro botón.

Las tres tienen 32 px entre bloques y 8 a 12 px dentro de cada uno. Arriba de todo, las tres tienen el mismo resumen (`components/summary-card.tsx`): etiqueta, cifra y detalle de un lado y las cifras secundarias (`SummaryMetrics`, una por fila) del otro; desde 672 px de ancho van lado a lado y en angosto una debajo de la otra. Mientras carga se ven skeletons con la forma del resumen y de las filas (`components/expenses-skeleton.tsx`).

Las listas salen de `components/list-group.tsx`: en Todos y Día a día es una sola card y cada día es un encabezado adentro (`ListSection`); en Recurrentes, cada grupo tiene su card (`ListGroup`). El contorno de la card es un borde del mismo color que los divisores. Las filas son `ListRow` (`components/list-row.tsx`): ícono, nombre con sus insignias, detalles, monto y el menú "⋯". En celular el monto va en la línea del nombre y el detalle usa todo el ancho; el nombre no se corta y el medio de pago sí, con "…". Recurrentes es también el paso 2 de Primeros pasos, con las mismas filas pero sin botones de pago ni resumen, y sin imagen en **Editar**. De arriba hacia abajo:

- **Resumen del mes** (`recurring-progress.tsx`): "Te faltan $ X" con la barra de progreso debajo y, al lado, **Próximo pago** (nombre, fecha y monto, en ámbar si venció) y **Pagado** ("$ X de $ Y"). Si no falta nada, "Pagaste todo lo de este mes" con un check y lo pagado, sin barra ni **Pagado**. Los dólares van aparte y los gastos sin monto se avisan debajo de la cifra. Solo en Gastos y con al menos un gasto.
- Los grupos, por estado y con lo que vence antes primero (`utils/status-groups.ts`): **Para pagar ahora** (vencido y hasta 3 días, más los débitos por confirmar; con el título en ámbar), **Más adelante este mes**, **Próximo mes** (siempre abierto), **Más adelante**, para lo que vence después del mes que viene (estos dos no tienen botón de pago), y **Ya pagado** (atenuado, con el chip gris "Pagado · 5 dic"; la fecha sale de `paid_on`, el día del último pago del mes). Desde 1024 px de ancho, **Ya pagado** va en una columna a la derecha de los pendientes; si no, debajo. Sus filas tienen la forma de celular en cualquier ancho. El grupo muestra su total solo con más de un gasto, y **Próximo mes** y **Más adelante** nunca, porque no suman lo que ya se pagó y vuelve a vencer. Cada gasto está en uno solo, y un pago de este mes con otro vencimiento en el mismo mes sigue pendiente.
- Las **sugerencias** van al final, con el título **¿Te falta alguno?** como el de los grupos: 6 en varias líneas y **Ver más** como último chip para el resto. Sin gastos van arriba, todas en una sola fila con scroll horizontal que también se mueve con la rueda del mouse (`lib/scroll-sideways.ts`), y Primeros pasos las muestra así siempre, con la card punteada. Las de lo que cambia en casi cada pago, como Luz o Expensas, abren con el switch del monto prendido, y las de lo que sube cada tanto, como Alquiler, no; las ya cargadas desaparecen.

Cada fila: ícono de la categoría (o la imagen propia), nombre con el `Badge` de estado y el detalle con la fecha primero, "Próximo pago: 24 dic · Medio" ("Venció el", "Se debita el" o "Débito del" según el caso, con el ícono del medio, el logo del banco o de la marca, o el del tipo). La frecuencia se aclara en otra línea solo si no es mensual. Las fechas (`lib/format-due-date.ts`, en toda la app) suman el año solo si están a 6 meses o más. A la derecha, el monto (si cambia en cada pago, con "Último monto" mientras no esté pagado, o "Monto variable" si no hay), el botón de pago y el menú "⋯" (`components/actions-menu.tsx`) con **Editar** y **Eliminar**, que pide confirmación. En celular el botón baja debajo del texto. El estado es un `Badge` con ícono, más fuerte cuanto más cerca (`dueLevel` en `utils/due-status.ts`): **Vencido** en rojo; **Vence hoy**, **Vence mañana** y **Vence en 2 o 3 días** en ámbar lleno; de 4 a 7 días y **¿Se debitó?** en ámbar suave.

El botón es **Ya lo pagué**, con borde y texto verdes (`variant="accent"`, igual que **Sí, se debitó**; **Otro monto** va con borde), siempre en la fila y nunca en el menú, porque es lo que se repite todos los meses. Lo que se debita solo no se da por pagado: desde el día del débito muestra **¿Se debitó?**, con **Sí, se debitó** (un toque si el monto es siempre el mismo; si cambia, abre el diálogo) y **Otro monto**. Lo ya pagado no tiene botón.

**Ya lo pagué** (`/:expenseId/pay`) es el formulario del día a día reducido a monto con moneda (y cotización), medio y fecha, con el nombre y el vencimiento debajo del título. Trae el último monto y la fecha de hoy, o la del débito. Al guardar, el aviso trae **Deshacer** durante 8 segundos. En el alta, si el próximo pago es hoy, aparece el interruptor **Ya lo pagué**, que agenda y paga a la vez.

Alta y edición van en `Overlay` con URL propia (`/new` y `/:expenseId`, bajo la pestaña). Una sugerencia abre el alta con el nombre y la categoría puestos (`?suggestion=`). El diálogo pide nombre, categoría, monto con moneda, el interruptor **El monto cambia en cada pago** (apagado, el monto es obligatorio; prendido, pasa a ser **Último monto (opcional)**), frecuencia, próximo pago y medio de pago; debajo del medio va el interruptor **Se debita solo**, solo con un medio que no sea efectivo. La edición suma el **Historial de montos** (fecha, cuánto cambió respecto del anterior y monto, los últimos 6 con **Ver todos**), sin porcentaje si cambió la moneda. La edición muestra el próximo pago y, si no se toca la fecha ni la frecuencia, guarda la fecha original.

La lista de medios (`PaymentMethodSelect`) muestra cada medio con su ícono, también el elegido con el select cerrado, y "Sin medio" y **Agregar medio** llevan un ícono de línea. El ícono llega armado desde `app/pages/method-options.tsx` (`MethodIcon`, el mismo de la lista de Medios de pago), porque una feature no importa de otra. Termina con **Agregar medio**, que abre el alta de un medio encima del diálogo, como estado local y no como ruta, para no perder lo escrito; al guardar deja el medio elegido. El alta va fuera del `<form>`, porque un submit de un formulario dentro de otro subiría por el árbol de React hasta el de abajo.

- **Importes:** `MoneyInput` (`components/money-input.tsx`) muestra el símbolo de la moneda, acepta solo dígitos, punto y coma, y pone los puntos de miles mientras se escribe ("420000" se ve "420.000"). Un punto escrito a mano se respeta hasta saber si es de miles; si quedan 1 o 2 dígitos detrás, al salir es decimal ("1234.5" pasa a "1.234,50"). `lib/money.ts` lee a la argentina (punto de miles y coma de decimales) y trabaja en centavos enteros.
- **Fechas:** `DatePicker` (`components/date-picker.tsx`) es el `Calendar` de shadcn en un `Popover`, en español, con semana desde el lunes y días de 44 px. Guarda `yyyy-MM-dd` y lo lee como día local. Los días y las flechas usan el hover de los menús (`accent`), porque el `muted` del modo oscuro es el fondo del desplegable. El cierre y el vencimiento de una tarjeta siguen siendo un selector del 1 al 31, porque se repiten todos los meses.

### Todos, Día a día y Cargar gasto

El **+** y el botón **Cargar gasto** del sidebar (`?new=expense`) abren en Personal "¿Qué gasto querés cargar?", con dos cards con descripción y ejemplos: **Gasto del día a día**, primera, y **Gasto recurrente**. Cada una reemplaza el diálogo por su alta (`?new=daily` o `?new=recurring`) sobre la pantalla actual. En un hogar se abre directo el gasto del día a día, porque los que se repiten son solo de Personal.

El gasto del día a día guarda en el espacio activo. Pide monto y moneda, categoría, quién pagó (solo en un hogar), medio de pago, cuotas (solo con tarjeta de crédito), fecha hasta hoy, nota opcional y, al final, el interruptor **Es un gasto puntual** (apagado), para lo aislado o imprevisto; la lista lo marca con **Puntual**. El pago de un recurrente lleva la marca **Recurrente**, no se puede marcar como puntual y, al eliminarlo, avisa que puede volver a quedar pendiente. En dólares suma la cotización, sugerida según el medio y el día, con su fuente y el equivalente en pesos debajo. En un hogar aclara que los demás van a ver el medio, y si pagó otra persona no lo pide. Al guardar, el aviso "Guardado en Personal" (o el nombre del hogar) dura 8 segundos y trae **Deshacer**, de la misma altura que un botón.

La categoría se elige con `CategoryPicker` (`components/category-picker.tsx`): hoja con buscador en celular y desplegable con buscador en escritorio.

**Todos** muestra cualquier mes hasta el actual, con los dos tipos. De arriba hacia abajo:

- Selector de mes.
- **Resumen del mes** (`month-summary.tsx`), una sola card con **En qué se fue**: desde 672 px de ancho van lado a lado, y en angosto una debajo de la otra. De un lado, **Gastado** (el mes lo dice el selector de arriba), la misma comparación de Inicio con la aclaración "Sin puntuales ni recurrentes" y, debajo de una línea, **Día a día**, **Recurrentes** y **Por pagar**, una por fila. Por pagar es lo que falta de los recurrentes, solo en el mes en curso y en ámbar si queda algo; si no queda nada dice **Al día** con un check. Con algo pendiente, la fila es un botón con flecha, cerrado al entrar, que despliega la lista (`pending-list.tsx`): nombre, "Vence el 24 dic" o "Venció el 20 dic" (en ámbar) y monto, o "Monto variable", con lo que vence antes primero. Lo que se debita solo dice "Se debita el" o "Débito del", sin ámbar. Si algo vence más de una vez en lo que queda del mes, dice "3 pagos" y muestra la suma. Tocar una fila lleva a Recurrentes, con ese gasto a la vista y resaltado un momento; no abre el pago, para que un toque no meta en un formulario. Un mes cerrado se compara completo con el anterior. En un hogar quedan el total y la comparación. "Recurrentes" cuenta los dólares en pesos, así que puede no coincidir con lo pagado en su pestaña, que los muestra aparte.
- **En qué se fue** (`category-breakdown.tsx`): una barra con las 4 categorías más grandes, cada una de un color (`--chart-1` a `--chart-4`, por orden de tamaño), y "Resto" en gris; debajo la lista en una columna con el porcentaje y el monto, así el color no es lo único que dice algo. Apuntar una fila (mouse o teclado) la tiñe de su color y atenúa los demás tramos de la barra. Cada categoría es un botón que filtra la lista y tocarla de nuevo la suelta; usa el mismo filtro que el selector, así que van sincronizados. La elegida lleva un check y las demás se atenúan. **Resto** despliega las demás. Las cifras no cambian al filtrar.
- Buscador y selectores de **Tipo** (solo en Personal), categoría y medio, con las reglas de Miembros y solo con las categorías y los medios que aparecen en ese mes. En escritorio el buscador mide como mucho 384 px. Por debajo de 768 px quedan el buscador y un botón **Filtros** con la cantidad elegida, que abre los selectores en una hoja. Con cualquier filtro, el total del mes no cambia: la suma de lo filtrado va debajo, junto a la cantidad de resultados. **Limpiar filtros** aparece al filtrar, al final de la barra; en celular, debajo del buscador y en la hoja.
- Los gastos agrupados por día, y los días con más de un gasto, con su total ("Ayer · $ 124.314"); las cuotas de compras de otros meses van al final, en **Cuotas de compras anteriores**. Cada fila (`expense-row.tsx`) es concepto con **Puntual** o **Recurrente**, "Categoría · Medio" debajo, y el monto a la derecha. Bajo eso van la cuota con el total y la fecha de compra, y quién pagó; en dólares, el monto suma los pesos y la cotización. Las notas largas no se cortan.

**Día a día** es para cargar rápido: solo el mes en curso y sin los pagos de recurrentes, ni en la lista ni en el total. No lleva gráfico ni **En qué se fue**. De arriba hacia abajo:

- **Gastado del día a día** y, al lado, **Hoy**, **Puntuales** (cada una "Sin gastos" si está en cero) y cómo viene contra el mes pasado a esta altura, si hay con qué comparar (ámbar si gastaste más, verde si menos, siempre con ícono y texto).
- Dentro de la misma card y a todo el ancho, **Repetir**: hasta 4 chips con lo que más se carga (mismo concepto, categoría y medio, al menos 2 veces entre este mes y el pasado, sin pagos de recurrentes ni cuotas). Abren el alta con todo puesto salvo el monto, que es el primer campo (`?new=daily&repeat=<id>`).
- Los **avisos de vencimiento** (hasta 3): un recurrente que vence hoy o ya venció, con **Ya lo pagué** para no cambiar de pestaña. Un débito automático no avisa: se confirma en Recurrentes.
- La misma lista de Todos, con buscador y selectores de categoría y medio.
- Como cierre de la lista, **Ver noviembre** (el mes pasado), que lo abre en Todos.

La fila no abre nada al tocarla: todas las acciones van en el menú "⋯", en cualquier ancho. **Editar**, **Duplicar** (abre el alta con la fecha de hoy y el monto copiado, `?new=daily&duplicate=<id>`; no está en los pagos de recurrentes), **Pasar a Hogar** (solo en Personal y si hay un hogar donde pueda cargar) y **Eliminar**, que pide confirmación. Sin permiso para cambiarlo, la fila no tiene menú. Editar vuelve a la misma pestaña y mes.

En Inicio, los últimos gastos son filas `Item` que no se tocan. Los enlaces viejos a `/transactions` redirigen a Gastos.

### Imagen de un recurrente

En la fila el recuadro de la izquierda es fijo. En el formulario, **Categoría** va al lado de **Frecuencia** y **Próximo pago** al lado de **Medio de pago** cuando hay lugar (en celular, en una columna). La imagen se cambia en **Editar**: a la izquierda de **Nombre** está el ícono, con un lápiz en la esquina (`image-button.tsx`), que abre encima **Personalizar imagen**: vista previa, **Subir imagen** (elegir o arrastrar; JPG, PNG o WebP de hasta 5 MB), **Guardar** y, si ya hay una, **Quitar imagen**, que vuelve al ícono de la categoría. Se guarda en el momento, sin esperar a **Guardar cambios**. Antes de subirla se recorta al centro en cuadrado y se achica a 128 px (`utils/resize-image.ts`). La imagen se ve en Recurrentes, en Próximos vencimientos y en sus pagos en Todos; en un hogar no, porque es personal. Los gastos del día a día no tienen, y en Primeros pasos no se edita.

## Ingresos

`/personal/income`. Tiene dos secciones, con la misma forma que Gastos pero no las mismas cards, porque son pocos y pesan más.

**Lo que cobrás:** cards anchas en una columna, que no son enlaces: como en Medios de pago, cada una tiene un lápiz que abre la edición y un tachito que confirma y elimina. Muestra el ícono del tipo, tipo y nombre ("Sueldo · Empresa"), el próximo cobro (o "Sin fecha fija") y, debajo, el monto grande alineado a la izquierda ("Variable" y, si hay, "Promedio $ X" al lado); más abajo, en chips, la frecuencia, "Con aguinaldo" y "Entra en ...". **Agregar ingreso** va en el encabezado de la sección. Sin ingresos se ven en su lugar los cinco tipos (Sueldo, Jubilación, Alquiler, Asignaciones, Otro) en cards con su descripción, que abren el alta con el tipo elegido (`?kind=`), y debajo el interruptor **No tengo ingresos propios**, solo si no hay condición fiscal.

Alta y edición van en `Overlay` con URL propia (`/new` y `/:incomeId`); eliminar no está en la edición sino en la card. El alta sin tipo (`/new`) muestra primero la lista de tipos y, al elegir uno, reemplaza la ruta por `?kind=` y abre el formulario. El tipo no cambia al editar. El formulario no tiene desplegables: nombre (opcional, primero, porque distingue "Sueldo · Empresa"), monto (**Fijo** o **Variable**, que pide un promedio opcional) con la moneda al lado, frecuencia (con **Sin fecha fija**, que oculta la fecha), próximo cobro, en sueldo y jubilación **Cobro aguinaldo**, y **Entra en** al final. **Entra en** no ofrece tarjetas de crédito, tampoco al agregar un medio desde ahí, y comparte con Gastos el select de medios (`PaymentMethodSelect`), la moneda (`CurrencySelect`, con la bandera de cada país como SVG propio en `CurrencyFlag`, no emoji, y decorativa), las frecuencias (`lib/frequency.ts`) y el próximo pago (`lib/format-due-date.ts`).

**¿Facturás?:** sección aparte con una sola opción, **No facturo**, **Monotributo** o **Responsable inscripto**, como 3 cards con estado (la elegida con borde verde y un check, hover verde) y no como radios: con flechas un radio se elige al recibir el foco, y acá elegir guarda o abre un diálogo. Las dos de los extremos se guardan al elegirlas; Monotributo abre su diálogo (`/income/monotributo`) y recién al guardar queda elegido. Con monotributo se ve un resumen ("Categoría C · Cuota $ 30.000 · vence el 20 · Sumada a tus gastos") con **Editar**. El diálogo pide la categoría (A a K) y, opcionales, la cuota y el día de vencimiento (`DaySelect`, ahora en `components/`), más el interruptor **Sumar la cuota a tus gastos**, que exige los dos. Dejar el monotributo con la cuota sumada pide confirmar, porque la quita de Gastos.

## Primeros pasos

`/onboarding`, fuera de los espacios y sin sidebar, con su propio layout (`app/layouts/onboarding-layout.tsx`): el logo, **Terminar después** y, en escritorio, la lista de pasos a la izquierda (con "(hecho)" para los cargados, no solo un tilde); en celular, "Paso 1 de 3" arriba. El contenido sigue el ancho de cada pantalla.

- **Bienvenida:** los 3 pasos con su bajada, el aviso de que nunca se piden números completos, **Empezar** y **Lo hago después**.
- **Pasos** (`/onboarding/payment-methods`, `/expenses`, `/income`): las bajadas viven solo acá y aclaran que es una carga inicial. El paso 1 suma tres cards (Cuenta, Crédito, Billetera, con "N cargadas" en un chip al pie) que abren el alta con el tipo elegido, sobre la lista de Medios de pago, con el efectivo apagado al empezar. Los pasos 2 y 3 son el tablero de Gastos y la pantalla de Ingresos. Al pie, **Atrás** (al paso anterior o a la bienvenida), **Saltear paso** y **Continuar** (**Terminar** en el 3), que se habilita con al menos un medio, un gasto o algo declarado; si no, un aviso lo explica. Todo se guarda al confirmar cada diálogo, así que saltear, volver o salir no pierde nada. Los diálogos se abren sobre el paso con su propia URL (`/onboarding/expenses/new`) y vuelven a él.
- **Listo** (`/onboarding/done`): una fila por paso con un resumen de lo cargado (los nombres, hasta tres y "y N más"; en ingresos, también la condición fiscal) y **Editar**, o "Pendiente" y **Completar**, y **Confirmar e ir al inicio**. Se ve siempre, aunque esté todo cargado, para repasar antes de salir.

## Inicio

Con los dos espacios. De arriba hacia abajo: **Completá tu configuración**, los totales del mes (`month-stats.tsx`, sin gráfico) y, en dos columnas si entran, **Próximos vencimientos** (3, con lo vencido primero, solo en Personal) y **Últimos gastos** (5 del mes, con su fecha, sin las cuotas de compras anteriores). Lo que no tiene datos no se muestra; sin gastos ni vencimientos, un estado vacío. **Libre este mes** todavía no está.

**Completá tu configuración** aparece solo en Personal: una fila por paso pendiente (de 44 px, con acceso directo al paso) y **No mostrar más**. No aparece si no falta nada, si se ocultó, ni mientras cargan o fallan los datos, porque con todo pendiente se vería y después se achicaría.

## Animaciones

Solo se anima lo que explica un cambio: algo se abre, se cierra o sale de una lista. Elegir una opción o cambiar de pantalla es inmediato; de un botón solo se anima que está presionado.

- **Diálogos, hojas y menús:** apertura y cierre en CSS, como vienen de shadcn.
- **Confirmación de Primeros pasos** (`components/success-screen.tsx`): al tocar **Confirmar e ir al inicio** una capa a pantalla completa dibuja un check verde con "Todo listo" y, a los 1,5 s, lleva a Inicio. Es la única animación de celebración: se saltea con un toque o Escape, con "reducir movimiento" no se dibuja y dura 0,8 s, y el lector de pantalla recibe un aviso. Los tiempos están en `config/motion.ts`.
- **Listas** (Miembros, Por aprobar, Invitaciones abiertas y los gastos de Todos y Día a día al filtrar, donde también se funden los días que quedan vacíos): la fila que sale se funde y las demás ocupan su lugar. Usan `AnimatePresence` y `layout`, con `layoutDependency` igual a la posición de la fila para que no se animen cuando se mueve la card entera. Los tiempos están en `config/motion.ts`. Se usa `m` y no `motion`, porque `LazyMotion` es `strict`.
- **Gráfico del mes** (sin pantalla por ahora: pasa a Inicio en una segunda etapa): la línea de este mes se dibuja una vez al entrar, en 0,4 s. Es una excepción a "solo se anima lo que explica un cambio"; con "reducir movimiento" no se anima.
- **Presionar:** solo los botones (`Button`, los del sidebar y la barra inferior, y los chips) se achica al 97 % mientras se toca, sin efecto con "reducir movimiento". Es la clase `pressable` (`index.css`): `Button` y el sidebar ya la traen, y un botón armado aparte tiene que sumarla. Selectores, pestañas, cards y filas no la llevan.
- **Hover y foco:** solo cambian de color. La excepción son las flechas de **Atrás** y **Terminar después**, que se corren 4 px hacia donde apuntan al pasar el mouse (sin animación con "reducir movimiento"). Las cards que se eligen (tipos de medio, de ingreso y de gasto) usan hover verde, `hover:border-primary/40 hover:bg-primary/10`, y no el gris de `muted`.
- **Fila señalada:** al llegar a Recurrentes desde **Por pagar**, el fondo de esa fila se tiñe de verde y se apaga (`row-highlight`, en `index.css`). Es solo un cambio de color.
- Con "reducir movimiento" las listas solo funden. Ninguna animación bloquea un clic ni demora un guardado.
- En los tests las animaciones se saltean (`MotionGlobalConfig.skipAnimations` en `testing/setup.ts`).

## Alturas

| Control | Con mouse | Táctil | Clases |
|---|---|---|---|
| Input | 40 px | 44 px | `h-(--input-button-height)` |
| Botón (`default` y `lg`) | 40 px | 44 px | `h-(--input-button-height)` |
| Botón de ícono (`icon`) | 40 px | 44 px | `size-(--input-button-height)` |
| Tabs (lista) | 48 px | 48 px | `h-12` |
| Botón del sidebar | 40 px | 44 px | `h-(--input-button-height)` (`SidebarMenuButton` en `default`) |
| Ítem de menú desplegable | 40 px | 44 px | `min-h-(--input-button-height)` |
| Abrir o contraer el sidebar | 40 px | 44 px | `SidebarTrigger`, tamaño `icon` |

- En el desplegable de un combobox el buscador va sin caja, con una línea gris debajo y 4 px de margen (no de relleno de la lista, para que no se vaya al scrollear y el texto no se corte contra la línea) hasta las opciones (como en el selector de país del teléfono). Es el estilo base de `ui/combobox`, no se redefine en cada uso.
- `TabsList` usa `muted`, y en modo oscuro `bg-black/30` dentro de diálogos y hojas: ahí el fondo es ese mismo gris y las pestañas no se distinguían.
- Input, selector y combobox comparten el mismo borde: con foco el borde pasa a `ring` y con error a `destructive`, sin anillo alrededor.
- Inputs y botones miden lo mismo para que queden alineados en un formulario. La altura se define solo en `--input-button-height` (`src/index.css`).
- La variable cambia con `pointer: coarse` y no con el ancho de pantalla, porque lo que importa es si se toca con el dedo.
- Si un control se dibuja más chico que el área táctil mínima, se extiende el área con un pseudoelemento (ver `TabsTrigger` y `Switch`). Lo mismo con los enlaces dentro de un texto.
- No usar los tamaños `xs`, `sm`, `icon-xs`, `icon-sm` ni `icon-lg` del botón: no llegan a 44 px.

## Estructura de la app

Las pantallas con sesión comparten `app/layouts/app-layout.tsx`. La base es el bloque `sidebar-07` de shadcn, movido a `app/layouts/` porque el menú de cuenta usa features. Se le sacaron los proyectos, los submenús, el breadcrumb y el menú de equipos, que la app no tiene. No reinstalarlo encima.

El corte entre celular y escritorio es **1024 px** (`lg`), el mismo del acceso y de los `Overlay`. La tablet usa el layout de celular. `hooks/use-mobile.ts` y `components/ui/sidebar.tsx` están ajustados a ese corte y a estas medidas: no reinstalarlos sin volver a aplicarlas.

- **Escritorio:** sidebar de 16 rem, o 4 rem contraído (`SIDEBAR_WIDTH_ICON`). Arriba van el logo y el botón de contraer; en el medio, "Cargar gasto" y la navegación; abajo, el menú de espacio y cuenta. Contraído se oculta el logo, el menú de espacio queda como avatar y cada ítem muestra su nombre en un tooltip. El estado queda en la cookie `sidebar_state`. Ctrl/Cmd+B funciona solo en escritorio.
- **Celular:** barra superior (menú de espacio y cuenta) y barra inferior, las dos con el safe area. La barra inferior es Inicio, Gastos, +, Ingresos, Más en Personal e Inicio, Gastos, +, Hogar, Más en un hogar (`config/navigation.ts`). Con rol de solo lectura no hay "Cargar gasto" ni +, y el lugar queda vacío.
- **Menú de espacio y cuenta** (`app/layouts/space-menu.tsx`): un solo control, abajo en el sidebar (abre hacia arriba) y arriba a la izquierda en celular, como en Notion. El botón muestra el avatar del espacio activo, su nombre (en Personal, el tuyo; en un hogar, el del hogar, por ejemplo "Casa") y una flecha. El menú abre con el espacio activo (en Personal, tu nombre y tu email; en un hogar, su nombre y "N miembros · gastos compartidos"), seguido de **Configuración** (la del espacio activo, y en un hogar "Configuración del hogar") y **Mi cuenta** (siempre, lo tuyo como persona: nombre, foto, email y acceso). Después, en un hogar el email de la cuenta (en Personal ya está en la cabecera), y la lista de Personal y los hogares, con el activo marcado y scroll si son muchos; **Crear hogar** (abre el diálogo sobre la pantalla actual); y, separado por una línea, **Cerrar sesión**. **Configuración del hogar** lleva a Hogar (`/members`). Configuración (en Personal) y Mi cuenta están deshabilitados hasta que existan sus pantallas. Mientras carga muestra un `Skeleton`, y si falla la lista el menú ofrece "Reintentar".
- **Avatar del espacio:** Personal usa la foto de la cuenta (`UserAvatar`) o, si no hay, las iniciales. Un hogar usa `SpaceAvatar`: la inicial del nombre sobre el color del hogar, en blanco o negro según cuál contraste más (`readableForeground`). El color es libre, así que se usa solo en el avatar, nunca en textos ni fondos grandes, y el nombre siempre se ve.
- **Botones del sidebar:** son `SidebarMenuButton`, no `Button`, pero usan el mismo cursor y radio. Contraído, todos miden lo mismo que `SidebarTrigger` y quedan centrados en una columna.
- **Ítem activo:** `aria-current="page"`, peso semibold y un indicador (fondo en el sidebar, línea arriba del ícono en la barra inferior). Nunca solo el color. En el celular, lo que no tiene lugar propio (Medios de pago) marca **Más**, que es desde donde se llega. En el sidebar son ítems propios (`hooks/use-nav-items.ts`).
- **Avatar:** la foto de Google y, si no hay, las iniciales de nombre y apellido (`features/users/components/user-avatar.tsx`).
- **Avisos:** con Sonner (`toast`), abajo a la derecha, en tema oscuro y sin `next-themes`. Llevan color según el tipo (`richColors`), siempre con su ícono, y usan la tipografía de la app. El botón del aviso (**Deshacer**) va transparente, con borde y texto del color del aviso. En celular y tablet quedan por encima de la barra inferior.

## Overlay

`components/overlay.tsx` (diálogo de 512 px con padding de 24 px; hoja con padding de 20 px, `max-w-xl` centrada, con safe area; los dos con alto máximo y scroll interno, y fondo `bg-black/60`) muestra un detalle o formulario con URL propia: hoja inferior por debajo de 1024 px (`sheet`) y diálogo centrado desde ahí (`dialog`, instalado con la CLI de shadcn). Lleva título obligatorio (es el nombre accesible), descripción opcional, foco atrapado y cierra con Escape o con el botón Cerrar. El botón de cierre es propio en los dos: queda centrado con el título y con la X alineada al borde del contenido. Toma el alto de su contenido. Uno abierto encima de otro es más angosto y trae su propio velo, que oscurece y bloquea el de atrás.

Las acciones van al pie en `OverlayFooter`, separadas por una línea: en la hoja a todo el ancho con la principal arriba, y en el diálogo a la derecha. Los que lo usan son rutas anidadas y al cerrar vuelven a la pantalla de abajo. Las excepciones son **Crear hogar** y **Cargar gasto**, que se pueden abrir desde cualquier pantalla: usan el parámetro `?new=` y al cerrar lo sacan.

## Hogar

Una sola pantalla en `/households/:householdId/members`, que se abre desde "Configuración del hogar" y desde Más. Es una sola columna. En este orden:

| Sección | Dueño | Administrador | Miembro y Solo lectura |
|---|---|---|---|
| Encabezado: avatar, nombre del hogar como título y menú "⋯" | Editar, Transferir y Eliminar | Editar y Salir | Salir |
| **Por aprobar** (solo si hay) | Con Aprobar y Rechazar | Sin botones, con la aclaración | No aparece |
| **Miembros** | Con **Invitar**. Cada fila ajena tiene un selector de rol y un botón para quitar | Con **Invitar**. Filas fijas, con el rol en una insignia | Ídem |
| **Invitaciones abiertas** (solo si hay) | Con Anular | Con Anular | No aparece |

**Invitar** va en verde, a la derecha de la barra de búsqueda y filtros, por ser la acción principal de la pantalla. La cantidad de miembros activos va junto al título de la sección, no debajo del nombre del hogar, para no repetirla. **Por aprobar** es igual a las demás secciones, con la card en color de aviso. Editar, transferir, eliminar y salir van en el menú "⋯" del encabezado (`household-actions.tsx`), porque se usan muy de vez en cuando. El Dueño no puede salir: el diálogo de transferir le explica cómo hacerlo. Lo que no corresponde al rol no se muestra, según `utils/permissions.ts`, pero el backend es el que decide.

En Miembros, el Dueño cambia el rol de los demás con el selector de la fila (se guarda al elegir; cada rol lleva una descripción corta bajo el nombre, definida en `CHANGEABLE_ROLES`) y los quita con el botón de papelera, que pide confirmación con `ConfirmDialog`. Una fila no se abre.

Justo debajo del título "Miembros", pegada a él, hay una barra (`toolbar` de `CardSection`) con un buscador y un selector de rol, e Invitar pegado a la derecha (apilados en celular). Se ven siempre que la lista haya cargado, en una línea desde `sm` y apilados en celular. En Miembros, la insignia de rol de las filas sin acciones (por ejemplo la tuya) va pegada al borde derecho, sin reservar el lugar del botón de quitar. El buscador ignora mayúsculas y tildes y acepta las palabras en cualquier orden, sobre el nombre que muestra la fila (el email si no cargó nombre). El selector es múltiple y queda abierto mientras se elige: sin selección dice "Todos los roles", con uno su nombre y con más "2 roles". Varios roles suman y se combinan con el buscador. Sin resultados aparece "No hay miembros que coincidan" con **Limpiar filtros**. Se filtra en el frontend, no afectan a Por aprobar ni a Invitaciones abiertas, y se reinician al cambiar de hogar.

Lo que cuelga de la pantalla es un `Overlay`. Si se entra por URL sin permiso, vuelve a Hogar:

- `/members/edit`: nombre y color, con vista previa. Usa el mismo formulario que Crear hogar.
- `/members/invite`: pestañas **Enlace** y **QR** (el contenido entra de izquierda a derecha al cambiar), selector "Entran como" (la lista de roles es la misma que la del selector de Miembros, con una descripción corta bajo cada nombre, y la del rol elegido queda debajo del select) y las reglas de la invitación. **Generar enlace** (o **Generar QR**) muestra el enlace con Copiar o el QR sobre fondo blanco, y la fecha de vencimiento en las reglas. Con la invitación generada desaparece el selector de rol y el pie ofrece **Listo** y **Generar otro**, que vuelve al estado anterior para elegir un rol y generar de nuevo. La pestaña Correo se suma cuando haya proveedor de correo.
- `/members/transfer` y `/members/delete` (hay que escribir el nombre): solo para el Dueño.

**Salir del hogar** se confirma con `ConfirmDialog`. La invitación que abre quien recibe el enlace es `/invite/:token`, fuera de la app, con su propio layout. Si ya no hay nada para hacer ahí (esperando aprobación, vencida o inexistente), ofrece **Ir a Inicio**.

## Foco y errores

- El foco y el error cambian solo el color del borde, sin ring. Los componentes recién instalados traen `ring-3`: sacarlo. En el botón verde el borde de foco es `foreground`, porque el verde no se distingue del fondo.
- En modo oscuro, `dark:border-input` le gana al borde de foco o de error. Hay que repetirlo con `dark:`.

## Formularios

- Se arman con react-hook-form, un esquema de Zod y `Field`, `FieldLabel` y `FieldError`. El control con error lleva `aria-invalid` y `aria-describedby`.
- Los campos se separan con `gap-4`.
- Se usa el modo por defecto de react-hook-form: valida recién al enviar y, desde ahí, saca cada error apenas se corrige. Validar al salir del campo marcaba errores con solo hacer clic afuera.
- El teléfono usa `PhoneInput` (`components/reui/phone-input.tsx`). Está modificado, no reinstalarlo.
- Entre iniciar sesión y registrarse se pasa con un enlace debajo del título, no con tabs, para que el registro entre sin scroll.

## Componentes nuevos

Antes de crear un componente, revisar siempre la documentación actual de shadcn (no la de memoria) para ver si ya existe uno o alguno que sirva de base. Desde `frontend/`:

```bash
npx shadcn@latest search -q <nombre>     # buscar
npx shadcn@latest docs <componente>      # links a la documentación y ejemplos
npx shadcn@latest add <componente>       # instalar
```

Si existe, se instala con la CLI, sin copiarlo a mano. Solo se escribe uno propio si no hay nada que sirva, y va en `components/`, no en `components/ui` (ahí solo hay shadcn).

La CLI los trae con sus medidas originales (32 px). Después de instalar:

1. Cambiar la altura por la de la tabla (`h-(--input-button-height)`). Selects, comboboxes y similares van como un input.
2. Revisar el área táctil.

Al reinstalar `button`, `input` o `tabs`, no sobrescribir sin volver a aplicar estas medidas.
