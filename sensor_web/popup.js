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