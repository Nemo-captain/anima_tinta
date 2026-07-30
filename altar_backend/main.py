import sys
import os
import time
import json
import uvicorn
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
from database import digerir_conocimiento, consultar_conocimiento, extraer_mar_de_tinta
from llm import sintetizar_respuesta
from lector_optico import ingerir_documento_local
from database import motor_vectorial, coleccion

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

class ApiKeyPayload(BaseModel):
    api_key: str

class DogmasPayload(BaseModel):
    system_prompt: str
    temperatura: float
    tolerancia: float

app = FastAPI(title="Altar del Ánima de Tinta")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# ==========================================
# EL INCUNABLE: LEYES DE INVOCACIÓN (DOGMAS)
# ==========================================
RUTA_DOGMAS = "dogmas.json"

DOGMAS_DEFAULT = {
    "system_prompt": "Eres el Ánima de Tinta, una entidad de síntesis forjada para extraer la verdad de los datos. Tu único propósito es devorar la información proporcionada y devolver conocimiento puro y estructurado.",
    "temperatura": 0.1,
    "tolerancia": 0.25
}

@app.get("/api/dogmas")
async def obtener_dogmas():
    """
    Lee la configuración actual del disco. Si es el primer arranque (First Boot) 
    y el archivo no existe, lo genera con los valores de fábrica.
    """
    if not os.path.exists(RUTA_DOGMAS):
        print("[*] Archivo dogmas.json no detectado. Inicializando valores de fábrica...")
        with open(RUTA_DOGMAS, "w", encoding="utf-8") as f:
            json.dump(DOGMAS_DEFAULT, f, indent=4, ensure_ascii=False)
        return {"status": "success", "data": DOGMAS_DEFAULT}
    
    try:
        with open(RUTA_DOGMAS, "r", encoding="utf-8") as f:
            config_actual = json.load(f)
        return {"status": "success", "data": config_actual}
    except Exception as e:
        print(f"[-] ERROR CRÍTICO AL LEER DOGMAS: {e}")
        raise HTTPException(status_code=500, detail="Corrupción en el archivo de configuración dogmas.json.")

@app.post("/api/dogmas")
async def sellar_dogmas(payload: DogmasPayload):
    """
    Sobrescribe las leyes de invocación en el disco duro.
    """
    try:
        nueva_config = {
            "system_prompt": payload.system_prompt,
            "temperatura": payload.temperatura,
            "tolerancia": payload.tolerancia
        }
        with open(RUTA_DOGMAS, "w", encoding="utf-8") as f:
            json.dump(nueva_config, f, indent=4, ensure_ascii=False)
        
        print("[+] Nuevo pacto (Dogmas) sellado en disco con éxito.")
        return {"status": "success", "message": "Leyes de invocación actualizadas en el núcleo."}
    except Exception as e:
        print(f"[-] ERROR DE I/O AL GUARDAR DOGMAS: {e}")
        raise HTTPException(status_code=500, detail="Fallo de I/O al persistir el pacto en el disco.")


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
        # 1. Cargar Leyes de Invocación en Tiempo Real
        with open(RUTA_DOGMAS, "r", encoding="utf-8") as f:
            dogmas = json.load(f)
        tolerancia = float(dogmas.get("tolerancia", 0.25))

        # 2. Búsqueda Espacial (ChromaDB) con Umbral
        resultados = consultar_conocimiento(consulta.pregunta, consulta.nodos, tolerancia)
        
        if not resultados:
             raise HTTPException(status_code=404, detail="Incertidumbre máxima. No se encontraron nodos que superen el umbral de tolerancia.")
             
        print(f"[+] {len(resultados['textos'])} nodos extraídos con éxito.")
        
        # 3. Inyección y Síntesis Cognitiva (Gemini)
        respuesta_final = sintetizar_respuesta(
            pregunta=consulta.pregunta, 
            textos=resultados['textos'], 
            metadatos=resultados['metadatos'],
            dogmas=dogmas # <-- Pasamos el JSON completo
        )
        
        print("[+] Síntesis generada con éxito.")
        print("-"*50 + "\n")
        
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

# ==========================================
# INGESTA DE ARCHIVOS LOCALES (PDF/TXT)
# ==========================================

@app.post("/api/asimilar-pdf")
async def asimilar_pdf(archivo: UploadFile = File(...)):
    """
    Endpoint de ingesta binaria. Intercepta el PDF mediante multipart/form-data,
    lo vuelca a disco temporalmente, lo fractura con el Nervio Óptico y lo inyecta
    en el hiperespacio (ChromaDB) aplicando el contrato asimétrico E5.
    """
    print(f"[*] Interceptando flujo binario: {archivo.filename}")
    
    # 1. Validación de Compuerta
    if not archivo.filename.lower().endswith('.pdf'):
        return {"error": "El contenedor debe ser estrictamente un binario PDF."}

    # 2. Volcado a Sistema de Archivos (I/O temporal)
    ruta_temporal = f"temp_{archivo.filename}"
    with open(ruta_temporal, "wb") as buffer:
        # Leemos el stream de bytes asíncronamente y lo escribimos a disco
        buffer.write(await archivo.read())

    # 3. Invocación del Nervio Óptico (Extracción y Ventana Deslizante)
    fragmentos = ingerir_documento_local(ruta_temporal)
    
    # Limpieza de memoria física (Erradicar archivo temporal)
    if os.path.exists(ruta_temporal):
        os.remove(ruta_temporal)

    if not fragmentos:
        return {"error": "Ceguera total. No se pudo extraer texto ni topología de la imagen."}

    # 4. Inyección en el Hiperespacio (Bucle de Asimilación)
    print(f"[*] Inyectando {len(fragmentos)} nodos en ChromaDB...")
    
    for i, fragmento in enumerate(fragmentos):
        # APLICACIÓN DEL CONTRATO ASIMÉTRICO (Prefijo 'passage:')
        vector_pasaje = motor_vectorial([f"passage: {fragmento}"])
        
        # Inyectamos el índice UV del texto (chunk_index) para manejar solapamientos lógicos futuros
        metadata = {
            "title": archivo.filename,
            "chunk_index": i,
            "source_url": "local_fs",
            "domain": "documento_estatico"
        }
        
        # Generamos un ID único por fragmento
        hash_id = f"{archivo.filename}_nodo_{i}_{int(time.time())}"

        # Almacenamiento final
        coleccion.add(
            documents=[fragmento],
            embeddings=vector_pasaje,
            metadatas=[metadata],
            ids=[hash_id]
        )

    return {
        "status": "success", 
        "mensaje": f"Asimilación completada. {len(fragmentos)} nodos insertados en el hiperespacio omni."
    }
from dotenv import load_dotenv

# ==========================================
# PROTOCOLO DE ESTADO Y CONFIGURACIÓN (UI)
# ==========================================

@app.get("/api/estado-nucleo")
async def verificar_estado_nucleo():
    """
    Sonda de latido (Health Check). El Frontend llama aquí al arrancar.
    Si devuelve false, React debe renderizar el Modal de bloqueo.
    """
    load_dotenv()
    tiene_llave = bool(os.getenv("GEMINI_API_KEY"))
    
    return {
        "status": "success", 
        "api_key_configured": tiene_llave
    }

@app.post("/api/configurar-nucleo")
async def configurar_nucleo(payload: ApiKeyPayload):
    """
    Recibe la credencial desde el Modal de React y la inyecta en el sistema de archivos.
    """
    llave = payload.api_key.strip()
    
    if not llave:
        raise HTTPException(status_code=400, detail="Entropía insuficiente: La llave no puede estar vacía.")
    
    try:
        # Volcado a disco duro (Persistencia)
        with open(".env", "w") as f:
            f.write(f"GEMINI_API_KEY={llave}\n")
        
        # Recargamos las variables de entorno en el proceso de Python en caliente
        load_dotenv()
        print("[+] Nuevo cristal cognitivo asimilado vía HTTP.")
        
        return {"status": "success", "message": "Núcleo cognitivo enlazado correctamente. El Ánima ha despertado."}
    
    except Exception as e:
        print(f"[-] ERROR DE I/O al escribir la API Key: {e}")
        raise HTTPException(status_code=500, detail="Fallo al persistir la configuración en el disco.")

if __name__ == "__main__":
    print("[*] Despertanto al Ánima de Tinta...")
    uvicorn.run(app, host="127.0.0.1", port=8000)