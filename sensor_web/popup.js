// ==========================================
// MÓDULO DE INGESTA (ESCRITURA)
// ==========================================
document.getElementById('extractBtn').addEventListener('click', async () => {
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

  // Validación de entrada (evitar enviar strings vacíos al backend)
  if (!queryInput.trim()) return;

  // Actualización de estado en la UI (Feedback visual al usuario)
  responseArea.style.display = 'block';
  responseArea.innerHTML = '<span style="color: #8b949e;"><i>Calculando vectores e invocando al LLM...</i></span>';
  statusIndicator.innerText = 'Estado: Procesando...';

  try {
    // El equivalente exacto a nuestro comando curl -X POST
    const res = await fetch('http://127.0.0.1:8000/consultar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        pregunta: queryInput,
        nodos: 3
      })
    });

    const json = await res.json();

    if (json.status === "success") {
      // Reemplazamos los saltos de línea del LLM (\n) por etiquetas HTML (<br>)
      const formatedResponse = json.data.respuesta.replace(/\n/g, '<br>');
      responseArea.innerHTML = formatedResponse;
      statusIndicator.innerText = 'Estado: Satisfecha';
    } else {
      // Manejo de errores controlados por nuestro backend (ej. 404 No encontrado)
      responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error del motor: ${json.detail}</span>`;
      statusIndicator.innerText = 'Estado: Anomalía';
    }

  } catch (error) {
    // Manejo de caídas de capa de red (ej. Uvicorn está apagado)
    responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error Crítico: El Altar (Backend) está desconectado. Verifica que Uvicorn esté corriendo.</span>`;
    statusIndicator.innerText = 'Estado: Desconectada';
  }
});

// ==========================================
// PUENTE DE ENRUTAMIENTO HACIA EL ALTAR (REACT)
// ==========================================
document.getElementById('btn-abrir-altar').addEventListener('click', () => {
  // En producción, el demonio Python sirve la interfaz en el puerto 8000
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
const dropText = document.getElementById('dropText');

// 1. Clic para abrir el explorador de archivos nativo
dropZone.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', async (e) => {
  if (e.target.files.length > 0) {
    await procesarArchivoPDF(e.target.files[0]);
  }
});

// 2. Eventos de Arrastre (Drag and Drop)
['dragenter', 'dragover'].forEach(eventName => {
  dropZone.addEventListener(eventName, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('dragover');
  }, false);
});

['dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('dragover');
  }, false);
});

dropZone.addEventListener('drop', async (e) => {
  const dt = e.dataTransfer;
  const files = dt.files;
  if (files.length > 0) {
    await procesarArchivoPDF(files[0]);
  }
});

// 3. Función de Transmisión HTTP (Multipart/Form-Data)
async function procesarArchivoPDF(file) {
  const statusIndicator = document.getElementById('statusIndicator');
  const responseArea = document.getElementById('responseArea');

  if (!file.name.toLowerCase().endsWith('.pdf')) {
    alert("El contenedor debe ser estrictamente un archivo PDF.");
    return;
  }

  responseArea.style.display = 'block';
  responseArea.innerHTML = `<span style="color: #8b949e;"><i>Canalizando binario '${file.name}' al Nervio Óptico...</i></span>`;
  statusIndicator.innerText = 'Estado: Ingesta PDF...';

  const formData = new FormData();
  formData.append('archivo', file);

  try {
    const res = await fetch('http://127.0.0.1:8000/api/asimilar-pdf', {
      method: 'POST',
      body: formData // Importante: No definir Content-Type manual, fetch lo calcula con el boundary
    });

    const json = await res.json();

    if (res.ok && json.status === "success") {
      responseArea.innerHTML = `<span style="color: #56d364;">[+] ${json.mensaje}</span>`;
      statusIndicator.innerText = 'Estado: Satisfecha';
    } else {
      responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error: ${json.error || 'Fallo desconocido'}</span>`;
      statusIndicator.innerText = 'Estado: Anomalía';
    }
  } catch (error) {
    responseArea.innerHTML = `<span style="color: #ff7b72;">[!] Error de red: El Altar está desconectado.</span>`;
    statusIndicator.innerText = 'Estado: Desconectada';
  }
}