const form = document.getElementById('form-reserva');
const btn = document.getElementById('btn-submit');
const resultado = document.getElementById('resultado');

// Fecha mínima = hoy
document.getElementById('fecha').min = new Date().toISOString().split('T')[0];

function iconCheck(){
  return `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.6"/>
    <path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function iconAlert(){
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="10" stroke="#ff5c7a" stroke-width="1.6"/>
    <path d="M12 8v5" stroke="#ff5c7a" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="12" cy="16" r="1" fill="#ff5c7a"/>
  </svg>`;
}

function lanzarConfeti(container){
  const colors = ['#7c5cff', '#22d3ee', '#ff6bd6', '#3ddc97'];
  for (let i = 0; i < 22; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + '%';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.animation = `confettiFall ${1.1 + Math.random() * 0.9}s ease-out forwards`;
    c.style.animationDelay = (Math.random() * 0.3) + 's';
    container.appendChild(c);
  }
}

function renderError(mensaje){
  resultado.innerHTML = `
    <div class="alert error">
      ${iconAlert()}
      <div><strong>No se pudo confirmar la reserva.</strong><br>${mensaje}</div>
    </div>`;
}

function renderExito(data){
  resultado.innerHTML = `
    <div class="ticket" id="ticket-ok">
      <div class="ticket-top">
        <div class="status">${iconCheck()} Reserva confirmada</div>
      </div>
      <div class="turno-num">${data.numero_turno}</div>
      <div class="ticket-details">
        <div class="item"><span>Cliente</span><strong>${data.nombre_cliente}</strong></div>
        <div class="item"><span>Vehículo</span><strong>${data.modelo}</strong></div>
        <div class="item"><span>Fecha</span><strong>${data.fecha}</strong></div>
        <div class="item"><span>Hora</span><strong>${data.hora}</strong></div>
        <div class="item"><span>Asesor asignado</span><strong>${data.asesor}</strong></div>
      </div>
    </div>`;
  lanzarConfeti(document.getElementById('ticket-ok'));
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  resultado.innerHTML = '';
  btn.disabled = true;
  btn.classList.add('loading');

  const formData = new FormData(form);

  try {
    const res = await fetch('reservar.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();

    if (data.status === 'success') {
      renderExito(data);
      form.reset();
      document.getElementById('asesor_id').value = '0';
    } else {
      renderError(data.mensaje || 'Ocurrió un error inesperado.');
    }
  } catch (err) {
    renderError('No se pudo contactar al servidor. Intentá nuevamente.');
  } finally {
    btn.disabled = false;
    btn.classList.remove('loading');
  }
});
