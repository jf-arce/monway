# Monway — Plan de la aplicación y guía de desarrollo

> **Nombre:** **Monway** (nombre definitivo; antes «Mi plata» era provisorio).
> **Versión del documento:** 2.2 · 8 de diciembre de 2026 (nombre Monway; stack definido: React + Django + Neon + R2 + Railway)
> **Etapa actual:** diseño terminado para V1 (87 pantallas). Lo que sigue es empezar a programar.
> **Diseño:** lienzo "Mi plata · Inicio" en Claude Design (las pantallas todavía muestran el nombre anterior «Mi plata»; al programar se usa Monway) (https://claude.ai/artifact/5gttHdnrwmcqPBqKfLKeVp). Cada vista de este plan nombra su tablero del lienzo.
> **Qué cambió respecto de la versión 1.1:** ver el [anexo A](#anexo-a-qué-cambió-respecto-de-la-v11).

## Índice

1. [Qué es](#1-qué-es)
2. [Usuarios, espacios y roles](#2-usuarios-espacios-y-roles)
3. [Cómo se maneja la app](#3-cómo-se-maneja-la-app)
4. [Módulos](#4-módulos)
5. [Mapa de vistas](#5-mapa-de-vistas)
6. [Flujos principales](#6-flujos-principales)
7. [Reglas de negocio](#7-reglas-de-negocio)
8. [Sistema de diseño](#8-sistema-de-diseño)
9. [Tecnología y estructura del proyecto](#9-tecnología-y-estructura-del-proyecto)
10. [Modelo de datos](#10-modelo-de-datos)
11. [Seguridad y privacidad](#11-seguridad-y-privacidad)
12. [Tareas automáticas y notificaciones](#12-tareas-automáticas-y-notificaciones)
13. [Plan de desarrollo por hitos](#13-plan-de-desarrollo-por-hitos)
14. [Pruebas y calidad](#14-pruebas-y-calidad)
15. [Límites](#15-límites)
16. [Riesgos](#16-riesgos)
17. [Decisiones pendientes](#17-decisiones-pendientes)
18. [Lo que falta diseñar](#18-lo-que-falta-diseñar)
- [Anexo A. Qué cambió respecto de la v1.1](#anexo-a-qué-cambió-respecto-de-la-v11)
- [Anexo B. Datos de ejemplo de las pantallas](#anexo-b-datos-de-ejemplo-de-las-pantallas)

---

## 1. Qué es

Una aplicación para **tener el control de la plata del día a día**: qué entra, qué sale, qué falta pagar y cuánto queda libre en el mes. Pensada para una persona monotributista que además comparte gastos con su casa.

### Problema que resuelve

- Los gastos están repartidos entre banco, tarjetas, billeteras y efectivo.
- Es fácil olvidar vencimientos, suscripciones y débitos automáticos.
- Los comprobantes quedan perdidos entre el correo, las fotos y las descargas.
- Como monotributista, hay que vigilar cuánto se facturó frente al tope.
- Los gastos propios se mezclan con los de la casa.

### Preguntas que tiene que responder de un vistazo

1. ¿Cuánta plata me queda libre este mes?
2. ¿Qué tengo que pagar y cuándo?
3. ¿En qué se me fue la plata?
4. ¿Cuánto cobré y cuánto me deben?
5. ¿Cómo vengo con el monotributo?

### Principios

| Principio | Qué significa |
|---|---|
| Cargar rápido | Un gasto común se registra en pocos toques |
| Menos trabajo manual | Lo que se repite se carga solo |
| El usuario confirma | Nada leído automáticamente se guarda sin revisión |
| Privacidad | Lo personal lo ve solo su dueño |
| Sin duplicados | Un mismo gasto no se cuenta dos veces |
| Nunca mueve plata | La app registra y avisa; los pagos se hacen en el sitio oficial o la billetera |

---

## 2. Usuarios, espacios y roles

Primero es para uso propio, pero está preparada para sumar a la familia.

### Espacios

| Espacio | Contenido | Quién lo ve |
|---|---|---|
| **Personal** | Gastos, ingresos, cuentas, tarjetas, facturas y monotributo personales | Solo yo. Ni el dueño del hogar puede verlo en otra cuenta |
| **Hogar** | Gastos compartidos y quién pagó cada uno | Los miembros, según su rol |

- Se puede usar la app sin pertenecer a un hogar. En ese caso el menú del espacio tiene solo Personal y **Crear hogar**.
- **Se puede pertenecer a más de un hogar**, con un rol distinto en cada uno y sin límite. Hay dos tipos de espacio, pero el menú lista Personal y todos los hogares de la persona.
- **Ingresos, facturas, monotributo y medios de pago son siempre personales.** No existen en el espacio Hogar.
- Un gasto cargado en Personal se puede pasar al Hogar con **Pasar a Hogar** (en la fila del movimiento).

### Roles del hogar

| Acción | Dueño | Administrador | Miembro | Solo lectura |
|---|:-:|:-:|:-:|:-:|
| Ver gastos del hogar | Sí | Sí | Sí | Sí |
| Cargar gastos | Sí | Sí | Sí | No |
| Editar o borrar los propios | Sí | Sí | Sí | No |
| Editar o borrar los de otros | Sí | Sí | No | No |
| Editar nombre y color del hogar | Sí | Sí | No | No |
| Invitar como Miembro o Solo lectura | Sí | Sí | No | No |
| Invitar como Administrador | Sí | No | No | No |
| Ver pendientes e invitaciones abiertas, y anular una invitación | Sí | Sí | No | No |
| Aprobar o rechazar el ingreso de un invitado | Sí | No | No | No |
| Cambiar roles | Sí | No | No | No |
| Quitar miembros | Sí | No | No | No |
| Salir del hogar | No (antes transfiere) | Sí | Sí | Sí |
| Transferir o eliminar el hogar | Sí | No | No | No |

- El rol **Dueño es único**: lo tiene quien creó el hogar, hasta que lo transfiere. La transferencia es inmediata: el Administrador elegido pasa a Dueño y el anterior queda como Administrador. El Dueño no puede salir ni cambiarse el rol; si está solo, puede eliminar el hogar. Eliminar es definitivo y borra también los gastos del hogar.
- **Invitaciones:** por enlace o QR (el correo se suma cuando haya proveedor de correo). Vencen a las 48 horas para aceptar, se usan una sola vez y las aprueba siempre el Dueño. Quien acepta queda "pendiente de aprobación" y el Dueño lo ve en Hogar con **Aprobar / Rechazar** (el aviso en Inicio queda para el Hito 8). El rol lo elige quien invita, dentro de lo que su rol permite, y se puede cambiar después. Un pendiente no vence.
- **Salir o ser quitado** borra la membresía, sin historial. Cuando existan los gastos, "quién pagó" tiene que apuntar al usuario y no a la membresía.
- **Idea a evaluar:** un rol "Hijo" con supervisión.

---

## 3. Cómo se maneja la app

Esta sección es nueva: reúne las decisiones de uso que se tomaron al diseñar las pantallas.

### 3.1 El espacio es un control global

- El espacio (**Personal** o el nombre del hogar, por ejemplo **Casa**) se elige **una sola vez, arriba y siempre visible**: un chip a la izquierda de la barra superior en el celular, y un botón debajo del logo en la barra lateral en escritorio.
- Al tocarlo se abre un menú con Personal ("Solo vos") y cada hogar de la persona ("N miembros · gastos compartidos").
- **Ningún formulario ni filtro repite el selector de espacio.** Todo lo que se carga va al espacio activo. Al guardar, el aviso lo confirma: «Guardado en Personal».
- En modo Hogar se nota dónde se está por el nombre y el avatar del selector, sin teñir la barra.
- Si el usuario no pertenece a un hogar, el chip dice "Personal" y el menú solo ofrece **Crear hogar** (al final de todos los menús, separado de la lista): nombre y color, con colores sugeridos, selector libre y vista previa. Quien lo crea queda como Dueño.
- La app arranca en **Personal**, para no compartir algo por error (decidido, ver [apartado 17](#17-decisiones-pendientes)).
- **Cada hogar tiene nombre y color propios**, y su avatar es la inicial del nombre sobre ese color, iguales para todos sus miembros, y los cambian solo el Dueño y los administradores. El color es libre, así que se usa solo en el avatar, nunca en textos ni fondos grandes. El nombre se ve siempre, para que ni el color ni la letra sean la única señal. Personal usa una "P" sobre un color neutro, para no repetir la foto de la cuenta, que ya está en el menú de cuenta.

### 3.2 Menú de cuenta (avatar)

Un avatar con la foto de Google o, si no hay, las iniciales, arriba a la derecha. Abre un menú con **Mi perfil, Ajustes, Ayuda y Cerrar sesión**. Ajustes, Ayuda y Cerrar sesión ya no están en "Más" ni en la barra lateral. En escritorio el mismo menú se abre desde la fila de la cuenta, abajo en la barra lateral.

### 3.3 Navegación

**Celular (barra inferior, con el botón + en el centro):**

| Espacio | Barra inferior | "Más" contiene |
|---|---|---|
| Personal | Inicio · Gastos · **+** · Ingresos · Más | Resumen, Movimientos, Medios de pago, Hogar, Comprobantes |
| Hogar | Inicio · Gastos · **+** · Movimientos · Más | Resumen, Hogar, Comprobantes |

**Escritorio (barra lateral):**

| Espacio | Principal | Más |
|---|---|---|
| Personal | Inicio, Gastos, Ingresos | Resumen, Movimientos, Medios de pago, Hogar, Comprobantes |
| Hogar | Inicio, Gastos, Movimientos | Resumen, Hogar, Comprobantes |

- En modo Hogar **lo que no aplica no se muestra** (no se deja en gris): no hay Ingresos, Facturas, Monotributo ni Medios de pago.
- En el celular, Hogar usa 5 lugares porque Movimientos reemplaza a Ingresos.
- Facturas y Monotributo se abren desde Ingresos (tarjetas de acceso). **Solo las ve quien factura** (condición fiscal Monotributo en Ajustes).
- Pantallas de detalle (Facturas, Monotributo, Detalle de tarjeta, formularios) usan una barra con flecha atrás y título, sin barra de espacio.
- **Tablet:** dos columnas (a diseñar, ver [apartado 18](#18-lo-que-falta-diseñar)). Mientras tanto usa el layout de celular.

### 3.4 Hojas, diálogos y paneles

Una sola regla para todos los detalles y formularios cortos:

| Pantalla | Celular | Escritorio |
|---|---|---|
| Contenido corto (confirmar «Ya lo pagué», detalle de un movimiento, invitar) | Hoja inferior que se ajusta al contenido | Diálogo centrado |
| Contenido largo (nuevo gasto recurrente, detalle de un gasto recurrente, nueva factura, comprobante con vista previa) | Hoja inferior alta o pantalla completa | Panel lateral derecho |
| Día del calendario | Hoja inferior | Popover sobre la celda |
| Elegir categoría, filtros, tipo de ingreso | Hoja inferior | Lista desplegable o diálogo |

Se implementa con **un solo componente `Overlay`** que decide por ancho de pantalla y por la propiedad `size` (`short` o `long`).

### 3.5 Vocabulario fijo

Usarlo igual en toda la app:

| Concepto | Texto en pantalla |
|---|---|
| Sección de pagos | **Gastos** (pestañas **Día a día** · **Recurrentes**, y vista Calendario) |
| Un pago que se repite | **Gasto recurrente**, con el mismo monto o con uno que cambia. El que ya se pagó es **Gasto del día a día**, y se puede marcar como **puntual** si fue algo aislado |
| Lista de pendientes | **Gastos recurrentes por pagar** |
| Totales | **Gastado**, **Por pagar**, **Libre este mes** |
| Marcar un pago hecho | **Ya lo pagué** (estado: **Pagado**) |
| Ir al sitio o billetera | **Ir a pagar** |
| Con qué se paga | **Medio de pago** |
| Manual o automático | **Forma de pago** / **Cómo lo pagás** (Pago manual · Débito automático) |
| Botón de crear | **Cargar gasto**, **Agregar ingreso**, **Agregar factura**, **Invitar** |

Estilo de texto: español rioplatense con voseo («Tocá», «Elegí», «Pagalo»), sin emojis, íconos de línea.

### 3.6 Reglas de interfaz

- Botones y áreas táctiles de al menos 44 px; botón principal de formulario en celular de 52 px.
- Márgenes laterales de 20 px en celular. Tarjetas con radio de 24 px.
- Ningún estado se indica solo con color: siempre ícono o texto (Pagado ✓, En 2 días con reloj, Vencida con triángulo).
- Texto de 12 px como mínimo. Contraste AA.
- El ámbar se usa solo para vencimientos y avisos. El rojo suave, solo para errores y vencido.
- Las cifras llevan números tabulares (`tabular-nums`).

---

## 4. Módulos

### 4.1 Inicio
Por ahora Inicio tiene solo lo gastado en el mes contra el anterior, los próximos vencimientos y los últimos gastos. Lo que sigue es la idea completa.

**Celular:** barra de espacio · fecha y título · campana de avisos · tarjeta **Libre este mes** (con «Unos $X por día hasta el 31» y barra de Ingresos / Gastado / Por pagar) · accesos rápidos (Escanear, Ingreso, Facturas, Resumen) · **Para revisar** (facturas vencidas, invitaciones por aprobar) · **Tu diciembre** (línea de tiempo del mes con los vencimientos) · **Gastos recurrentes por pagar** · Por cobrar y Monotributo · **Gastos de hoy**.
**Escritorio:** lo mismo con accesos rápidos en fila (Escanear factura, Agregar ingreso, Nuevo gasto recurrente, Facturas, Buscar comprobante), indicadores, tabla de gastos recurrentes y gastos por categoría.
**Modo Hogar:** tarjeta «Gastado entre todos» (con «Pusiste vos» y «Gastos compartidos»), invitaciones por aprobar, **Quién pagó** y **Gastos compartidos**. No muestra ingresos, recurrentes, facturas ni monotributo.
**Sin ingresos propios:** la tarjeta usa el presupuesto mensual cargado al empezar (o «Gastado este mes» si no hay).
**Configuración pendiente:** tarjeta «Completá tu configuración» con los pasos salteados.

### 4.2 Gastos
Una sola sección con estas vistas:

- **Recurrentes:** resumen (Por pagar, Pagado, próximo vencimiento) y una sola grilla ordenada por fecha, con lo vencido primero y sin grupos, porque con pocos gastos cada uno dejaría lugares vacíos. Cada card: ícono, nombre, monto, estado (Vence en X días, ¿Se debitó?, Vencido), frecuencia, medio y **Ya lo pagué**. Los filtros quedan para más adelante.
- **Día a día:** resumen del mes (Gastado, comparación con el mes pasado a esta altura, Hoy, gráfico acumulado y hasta 2 categorías que subieron) y una tabla con los gastos agrupados por día. El ranking completo de categorías va en Resumen y los meses anteriores, en Movimientos.
- **Calendario:** una vista mensual con todos los gastos. Filtro **Todos · Día a día · Recurrentes**. Cada día muestra marcas (barra para recurrentes, punto para los del día a día) y su estado. Al tocar un día se abre su detalle (hoja o popover) con **Ya lo pagué**, **Ir a pagar** o **Cargar gasto**.

Se cambia entre Lista y Calendario con un botón en el encabezado.

**Detalle de un gasto recurrente (Luz):** importe, vencimiento, código de pago electrónico con **Copiar**, comprobante, recordatorio en Google Calendar, historial de los últimos 6 meses con promedio y «viene X % más alto», y los botones **Ya lo pagué** e **Ir a pagar**.

**Nuevo gasto recurrente:** nombre, categoría, importe, si **cambia en cada pago**, moneda (con equivalente en pesos), frecuencia, día de pago, **cómo lo pagás** (débito automático o pago manual), medio de pago y aviso previo.

**Frecuencias:** semanal, quincenal, mensual (por defecto), bimestral, trimestral, cuatrimestral, semestral y anual. El día se pide según la frecuencia (día de la semana, del mes, o mes y día). Si el mes no tiene ese día, se usa el último. Los no mensuales muestran su frecuencia («$180.000 · anual · marzo»).

**Débito automático:** estados programado y debitado; se puede marcar «No se debitó»; aviso previo; la app no ejecuta ni cancela débitos.

**Datos según el tipo de gasto recurrente:**

| Tipo | Datos propios |
|---|---|
| Alquiler | Fecha de ajuste, índice, fin de contrato. El importe nuevo se carga a mano al principio |
| Expensas | Ordinarias y extraordinarias, PDF de la liquidación |
| Impuestos | Cuotas o pago anual |
| Servicios | Número de cliente, historial de consumo en importes |
| Suscripciones | Frecuencia, moneda, activa o dada de baja |

### 4.3 Cargar gasto
Botón **+** del centro (celular) o **Cargar gasto** en la barra lateral (escritorio, diálogo).
- En Personal primero pregunta el tipo (Gasto del día a día o Gasto recurrente); en un hogar va directo al del día a día. Lo que sigue es de ese.
- Monto en **Pesos o Dólares** (con «Te quedan $X libres este mes»). Un gasto en dólares guarda la cotización usada.
- Categoría (hoja de selección con buscador), medio de pago, fecha, **cuotas** (solo con tarjeta de crédito), nota y si es un gasto **puntual**.
- **Adjuntar comprobante** y **Escanear QR**.
- Va al espacio activo. En Hogar suma «quién pagó» (por defecto, quien carga).
- Al guardar: aviso «Guardado en Personal» con **Deshacer**.
- **Carga rápida** de un toque para lo frecuente (a diseñar, ver apartado 18).

### 4.4 Movimientos
Historial de todo lo que entró y salió en el mes: buscador, filtros (Categoría, Medio), selector de mes, totales **Entró / Salió** y tabla agrupada por día. Ingresos con «+». Los gastos recurrentes llevan la marca «Recurrente». Cada fila muestra todo el gasto (categoría, medio, moneda, nota y, más adelante, el comprobante) y tiene **Editar**, **Pasar a Hogar** y **Eliminar**, sin pantalla de detalle. Borrar pide confirmación.

### 4.5 Ingresos
- Cobrado y por cobrar del mes, con **Agregar**.
- Accesos a **Facturas** y **Monotributo** (solo si factura).
- Filtros (Tipo, Cuenta) y listado agrupado en **Por cobrar** y **Cobrado en <mes>**.
- Dos formas de cargar (hoja para elegir):
  - **Facturé un servicio o venta** → abre Nueva factura.
  - **Otro ingreso** (sueldo, pensión, alquiler cobrado, etc.): tipo, descripción, moneda, monto, fecha, **entra en** (cuenta), **Se repite** (frecuencia y día de cobro; se carga solo y pide confirmar).
- Estado vacío con presupuesto si «No tengo ingresos propios».
- Es información privada: solo en Personal.

### 4.6 Facturas emitidas
- Resumen: Por cobrar, Cobrado del mes, Vencidas (en escritorio, también facturado en 12 meses).
- Filtros: búsqueda por número o cliente, Estado, Tipo, Cliente, Período.
- Grupos **Vencidas**, **Pendientes** y **Cobradas**; **Marcar cobrada** en cada pendiente.
- **Nueva factura:** emitida como (Monotributo u Otro), tipo (C, o E para exportación), punto de venta y número (sugiere el siguiente), fecha de emisión, cliente, moneda e importe, estado (Pendiente o Cobrada), vencimiento, PDF o imagen adjunta.
- Facturas en dólares: se suman al tope con la cotización oficial del día de emisión.
- Notas de crédito, que restan. Cobro parcial, más adelante.
- Las facturas **recibidas** (luz, internet) no van acá: se adjuntan al gasto o pago.
- Aviso permanente: «Monway solo registra tus facturas: no las emite ni calcula IVA».

### 4.7 Monotributo
- Categoría actual, medidor del tope anual (% usado) y aviso al llegar al 80 %.
- Facturado en los últimos 12 meses y **margen disponible**.
- Cuota mensual con su vencimiento (en general, día 20) y estado del mes.
- Recategorización en febrero y agosto (la próxima, febrero de 2027), con **Agendar recordatorio**.
- Toma los importes desde Facturas. En escritorio muestra la tabla de facturas que suman al tope.
- Topes y cuotas **editables, con fecha de vigencia**. Los valores que muestran las pantallas son de ejemplo y están marcados «Ejemplo». Confirmar los vigentes en ARCA o con un contador.
- Opción de crear la cuota como gasto recurrente.

### 4.8 Medios de pago
- Salió y entró en el mes. Grupos: **Cuentas bancarias** (con saldo estimado), **Tarjetas de crédito**, **Billeteras virtuales**, **Efectivo**. Escritorio: tabla con filtro por tipo.
- Alta con **Agregar** (hoja con pestañas Cuenta · Tarjeta · Billetera).
- Solo un nombre y, si se quiere, los últimos 4 dígitos. **Nunca** número completo, código de seguridad ni claves (aviso fijo en pantalla).
- **Detalle de tarjeta:** resumen a pagar (cerró, vence, en pesos y en dólares) con **Ir a pagar resumen**; período en curso (acumulado y estimado al cierre); compras del período; **cuotas en curso** («Cuota 4 de 12 · termina agosto 2027»); débitos automáticos de la tarjeta.
- Cada tarjeta crea sola el gasto recurrente **Resumen <tarjeta>** el día de vencimiento, de importe variable.

### 4.9 Resumen y reportes
- Gráfico de los últimos 6 meses con comparación contra el mes anterior y promedio.
- Gastos **por categoría** y **por medio de pago**, con porcentajes.
- **Aumentos detectados:** gastos recurrentes que subieron respecto del mes anterior (umbral configurable, 5 % por defecto).
- **Proyección del mes siguiente** (marcada «Estimado»).
- **Descargar Excel** (celular: botón «Excel»).

### 4.10 Hogar
- Miembros con rol y estado, con buscador por nombre y filtro por rol; invitaciones pendientes con **Aprobar / Rechazar**.
- **Invitar** (hoja o diálogo con pestañas **Correo · Enlace · QR**, rol de entrada, vence en 48 horas, sirve una sola vez, requiere aprobación).
- **Detalle de miembro:** cargó este mes, pagó este mes, rol (Administrador, Miembro, Solo lectura), **Quitar del hogar**.
- **Quién pagó** (barras por persona) y **Gastos compartidos** del mes.
- Se llega desde **Más**; el modo Hogar es el espacio de trabajo, esta pantalla es la administración.
- **Aspecto del hogar:** nombre y color, con colores sugeridos y selector libre. Más adelante, una foto en lugar de la inicial (cuando exista la subida de archivos). Lo cambian el Dueño y los administradores.
- División de gastos entre personas, más adelante.

### 4.11 Comprobantes
- Buscador sobre lo escaneado, adjuntado y, si hay Gmail conectado, las facturas del correo.
- Filtros Tipo, Origen (Escaneado · Adjuntado · De Gmail) y Período.
- Vista previa (panel lateral en escritorio) con **Descargar** y **Ver el pago**.
- Está dentro de **Más**.

### 4.12 Escanear
- Cámara con QR de factura (ARCA): «Lo leemos solo, no hace falta sacar foto». Alternativas: **Desde galería**, **Cargar a mano**, y **Foto con IA** (marcada «Próximamente», V3).
- Pantalla **Revisá los datos**: concepto, monto, moneda, vencimiento, período, código de pago, categoría. Cada campo editable.
- Si ya existe un gasto recurrente con ese nombre, ofrece cargar el importe en su próximo vencimiento («Ya tenés Luz como gasto recurrente»).
- Siempre pide confirmar antes de guardar.
- Escritorio: «Subir o escanear factura» (arrastrar archivo o QR desde el celular).

### 4.13 Ajustes
Se abre desde el menú del avatar. Secciones (en escritorio, índice lateral):
- **Perfil:** nombre, correo, condición fiscal (Monotributista u otra), moneda principal y avatar de la cuenta.
- **Categorías:** las 16 del sistema (no se editan, se pueden ocultar) y las propias.
- **Notificaciones:** Vencimientos (2 días antes y el mismo día), Aumentos de precio (más de 5 %), Tope del monotributo (al 80 %), Actividad del Hogar, Resumen semanal (lunes 8:00).
- **Dólar y cotización:** Oficial (BCRA, venta), MEP y Tarjeta (DolarApi), con hora de actualización. «Para convertir usamos»: Automática (tarjeta o oficial según el medio), Oficial, MEP, Tarjeta o Manual.
- **Apariencia:** Oscuro (principal), Claro, Sistema.
- **Conexiones:** Google Calendar (agenda tus vencimientos) y Gmail (busca facturas, solo lectura).
- **Cuenta:** Seguridad y contraseña, **Exportar mis datos** (Excel con todos los movimientos), Cerrar sesión.

### 4.14 Acceso
- **Ingresar:** correo, contraseña con ojo, «¿Olvidaste tu contraseña?», **Continuar con Google**, «Creá una».
- **Crear cuenta:** nombre, correo, contraseña (mínimo 8 caracteres, un número, una mayúscula, con checklist en vivo), aceptación de términos y política de privacidad.
- **Recuperar acceso:** correo → enlace que vence en 30 minutos y sirve una sola vez.

### 4.15 Primeros pasos
Se muestra una sola vez, justo después de crear la cuenta.

**Flujo:** Crear cuenta → Bienvenida → 1 Medios de pago → 2 Gastos recurrentes → 3 Tus ingresos → Listo → Inicio.

| Paso | Qué hace |
|---|---|
| Bienvenida | «Armemos tu mes en 3 pasos». **Empezar** o **Lo hago después** |
| 1 · Medios de pago | Cuentas, tarjetas, billeteras y efectivo. Solo nombre y últimos 4 (opcional). **Continuar** se habilita con al menos un medio (efectivo cuenta). Cada tarjeta crea el gasto recurrente «Resumen» |
| 2 · Gastos recurrentes | Lista editable con sugerencias (Gas, Agua, Celular, Prepaga, Colegio, Cochera, «Otro gasto recurrente»). Un gasto por ítem, si el monto cambia, frecuencia, día, categoría, forma de pago, medio y espacio |
| 3 · Tus ingresos | Casillas; se puede marcar más de una. Cada tipo abre su bloque |
| Listo | Resumen de lo cargado con **Editar** y los pasos salteados como pendientes |

**Reglas del paso 3:**
- Tipos: sueldo en relación de dependencia, factura como monotributista, factura como responsable inscripto, jubilación o pensión, alquileres que cobro, asignaciones/becas/planes, otros ingresos, no tengo ingresos propios.
- **Monotributo y responsable inscripto se excluyen:** con una marcada, la otra se ve deshabilitada, sin casilla y con el motivo.
- «No tengo ingresos propios» desmarca el resto, y marcar cualquier otra lo desmarca.
- Pide un **presupuesto mensual** opcional. Con presupuesto, Inicio calcula lo libre con él; sin presupuesto, la tarjeta pasa a «Gastado este mes». Ingresos muestra un estado vacío y se ocultan Facturas y Monotributo.
- Cada ingreso: monto fijo o «Varía» (promedio opcional), moneda, frecuencia, día de cobro, cuenta y «Agregar otro». Sueldo y jubilación suman **Cobro aguinaldo** (junio y diciembre). Los ingresos suman las frecuencias «Única vez» y «Sin fecha fija».
- Monotributo: categoría, tope anual, cuota mensual, día de vencimiento y facturado en los últimos 12 meses (opcional). El interruptor «Sumar la cuota a tus gastos recurrentes» crea el pago.

**Salteos:** «Saltear paso» pasa al siguiente y conserva lo que ya se cargó (cada diálogo guarda al confirmar); en el paso 3 lleva a Listo. Los pasos hechos no se guardan: se deducen de lo cargado, y cada paso sin nada queda como pendiente en Listo y en Inicio, con acceso directo. «Continuar» y «Terminar» se habilitan con al menos un medio, un gasto o algo declarado. «Terminar después» está siempre arriba. Primeros pasos aparece al entrar a Inicio de Personal con una cuenta que no lo terminó (también las que ya existían), no al registrarse. Para saber qué quedó hecho en esta versión: sin presupuesto mensual ni el gasto «Resumen» de cada tarjeta, que siguen para después.

**Validaciones:** nombre obligatorio; últimos 4 = 4 dígitos; monto > 0 si es fijo; día de 1 a 31.

### 4.16 Estados de la app
Todas las pantallas principales contemplan:

| Estado | Comportamiento |
|---|---|
| Primera vez (vacío) | Sin datos, con un solo llamado a la acción |
| Cargando | Esqueletos en lugar de cifras, nunca ceros |
| Error | Mensaje claro, **Reintentar**, **Contactar a soporte** y código de error |
| Sin conexión | Aviso arriba, se muestra lo último guardado con hora; lo cargado queda en cola y se sube solo («Tenés 1 gasto sin subir») |
| Guardado | Aviso con **Deshacer** («Guardado en Personal») |
| Borrar | Diálogo de confirmación con el nombre y lo que implica |
| Pago vencido | Pantalla del gasto con el aviso de recargo o corte, **Ya lo pagué** e **Ir a pagar** |

### Categorías iniciales
Son 16, en este orden: Vivienda (alquiler, expensas, arreglos de la casa, seguro del hogar), Servicios y suscripciones (luz, gas, agua, internet, celular, streaming, música, nube), Impuestos, Supermercado, Comida afuera (restaurantes, delivery, café), Transporte (colectivo, taxi, apps), Auto (nafta, patente, service, cochera, cuota, seguro), Salud y bienestar (médico, farmacia, prepaga, gimnasio, peluquería), Educación, Mascotas, Entretenimiento (salidas, cine, juegos, hobbies, viajes), Ropa y calzado, Tecnología (celulares, computadoras, consolas, accesorios), Muebles y electrodomésticos, Regalos y Otros (al final). Las categorías dicen qué se compró, no dónde: lo de Mercado Libre y lo de una tienda van igual. Seguros no es una categoría: cada seguro va con lo que cubre. Servicios y suscripciones es una sola porque no había una regla clara para separarlas. Otras a evaluar: hijos.

### Más adelante
Deudas y préstamos, metas de ahorro, reintegros pendientes, gastos anuales y garantías.

---

## 5. Mapa de vistas

Cada fila indica el tablero del lienzo y la ruta propuesta (en inglés; el texto en pantalla va en español). Las rutas se leen bajo el espacio activo: `/personal/...` o `/households/:householdId/...` (ver la tabla de abajo). **C** = celular, **E** = escritorio. Todo está diseñado en ambos formatos salvo donde se aclara.

| # | Vista | Tableros del lienzo | Ruta | Etapa | Diseño |
|---|---|---|---|---|---|
| 0 | Menú de espacio y de cuenta | Menu-espacio, Menu-perfil, D-Menu-espacio, D-Menu-perfil | (componente global) | Base | Hecho |
| 1 | Inicio (Personal) | Main (C), Inicio-escritorio (E) | `/home` | V1A | Hecho |
| 1b | Inicio (Hogar) | Inicio-hogar (C), D-Inicio-hogar (E) | `/home` en un hogar | Base | Hecho |
| 3 | Cargar gasto | Cargar-gasto, Cargar-gasto-categoria (C); D-Cargar-gasto (E) | `/expenses/new` (hoja o diálogo) | V1A | Hecho |
| 4 | Gastos · Recurrentes | Pagos, Pagos-filtros (C); D-Pagos (E) | `/expenses?view=recurring` | V1A | Hecho |
| 4 | Gastos · Día a día | Gastos-dia (C); D-Gastos-dia (E) | `/expenses?view=daily` | V1A | Hecho |
| 4 | Gastos · Calendario | Pagos-calendario, Pagos-calendario-dia (C); D-Pagos-calendario (E) | `/expenses?view=calendar` | V1A | Hecho |
| 5 | Nuevo gasto recurrente | Pago-recurrente (C); D-Pago-recurrente (E) | `/expenses/recurring/new` | V1A | Hecho |
| 6 | Detalle de gasto recurrente y «Ya lo pagué» | Pagar-luz, Pagar-luz-confirmar (C); D-Pagar-luz, D-Pagar-luz-confirmar (E) | `/expenses/recurring/:id` | V1A | Hecho |
| 7 | Escanear | Escanear, Escanear-confirmar (C); D-Escanear (E) | `/scan` | V1B | Hecho |
| 8 | Movimientos (tabla, sin detalle) | Movimientos, Movimientos-detalle (C); D-Movimientos (E) | `/transactions` | V1A | Hecho |
| 9 | Ingresos | Ingresos, Ingresos-vacio (C); D-Ingresos (E) | `/income` | V1A | Hecho |
| 10 | Agregar ingreso | Ingreso-agregar, Ingreso-otro (C); D-Ingreso-agregar (E) | `/income/new` | V1A | Hecho |
| 11 | Facturas | Facturas (C); D-Facturas (E) | `/income/invoices` | V1B | Hecho |
| 12 | Nueva factura | Factura-nueva (C); D-Factura-nueva (E) | `/income/invoices/new` | V1B | Hecho |
| 13 | Monotributo | Monotributo (C); D-Monotributo (E) | `/income/monotributo` | V1B | Hecho |
| 14 | Medios de pago | Medios (C); D-Medios (E) | `/payment-methods` | V1A | Hecho |
| 15 | Detalle de tarjeta | Tarjeta (C); D-Tarjeta (E) | `/payment-methods/:id` | V1A | Hecho |
| 16 | Resumen | Resumen (C); D-Resumen (E) | `/summary` | V1B | Hecho |
| 17 | Hogar | Hogar (C); D-Hogar (E) | `/members` | Base | Hecho |
| 18 | Invitar y miembro | Hogar-invitar, Hogar-miembro (C); D-Hogar-invitar (E) | `/members/invite` | Base | Hecho |
| 19 | Acceso | Acceso-ingresar, Acceso-crear, Acceso-recuperar (C); D-Acceso (E) | `/auth/login`, `/auth/register`, `/auth/forgot-password` | Base | Hecho |
| 20 | Primeros pasos | Primeros-pasos-0…4 y variantes (C); D-Primeros-pasos-0…4 (E) | `/onboarding`, `/onboarding/payment-methods`, `/onboarding/expenses`, `/onboarding/income`, `/onboarding/done` | V1A | Hecho |
| 21 | Ajustes | Ajustes (C); D-Ajustes (E) | `/settings` | V1A | Hecho |
| 22 | Más y Comprobantes | Mas, Comprobantes (C); D-Comprobantes (E) | `/more`, `/receipts` | V1A | Hecho |
| A | Estados | Estado-vacio, -cargando, -error, -sin-conexion, -guardado, -borrar, -vencido (C); D-Estado-vacio (E) | (componentes) | V1A | Hecho |
| V | Variantes sin ingresos | Primeros-pasos-3-sin-ingresos, Inicio-sin-ingresos, Ingresos-vacio, D-Primeros-pasos-3-sin-ingresos | — | V1A | Hecho |
| C | Hoja de componentes | Componentes | (Storybook o página `/ui`) | Base | Hecho |

**Rutas por espacio:**

| Ruta | Personal `/personal/...` | Hogar `/households/:householdId/...` |
|---|---|---|
| `home`, `expenses`, `transactions`, `more` | Sí | Sí |
| `income` (con `invoices` y `monotributo`) | Sí | Redirige a Personal |
| `payment-methods` | Sí | Redirige a Personal |
| `members`, `members/invite`, `members/transfer`, `members/delete`, `members/edit` | No existe | Sí |
| `/invite/:token` (fuera de los espacios, sin sesión obligatoria) | Sí | Sí |

`/` y `/personal` van a `/personal/home`. Fuera de los espacios quedan `/auth/*`, `/settings` y `/onboarding`. Al cambiar de espacio se conserva solo la sección, porque los ids no existen en el otro espacio.

**Tabla vigente de la navegación:** reemplaza la propuesta anterior «Inicio · Pagos · + · Ingresos · Más». Ya no existe una vista «Pagos»: es **Gastos**.

---

## 6. Flujos principales

### Cargar un gasto
1. Tocar **+** (o **Cargar gasto** en escritorio). Se carga en el espacio activo.
2. Escribir el monto y elegir la categoría.
3. Revisar medio de pago y fecha (y cuotas si es crédito).
4. **Guardar gasto** → aviso «Guardado en Personal» con Deshacer.

### Pagar un gasto recurrente
1. Abrir el gasto desde Inicio, Gastos o el Calendario.
2. Tocar **Ir a pagar** (copia el código y abre el sitio oficial o la billetera).
3. Pagar afuera.
4. Volver y tocar **Ya lo pagué**: confirmar monto, fecha y medio de pago, y adjuntar comprobante (opcional).
5. Pasa a **Pagado**, se descuenta de Por pagar y suma a Gastado.

### Facturar y cobrar
1. Emitir la factura en ARCA, como siempre.
2. **Agregar ingreso → Facturé un servicio o venta** (o escanear el QR).
3. Queda como Pendiente y vence a la fecha indicada.
4. **Marcar cobrada** cuando entra la plata. Se crea el ingreso en la cuenta elegida.
5. El medidor del monotributo se actualiza solo (suma lo facturado, se cobre o no).

### Invitar a alguien al hogar
1. **Hogar → Invitar** (correo, enlace o QR) y elegir rol de entrada.
2. La persona acepta desde el enlace.
3. El dueño ve «Nora aceptó tu invitación» en Inicio y Hogar y toca **Aprobar** (o Rechazar).

### Compartir un gasto que se cargó en Personal
Movimientos → **Pasar a Hogar** en la fila del gasto. Deja de contar en Personal y pasa a Hogar con «pagó» = quien lo cargó.

### Empezar (primera vez)
Crear cuenta → Inicio, que la manda a Primeros pasos (3 pasos, salteables) → Listo → Inicio con «Completá tu configuración» si quedaron pasos.

---

## 7. Reglas de negocio

### Cómo se cuenta cada cosa

1. Una compra con tarjeta de crédito cuenta como gasto **el día de la compra**.
2. Las cuotas se imputan mes a mes.
3. Pagar el resumen de la tarjeta **no** es un gasto nuevo.
4. Pasar plata entre cuentas propias no es gasto ni ingreso.
5. Si una billetera paga con una tarjeta, se registran ambas y se cuenta una sola vez.
6. Un débito automático sobre tarjeta entra en su resumen, sin duplicarse.
7. El monotributo mide lo **facturado**, se haya cobrado o no.
8. "Libre este mes" usa la plata **realmente recibida** (ingresos cobrados).
9. Las facturas marcadas como «Otro» no suman al tope.
10. Las notas de crédito restan.
11. Las categorías del sistema no se editan; se pueden ocultar.
12. Las categorías en uso se desactivan, no se borran.

### Totales de Inicio (valores que muestran las pantallas)

| Total | Definición |
|---|---|
| **Ingresos** | Ingresos cobrados en el mes, en Personal |
| **Gastado** | Gastos del día a día del mes + gastos recurrentes ya pagados |
| **Por pagar** | Gastos recurrentes del mes que todavía no se pagaron |
| **Libre este mes** | Ingresos − Gastado − Por pagar |
| **Por día** | Libre ÷ días que faltan hasta fin de mes (incluye hoy) |

Con presupuesto en lugar de ingresos (sin ingresos propios): Libre = presupuesto − Gastado − Por pagar.

> **Hallazgo para decidir antes de programar (ver apartado 17).** Con estas definiciones, una compra con crédito resta en Gastado el día que se hace (regla 1) y el resumen de la tarjeta resta otra vez cuando aparece en Por pagar. Las cifras de ejemplo de las pantallas lo hacen así. Hay dos formas de resolverlo y conviene elegir una antes de escribir el cálculo.
>
> - **A · Caja (recomendada para "Libre").** Libre refleja plata que sale de verdad: las compras con crédito no restan hasta que vence el resumen. «Gastado» de Inicio excluye las compras con crédito sin cerrar; los reportes por categoría sí las incluyen (se ven por fecha de compra).
> - **B · Devengado.** Gastado incluye las compras con crédito al comprarlas, y el resumen que vence **no** se suma a Por pagar (ya se contó antes). Es más fiel a "en qué se me fue la plata", pero «Por pagar» deja de mostrar cuánta plata hay que sacar.
>
> Si se elige A o B, hay que actualizar las cifras de ejemplo de las pantallas (Inicio, Gastos, Movimientos, Medios, Resumen). El cálculo se escribe como **una única función pura con pruebas** (apartado 14), para poder cambiarlo sin tocar las pantallas.

### Gastos recurrentes y vencimientos

13. Cada gasto recurrente genera **un vencimiento por período**. Cuenta en el mes en que vence.
14. Estados de un vencimiento: **pendiente**, **pagado** y **vencido** (pasó la fecha sin pagarse). Un débito automático tiene además **programado** y **debitado**, que confirma la persona: la app pregunta «¿Se debitó?» y no lo da por hecho.
15. Si el mes no tiene el día elegido, el vencimiento va el último día del mes.
16. Un gasto cuyo monto cambia guarda el **último monto** (opcional). El monto nuevo se completa con ese y se actualiza al tocar «Ya lo pagué». Hasta que se paga no cuenta como gastado.
17. «Ya lo pagué» crea un gasto con la fecha y el medio indicados y lo vincula al vencimiento. Excepto el resumen de tarjeta (regla 3), que no suma a Gastado.
18. Deshacer un «Ya lo pagué» devuelve el vencimiento a pendiente y borra el gasto asociado.
19. Un gasto recurrente en dólares muestra el equivalente en pesos; el valor final lo trae el resumen de la tarjeta.
20. Aumento de precio: un gasto recurrente sube más del umbral (5 % por defecto) respecto del mes anterior.

### Monedas y cotización

21. Todo importe guarda su moneda. Un gasto en dólares guarda además la **cotización usada** y su fuente.
22. Cotización automática: con tarjeta de crédito, dólar tarjeta; con los demás medios, dólar oficial (BCRA, venta). El usuario puede fijar Oficial, MEP, Tarjeta o Manual en Ajustes.
23. Los gastos ya guardados no cambian si cambia la cotización.
24. Las facturas en dólares suman al tope del monotributo con la cotización oficial del día de emisión.

### Espacios

25. Todo gasto pertenece a un espacio: **Personal** o **Hogar**. Ingresos, facturas, monotributo, medios de pago y comprobantes personales son siempre de Personal.
26. En Hogar se registra además **quién pagó**.
27. Lo que se carga va al espacio activo. Pasar un gasto de Personal a Hogar es una acción explícita.
28. Un miembro de solo lectura no ve botones de carga.

### Ingresos y presupuesto

29. Un ingreso que se repite se genera solo en la fecha de cobro y **pide confirmar** antes de contar como cobrado.
30. Sueldo y jubilación pueden sumar aguinaldo (junio y diciembre).
31. Quien marca «No tengo ingresos propios» usa un presupuesto mensual; se ocultan Facturas y Monotributo.
32. Monotributo y responsable inscripto no se pueden tener a la vez. La app no calcula IVA ni cubre responsable inscripto.

---

## 8. Sistema de diseño

El diseño es oscuro y en verde, negro y blanco. La hoja **Componentes** del lienzo es la referencia de cada pieza.

### Colores

| Elemento | Valor |
|---|---|
| Fondo (negro) | `#0A0A0A` |
| Tarjetas | `#161616` |
| Campos y hojas (nivel elevado) | `#1F1F1F` |
| Bordes | `#323232` |
| Texto (blanco) | `#F4F4F4` |
| Texto secundario | `#A5A5A5` |
| Principal (verde) | `#3DDC84`, con texto `#06150C` |
| Tarjeta destacada (verde profundo) | `#0F3F27` (borde `#1E5C3B`) |
| Verde claro para texto sobre verde profundo | `#CFE8D9` |
| Atención (ámbar, solo para avisos y vencimientos) | `#F0A020` |
| Error o vencido (rojo suave) | texto `#FF8A8A`, borde y fondo con `#FF6B6B` al 35 % y 8 % |

### Tipografía

**Geist** (400, 500, 600, 700), con `font-variant-numeric: tabular-nums` en todas las cifras. *(La v1.1 decía Plus Jakarta Sans; el diseño final usa Geist.)*

| Uso | Celular | Escritorio |
|---|---|---|
| Título de pantalla | 22 px / 700 | 32 px / 700 |
| Título de pantalla de detalle (barra) | 17 px / 600 | — |
| Título de onboarding | 26 px / 700 | 32 px / 700 |
| Título de sección | 16 px / 600 | 16 px / 600 |
| Texto | 14–15 px | 14–15 px |
| Texto secundario | 13 px | 13 px |
| Mínimo | 12 px | 12 px |

### Forma y medidas

- Tarjetas y grupos: radio **24 px**, borde de 1 px. Campos y botones: 12–16 px. Chips: píldora.
- Margen lateral del celular: **20 px**. Ancho de diseño del celular: 390 px; escritorio: 1280 px.
- Botón principal: 52 px en celular, 48 px en diálogos y escritorio. Resto de los controles: 44 px o más.
- Hojas inferiores: radio superior de 28 px, con agarre arriba.
- Íconos de línea de 1.5–2 px, 18–24 px. Sin emojis.

### Componentes (nombres sugeridos)

`AppBar` (chip de espacio + avatar) · `SidebarNav` · `BottomNav` · `SpaceMenu` · `AccountMenu` · `Overlay` (hoja, diálogo, panel, popover) · `Card` · `Group` + `ListRow` · `Stat` · `HeroBalance` (Libre este mes) · `BarSegment` (Ingresos / Gastado / Por pagar) · `MonthTimeline` · `Calendar` + `DayCell` · `Chip` (Pagado, En X días, Vencida, Débito automático) · `Segmented` · `Select` · `Field` (con ayuda y error) · `MoneyInput` (con moneda) · `CategorySheet` · `FilterSheet` · `Toggle` · `Checkbox` y `Radio` en tarjeta · `Toast` (con Deshacer) · `EmptyState` · `ErrorState` · `OfflineBanner` · `Skeleton` · `ConfirmDialog` · `Meter` (tope del monotributo) · `BarChart` y `ProgressBar` · `DataTable` (escritorio) · `QrScanner`.

---

## 9. Tecnología y estructura del proyecto

> Es la propuesta inicial. Lo vigente está en [architecture.md](architecture.md); si no coinciden, vale ese.

**Tipo de app:** PWA (aplicación web instalable) con un backend propio. Se usa desde el navegador en cualquier dispositivo y se puede agregar a la pantalla de inicio. Más adelante se empaqueta con **Capacitor** para publicarla como app móvil, usando el mismo código del frontend.

**Dos programas, un contrato:** el frontend (TypeScript) y el backend (Python) se hablan solo por la API. El backend publica su contrato en formato OpenAPI y de ahí se genera el cliente TypeScript, así los tipos del frontend nunca se desfasan de la API.

### Frontend

| Parte | Elección |
|---|---|
| Base | **Vite + React + TypeScript** |
| Rutas | **React Router v8** (modo Data, sin framework) |
| Datos del servidor | **TanStack Query** (caché, reintentos, actualización optimista para «Deshacer» y cola sin conexión) |
| Estado del cliente | **Zustand** |
| Estilos | **Tailwind CSS v4** con los tokens del apartado 8 como variables |
| Componentes | **shadcn/ui** sobre **Base UI**: Dialog, Drawer para las hojas inferiores, Sonner para los avisos, Calendar, Select, Tabs, Popover. Se copian al repo y se ajustan a las medidas del diseño |
| Formularios y validación | react-hook-form + **Zod** |
| Fechas | date-fns con zona `America/Argentina/Buenos_Aires` |
| Sin conexión | Service worker (`vite-plugin-pwa`) + cola en IndexedDB (Dexie) |
| Escaneo de QR | `BarcodeDetector` con respaldo de `zxing-wasm` |
| Tipografía | Geist (`@fontsource`) |
| Cliente de la API | Generado desde OpenAPI con `openapi-typescript` |
| App móvil (después de la V1) | Capacitor |

### Backend

| Parte | Elección |
|---|---|
| Framework | **Django** con **Django Ninja** (API tipada y OpenAPI automático) |
| Cuentas y sesión | **django-allauth** (correo y contraseña, Google, recuperación de contraseña) |
| Base de datos | **Neon Postgres** |
| Archivos | **Cloudflare R2** (compatible con S3) con `django-storages` y `boto3` |
| Tareas programadas | Comandos de Django (`manage.py`) ejecutados por el cron de Railway. Celery solo si algún día hace falta |
| Notificaciones | Web Push con `pywebpush` |
| Excel | `openpyxl` |
| Cotizaciones | BCRA (oficial) y DolarApi (MEP y tarjeta), con caché en la base |
| Hosting | **Railway** para el backend (necesita un servidor normal, no sirve Cloudflare Workers). El frontend va como sitio estático en Railway o en Cloudflare Pages |
| Pruebas | pytest + pytest-django (reglas de acceso y cálculos), Vitest y Playwright en el frontend |

**En iPhone:** las notificaciones requieren instalar la app en la pantalla de inicio, y no se puede compartir archivos directamente hacia ella.

### Estructura del repositorio

Un solo repositorio con tres carpetas. Un cambio que toca la API y la pantalla va en un solo commit.

```
monway/
├─ frontend/
│  ├─ src/
│  │  ├─ app/                  # providers, router (rutas anidadas), layouts y páginas
│  │  │  ├─ layouts/           # acceso; la app con AppBar, SidebarNav o BottomNav según espacio y ancho
│  │  │  └─ pages/             # una por vista del apartado 5; componen las features
│  │  ├─ features/             # una por funcionalidad, no se importan entre sí
│  │  │  └─ auth/  gastos/  ingresos/  medios/  hogar/  …
│  │  │     └─ components/  hooks/  api/  schemas/  stores/  utils/   # solo las que se usen
│  │  ├─ components/ui/        # shadcn/ui ajustado al sistema de diseño (apartado 8)
│  │  ├─ api/                  # cliente generado desde OpenAPI
│  │  ├─ config/               # paths, env, constantes
│  │  ├─ lib/
│  │  │  ├─ money.ts           # importes en centavos, formato $1.234.567
│  │  │  ├─ dates.ts           # frecuencias, «último día del mes», zona horaria
│  │  │  ├─ fx.ts              # política de conversión y formato de cotizaciones
│  │  │  └─ offline.ts         # cola de escrituras (Dexie)
│  │  ├─ testing/              # utilidades compartidas de tests
│  │  └─ index.css             # tokens de Tailwind
│  ├─ e2e/                     # Playwright
│  └─ .env.example
├─ backend/
│  ├─ config/                  # settings, urls, wsgi
│  ├─ apps/
│  │  ├─ cuentas/              # usuario, perfil, preferencias, push
│  │  ├─ espacios/             # hogares, miembros, invitaciones y permisos
│  │  ├─ medios/               # medios de pago, tarjetas, categorías
│  │  ├─ gastos/               # gastos, gastos recurrentes, vencimientos, cuotas, calendario
│  │  ├─ ingresos/             # ingresos, facturas, clientes, monotributo
│  │  ├─ comprobantes/         # archivos, subida firmada, búsqueda
│  │  ├─ cotizaciones/         # fx_rates y proveedores
│  │  └─ avisos/               # notificaciones y tareas programadas
│  ├─ calculos/                # month_summary, libre, estado de tarjeta, monotributo
│  ├─ tests/
│  └─ .env.example
├─ docs/                       # este plan, reglas de negocio y export del diseño
└─ README.md
```

### Decisiones de implementación

- **Espacio activo:** va en la URL, no en un encabezado ni en el estado del cliente: `/personal/...` o `/households/:householdId/...` en el frontend, y los mismos prefijos bajo `/api`. El backend **no confía en el cliente**: comprueba en cada pedido que el usuario sea miembro activo del hogar con el rol necesario, y responde 404 si no. Lo que no depende de un espacio (`/api/users/me`, `/api/households`) va sin prefijo. Cambiar de espacio cambia la URL y TanStack Query pide los datos de nuevo, con el espacio en la clave. La app abre en Personal (apartado 17).
- **Sesión:** `django-allauth` en modo «headless», con cookie de sesión y protección CSRF para el navegador. Para Capacitor se suma el modo con token de la app. Frontend y API conviene servirlos bajo el mismo dominio principal.
- **Hojas, diálogos y paneles:** rutas anidadas de React Router que se muestran dentro de un `Overlay` sobre la lista, para que cada detalle tenga URL propia y funcione el botón atrás. `Overlay` elige el formato por ancho (corte en 1024 px) y por `size`.
- **Dinero:** siempre enteros en centavos (`BigIntegerField`), nunca `float`. Las cotizaciones se guardan como `Decimal`. Formato `$1.234.567` con punto de miles; negativos y «+» en ingresos.
- **Escrituras sin conexión:** cargar gasto, «Ya lo pagué» y marcar cobrada van a la cola local con un id generado en el cliente (UUID) y se reintentan al volver la conexión; el backend ignora un `client_id` repetido.
- **Cálculos del mes:** un solo módulo (`backend/calculos`) con consultas agregadas, llamado por Inicio, Resumen y Excel, para que las tres pantallas usen la misma fuente. Con pruebas que usan los datos del anexo B.
- **Contrato de la API:** el frontend genera el cliente con un script (`npm run api:gen`) que lee el OpenAPI del backend. Si el backend cambia y el frontend no, el build falla.
- **Zona horaria:** el backend trabaja con `America/Argentina/Buenos_Aires` para vencimientos, «hoy» y cierre de mes.

### Archivos: comprobantes e imágenes

- **Dónde:** un bucket **privado** en Cloudflare R2. Sin URLs públicas. (Alternativa equivalente: Neon Object Storage; el código no cambia porque ambos hablan S3.)
- **Subir:** el celular le pide a la API una URL de subida firmada, sube el archivo directo a R2 (no pasa por el servidor) y avisa a la API que terminó. La fila de `attachments` queda en `pending` hasta esa confirmación.
- **Ver:** la API entrega una URL de lectura firmada que vence en minutos.
- **Ruta:** `usuario_id/año/uuid.ext`.
- **Compresión:** el frontend comprime las fotos antes de subir (unos 1600 px de lado, 150 a 300 KB). PDF hasta 10 MB.
- **Validación:** la API acepta solo imagen o PDF y comprueba el tipo real del archivo, no solo la extensión.
- **Sin conexión:** la subida entra a la misma cola que los gastos y sigue sola al volver la conexión.
- **Borrado:** al borrar un comprobante se marca `deleted_at` y un comando programado elimina el archivo de R2 pasado un tiempo, para que «Deshacer» siga funcionando.
- **Volumen estimado:** unos 6 MB por mes, muy por debajo de los 10 GB gratis de R2.

### Despliegue y regiones

- **Neon** (base), **Railway** (backend) y **R2** (archivos). Conviene elegir Neon y Railway en la misma región, o en regiones cercanas, y medir la latencia desde Argentina antes de fijarla.
- Variables de entorno en Railway; nunca en el repositorio. Cada carpeta tiene su `.env.example`.
- En Railway, el servicio del backend usa `backend/` como carpeta raíz.
- Entornos: desarrollo (local con una rama de Neon) y producción.

---

## 10. Modelo de datos

Borrador listo para pasar a modelos de Django. Los nombres son lógicos: Django crea cada tabla con el prefijo de su app (por ejemplo `gastos_expense`). Convenciones: `id` UUID (`UUIDField`); `created_at`, `updated_at`, `created_by`, `updated_by` en todas; importes `BigIntegerField` en centavos; borrado lógico con `archived_at` donde haga falta.

### Identidad y hogar

| Tabla | Campos principales |
|---|---|
| `profiles` (usuario) | `id` (modelo de usuario propio de Django, con `email` único), `name`, `email`, `fiscal_status` (`monotributo`, `dependencia`, `ri`, `none`…), `base_currency`, `onboarding` (jsonb: pasos hechos, salteados) |
| `households` | `name`, `color` (`#RRGGBB`). Sin `owner_id`: el dueño es el miembro con rol `owner`. La foto se suma cuando exista la subida a R2 |
| `household_members` | `household_id`, `user_id`, `role` (`owner`, `admin`, `member`, `viewer`), `status` (`pending`, `active`), `joined_at`. Único por hogar y usuario (se puede estar en varios hogares) y un solo `owner` por hogar |
| `household_invites` | `household_id`, `role` (nunca `owner`), `token_hash` (único), `created_by`, `used_by`, `created_at`, `expires_at` (+48 h), `used_at`. Sin `status`, que repetiría lo que ya dicen las fechas y el miembro, ni `channel`, porque el enlace y el QR son la misma invitación. `channel` y `email` se suman con el proveedor de correo |

### Medios y categorías

| Tabla | Campos principales |
|---|---|
| `payment_methods` | `user_id`, `kind` (`account`, `credit_card`, `wallet`, `cash`), `name`, `last4` (opcional), `closing_day`, `due_day`, `credit_limit` (opcional), `est_balance` (opcional), `archived_at` |
| `categories` | `user_id` (null si es del sistema), `name`, `icon`, `color`, `parent_id`, `is_system`, `hidden` |

### Gastos recurrentes y vencimientos

| Tabla | Campos principales |
|---|---|
| `recurring_expenses` (gasto recurrente) | `owner_id`, `household_id` (null si es de Personal), `name`, `category_id`, `amount_kind` (`fixed`, `variable`), `amount`, `currency`, `frequency` (`weekly`, `biweekly`, `monthly`, `bimonthly`, `quarterly`, `fourmonthly`, `semiannual`, `annual`), `day_rule` (jsonb: día de la semana, del mes, o mes + día), `mode` (`manual`, `auto_debit`), `payment_method_id`, `notify_days_before`, `kind` (`regular`, `card_statement`, `monotributo_fee`), `card_id`, `active`, `customer_number`, `extra` (jsonb por tipo: alquiler, expensas…) |
| `obligations` (vencimiento; no se creó: el pendiente se calcula y el pago es un `Expense` con `recurring_expense` y `due_on`) | `recurring_id`, `period` (date), `due_date`, `amount` (null si es variable y falta), `currency`, `status` (`pending`, `paid`, `overdue`), `debit_status` (`scheduled`, `debited`, `not_debited`), `paid_at`, `paid_amount`, `paid_method_id`, `payment_code`, `expense_id` |
| `price_history` (hecho, como `RecurringExpenseAmount`) | `recurring_id`, `recorded_on`, `amount`, `currency` (para «Últimos 6 meses» y aumentos). Una fila por cambio, no por período |

### Gastos, ingresos y facturas

| Tabla | Campos principales |
|---|---|
| `expenses` | `owner_id`, `household_id` (null = Personal), `paid_by`, `kind` (`daily`, `recurring`), `is_one_off`, `amount`, `currency`, `fx_rate`, `fx_source`, `amount_ars`, `category_id`, `payment_method_id`, `spent_on`, `merchant`, `note`, `installments_total`, `obligation_id`, `counts_as_expense` (falso para el pago del resumen), `client_id` (id generado en cliente, único) |
| `installment_plans` | `expense_id`, `total`, `current`, `amount`, `ends_on` (para «Cuotas en curso» y la imputación mensual) |
| `income_sources` | `user_id`, `type` (`salary`, `pension`, `monotributo`, `rent`, `benefit`, `other`), `amount_kind` (`fixed`, `varies`), `avg_amount`, `currency`, `frequency` (+ `once`, `no_fixed_date`), `day_rule`, `account_id`, `aguinaldo` (bool) |
| `incomes` | `user_id`, `source_id`, `description`, `amount`, `currency`, `received_on`, `account_id`, `status` (`expected`, `received`), `needs_confirmation`, `invoice_id` |
| `clients` | `user_id`, `name`, `tax_id` (opcional) |
| `invoices` | `user_id`, `client_id`, `issued_as` (`monotributo`, `other`), `type` (`C`, `E`), `point_of_sale`, `number`, `issued_on`, `due_on`, `amount`, `currency`, `fx_rate` (oficial del día de emisión), `status` (`pending`, `collected`, `overdue`), `collected_on`, `credit_note_of` |
| `monotributo_scales` | `category`, `annual_cap`, `monthly_fee`, `valid_from` (la tabla vigente se carga a mano) |
| `monotributo_profile` | `user_id`, `category`, `activity` (servicios o bienes), `fee_day`, `fee_recurring_id` |

### Archivos, cotizaciones, ajustes e integraciones

| Tabla | Campos principales |
|---|---|
| `attachments` | `owner_id`, `storage_key` (ruta en el bucket privado de R2), `status` (`pending`, `ready`), `mime`, `size`, `origin` (`scanned`, `attached`, `gmail`), `entity_type`, `entity_id`, `deleted_at` (limpieza diferida), `text_index` (búsqueda de texto de Postgres) |
| `fx_rates` | `source` (`oficial`, `mep`, `tarjeta`), `buy`, `sell`, `fetched_at` |
| `preferences` | `user_id`, `theme`, `fx_policy` (`auto`, `oficial`, `mep`, `tarjeta`, `manual`), `hidden_categories`, `notifications` (jsonb por tipo), `increase_threshold` |
| `integrations` | `user_id`, `provider` (`google_calendar`, `gmail`), `status`, `tokens` (cifrados, solo backend) |
| `push_subscriptions` | `user_id`, `endpoint`, `keys`, `device` |
| `audit_log` | `table`, `row_id`, `action`, `actor`, `at`, `diff` |

### Cálculos que viven en el backend

Son funciones de Python en `backend/calculos` que usan consultas agregadas de Postgres.

- `month_summary(space, month)` → ingresos cobrados, gastado, por pagar, libre, por día. **Un solo lugar** para Inicio, Resumen y Excel.
- `spending_by_category(space, month)` y `spending_by_method(space, month)`.
- `statement_for_card(card_id)` → resumen a pagar, período en curso, estimado al cierre, cuotas y débitos automáticos de la tarjeta.
- `monotributo_status(user_id)` → facturado en 12 meses, margen, porcentaje, próxima recategorización.
- El próximo vencimiento de cada gasto recurrente se calcula al pedirlo (`recurrence.pending_due_on`), sin crear filas por adelantado.

---

## 11. Seguridad y privacidad

- **Una sola capa de permisos en el backend.** Ninguna consulta toca los datos sin pasar por `scoped_queryset(queryset, space)`, que filtra por usuario o por hogar (`space` ya lleva al usuario). Lo personal (`household_id` vacío) solo lo lee y escribe su dueño. Ni el dueño del hogar puede leer el espacio Personal de otra persona. Más adelante se puede sumar Row Level Security de Postgres como segunda barrera.
- **Políticas del hogar** por rol según la tabla del apartado 2: ver (todos), cargar (owner, admin, member), editar o borrar ajeno (owner, admin), invitar (owner, admin), aprobar y cambiar roles (owner). Una función `require_role(space, min_role)` centraliza la regla y es la única que decide.
- **Pasar a Hogar** corre en una operación de la API que verifica que el gasto sea del usuario y que sea miembro con permiso de carga.
- **Comprobantes** en un bucket privado de R2, con subida y lectura mediante URLs firmadas de corta vida, ruta que incluye el id del dueño, validación del tipo de archivo e imágenes comprimidas antes de subir (apartado 9).
- **Nada de datos sensibles:** sin números completos de tarjeta, códigos de seguridad ni claves bancarias. Un campo `last4` de 4 dígitos como máximo.
- **Claves y tokens externos** (Gmail, Calendar, IA) solo en el backend, cifrados, y secretos en variables de entorno de Railway. Gmail con permiso de **solo lectura**.
- **Invitaciones:** el token se guarda con hash, vence a las 48 horas y se invalida al usarse.
- **Sesión:** contraseña de al menos 8 caracteres con número y mayúscula (validadores de Django), recuperación con enlace de 30 minutos y de un solo uso, Google como alternativa. Cookie de sesión segura, protección CSRF, CORS limitado al dominio de la app y límite de intentos en el ingreso.
- **Registro de auditoría** de quién creó y modificó cada dato.
- **Exportar y borrar:** el usuario puede exportar todo a Excel y eliminar su cuenta (a definir el plazo de retención).
- Aviso de privacidad y términos antes de crear la cuenta.

---

## 12. Tareas automáticas y notificaciones

### Tareas programadas

Cada una es un comando de Django (`python manage.py <tarea>`) que el cron de Railway ejecuta en el horario indicado. Deben poder correr dos veces sin duplicar nada.

| Tarea | Cuándo | Qué hace |
|---|---|---|
| Ingresos que se repiten | Día de cobro | Crea el ingreso con «pedir confirmación» |
| Actualizar cotizaciones | Sin tarea: se buscan al pedirlas, como mucho cada hora | Guarda oficial y tarjeta (MEP, pendiente) |
| Resumen de tarjeta | Al cierre | Actualiza el importe del gasto recurrente «Resumen» |
| Limpiar archivos | Todos los días | Elimina de R2 los comprobantes borrados hace más del plazo y las subidas que quedaron en `pending` |
| Avisos | Según configuración | Ver abajo |

### Avisos (Ajustes → Notificaciones)

| Aviso | Cuándo |
|---|---|
| Vencimientos | 2 días antes (configurable) y el mismo día |
| Aumentos de precio | Un gasto recurrente sube más del umbral |
| Tope del monotributo | Al llegar al 80 % y al 100 % |
| Actividad del Hogar | Invitación aceptada por aprobar, gastos nuevos, cambios |
| Resumen semanal | Lunes 8:00 |

Primero se muestran adentro de la app (campana de Inicio), después por notificación push. Por correo, más adelante.

---

## 13. Plan de desarrollo por hitos

El diseño está cerrado para V1. La propuesta es **dividir la V1 en V1A y V1B** para empezar a usar la app cuanto antes (decisión a confirmar, apartado 17). Cada hito termina con algo que se puede usar y verificar contra el lienzo.

> Orden de trabajo en cada hito: **esquema y reglas de acceso → lógica con pruebas → pantallas del celular → versión de escritorio → estados (vacío, cargando, error, sin conexión)**.

### Hito 0 · Preparación (2–3 días)
- Repositorio con `frontend/`, `backend/` y `docs/`. Frontend: Vite, React, TypeScript, React Router, TanStack Query, Tailwind, shadcn/ui, ESLint, Vitest, Playwright. Backend: Django, Django Ninja, pytest.
- Neon (base de desarrollo y de producción), bucket de R2, servicio en Railway, variables de entorno y CI que corre las pruebas de las dos carpetas.
- Despliegue vacío funcionando: la API responde `/salud` y el frontend la consulta.
- Script que genera el cliente TypeScript desde el OpenAPI.
- Tokens del apartado 8 como variables de Tailwind, fuente Geist, íconos.
- **Listo cuando:** `npm run dev` y `python manage.py runserver` levantan juntos, el frontend muestra los colores y la tipografía correctos, el despliegue vacío responde en Railway y pasan las pruebas vacías.

### Hito 1 · Sistema de diseño (1 semana)
- Ajustar shadcn/ui a las reglas del diseño (radios de 24 px, botones de 44 px o más y 52 px el principal en celular, texto desde 12 px, tema oscuro).
- Componentes del apartado 8, empezando por `Overlay`, `Card`, `ListRow`, `Chip`, `Field`, `MoneyInput`, `Segmented`, `Toast`.
- Página `/ui` (o Storybook) que replica la hoja **Componentes** del lienzo.
- **Listo cuando:** cada componente coincide con el lienzo en celular y escritorio y cumple 44 px, 12 px y contraste.

### Hito 2 · Base: cuentas, espacios y esqueleto (1–2 semanas)
- Modelos `profiles`, `households`, `household_members`, `household_invites`, `categories` con migraciones, la capa de permisos (`scoped_queryset`, `require_role`) y pruebas con pytest.
- Cuentas con django-allauth: ingresar, crear, recuperar y Google.
- Pantallas: **Acceso** (ingresar, crear, recuperar, Google) · **AppBar con chip de espacio y menú de cuenta** · **barra inferior y barra lateral** (variantes Personal y Hogar) · **Más**.
- Espacio activo en la ruta, validado por el backend en cada pedido; si no hay hogar, solo Personal.
- **Listo cuando:** se crea una cuenta, se entra, se cambia de espacio y la navegación cambia según el espacio, con las reglas de acceso verificadas.

### Hito 3 · Hogar (1 semana)
- Editar el nombre y el color del hogar (Dueño y administradores); invitar (enlace y QR; el correo queda para cuando haya proveedor), aceptar, aprobar o rechazar, roles, quitar miembros, salir, transferir y eliminar el hogar. Hecho.
- Pantallas: **Hogar**, **Invitar**, **Miembro del hogar**.
- **Listo cuando:** dos usuarios de prueba arman un hogar y cada rol puede (o no puede) hacer lo que dice la tabla del apartado 2.

### Hito 4 · Medios de pago y primeros pasos (1–2 semanas)
- `payment_methods`, alta de cuenta, tarjeta y billetera, efectivo. Aviso de «nunca pedimos número completo».
- **Primeros pasos** completo (bienvenida, 3 pasos, Listo, salteos, pendientes). Hecho, junto con gastos que se repiten, ingresos y monotributo básico.
- **Medios de pago** (lista) y **Detalle de tarjeta** con datos reales de `statement_for_card` (puede quedar con los datos de compras que haya en ese momento).
- **Listo cuando:** una persona nueva completa o saltea los pasos y llega a un Inicio vacío con «Completá tu configuración».

### Hito 5 · Gastos del día a día (1–2 semanas) — **V1A**
- Hecho, salvo la cola sin conexión (pasa a su propio hito) y el comprobante adjunto (Hito 9). Las pestañas son **Día a día** y **Recurrentes**, y Movimientos muestra solo lo que salió hasta que existan los cobros (Hito 7).
- `expenses`, `installment_plans`, moneda y cotización (`fx_rates`).
- **Cargar gasto** (con hoja de categoría), cuotas, dólares, comprobante adjunto.
- **Movimientos** con búsqueda, filtros, editar, eliminar con confirmación y **Pasar a Hogar**.
- **Gastos · Día a día**.
- Aviso «Guardado en <espacio>» con Deshacer, y cola sin conexión.
- **Listo cuando:** se carga un gasto en Personal y en Hogar, se pasa de uno a otro, se deshace y se carga sin conexión.

### Hito 6 · Gastos recurrentes y vencimientos (2 semanas) — **V1A**
- Hecho: Recurrentes, historial de montos, estados, **Ya lo pagué** con deshacer y débitos confirmados a mano. Falta **Ir a pagar**, filtros, Calendario, comprobante y el gasto «Resumen» de cada tarjeta.
- `recurring_expenses`, `price_history` y estados de cada vencimiento.
- **Nuevo gasto recurrente** (todas las frecuencias), **Gastos · Recurrentes** (con filtros y hoja), **Detalle del gasto recurrente**, **Ya lo pagué** e **Ir a pagar**, débito automático.
- **Gastos · Calendario** con la hoja o popover del día.
- Gasto «Resumen <tarjeta>» automático por cada tarjeta.
- **Listo cuando:** un gasto recurrente mensual genera sus vencimientos, se paga, aparece como Pagado y se descuenta de Por pagar.

### Hito 7 · Ingresos y presupuesto (1 semana) — **V1A**
- `income_sources`, `incomes`, ingresos que se repiten (con confirmación).
- **Ingresos**, **Agregar ingreso** (elegir y «Otro ingreso»), estado vacío y variante con presupuesto.
- **Listo cuando:** se carga un sueldo que se repite y se confirma al mes siguiente.

### Hito 8 · Inicio (1 semana) — **V1A**
- `month_summary` (en `backend/calculos`) con pruebas (**decidir antes la fórmula**, apartado 17).
- **Inicio** (celular y escritorio) en Personal y en Hogar, con «Para revisar», línea de tiempo, Gastos recurrentes por pagar y Gastos de hoy; variante sin ingresos; «Completá tu configuración».
- **Estados:** vacío, cargando, error, sin conexión.
- **Listo cuando:** las cifras de Inicio coinciden con la suma de las pantallas de Gastos, Ingresos y Movimientos con datos de prueba.

### Hito 9 · Ajustes, comprobantes y Excel (1 semana) — **V1A**
- **Ajustes** (perfil, categorías, notificaciones, dólar, apariencia, conexiones, cuenta) y **Exportar mis datos**.
- **Comprobantes** y almacenamiento privado en R2: subida firmada directa, URL de lectura firmada, compresión, validación, subida desde la cola sin conexión y limpieza diferida. Buscador por nombre y origen.
- **Listo cuando:** se sube y se encuentra un comprobante, y se baja el Excel.

> **Punto de corte V1A.** Acá la app ya sirve para el uso diario. Conviene usarla unas semanas antes de seguir.

### Hito 10 · Facturas y monotributo (1–2 semanas) — **V1B**
- `clients`, `invoices`, `monotributo_scales`, `monotributo_profile`, `monotributo_status`.
- **Facturas**, **Nueva factura**, **Marcar cobrada** (crea el ingreso), **Monotributo** (medidor, margen, cuota, recategorización), tabla de escritorio.
- **Listo cuando:** una factura cobrada actualiza el medidor y las facturas «Otro» no suman.

### Hito 11 · Escanear QR y Resumen (1–2 semanas) — **V1B**
- **Escanear** (cámara, galería, cargar a mano) leyendo el QR de ARCA y **Revisá los datos**.
- **Resumen** (gráfico de 6 meses, por categoría, por medio de pago) y **Descargar Excel** completo.
- **Listo cuando:** se escanea una factura real y se guarda como gasto o vencimiento tras confirmar.

### Hito 12 · PWA y publicación (1 semana)
- Manifest, íconos, service worker (`vite-plugin-pwa`), instalación y modo sin conexión.
- Despliegue en producción en Railway, dominio y HTTPS, copias de seguridad de Neon (revisar la retención del plan y sumar una copia periódica a R2), monitoreo de errores.
- Pruebas en un iPhone y un Android reales.
- **Listo cuando:** se instala en la pantalla de inicio y funciona sin conexión para cargar gastos.

### V2 (después de usar V1)
Empaquetar con **Capacitor** para Android e iPhone (mismo frontend, notificaciones nativas).
Recordatorios y notificaciones push, **Google Calendar**, **Aumentos detectados** y **Proyección** (ya diseñados), avisos del monotributo, invitaciones por QR completas, aviso de «No se debitó».

### V3
Lectura de fotos y PDF con IA (botón **Foto con IA** ya previsto), Gmail para traer facturas del correo, resumen de tarjeta por archivo, códigos de barras de boletas, movimientos de Mercado Pago.

### QR y códigos
- **V1:** QR de facturas de ARCA. Es un enlace con un JSON en base64 con fecha, CUIT, punto de venta, tipo y número de comprobante, importe, moneda, cotización y código de autorización. No trae el detalle de lo comprado.
- **V3:** códigos de barras de boletas, previa prueba. Pagar QR de comercios sigue haciéndose en las billeteras.

### Lectura con IA (V3)
- Un solo botón **Escanear**: primero busca un QR y después interpreta la imagen.
- El usuario siempre confirma antes de guardar.
- Tope de gasto mensual en el servicio de IA.
- Antes de construirlo, probar con 10 a 20 comprobantes reales.

---

## 14. Pruebas y calidad

### Pruebas que no se pueden saltear
- **Cálculo del mes** (`month_summary` en `backend/calculos`): con casos de tarjeta, cuotas, resumen pagado, gastos en dólares, ingresos sin cobrar y presupuesto. Usar los datos del [anexo B](#anexo-b-datos-de-ejemplo-de-las-pantallas) como caso de referencia.
- **Frecuencias y fechas:** día 31 en meses cortos, bimestral, trimestral, anual, cambio de año, 29 de febrero.
- **Reglas de acceso (pytest):** cada rol contra cada acción; que nadie lea el espacio Personal de otro; que una invitación vencida o usada no sirva.
- **Dinero:** conversión de dólares, redondeo y formato.
- **Sin conexión:** un gasto cargado sin conexión se sube una sola vez.

### Pruebas de punta a punta (Playwright, en `frontend/e2e`)
Crear cuenta y primeros pasos · cargar un gasto en cada espacio · pagar un gasto recurrente · deshacer · invitar y aprobar · facturar y cobrar · exportar Excel.

### Revisión contra el diseño
Antes de dar por terminado cada hito, comparar cada pantalla con su tablero y revisar: márgenes de 20 px, tarjetas de 24 px, botones de 44 px o más, textos de 12 px o más, estados sin depender del color, y que las cifras coincidan entre pantallas.

---

## 15. Límites

La app **no**:
- Ejecuta pagos ni mueve plata. No encontramos una forma pública de pagar desde la app con Mercado Pago o Cuenta DNI: **Ir a pagar** copia el código y lleva al sitio oficial o a la billetera.
- Emite facturas en ARCA.
- Calcula IVA ni cubre Responsable Inscripto.
- Cancela débitos o suscripciones.
- Pide número completo de tarjeta, código de seguridad ni claves.
- Reemplaza el asesoramiento de un contador.

---

## 16. Riesgos

| Riesgo | Cómo reducirlo |
|---|---|
| Alcance muy grande | Cerrar la V1 y no sumar funciones hasta usarla; cortar en V1A |
| Cansarse de cargar a mano | Carga rápida, gastos recurrentes automáticos y QR |
| Cifras que no cierran entre pantallas | Un solo cálculo (`month_summary`) con pruebas, y revisión contra el diseño |
| Doble conteo de la tarjeta | Decidir la fórmula de «Libre» antes de programar (apartado 7) |
| Errores en lectura automática | Confirmación siempre |
| Gmail exige verificación para abrirlo a terceros y reautorizar en modo prueba | Dejarlo para V3 |
| Movimientos de Mercado Pago sin probar en cuenta personal | Probar antes de comprometerlo |
| Cambian los topes del monotributo | Valores editables con vigencia |
| Costo de la IA | Tope mensual |
| Notificaciones en iPhone | Requieren instalar la app; avisar en pantalla y tener las notificaciones dentro de la app |
| Reglas de acceso mal escritas exponen datos personales | Todo pasa por `scoped_queryset`; pruebas pytest por rol y revisión antes de abrir a otras personas |
| Frontend y API desfasados | Cliente generado desde OpenAPI y build que falla si no coinciden |
| Latencia entre Railway, Neon y R2 | Elegir regiones cercanas y medir desde Argentina antes de fijarlas |
| Costo del hosting | Railway cobra desde el plan Hobby (unos USD 5 por mes, verificar el precio vigente); Neon y R2 alcanzan con el plan gratis para este volumen |
| Subidas de archivos que quedan a medias | Estado `pending` y limpieza diaria |
| Cotizaciones de terceros caídas | Guardar la última cotización y mostrar su hora |

---

## 17. Decisiones pendientes

**Para tomar antes de programar**
- [ ] **Fórmula de «Libre este mes»** con tarjetas y cuotas: opción A (caja) o B (devengado), apartado 7. Es la que más afecta el cálculo.
- [ ] **¿Dividimos la V1 en 1A y 1B?** Este plan lo propone así (apartado 13).
- [x] **Qué espacio abre la app:** siempre Personal, para evitar compartir por error.
- [ ] **Categoría de monotributo y si son servicios o venta de bienes.** Y confirmar la tabla de topes y cuotas vigente.
- [ ] **Android o iPhone** como dispositivo principal de prueba (cambia cómo se prueban las notificaciones).

**Para más adelante**
- [ ] Dominio y marca: verificar que el dominio de Monway esté libre y revisar el registro de marca antes de publicar.
- [ ] Identificador de la app para Capacitor y las tiendas (por ejemplo `com.monway.app`), una vez definido el dominio.
- [ ] Cuántas tarjetas y billeteras usás (para probar con datos reales).
- [ ] Rol «Hijo» con supervisión.
- [ ] Plazo de conservación de datos al borrar la cuenta.

**Ya resueltas**
- [x] Estilo oscuro en verde, negro y blanco: es el que se diseñó en las 87 pantallas.
- [x] Quién la programa: la programás vos, paso a paso, con este plan.
- [x] Dónde se elige el espacio: control global arriba (apartado 3).
- [x] Cómo se llama la sección de pagos: **Gastos** (Día a día, Recurrentes y Calendario).
- [x] Nombre de la app: **Monway**.
- [x] Tipografía: Geist.
- [x] Frontend: Vite + React + TypeScript, React Router, TanStack Query, Tailwind y shadcn/ui sobre Base UI; Capacitor después de la V1.
- [x] Backend: Django + Django Ninja con django-allauth.
- [x] Base de datos: Neon Postgres (no Supabase).
- [x] Archivos: Cloudflare R2 (alternativa equivalente: Neon Object Storage).
- [x] Hosting: Railway para el backend.
- [x] Repositorio: `frontend/`, `backend/` y `docs/` en un solo repo.

---

## 18. Lo que falta diseñar

Pantallas o piezas que el plan menciona pero todavía no tienen diseño. Ninguna bloquea los hitos 0 a 9; conviene diseñarlas antes de llegar a cada una.

| Qué falta | Hito en que hace falta |
|---|---|
| **Gastos y Movimientos en modo Hogar** (hoy se ve Inicio de Hogar y la administración, pero no las pestañas compartidas) | 5 y 6 |
| **Mi perfil** y **Ayuda** (opciones del menú de cuenta) | 9 |
| **Campana de avisos** (lista de notificaciones) | 8 |
| **Carga rápida** de un toque para gastos frecuentes | 5 |
| Edición y baja de **cuenta, tarjeta o billetera** (hoy solo hay alta) | 4 |
| Edición de **ingreso** y de **factura**; nota de crédito | 7 y 10 |
| Detalle y alta de **categoría propia**, y ocultar categorías | 9 |
| **Seguridad y contraseña** (cambiar contraseña, sesiones) | 9 |
| **Cotización manual** y pantalla de dólar | 9 |
| Marcar **«No se debitó»** | V2 |
| **Modo claro** | Después de V1 |
| **Tablet** (dos columnas) | Después de V1 |
| **Primer uso de las notificaciones push** (pedido de permiso, instalación en iPhone) | 12 |
| Textos legales (términos y política de privacidad) | Antes de abrir la app a otras personas |

---

## Anexo A. Qué cambió respecto de la v1.1

> Las filas de tecnología, estilos, repositorio, permisos, archivos y tareas programadas comparan con el borrador v2.0 (Next.js + Supabase); el resto, con la v1.1.

| Tema | Antes (v1.1) | Ahora (v2.0) |
|---|---|---|
| Sección de pagos | «Pagos» (lista y calendario) | **Gastos**, con pestañas **Día a día** y **Recurrentes** y vista **Calendario**; «Gasto recurrente» y «Gastos recurrentes por pagar» |
| Calendario | Dentro de Pagos | Vista propia dentro de Gastos, con filtro Todos · Día a día · Recurrentes y hoja o popover del día |
| Selector Personal / Hogar | En cada formulario y filtro | **Control global** arriba (chip de espacio) y menú; los formularios no lo repiten y el aviso dice dónde se guardó |
| Ajustes, Ayuda, Cerrar sesión | En «Más» y en la barra lateral | En el **menú del avatar** (Mi perfil, Ajustes, Ayuda, Cerrar sesión) |
| Navegación celular | Inicio · Pagos · + · Ingresos · Más | Personal: Inicio · Gastos · + · Ingresos · Más. Hogar: Inicio · Gastos · + · Movimientos · Más |
| Modo Hogar | Solo un selector | Espacio completo: Inicio propio y menús que ocultan lo que no aplica |
| Detalles y formularios | Sin criterio definido | Hojas inferiores en celular; diálogo si es corto y panel lateral si es largo en escritorio; popover para el día del calendario |
| Pagar un gasto | «Pagar» | **Ir a pagar** y **Ya lo pagué** (con diálogo de confirmación) |
| Gastos recurrentes | Frecuencia mensual | 8 frecuencias, importe fijo o variable, dólares con equivalente, débito automático o manual |
| Primeros pasos | «Medios de pago, pagos fijos, condición fiscal» | Flujo de 3 pasos con reglas de ingresos, presupuesto, salteos y pendientes |
| Ingresos | Dos formas de cargar | Igual, más ingresos que se repiten con confirmación, aguinaldo y frecuencias |
| Tarjetas | Cierre y vencimiento | Detalle con resumen a pagar, período en curso, cuotas y débitos automáticos; «Resumen» automático |
| Comprobantes | Buscador opcional | Pantalla con filtros por origen y vista previa |
| Dólar | Guardar la cotización usada | Fuentes (Oficial, MEP, Tarjeta), política de conversión y hora de actualización |
| Aumentos y proyección | V2, sin diseño | V2, **con diseño** en Resumen |
| Estados | No contemplados | Vacío, cargando, error, sin conexión (con cola), guardado, borrar y vencido |
| Tipografía | Plus Jakarta Sans | **Geist** |
| Colores | Seis valores | Se suman el nivel elevado `#1F1F1F` y el rojo suave |
| Medidas | Radio 20–24 px | Tarjetas **24 px**; márgenes 20 px; botones desde 44 px; texto desde 12 px |
| Etapas | Diseño → Base → V1 → V2 → V3 | Diseño de V1 **terminado**; V1 se divide en **1A y 1B** (propuesta); hitos 0 a 12 con criterios de «listo» |
| Tecnología | v2.0: Next.js, Supabase, Vercel | **Vite + React + React Router + TanStack Query** (frontend) y **Django + Django Ninja + django-allauth** (backend), con **Neon**, **Cloudflare R2** y **Railway** |
| Estilos y componentes | v2.0: Tailwind | **Tailwind v4 con shadcn/ui** sobre Base UI, ajustado al diseño |
| Repositorio | v2.0: una app Next.js | `frontend/`, `backend/` y `docs/` |
| Permisos | v2.0: Row Level Security de Supabase | Capa de permisos en Django (`scoped_queryset`, `require_role`) |
| Archivos | v2.0: Storage de Supabase | **R2** con subida y lectura firmadas |
| Tareas programadas | v2.0: pg_cron y funciones de Supabase | Comandos de Django ejecutados por el cron de Railway |
| Fórmula de «Libre» | A definir | Fórmula de las pantallas documentada, con el **riesgo de doble conteo** de la tarjeta y dos alternativas |

---

## Anexo B. Datos de ejemplo de las pantallas

Fecha de referencia: **lunes 7 de diciembre de 2026**. Usuaria: Sofía Ramos. Sirven como caso de prueba del cálculo y de las pantallas.

### Personal · diciembre

| Concepto | Valor |
|---|---|
| Ingresos cobrados | $1.800.000 (sueldo $1.100.000 + facturas C 141 $420.000 y C 142 $280.000) |
| Gastado | $612.400 = gastos recurrentes pagados $516.000 (Alquiler $420.000 + Expensas $96.000) + día a día $96.400 |
| Por pagar | $484.000 (6 gastos recurrentes) |
| **Libre este mes** | **$703.600** (≈ $28.100 por día, 25 días hasta el 31) |

**Gastos recurrentes por pagar:** Internet mié 9/12 $38.500 · Luz vie 11/12 $52.300 · Resumen Visa mar 15/12 $284.000 · Gimnasio vie 18/12 $32.000 (débito automático) · Seguro mar 22/12 $61.200 (débito automático) · Streaming sáb 26/12 $16.000 (débito automático). Esta semana: $90.800. Más adelante: $393.200.

**Día a día ($96.400):** hoy $38.400 (Supermercado $28.600, Café $4.800, Carga SUBE $5.000) · vie 4 Farmacia $12.300 · jue 3 Verdulería $8.900 · mié 2 Nafta $36.800.

**Medios:** Cuenta sueldo (salió $544.600) · Caja de ahorro · Visa crédito ···· 4821 ($49.100 gastado; resumen $284.000, cierra 31/12, vence 15/12) · Mercado Pago ($9.800) · Efectivo ($8.900).

**Visa:** cuotas Heladera $45.000 (4 de 12) y Zapatillas $18.000 (2 de 3) = $63.000 por mes; débitos automáticos $109.200.

**Facturas:** por cobrar $430.000 (Lumbre Café $250.000 pendiente · Taller Sur $180.000 vencida desde el 21/11) · cobrado en diciembre $700.000 · noviembre $1.920.000 (incluye Bluefield Studio LLC US$ 400 ≈ $520.000 a $1.300).

**Monotributo (ejemplo):** categoría D, tope $10.000.000, facturado en 12 meses $6.200.000 (62 %), margen $3.800.000, cuota $40.000 el día 20, próxima recategorización febrero de 2027.

**Cotizaciones de ejemplo:** Oficial venta $1.450 · MEP $1.510 · Tarjeta $1.885 (US$ 20 ≈ $37.700).

**Resumen de diciembre:** gastado y por pagar $1.096.400, +2,3 % vs. noviembre; por categoría Vivienda $516.000 (47 %), Tarjetas $284.000, Día a día $96.400, Servicios $90.800, Seguros $61.200, Suscripciones $48.000; proyección de enero $887.700.

### Hogar «Casa» · diciembre

Gastado entre todos **$133.500**: Martín $99.000 (74 %), Sofía $24.700 (19 %), Tomás $9.800 (7 %). Gastos: Supermercado $86.400 (Martín), Gas $24.700 (Sofía), Farmacia $9.800 (Tomás), Verdulería $12.600 (Martín). Miembros: Sofía (Dueño), Martín (Administrador), Tomás (Miembro), Marta (Solo lectura); Nora, pendiente de aprobación.

### Tras cargar un supermercado de $12.500 con Visa

Gastado $624.900 · Libre $691.100 · ≈ $27.600 por día (pantalla «Guardado»).
