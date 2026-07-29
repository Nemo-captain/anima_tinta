@echo off
title Altar del Anima
color 0c

echo [*] Iniciando diagnostico del sistema...

:: 1. Escaneo lineal (sin parentesis para evitar colisiones del parser)
python --version >nul 2>&1
if %errorlevel% == 0 goto set_python

python3 --version >nul 2>&1
if %errorlevel% == 0 goto set_python3

:: 2. Si llega aqui, el nucleo realmente no existe en el PATH
echo [-] FATAL: Nucleo de Python no detectado. 
echo [-] Revisa la configuracion de Windows o reinstala marcando "Add to PATH".
pause
exit /b

:: 3. Asignacion de punteros
:set_python
set PY_CMD=python
goto verificar_entorno

:set_python3
set PY_CMD=python3
goto verificar_entorno

:: 4. Validacion del Hiperespacio
:verificar_entorno
echo [+] Nucleo detectado exitosamente: %PY_CMD%

if exist "altar_backend\venv\Scripts\activate.bat" goto iniciar_servidor

echo [*] Construyendo hiperespacio (venv)...
%PY_CMD% -m venv altar_backend\venv

echo [*] Instalando dependencias en el entorno asilado...
call altar_backend\venv\Scripts\activate.bat
pip install -r altar_backend\requirements.txt

:: 5. Secuencia de Arranque
:iniciar_servidor
echo [*] Conectando al hiperespacio...
call altar_backend\venv\Scripts\activate.bat

echo [*] Despertando al Anima...
cd altar_backend
uvicorn main:app --host 127.0.0.1 --port 8000
pause