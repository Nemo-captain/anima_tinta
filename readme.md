# ✒️ Ánima de Tinta

**El primer demonio de la Suite Ánimas.** 
Es un ente ciego diseñado para operar desde el navegador. Se alimenta exclusivamente de la tinta (texto denso) que extraes del tejido web. Al asimilarla, expande un hipocampo matemático en el disco duro local. No olvida nada. No perdona errores de sintaxis. 

## ⚙️ Arquitectura 

El Ánima opera bajo un modelo Cliente-Servidor desacoplado, garantizando que el almacenamiento vectorial nunca abandone la máquina anfitriona.

*   **El Daemon (Backend):** Servidor asíncrono construido con `FastAPI` y `Uvicorn`. Empaquetado como un binario estático.
*   **Base de Datos Vectorial:** `ChromaDB` nativo. Vectorización in-house delegada a CPU mediante `Sentence-Transformers` (`all-MiniLM-L6-v2`).
*   **Sensor Óptico (Frontend):** Extensión de navegador nativa basada en `Manifest V3`. Despliega inyecciones de contenido para extraer jerarquías HTML puras y hashear el estado de la página.
*   **Corteza de Síntesis:** Inferencia delegada a `Gemini 3.5 Flash` bajo restricciones de System Prompt para supresión absoluta de alucinaciones (RAG Estricto).

## 🕯️ Ritual de Invocación y Despliegue

Para utilizar la herramienta sin compilar el código fuente, dirígete a la pestaña **[Releases]** de este repositorio y descarga el último artefacto `Anima_Tinta_vX.zip`. Extrae el contenido en una carpeta fija de tu sistema (ej. `C:\Herramientas\Anima`).

### 1. Forjar el Contrato (Obtención de la API Key)
El Daemon requiere acceso al motor cognitivo de Google. 
*   Dirígete a [Google AI Studio](https://aistudio.google.com/).
*   Inicia sesión con tu cuenta de Google y busca la sección **"Get API key"**.
*   Haz clic en "Create API key", genera una nueva clave y cópiala.

### 2. Inyección del Sensor (Navegador)
Debes forzar al navegador a aceptar la extensión local.
*   Abre tu navegador (Chrome, Edge, Brave).
*   Escribe en la barra de direcciones de URL: `chrome://extensions/` (o `edge://extensions/`).
*   En la esquina superior derecha, activa el interruptor que dice **"Modo de desarrollador"** (Developer mode).
*   Aparecerá un nuevo menú superior. Haz clic en el botón **"Cargar descomprimida"** (Load unpacked) o **"Cargar extensión sin empaquetar"**.
*   Selecciona la carpeta `sensor_web` que vino dentro del `.zip`. El ícono del Ánima quedará anclado en tus extensiones.

### 3. El Despertar del Daemon
*   Ve a la carpeta donde extrajiste el `.zip` y haz doble clic en el archivo `Altar_Tinta.exe`.
*   Aparecerá una consola negra. Al detectar un entorno virgen, el sistema detendrá la ejecución y te pedirá tu credencial.
*   Pega tu `GEMINI_API_KEY` (del paso 1) y presiona *Enter*. 
*   El Daemon creará su entorno y el servidor despertará en el puerto `127.0.0.1:8000`. No cierres esta ventana mientras investigues.

### 4. La Alimentación
Con la consola negra ejecutándose en segundo plano, navega a un artículo denso en tu navegador, abre el popup de la extensión y presiona *Asimilar Contexto*.

## 🛠️ Reensamblaje (Guía de Compilación para Desarrolladores)

Si clonas el repositorio, alteras el código fuente y requieres forjar un nuevo ejecutable `.exe`, el empaquetado exige manejo de dependencias dinámicas para evitar el colapso del motor de Rust y Uvicorn.

Activa el entorno virtual (`venv`) e invoca el ensamblador absoluto de PyInstaller:

```cmd
pyinstaller --name "Altar_Tinta" --onefile --collect-all chromadb --hidden-import="uvicorn.logging" --hidden-import="uvicorn.loops" --hidden-import="uvicorn.loops.auto" --hidden-import="uvicorn.protocols.http.auto" --hidden-import="uvicorn.protocols.websockets.auto" --hidden-import="uvicorn.lifespan.on" main.py