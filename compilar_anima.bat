@echo off
title Pipeline CI/CD - Altar del Anima
color 0b

echo [*] Iniciando Pipeline de Integracion y Despliegue...
echo ===================================================

:: 1. COMPILACION (Build)
echo [*] Fase 1: Transpilacion del Frontend (React/Vite)
cd altar_frontend
call npm run build
if %errorlevel% neq 0 (
    color 0c
    echo [-] ERROR FATAL: Fallo en la compilacion de React. Revisa los logs.
    cd ..
    pause
    exit /b %errorlevel%
)
cd ..
echo [+] Frontend transpilado con exito.

:: 2. INTEGRACION (Deploy local)
echo [*] Fase 2: Purgando y migrando artefactos de produccion...
if exist "altar_backend\web_build" rmdir /s /q "altar_backend\web_build"
mkdir "altar_backend\web_build"
xcopy /E /I /Y "altar_frontend\dist\*" "altar_backend\web_build\" >nul
echo [+] Artefactos inyectados en el backend.

:: 3. CONTROL DE VERSIONES (Git)
echo ===================================================
echo [*] Fase 3: Sincronizacion de Control de Versiones
echo.
git status -s
echo.

:: Input interactivo para el commit
set /p COMMIT_MSG="[?] Ingresa el mensaje del commit (ej. feat: motor de renderizado): "
if "%COMMIT_MSG%"=="" (
    set COMMIT_MSG="chore: actualizacion automatizada del pipeline"
)

:: Input interactivo para el Tag (SemVer)
set /p VERSION_TAG="[?] Ingresa el tag de la version (ej. v2.1.0) [Deja vacio para omitir]: "

echo [*] Ejecutando transacciones en Git...
git add .
git commit -m "%COMMIT_MSG%"

if not "%VERSION_TAG%"=="" (
    git tag -a %VERSION_TAG% -m "Release %VERSION_TAG%: %COMMIT_MSG%"
    echo [+] Tag %VERSION_TAG% sellado localmente.
)

:: 4. DESPLIEGUE REMOTO
echo [*] Empujando cambios al repositorio remoto...
git push origin main

if not "%VERSION_TAG%"=="" (
    git push origin %VERSION_TAG%
)

echo ===================================================
echo [+] Pipeline completado exitosamente. El hiperespacio esta en linea.
color 0a
pause