// ==========================================
// MÓDULO DE TAXONOMÍA (Fuente única desde el backend)
// ==========================================
let taxonomiaCache = {};

async function cargarTaxonomia() {
  const domainSelect = document.getElementById('domainSelect');
  const subdomainSelect = document.getElementById('subdomainSelect');
  try {
    const res = await fetch('http://127.0.0.1:8000/api/taxonomia', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`El backend respondió ${res.status} en /api/taxonomia`);
    }
    const json = await res.json();
    taxonomiaCache = json.data;

    domainSelect.innerHTML = '';
    Object.keys(taxonomiaCache).forEach(domain => {
      const opt = document.createElement('option');
      opt.value = domain;
      opt.textContent = domain;
      domainSelect.appendChild(opt);
    });

    actualizarSubdominios();
    domainSelect.addEventListener('change', actualizarSubdominios);
  } catch (error) {
    domainSelect.innerHTML = '<option value="">[!] Error de taxonomía</option>';
    console.error("No se pudo cargar la taxonomía:", error);  // ahora sí verás el motivo real en consola
  }
}

function actualizarSubdominios() {
  const domainSelect = document.getElementById('domainSelect');
  const subdomainSelect = document.getElementById('subdomainSelect');
  const subdominios = taxonomiaCache[domainSelect.value] || [];

  subdomainSelect.innerHTML = '';
  if (subdominios.length === 0) {
    const opt = document.createElement('option');
    opt.value = "general";
    opt.textContent = "general";
    subdomainSelect.appendChild(opt);
  } else {
    subdominios.forEach(sub => {
      const opt = document.createElement('option');
      opt.value = sub;
      opt.textContent = sub;
      subdomainSelect.appendChild(opt);
    });
  }
}

document.addEventListener('DOMContentLoaded', cargarTaxonomia);

// ==========================================
// MÓDULO DE INGESTA (ESCRITURA)
// ==========================================
document.getElementById('extractBtn').addEventListener('click', async () => {
  const domain = document.getElementById('domainSelect').value;
  const subdomain = document.getElementById('subdomainSelect').value;

  // Guardamos la selección para que content.js la lea al ejecutarse
  await chrome.storage.local.set({ anima_domain: domain, anima_subdomain: subdomain });

  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
});

// ==========================================
// MÓDULO DE CONSULTA (LECTURA + LLM)
// ==========================================
document.getElementById('consultBtn').addEventListener('click', async () => {
  const queryInput = document.getElementById('queryInput').value;
  const responseArea = document.getElementById('responseArea');
  const statusIndicator = document.getElementById('statusIndicator');

  if (!queryInput.trim()) return;

  responseArea.style.display = 'block';
  responseArea.innerHTML = '<span style="color: #8b949e;"><i>Calculando vectores e invocando al LLM...</i></span>';
  statusIndicator.innerText = 'Estado: Procesando...';

  try {
    const res = await fetch('http://127.0.0.1:8000/consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pregunta: queryInput, nodos: 3 })
    });

    const json = await res.json();

    if (json.status === "success") {
      const formatedResponse = json.data.respuesta.replace(/\n/g, '<br>');
      responseArea.innerHTML = formatedResponse;
      statusIndicator.innerText = 'Estado: Satisfecha';
    } else {
      responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error del motor: ${json.detail}</span>`;
      statusIndicator.innerText = 'Estado: Anomalía';
    }
  } catch (error) {
    responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error Crítico: El Altar (Backend) está desconectado. Verifica que Uvicorn esté corriendo.</span>`;
    statusIndicator.innerText = 'Estado: Desconectada';
  }
});

// ==========================================
// PUENTE DE ENRUTAMIENTO HACIA EL ALTAR (REACT)
// ==========================================
document.getElementById('btn-abrir-altar').addEventListener('click', () => {
  const targetUrl = "http://127.0.0.1:8000";
  chrome.tabs.create({ url: targetUrl }, (tab) => {
    console.log("Puerta de enlace abierta hacia el hiperespacio.");
  });
});

// ==========================================
// MÓDULO DE INGESTA BINARIA (DRAG & DROP / FILE SELECT)
// ==========================================
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

dropZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) await procesarArchivoPDF(e.target.files[0]);
});

['dragenter', 'dragover'].forEach(eventName => {
  dropZone.addEventListener(eventName, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropZone.classList.add('dragover');
  }, false);
});

['dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropZone.classList.remove('dragover');
  }, false);
});

dropZone.addEventListener('drop', async (e) => {
  const files = e.dataTransfer.files;
  if (files.length > 0) await procesarArchivoPDF(files[0]);
});

async function procesarArchivoPDF(file) {
  const statusIndicator = document.getElementById('statusIndicator');
  const responseArea = document.getElementById('responseArea');

  if (!file.name.toLowerCase().endsWith('.pdf')) {
    alert("El contenedor debe ser estrictamente un archivo PDF.");
    return;
  }

  const domain = document.getElementById('domainSelect').value;
  const subdomain = document.getElementById('subdomainSelect').value;

  responseArea.style.display = 'block';
  responseArea.innerHTML = `<span style="color: #8b949e;"><i>Canalizando binario '${file.name}' al Nervio Óptico...</i></span>`;
  statusIndicator.innerText = 'Estado: Ingesta PDF...';

  const formData = new FormData();
  formData.append('archivo', file);
  formData.append('domain', domain);
  formData.append('subdomain', subdomain);

  try {
    const res = await fetch('http://127.0.0.1:8000/api/asimilar-pdf', {
      method: 'POST',
      body: formData
    });

    const json = await res.json();

    if (res.ok && json.status === "success") {
      responseArea.innerHTML = `<span style="color: #56d364;">[+] ${json.mensaje}</span>`;
      statusIndicator.innerText = 'Estado: Satisfecha';
    } else {
      responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error: ${json.error || json.detail || 'Fallo desconocido'}</span>`;
      statusIndicator.innerText = 'Estado: Anomalía';
    }
  } catch (error) {
    responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error de red: El Altar está desconectado.</span>`;
    statusIndicator.innerText = 'Estado: Desconectada';
  }
}