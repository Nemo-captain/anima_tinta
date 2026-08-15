import os
import re
import sys
import math
import chromadb
import numpy as np
import networkx as nx
from core.taxonomia import validar_taxonomia
from numpy.linalg import norm
from collections import Counter
from chromadb.config import Settings
from chromadb.utils import embedding_functions
import networkx.algorithms.community as nx_comm

from procesamiento import segmentar_texto_deslizante

def obtener_ruta_memoria():
    ruta_override = os.environ.get("ANIMA_DB_PATH")
    if ruta_override:
        return ruta_override

    if getattr(sys, 'frozen', False):
        directorio_base = os.path.dirname(sys.executable)
    else:
        directorio_base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(directorio_base, "memoria_daemon")
    
ruta_db = obtener_ruta_memoria()
print(f"[*] Anclando núcleo de memoria v2 en: {ruta_db}")

chroma_client = chromadb.PersistentClient(path=ruta_db, settings=Settings(anonymized_telemetry=False))
motor_vectorial = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="intfloat/multilingual-e5-small")
coleccion = chroma_client.get_or_create_collection(
    name="grafo_omni",
    embedding_function=motor_vectorial,
    metadata={"hnsw:space": "cosine"}
)

def digerir_conocimiento(datos):
    domain = datos.document_metadata.taxonomy.domain
    subdomain = datos.document_metadata.taxonomy.subdomain

    if not validar_taxonomia(domain, subdomain):
        raise ValueError(f"Taxonomía inválida recibida: domain='{domain}', subdomain='{subdomain}'.")

    metadata_base = {
        "title": datos.document_metadata.title,
        "source_url": datos.document_metadata.source_url,
        "extraction_date": datos.document_metadata.extraction_date,
        "domain": domain,
        "subdomain": subdomain,
        "access_level": datos.document_metadata.access_control.level
    }
    fragmentos = segmentar_texto_deslizante(datos.payload.raw_text)
    if not fragmentos: return False
    
    print(f"[*] Inyectando {len(fragmentos)} nodos web en el hiperespacio...")
    for i, fragmento in enumerate(fragmentos):
        vector_pasaje = motor_vectorial([f"passage: {fragmento}"])
        metadata_chunk = metadata_base.copy()
        metadata_chunk["chunk_index"] = i
        hash_id = f"{datos.document_metadata.content_hash}_nodo_{i}"
        coleccion.add(documents=[fragmento], embeddings=vector_pasaje, metadatas=[metadata_chunk], ids=[hash_id])
    return True

def consultar_conocimiento(pregunta: str, nodos_limite: int = 3, umbral_tolerancia: float = 0.25):
    print(f"[*] Escaneando el hiperespacio (E5) para: '{pregunta}'")
    vector_pregunta = motor_vectorial([f"query: {pregunta}"])
    resultados = coleccion.query(query_embeddings=vector_pregunta, n_results=nodos_limite)
    
    if not resultados["documents"] or len(resultados["documents"][0]) == 0: return None
         
    textos_validos, metadatos_validos, distancias_validas = [], [], []
    # Filtro de Incertidumbre: Descartar nodos muy lejanos
    for i, distancia in enumerate(resultados["distances"][0]):
        if distancia <= umbral_tolerancia:
            textos_validos.append(resultados["documents"][0][i])
            metadatos_validos.append(resultados["metadatas"][0][i])
            distancias_validas.append(distancia) # Captura
        else:
            print(f"[-] Nodo descartado (Alta incertidumbre): Distancia {distancia:.3f} > {umbral_tolerancia}")
            
    if not textos_validos:
        return None # Ningún nodo superó el filtro
         
    return {
        "textos": textos_validos,
        "metadatos": metadatos_validos,
        "distancias": distancias_validas # Retornamos la métrica
    }
"""
def calcular_similitud_coseno(u, v):
    return 1.0 - (np.dot(u, v) / (norm(u) * norm(v) + 1e-10))

STOPWORDS = {"de", "la", "el", "en", "y", "a", "los", "del", "se", "las", "por", "un", "para", "con", "no", "una", "su", "al", "lo", "como", "más", "pero", "sus", "le", "ya", "o", "this", "the", "in", "and", "to", "of", "a", "for", "is", "on", "that", "by", "with", "as", "from", "at", "an", "be"}
"""
def generar_nombre_cluster(titulos):
    palabras = []
    for t in titulos:
        limpias = re.findall(r'\b[a-zA-ZáéíóúñÁÉÍÓÚÑ]{4,}\b', t.lower())
        palabras.extend([p for p in limpias if p not in STOPWORDS])
    if not palabras: return "Clúster General"
    comun = Counter(palabras).most_common(2)
    return " / ".join([p[0].capitalize() for p in comun])

def extraer_mar_de_tinta(percentil_corte=5, max_distancia_absoluta=0.22, k_vecinos=15):
    print("[*] Drenando el Mar de Tinta con Clústers Inteligentes (vía índice ANN)...")
    try:
        datos = coleccion.get(include=["metadatas", "documents", "embeddings"])
        nodos_ids, vectores, metadatos, textos = datos["ids"], np.array(datos["embeddings"]), datos["metadatas"], datos["documents"]
        total = len(nodos_ids)
        enlaces = []

        G = nx.Graph()
        for n_id in nodos_ids: G.add_node(n_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")

                # En vez de comparar contra TODOS los demás nodos, le preguntamos
                # directamente al índice de ChromaDB por sus vecinos más cercanos.
                # Pedimos k+1 porque el propio nodo siempre aparece como su vecino
                # más cercano (distancia 0), y lo filtramos después.
                resultado = coleccion.query(
                    query_embeddings=[vectores[i].tolist()],
                    n_results=min(k_vecinos + 1, total)
                )
                vecinos_ids = resultado["ids"][0]
                vecinos_distancias = resultado["distances"][0]

                distancias_nodo = [
                    (dist, vid) for vid, dist in zip(vecinos_ids, vecinos_distancias)
                    if vid != nodos_ids[i]
                ]
                if not distancias_nodo:
                    continue

                umbral_dinamico = np.percentile([d[0] for d in distancias_nodo], percentil_corte)
                for dist, target_id in distancias_nodo:
                    if dist <= umbral_dinamico and dist <= max_distancia_absoluta:
                        if not G.has_edge(nodos_ids[i], target_id):
                            enlaces.append({"source": nodos_ids[i], "target": target_id, "distancia": float(dist)})
                            G.add_edge(nodos_ids[i], target_id, weight=1.0 / (dist + 0.1))

        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, weight='weight', k=0.7)

        try:
            comunidades = list(nx_comm.greedy_modularity_communities(G))
            mapeo_comunidad = {n_id: generar_nombre_cluster([G.nodes[n].get("title", "") for n in com]) for com in comunidades for n_id in com}
        except Exception:
            mapeo_comunidad = {n: "Núcleo Central" for n in nodos_ids}

        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id, "title": metadatos[i].get("title", "Fragmento"),
                "domain": mapeo_comunidad.get(nodo_id, "Desconocido"),
                "snippet": textos[i][:250] + "..." if len(textos[i]) > 250 else textos[i],
                "x": float(coords[0]) * 300, "y": float(coords[1]) * 300, "z": float(coords[2]) * 300
            })

        return {"total_nodos": total, "ids": nodos_ids, "metadatos": metadatos, "textos": textos, "enlaces": enlaces, "nodos_espaciales": nodos_espaciales}
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO: {e}")
        return None

def listar_cuerpos_osario():
    print("[*] Osario: Escaneando identificadores de origen...")
    try:
        datos = coleccion.get(include=["metadatas"])
        if not datos or not datos["metadatas"]:
            return []
        
        titulos = set()
        for meta in datos["metadatas"]:
            if "title" in meta:
                titulos.add(meta["title"])
        return sorted(list(titulos))
    except Exception as e:
        print(f"[-] Error al listar cuerpos: {e}")
        return []

def extraer_y_fusionar_nodos(titulo: str):
    print(f"[*] Osario: Exhumando nodos para '{titulo}'...")
    try:
        datos = coleccion.get(where={"title": titulo}, include=["metadatas", "documents"])
        if not datos or not datos["documents"]:
            return None
        
        # Emparejamos metadatos con sus textos para no perder el índice
        nodos = list(zip(datos["metadatas"], datos["documents"]))
        
        # Ordenamiento estricto por chunk_index para garantizar la secuencialidad lógica
        nodos.sort(key=lambda x: x[0].get("chunk_index", 0))
        
        # Algoritmo de resolución de superposición (Sliding Window Overlap)
        texto_fusionado = nodos[0][1]
        for i in range(1, len(nodos)):
            siguiente_texto = nodos[i][1]
            
            # Buscamos el solapamiento exacto. 
            # Asumimos un máximo de 1000 caracteres de margen por tu solapamiento de 50 palabras.
            overlap_max = min(1000, len(texto_fusionado), len(siguiente_texto))
            overlap_len = 0
            
            for j in range(overlap_max, 0, -1):
                if texto_fusionado.endswith(siguiente_texto[:j]):
                    overlap_len = j
                    break
            
            # Concatenamos amputando la redundancia
            texto_fusionado += siguiente_texto[overlap_len:]
            
        print(f"[+] Osario: Reconstrucción base completada. Masa total: {len(texto_fusionado)} caracteres.")
        return texto_fusionado
    except Exception as e:
        print(f"[-] Error en fusión de nodos: {e}")
        return None