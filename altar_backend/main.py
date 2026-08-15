import sys
import os
import uvicorn
from dotenv import load_dotenv
from core.taxonomia import DOMINIOS_VALIDOS
from core.schemas import ApiKeyPayload
from fastapi.responses import FileResponse, JSONResponse
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from routers import inference, ingestion, laplace, osario

app = FastAPI(title="Altar del Ánima de Tinta")

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True, 
    allow_methods=["*"], allow_headers=["*"]
)

# Inyección de submódulos
app.include_router(inference.router)
app.include_router(ingestion.router)
app.include_router(laplace.router) 
app.include_router(osario.router)


@app.get("/api/estado-nucleo")
async def verificar_estado_nucleo():
    load_dotenv()
    return {"status": "success", "api_key_configured": bool(os.getenv("GEMINI_API_KEY"))}

@app.get("/api/taxonomia")
async def obtener_taxonomia():
    return JSONResponse(
        content={"status": "success", "data": DOMINIOS_VALIDOS},
        headers={"Cache-Control": "no-store"}
    )

@app.post("/api/configurar-nucleo")
async def configurar_nucleo(payload: ApiKeyPayload):
    llave = payload.api_key.strip()
    if not llave: raise HTTPException(status_code=400, detail="Entropía insuficiente.")
    try:
        with open(".env", "w") as f: f.write(f"GEMINI_API_KEY={llave}\n")
        load_dotenv()
        return {"status": "success", "message": "Núcleo cognitivo enlazado."}
    except Exception:
        raise HTTPException(status_code=500, detail="Fallo I/O.")

def obtener_ruta_base():
    if getattr(sys, 'frozen', False): return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))

ruta_web = os.path.join(obtener_ruta_base(), "web_build")
if os.path.exists(ruta_web):
    app.mount("/assets", StaticFiles(directory=os.path.join(ruta_web, "assets")), name="assets")
    @app.get("/{catchall:path}")
    def servir_interfaz_web(catchall: str):
        return FileResponse(os.path.join(ruta_web, "index.html"))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)