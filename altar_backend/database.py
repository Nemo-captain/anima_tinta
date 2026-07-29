import os
import sys
import math
import chromadb
from chromadb.config import Settings
from chromadb.utils import embedding_functions
from procesamiento import segmentar_texto_deslizante

# ==========================================
# RESOLUCIÓN DE RUTAS DE PERSISTENCIA
# ==========================================
def obtener_ruta_memoria():
    """
    Calcula la ruta absoluta para la base de datos vectorial.
    Garantiza que la memoria sobreviva a las actualizaciones del ejecutable.
    """
    if getattr(sys, 'frozen', False):
        directorio_base = os.path.dirname(sys.executable)
    else:
        directorio_base = os.path.dirname(os.path.abspath(__file__))
    
    return os.path.join(directorio_base, "memoria_daemon")

ruta_db = obtener_ruta_memoria()
print(f"[*] Anclando núcleo de memoria v2 (Multilingüe) en: {ruta_db}")

# 1. Inicialización del Motor de Almacenamiento Local
chroma_client = chromadb.PersistentClient(
    path=ruta_db,
    settings=Settings(anonymized_telemetry=False)
)

# 2. El Cerebro Matemático (Embeddings E5)
# Estado del Arte en RAG sub-100MB. Soporte universal.
motor_vectorial = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="intfloat/multilingual-e5-small"
)

# 3. La Estructura de la Tabla (Colección)
# Aislamiento de Capa: Usamos un nuevo nombre de tabla para evitar colisiones 
# dimensionales con vectores legacy del modelo MiniLM.
coleccion = chroma_client.get_or_create_collection(
    name="grafo_omni",
    embedding_function=motor_vectorial
)

def digerir_conocimiento(datos):
    """
    Toma el Contrato de Datos Web, fractura el texto masivo mediante la 
    Ventana Deslizante, aplica el contrato asimétrico E5 y almacena en ChromaDB.
    """
    metadata_base = {
        "title": datos.document_metadata.title,
        "source_url": datos.document_metadata.source_url,
        "extraction_date": datos.document_metadata.extraction_date,
        "domain": datos.document_metadata.taxonomy.domain,
        "access_level": datos.document_metadata.access_control.level
    }

    texto_masivo = datos.payload.raw_text
    
    # Aplicamos la misma trituradora de tokens que los PDFs
    fragmentos = segmentar_texto_deslizante(texto_masivo)
    
    if not fragmentos:
        return False

    print(f"[*] Inyectando {len(fragmentos)} nodos web en el hiperespacio...")

    for i, fragmento in enumerate(fragmentos):
        # Desensamblaje Asimétrico para cada chunk web
        vector_pasaje = motor_vectorial([f"passage: {fragmento}"])
        
        metadata_chunk = metadata_base.copy()
        metadata_chunk["chunk_index"] = i
        
        # ID único por fragmento web
        hash_id = f"{datos.document_metadata.content_hash}_nodo_{i}"

        coleccion.add(
            documents=[fragmento],
            embeddings=vector_pasaje,
            metadatas=[metadata_chunk],
            ids=[hash_id]
        )
    
    return True

def consultar_conocimiento(pregunta: str, nodos_limite: int = 3):
    """
    Toma una consulta, la asimila como 'query' y busca fragmentos cercanos.
    """
    print(f"[*] Escaneando el hiperespacio (E5) para: '{pregunta}'")
    
    # Inyección asimétrica del vector de búsqueda
    vector_pregunta = motor_vectorial([f"query: {pregunta}"])
    
    resultados = coleccion.query(
        query_embeddings=vector_pregunta,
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
    """
    Drena la topología semántica para el renderizado WebGL.
    """
    print("[*] Drenando el Mar de Tinta (Topología E5)...")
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
                    # NOTA ARQUITECTÓNICA: E5 tiene una densidad diferente a MiniLM.
                    # Es posible que necesitemos ajustar este umbral_distancia empíricamente 
                    # si ves que el grafo está muy denso o muy disperso en el Tintero.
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