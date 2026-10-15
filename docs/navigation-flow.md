# Qatu E-Commerce — Navigation Flow

Flujo de navegación del frontend derivado del mock del equipo (Excalidraw) y alineado
al contrato versionado en `postman/specs/qatu-ecommerce.yaml`.

Relación vista ↔ endpoint: [docs/screen-api-map.md](screen-api-map.md)

## Flujos por rol

### Flujo General (sin sesión)

```mermaid
flowchart TD
    Login[Login<br/>user/email + password]
    Register[Register<br/>name, email, password]
    Products[Products view<br/>filtros, búsqueda, categoría]
    ProductDetails[Product details<br/>botón "mas info"]

    Login -->|¿cuenta nueva?| Register
    Register -->|POST /auth/register OK| Login
    Login -->|POST /auth/login OK| Dashboard
    Products -->|click producto| ProductDetails
    ProductDetails -->|requiere sesión| Login
```

### Flujo Comprador (buyer)

```mermaid
flowchart TD
    Dashboard[Dashboard comprador]
    Products[Products view]
    Cart[Carrito<br/>"car view"]
    DetailsBuy[Details buy<br/>resumen de compra]
    Success[Purchase success]
    History[Historial de compras<br/>"my bougths"]
    Solicitud[Seller request<br/>estado PENDING]
    Login[Login]

    Dashboard --> Products
    Dashboard --> Cart
    Dashboard --> History
    Dashboard --> Notifications[Notificaciones]
    Dashboard --> Chat[Chat]
    Dashboard --> Profile[Perfil]
    Dashboard --> Solicitud
    Solicitud -->|espera aprobación de admin| Dashboard
    Products -->|"seleccionar" → POST /cart/items| Cart
    Cart -->|checkout| DetailsBuy
    DetailsBuy -->|confirmar → POST /cart/checkout| Success
    Success --> History
    History -->|detalle de compra| DetailsBuy
    Dashboard -->|LOG OUT| Login
```

### Flujo Vendedor (seller)

```mermaid
flowchart TD
    Dashboard[Dashboard vendedor]
    MyProducts["mis productos<br/>My product list"]
    Create[Create product]
    Edit["product id / editar<br/>update / cancelar"]
    Delete[Delete product]
    Sales[Historial de ventas]
    Login[Login]

    Dashboard --> MyProducts
    Dashboard --> Sales
    Dashboard --> Notifications[Notificaciones]
    Dashboard --> Chat[Chat]
    Dashboard --> Profile[Perfil]
    MyProducts -->|crear| Create
    Create -->|POST /products OK| MyProducts
    MyProducts -->|editar| Edit
    Edit -->|update → PATCH| MyProducts
    Edit -->|cancelar| MyProducts
    MyProducts -->|eliminar (confirmar)| Delete
    Delete -->|DELETE OK| MyProducts
    Dashboard -->|LOG OUT| Login
```

### Flujo Admin

```mermaid
flowchart TD
    Menu["Menú lateral<br/>OPTIONS · SELLER REQUEST · MANAGE USER · LOG OUT"]
    Dashboard[Dashboard admin<br/>201 COMPRADOR · 503 VENDEDORES · 10235 PRODUCTOS]
    SellerReq["Seller requests<br/>tabla: NAME · DATE REQUEST · STATUS · ACTION"]
    ManageUsers[Manage users<br/>CLIENTES · USERS · cambiar rol]
    Login[Login]

    Menu --> Dashboard
    Menu --> SellerReq
    Menu --> ManageUsers
    SellerReq -->|ACTION: approve → APPROVED| SellerReq
    SellerReq -->|ACTION: deny → DENIED| SellerReq
    SellerReq -->|notificación al buyer| Dashboard
    ManageUsers -->|rol buyer ↔ seller| ManageUsers
    Menu -->|LOG OUT| Login
```

## Estados de Seller Request

```mermaid
stateDiagram-v2
    [*] --> PENDING: buyer envía solicitud
    PENDING --> APPROVED: admin aprueba (ACTION approve)
    PENDING --> DENIED: admin rechaza (ACTION deny)
    DENIED --> [*]: buyer puede reintentar
    APPROVED --> [*]: buyer pasa a rol seller
```

## Reglas de navegación

1. **Sin sesión**: solo Login, Register, Products view y Product details (lectura).
2. **Login redirige por rol**: buyer → Dashboard comprador · seller → Dashboard vendedor · admin → Dashboard admin.
3. **Acciones de compra** ("seleccionar", "checkout") requieren rol `buyer`; si no hay sesión → Login.
4. **CRUD de productos** solo para rol `seller` y solo sobre productos propios.
5. **Seller request**: el buyer la crea desde su perfil; vive en `PENDING` hasta que el admin la decide; al aprobarse el rol pasa a `seller`.
6. **Panel admin** (SELLER REQUEST / MANAGE USER) solo rol `admin`.
7. **LOG OUT** siempre vuelve a Login (limpia el JWT).
