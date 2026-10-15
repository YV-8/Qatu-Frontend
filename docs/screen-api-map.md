# Qatu E-Commerce — Mapa Pantalla ↔ API

Cada vista del mock mapeada a los endpoints del contrato versionado
(`postman/specs/qatu-ecommerce.yaml`). Fuente para que el frontend construya en paralelo.

## General (cualquier rol / sin sesión)

| Vista del mock | Endpoint(s) | Rol |
|---|---|---|
| Login | `POST /auth/login` | público |
| Register | `POST /auth/register` | público |
| LOG OUT | `POST /auth/logout` | autenticado |
| Profile / Perfil | `GET /auth/me` | autenticado |
| Products view (filtros, búsqueda) | `GET /products?category&q&sort&page&limit` | público |
| Menu "categoria" | `GET /categories` | público |
| Product details ("mas info") | `GET /products/{productId}` | público |
| Notificaciones view | `GET /notifications` · `PATCH /notifications/{id}/read` | autenticado |
| Chat view | `POST /chats` · `GET /chats` · `GET/POST /chats/{id}/messages` | autenticado |

## Comprador (buyer)

| Vista del mock | Endpoint(s) |
|---|---|
| Dashboard comprador | `GET /dashboard/stats` |
| Carrito ("car view", "seleccionar") | `GET /cart` · `POST /cart/items` · `PATCH/DELETE /cart/items/{itemId}` |
| Details buy + Purchase success | `GET /purchases/{purchaseId}` · `POST /cart/checkout` |
| Historial de compras ("my bougths") | `GET /purchases` |
| Seller request | `POST /seller-requests` · `GET /seller-requests/me` |

## Vendedor (seller)

| Vista del mock | Endpoint(s) |
|---|---|
| Dashboard vendedor | `GET /dashboard/stats` |
| "mis productos" / My product list | `GET /sellers/me/products` |
| Create product | `POST /products` |
| product id / editar (update / cancelar) | `PATCH /products/{productId}` |
| Delete product | `DELETE /products/{productId}` |
| Historial de ventas | `GET /sales` |

## Admin

| Vista del mock | Endpoint(s) |
|---|---|
| Dashboard admin (tarjetas COMPRADOR/VENDEDORES/PRODUCTOS/CLIENTES) | `GET /dashboard/stats` |
| SELLER REQUEST (tabla NAME/DATE/STATUS/ACTION) | `GET /seller-requests` · `PATCH /seller-requests/{requestId}` (`action: approve|deny`) |
| MANAGE USER (USERS/CLIENTES) | `GET /users` · `GET /users/{userId}` · `PATCH /users/{userId}` |

## Probar contra el mock local

```bash
# 1. Arrancar el mock (puerto 4500)
postman mock run postman/mocks/qatu-ecommerce/config.yaml

# 2. Login para obtener token (se guarda en la colección automáticamente)
POST /auth/login {"email": "ana@qatu.example.com", "password": "secreto123"}

# 3. Escenarios de error (contratos de estados que el frontend debe manejar)
#    Header: x-mock-response-code: 401 | 403 | 404 | 409 ...
```

## Estados de error que el frontend debe manejar

| Código | Cuándo |
|---|---|
| 400 | datos inválidos (register, carrito sin stock, campos faltantes) |
| 401 | token faltante o inválido (cualquier endpoint protegido) |
| 403 | rol insuficiente (seller accede a admin, buyer intenta CRUD de productos) |
| 404 | recurso inexistente (producto, compra, solicitud, notificación) |
| 409 | email ya registrado (register), solicitud pendiente ya existente |
