// --- INIT THEME ---
function initTheme() {
  const saved = localStorage.getItem('theme') || 'dark';
  setTheme(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const icon = document.getElementById('theme-icon');
  if (theme === 'dark') {
    icon.classList.replace('ph-moon', 'ph-sun');
  } else {
    icon.classList.replace('ph-sun', 'ph-moon');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  fetchDolares();
  fetchFeriados();
});

// --- NAVIGATION ---
function showSection(id, tabElement) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(t => t.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  tabElement.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// FORMAT UTIL
const fmt = n => '$' + Math.round(n).toLocaleString('es-AR');

function toggleFeriados() {
  const el = document.getElementById('feriados-list');
  el.style.display = (el.style.display === 'none' || el.style.display === '') ? 'block' : 'none';
}

// --- API: FERIADOS A.DATOS ---
async function fetchFeriados() {
  try {
    const year = new Date().getFullYear();
    const res = await fetch(`https://api.argentinadatos.com/v1/feriados/${year}`);
    const data = await res.json();
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    let nextFeriado = null;
    let nextDateObj = null;
    
    for (let f of data) {
      const [y, m, d] = f.fecha.split('-');
      const fDate = new Date(y, m - 1, d);
      if (fDate >= today) {
        nextFeriado = f;
        nextDateObj = fDate;
        break;
      }
    }
    
    if (nextFeriado) {
      const diffTime = Math.abs(nextDateObj - today);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      document.getElementById('fw-nombre').textContent = nextFeriado.nombre || "Feriado Nacional";
      document.getElementById('fw-fecha').textContent = nextDateObj.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
      document.getElementById('fw-tipo').innerHTML = `Tipo: ${nextFeriado.tipo.toUpperCase()} &middot; <span style="text-decoration:underline;">Tocar para ver todos</span>`;
      document.getElementById('fw-dias').textContent = diffDays;
    } else {
      document.getElementById('fw-nombre').textContent = "No hay más feriados.";
      document.getElementById('fw-dias').textContent = "0";
    }
    
    // Render Full Calendar
    let htmlStr = '';
    const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    data.forEach(f => {
      const [y, m, d] = f.fecha.split('-');
      const fDate = new Date(y, m - 1, d);
      const passed = fDate < today ? "opacity:0.4;" : "";
      const isNext = (nextDateObj && fDate.getTime() === nextDateObj.getTime()) ? "border-left: 3px solid var(--success-text); padding-left: 8px;" : "";
      
      htmlStr += `<div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px dashed var(--card-border); ${passed} ${isNext}">
        <div>
          <strong style="color:var(--text-primary); font-size:0.9rem;">${f.nombre}</strong><br>
          <span style="font-size:0.75rem; color:var(--text-secondary); text-transform:uppercase; font-weight:600;">${f.tipo}</span>
        </div>
        <div style="text-align:right;">
          <strong style="color:var(--accent-base)">${parseInt(d)} ${meses[parseInt(m)-1]}</strong>
        </div>
      </div>`;
    });
    document.getElementById('feriados-container').innerHTML = htmlStr;
    
  } catch (e) {
    document.getElementById('fw-nombre').textContent = "Error API";
  }
}

// --- API: DOLARES ---
let cotizaciones = { tarjeta: 1680, blue: 1260, mep:1080 }; 

async function fetchDolares() {
  try {
    const res = await fetch('https://dolarapi.com/v1/dolares');
    const data = await res.json();
    
    const updateCard = (casa, eleId) => {
      const item = data.find(d => d.casa === casa);
      if(item) {
        document.getElementById('d-' + eleId).textContent = '$' + item.venta;
        document.getElementById('var-' + eleId).innerHTML = `<i class="ph ph-check-circle"></i> Online`;
        if (casa === 'tarjeta') cotizaciones.tarjeta = item.venta;
        if (casa === 'blue') cotizaciones.blue = item.venta;
        if (casa === 'mep') cotizaciones.mep = item.venta;
      }
    };
    
    updateCard('oficial', 'oficial');
    updateCard('blue', 'blue');
    updateCard('bolsa', 'mep');
    updateCard('contadoconliqui', 'ccl');
    updateCard('tarjeta', 'tarjeta');
    updateCard('cripto', 'cripto');
    
    const d = new Date();
    document.getElementById('dolar-fecha').textContent = 'Actualizado: ' + d.toLocaleTimeString('es-AR');
    document.getElementById('quick-blue').textContent = '$' + cotizaciones.blue;
    
  } catch (e) {
    document.getElementById('dolar-fecha').textContent = 'Mostrando valores locales fallback.';
    document.getElementById('quick-blue').textContent = '$' + cotizaciones.blue;
  }
}

// --- LOGIC: DOLAR PURE ---
function calcPure() {
  const usd = parseFloat(document.getElementById('pure-usd').value);
  const res = document.getElementById('pure-result');
  if(!usd || isNaN(usd)) { res.classList.remove('show'); return; }
  
  // Utilizar las cotizaciones dinámicas si cargaron.
  const cMep = cotizaciones.mep || 1080;
  const cBlue = cotizaciones.blue || 1200;
  
  const compraArs = usd * cMep * 1.005; // 0.5% comisiones broker
  const ventaArs = usd * cBlue;
  const ganancia = ventaArs - compraArs;
  
  document.getElementById('pure-ganancia').textContent = fmt(ganancia);
  if (ganancia <= 0) {
    document.getElementById('pure-ganancia').style.color = "var(--danger-text)";
    document.getElementById('pure-detalle').textContent = "Da pérdida. El MEP está muy caro respecto al Blue.";
  } else {
    document.getElementById('pure-ganancia').style.color = "var(--accent-text)";
    document.getElementById('pure-detalle').textContent = `Comprás MEP a $${cMep} y vendés Blue a $${cBlue} (descartando comisiones).`;
  }
  res.classList.add('show');
}

// --- LOGIC: STREAMING ---
function calcStreaming() {
  const usd = parseFloat(document.getElementById('stream-usd').value);
  const res = document.getElementById('stream-result');
  if (!usd || isNaN(usd)) { res.classList.remove('show'); return; }
  const total = usd * cotizaciones.tarjeta;
  document.getElementById('stream-ars').textContent = fmt(total);
  res.classList.add('show');
}

// --- LOGIC: FINANZAS (RENDIMIENTOS DIARIOS) ---
function calcInversion() {
  const monto = parseFloat(document.getElementById('inv-monto').value);
  const dias = parseInt(document.getElementById('inv-dias').value);
  const res = document.getElementById('inv-result');
  if (!monto || !dias || isNaN(monto) || isNaN(dias)) { res.classList.remove('show'); return; }
  
  const calcRendimiento = (tna) => monto + (monto * (tna / 100) * (dias / 365));
  
  document.getElementById('inv-pf').textContent = fmt(calcRendimiento(35));
  document.getElementById('inv-mp').textContent = fmt(calcRendimiento(32));
  document.getElementById('inv-pp').textContent = fmt(calcRendimiento(34));
  document.getElementById('inv-nx').textContent = fmt(calcRendimiento(42));
  res.classList.add('show');
}

// --- LOGIC: CUOTAS VS CONTADO ---
function calcCvc() {
  const contado = parseFloat(document.getElementById('cvc-contado').value);
  const cuotas = parseFloat(document.getElementById('cvc-cuotas').value);
  const cant = parseInt(document.getElementById('cvc-cant').value);
  const tna = parseFloat(document.getElementById('cvc-inf').value);
  const res = document.getElementById('cvc-result');
  if(!contado || !cuotas || !cant || isNaN(contado) || isNaN(cuotas)) { res.classList.remove('show'); return; }
  
  // TNA to TEA equivalent periods simplified for fast understanding.
  const inflacionTotalEstimada = (tna/100) * (cant/12);
  const valorPresenteCuotas = cuotas / (1 + inflacionTotalEstimada);
  
  if (valorPresenteCuotas < contado) {
    document.getElementById('cvc-veredicto').textContent = "PAGÁ EN CUOTAS";
    document.getElementById('cvc-veredicto').style.color = "var(--success-text)";
    document.getElementById('cvc-detalle').textContent = `Invertir esos $${Math.round(contado).toLocaleString('es-AR')} al ${tna}% TNA te cubre las cuotas y te sobra.`;
  } else {
    document.getElementById('cvc-veredicto').textContent = "PAGÁ AL CONTADO";
    document.getElementById('cvc-veredicto').style.color = "var(--danger-text)";
    document.getElementById('cvc-detalle').textContent = `Te están cobrando más recargo que lo que podés ganarle a esa plata en ${cant} meses.`;
  }
  res.classList.add('show');
}

// --- LOGIC: INFLACION ---
const factoresInflacion = { 2019:30, 2020:22, 2021:15, 2022:8, 2023:4, 2024:1.8, 2025:1 };
function calcInflacion() {
  const monto = parseFloat(document.getElementById('inf-monto').value);
  const anio = parseInt(document.getElementById('inf-anio').value);
  const res = document.getElementById('inf-result');
  if (!monto || isNaN(monto)) { res.classList.remove('show'); return; }
  
  const factor = factoresInflacion[anio] || 1;
  document.getElementById('inf-valor').textContent = fmt(monto * factor);
  res.classList.add('show');
}

// --- LOGIC: SALARIO DEPENDIENTE ---
function calcSalario() {
  const bruto = parseFloat(document.getElementById('sal-bruto').value);
  const res = document.getElementById('sal-result');
  if (!bruto || isNaN(bruto)) { res.classList.remove('show'); return; }
  
  const jub = bruto * 0.11;
  const os = bruto * 0.03;
  const anss = bruto * 0.03; // Correcting rule (OS is 3, Ley differs)
  const totalDesc = jub + os + anss;
  const neto = bruto - totalDesc;
  
  document.getElementById('sal-jub').textContent = '-' + fmt(jub);
  document.getElementById('sal-os').textContent = '-' + fmt(os + anss);
  document.getElementById('sal-neto').textContent = fmt(neto);
  res.classList.add('show');
}

// --- LOGIC: AGUINALDO ---
function calcAguinaldo() {
  const sueldo = parseFloat(document.getElementById('sac-sueldo').value);
  const meses = parseInt(document.getElementById('sac-meses').value);
  const res = document.getElementById('sac-result');
  if (!sueldo || isNaN(sueldo) || !meses || isNaN(meses)) { res.classList.remove('show'); return; }
  
  const sac = (sueldo / 12) * meses;
  document.getElementById('sac-total').textContent = fmt(sac);
  res.classList.add('show');
}

// --- LOGIC: MONOTRIBUTO BAR PROGRESS ---
function calcMonotributo() {
  const an = parseFloat(document.getElementById('mono-ingreso').value);
  const res = document.getElementById('mono-result');
  if(!an || isNaN(an)) { res.classList.remove('show'); return; }
  
  const limits = [
    {cat:'A', lim:6450000, fee:26600},
    {cat:'B', lim:9450000, fee:30280},
    {cat:'C', lim:13250000, fee:35458},
    {cat:'D', lim:16450000, fee:45443},
    {cat:'E', lim:20600000, fee:64348},
    {cat:'F', lim:24800000, fee:80983},
    {cat:'G', lim:29000000, fee:89697},
    {cat:'H', lim:44000000, fee:161959}
  ];
  
  let current = limits[0];
  for(let i=0; i<limits.length; i++) {
    if(an <= limits[i].lim) {
      current = limits[i];
      break;
    }
  }
  
  let pct = (an / current.lim) * 100;
  if(pct > 100) pct = 100;
  
  document.getElementById('mono-txt-cat').textContent = `Facturando en Categoría ${current.cat}`;
  document.getElementById('mono-limite').textContent = 'Top: $' + current.lim.toLocaleString('es-AR');
  document.getElementById('mono-bar').style.width = pct + '%';
  document.getElementById('mono-cuota').textContent = '$' + current.fee.toLocaleString('es-AR');
  
  if (pct > 85) { document.getElementById('mono-bar').style.background = 'var(--danger-text)'; }
  else { document.getElementById('mono-bar').style.background = 'var(--warn-text)'; }
  
  res.classList.add('show');
}

// --- LOGIC: TRANSPORTE Y RUTA ---
function calcRuta() {
  const km = parseFloat(document.getElementById('ruta-km').value);
  const cons = parseFloat(document.getElementById('ruta-cons').value);
  const nafta = parseFloat(document.getElementById('ruta-nafta').value);
  const peaje = parseFloat(document.getElementById('ruta-peajes').value);
  const res = document.getElementById('ruta-result');
  if(!km || !cons || isNaN(km) || isNaN(cons)) { res.classList.remove('show'); return; }
  
  const litros = (km / 100) * cons;
  const costoNafta = litros * nafta;
  const valPeaje = isNaN(peaje) ? 0 : peaje;
  const total = costoNafta + valPeaje;
  
  document.getElementById('ruta-total').textContent = fmt(total);
  document.getElementById('ruta-litros').textContent = `Gasto de Nafta: ${fmt(costoNafta)} (${litros.toFixed(1)} Litros) | Peajes: ${fmt(valPeaje)}`;
  res.classList.add('show');
}
