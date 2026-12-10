# Monway

App de finanzas personales y del hogar para Argentina.

Leer `docs/architecture.md` antes de tocar código, `docs/design.md` antes de tocar la interfaz o agregar componentes, y `docs/auth.md` antes de tocar el acceso o la sesión. Los comandos del frontend están en `frontend/package.json` y los del backend en el `README.md`.

## Reglas de dominio

- Dos espacios, **Mío** y **Hogar**, elegidos con un control global que los formularios no repiten. Ingresos, facturas, monotributo y medios de pago son siempre de Mío.
- Importes en centavos enteros, nunca `float`. Fechas en `America/Argentina/Buenos_Aires`.
- De una tarjeta se guardan como máximo los últimos 4 dígitos. Nunca códigos de seguridad ni claves.
- La app registra y avisa: no ejecuta pagos ni emite facturas.
- La fórmula de "Libre este mes" con tarjetas no está decidida. Preguntar antes de implementarla.

## Reglas de interfaz

- Texto en español rioplatense con voseo. Sin emojis, íconos de línea (lucide).
- Áreas táctiles de 44 px o más y texto de 12 px o más. Contraste AA.
- Los estados no dependen solo del color. Cifras con `tabular-nums`.
- Vocabulario fijo: **Gastos** (Fijos, Día a día, Calendario), **Gasto fijo**, **Gastado**, **Por pagar**, **Libre este mes**, **Ya lo pagué**, **Ir a pagar**, **Medio de pago**, **Email** (no "Correo").
