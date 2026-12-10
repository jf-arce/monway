# Diseño

Reglas y medidas de la interfaz.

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

- Inputs y botones miden lo mismo para que queden alineados en un formulario. La altura se define solo en `--input-button-height` (`src/index.css`).
- La variable cambia con `pointer: coarse` y no con el ancho de pantalla, porque lo que importa es si se toca con el dedo.
- Si un control se dibuja más chico que el área táctil mínima, se extiende el área con un pseudoelemento (ver `TabsTrigger` y `Switch`). Lo mismo con los enlaces dentro de un texto.
- No usar los tamaños `xs`, `sm`, `icon-xs`, `icon-sm` ni `icon-lg` del botón: no llegan a 44 px.

## Foco y errores

- El foco y el error cambian solo el color del borde, sin ring. Los componentes recién instalados traen `ring-3`: sacarlo.
- En modo oscuro, `dark:border-input` le gana al borde de foco o de error. Hay que repetirlo con `dark:`.

## Formularios

- Se arman con react-hook-form, un esquema de Zod y `Field`, `FieldLabel` y `FieldError`. El control con error lleva `aria-invalid` y `aria-describedby`.
- Los campos se separan con `gap-4`.
- `mode: "onTouched"`: no avisa mientras se completa un campo por primera vez, valida al salir y saca el error apenas se corrige.
- El teléfono usa `PhoneInput` (`components/reui/phone-input.tsx`). Está modificado, no reinstalarlo.
- A un celular argentino se le agrega el 9 si falta y se le exige la característica (`features/auth/schemas/auth-schemas.ts`, y lo mismo en `backend/apps/users/validators.py`).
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
