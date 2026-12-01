// Dirección de la API (vacío = mismo servidor)
const API = "";

// Cambia de vista y pide los datos de esa vista
function mostrarVista(nombre) {
  const secciones = document.querySelectorAll("section");
  for (const s of secciones) {
    s.classList.remove("activa");
  }
  document.getElementById(nombre).classList.add("activa");

  if (nombre === "procesos") cargarProcesos();
  if (nombre === "memoria") cargarMemoria();
  if (nombre === "archivos") cargarArchivos();
  if (nombre === "alertas") cargarAlertas();
}

// Pide datos a la API
async function pedir(ruta, opciones) {
  try {
    const respuesta = await fetch(API + ruta, opciones);
    const datos = await respuesta.json();
    document.getElementById("estado").textContent = "Conectado";
    return datos;
  } catch (error) {
    document.getElementById("estado").textContent = "Sin conexión con la API";
    return null;
  }
}

// Procesos 
async function cargarProcesos() {
  const procesos = await pedir("/procesos");
  if (!procesos) return;

  let html = "";
  for (const p of procesos) {
    let clase = "";
    if (p.estado === "Sospechoso") {
      clase = "table-danger";
    }
    html += `<tr class="${clase}">
      <td>${p.pid}</td>
      <td>${p.prioridad}</td>
      <td>${p.rafaga}</td>
      <td>${p.estado}</td>
    </tr>`;
  }
  document.getElementById("tabla-procesos").innerHTML = html;
}

async function crearProceso() {
  const datos = {
    prioridad: Number(document.getElementById("prioridad").value),
    rafaga: Number(document.getElementById("rafaga").value)
  };
  const resultado = await pedir("/procesos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  if (resultado) {
    document.getElementById("msg-proceso").textContent = "Proceso creado";
  } else {
    document.getElementById("msg-proceso").textContent = "Error al crear";
  }
  cargarProcesos();
}

// Memoria 
async function cargarMemoria() {
  const memoria = await pedir("/memoria");
  if (!memoria) return;

  const bloques = memoria.bloques;

  // Sumo todos los tamaños para sacar el porcentaje de cada bloque
  let total = 0;
  for (const b of bloques) {
    total += b.tamano;
  }

  let barra = "";
  let filas = "";
  for (const b of bloques) {
    const porcentaje = (b.tamano / total) * 100;
    barra += `<div class="bloque-mem ${b.estado}" style="width:${porcentaje}%">${b.tamano}</div>`;
    filas += `<tr>
      <td>${b.inicio}</td>
      <td>${b.tamano}</td>
      <td>${b.estado}</td>
      <td>${b.pid || "-"}</td>
    </tr>`;
  }
  document.getElementById("barra-memoria").innerHTML = barra;
  document.getElementById("tabla-memoria").innerHTML = filas;
}

// Planificación
async function planificar() {
  const datos = {
    algoritmo: document.getElementById("algoritmo").value,
    quantum: Number(document.getElementById("quantum").value)
  };
  const r = await pedir("/planificar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });
  if (!r) return;

  let html = "<p><b>Orden de ejecución:</b> ";
  for (const pid of r.orden) {
    html += "P" + pid + " ";
  }
  html += "</p>";

  html += `<table class="table table-bordered">
    <thead><tr><th>PID</th><th>Tiempo de espera</th><th>Tiempo de retorno</th></tr></thead>
    <tbody>`;
  for (const p of r.procesos) {
    html += `<tr><td>${p.pid}</td><td>${p.espera}</td><td>${p.retorno}</td></tr>`;
  }
  html += "</tbody></table>";

  html += `<p>Espera promedio: ${r.promedio_espera}</p>`;
  html += `<p>Retorno promedio: ${r.promedio_retorno}</p>`;

  document.getElementById("resultado-plan").innerHTML = html;
}

// Archivos
async function cargarArchivos() {
  const bloques = await pedir("/archivos");
  if (!bloques) return;

  let html = "";
  for (const inicio of bloques) {
    // solo el primer bloque de cada archivo tiene nombre
    if (!inicio.archivo) continue;

    // Recorro la cadena de bloques
    const visitados = [];
    let actual = inicio;
    let problema = "";
    let cadena = "";

    while (actual) {
      // Si ya paso por este bloque hay un bucle
      if (visitados.includes(actual.id)) {
        problema = "bucle";
        cadena += ` -> <span class="nodo malo">${actual.id}</span>`;
        break;
      }
      visitados.push(actual.id);
      cadena += `<span class="nodo">${actual.id}</span>`;

      // Si siguiente es null, la cadena terminó bien
      if (actual.siguiente === null) break;

      // Busca el siguiente bloque
      const siguiente = bloques.find(b => b.id === actual.siguiente);
      if (!siguiente) {
        problema = "enlace roto";
        cadena += ` -> <span class="nodo malo">${actual.siguiente}</span>`;
        break;
      }
      cadena += " -> ";
      actual = siguiente;
    }

    let estado = "OK";
    if (problema) {
      estado = "CORRUPTO (" + problema + ")";
    }
    html += `<p><b>${inicio.archivo}</b> - ${estado}</p>
      <div class="cadena">${cadena}</div>`;
  }
  document.getElementById("lista-archivos").innerHTML = html;
}

// Alertas
async function cargarAlertas() {
  const alertas = await pedir("/alertas");
  if (!alertas) return;

  if (alertas.length > 0) {
    document.getElementById("contador").textContent = "(" + alertas.length + ")";
  } else {
    document.getElementById("contador").textContent = "";
  }

  let html = "";
  for (const a of alertas) {
    let color = "warning";
    if (a.severidad === "alta") {
      color = "danger";
    }
    html += `<div class="alert alert-${color}"><b>${a.tipo}:</b> ${a.mensaje}</div>`;
  }
  if (html === "") {
    html = "<p>No hay alertas.</p>";
  }
  document.getElementById("lista-alertas").innerHTML = html;
}

// Inicio 
mostrarVista("procesos");
cargarAlertas();
setInterval(cargarAlertas, 5000); // pide las alertas cada 5 segundos
