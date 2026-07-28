import sys
import os
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
from database import digerir_conocimiento, consultar_conocimiento, extraer_mar_de_tinta
from llm import sintetizar_respuesta

# ---> 1. IMPORTAMOS EL MÓDULO DE BASE DE DATOS <---
from database import digerir_conocimiento

class Taxonomy(BaseModel):
    domain: str
    tags: List[str]

class AccessControl(BaseModel):
    level: str
    owner: str

class DocumentMetadata(BaseModel):
    title: str
    source_url: str
    extraction_date: str
    content_hash: str
    taxonomy: Taxonomy
    access_control: AccessControl

class Payload(BaseModel):
    raw_text: str
    node_count: int
    char_length: int

class AnimaIngest(BaseModel):
    document_metadata: DocumentMetadata
    payload: Payload

app = FastAPI(title="Altar del Ánima de Tinta")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -- Endpoint para asimilar conocimiento --
@app.post("/asimilar")
async def asimilar_conocimiento(data: AnimaIngest):
    print("\n" + "="*50)
    print("[+] TINTA RECIBIDA EN EL ALTAR")
    print(f"[*] Hash    : {data.document_metadata.content_hash}")
    
    # ---> 2. EL ACOPLAMIENTO (INYECCIÓN A CHROMADB) <---
    try:
        print("[*] Iniciando digestión vectorial...")
        # Le pasamos el objeto 'data' completo al módulo de base de datos
        exito = digerir_conocimiento(data) 
        
        if exito:
            print("[+] Conocimiento asimilado y persistido en disco.")
            print("-"*50 + "\n")
            return {"status": "success", "message": "El Daemon ha asimilado la información."}
            
    except Exception as e:
        print(f"[-] ERROR CRÍTICO DURANTE LA DIGESTIÓN: {e}")
        print("-"*50 + "\n")
        raise HTTPException(status_code=500, detail="Fallo en el motor vectorial.")

# -- Endpoint para consultar conocimiento --
class ConsultaInfo(BaseModel):
    pregunta: str
    nodos: int = 3 # Parámetro por defecto, modificable por el usuario
@app.post("/consultar")
async def consultar_daemon(consulta: ConsultaInfo):
    print("\n" + "-"*50)
    print(f"[*] INVOCACIÓN RECIBIDA: '{consulta.pregunta}'")
    
    try:
        # 1. Búsqueda Espacial (ChromaDB)
        resultados = consultar_conocimiento(consulta.pregunta, consulta.nodos)
        
        if not resultados:
             raise HTTPException(status_code=404, detail="No se encontró información relevante en el hiperespacio.")
             
        print(f"[+] {len(resultados['textos'])} nodos extraídos con éxito.")
        
        # 2. Inyección y Síntesis Cognitiva (Gemini)
        respuesta_final = sintetizar_respuesta(consulta.pregunta, resultados['textos'])
        
        print("[+] Síntesis generada con éxito.")
        print("-"*50 + "\n")
        
        # Retornamos la respuesta redactada y los metadatos (orígenes) para trazabilidad
        return {
            "status": "success",
            "data": {
                "respuesta": respuesta_final,
                "fuentes": resultados['metadatos']
            }
        }
        
    except Exception as e:
        print(f"[-] ERROR CRÍTICO EN LA EXTRACCIÓN/SÍNTESIS: {e}")
        print("-"*50 + "\n")
        raise HTTPException(status_code=500, detail="Fallo en la inferencia vectorial o síntesis.")

# -- Módulos del Altar ---------------------------------------
@app.get("/api/altar/mar-de-tinta")
async def invocar_mar_de_tinta():
    """
    Endpoint dedicado a alimentar el visor 3D del Frontend.
    """
    print("\n" + "="*50)
    print("[+] EL ALTAR SOLICITA EL MAR DE TINTA")
    
    grafo = extraer_mar_de_tinta()
    
    if not grafo:
        raise HTTPException(status_code=500, detail="Fallo al materializar el hiperespacio.")
        
    print(f"[*] {grafo['total_nodos']} nodos empaquetados para renderizado 3D.")
    print("="*50 + "\n")
    
    return {
        "status": "success",
        "data": grafo
    }

# ==========================================
# MOTOR DE SERVICIO ESTÁTICO (REACT BUILD)
# ==========================================
def obtener_ruta_base():
    """
    Resuelve la ruta absoluta dinámicamente evitando el Namespace Collision.
    """
    if getattr(sys, 'frozen', False):
        # Si estamos dentro del ejecutable compilado
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))

# Apuntamos a la nueva carpeta aislada
ruta_web = os.path.join(obtener_ruta_base(), "web_build")

if os.path.exists(ruta_web):
    ruta_assets = os.path.join(ruta_web, "assets")
    app.mount("/assets", StaticFiles(directory=ruta_assets), name="assets")
    
    @app.get("/{catchall:path}")
    def servir_interfaz_web(catchall: str):
        return FileResponse(os.path.join(ruta_web, "index.html"))
else:
    print(f"[!] ADVERTENCIA CRÍTICA: Artefacto web no encontrado en {ruta_web}.")
if __name__ == "__main__":
    print("[*] Despertanto al Ánima de Tinta...")
    uvicorn.run(app, host="127.0.0.1", port=8000)