// El calendario comparte las fechas del formulario. La disponibilidad la confirma el complejo.
function iniciarCalendario(panel, consulta) {
  const { llegada, salida } = consulta.querySelector("form").elements;
  const zonaMeses = panel.querySelector(".meses");
  const estado = panel.querySelector(".estado-fechas");
  const total = consulta.querySelector(".importe-estadia");
  const anterior = panel.querySelector('[data-mes="-1"]');
  const limpiar = panel.querySelector(".borrar-fechas");
  const corto = window.matchMedia("(max-width: 43rem)");
  const diaMs = 86400000;
  const formatoMes = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" });
  const formatoDia = new Intl.DateTimeFormat("es-CL", { dateStyle: "full", timeZone: "UTC" });
  const formatoCorto = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const pesos = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
  const semana = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
  const fechaUTC = iso => new Date(iso + "T12:00:00Z");
  const iso = fecha => fecha.toISOString().slice(0, 10);
  const numeroMes = fecha => fecha.getUTCFullYear() * 12 + fecha.getUTCMonth();
  const primerDia = mes => new Date(Date.UTC(Math.floor(mes / 12), mes % 12, 1, 12));
  const minimo = llegada.min;
  const primerMes = numeroMes(fechaUTC(minimo));
  let mesVisible = primerMes;
  let diaActivo = minimo;

  function actualizarResumen() {
    total.hidden = true;
    limpiar.disabled = !llegada.value && !salida.value;
    if (!llegada.value) {
      estado.textContent = "Selecciona el día de llegada y luego el de salida.";
    } else if (!salida.value || salida.value <= llegada.value) {
      estado.textContent = "Llegada el " + formatoCorto.format(fechaUTC(llegada.value)) + ". Elige la salida.";
    } else {
      const noches = Math.round((fechaUTC(salida.value) - fechaUTC(llegada.value)) / diaMs);
      const duracion = noches === 1 ? "1 noche" : noches + " noches";
      estado.textContent = duracion + ", del " + formatoCorto.format(fechaUTC(llegada.value)) +
        " al " + formatoCorto.format(fechaUTC(salida.value)) + ".";
      total.textContent = duracion + " · " + pesos.format(noches * Number(consulta.dataset.tarifa)) + " estimados";
      total.hidden = false;
    }
  }

  function dibujar() {
    const meses = [];
    const cantidad = corto.matches ? 1 : 2;
    anterior.disabled = mesVisible <= primerMes;
    const inicioVisible = iso(primerDia(mesVisible));
    const finVisible = iso(primerDia(mesVisible + cantidad));
    if (diaActivo < inicioVisible || diaActivo >= finVisible) {
      diaActivo = inicioVisible < minimo ? minimo : inicioVisible;
    }
    for (let offset = 0; offset < cantidad; offset++) {
      const mes = mesVisible + offset;
      const primero = primerDia(mes);
      const nombre = formatoMes.format(primero);
      const huecos = (primero.getUTCDay() + 6) % 7;
      const dias = Math.round((primerDia(mes + 1) - primero) / diaMs);
      const celdas = ['<span aria-hidden="true"></span>'.repeat(huecos)];
      for (let dia = 1; dia <= dias; dia++) {
        const fecha = new Date(primero.getTime() + (dia - 1) * diaMs);
        const clave = iso(fecha);
        const extremo = clave === llegada.value || clave === salida.value;
        const dentro = llegada.value && salida.value && clave > llegada.value && clave < salida.value;
        const nombreDia = formatoDia.format(fecha) + (clave === llegada.value ? ", llegada" : clave === salida.value ? ", salida" : "");
        celdas.push('<button type="button" data-dia="' + clave + '" aria-label="' + nombreDia + '" aria-pressed="' +
          extremo + '" tabindex="' + (clave === diaActivo ? "0" : "-1") + '"' +
          (dentro ? ' class="en-rango"' : "") + (clave < minimo ? " disabled" : "") +
          (clave === minimo ? ' aria-current="date"' : "") + ">" + dia + "</button>");
      }
      meses.push('<div class="mes"><h3>' + nombre + '</h3><div class="dias-semana" aria-hidden="true">' +
        semana.map(d => "<span>" + d + "</span>").join("") + '</div><div class="dias-mes" role="group" aria-label="' +
        nombre + '">' + celdas.join("") + "</div></div>");
    }
    zonaMeses.innerHTML = meses.join("");
    actualizarResumen();
  }

  function enfocarDia(clave) {
    if (clave < minimo) clave = minimo;
    const mes = numeroMes(fechaUTC(clave));
    if (mes < mesVisible || mes >= mesVisible + (corto.matches ? 1 : 2)) mesVisible = mes;
    diaActivo = clave;
    dibujar();
    zonaMeses.querySelector('[data-dia="' + clave + '"]')?.focus({ preventScroll: true });
  }

  panel.addEventListener("click", evento => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    if (boton.dataset.mes) {
      mesVisible = Math.max(primerMes, mesVisible + Number(boton.dataset.mes));
      dibujar();
    } else if (boton === limpiar) {
      llegada.value = salida.value = "";
      llegada.dispatchEvent(new Event("input", { bubbles: true }));
      mesVisible = primerMes;
      enfocarDia(minimo);
    } else if (boton.dataset.dia) {
      const elegido = boton.dataset.dia;
      if (!llegada.value || salida.value || elegido <= llegada.value) {
        salida.value = "";
        llegada.value = elegido;
        llegada.dispatchEvent(new Event("input", { bubbles: true }));
      } else {
        salida.value = elegido;
        salida.dispatchEvent(new Event("input", { bubbles: true }));
      }
      enfocarDia(elegido);
    }
  });
  zonaMeses.addEventListener("keydown", evento => {
    const clave = evento.target.dataset.dia;
    if (!clave) return;
    const fecha = fechaUTC(clave);
    const columna = (fecha.getUTCDay() + 6) % 7;
    const pasos = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7, Home: -columna, End: 6 - columna };
    if (!(evento.key in pasos)) return;
    evento.preventDefault();
    enfocarDia(iso(new Date(fecha.getTime() + pasos[evento.key] * diaMs)));
  });
  for (const campo of [llegada, salida]) {
    campo.addEventListener("input", () => {
      if (campo.value && campo.value >= minimo) {
        diaActivo = campo.value;
        const mes = numeroMes(fechaUTC(diaActivo));
        if (mes < mesVisible || mes >= mesVisible + (corto.matches ? 1 : 2)) mesVisible = mes;
      }
      dibujar();
    });
  }
  corto.addEventListener("change", dibujar);
  dibujar();
  panel.querySelector(".control-calendario").hidden = false;
}

function activarVisores() {
  let origen;
  document.addEventListener("click", evento => {
    const miniatura = evento.target.closest(".ampliar-foto");
    if (miniatura) origen = miniatura;
  });
  for (const visor of document.querySelectorAll(".visor-foto")) {
    const pasos = visor.querySelector("[data-recorrer-fotos]");
    pasos.hidden = false;
    pasos.addEventListener("click", evento => {
      const boton = evento.target.closest("[data-vista]");
      if (!boton) return;
      visor.hidePopover();
      const siguiente = document.getElementById(boton.dataset.vista);
      siguiente.showPopover({ source: origen });
      siguiente.querySelector(".cerrar-visor").focus({ preventScroll: true });
    });
    visor.addEventListener("keydown", evento => {
      if (!["ArrowLeft", "ArrowRight"].includes(evento.key)) return;
      evento.preventDefault();
      pasos.querySelector(evento.key === "ArrowLeft" ? "button:first-child" : "button:last-child").click();
    });
    visor.addEventListener("toggle", evento => {
      if (evento.newState === "closed" && !document.querySelector(".visor-foto:popover-open") && origen) {
        origen.focus({ preventScroll: true });
      }
    });
  }
}

activarVisores();
const calendarioFicha = document.querySelector("[data-calendario]");
const consultaFicha = document.querySelector("[data-tarifa]");
if (calendarioFicha && consultaFicha) {
  iniciarCalendario(calendarioFicha, consultaFicha);
  if ("IntersectionObserver" in window) {
    const barra = document.querySelector(".reserva-compacta");
    new IntersectionObserver(([entrada]) => { barra.hidden = entrada.isIntersecting; }, { threshold: 0.55 })
      .observe(consultaFicha);
  }
}
