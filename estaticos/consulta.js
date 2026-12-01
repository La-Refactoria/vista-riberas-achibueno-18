// La consulta directa y todos los enlaces también están en el HTML inicial.
const hoyEnPejerrey = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

function diaSiguiente(fecha) {
  const dia = new Date(fecha + "T12:00:00Z");
  dia.setUTCDate(dia.getUTCDate() + 1);
  return dia.toISOString().slice(0, 10);
}

function fechaChilena(fecha) {
  return fecha.split("-").reverse().join("/");
}

for (const bloque of document.querySelectorAll("[data-consulta]")) {
  const formulario = bloque.querySelector("form");
  const { llegada, salida, personas } = formulario.elements;
  llegada.min = hoyEnPejerrey;
  function ajustarSalida() {
    salida.min = diaSiguiente(llegada.value || hoyEnPejerrey);
    if (salida.value && salida.value < salida.min) salida.value = "";
  }

  ajustarSalida();
  llegada.addEventListener("input", ajustarSalida);
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    ajustarSalida();
    if (!formulario.reportValidity()) return;
    const huespedes = personas.value === "1" ? "1 persona" : personas.value + " personas";
    const saludo = bloque.dataset.cabana
      ? "Hola, vi la " + bloque.dataset.cabana + " en la maqueta. Quisiera consultar disponibilidad para "
      : "Hola, quisiera consultar disponibilidad de una cabaña para ";
    const mensaje = saludo + huespedes +
      ", con llegada el " + fechaChilena(llegada.value) + " y salida el " + fechaChilena(salida.value) + ".";
    const destino = new URL(formulario.action);
    destino.searchParams.set("text", mensaje);
    window.location.assign(destino.href);
  });

  formulario.hidden = false;
  bloque.querySelector(".consulta-directa").hidden = true;
}
