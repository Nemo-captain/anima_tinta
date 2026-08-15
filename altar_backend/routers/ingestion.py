import os
import time
from core.schemas import AnimaIngest
from core.taxonomia import validar_taxonomia
from vision.ocr import ingerir_documento_local
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from db.vector_store import digerir_conocimiento, motor_vectorial, coleccion

router = APIRouter()

@router.post("/asimilar")
async def asimilar_conocimiento(data: AnimaIngest):
    print(f"\n[+] TINTA WEB RECIBIDA: {data.document_metadata.content_hash}")
    try:
        if digerir_conocimiento(data):
            return {"status": "success", "message": "El Daemon ha asimilado la información web."}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Fallo en digestión vectorial web.")

@router.post("/api/asimilar-pdf")
async def asimilar_pdf(archivo: UploadFile = File(...), domain: str = Form(...), subdomain: str = Form(...)):
    print(f"[*] Interceptando flujo binario: {archivo.filename}")
    if not archivo.filename.lower().endswith('.pdf'):
        return {"error": "Solo binarios PDF."}

    if not validar_taxonomia(domain, subdomain):
        raise HTTPException(status_code=400, detail=f"Taxonomía inválida: domain='{domain}', subdomain='{subdomain}'.")

    ruta_temporal = f"temp_{archivo.filename}"
    with open(ruta_temporal, "wb") as buffer: buffer.write(await archivo.read())

    fragmentos = ingerir_documento_local(ruta_temporal)
    if os.path.exists(ruta_temporal): os.remove(ruta_temporal)
    if not fragmentos: return {"error": "Ceguera total."}

    for i, fragmento in enumerate(fragmentos):
        vector_pasaje = motor_vectorial([f"passage: {fragmento}"])
        metadata = {"title": archivo.filename, "chunk_index": i, "source_url": "local_fs", "domain": domain, "subdomain": subdomain}
        coleccion.add(
            documents=[fragmento], embeddings=vector_pasaje, metadatas=[metadata],
            ids=[f"{archivo.filename}_nodo_{i}_{int(time.time())}"]
        )
    return {"status": "success", "mensaje": f"{len(fragmentos)} nodos PDF insertados."}