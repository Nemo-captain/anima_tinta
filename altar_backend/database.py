import os
import sys
import chromadb
from chromadb.config import Settings
from chromadb.utils import embedding_functions
import math

# ==========================================
# RESOLUCIÓN DE RUTAS DE PERSISTENCIA
# ==========================================
def obtener_ruta_memoria():
    """
    Calcula la ruta absoluta para la base de datos vectorial.
    Garantiza que la memoria sobreviva a las actualizaciones del ejecutable.
    """
    if getattr(sys, 'frozen', False):
        # Si es un ejecutable (.exe), la memoria vivirá físicamente AL LADO del .exe
        directorio_base = os.path.dirname(sys.executable)
    else:
        # Si estamos en desarrollo (Python crudo), vive al lado de este script
        directorio_base = os.path.dirname(os.path.abspath(__file__))
    
    return os.path.join(directorio_base, "memoria_daemon")

ruta_db = obtener_ruta_memoria()
print(f"[*] Anclando núcleo de memoria en: {ruta_db}")

# 1. Inicialización del Motor de Almacenamiento Local
# FIX: Instanciación ÚNICA con la ruta dinámica.
chroma_client = chromadb.PersistentClient(
    path=ruta_db,
    settings=Settings(anonymized_telemetry=False)
)

# 2. El Cerebro Matemático (Embeddings Locales)
sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

# 3. La Estructura de la Tabla (Colección)
coleccion = chroma_client.get_or_create_collection(
    name="grafo_conocimiento",
    embedding_function=sentence_transformer_ef
)

def digerir_conocimiento(datos):
    metadata_json = {
        "title": datos.document_metadata.title,
        "source_url": datos.document_metadata.source_url,
        "extraction_date": datos.document_metadata.extraction_date,
        "domain": datos.document_metadata.taxonomy.domain,
        "access_level": datos.document_metadata.access_control.level
    }

    coleccion.add(
        documents=[datos.payload.raw_text],
        metadatas=[metadata_json],
        ids=[datos.document_metadata.content_hash] 
    )
    
    return True

def consultar_conocimiento(pregunta: str, nodos_limite: int = 3):
    print(f"[*] Escaneando el hiperespacio para: '{pregunta}'")
    
    resultados = coleccion.query(
        query_texts=[pregunta],
        n_results=nodos_limite
    )
    
    if not resultados["documents"] or len(resultados["documents"][0]) == 0:
         return None
         
    return {
        "textos": resultados["documents"][0],
        "metadatos": resultados["metadatas"][0],
        "distancias": resultados["distances"][0] 
    }


def extraer_mar_de_tinta(umbral_distancia=1.015):
    print("[*] Drenando el Mar de Tinta (Topología Semántica)...")
    try:
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = datos["embeddings"]
        total = len(nodos_ids)
        enlaces = []

        if total > 1 and vectores is not None:
            for i in range(total):
                for j in range(i + 1, total):
                    dist = math.dist(vectores[i], vectores[j])
                    if dist < umbral_distancia:
                        enlaces.append({
                            "source": nodos_ids[i],
                            "target": nodos_ids[j],
                            "distancia": dist
                        })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": datos["metadatas"],
            "textos": datos["documents"],
            "enlaces": enlaces 
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO: {e}")
        return None