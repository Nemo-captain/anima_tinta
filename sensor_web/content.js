(async function() {
    const { anima_domain, anima_subdomain } = await chrome.storage.local.get(['anima_domain', 'anima_subdomain']);

    if (!anima_domain || !anima_subdomain) {
        alert("No hay una categoría seleccionada. Abre el popup, verifica que el backend esté conectado y elige un dominio/subdominio antes de asimilar.");
        return;
    }

    const domain = anima_domain;
    const subdomain = anima_subdomain;

    // 1. Extracción (El Nervio Óptico)
    const container = document.querySelector('article, main, .mw-parser-output, .entry-content, .post-content') || document.body;
    const nodes = container.querySelectorAll('h1, h2, h3, p, blockquote, li');
    let textVectors = [];

    nodes.forEach(node => {
        if (node.closest('nav, footer, aside, .toc')) return;
        let cleanText = node.innerText.trim();

        if (['H1', 'H2', 'H3'].includes(node.tagName) && cleanText.length > 0) {
            textVectors.push(`\n[${cleanText}]`);
        } else if (cleanText.length > 40) {
            textVectors.push(cleanText);
        }
    });

    const raw_text = textVectors.join('\n');

    if (raw_text.length === 0) {
        console.error("El Ánima de Tinta no encontró nodos válidos para extraer.");
        return;
    }

    // 2. Criptografía (Hash de Estado SHA-256)
    const encoder = new TextEncoder();
    const data = encoder.encode(raw_text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const content_hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // 3. Ensamblaje del Contrato de Datos (El JSON)
    const payloadJSON = {
        document_metadata: {
            title: document.title,
            source_url: window.location.href,
            extraction_date: new Date().toISOString(),
            content_hash: content_hash,
            taxonomy: {
                domain: domain,
                subdomain: subdomain,
                tags: ["anima_tinta", "captura_web"]
            },
            access_control: {
                level: "private",
                owner: "investigador_local"
            }
        },
        payload: {
            raw_text: raw_text,
            node_count: textVectors.length,
            char_length: raw_text.length
        }
    };

    // 4. El Disparo a través de la Red (POST al Altar)
    console.log("=== ÁNIMA DE TINTA: CANALIZANDO TINTA AL ALTAR ===");

    try {
        const response = await fetch('http://127.0.0.1:8000/asimilar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payloadJSON)
        });

        if (response.ok) {
            const responseData = await response.json();
            console.log("Respuesta del Servidor:", responseData);
            alert(`Tinta canalizada con éxito. ${textVectors.length} nodos entregados al Daemon.`);
        } else {
            const errorData = await response.json().catch(() => ({}));
            console.error("El Altar rechazó la ofrenda. Código de error HTTP:", response.status, errorData);
            alert(`El Altar rechazó la información: ${errorData.detail || response.status}`);
        }
    } catch (error) {
        console.error("Fallo de red fatal:", error);
        alert("Error de red. ¿Estás seguro de que Uvicorn sigue corriendo en el puerto 8000?");
    }
})();