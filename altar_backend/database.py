import chromadb
from chromadb.utils import embedding_functions
import math

# 1. Inicialización del Motor de Almacenamiento Local
# Esto creará una carpeta llamada 'memoria_daemon' en tu directorio actual.
# Aquí es donde el Daemon guardará su disco duro local.
chroma_client = chromadb.PersistentClient(path="./memoria_daemon")

# 2. El Cerebro Matemático (Embeddings Locales)
# Usamos un modelo ligero optimizado para CPU. Todo ocurre en tu máquina.
sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

# 3. La Estructura de la Tabla (Colección)
# Si la colección "grafo_conocimiento" no existe, la crea. Si existe, la carga.
coleccion = chroma_client.get_or_create_collection(
    name="grafo_conocimiento",
    embedding_function=sentence_transformer_ef
)

def digerir_conocimiento(datos):
    """
    Toma el Contrato de Datos validado por Pydantic y lo inyecta en la Base Vectorial.
    """
    metadata_json = {
        "title": datos.document_metadata.title,
        "source_url": datos.document_metadata.source_url,
        "extraction_date": datos.document_metadata.extraction_date,
        "domain": datos.document_metadata.taxonomy.domain,
        "access_level": datos.document_metadata.access_control.level
    }

    # Inyección en ChromaDB
    # El motor calculará automáticamente los vectores del 'raw_text'
    coleccion.add(
        documents=[datos.payload.raw_text],
        metadatas=[metadata_json],
        ids=[datos.document_metadata.content_hash] # Usamos el Hash como ID único
    )
    
    return True

def consultar_conocimiento(pregunta: str, nodos_limite: int = 3):
    """
    Toma una consulta, la vectoriza y busca los N fragmentos matemáticamente más cercanos.
    """
    print(f"[*] Escaneando el hiperespacio para: '{pregunta}'")
    
    # ChromaDB usará automáticamente el mismo modelo all-MiniLM-L6-v2 
    # para vectorizar la pregunta antes de comparar.
    resultados = coleccion.query(
        query_texts=[pregunta],
        n_results=nodos_limite
    )
    
    # Extraemos los documentos y metadatos del formato de respuesta de Chroma
    # resultados["documents"][0] contiene la lista de textos encontrados
    # resultados["metadatas"][0] contiene la lista de JSONs con las URLs y Títulos
    
    if not resultados["documents"] or len(resultados["documents"][0]) == 0:
         return None
         
    return {
        "textos": resultados["documents"][0],
        "metadatos": resultados["metadatas"][0],
        "distancias": resultados["distances"][0] # Qué tan cerca estaban matemáticamente
    }


def extraer_mar_de_tinta(umbral_distancia=1.015):
    print("[*] Drenando el Mar de Tinta (Topología Semántica)...")
    try:
        # 1. Pedimos explícitamente los 'embeddings' al motor
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = datos["embeddings"]
        total = len(nodos_ids)
        enlaces = []

        # 2. Construcción de Matriz de Adyacencia Vectorial
        if total > 1 and vectores is not None:
            for i in range(total):
                for j in range(i + 1, total):
                    # Calculamos la distancia matemática real entre los dos conceptos
                    dist = math.dist(vectores[i], vectores[j])
                    
                    # Si los conceptos están cerca semánticamente, forjamos una sinapsis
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
            "enlaces": enlaces # Entregamos la verdad absoluta al frontend
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO: {e}")
        return None