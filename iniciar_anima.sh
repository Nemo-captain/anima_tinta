#!/bin/bash
# Secuencia de Ignición para entornos POSIX (Linux, macOS, Git Bash)

echo "==================================================="
echo "       DESPERTANDO AL ÁNIMA DE TINTA (v2.0.0)"
echo "==================================================="
echo ""

echo "[*] Escaneando el sistema en busca del motor de Python..."
# Verificamos si python o python3 están disponibles
if ! command -v python3 &> /dev/null && ! command -v python &> /dev/null; then
    echo "[-] FATAL: El núcleo de Python no se encuentra en el PATH."
    exit 1
fi

# Detectar el binario correcto
PYTHON_CMD="python"
if command -v python3 &> /dev/null; then
    PYTHON_CMD="python3"
fi

if [ ! -d "altar_backend/venv/" ]; then
    echo "[*] Construyendo el hiperespacio local (Entorno Virtual)..."
    $PYTHON_CMD -m venv altar_backend/venv
    
    echo "[*] Inyectando tensores y dependencias de visión..."
    # Tolerancia dual: GitBash en Windows usa Scripts/, Linux/Mac usa bin/
    source altar_backend/venv/Scripts/activate 2>/dev/null || source altar_backend/venv/bin/activate
    pip install -r altar_backend/requirements.txt
    
    echo "[*] Revestimiento completado."
else
    echo "[*] Hiperespacio detectado. Conectando al entorno virtual..."
    source altar_backend/venv/Scripts/activate 2>/dev/null || source altar_backend/venv/bin/activate
fi

echo ""
echo "[*] Encendiendo el Daemon..."
cd altar_backend
uvicorn main:app --host 127.0.0.1 --port 8000