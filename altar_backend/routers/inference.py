import os
import json
from fastapi import APIRouter, HTTPException
from core.schemas import ConsultaInfo, DogmasPayload
from db.vector_store import consultar_conocimiento, extraer_mar_de_tinta
from llm.engine import sintetizar_respuesta

router = APIRouter()

RUTA_DOGMAS = os.path.join(os.path.dirname(os.path.dirname(__file__)), "core", "dogmas.json")

DOGMAS_DEFAULT = {
    "system_prompt": "Eres el Ánima de Tinta, una entidad de síntesis forjada para extraer la verdad de los datos.",
    "temperatura": 0.1,
    "tolerancia": 0.25
}

def registrar_telemetria(tension: float, ceguera: bool):
    from datetime import datetime, timezone
    ruta_stats = os.path.join(os.path.dirname(os.path.dirname(__file__)), "core", "stats.json")
    try:
        stats = {"total_invocaciones": 0, "ultima_invocacion": "Nunca", "cegueras": 0, "tension_acumulada": 0.0, "consultas_exitosas": 0}
        if os.path.exists(ruta_stats):
            with open(ruta_stats, "r", encoding="utf-8") as f:
                stats.update(json.load(f))

        stats["total_invocaciones"] += 1
        stats["ultima_invocacion"] = datetime.now(timezone.utc).isoformat()
        
        if ceguera:
            stats["cegueras"] += 1
        else:
            stats["consultas_exitosas"] += 1
            stats["tension_acumulada"] += tension

        with open(ruta_stats, "w", encoding="utf-8") as f:
            json.dump(stats, f)
    except Exception as e:
        print(f"[-] Fallo en tracker de telemetría: {e}")

@router.get("/api/dogmas")
async def obtener_dogmas():
    if not os.path.exists(RUTA_DOGMAS):
        with open(RUTA_DOGMAS, "w", encoding="utf-8") as f:
            json.dump(DOGMAS_DEFAULT, f, indent=4, ensure_ascii=False)
        return {"status": "success", "data": DOGMAS_DEFAULT}
    try:
        with open(RUTA_DOGMAS, "r", encoding="utf-8") as f:
            return {"status": "success", "data": json.load(f)}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Corrupción en dogmas.json.")

@router.post("/api/dogmas")
async def sellar_dogmas(payload: DogmasPayload):
    try:
        with open(RUTA_DOGMAS, "w", encoding="utf-8") as f:
            json.dump(payload.model_dump(), f, indent=4, ensure_ascii=False)
        return {"status": "success", "message": "Leyes de invocación actualizadas."}
    except Exception:
        raise HTTPException(status_code=500, detail="Fallo de I/O al persistir el pacto.")

@router.post("/consultar")
async def consultar_daemon(consulta: ConsultaInfo):
    print(f"\n[*] INVOCACIÓN RECIBIDA: '{consulta.pregunta}'")
    tension_promedio = 0.0
    ceguera = False

    try:
        with open(RUTA_DOGMAS, "r", encoding="utf-8") as f: dogmas = json.load(f)
        resultados = consultar_conocimiento(consulta.pregunta, consulta.nodos, float(dogmas.get("tolerancia", 0.25)))
        
        if not resultados:
             ceguera = True
             registrar_telemetria(tension_promedio, ceguera)
             raise HTTPException(status_code=404, detail="Incertidumbre máxima. Umbral no superado.")
             
        distancias = resultados.get("distancias", [])
        if distancias:
            tension_promedio = sum(distancias) / len(distancias)

        respuesta_final = sintetizar_respuesta(consulta.pregunta, resultados['textos'], resultados['metadatos'], dogmas)
        
        if "La tinta es insuficiente" in respuesta_final:
            ceguera = True
            
        registrar_telemetria(tension_promedio, ceguera)

        return {"status": "success", "data": {"respuesta": respuesta_final, "fuentes": resultados['metadatos']}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Fallo en inferencia.")

@router.get("/api/altar/mar-de-tinta")
async def invocar_mar_de_tinta():
    grafo = extraer_mar_de_tinta()
    if not grafo: raise HTTPException(status_code=500, detail="Fallo al materializar hiperespacio.")
    return {"status": "success", "data": grafo}