const allScreens = screenGroups.flatMap((group) => group.screens);
const url = new URL(location.href);
const route = (key, extra = "") => `bocetos.html?pantalla=${key}${extra}`;
const page = allScreens.find(([key]) => key === url.searchParams.get("pantalla"))?.[0] ?? "inicio";
const root = document.getElementById("app");
const bar = document.getElementById("app-header");
const image = "recursos/marca/imagotipo-horizontal-color.svg";
const storageKey = "toma-y-va-bocetos";
function readMock() {
  try { return JSON.parse(sessionStorage.getItem(storageKey)) ?? {}; } catch { return {}; }
}
const mock = readMock();
function saveMock() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(mock)); } catch { /* The current preview still works. */ }
}
const draftColonies = ["Barrio Norte", "Colonia del Parque", "Barrio del Mercado"];
const sampleFee = () => Number(mock.fee || 35).toLocaleString("es-MX", {style:"currency", currency:"MXN", maximumFractionDigits:2});
const sample = {id:"TV-204", from:"Barrio Norte", to:"Colonia del Parque", package:"Sobre con documentos", state:"transit"};
const historic = {id:"TV-198", from:"Barrio del Mercado", to:"Barrio Norte", package:"Caja pequeña", state:"delivered"};
const clientTabs = [["solicitud","Nuevo pedido"], ["pedidos","Mis pedidos"]];
const courierTabs = [["disponibles","Disponibles"], ["reparto","Mis pedidos"]];
const button = (text, key, className = "btn-primary", glyph = "", extra = "") => `<a class="btn ${className}" href="${route(key, extra)}">${glyph ? icon(glyph, 18) : ""}${text}</a>`;
const title = (text, subtitle = "") => `<div class="screen-heading"><h1>${text}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div>`;
const inlineLink = (text, key, glyph = "arrow-left") => `<a class="back-link" href="${route(key)}">${icon(glyph, 17)}${text}</a>`;
const message = (text, error = false) => `<p class="status-message${error ? " error" : ""}" role="${error ? "alert" : "status"}">${text}</p>`;
const placeholder = (caption, text, glyph) => `<div class="card placeholder">${glyph.startsWith("package") ? '<img src="recursos/marca/paquete-vacio.svg" width="83" alt="">' : icon(glyph,34)}<h2>${caption}</h2><p>${text}</p></div>`;
const field = (name, label, hint, type = "text", placeholderText = "", required = true) => `<label class="field" for="${name}"><span>${label}</span><input name="${name}" id="${name}" type="${type}" ${required ? "required" : ""} ${placeholderText ? `placeholder="${placeholderText}"` : ""} ${hint ? `aria-describedby="${name}-hint"` : ""}>${hint ? `<small id="${name}-hint">${hint}</small>` : ""}</label>`;
const chooseColony = (id) => `<label class="field" for="${id}"><span>Colonia o barrio</span><select id="${id}" name="${id}" required><option value="">Elige de la lista</option>${draftColonies.concat(mock.colonies || []).map((name) => `<option>${escapeHtml(name)}</option>`).join("")}</select><small id="${id}-error" class="field-error" hidden></small></label>`;
const money = () => `<div class="price-panel"><span>${icon("banknote", 22)}<span><b>Tarifa fija</b><small>Efectivo al repartidor al entregar</small></span></span><strong>${sampleFee()}</strong></div>`;
const trip = (order) => `<div class="trip"><div><small>Origen</small><strong>${escapeHtml(order.from)}</strong></div><span class="trip-arrow">${icon("arrow-right", 20)}</span><div><small>Destino</small><strong>${escapeHtml(order.to)}</strong></div></div>`;
const cardOrder = (order, action = "", cash = false) => `<article class="ticket order-card">
  <div class="ticket-head"><span class="folio">${icon("receipt-text",16)} ${escapeHtml(order.id)}</span>${badge(order.state)}</div>
  <div class="ticket-route"><div><small>Recoge en</small><strong>${escapeHtml(order.from)}</strong></div>${icon("arrow-right",22)}<div><small>Entrega en</small><strong>${escapeHtml(order.to)}</strong></div></div>
  <p class="ticket-description">${escapeHtml(order.package)}</p>
  <div class="ticket-foot">${cash ? `<div class="ticket-cash"><span>${icon("banknote",19)} Efectivo al entregar</span><strong>${sampleFee()}</strong></div>` : ""}${action}</div>
</article>`;
const statusHolder = '<div id="demo-status" tabindex="-1"></div>';

function header() {
  const courierPage = ["disponibles","reparto","aprobacion"].includes(page);
  const clientPage = ["solicitud","pedidos","detalle","notificaciones"].includes(page);
  const tabs = courierPage ? courierTabs : clientPage ? clientTabs : [];
  const badgeCount = mock.read ? 0 : 2;
  const signedIn = courierPage || clientPage || page === "admin";
  bar.innerHTML = `<div class="app-header-inner">
    <a href="${route("inicio")}" class="app-brand"><img src="${image}" width="132" alt="Toma y Va"></a>
    ${tabs.length ? `<nav aria-label="Pedidos" class="app-tabs">${tabs.map(([key, label]) => `<a href="${route(key)}" ${page === key ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav>` : ""}
    ${signedIn ? `<a class="bell-link" href="${route("notificaciones")}" aria-label="Notificaciones${badgeCount ? ", dos sin leer" : ""}">${icon("bell", 22)}${badgeCount ? `<span aria-hidden="true">${badgeCount}</span>` : ""}</a>` :
      `<a class="access-link" href="${route("entrar")}">Iniciar sesión</a>`}
  </div>`;
}

function landing() {
  return `<section class="app-landing">
    <div class="landing-content"><p class="location-line">${icon("house", 17)} Cabecera de Zongolica</p>
    <h1>Envía de mano<br class="wide-break"> en mano</h1>
    <p>Un repartidor local recoge tu paquete y lo entrega dentro de la cabecera de Zongolica. Pagas en efectivo al entregar.</p>
    <div class="button-row">${button("Quiero enviar", "registro", "btn-primary", "arrow-right", "&rol=cliente")}${button("Quiero ser repartidor", "registro", "btn-secondary", "", "&rol=repartidor")}</div></div>
    <div class="landing-art"><img src="recursos/fotos/pasa-de-manos-768.webp" width="768" height="512" alt="Un paquete de cinta coral pasa de mano en mano"></div>
    </section>
    <section class="how-it-works"><h2>Cómo funciona</h2>
    <ol class="steps">
      <li>${icon("clipboard-list", 24)}<div><h3>Registra tu pedido</h3><p>Elige las colonias y agrega las referencias.</p></div></li>
      <li>${icon("package-search", 24)}<div><h3>Recogemos el paquete</h3><p>Un repartidor acepta el pedido y va al origen.</p></div></li>
      <li>${icon("circle-check", 24)}<div><h3>Entregamos tu paquete</h3><p>Consulta el estado y paga en efectivo al entregar.</p></div></li>
    </ol></section>`;
}

function access(register) {
  const currentRole = url.searchParams.get("rol") === "repartidor" ? "repartidor" : "cliente";
  return `<div class="narrow">${title(register ? "Crea tu cuenta" : "Inicia sesión", register ? "Elige cómo usarás Toma y Va." : "Entra a tu cuenta de Toma y Va.")}
    <form class="card form-stack" id="access-form">
      <fieldset class="role-select"><legend>Tipo de cuenta</legend>
        <label><input type="radio" name="rol" value="cliente" ${currentRole === "cliente" ? "checked" : ""}>${icon("user-round", 18)} Cliente</label>
        <label><input type="radio" name="rol" value="repartidor" ${currentRole === "repartidor" ? "checked" : ""}>${icon("id-card", 18)} Repartidor</label>
      </fieldset>
      ${register ? field("name", "Nombre", "", "text", "Ej. Ana Cruz") : ""}
      ${field("email", "Correo electrónico", "", "email", "ejemplo@correo.test")}
      ${field("password", "Contraseña", "", "password", "Tu contraseña")}
      <button class="btn btn-primary" type="submit">${register ? "Crear cuenta" : "Entrar"}</button>
      <p class="form-foot">Esta es una vista de ejemplo. Usa datos de prueba.</p>
    </form>
    <p class="alternate-link">${register ? "¿Ya tienes cuenta?" : "¿Primera vez?"} <a href="${route(register ? "entrar" : "registro")}">${register ? "Inicia sesión" : "Crea una cuenta"}</a></p>
  </div>`;
}

function request() {
  return `${title("Nuevo pedido", "Completa los datos de recolección y entrega.")}
    <form id="request-form" class="request-form" novalidate>
      <div class="request-columns">
        <fieldset class="card address"><legend>Recolección</legend>${chooseColony("origen")}${field("origen-ref", "Referencias", "Cómo encontrar el punto de recolección.", "text", "Ej. Puerta junto a la tienda")}</fieldset>
        <fieldset class="card address"><legend>Entrega</legend>${chooseColony("destino")}${field("destino-ref", "Referencias", "Cómo encontrar el punto de entrega.", "text", "Ej. Casa frente al parque")}</fieldset>
      </div>
      <div class="card form-stack">
        <label class="field" for="package"><span>Descripción del paquete</span><textarea id="package" name="package" placeholder="Ej. Sobre con documentos" required></textarea></label>
        ${money()}
        ${statusHolder}
        <button class="btn btn-primary btn-large" type="submit">Confirmar pedido</button>
      </div>
    </form>`;
}

function customerOrders() {
  const view = url.searchParams.get("vista");
  const orders = view === "finalizados" ? [historic] : view === "vacia" ? [] : [mock.newOrder, sample, historic].filter(Boolean);
  return `${title("Mis pedidos", "Revisa la recolección y la entrega de tus paquetes.")}
    <div class="order-toolbar"><nav class="list-nav" aria-label="Filtro de pedidos"><a href="${route("pedidos")}" ${!view ? 'aria-current="page"' : ""}>Todos</a><a href="${route("pedidos","&vista=finalizados")}" ${view === "finalizados" ? 'aria-current="page"' : ""}>Finalizados</a></nav>${button("Nuevo pedido", "solicitud", "btn-primary", "plus")}</div>
    ${url.searchParams.get("nuevo") ? message("Registramos tu pedido. Te avisaremos aquí cuando un repartidor lo acepte.") : ""}
    ${orders.length ? `<div class="orders-grid">${orders.map((order) => cardOrder(mock.canceled?.includes(order.id) ? {...order,state:"canceled"} : order, button("Ver detalle","detalle","btn-secondary","", `&pedido=${order.id}`))).join("")}</div>` :
      `<div class="empty-wrap">${placeholder("Aún no tienes pedidos", "Registra un envío para empezar.", "package")}${button("Registrar un envío","solicitud")}</div>`}`;
}

function timeline(state) {
  const progress = ["pending","accepted","pickup","transit","delivered"];
  const hours = ["10:18","10:24","10:29","10:42","10:55"];
  const latest = progress.indexOf(state);
  return `<ol class="timeline">${progress.map((key,index) => {
    const item = design.estados[index];
    const reached = index <= latest;
    return `<li class="${reached ? "reached" : "upcoming"}" ${index === latest ? 'aria-current="step"' : ""}>
      <span class="step-icon">${icon(stateIcons[key], 19)}</span><div><strong>${item.texto}</strong><small>${reached ? item.sentido : "Por ocurrir"}</small></div><span class="timeline-time">${reached ? hours[index] : ""}</span>
    </li>`;
  }).join("")}</ol>`;
}

function orderDetail() {
  const id = url.searchParams.get("pedido");
  const selected = [mock.newOrder, historic, sample].find((item) => item?.id === id) || sample;
  const order = mock.canceled?.includes(selected.id) ? {...selected, state:"canceled"} : selected;
  const open = order.state !== "delivered" && order.state !== "canceled";
  return `${inlineLink("Mis pedidos", "pedidos")}${title(`Pedido ${escapeHtml(order.id)}`, "Detalle del envío")}
    <div class="detail-grid"><div class="card detail-card">${badge(order.state)}${trip(order)}<p>${escapeHtml(order.package)}</p>${money()}
      <div class="person"><span class="person-icon">${icon("id-card", 23)}</span><div><strong>Repartidor</strong><p>${order.state === "pending" ? "Por asignar" : "Alex Ríos · Repartidor aprobado"}</p></div></div>
      ${open ? `<button type="button" class="btn btn-danger" id="cancel-order">Cancelar pedido</button>
      <dialog id="cancel-dialog" aria-labelledby="cancel-title"><form method="dialog" class="form-stack">
        <h2 id="cancel-title">¿Cancelar el pedido?</h2><p>El pedido dejará de estar disponible para entrega.</p>
        <div class="button-row"><button class="btn btn-secondary" value="keep" autofocus>Conservar pedido</button><button class="btn btn-danger" value="cancel">Sí, cancelar</button></div>
      </form></dialog>` : ""}
      ${statusHolder}
    </div><section class="card"><h2>Historial del pedido</h2>${order.state === "canceled" ? message("Pedido cancelado.", true) : timeline(order.state)}</section></div>`;
}

function available() {
  const orders = [
    {id:"TV-205", from:"Barrio Norte", to:"Colonia del Parque", package:"Sobre con documentos", state:"pending"},
    {id:"TV-206", from:"Barrio del Mercado", to:"Barrio Norte", package:"Caja pequeña", state:"pending"}
  ].filter((order) => !(mock.hidden || []).includes(order.id) && mock.accepted?.id !== order.id);
  return `${title("Solicitudes disponibles", "La primera persona que acepta se queda con el pedido.")}
    ${statusHolder}
    <div class="orders-grid" id="available-cards">${orders.map((order) => cardOrder(order, `<div class="ticket-controls"><button class="btn btn-primary" type="button" data-accept="${order.id}">Aceptar</button><button class="btn btn-secondary" type="button" data-hide="${order.id}">Ocultar</button></div>`,true)).join("") || placeholder("Estás al día", "Los nuevos pedidos aparecerán aquí.", "package-search")}</div>`;
}

function courierOrders() {
  const courierOrder = mock.accepted || {...sample, state:"accepted"};
  const actionNames = {accepted:"Ir por el paquete", pickup:"Marcar como en camino", transit:"Confirmar entrega"};
  const next = actionNames[courierOrder.state];
  return `${title("Mis pedidos de reparto", "Actualiza el estado después de cada paso.")}
    <div class="detail-grid"><div class="card detail-card">${badge(courierOrder.state)}${trip(courierOrder)}
    <p>${escapeHtml(courierOrder.package)}</p>${money()}
    ${courierOrder.state === "transit" ? `<label class="cash-confirm"><input id="cash" type="checkbox"> Recibí el pago en efectivo</label>` : ""}
    ${next ? `<button id="advance" class="btn btn-primary btn-large" type="button" ${courierOrder.state === "transit" ? "disabled" : ""}>${next}</button>` : `<div class="delivery-stamp"><img src="recursos/marca/sello-entrega.svg" alt="" width="156">${message("Entrega confirmada. Registramos el pago en efectivo.")}</div>`}
    ${statusHolder}
    </div><section class="card"><h2>Historial del pedido</h2>${timeline(courierOrder.state)}</section></div>`;
}

function approval() {
  return `<div class="narrow">${title("Tu cuenta está en revisión")}
    <div class="card placeholder">${icon("shield-check", 42)}<h2>Esperando aprobación</h2><p>El administrador revisará tu registro. Te avisaremos en la campana de Toma y Va cuando puedas aceptar pedidos.</p>${button("Ver notificaciones","notificaciones","btn-secondary","bell")}</div>
  </div>`;
}

function notifications() {
  const tasks = [
    ["Tu paquete va en camino", "Pedido TV-204 · Hoy, 10:42", "arrow-right"],
    ["Un repartidor aceptó tu pedido", "Pedido TV-204 · Hoy, 10:24", "handshake"],
    ["Registramos tu pedido", "Pedido TV-204 · Hoy, 10:18", "clipboard-list"]
  ];
  return `<div class="narrow">${title("Notificaciones", "Consulta los avisos de tus pedidos.")}
    <div class="notifications-head"><p id="notice-count">${mock.read ? "Todo al día" : "2 avisos sin leer"}</p><button class="btn btn-secondary btn-compact" id="read-all" type="button" ${mock.read ? "disabled" : ""}>Marcar como leídas</button></div>
    <ul class="notice-list">${tasks.map(([caption, detail, glyph],index) => `<li><a href="${route("detalle")}"><span class="person-icon">${icon(glyph, 22)}</span><span><strong>${caption}</strong><small>${detail}</small></span>${index < 2 && !mock.read ? '<span class="notice-new">Nuevo</span>' : ""}</a></li>`).join("")}</ul>
    ${statusHolder}
  </div>`;
}

const adminTabs = [["resumen","Resumen","layout-dashboard"],["usuarios","Usuarios","users"],["pedidos","Pedidos","clipboard-list"],["pagos","Pagos","banknote"],["colonias","Colonias","house"],["tarifa","Tarifa","settings"],["reportes","Reportes","calendar-days"]];
const adminSection = adminTabs.find(([id]) => id === url.searchParams.get("seccion"))?.[0] ?? "resumen";
const dataTable = (name, headings, rows) => `<div class="table-wrap" tabindex="0" role="region" aria-label="${name}"><table class="admin-table"><caption class="sr-only">${name}</caption><thead><tr>${headings.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${rows.map((record) => `<tr>${record.map((cell, index) => index === 0 ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const adminLink = (section) => route("admin", `&seccion=${section}`);
const adminNav = () => `<nav class="admin-nav" aria-label="Administración">${adminTabs.map(([id, label, glyph]) => `<a href="${adminLink(id)}" ${adminSection === id ? 'aria-current="page"' : ""}>${icon(glyph, 19)}${label}</a>`).join("")}</nav>`;
const orderRows = [
  ["TV-204", "Barrio Norte", "Colonia del Parque", "transit"],
  ["TV-198", "Barrio del Mercado", "Barrio Norte", "delivered"],
  ["TV-193", "Colonia del Parque", "Barrio del Mercado", "canceled"],
  ["TV-205", "Barrio Norte", "Barrio del Mercado", "pending"]
];
function renderAdminOrders(filter) {
  return dataTable("Pedidos registrados",["Folio","Origen","Destino","Estado"],orderRows.filter((row) => !filter || row[3] === filter).map(([id, from, to, state]) => [id, from, to, badge(state)]));
}
function adminContent(section) {
  if (section === "usuarios") {
    return `<section class="card"><h2>Repartidores registrados</h2>${dataTable("Repartidores", ["Nombre","Estado de cuenta","Acción"], [
      ["Dani Solís", mock.approved ? "Aprobado" : "Pendiente de aprobación", `<button type="button" class="btn btn-primary btn-compact" data-admin-person="approve" ${mock.approved ? "disabled" : ""}>Aprobar</button>`],
      ["Alex Ríos", mock.inactive ? "Desactivado" : "Aprobado", `<button type="button" class="btn btn-danger btn-compact" data-admin-person="deactivate" ${mock.inactive ? "disabled" : ""}>Desactivar</button>`]
    ])}</section>`;
  }
  if (section === "pedidos") return `<section class="card"><label class="field" for="order-filter"><span>Estado de pedido</span><select id="order-filter"><option value="">Todos los estados</option>${design.estados.map((item) => `<option value="${item.id}">${item.texto}</option>`).join("")}</select></label><div id="admin-order-list">${renderAdminOrders("")}</div></section>`;
  if (section === "pagos") return `<section class="card"><h2>Efectivo al repartidor</h2>${dataTable("Pagos en efectivo",["Pedido","Tarifa","Confirmación"],[["TV-198","$35.00","Efectivo recibido"],["TV-204","$35.00","Por confirmar"]])}</section>`;
  if (section === "colonias") return `<section class="card"><h2>Colonias y barrios habilitados</h2>${dataTable("Colonias y barrios",["Nombre","Disponibilidad"],draftColonies.concat(mock.colonies || []).map((colony) => [escapeHtml(colony),"Habilitada"]))}
    <form id="admin-colony" class="form-stack">${field("colony-name", "Nombre de la colonia o barrio", "", "text", "Ej. Colonia del Río")}<button type="submit" class="btn btn-primary">Agregar colonia</button></form></section>`;
  if (section === "tarifa") return `<section class="card narrow"><h2>Tarifa fija del servicio</h2><p>Este monto se informa antes de confirmar un pedido. El repartidor lo recibe en efectivo al entregar.</p>
    <form id="admin-fee" class="form-stack"><label class="field" for="fee"><span>Monto en pesos mexicanos</span><input id="fee" name="fee" type="number" min="1" step="0.01" value="${Number(mock.fee || 35)}" required></label><button type="submit" class="btn btn-primary">Guardar tarifa</button></form></section>`;
  if (section === "reportes") return `<section class="card"><h2>Pedidos por periodo</h2><form id="report" class="report-form">
    <label class="field" for="start-date"><span>Desde</span><input id="start-date" type="date" value="2026-11-01" required></label>
    <label class="field" for="end-date"><span>Hasta</span><input id="end-date" type="date" value="2026-11-30" required></label>
    <button type="submit" class="btn btn-primary">Consultar</button></form>
    <div id="report-data">${dataTable("Resumen por periodo",["Periodo","Entregados","Efectivo confirmado"],[["Noviembre de ejemplo","18","$630.00"]])}</div></section>`;
  return `<div class="metrics"><div class="card"><small>Pedidos activos</small><strong>12</strong></div><div class="card"><small>Repartidores por aprobar</small><strong>${mock.approved ? 0 : 1}</strong></div><div class="card"><small>Efectivo confirmado hoy</small><strong>$630.00</strong></div></div>
    <section class="card"><h2>Pedidos recientes</h2>${renderAdminOrders("")}</section>`;
}
function admin() {
  const section = adminTabs.find(([id]) => id === adminSection);
  return `<div class="admin-layout">${adminNav()}<section class="admin-content">${title(section[1], "Administración de Toma y Va")}${statusHolder}${adminContent(adminSection)}</section></div>`;
}

const templates = {inicio:landing, registro:() => access(true), entrar:() => access(false), solicitud:request,
  pedidos:customerOrders, detalle:orderDetail, disponibles:available, reparto:courierOrders, aprobacion:approval,
  notificaciones:notifications, admin};
function showStatus(text, error = false) {
  const target = document.getElementById("demo-status");
  if (!target) return;
  target.innerHTML = message(escapeHtml(text), error);
  target.focus();
}
function show(render = false) {
  header();
  root.classList.toggle("app-admin", page === "admin");
  root.innerHTML = templates[page]();
  if (render) root.focus();
  listen();
}

function listen() {
  document.getElementById("access-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const role = new FormData(event.currentTarget).get("rol");
    location.href = route(role === "repartidor" ? (page === "registro" ? "aprobacion" : "disponibles") : "solicitud");
  });
  const orderForm = document.getElementById("request-form");
  orderForm?.addEventListener("change", (event) => {
    if (event.target.tagName !== "SELECT") return;
    event.target.removeAttribute("aria-invalid");
    event.target.removeAttribute("aria-describedby");
    document.getElementById(`${event.target.id}-error`).hidden = true;
  });
  orderForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selectors = [["origen","Elige la colonia o el barrio donde se recoge el paquete."],["destino","Elige la colonia o el barrio donde se entrega el paquete."]];
    for (const [id, warning] of selectors) {
      const field = document.getElementById(id);
      if (field.value) continue;
      const inlineError = document.getElementById(`${id}-error`);
      inlineError.textContent = warning;
      inlineError.hidden = false;
      field.setAttribute("aria-invalid","true");
      field.setAttribute("aria-describedby",inlineError.id);
      field.focus();
      return;
    }
    if (!orderForm.reportValidity()) return;
    const data = new FormData(orderForm);
    mock.newOrder = {id:"TV-207", from:data.get("origen"), to:data.get("destino"), package:data.get("package"), state:"pending"};
    saveMock();
    location.href = route("pedidos","&nuevo=1");
  });
  document.querySelectorAll("[data-accept]").forEach((target) => {
    target.addEventListener("click", () => {
      const card = target.closest(".order-card");
      const [from,to] = [...card.querySelectorAll(".ticket-route strong")].map((node) => node.textContent);
      mock.accepted = {id:target.dataset.accept, from, to, package:card.querySelector(".ticket-description").textContent, state:"accepted"};
      saveMock();
      location.href = route("reparto");
    });
  });
  document.querySelectorAll("[data-hide]").forEach((target) => {
    target.addEventListener("click", () => {
      mock.hidden = [...(mock.hidden || []), target.dataset.hide];
      saveMock();
      show();
      showStatus("Ocultaste la solicitud. Sigue disponible para otros repartidores.");
    });
  });
  document.getElementById("cash")?.addEventListener("change", (event) => {
    document.getElementById("advance").disabled = !event.target.checked;
  });
  document.getElementById("advance")?.addEventListener("click", () => {
    const order = mock.accepted || {...sample, state:"accepted"};
    order.state = {accepted:"pickup",pickup:"transit",transit:"delivered"}[order.state];
    mock.accepted = order;
    saveMock();
    show(true);
  });
  const cancelDialog = document.getElementById("cancel-dialog");
  document.getElementById("cancel-order")?.addEventListener("click", () => cancelDialog.showModal());
  cancelDialog?.addEventListener("close", () => {
    if (cancelDialog.returnValue !== "cancel") return;
    const id = url.searchParams.get("pedido") || sample.id;
    mock.canceled = [...(mock.canceled || []), id];
    saveMock();
    show();
    showStatus("Cancelaste el pedido.");
  });
  document.getElementById("read-all")?.addEventListener("click", () => {
    mock.read = true;
    saveMock();
    show();
    showStatus("Marcamos todos los avisos como leídos.");
  });
  document.getElementById("order-filter")?.addEventListener("change", (event) => {
    document.getElementById("admin-order-list").innerHTML = renderAdminOrders(event.target.value);
  });
  document.querySelectorAll("[data-admin-person]").forEach((target) => {
    target.addEventListener("click", () => {
      const approve = target.dataset.adminPerson === "approve";
      if (approve) mock.approved = true;
      else mock.inactive = true;
      saveMock();
      show();
      showStatus(approve ? "Aprobaste la cuenta de reparto." : "Desactivaste la cuenta de reparto.");
    });
  });
  document.getElementById("admin-colony")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("colony-name").trim();
    if (!name || draftColonies.concat(mock.colonies || []).some((colony) => colony.toLowerCase() === name.toLowerCase())) {
      showStatus("Escribe el nombre de una colonia que aún no esté en la lista.", true);
      return;
    }
    mock.colonies = [...(mock.colonies || []), name];
    saveMock();
    show();
    showStatus("Agregaste la colonia a la lista.");
  });
  document.getElementById("admin-fee")?.addEventListener("submit", (event) => {
    event.preventDefault();
    mock.fee = Number(new FormData(event.currentTarget).get("fee"));
    saveMock();
    showStatus("Guardaste la tarifa para los pedidos de ejemplo.");
  });
  document.getElementById("report")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const start = document.getElementById("start-date").value;
    const end = document.getElementById("end-date").value;
    if (end < start) {
      showStatus("La fecha final debe ser igual o posterior a la inicial.", true);
      return;
    }
    document.getElementById("report-data").innerHTML = dataTable("Resumen por periodo",["Periodo","Entregados","Efectivo confirmado"],[[`${escapeHtml(start)} a ${escapeHtml(end)}`,"18","$630.00"]]);
    showStatus("Mostramos el reporte de ejemplo para el periodo elegido.");
  });
}

show();
const screenName = allScreens.find(([key]) => key === page)[1];
document.title = `${screenName} · Toma y Va`;
if (parent !== window) parent.postMessage({type:"toma-y-va-screen", screen:page}, "*");
