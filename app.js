/* ═══════════════════════════════════════════════════════════════
   AutoDrive Premium — app.js
   Caso 13.1: Concesionario — Reserva de Test Drive
   100% localStorage | Sin servidor | Vanilla ES6+
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────
   1. DATOS INICIALES (semilla si localStorage vacío)
───────────────────────────────────────────── */

const VEHICULOS_SEED = [
  { id: 'V01', modelo: 'Toyota GR Supra',       año: 2024, emoji: '🏎️',  especialidad: 'deportivo' },
  { id: 'V02', modelo: 'BMW X5 M Competition',  año: 2024, emoji: '🚙',  especialidad: 'suv'       },
  { id: 'V03', modelo: 'Ford Mustang GT 500',   año: 2024, emoji: '🐎',  especialidad: 'deportivo' },
  { id: 'V04', modelo: 'Mercedes GLE 63 AMG',   año: 2024, emoji: '🚗',  especialidad: 'suv'       },
  { id: 'V05', modelo: 'Volkswagen Golf R',      año: 2023, emoji: '🔵',  especialidad: 'compacto'  },
  { id: 'V06', modelo: 'Porsche Cayenne Turbo', año: 2024, emoji: '🏅',  especialidad: 'suv'       },
  { id: 'V07', modelo: 'Chevrolet Camaro SS',   año: 2023, emoji: '🟡',  especialidad: 'deportivo' },
  { id: 'V08', modelo: 'Audi RS6 Avant',        año: 2024, emoji: '💎',  especialidad: 'familiar'  },
];

const ASESORES_SEED = [
  { id: 'A01', nombre: 'Valentina Torres',  especialidad: 'SUV & Familia' },
  { id: 'A02', nombre: 'Rodrigo Méndez',    especialidad: 'Deportivos'    },
  { id: 'A03', nombre: 'Camila Ríos',       especialidad: 'Compactos'     },
  { id: 'A04', nombre: 'Lucas Fontana',     especialidad: 'Premium & AMG' },
];

/* ─────────────────────────────────────────────
   2. HELPERS DE PERSISTENCIA (localStorage)
───────────────────────────────────────────── */

const DB = {
  get: (key)        => JSON.parse(localStorage.getItem(key) || '[]'),
  set: (key, data)  => localStorage.setItem(key, JSON.stringify(data)),
  init: () => {
    if (!localStorage.getItem('vehiculos')) DB.set('vehiculos', VEHICULOS_SEED);
    if (!localStorage.getItem('asesores'))  DB.set('asesores',  ASESORES_SEED);
    if (!localStorage.getItem('reservas'))  DB.set('reservas',  []);
  }
};

/* Genera un ID de reserva aleatorio tipo TD-XXXX */
const generarIdReserva = () => {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `TD-${num}`;
};

/* ─────────────────────────────────────────────
   3. INICIALIZACIÓN DEL DOM
───────────────────────────────────────────── */

function init() {
  DB.init();
  poblarTicker();
  poblarSelectVehiculos();
  poblarSelectAsesores();
  setFechaMinima();
  renderTabla();
  renderStats();
  initLucide();
}

/* Setea la fecha mínima como hoy */
function setFechaMinima() {
  const hoy = new Date().toISOString().split('T')[0];
  document.getElementById('selectFecha').min = hoy;
  document.getElementById('selectFecha').value = hoy;
}

/* Llena el ticker de vehículos disponibles */
function poblarTicker() {
  const vehiculos = DB.get('vehiculos');
  const track = document.getElementById('tickerTrack');
  // Duplicamos para loop continuo
  const items = [...vehiculos, ...vehiculos];
  track.innerHTML = items.map(v =>
    `<span class="ticker-item">${v.emoji} ${v.modelo} · ${v.año}</span>`
  ).join('');
}

/* Llena el select de vehículos */
function poblarSelectVehiculos() {
  const vehiculos = DB.get('vehiculos');
  const sel = document.getElementById('selectVehiculo');
  sel.innerHTML = `<option value="">— Seleccioná un modelo —</option>`;
  vehiculos.forEach(v => {
    sel.innerHTML += `<option value="${v.id}">${v.emoji} ${v.modelo} (${v.año})</option>`;
  });
}

/* Llena el select de asesores */
function poblarSelectAsesores() {
  const asesores = DB.get('asesores');
  const sel = document.getElementById('selectAsesor');
  sel.innerHTML = `<option value="auto">⚡ Asignación automática (recomendado)</option>`;
  asesores.forEach(a => {
    sel.innerHTML += `<option value="${a.id}">${a.nombre} — ${a.especialidad}</option>`;
  });
}

/* Re-render de Lucide (necesario tras cambios de DOM) */
function initLucide() {
  if (window.lucide) lucide.createIcons();
}

/* ─────────────────────────────────────────────
   4. PREVIEW DEL VEHÍCULO SELECCIONADO
───────────────────────────────────────────── */

document.getElementById('selectVehiculo').addEventListener('change', function () {
  const id = this.value;
  const preview = document.getElementById('vehiclePreview');
  if (!id) {
    preview.style.display = 'none';
    return;
  }
  const vehiculos = DB.get('vehiculos');
  const v = vehiculos.find(x => x.id === id);
  if (!v) return;

  document.getElementById('vpEmoji').textContent  = v.emoji;
  document.getElementById('vpModelo').textContent = v.modelo;
  document.getElementById('vpAnio').textContent   = `Año ${v.año}`;
  preview.style.display = 'flex';
  initLucide();
});

/* ─────────────────────────────────────────────
   5. LÓGICA DE NEGOCIO — VALIDACIONES
───────────────────────────────────────────── */

/**
 * Validación 1: ¿Está el vehículo ocupado en esa fecha/hora?
 * Retorna true si hay conflicto.
 */
function vehiculoOcupado(idVehiculo, fecha, hora) {
  const reservas = DB.get('reservas');
  return reservas.some(r =>
    r.id_vehiculo === idVehiculo &&
    r.fecha       === fecha &&
    r.hora        === hora
  );
}

/**
 * Validación 2: ¿Está un asesor específico ocupado en esa fecha/hora?
 * Retorna true si hay conflicto.
 */
function asesorOcupado(idAsesor, fecha, hora) {
  const reservas = DB.get('reservas');
  return reservas.some(r =>
    r.id_asesor === idAsesor &&
    r.fecha     === fecha &&
    r.hora      === hora
  );
}

/**
 * Busca un asesor libre en la fecha/hora indicadas.
 * Retorna el objeto asesor o null si todos están ocupados.
 */
function buscarAsesorLibre(fecha, hora, idAsesorPreferido = null) {
  const asesores = DB.get('asesores');

  // Si hay un preferido y está libre, usarlo
  if (idAsesorPreferido && idAsesorPreferido !== 'auto') {
    if (!asesorOcupado(idAsesorPreferido, fecha, hora)) {
      return asesores.find(a => a.id === idAsesorPreferido) || null;
    }
  }

  // Buscar cualquier asesor libre
  return asesores.find(a => !asesorOcupado(a.id, fecha, hora)) || null;
}

/* ─────────────────────────────────────────────
   6. SUBMIT DEL FORMULARIO — FLUJO PRINCIPAL
───────────────────────────────────────────── */

document.getElementById('reservaForm').addEventListener('submit', function (e) {
  e.preventDefault();

  /* ── 6a. Recolectar datos del form ── */
  const nombre      = document.getElementById('clienteNombre').value.trim();
  const dni         = document.getElementById('clienteDni').value.trim();
  const idVehiculo  = document.getElementById('selectVehiculo').value;
  const fecha       = document.getElementById('selectFecha').value;
  const hora        = document.getElementById('selectHora').value;
  const asesorPref  = document.getElementById('selectAsesor').value;

  /* ── 6b. Validaciones de campos vacíos ── */
  if (!nombre || !dni || !idVehiculo || !fecha || !hora) {
    Swal.fire({
      icon: 'warning',
      title: 'Campos incompletos',
      text: 'Por favor completá todos los campos antes de confirmar.',
      confirmButtonText: 'Entendido',
    });
    return;
  }

  /* ── 6c. Validar DNI (solo números y puntos) ── */
  const dniLimpio = dni.replace(/\./g, '');
  if (!/^\d{7,8}$/.test(dniLimpio)) {
    Swal.fire({
      icon: 'warning',
      title: 'DNI inválido',
      text: 'Ingresá un DNI válido (7 u 8 dígitos).',
      confirmButtonText: 'Corregir',
    });
    return;
  }

  /* ── 6d. VALIDACIÓN 1: Vehículo ocupado ── */
  if (vehiculoOcupado(idVehiculo, fecha, hora)) {
    const vehiculos = DB.get('vehiculos');
    const v = vehiculos.find(x => x.id === idVehiculo);
    Swal.fire({
      icon: 'error',
      title: '🚫 Vehículo no disponible',
      html: `
        <p>El <strong>${v ? v.modelo : 'vehículo seleccionado'}</strong> ya tiene un test drive
        reservado para el <strong>${formatearFecha(fecha)}</strong> a las <strong>${hora} hs</strong>.</p>
        <br/>
        <p style="font-size:0.85rem;color:#888">Probá con otro horario, otra fecha o elegí un vehículo diferente.</p>
      `,
      confirmButtonText: 'Cambiar horario',
    });
    return;
  }

  /* ── 6e. VALIDACIÓN 2: Asesor ocupado → reasignación automática ── */
  const asesorAsignado = buscarAsesorLibre(fecha, hora, asesorPref);

  if (!asesorAsignado) {
    // Todos los asesores están ocupados en ese turno
    Swal.fire({
      icon: 'error',
      title: '⚠️ Sin asesores disponibles',
      html: `
        <p>Todos nuestros asesores están ocupados el <strong>${formatearFecha(fecha)}</strong>
        a las <strong>${hora} hs</strong>.</p>
        <br/>
        <p style="font-size:0.85rem;color:#888">Por favor elegí un horario diferente o intentá el día siguiente.</p>
      `,
      confirmButtonText: 'Elegir otro horario',
    });
    return;
  }

  /* ── 6f. Determinar si hubo reasignación de asesor ── */
  const asesores = DB.get('asesores');
  const huboReasignacion = (
    asesorPref !== 'auto' &&
    asesorPref !== asesorAsignado.id
  );
  const asesorOriginal = huboReasignacion
    ? asesores.find(a => a.id === asesorPref)
    : null;

  /* ── 6g. PROCESAMIENTO: Crear y guardar la reserva ── */
  const vehiculos = DB.get('vehiculos');
  const vehiculoSeleccionado = vehiculos.find(v => v.id === idVehiculo);

  const nuevaReserva = {
    id_reserva: generarIdReserva(),
    cliente:    nombre,
    dni:        dni,
    id_vehiculo: idVehiculo,
    id_asesor:   asesorAsignado.id,
    fecha:       fecha,
    hora:        hora,
    estado:      'confirmada',
    timestamp:   Date.now(),
  };

  const reservas = DB.get('reservas');
  reservas.push(nuevaReserva);
  DB.set('reservas', reservas);

  /* ── 6h. Feedback de éxito con SweetAlert2 ── */
  const reasigMsg = huboReasignacion && asesorOriginal
    ? `<div style="margin-top:0.75rem;padding:0.6rem 0.9rem;background:rgba(201,168,76,0.1);border:1px solid rgba(201,168,76,0.25);border-radius:8px;font-size:0.8rem;color:#c9a84c;">
         ℹ️ <strong>${asesorOriginal.nombre}</strong> tenía ese turno ocupado. Se te asignó automáticamente un asesor libre.
       </div>`
    : '';

  Swal.fire({
    icon: 'success',
    title: '¡Reserva Confirmada! 🎉',
    html: `
      <div style="text-align:left;font-size:0.88rem;line-height:1.9;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="color:#888;padding-right:1rem;white-space:nowrap">🔖 Nro. de turno</td>
            <td style="font-family:'Barlow Condensed',sans-serif;font-size:1.3rem;font-weight:800;color:#c9a84c;letter-spacing:0.06em">${nuevaReserva.id_reserva}</td>
          </tr>
          <tr>
            <td style="color:#888">👤 Cliente</td>
            <td><strong>${nombre}</strong> · DNI ${dni}</td>
          </tr>
          <tr>
            <td style="color:#888">🚗 Vehículo</td>
            <td>${vehiculoSeleccionado ? vehiculoSeleccionado.emoji + ' ' + vehiculoSeleccionado.modelo : idVehiculo}</td>
          </tr>
          <tr>
            <td style="color:#888">👔 Asesor</td>
            <td>${asesorAsignado.nombre}</td>
          </tr>
          <tr>
            <td style="color:#888">📅 Fecha</td>
            <td>${formatearFecha(fecha)}</td>
          </tr>
          <tr>
            <td style="color:#888">⏰ Horario</td>
            <td>${hora} hs</td>
          </tr>
        </table>
        ${reasigMsg}
      </div>
    `,
    confirmButtonText: 'Ver panel de reservas',
    showCancelButton: true,
    cancelButtonText: 'Nueva reserva',
  }).then(result => {
    if (result.isConfirmed) {
      cambiarTab('panel');
    } else {
      limpiarFormulario();
    }
  });

  /* ── 6i. Actualizar UI ── */
  renderTabla();
  renderStats();
  actualizarBadge();
});

/* ─────────────────────────────────────────────
   7. RENDER — TABLA DE RESERVAS
───────────────────────────────────────────── */

function renderTabla() {
  const reservas  = DB.get('reservas');
  const vehiculos = DB.get('vehiculos');
  const asesores  = DB.get('asesores');
  const tbody     = document.getElementById('reservasTbody');
  const empty     = document.getElementById('emptyState');
  const table     = document.getElementById('reservasTable');

  if (reservas.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
    return;
  }

  table.style.display = '';
  empty.style.display = 'none';

  // Orden: más reciente primero
  const ordenadas = [...reservas].sort((a, b) => b.timestamp - a.timestamp);

  tbody.innerHTML = ordenadas.map(r => {
    const v = vehiculos.find(x => x.id === r.id_vehiculo);
    const a = asesores.find(x => x.id === r.id_asesor);
    return `
      <tr>
        <td><span class="reservation-id">${r.id_reserva}</span></td>
        <td>${escHtml(r.cliente)}</td>
        <td>${escHtml(r.dni)}</td>
        <td>${v ? v.emoji + ' ' + v.modelo : r.id_vehiculo}</td>
        <td>${a ? a.nombre : r.id_asesor}</td>
        <td>${formatearFecha(r.fecha)}</td>
        <td>${r.hora} hs</td>
        <td>
          <span class="estado-badge confirmada">
            <i data-lucide="check-circle-2"></i>
            ${r.estado}
          </span>
        </td>
        <td>
          <button class="btn-cancel" onclick="cancelarReserva('${r.id_reserva}')">
            <i data-lucide="x"></i> Cancelar
          </button>
        </td>
      </tr>
    `;
  }).join('');

  initLucide();
}

/* ─────────────────────────────────────────────
   8. RENDER — ESTADÍSTICAS DEL PANEL
───────────────────────────────────────────── */

function renderStats() {
  const reservas  = DB.get('reservas');
  const vehiculos = DB.get('vehiculos');
  const asesores  = DB.get('asesores');

  // Asesor más activo
  let topAsesor = '—';
  if (reservas.length > 0) {
    const conteo = {};
    reservas.forEach(r => { conteo[r.id_asesor] = (conteo[r.id_asesor] || 0) + 1; });
    const topId = Object.keys(conteo).reduce((a, b) => conteo[a] > conteo[b] ? a : b);
    const a = asesores.find(x => x.id === topId);
    topAsesor = a ? a.nombre.split(' ')[0] : topId;
  }

  document.getElementById('panelStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon"><i data-lucide="calendar-check"></i></div>
      <div>
        <div class="stat-num">${reservas.length}</div>
        <div class="stat-label">Reservas totales</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon"><i data-lucide="car-front"></i></div>
      <div>
        <div class="stat-num">${vehiculos.length}</div>
        <div class="stat-label">Vehículos</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon"><i data-lucide="users"></i></div>
      <div>
        <div class="stat-num">${asesores.length}</div>
        <div class="stat-label">Asesores</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon"><i data-lucide="star"></i></div>
      <div>
        <div class="stat-num" style="font-size:1.2rem">${topAsesor}</div>
        <div class="stat-label">Asesor más activo</div>
      </div>
    </div>
  `;
  initLucide();
}

/* Badge del nav */
function actualizarBadge() {
  const reservas = DB.get('reservas');
  document.getElementById('badgeCount').textContent = reservas.length;
}

/* ─────────────────────────────────────────────
   9. CANCELAR RESERVA
───────────────────────────────────────────── */

function cancelarReserva(idReserva) {
  Swal.fire({
    icon: 'question',
    title: '¿Cancelar esta reserva?',
    html: `<p>Se eliminará la reserva <strong style="color:#c9a84c">${idReserva}</strong> del sistema.<br/>Esta acción no se puede deshacer.</p>`,
    showCancelButton: true,
    confirmButtonText: 'Sí, cancelar reserva',
    cancelButtonText:  'No, mantener',
  }).then(result => {
    if (!result.isConfirmed) return;

    let reservas = DB.get('reservas');
    reservas = reservas.filter(r => r.id_reserva !== idReserva);
    DB.set('reservas', reservas);

    renderTabla();
    renderStats();
    actualizarBadge();

    Swal.fire({
      icon: 'success',
      title: 'Reserva cancelada',
      text: `La reserva ${idReserva} fue eliminada correctamente.`,
      timer: 1800,
      showConfirmButton: false,
    });
  });
}

/* ─────────────────────────────────────────────
   10. NAVEGACIÓN POR TABS
───────────────────────────────────────────── */

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    cambiarTab(tab);
  });
});

function cambiarTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

  const btn = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
  const panel = document.getElementById(`tab-${tab}`);

  if (btn) btn.classList.add('active');
  if (panel) {
    panel.classList.add('active');
    if (tab === 'panel') {
      renderTabla();
      renderStats();
    }
  }
}

/* ─────────────────────────────────────────────
   11. HELPERS
───────────────────────────────────────────── */

/* Escape HTML para prevenir XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Formatea fecha ISO a formato legible local */
function formatearFecha(fechaISO) {
  if (!fechaISO) return '—';
  const [y, m, d] = fechaISO.split('-');
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${parseInt(d)} ${meses[parseInt(m) - 1]} ${y}`;
}

/* Limpia el formulario para una nueva reserva */
function limpiarFormulario() {
  document.getElementById('clienteNombre').value = '';
  document.getElementById('clienteDni').value    = '';
  document.getElementById('selectVehiculo').value = '';
  document.getElementById('selectHora').value    = '';
  document.getElementById('selectAsesor').value  = 'auto';
  document.getElementById('vehiclePreview').style.display = 'none';
  setFechaMinima();
}

/* ─────────────────────────────────────────────
   12. ARRANQUE
───────────────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {
  init();
  actualizarBadge();
});
