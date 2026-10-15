# Qatu — Mockups para Figma

16 mockups (uno por pantalla) alineados a `postman/specs/qatu-ecommerce.yaml`.
Dos formas de llevarlos a tu archivo; **la A es la recomendada**.

## Opción A — Plugin automático (las pantallas se dibujan solas en tu Figma)

La carpeta `../figma-plugin/` contiene un plugin de Figma que crea la página
**"Mockups Qatu"** con los 16 frames de 1280×800, 100% editables (texto real,
formas nativas, tokens de color aplicados).

1. Abrí tu archivo en Figma (app de escritorio o web, **con tu sesión**):
   https://www.figma.com/design/1Yc5sh8dE4blEYw4saISoN/Sin-t%C3%ADtulo
2. Menú **Figma (esquina superior izquierda) → Plugins → Desarrollo →
   Importar plugin desde manifest…**
3. Elegí el archivo `figma-plugin/manifest.json`.
4. De nuevo: **Plugins → Desarrollo → Qatu Mockups → Ejecutar**.
5. Esperá ~2 segundos: aparece la página **"Mockups Qatu"** con los 16 frames
   en cuadrícula.

Es re-ejecutable: si cambiás algo del contrato y volvés a correrlo, borra su
página anterior y regenera todo. Si la app de escritorio no está instalada,
desde figma.com en el navegador el flujo es el mismo menú.

## Opción B — Importar los SVG a mano (fallback)

Si tu organización bloquea plugins de desarrollo, usá los 16 `.svg` de esta
carpeta: son **editables** en Figma (texto y formas separadas, no imágenes
planas).

1. Abrí tu archivo en Figma con tu sesión.
2. Creá una página nueva llamada `Mockups` (Panel de páginas → `+`).
3. Seleccioná los 16 archivos `.svg` en el explorador de Windows
   (Ctrl+click o arrastrar un bloque) y **soltalos sobre el lienzo vacío**.
4. Figma los coloca como frames de 1280×800, cada uno con el nombre del archivo.

> No los sueltes encima de otro frame: caerían como hijos de ese frame.

## Archivos

| Archivo | Pantalla | Rol | Endpoint principal |
|---|---|---|---|
| 01-login.svg | Login | público | POST /auth/login |
| 02-registro.svg | Registro | público | POST /auth/register |
| 03-productos.svg | Catálogo | público | GET /products |
| 04-detalle-producto.svg | Detalle producto | público | GET /products/{id} |
| 05-carrito.svg | Carrito | buyer | GET/POST /cart |
| 06-compra-exitosa.svg | Compra exitosa | buyer | POST /cart/checkout |
| 07-dashboard-buyer.svg | Dashboard | buyer | GET /dashboard/stats |
| 08-mis-compras.svg | Historial compras | buyer | GET /purchases |
| 09-seller-request.svg | Solicitud vendedor | buyer | POST /seller-requests |
| 10-dashboard-seller.svg | Dashboard | seller | GET /dashboard/stats |
| 11-mis-productos.svg | Mis productos (CRUD) | seller | GET /sellers/me/products |
| 12-historial-ventas.svg | Historial ventas | seller | GET /sales |
| 13-admin-solicitudes.svg | Solicitudes | admin | GET/PATCH /seller-requests |
| 14-admin-users.svg | Manage users | admin | GET/PATCH /users |
| 15-notificaciones.svg | Notificaciones | autenticado | GET /notifications |
| 16-chat.svg | Chat | autenticado | POST /chats |

## Design tokens (para replicar o ajustar estilos en Figma)

| Token | Valor | Uso |
|---|---|---|
| primary | `#333333` terracota | botones principales, logo |
| secondary | `#4A4A4A` verde profundo | chips, burbujas propias, acentos |
| accent | `#9E9E9E` ocre | badges, destacados |
| bg | `#FFFFFF` crema | fondo de página |
| surface | `#FFFFFF` | cards y topbar |
| ink | `#1F1F1F` | texto principal |
| muted | `#757575` | texto secundario |
| border | `#D9D9D9` | bordes y divisores |
| Display | Fraunces / Georgia (serif) | títulos |
| Body | Inter / sans-serif | texto de interfaz |

## Versionado

Cualquier cambio de contrato o de pantallas se versiona en Git y requiere PR
revisada por frontend y backend (ver `AGENTS.md` → `<CONTRACT_WORKFLOW>`).
Este set corresponde al commit que agrega `docs/mockups/figma/`.
