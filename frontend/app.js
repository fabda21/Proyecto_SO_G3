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
  const estado = document.getElementById("estado");
  try {
    const respuesta = await fetch(API + ruta, opciones);

    // El servidor respondió, pero con un error (400, 404, 500...)
    if (!respuesta.ok) {
      estado.textContent = "Error " + respuesta.status + " en " + ruta;
      return null;
    }

    const datos = await respuesta.json();
    estado.textContent = "Conectado";
    return datos;
  } catch (error) {
    estado.textContent = "Sin conexión con la API";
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
  document.getElementById('resumen-memoria').textContent =
    `Libres: ${memoria.bloques_libres} | Ocupados: ${memoria.bloques_ocupados} | Fragmentación: ${memoria.fragmentacion_pct.toFixed(1)}%`;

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
  const datos = await pedir("/archivos");
  if (!datos) return;

  let html = "";
  for (const archivo of datos.archivos) {
    // Dibujo la cadena de bloques: 1 -> 4 -> 7
    let cadena = "";
    for (const bloque of archivo.bloques) {
      if (cadena !== "") cadena += " -> ";
      cadena += `<span class="nodo">${bloque}</span>`;
    }

    // Si está corrupto, el bloque donde falló se muestra en rojo
    let estado = "OK";
    if (archivo.estado === "Corrupto") {
      estado = "CORRUPTO";
      const bloqueMalo = archivo.error.match(/\d+/)[0];   // número que aparece en el mensaje de error
      if (cadena !== "") cadena += " -> ";
      cadena += `<span class="nodo malo">${bloqueMalo}</span>`;
    }

    html += `<p><b>${archivo.nombre}</b> - ${estado}</p>`;
    if (archivo.error) {
      html += `<p>${archivo.error}</p>`;
    }
    html += `<div class="cadena">${cadena}</div>`;
  }

  // Tabla FAT: a qué bloque apunta cada bloque
  let filas = "";
  for (const bloque in datos.tablaFAT) {
    const valor = datos.tablaFAT[bloque];
    let siguiente = valor;
    if (valor === null) siguiente = "libre";
    if (valor === -1) siguiente = "fin de archivo";
    filas += `<tr><td>${bloque}</td><td>${siguiente}</td></tr>`;
  }
  html += `<h5>Tabla FAT</h5>
    <table class="table table-bordered">
      <thead><tr><th>Bloque</th><th>Siguiente</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>`;

  document.getElementById("lista-archivos").innerHTML = html;
}

// Simula una corrupción: tipo = "enlace" o "bucle"
async function corromper(tipo) {
  await pedir("/archivos/corromper", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo: tipo })
  });
  cargarArchivos();
  cargarAlertas();
}

// Deja la tabla FAT como estaba
async function restaurar() {
  await pedir("/archivos/restaurar", { method: "POST" });
  cargarArchivos();
  cargarAlertas();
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

// Acciones de demostracion
async function cambiarEstadoDemo() {
  const datos = { pid: Number(document.getElementById('pid-estado').value), estado: document.getElementById('nuevo-estado').value };
  const r = await pedir('/procesos/estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
  document.getElementById('msg-estado').textContent = r ? 'Estado actualizado' : 'No se pudo cambiar';
  cargarProcesos();
  cargarAlertas();
}

async function reiniciarProcesos() {
  const r = await pedir('/reiniciar', { method: 'POST' });
  document.getElementById('msg-estado').textContent = r ? 'Procesos reiniciados' : 'Error';
  cargarProcesos();
}

async function operarMemoria(accion) {
  const datos = { pid: Number(document.getElementById('pid-memoria').value), cantidad: Number(document.getElementById('cantidad-memoria').value) };
  const r = await pedir('/memoria/' + accion, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
  document.getElementById('msg-memoria').textContent = r ? 'Operacion correcta' : 'Operacion rechazada';
  cargarMemoria();
  cargarAlertas();
}

// Inicio 
mostrarVista("procesos");
cargarAlertas();
setInterval(async () => {
  await cargarAlertas();
  if (document.getElementById('procesos').classList.contains('activa')) cargarProcesos();
}, 5000); // pide las alertas cada 5 segundos
