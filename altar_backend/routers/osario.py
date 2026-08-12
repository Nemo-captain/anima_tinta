from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from db.vector_store import listar_cuerpos_osario, extraer_y_fusionar_nodos
from llm.engine import estructurar_markdown_osario

router = APIRouter()

class ResurreccionPayload(BaseModel):
    titulo: str

@router.get("/api/osario/cuerpos")
async def obtener_catalogo_osario():
    titulos = listar_cuerpos_osario()
    return {"status": "success", "data": titulos}

@router.post("/api/osario/resucitar")
async def resucitar_documento(payload: ResurreccionPayload):
    titulo = payload.titulo
    
    # 1. Recuperar y coser los fragmentos (Operación O(N))
    texto_crudo = extraer_y_fusionar_nodos(titulo)
    
    if not texto_crudo:
        raise HTTPException(status_code=404, detail="El documento especificado no reside en el hiperespacio.")
        
    # 2. Cristalizar la estructura con el LLM
    markdown_final = estructurar_markdown_osario(texto_crudo)
    
    return {
        "status": "success", 
        "data": {
            "titulo": titulo,
            "markdown_reconstruido": markdown_final,
            "metricas": {
                "longitud_cruda": len(texto_crudo),
                "longitud_markdown": len(markdown_final)
            }
        }
    }