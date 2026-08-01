from fastapi import APIRouter, HTTPException
from db.telemetry import obtener_telemetria_sistema

router = APIRouter()

@router.get("/api/telemetria")
async def obtener_telemetria():
    try:
        return obtener_telemetria_sistema()
    except Exception as e:
        print(f"[-] Fallo en el Ojo de Laplace: {e}")
        raise HTTPException(status_code=500, detail="Error interno al calcular telemetría.")