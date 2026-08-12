@echo off
title Altar del Anima
color 0c

echo [*] Iniciando diagnostico del sistema...

:: 1. Verificacion de Motor Embebido (Prioridad 1)
if exist "%~dp0python_core\python.exe" (
    set PY_CMD="%~dp0python_core\python.exe"
    echo [+] Motor embebido detectado: python_core
    goto verificar_entorno
)

:: 2. Escaneo lineal en PATH de Windows (Prioridad 2)
echo [*] Motor embebido no encontrado. Escaneando PATH global...
python --version >nul 2>&1
if %errorlevel% == 0 goto set_python

python3 --version >nul 2>&1
if %errorlevel% == 0 goto set_python3

:: 3. Fallo critico
echo [-] FATAL: Nucleo de Python no detectado ni local ni globalmente. 
pause
exit /b

:set_python
set PY_CMD=python
goto verificar_entorno

:set_python3
set PY_CMD=python3
goto verificar_entorno

:: 4. Validacion del Hiperespacio
:verificar_entorno
if exist "altar_backend\venv\Scripts\activate.bat" goto iniciar_servidor

echo [*] Construyendo hiperespacio (venv) usando %PY_CMD%...
%PY_CMD% -m venv altar_backend\venv

echo [*] Instalando dependencias en el entorno asilado...
call altar_backend\venv\Scripts\activate.bat
:: Usa get-pip si pip no esta instalado en el venv por defecto
if exist "get-pip.py" python get-pip.py >nul 2>&1
pip install -r altar_backend\requirements.txt

:: 5. Secuencia de Arranque
:iniciar_servidor
echo [*] Conectando al hiperespacio...
call altar_backend\venv\Scripts\activate.bat

echo [*] Despertando al Anima...
cd altar_backend
uvicorn main:app --host 127.0.0.1 --port 8000
pause