const byId = (name) => document.getElementById(name);
byId("names-list").innerHTML = design.nombres.map(({nombre,dominio_ejemplo,motivo}) =>
  `<article class="name-row"><div><strong>${nombre}</strong><small>${dominio_ejemplo}</small></div><p>${motivo}</p></article>`
).join("") + '<p class="name-disclosure">Dominios ilustrativos. Disponibilidad y registro pendientes de verificar.</p>';

const sampleStates = ["pending","accepted","pickup","transit","delivered"];
const hours = ["10:18","10:24","10:29","10:42","10:55"];
const rail = byId("history-rail");
let current = 1;
rail.innerHTML = sampleStates.map((name) => {
  const {texto} = design.estados.find((item) => item.id === name);
  return `<li><span>${icon(stateIcons[name], 17)}</span><strong>${texto}</strong><time></time></li>`;
}).join("");
function showStep() {
  rail.style.setProperty("--position", current);
  [...rail.children].forEach((row, index) => {
    if (index === current) row.setAttribute("aria-current","step");
    else row.removeAttribute("aria-current");
    const time = row.querySelector("time");
    time.textContent = index <= current ? hours[index] : "Por ocurrir";
    if (index <= current) time.setAttribute("datetime", hours[index]);
    else time.removeAttribute("datetime");
  });
  byId("advance-demo").disabled = current === sampleStates.length - 1;
  byId("state-feedback").textContent = `Estado actual: ${design.estados[current].texto}`;
}
byId("advance-demo").addEventListener("click", () => { current += 1; showStep(); });
byId("reset-demo").addEventListener("click", () => { current = 0; showStep(); });
showStep();

const receipt = byId("ticket-specimen");
function showReceipt(state, restoreFocus = false) {
  receipt.classList.toggle("empty-ticket", state === "hidden");
  if (state === "hidden") {
    receipt.innerHTML = `<img src="recursos/marca/paquete-vacio.svg" alt="" width="78"><h4>Pedido oculto</h4><p>Sigue disponible para otros repartidores.</p><button class="btn btn-secondary" type="button" data-ticket="pending">Restaurar ejemplo</button>`;
  } else {
    receipt.innerHTML = `<div class="ticket-head"><span class="folio">${icon("receipt-text")} TV-205</span>${badge(state)}</div>
      <div class="ticket-route"><div><small>Recoge en</small><strong>Barrio Norte</strong></div>${icon("arrow-right",22)}<div><small>Entrega en</small><strong>Colonia del Parque</strong></div></div>
      <p class="ticket-description">Sobre con documentos</p>
      <div class="ticket-foot"><div class="ticket-cash"><span>${icon("banknote",19)} Efectivo al entregar</span><strong>$35.00</strong></div>
      ${state === "pending" ? '<div class="ticket-controls"><button type="button" class="btn btn-primary" data-ticket="accepted">Aceptar</button><button type="button" class="btn btn-secondary" data-ticket="hidden">Ocultar</button></div>' : '<button type="button" class="btn btn-secondary" data-ticket="pending">Restaurar ejemplo</button>'}</div>`;
  }
  if (restoreFocus) receipt.querySelector("button")?.focus();
}
receipt.addEventListener("click", (event) => {
  const state = event.target.closest("button[data-ticket]")?.dataset.ticket;
  if (!state) return;
  showReceipt(state, true);
  byId("ticket-feedback").textContent = {accepted:"Aceptaste el pedido de ejemplo.",hidden:"Ocultaste el pedido de ejemplo.",pending:"Ejemplo restaurado."}[state];
});
showReceipt("pending");

const motionSign = byId("motion-sign");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
byId("play-sign").addEventListener("click", () => {
  motionSign.classList.remove("is-playing");
  if (reducedMotion.matches) return;
  void motionSign.getBoundingClientRect();
  motionSign.classList.add("is-playing");
});
motionSign.addEventListener("animationend", (event) => {
  if (event.animationName === "tape-finish") motionSign.classList.remove("is-playing");
});

const swatch = (label, hex) => `<figure><div style="background:${hex}"></div><figcaption><strong>${label}</strong><small>${hex}</small></figcaption></figure>`;
const colors = design.paleta.brand;
byId("brand-palette").innerHTML = [["Tinta",colors.ink],["Iris",colors.iris],["Cinta coral",colors.tape],["Papel",colors.paper]].map(([label,hex]) => swatch(label,hex)).join("");
byId("neutrals").innerHTML = Object.entries(design.paleta.neutral).map(([label,hex]) => swatch(label,hex)).join("");
byId("states-list").innerHTML = design.estados.map((state) => `<article>${badge(state.id)}<p>${state.sentido}</p></article>`).join("");
byId("type-list").innerHTML = design.tipografia.escalas.map(({uso,movil,escritorio,peso}) =>
  `<div><strong>${uso}</strong><span>${movil[0]} px móvil · ${escritorio[0]} px escritorio · ${peso}</span></div>`
).join("");
document.querySelector("#contrast-table tbody").innerHTML = design.contrastes.map((entry) => `<tr><th scope="row">${entry.uso}</th><td>${entry.tinta}</td><td>${entry.fondo}</td><td>${entry.contraste.toFixed(2)}:1</td><td>${entry.minimo}:1</td></tr>`).join("");
byId("references").innerHTML = design.referencias.map((entry) => `<article><h3><a href="${entry.fuente}" target="_blank" rel="noopener">${entry.nombre}</a></h3><p>${entry.referencia}</p><p><strong>${entry.donde || "Uso considerado"}</strong> · ${entry.adaptacion}</p></article>`).join("");

const frames = screenGroups.flatMap((group) => group.screens);
const chooser = byId("screen-choice");
const iframe = byId("sketch-frame");
const mobile = byId("mobile-mode");
const desktop = byId("desktop-mode");
chooser.innerHTML = screenGroups.map(({group,screens}) =>
  `<optgroup label="${group}">${screens.map(([id,title]) => `<option value="${id}">${title}</option>`).join("")}</optgroup>`
).join("");
function sizeFrame(wide) {
  iframe.classList.toggle("is-desktop",wide);
  desktop.setAttribute("aria-pressed",String(wide));
  mobile.setAttribute("aria-pressed",String(!wide));
}
function displayFrame(key, navigate) {
  const [id,title,note] = frames.find(([screenId]) => key === screenId) ?? frames[0];
  const path = `bocetos.html?pantalla=${id}`;
  iframe.title = `Boceto de Toma y Va · ${title}`;
  byId("open-sketch").href = path;
  byId("screen-note").textContent = note;
  chooser.value = id;
  if (navigate) {
    iframe.src = path;
    if (id === "admin") sizeFrame(true);
  }
}
chooser.addEventListener("change",() => displayFrame(chooser.value,true));
mobile.addEventListener("click",() => sizeFrame(false));
desktop.addEventListener("click",() => sizeFrame(true));
window.addEventListener("message",(event) => {
  if (event.source === iframe.contentWindow && event.data?.type === "toma-y-va-screen") displayFrame(event.data.screen,false);
});
displayFrame("inicio",false);
