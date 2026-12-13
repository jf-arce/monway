# Diseño

Reglas y medidas de la interfaz. El tono de los textos y el vocabulario fijo están en [AGENTS.md](../AGENTS.md).

## Consistencia

- Las pantallas nuevas se arman con los componentes de `components/ui` y `components/`, y siguen el estilo de las que ya existen.
- No cambiar el tamaño de un control con clases sueltas en una pantalla. Si hace falta otra variante, se agrega al componente y se anota acá.
- Solo se rompe la consistencia si algo muy específico lo necesita sí o sí. En ese caso, dejar un comentario en el código con el motivo.

## Títulos

Los títulos de pantalla usan `Title` (`components/title.tsx`), con `as="h2"` si no es el principal.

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

- Inputs y botones miden lo mismo para que queden alineados en un formulario. La altura se define solo en `--input-button-height` (`src/index.css`).
- La variable cambia con `pointer: coarse` y no con el ancho de pantalla, porque lo que importa es si se toca con el dedo.
- Si un control se dibuja más chico que el área táctil mínima, se extiende el área con un pseudoelemento (ver `TabsTrigger` y `Switch`). Lo mismo con los enlaces dentro de un texto.
- No usar los tamaños `xs`, `sm`, `icon-xs`, `icon-sm` ni `icon-lg` del botón: no llegan a 44 px.

## Estructura de la app

Las pantallas con sesión comparten `app/layouts/app-layout.tsx`. La base es el bloque `sidebar-07` de shadcn, movido a `app/layouts/` porque el menú de cuenta usa features. Se le sacaron los proyectos, los submenús, el breadcrumb y el menú de equipos, que la app no tiene. No reinstalarlo encima.

El corte entre celular y escritorio es **1024 px** (`lg`), el mismo del acceso y de los `Overlay`. La tablet usa el layout de celular. `hooks/use-mobile.ts` y `components/ui/sidebar.tsx` están ajustados a ese corte y a estas medidas: no reinstalarlos sin volver a aplicarlas.

- **Escritorio:** sidebar de 16 rem, o 4 rem contraído (`SIDEBAR_WIDTH_ICON`). Arriba van el logo y el botón de contraer; en el medio, "Cargar gasto" y la navegación; abajo, el menú de espacio y cuenta. Contraído se oculta el logo, el menú de espacio queda como avatar y cada ítem muestra su nombre en un tooltip. El estado queda en la cookie `sidebar_state`. Ctrl/Cmd+B funciona solo en escritorio.
- **Celular:** barra superior (menú de espacio y cuenta) y barra inferior, las dos con el safe area. La barra inferior es Inicio, Gastos, +, Ingresos, Más en Personal e Inicio, Gastos, +, Movimientos, Más en un hogar (`config/navigation.ts`). Con rol de solo lectura no hay "Cargar gasto" ni +, y el lugar queda vacío.
- **Menú de espacio y cuenta** (`app/layouts/space-menu.tsx`): un solo control, abajo en el sidebar (abre hacia arriba) y arriba a la izquierda en celular, como en Notion. El botón muestra el avatar del espacio activo, su nombre (en Personal, el tuyo; en un hogar, el del hogar, por ejemplo "Casa") y una flecha. El menú abre con el espacio activo (en Personal, tu nombre y tu email; en un hogar, su nombre y "N miembros · gastos compartidos"), seguido de **Configuración** (la del espacio activo, y en un hogar "Configuración del hogar"), **Invitar miembros** (solo en un hogar) y **Mi cuenta** (siempre, lo tuyo como persona: nombre, foto, email y acceso). Después, en un hogar el email de la cuenta (en Personal ya está en la cabecera), y la lista de Personal y los hogares, con el activo marcado y scroll si son muchos; **Crear hogar** (lleva a `/households/new`); y, separado por una línea, **Cerrar sesión**. **Configuración del hogar** lleva a Hogar (`/members`) e **Invitar miembros** abre la pantalla de invitar, que solo se habilita al Dueño y al Administrador. Configuración (en Personal) y Mi cuenta están deshabilitados hasta que existan sus pantallas. Mientras carga muestra un `Skeleton`, y si falla la lista el menú ofrece "Reintentar".
- **Avatar del espacio:** Personal usa la foto de la cuenta (`UserAvatar`) o, si no hay, las iniciales. Un hogar usa `SpaceAvatar`: la inicial del nombre sobre el color del hogar, en blanco o negro según cuál contraste más (`readableForeground`). El color es libre, así que se usa solo en el avatar, nunca en textos ni fondos grandes, y el nombre siempre se ve.
- **Botones del sidebar:** son `SidebarMenuButton`, no `Button`, pero usan el mismo cursor y radio. Contraído, todos miden lo mismo que `SidebarTrigger` y quedan centrados en una columna.
- **Ítem activo:** `aria-current="page"`, peso semibold y un indicador (fondo en el sidebar, línea arriba del ícono en la barra inferior). Nunca solo el color.
- **Avatar:** la foto de Google y, si no hay, las iniciales de nombre y apellido (`features/users/components/user-avatar.tsx`).
- **Avisos:** con Sonner (`toast`), en tema oscuro y sin `next-themes`.

## Overlay

`components/overlay.tsx` muestra un detalle o formulario con URL propia: hoja inferior por debajo de 1024 px (`sheet`) y diálogo centrado desde ahí (`dialog`, instalado con la CLI de shadcn). Lleva título obligatorio (es el nombre accesible), descripción opcional, foco atrapado y cierra con Escape o con el botón Cerrar. En la hoja el botón de cierre es propio porque el de `sheet.tsx` (`icon-sm`) no llega a 44 px; en `dialog.tsx` se cambió a `icon`. Las pantallas que lo usan son rutas anidadas: al cerrar vuelven a la de abajo.

## Hogar

Una sola pantalla en `/households/:householdId/members`, que se abre desde "Configuración del hogar" y desde Más. De arriba abajo: nombre, color y tu rol (con **Editar** para Dueño y Administrador), **Por aprobar** (solo Dueño y Administrador; el Administrador la ve sin botones), **Miembros** (cada fila abre `/members/:memberId`), **Invitar miembros** con las **Invitaciones abiertas** y su **Anular**, y al final las acciones del hogar: **Salir del hogar** (todos menos el Dueño) y, para el Dueño, **Transferir el hogar** y **Eliminar el hogar** (hay que escribir el nombre). Las acciones que no corresponden al rol no se muestran: el backend es el que decide.

Las pantallas que cuelgan de ella son `Overlay`: `/members/:memberId` (rol con `radio-group` y una descripción por rol, y Quitar del hogar con confirmación), `/members/invite` (rol, **Generar enlace**, y el enlace con su QR sobre fondo blanco y la fecha de vencimiento), `/members/transfer` y `/members/delete`. Editar el nombre y el color es una página, `/households/:householdId/edit`. La invitación que abre quien recibe el enlace es `/invite/:token`, fuera de la app, con su propio layout.

## Foco y errores

- El foco y el error cambian solo el color del borde, sin ring. Los componentes recién instalados traen `ring-3`: sacarlo.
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
