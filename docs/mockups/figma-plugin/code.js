// Qatu Mockups — Figma plugin
// Crea la pagina "Mockups Qatu" con las 16 pantallas del contrato FE-US-02.
// Texto y formas 100% editables. Re-ejecutable: borra su pagina previa y regenera.

const C = {
  primary: "#333333", primaryDark: "#1A1A1A", secondary: "#4A4A4A",
  accent: "#9E9E9E", bg: "#FFFFFF", surface: "#FFFFFF", ink: "#1F1F1F",
  muted: "#757575", border: "#D9D9D9", danger: "#5A5A5A", dangerBg: "#E8E8E8",
  ok: "#4A4A4A", okBg: "#EFEFEF", warnBg: "#ECECEC", warnInk: "#333333",
  buyerBg: "#F2F2F2", sellerBg: "#EDEDED", rowBg: "#F5F5F5", inputBg: "#FAFAFA"
};

function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}
const solid = (h) => ({ type: "SOLID", color: hex(h) });

let BODY, BODY_M, BODY_SB, BODY_B, DISP, DISP_B;

function R(p, x, y, w, h, fill, rx, stroke) {
  const n = figma.createRectangle();
  n.x = x; n.y = y; n.resize(w, h);
  n.fills = fill ? [solid(fill)] : [];
  if (rx) n.cornerRadius = rx;
  if (stroke) { n.strokes = [solid(stroke)]; n.strokeWeight = 1; }
  p.appendChild(n);
  return n;
}

function T(p, x, y, s, o) {
  o = o || {};
  const t = figma.createText();
  t.fontName = o.font || BODY;
  t.fontSize = o.size || 14;
  t.characters = s;
  t.fills = [solid(o.color || C.ink)];
  if (o.ls) t.letterSpacing = { value: o.ls, unit: "PIXELS" };
  if (o.w) {
    t.textAutoResize = "HEIGHT";
    t.resize(o.w, Math.max(18, (o.size || 14) + 6));
    t.textAlignHorizontal = o.align || "LEFT";
  }
  t.x = x; t.y = y;
  p.appendChild(t);
  return t;
}

function chip(p, x, y, label, bg, ink, w) {
  w = w || Math.max(76, label.length * 8 + 28);
  R(p, x, y, w, 28, bg, 14);
  T(p, x, y + 6, label, { font: BODY_SB, size: 12, color: ink, w: w, align: "CENTER" });
}

function btn(p, x, y, w, label, kind) {
  const map = {
    primary: [C.primary, "#FFFFFF", null],
    dark: [C.secondary, "#FFFFFF", null],
    ghost: [null, C.ink, C.border],
    danger: [C.dangerBg, C.danger, null]
  };
  const [bg, fg, st] = map[kind || "primary"];
  R(p, x, y, w, 44, bg, 8, st);
  T(p, x, y + 12, label, { font: BODY_SB, size: 13, color: fg, w: w, align: "CENTER" });
}

function topbar(p, role, rightText) {
  R(p, 0, 0, 1280, 64, C.surface);
  R(p, 0, 64, 1280, 1, C.border);
  T(p, 40, 15, "QATU", { font: DISP_B, size: 24, color: C.primary });
  T(p, 40 + 74, 15, ".", { font: DISP_B, size: 24, color: C.secondary });
  if (rightText) T(p, 900, 24, rightText, { size: 13, color: C.muted });
  if (role === "buyer") chip(p, 1152, 18, "buyer", C.buyerBg, C.primaryDark, 88);
  if (role === "seller") chip(p, 1146, 18, "seller", C.sellerBg, C.secondary, 94);
  if (role === "admin") chip(p, 1146, 18, "admin", C.warnBg, C.warnInk, 94);
  if (role === "public") { R(p, 1130, 18, 110, 28, null, 14, C.border); T(p, 1130, 24, "Ingresar", { size: 13, w: 110, align: "CENTER" }); }
}

function caption(p, s) { T(p, 40, 92, s, { font: DISP, size: 15, color: C.muted }); }
function footer(p, s) { T(p, 640, 760, s, { size: 12, color: C.muted, w: 1200, align: "CENTER" }); }
function note(p, s) { T(p, 40, 700, s, { size: 13, color: C.muted, w: 1200 }); }

function statCard(p, x, y, w, n, label) {
  R(p, x, y, w, 150, C.surface, 10, C.border);
  T(p, x, y + 48, n, { font: DISP_B, size: 40, color: C.secondary, w: w, align: "CENTER" });
  T(p, x, y + 100, label, { size: 13, color: C.muted, ls: 1, w: w, align: "CENTER" });
}

function listRow(p, x, y, w, left, rightHtml, opts) {
  opts = opts || {};
  R(p, x, y, w, 72, opts.bg || C.surface, 10, opts.plain ? null : C.border);
  T(p, x + 24, y + 26, left, { size: 15 });
  if (rightHtml) rightHtml(x, y);
}

function productCard(p, x, y, w, emoji, name, desc, seller, price) {
  R(p, x, y, w, 400, C.surface, 10, C.border);
  R(p, x, y, w, 170, C.buyerBg, 10);
  T(p, x, y + 50, emoji, { size: 64, w: w, align: "CENTER" });
  T(p, x + 24, y + 200, name, { font: BODY_SB, size: 16 });
  T(p, x + 24, y + 226, desc, { size: 13, color: C.muted });
  T(p, x + 24, y + 252, seller, { size: 12, color: C.muted });
  T(p, x + 24, y + 330, price, { font: BODY_B, size: 18, color: C.primaryDark });
  btn(p, x + w - 140, y + 305, 116, "Seleccionar", "primary");
}

function tableHeader(p, y, cols) {
  R(p, 40, y, 1200, 46, C.rowBg, 8);
  cols.forEach((c) => T(p, c[0], y + 15, c[1], { font: BODY_SB, size: 12, color: C.muted, ls: 1 }));
}

function sidebar(p, active) {
  R(p, 0, 150, 230, 560, C.surface);
  R(p, 230, 150, 1, 560, C.border);
  const items = ["Dashboard", "Seller request", "Manage user", "Log out"];
  items.forEach((it, i) => {
    const y = 176 + i * 50;
    if (it === active) {
      R(p, 0, y, 230, 44, C.rowBg);
      R(p, 0, y, 4, 44, C.primary);
    }
    T(p, 28, y + 12, it, { font: it === active ? BODY_SB : BODY, size: 14, color: it === "Log out" ? C.muted : C.ink });
  });
}

// ─────────────────────────── PANTALLAS ───────────────────────────

function s01(p) {
  topbar(p, null);
  caption(p, "Mockup 01/16 · Login · POST /auth/login");
  R(p, 430, 150, 420, 500, C.surface, 12, C.border);
  T(p, 470, 190, "Bienvenido de vuelta", { font: DISP_B, size: 26 });
  T(p, 470, 224, "Iniciá sesión para comprar, vender o gestionar.", { size: 14, color: C.muted });
  T(p, 470, 286, "Usuario o email", { font: BODY_SB, size: 13, color: C.muted });
  R(p, 470, 302, 340, 44, C.inputBg, 8, C.border);
  T(p, 486, 314, "ana@qatu.example.com", { size: 14, color: C.muted });
  T(p, 470, 376, "Contraseña", { font: BODY_SB, size: 13, color: C.muted });
  R(p, 470, 392, 340, 44, C.inputBg, 8, C.border);
  T(p, 486, 404, "••••••••", { size: 14, color: C.muted });
  btn(p, 470, 470, 340, "Ingresar", "primary");
  T(p, 470, 560, "¿No tenés cuenta? ", { size: 13, color: C.muted });
  T(p, 470 + 128, 560, "Registrate", { font: BODY_SB, size: 13, color: C.primary });
  footer(p, "Qatu · Mockups FE-US-02 · Tokens: #333333 · #4A4A4A · #9E9E9E · #FFFFFF");
}

function s02(p) {
  topbar(p, null);
  caption(p, "Mockup 02/16 · Registro · POST /auth/register");
  R(p, 430, 140, 420, 560, C.surface, 12, C.border);
  T(p, 470, 176, "Creá tu cuenta", { font: DISP_B, size: 26 });
  T(p, 470, 210, "Empezá comprando; después podés ser vendedor.", { size: 14, color: C.muted });
  const fields = [["Nombre", "Ana Quispe", 268], ["Email", "ana@qatu.example.com", 356], ["Contraseña", "••••••••", 444]];
  fields.forEach(([l, v, y]) => {
    T(p, 470, y, l, { font: BODY_SB, size: 13, color: C.muted });
    R(p, 470, y + 16, 340, 44, C.inputBg, 8, C.border);
    T(p, 486, y + 28, v, { size: 14, color: C.muted });
  });
  btn(p, 470, 536, 340, "Crear cuenta", "primary");
  T(p, 470, 630, "¿Ya tenés cuenta? ", { size: 13, color: C.muted });
  T(p, 470 + 132, 630, "Iniciá sesión", { font: BODY_SB, size: 13, color: C.primary });
  footer(p, "Qatu · Mockups FE-US-02 · El registro crea rol buyer por defecto");
}

function s03(p) {
  topbar(p, "public");
  caption(p, "Mockup 03/16 · Productos (público) · GET /products · GET /categories");
  R(p, 40, 130, 640, 46, C.inputBg, 8, C.border);
  T(p, 58, 142, "🔍 Buscar productos…", { size: 14, color: C.muted });
  R(p, 700, 130, 200, 46, C.inputBg, 8, C.border);
  T(p, 718, 142, "Categoría: todas ▾", { size: 13, color: C.muted });
  R(p, 920, 130, 200, 46, C.inputBg, 8, C.border);
  T(p, 938, 142, "Ordenar: destacados ▾", { size: 13, color: C.muted });
  productCard(p, 40, 210, 380, "🏺", "Chapa ornamentada", "Grabado a mano en metal", "por Taller Wayra", "S/ 120");
  productCard(p, 450, 210, 380, "🧶", "Chal de alpaca", "Tejido en telar tradicional", "por Colectivo Chaska", "S/ 210");
  productCard(p, 860, 210, 380, "🦙", "Muñeco de lana", "Figura andina tejida a mano", "por Doña Julia", "S/ 45");
  note(p, "Sin sesión se ve el catálogo completo; \"Seleccionar\" pide login (401).");
  footer(p, "Qatu · Mockups FE-US-02 · Card = foto · nombre · descripción · vendedor · precio");
}

function s04(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 04/16 · Detalle de producto · GET /products/{productId}");
  R(p, 40, 150, 1200, 500, C.surface, 12, C.border);
  R(p, 80, 200, 420, 330, C.buyerBg, 10);
  T(p, 80, 300, "🏺", { size: 96, w: 420, align: "CENTER" });
  T(p, 560, 195, "Chapa ornamentada", { font: DISP_B, size: 30 });
  T(p, 560, 232, "Taller Wayra · Categoría: Metal · Stock: 8", { size: 14, color: C.muted });
  T(p, 560, 278, "Grabado a mano en metal con motivos andinos.", { size: 14 });
  T(p, 560, 302, "Pieza única, cada trazo es elaborado por artesanos de la comunidad.", { size: 14 });
  T(p, 560, 380, "S/ 120", { font: DISP_B, size: 32, color: C.primaryDark });
  btn(p, 720, 368, 150, "Seleccionar", "primary");
  btn(p, 890, 368, 120, "← Volver", "ghost");
  note(p, "El botón \"mas info\" del mock abre esta vista; \"Seleccionar\" agrega al carrito (POST /cart/items).");
  footer(p, "Qatu · Mockups FE-US-02");
}

function s05(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 05/16 · Carrito · GET /cart · POST /cart/items");
  T(p, 40, 150, "Tu carrito ", { font: DISP_B, size: 24 });
  T(p, 190, 158, "(2 productos)", { size: 14, color: C.muted });
  listRow(p, 40, 190, 1200, "🏺 Chapa ornamentada × 1", (x, y) => {
    T(p, x + 960, y + 26, "S/ 120", { font: BODY_B, size: 15 });
    T(p, x + 1090, y + 26, "quitar", { size: 13, color: C.muted });
  });
  listRow(p, 40, 278, 1200, "🧶 Chal de alpaca × 2", (x, y) => {
    T(p, x + 960, y + 26, "S/ 420", { font: BODY_B, size: 15 });
    T(p, x + 1090, y + 26, "quitar", { size: 13, color: C.muted });
  });
  listRow(p, 40, 366, 1200, "Subtotal", (x, y) => {
    T(p, x + 940, y + 22, "S/ 540", { font: BODY_B, size: 18, color: C.primaryDark });
  }, { bg: C.rowBg });
  btn(p, 880, 470, 170, "Seguir comprando", "ghost");
  btn(p, 1070, 470, 170, "Checkout →", "primary");
  note(p, "PATCH /cart/items/{itemId} cambia cantidad; DELETE lo elimina. Stock agotado → 409.");
  footer(p, "Qatu · Mockups FE-US-02");
}

function s06(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 06/16 · Compra exitosa · POST /cart/checkout");
  R(p, 390, 200, 500, 400, C.surface, 12, C.border);
  T(p, 390, 250, "✅", { size: 72, w: 500, align: "CENTER" });
  T(p, 390, 340, "¡Compra realizada!", { font: DISP_B, size: 26, w: 500, align: "CENTER" });
  T(p, 420, 384, "Compra #1042 · S/ 540 · Los vendedores fueron notificados.", { size: 14, color: C.muted, w: 440, align: "CENTER" });
  btn(p, 470, 430, 190, "Ver mis compras", "dark");
  btn(p, 680, 430, 190, "Volver al catálogo", "ghost");
  T(p, 420, 520, "Crea la compra, vacía el carrito y genera una notificación para el vendedor.", { size: 13, color: C.muted, w: 440, align: "CENTER" });
  footer(p, "Qatu · Mockups FE-US-02");
}

function s07(p) {
  topbar(p, "buyer", "🔔 3   💬 1   Ana Q.");
  caption(p, "Mockup 07/16 · Dashboard comprador · GET /dashboard/stats");
  statCard(p, 40, 160, 380, "12", "COMPRAS");
  statCard(p, 450, 160, 380, "S/ 3.4k", "GASTADO");
  statCard(p, 860, 160, 380, "2", "EN CURSO");
  btn(p, 40, 360, 170, "Ir a comprar", "primary");
  btn(p, 230, 360, 170, "Mis compras", "ghost");
  btn(p, 420, 360, 170, "Carrito", "ghost");
  btn(p, 610, 360, 170, "Perfil", "ghost");
  btn(p, 800, 360, 260, "Quiero ser vendedor →", "dark");
  R(p, 40, 470, 1200, 110, C.rowBg, 10);
  T(p, 64, 492, "📦 2 compras en curso", { font: BODY_SB, size: 14 });
  T(p, 64, 520, "Compra #1042 despachada por Taller Wayra · #1018 confirmada por Colectivo Chaska", { size: 13, color: C.muted });
  note(p, "El acceso \"Quiero ser vendedor\" crea un Seller Request con estado PENDING (POST /seller-requests).");
  footer(p, "Qatu · Mockups FE-US-02 · Login redirige por rol a este dashboard");
}

function s08(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 08/16 · Historial de compras · GET /purchases");
  T(p, 40, 150, "Mis compras", { font: DISP_B, size: 24 });
  const rows = [
    ["#1042 · 14 oct 2026 · 3 productos", "S/ 540", ["completada", C.okBg, C.ok]],
    ["#1031 · 02 oct 2026 · 1 producto", "S/ 45", ["completada", C.okBg, C.ok]],
    ["#1018 · 21 sep 2026 · 2 productos", "S/ 330", ["en curso", C.warnBg, C.warnInk]]
  ];
  rows.forEach((r, i) => {
    const y = 195 + i * 88;
    listRow(p, 40, y, 1200, r[0], (x, yy) => {
      T(p, x + 880, yy + 26, r[1], { font: BODY_B, size: 15 });
      chip(p, x + 1030, yy + 22, r[2][0], r[2][1], r[2][2], 110);
    });
  });
  note(p, "Clic en una fila abre el detalle: GET /purchases/{purchaseId} (productos, totales, estado, vendedores).");
  footer(p, "Qatu · Mockups FE-US-02");
}

function s09(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 09/16 · Solicitud de vendedor · POST /seller-requests");
  R(p, 390, 190, 500, 420, C.surface, 12, C.border);
  T(p, 390, 240, "🧾", { size: 64, w: 500, align: "CENTER" });
  T(p, 390, 325, "Solicitud enviada", { font: DISP_B, size: 26, w: 500, align: "CENTER" });
  T(p, 420, 370, "Un administrador va a revisar tu solicitud.", { size: 14, color: C.muted, w: 440, align: "CENTER" });
  T(p, 420, 394, "Te vamos a notificar cuando haya una respuesta.", { size: 14, color: C.muted, w: 440, align: "CENTER" });
  chip(p, 575, 425, "PENDIENTE", C.warnBg, C.warnInk, 130);
  btn(p, 545, 490, 190, "Cancelar solicitud", "ghost");
  T(p, 340, 660, "APPROVED → el rol pasa a seller y se notifica. DENIED → puede reintentar.", { size: 13, color: C.muted, w: 600, align: "CENTER" });
  footer(p, "Qatu · Mockups FE-US-02 · GET /seller-requests/me muestra el estado");
}

function s10(p) {
  topbar(p, "seller", "🔔 1   💬 4   Carlos M.");
  caption(p, "Mockup 10/16 · Dashboard vendedor · GET /dashboard/stats");
  statCard(p, 40, 160, 380, "37", "VENTAS");
  statCard(p, 450, 160, 380, "S/ 8.2k", "INGRESOS");
  statCard(p, 860, 160, 380, "14", "PRODUCTOS");
  btn(p, 40, 360, 190, "Mis productos", "primary");
  btn(p, 250, 360, 210, "Historial de ventas", "ghost");
  btn(p, 480, 360, 180, "Crear producto", "ghost");
  btn(p, 680, 360, 140, "Perfil", "ghost");
  R(p, 40, 470, 1200, 110, C.rowBg, 10);
  T(p, 64, 492, "💬 4 mensajes sin leer", { font: BODY_SB, size: 14 });
  T(p, 64, 520, "Ana Q. preguntó por la chapa ornamentada · Colectivo Chaska por el chal de alpaca", { size: 13, color: C.muted });
  note(p, "\"Mis productos\" lista solo productos propios: GET /sellers/me/products.");
  footer(p, "Qatu · Mockups FE-US-02 · Solo rol seller ve este dashboard");
}

function s11(p) {
  topbar(p, "seller");
  caption(p, "Mockup 11/16 · Mis productos · GET /sellers/me/products");
  T(p, 40, 150, "Mis productos", { font: DISP_B, size: 24 });
  btn(p, 1050, 145, 190, "+ Crear producto", "primary");
  const rows = [
    ["🏺 Chapa ornamentada · stock 8", "S/ 120", false],
    ["🧶 Chal de alpaca · stock 3", "S/ 210", false],
    ["🔔 Campanilla de bronce · stock 0 (agotado)", "S/ 60", true]
  ];
  rows.forEach((r, i) => {
    const y = 215 + i * 88;
    listRow(p, 40, y, 1200, r[0], (x, yy) => {
      T(p, x + 700, yy + 26, r[1], { font: BODY_B, size: 15 });
      btn(p, x + 860, yy + 17, 90, "Editar", "ghost");
      btn(p, x + 970, yy + 17, 100, "Eliminar", "danger");
    });
  });
  R(p, 40, 500, 1200, 120, C.rowBg, 10);
  T(p, 64, 520, "Formulario producto (crear / editar)", { font: BODY_SB, size: 14 });
  T(p, 64, 548, "nombre · descripción · precio · stock · categoría · foto  →  botones Update / Cancelar", { size: 13, color: C.muted });
  T(p, 64, 574, "Eliminar pide confirmación antes de DELETE /products/{productId}.", { size: 13, color: C.muted });
  footer(p, "Qatu · Mockups FE-US-02 · POST/PATCH solo sobre productos propios (403 si no)");
}

function s12(p) {
  topbar(p, "seller");
  caption(p, "Mockup 12/16 · Historial de ventas · GET /sales");
  T(p, 40, 150, "Historial de ventas", { font: DISP_B, size: 24 });
  tableHeader(p, 190, [[64, "VENTA"], [200, "FECHA"], [360, "COMPRADOR"], [580, "PRODUCTO"], [850, "TOTAL"], [1020, "ESTADO"]]);
  const rows = [
    ["#2201", "14 oct 2026", "Ana Quispe", "Chapa ornamentada", "S/ 120", ["completada", C.okBg, C.ok]],
    ["#2198", "13 oct 2026", "María Flores", "Chal de alpaca × 2", "S/ 420", ["en curso", C.warnBg, C.warnInk]]
  ];
  rows.forEach((r, i) => {
    const y = 265 + i * 62;
    T(p, 64, y, r[0], { font: BODY_B, size: 14 });
    T(p, 200, y, r[1], { size: 14 });
    T(p, 360, y, r[2], { size: 14 });
    T(p, 580, y, r[3], { size: 14 });
    T(p, 850, y, r[4], { font: BODY_B, size: 14 });
    chip(p, 1020, y - 5, r[5][0], r[5][1], r[5][2], 110);
    R(p, 40, y + 40, 1200, 1, C.border);
  });
  note(p, "Paginado por ?page&limit sobre {data, meta}. El vendedor solo ve ventas de sus productos.");
  footer(p, "Qatu · Mockups FE-US-02");
}

function s13(p) {
  topbar(p, null);
  caption(p, "Mockup 13/16 · Admin — Solicitudes de vendedor · GET /seller-requests");
  sidebar(p, "Seller request");
  T(p, 262, 160, "Solicitudes de vendedor", { font: DISP_B, size: 22 });
  chip(p, 1146, 158, "admin", C.warnBg, C.warnInk, 94);
  tableHeader(p, 215, [[286, "NAME"], [520, "DATE REQUEST"], [750, "STATUS"], [920, "ACTION"]]);
  const rows = [
    ["Ana Quispe", "12 oct 2026", true],
    ["Luis Mamani", "11 oct 2026", true],
    ["Rosa Ccahuana", "09 oct 2026", false]
  ];
  rows.forEach((r, i) => {
    const y = 290 + i * 75;
    T(p, 286, y + 10, r[0], { size: 14 });
    T(p, 520, y + 10, r[1], { size: 14 });
    if (r[2]) {
      chip(p, 750, y + 5, "PENDING", C.warnBg, C.warnInk, 110);
      btn(p, 920, y, 100, "Aprobar", "primary");
      btn(p, 1035, y, 100, "Rechazar", "danger");
    } else {
      chip(p, 750, y + 5, "APPROVED", C.okBg, C.ok, 110);
      T(p, 920, y + 10, "—", { color: C.muted });
    }
    R(p, 262, y + 55, 978, 1, C.border);
  });
  T(p, 262, 560, "Aprobar: PATCH /seller-requests/{requestId} {\"action\":\"approve\"} → APPROVED + notificación.", { size: 13, color: C.muted });
  T(p, 262, 586, "Rechazar: action \"deny\" → DENIED + notificación. La fila queda solo lectura al decidirse.", { size: 13, color: C.muted });
  footer(p, "Qatu · Mockups FE-US-02 · Sidebar admin: DASHBOARD · SELLER REQUEST · MANAGE USER · LOG OUT");
}

function s14(p) {
  topbar(p, null);
  caption(p, "Mockup 14/16 · Admin — Manage users · GET /users");
  sidebar(p, "Manage user");
  T(p, 262, 160, "Usuarios", { font: DISP_B, size: 22 });
  chip(p, 1146, 158, "admin", C.warnBg, C.warnInk, 94);
  tableHeader(p, 215, [[286, "NOMBRE"], [470, "EMAIL"], [700, "ROL"], [830, "ACCIÓN"]]);
  const rows = [
    ["Ana Quispe", "ana@qatu.example.com", ["buyer", C.buyerBg, C.primaryDark, 80], true],
    ["Carlos Medina", "carlos@qatu.example.com", ["seller", C.sellerBg, C.secondary, 86], true],
    ["Mónica Escobar", "monica@qatu.example.com", ["admin", C.warnBg, C.warnInk, 84], false]
  ];
  rows.forEach((r, i) => {
    const y = 290 + i * 75;
    T(p, 286, y + 10, r[0], { size: 14 });
    T(p, 470, y + 10, r[1], { size: 14, color: C.muted });
    chip(p, 700, y + 5, r[2][0], r[2][1], r[2][2], r[2][3]);
    if (r[3]) {
      btn(p, 830, y, 120, "Cambiar rol", "ghost");
      btn(p, 965, y, 110, "Suspender", "danger");
    } else {
      T(p, 830, y + 10, "—", { color: C.muted });
    }
    R(p, 262, y + 55, 978, 1, C.border);
  });
  T(p, 262, 560, "PATCH /users/{userId} {\"role\":\"seller\"} cambia el rol (ej: aprobar vendedor manualmente).", { size: 13, color: C.muted });
  T(p, 262, 586, "GET /users/{userId} abre el detalle del usuario. Un admin no se puede suspender a sí mismo.", { size: 13, color: C.muted });
  footer(p, "Qatu · Mockups FE-US-02");
}

function s15(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 15/16 · Notificaciones · GET /notifications · PATCH /notifications/{id}/read");
  T(p, 40, 175, "Notificaciones", { font: DISP_B, size: 24 });
  chip(p, 270, 152, "3 nuevas", C.sellerBg, C.primary, 96);
  const rows = [
    ["SOLICITUD", "Tu solicitud de vendedor fue aprobada", "Ya podés publicar productos", "14 oct 2026", true],
    ["COMPRA", "Tu compra #1042 fue confirmada", "Taller Wayra despachó tu pedido", "14 oct 2026", true],
    ["CHAT", "Nuevo mensaje en el chat", "Carlos M. te respondió sobre Chal de alpaca", "13 oct 2026", true],
    ["STOCK", "Chal de alpaca volvió a tener stock", "Stock disponible nuevamente", "10 oct 2026", false]
  ];
  rows.forEach((r, i) => {
    const y = 232 + i * 106;
    R(p, 40, y, 1200, 92, C.border);
    R(p, 41, y + 1, 1198, 90, r[4] ? "#FFFFFF" : C.rowBg);
    R(p, 41, y + 1, 4, 90, r[4] ? C.primary : C.border);
    chip(p, 64, y + 34, r[0], r[4] ? C.sellerBg : C.border, r[4] ? C.primary : C.secondary, 92);
    T(p, 176, y + 42, r[1], { font: r[4] ? BODY_SB : BODY, size: 15, color: r[4] ? C.ink : C.muted });
    T(p, 176, y + 66, r[2], { size: 13, color: C.muted });
    T(p, 1016, y + 42, r[3], { size: 12, color: C.muted, w: 200, align: "RIGHT" });
    T(p, 1016, y + 66, r[4] ? "Marcar como leída" : "leída", { size: 12, color: r[4] ? C.primary : C.muted, font: r[4] ? BODY_SB : BODY, w: 200, align: "RIGHT" });
  });
  note(p, "Barra oscura = sin leer; PATCH /notifications/{id}/read la marca como leída.");
  footer(p, "Qatu · Mockups FE-US-02 · Tipos: compra · seller-request · mensaje · stock");
}

function s16(p) {
  topbar(p, "buyer");
  caption(p, "Mockup 16/16 · Chat · POST /chats · GET/POST /chats/{id}/messages");
  R(p, 140, 150, 1000, 540, C.surface, 12, C.border);
  T(p, 140, 178, "Chat con Taller Wayra · 🏺 Chapa ornamentada", { size: 14, color: C.muted, w: 1000, align: "CENTER" });
  const bubbles = [
    ["¡Hola! ¿La chapa tiene garantía?", false, 220, 380],
    ["¡Hola Ana! Sí, garantía de 6 meses 😊", true, 720, 390],
    ["Perfecto, la compro. ¿Envían a Lima?", false, 220, 330],
    ["Sí, despachamos a todo el país.", true, 760, 350]
  ];
  bubbles.forEach((b, i) => {
    const y = 220 + i * 74;
    R(p, b[2], y, b[3], 52, b[1] ? C.secondary : C.rowBg, 14);
    T(p, b[2] + 20, y + 15, b[0], { size: 14, color: b[1] ? "#FFFFFF" : C.ink });
  });
  R(p, 180, 540, 760, 48, C.inputBg, 10, C.border);
  T(p, 200, 552, "Escribí un mensaje…", { size: 14, color: C.muted });
  btn(p, 960, 540, 140, "Enviar", "primary");
  note(p, "POST /chats crea un chat desde un producto (buyer ↔ vendedor). GET /chats lista tus chats; GET /chats/{id}/messages trae el historial paginado.");
  footer(p, "Qatu · Mockups FE-US-02");
}

// ─────────────────────────── EJECUCIÓN ───────────────────────────

async function main() {
  BODY = { family: "Inter", style: "Regular" };
  BODY_M = { family: "Inter", style: "Medium" };
  BODY_SB = { family: "Inter", style: "Semi Bold" };
  BODY_B = { family: "Inter", style: "Bold" };
  await figma.loadFontAsync(BODY);
  await figma.loadFontAsync(BODY_M);
  await figma.loadFontAsync(BODY_SB);
  await figma.loadFontAsync(BODY_B);

  DISP = { family: "Georgia", style: "Regular" };
  DISP_B = { family: "Georgia", style: "Bold" };
  try {
    await figma.loadFontAsync(DISP);
    await figma.loadFontAsync(DISP_B);
  } catch (e) {
    DISP = { family: "Playfair Display", style: "Regular" };
    DISP_B = { family: "Playfair Display", style: "Bold" };
    await figma.loadFontAsync(DISP);
    await figma.loadFontAsync(DISP_B);
  }

  let page = figma.root.children.find(function (pg) { return pg.name === "Mockups Qatu"; });
  if (!page) { page = figma.createPage(); page.name = "Mockups Qatu"; }
  figma.currentPage = page;
  page.children.slice().forEach(function (n) { n.remove(); });

  const screens = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16];
  const names = [
    "01 Login", "02 Registro", "03 Productos", "04 Detalle de producto",
    "05 Carrito", "06 Compra exitosa", "07 Dashboard comprador", "08 Historial de compras",
    "09 Solicitud de vendedor", "10 Dashboard vendedor", "11 Mis productos", "12 Historial de ventas",
    "13 Admin - Solicitudes", "14 Admin - Manage users", "15 Notificaciones", "16 Chat"
  ];

  for (let i = 0; i < screens.length; i++) {
    const f = figma.createFrame();
    f.name = names[i];
    f.resize(1280, 800);
    f.x = (i % 4) * 1380;
    f.y = Math.floor(i / 4) * 940;
    f.fills = [solid(C.bg)];
    f.clipsContent = true;
    page.appendChild(f);
    screens[i](f);
  }

  figma.currentPage.selection = page.children.slice(0, 1);
  figma.viewport.scrollAndZoomIntoView(page.children);
  figma.closePlugin("✓ Qatu: 16 mockups creados en la página 'Mockups Qatu'");
}

main();
