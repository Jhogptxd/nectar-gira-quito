/* Néctar: Reencuentro en Quito · flujo de compra de entradas
   Proyecto académico · Interacción Humano Computadora · UDLA · Grupo 6
   Primera etapa de desarrollo de la versión ganadora del test A/B.

   Versiones:  ?v=a  localidad en mapa   ·   ?v=b  localidad en lista
   Demo de reserva corta para el video:  ?reserva=30  (segundos)
   Empezar de cero:  ?reiniciar=1                                          */

(() => {
  "use strict";

  /* ---------- Configuración ---------- */
  const CONFIG = {
    ganadora: "B",          // versión que se muestra si no se pide otra con ?v=
    minutosReserva: 8,
    maxPorCompra: 4,
    cargoPorEntrada: 3,
  };
  const ZONAS = [
    { id: "vip",  nombre: "Box VIP",     precio: 95, color: "var(--violeta)", inicial: 6 },
    { id: "pref", nombre: "Preferencia", precio: 60, color: "var(--magenta)", inicial: 84 },
    { id: "trib", nombre: "Tribuna",     precio: 40, color: "var(--naranja)", inicial: 312 },
    { id: "gen",  nombre: "General",     precio: 25, color: "var(--gris)",    inicial: 0 },
  ];
  const CLAVE = "nectar-compra-v1";
  const RESERVADAS = ["localidad", "cantidad", "resumen", "pago"];

  const params = new URLSearchParams(location.search);
  const VERSION = (params.get("v") || CONFIG.ganadora).toUpperCase() === "A" ? "A" : "B";
  const SEG_RESERVA = params.get("reserva")
    ? Math.max(10, parseInt(params.get("reserva"), 10) || 30)
    : CONFIG.minutosReserva * 60;

  /* ---------- Estado (se guarda en el navegador) ---------- */
  const inicial = () => ({
    pantalla: "inicio",
    zona: null,
    cantidad: 1,
    vence: null,
    comprador: { nombre: "", correo: "" },
    metodo: "guardada",
    inventario: Object.fromEntries(ZONAS.map(z => [z.id, z.inicial])),
    compra: null,
  });

  let estado = inicial();
  try {
    if (params.get("reiniciar")) localStorage.removeItem(CLAVE);
    const guardado = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (guardado && guardado.inventario) estado = { ...inicial(), ...guardado };
  } catch (e) { /* sin almacenamiento: se trabaja en memoria */ }

  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) {} };

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dinero = n => "$" + n.toFixed(2).replace(".", ",");
  const zona = id => ZONAS.find(z => z.id === id);
  const quedan = id => estado.inventario[id] ?? 0;
  const totalDisponibles = () => ZONAS.reduce((s, z) => s + quedan(z.id), 0);
  const maxCantidad = () => Math.min(CONFIG.maxPorCompra, quedan(estado.zona));
  const subtotal = () => (estado.zona ? zona(estado.zona).precio * estado.cantidad : 0);
  const cargo = () => (estado.zona ? CONFIG.cargoPorEntrada * estado.cantidad : 0);
  const total = () => subtotal() + cargo();
  const plural = (n, a, b) => (n === 1 ? a : b);

  const vista = $("#vista");
  const barra = $("#reserva");

  /* ---------- Navegación ---------- */
  function ir(pantalla) {
    estado.pantalla = pantalla;
    guardar();
    pintar();
    window.scrollTo(0, 0);
    const h = $("h1", vista);
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }

  function empezarReserva() {
    estado.vence = Date.now() + SEG_RESERVA * 1000;
    avisados.clear();
    guardar();
  }

  function volverAlInicio() {
    const inv = estado.inventario;
    estado = { ...inicial(), inventario: inv };
    guardar();
    cerrarDialogo();
    ir("inicio");
  }

  /* ---------- Piezas comunes ---------- */
  const pasos = (n, nombre) => `
    <div class="pasos">
      <span class="pasos__texto">Paso ${n} de 4 · ${nombre}</span>
      <div class="pasos__barra" aria-hidden="true">${[1, 2, 3, 4].map(i => `<span class="${i <= n ? "hecho" : ""}"></span>`).join("")}</div>
    </div>`;

  const pedido = () => {
    if (!estado.zona) return `
      <aside class="tarjeta pedido" aria-label="Tu pedido">
        <h2>Tu pedido</h2><p class="suave chica">Todavía no eliges localidad.</p>
      </aside>`;
    const z = zona(estado.zona);
    return `
      <aside class="tarjeta pedido" aria-label="Tu pedido">
        <h2>Tu pedido</h2>
        <div class="linea"><span>${esc(z.nombre)}</span><span>${dinero(z.precio)} c/u</span></div>
        <div class="linea"><span>Cantidad</span><span>${estado.cantidad}</span></div>
        <div class="linea"><span class="suave">Cargo por servicio</span><span>${dinero(cargo())}</span></div>
        <div class="linea linea--total"><span>Total</span><span>${dinero(total())}</span></div>
        <p class="suave chica">Sábado 13 de marzo de 2027 · 20:00 · Coliseo General Rumiñahui</p>
      </aside>`;
  };

  /* ---------- Pantallas ---------- */
  const PANTALLAS = {
    inicio() {
      return `
      <section class="inicio" aria-labelledby="t-inicio">
        <div class="hero" role="img" aria-label="Arte de la gira Néctar: Reencuentro en Quito en morado y magenta">
          <div><span class="hero__logo" aria-hidden="true">Néctar</span><span aria-hidden="true">Reencuentro en Quito</span></div>
        </div>
        <div class="inicio__texto">
        <p class="antetitulo">GIRA DE REENCUENTRO · UNA SOLA FECHA</p>
        <h1 id="t-inicio">Néctar: Reencuentro en Quito</h1>
        <p class="suave">Sábado 13 de marzo de 2027 · 20:00<br>Coliseo General Rumiñahui, Quito</p>
        <span class="chip">${totalDisponibles()} entradas disponibles</span>
        <p class="suave chica">Preventa abierta. Máximo ${CONFIG.maxPorCompra} entradas por compra.</p>
        <button class="boton" id="comprar" type="button">Comprar entradas</button>
        </div>
      </section>`;
    },

    localidad() {
      const z = estado.zona ? zona(estado.zona) : null;
      const selector = VERSION === "A" ? mapa() : lista();
      return `
      <div class="paso">
        <section class="paso__main" aria-labelledby="t-loc">
          ${pasos(1, "Localidad")}
          <h1 id="t-loc">${VERSION === "A" ? "Elige tu localidad en el mapa" : "Elige tu localidad"}</h1>
          ${selector}
          ${VERSION === "A" && z ? `
            <div class="elegida-info" aria-live="polite">
              <strong>${esc(z.nombre)}</strong><strong>${dinero(z.precio)} c/u</strong>
              <span class="suave chica">Quedan ${quedan(z.id)} entradas en esta zona</span>
            </div>` : ""}
          <button class="boton" id="continuar" type="button" ${z ? "" : "disabled"}>Continuar</button>
          ${z ? "" : `<p class="suave chica" id="ayuda-loc">Elige una zona para continuar.</p>`}
        </section>
        ${pedido()}
      </div>`;
    },

    cantidad() {
      const z = zona(estado.zona);
      const max = maxCantidad();
      const enTope = estado.cantidad >= max;
      const motivo = max < CONFIG.maxPorCompra
        ? `En ${esc(z.nombre)} solo ${plural(max, "queda", "quedan")} ${max} ${plural(max, "entrada", "entradas")}.`
        : `Llegaste al máximo de ${CONFIG.maxPorCompra} entradas por compra.`;
      return `
      <div class="paso">
        <section class="paso__main" aria-labelledby="t-cant">
          ${pasos(2, "Cantidad")}
          <div class="fila-zona">
            <span><strong>${esc(z.nombre)}</strong> · ${dinero(z.precio)}</span>
            <button class="enlace" type="button" data-ir="localidad">Cambiar</button>
          </div>
          <h1 id="t-cant">¿Cuántas entradas?</h1>
          <div class="cantidad" role="group" aria-label="Cantidad de entradas">
            <button class="cantidad__btn" id="menos" type="button" aria-label="Quitar una entrada" ${estado.cantidad <= 1 ? "disabled" : ""}>−</button>
            <output class="cantidad__valor" id="valor" aria-live="polite">${estado.cantidad}</output>
            <button class="cantidad__btn" id="mas" type="button" aria-label="Agregar una entrada" ${enTope ? "disabled" : ""}>+</button>
          </div>
          <p class="suave chica">Máximo ${CONFIG.maxPorCompra} por compra. Quedan ${quedan(z.id)} en esta zona.</p>
          ${enTope ? `<div class="alerta" role="status"><strong>${motivo}</strong><span>Si necesitas más, haz otra compra al terminar esta.</span></div>` : ""}
          <div class="linea"><span>Subtotal</span><strong>${dinero(subtotal())}</strong></div>
          <button class="boton" id="continuar" type="button">Ver resumen</button>
        </section>
        ${pedido()}
      </div>`;
    },

    resumen() {
      const z = zona(estado.zona);
      return `
      <div class="paso paso--solo">
        <section class="paso__main" aria-labelledby="t-res">
          ${pasos(3, "Resumen")}
          <h1 id="t-res">Revisa tu pedido</h1>
          <div class="tarjeta">
            <div class="linea"><span>Localidad: <strong>${esc(z.nombre)}</strong></span><button class="enlace" type="button" data-ir="localidad">Cambiar</button></div>
            <div class="linea"><span>Cantidad: <strong>${estado.cantidad}</strong></span><button class="enlace" type="button" data-ir="cantidad">Editar</button></div>
            <div class="linea"><span class="suave">${estado.cantidad} × ${dinero(z.precio)}</span><span>${dinero(subtotal())}</span></div>
            <div class="linea"><span class="suave">Cargo por servicio (${dinero(CONFIG.cargoPorEntrada)} c/u)</span><span>${dinero(cargo())}</span></div>
            <div class="linea linea--total"><span>Total</span><span>${dinero(total())}</span></div>
          </div>
          <p class="suave chica">Sábado 13 de marzo de 2027 · 20:00 · Coliseo General Rumiñahui</p>
          <button class="boton" id="continuar" type="button">Continuar al pago</button>
        </section>
      </div>`;
    },

    pago() {
      const c = estado.comprador;
      return `
      <div class="paso">
        <section class="paso__main" aria-labelledby="t-pago">
          ${pasos(4, "Pago")}
          <h1 id="t-pago">Pago</h1>
          <form id="form-pago" class="columna" novalidate>
            <h2>¿A quién enviamos las entradas?</h2>
            ${campo("nombre", "Nombre y apellido", c.nombre, "text", "name", "Como aparece en tu cédula")}
            ${campo("correo", "Correo electrónico", c.correo, "email", "email", "Ahí te llegan las entradas")}
            <fieldset class="metodos">
              <legend>Método de pago</legend>
              <label class="zona ${estado.metodo === "guardada" ? "zona--elegida" : ""}">
                <input type="radio" name="metodo" value="guardada" ${estado.metodo === "guardada" ? "checked" : ""}>
                <span class="zona__punto" style="background:var(--noche)" aria-hidden="true"></span>
                <span class="zona__nombre">Visa terminada en 4821</span>
                <span class="zona__quedan">Tarjeta de prueba guardada</span>
              </label>
              <label class="zona ${estado.metodo === "otra" ? "zona--elegida" : ""}">
                <input type="radio" name="metodo" value="otra" ${estado.metodo === "otra" ? "checked" : ""}>
                <span class="zona__punto" style="background:var(--gris)" aria-hidden="true"></span>
                <span class="zona__nombre">Usar otra tarjeta</span>
                <span class="zona__quedan">Pago simulado</span>
              </label>
            </fieldset>
            <div id="otra" class="columna" ${estado.metodo === "otra" ? "" : "hidden"}>
              ${campo("tarjeta", "Número de tarjeta", "", "text", "cc-number", "16 números", "numeric")}
              ${campo("vence", "Vence (MM/AA)", "", "text", "cc-exp", "Por ejemplo 08/29", "numeric")}
              ${campo("cvv", "Código de seguridad", "", "text", "cc-csc", "3 números atrás de la tarjeta", "numeric")}
            </div>
            <button class="boton" id="pagar" type="submit" disabled>Pagar ${dinero(total())}</button>
            <p class="suave chica" id="falta" aria-live="polite"></p>
          </form>
        </section>
        ${pedido()}
      </div>`;
    },

    exito() {
      const k = estado.compra;
      return `
      <section class="paso paso--solo" aria-labelledby="t-ok">
        <div class="paso__main">
          <div class="icono icono--ok" aria-hidden="true">✓</div>
          <h1 id="t-ok">¡Listo! Tus entradas están compradas</h1>
          <div class="tarjeta">
            <div class="linea"><span>Código de compra</span><strong>${esc(k.codigo)}</strong></div>
            <div class="linea"><span>${esc(k.zona)}</span><span>${k.cantidad} ${plural(k.cantidad, "entrada", "entradas")}</span></div>
            <div class="linea linea--total"><span>Total pagado</span><span>${dinero(k.total)}</span></div>
          </div>
          <p class="suave">Enviamos las entradas a <strong>${esc(k.correo)}</strong>. Muestra el código en la puerta del coliseo.</p>
          <button class="boton" id="otra-compra" type="button">Volver al inicio</button>
        </div>
      </section>`;
    },
  };

  function mapa() {
    return `
      <div class="mapa" role="group" aria-label="Mapa del Coliseo General Rumiñahui">
        <span class="escenario">ESCENARIO</span>
        ${ZONAS.map(z => {
          const ag = quedan(z.id) === 0;
          return `<button type="button" class="mapa__zona" data-z="${z.id}" aria-pressed="${estado.zona === z.id}" ${ag ? "disabled" : ""}
            aria-label="${esc(z.nombre)}, ${dinero(z.precio)}, ${ag ? "agotado" : "quedan " + quedan(z.id)}">${esc(z.nombre)} · ${ag ? "Agotado" : dinero(z.precio)}${estado.zona === z.id ? " ✓" : ""}</button>`;
        }).join("")}
      </div>
      <div class="leyenda" aria-hidden="true">
        <span><i style="background:var(--magenta)"></i>Disponible</span>
        <span><i style="background:var(--miel)"></i>Seleccionada</span>
        <span><i style="background:var(--gris)"></i>Agotado</span>
      </div>`;
  }

  function lista() {
    return `
      <fieldset class="zonas">
        <legend class="solo-lector">Zonas disponibles</legend>
        ${ZONAS.map(z => {
          const ag = quedan(z.id) === 0, el = estado.zona === z.id;
          return `<label class="zona ${el ? "zona--elegida" : ""} ${ag ? "zona--agotada" : ""}">
            <input type="radio" name="zona" value="${z.id}" ${el ? "checked" : ""} ${ag ? "disabled" : ""}>
            <span class="zona__punto" style="background:${z.color}" aria-hidden="true"></span>
            <span class="zona__nombre">${esc(z.nombre)}</span>
            <span class="zona__precio">${dinero(z.precio)}</span>
            <span class="zona__quedan">${ag ? `<span class="etiqueta-agotado">Agotado</span>` : `Quedan ${quedan(z.id)} entradas`}</span>
          </label>`;
        }).join("")}
      </fieldset>`;
  }

  function campo(id, label, valor, tipo, auto, ayuda, modo) {
    return `
      <div class="campo">
        <label for="${id}">${label}</label>
        <input id="${id}" name="${id}" type="${tipo}" value="${esc(valor)}" autocomplete="${auto}" ${modo ? `inputmode="${modo}"` : ""}
          aria-describedby="${id}-msg" aria-invalid="false">
        <span class="campo__msg suave" id="${id}-msg">${ayuda}</span>
      </div>`;
  }

  /* ---------- Validación en tiempo real ---------- */
  const AYUDAS = {
    nombre: "Como aparece en tu cédula",
    correo: "Ahí te llegan las entradas",
    tarjeta: "16 números",
    vence: "Por ejemplo 08/29",
    cvv: "3 números atrás de la tarjeta",
  };

  function luhn(num) {
    let s = 0, doble = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let d = +num[i];
      if (doble) { d *= 2; if (d > 9) d -= 9; }
      s += d; doble = !doble;
    }
    return s % 10 === 0;
  }

  const REGLAS = {
    nombre(v) {
      const p = v.trim().split(/\s+/).filter(Boolean);
      if (!v.trim()) return "Escribe tu nombre y apellido.";
      if (/[^a-záéíóúüñ\s'-]/i.test(v)) return "Usa solo letras.";
      if (p.length < 2 || p.some(x => x.length < 2)) return "Falta el apellido.";
      return "";
    },
    correo(v) {
      const t = v.trim();
      if (!t) return "Escribe tu correo.";
      if (!t.includes("@")) return "Falta la @, por ejemplo nombre@correo.com";
      if (!/^[^\s@]+@[^\s@]+$/.test(t)) return "Revisa el correo, tiene espacios o dos @.";
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t)) return "Falta el final del correo, por ejemplo .com";
      return "";
    },
    tarjeta(v) {
      const n = v.replace(/\s/g, "");
      if (!n) return "Escribe el número de la tarjeta.";
      if (/\D/.test(n)) return "Usa solo números.";
      if (n.length !== 16) return `Llevas ${n.length} de 16 números.`;
      if (!luhn(n)) return "Ese número de tarjeta no es válido.";
      return "";
    },
    vence(v) {
      const m = v.match(/^(\d{2})\/?(\d{2})$/);
      if (!m) return "Escribe mes y año, por ejemplo 08/29.";
      const mes = +m[1], anio = 2000 + +m[2];
      if (mes < 1 || mes > 12) return "El mes va de 01 a 12.";
      const hoy = new Date();
      if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes < hoy.getMonth() + 1)) return "Esa tarjeta ya venció.";
      return "";
    },
    cvv(v) { return /^\d{3}$/.test(v) ? "" : "Son 3 números."; },
  };

  function camposActivos() {
    return estado.metodo === "otra" ? ["nombre", "correo", "tarjeta", "vence", "cvv"] : ["nombre", "correo"];
  }

  function revisar(id, mostrar) {
    const input = $("#" + id);
    if (!input) return true;
    const err = REGLAS[id](input.value);
    const msg = $("#" + id + "-msg");
    if (mostrar) {
      input.setAttribute("aria-invalid", err ? "true" : "false");
      input.classList.toggle("ok", !err);
      msg.textContent = err || "✓ Listo";
      msg.className = "campo__msg " + (err ? "campo__msg--error" : "suave");
    } else if (!err) {
      input.setAttribute("aria-invalid", "false");
      input.classList.add("ok");
      msg.textContent = "✓ Listo";
      msg.className = "campo__msg suave";
    }
    return !err;
  }

  function actualizarPagar() {
    const ids = camposActivos();
    const malos = ids.filter(id => REGLAS[id]($("#" + id).value));
    $("#pagar").disabled = malos.length > 0;
    const nombres = { nombre: "el nombre", correo: "el correo", tarjeta: "el número de tarjeta", vence: "la fecha de vencimiento", cvv: "el código de seguridad" };
    $("#falta").textContent = malos.length ? "Para pagar falta completar " + malos.map(m => nombres[m]).join(", ") + "." : "";
  }

  /* ---------- Diálogos ---------- */
  const dialogo = $("#dialogo");
  const caja = $(".dialogo__caja", dialogo);
  let enfoqueAnterior = null;
  let cerrable = true;

  function abrirDialogo(html, { puedeCerrar = true } = {}) {
    enfoqueAnterior = document.activeElement;
    cerrable = puedeCerrar;
    caja.innerHTML = html;
    dialogo.hidden = false;
    (caja.querySelector("button") || caja).focus();
  }
  function cerrarDialogo() {
    if (dialogo.hidden) return;
    dialogo.hidden = true;
    caja.innerHTML = "";
    if (enfoqueAnterior && document.contains(enfoqueAnterior)) enfoqueAnterior.focus();
  }
  dialogo.addEventListener("keydown", e => {
    if (e.key === "Escape" && cerrable) cerrarDialogo();
    if (e.key === "Tab") {           // mantener el foco dentro del diálogo
      const f = $$("button, input", caja);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  function confirmarPedido() {
    const z = zona(estado.zona);
    abrirDialogo(`
      <h2 id="dialogo-titulo">¿Confirmas tu pedido?</h2>
      <div class="tarjeta">
        <div class="linea"><span>${esc(z.nombre)}</span><span>${estado.cantidad} × ${dinero(z.precio)}</span></div>
        <div class="linea"><span class="suave">Cargo por servicio</span><span>${dinero(cargo())}</span></div>
        <div class="linea linea--total"><span>Total</span><span>${dinero(total())}</span></div>
      </div>
      <p class="suave chica">Después de pagar no se puede cambiar la localidad.</p>
      <button class="boton" type="button" id="si">Sí, continuar al pago</button>
      <button class="boton boton--sec" type="button" id="no">Volver y editar</button>`);
    $("#si").onclick = () => { cerrarDialogo(); ir("pago"); };
    $("#no").onclick = cerrarDialogo;
  }

  function reservaExpirada() {
    estado.vence = null;
    guardar();
    barra.hidden = true;
    abrirDialogo(`
      <div class="icono" aria-hidden="true">!</div>
      <h2 id="dialogo-titulo">Tu reserva expiró</h2>
      <p>Pasaron los ${CONFIG.minutosReserva} minutos y las entradas volvieron a estar disponibles para otros fans.</p>
      <p class="suave">Puedes reservar otra vez la misma zona y cantidad${estado.zona ? ` (${esc(zona(estado.zona).nombre)} · ${estado.cantidad})` : ""}, si todavía hay.</p>
      <button class="boton" type="button" id="re">Reservar otra vez</button>
      <button class="boton boton--sec" type="button" id="ini">Volver al inicio</button>`, { puedeCerrar: false });
    $("#re").onclick = () => {
      cerrarDialogo();
      empezarReserva();
      if (estado.zona && quedan(estado.zona) > 0) {
        estado.cantidad = Math.min(estado.cantidad, maxCantidad());
        ir("resumen");
      } else { estado.zona = null; ir("localidad"); }
    };
    $("#ini").onclick = volverAlInicio;
  }

  function pagoFallido() {
    abrirDialogo(`
      <div class="icono icono--error" aria-hidden="true">!</div>
      <h2 id="dialogo-titulo">No se pudo procesar el pago</h2>
      <p>Tu banco rechazó la tarjeta (pago simulado). <strong>No se cobró nada</strong> y tus entradas siguen reservadas.</p>
      <button class="boton" type="button" id="guardada">Pagar con la Visa terminada en 4821</button>
      <button class="boton boton--sec" type="button" id="cerrar">Revisar los datos de la tarjeta</button>`);
    $("#guardada").onclick = () => { estado.metodo = "guardada"; guardar(); cerrarDialogo(); pintar(); actualizarPagar(); };
    $("#cerrar").onclick = cerrarDialogo;
  }

  function pagar() {
    const btn = $("#pagar");
    btn.disabled = true;
    btn.innerHTML = `<span class="cargando" aria-hidden="true"></span> Procesando pago…`;
    setTimeout(() => {
      if (estado.metodo === "otra") {
        btn.innerHTML = `Pagar ${dinero(total())}`;
        actualizarPagar();
        pagoFallido();
        return;
      }
      const z = zona(estado.zona);
      estado.inventario[z.id] = Math.max(0, quedan(z.id) - estado.cantidad);
      estado.compra = {
        codigo: "NEC-27-" + String(Math.floor(10000 + Math.random() * 90000)),
        zona: z.nombre, cantidad: estado.cantidad, total: total(), correo: estado.comprador.correo.trim(),
      };
      estado.vence = null;
      ir("exito");
    }, 1400);
  }

  /* ---------- Temporizador de reserva ---------- */
  const avisados = new Set();
  function tic() {
    const reservada = RESERVADAS.includes(estado.pantalla);
    if (!reservada || !estado.vence) { barra.hidden = true; return; }
    barra.hidden = false;
    const resta = Math.max(0, Math.round((estado.vence - Date.now()) / 1000));
    const mm = String(Math.floor(resta / 60)).padStart(2, "0"), ss = String(resta % 60).padStart(2, "0");
    $("#tiempo").textContent = `${mm}:${ss}`;
    $("#disponibles").textContent = estado.zona
      ? `Quedan ${quedan(estado.zona)} en ${zona(estado.zona).nombre}`
      : `${totalDisponibles()} entradas disponibles`;
    barra.classList.toggle("reserva--poco", resta <= 60);
    for (const m of [300, 120, 60, 30]) {
      if (resta <= m && resta > m - 2 && !avisados.has(m)) {
        avisados.add(m);
        $("#aviso-tiempo").textContent = m >= 60 ? `Te quedan ${m / 60} minutos para terminar la compra.` : "Te quedan 30 segundos.";
      }
    }
    if (resta <= 0 && dialogo.hidden) reservaExpirada();
  }

  /* ---------- Pintar y conectar eventos ---------- */
  function pintar() {
    if (estado.pantalla === "exito" && !estado.compra) estado.pantalla = "inicio";
    if (["cantidad", "resumen", "pago"].includes(estado.pantalla) && !estado.zona) estado.pantalla = "localidad";
    if (RESERVADAS.includes(estado.pantalla) && !estado.vence) estado.pantalla = "inicio";

    vista.innerHTML = PANTALLAS[estado.pantalla]();
    document.title = {
      inicio: "Néctar: Reencuentro en Quito · Entradas",
      localidad: "Paso 1: localidad · Néctar",
      cantidad: "Paso 2: cantidad · Néctar",
      resumen: "Paso 3: resumen · Néctar",
      pago: "Paso 4: pago · Néctar",
      exito: "Compra lista · Néctar",
    }[estado.pantalla] + " (proyecto académico)";
    conectar();
    tic();
  }

  function conectar() {
    $$("[data-ir]", vista).forEach(b => (b.onclick = () => ir(b.dataset.ir)));
    const p = estado.pantalla;

    if (p === "inicio") {
      $("#comprar").onclick = () => { empezarReserva(); ir("localidad"); };
    }

    if (p === "localidad") {
      const elegir = id => {
        if (quedan(id) === 0) return;
        estado.zona = id;
        estado.cantidad = Math.min(Math.max(1, estado.cantidad), maxCantidad());
        guardar(); pintar();
        const foco = VERSION === "A" ? $(`.mapa__zona[data-z="${id}"]`) : $(`input[value="${id}"]`);
        if (foco) foco.focus();
      };
      $$(".mapa__zona", vista).forEach(b => (b.onclick = () => elegir(b.dataset.z)));
      $$('input[name="zona"]', vista).forEach(r => (r.onchange = () => elegir(r.value)));
      $("#continuar").onclick = () => ir("cantidad");
    }

    if (p === "cantidad") {
      const cambiar = d => {
        estado.cantidad = Math.min(Math.max(1, estado.cantidad + d), maxCantidad());
        guardar(); pintar();
        const b = d > 0 ? $("#mas") : $("#menos");
        (b && !b.disabled ? b : $("#valor")).focus();
      };
      $("#menos").onclick = () => cambiar(-1);
      $("#mas").onclick = () => cambiar(1);
      $("#continuar").onclick = () => ir("resumen");
    }

    if (p === "resumen") {
      $("#continuar").onclick = confirmarPedido;
    }

    if (p === "pago") {
      ["nombre", "correo", "tarjeta", "vence", "cvv"].forEach(id => {
        const i = $("#" + id);
        i.addEventListener("input", () => {
          if (id === "tarjeta") {
            const dig = i.value.replace(/\D/g, "").slice(0, 16);
            i.value = dig.replace(/(\d{4})(?=\d)/g, "$1 ");
          }
          if (id === "vence") {
            const dig = i.value.replace(/\D/g, "").slice(0, 4);
            i.value = dig.length > 2 ? dig.slice(0, 2) + "/" + dig.slice(2) : dig;
          }
          if (id === "cvv") i.value = i.value.replace(/\D/g, "").slice(0, 3);
          if (id === "nombre" || id === "correo") { estado.comprador[id] = i.value; guardar(); }
          revisar(id, i.dataset.tocado === "1");
          actualizarPagar();
        });
        i.addEventListener("blur", () => {
          if (i.value) { i.dataset.tocado = "1"; revisar(id, true); }
          actualizarPagar();
        });
      });
      ["nombre", "correo"].forEach(id => { if ($("#" + id).value) { $("#" + id).dataset.tocado = "1"; revisar(id, true); } });
      $$('input[name="metodo"]', vista).forEach(r => (r.onchange = () => {
        estado.metodo = r.value; guardar();
        $$(".metodos .zona", vista).forEach(l => l.classList.toggle("zona--elegida", l.contains(r) ? r.checked : false));
        $("#otra").hidden = estado.metodo !== "otra";
        actualizarPagar();
      }));
      $("#form-pago").onsubmit = e => {
        e.preventDefault();
        camposActivos().forEach(id => { $("#" + id).dataset.tocado = "1"; revisar(id, true); });
        actualizarPagar();
        if (!$("#pagar").disabled) pagar();
      };
      actualizarPagar();
    }

    if (p === "exito") {
      $("#otra-compra").onclick = volverAlInicio;
    }
  }

  /* ---------- Arranque ---------- */
  if (RESERVADAS.includes(estado.pantalla) && estado.vence && estado.vence <= Date.now()) {
    pintar();
    reservaExpirada();
  } else {
    pintar();
  }
  setInterval(tic, 1000);

  // Para el video y el informe: qué versión está activa
  console.info(`Néctar · versión ${VERSION} (${VERSION === "A" ? "mapa" : "lista"}) · reserva de ${SEG_RESERVA} s`);
})();
