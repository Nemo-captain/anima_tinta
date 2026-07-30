import os
import re
import sys
import math
import chromadb
import numpy as np
import networkx as nx
from numpy.linalg import norm
from collections import Counter
from chromadb.config import Settings
from chromadb.utils import embedding_functions
import networkx.algorithms.community as nx_comm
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

def consultar_conocimiento(pregunta: str, nodos_limite: int = 3, umbral_tolerancia: float = 0.25):
    print(f"[*] Escaneando el hiperespacio (E5) para: '{pregunta}'")
    
    vector_pregunta = motor_vectorial([f"query: {pregunta}"])
    
    resultados = coleccion.query(
        query_embeddings=vector_pregunta,
        n_results=nodos_limite
    )
    
    if not resultados["documents"] or len(resultados["documents"][0]) == 0:
         return None
         
    textos_validos = []
    metadatos_validos = []
    
    # Filtro de Incertidumbre: Descartar nodos muy lejanos
    for i, distancia in enumerate(resultados["distances"][0]):
        if distancia <= umbral_tolerancia:
            textos_validos.append(resultados["documents"][0][i])
            metadatos_validos.append(resultados["metadatas"][0][i])
        else:
            print(f"[-] Nodo descartado (Alta incertidumbre): Distancia {distancia:.3f} > {umbral_tolerancia}")
            
    if not textos_validos:
        return None # Ningún nodo superó el filtro
         
    return {
        "textos": textos_validos,
        "metadatos": metadatos_validos
    }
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


def calcular_similitud_coseno(u, v):
    """Calcula la distancia de coseno entre dos vectores (0 = idénticos, 2 = opuestos)."""
    return 1.0 - (np.dot(u, v) / (norm(u) * norm(v) + 1e-10))


# Palabras vacías (Stopwords) comunes en español e inglés para filtrar ruido léxico
STOPWORDS = {"de", "la", "el", "en", "y", "a", "los", "del", "se", "las", "por", "un", "para", "con", "no", "una", "su", "al", "lo", "como", "más", "pero", "sus", "le", "ya", "o", "this", "the", "in", "and", "to", "of", "a", "for", "is", "on", "that", "by", "with", "as", "from", "at", "an", "be"}

def generar_nombre_cluster(titulos):
    """Analiza los títulos del clúster y extrae las palabras clave dominantes."""
    palabras = []
    for t in titulos:
        limpias = re.findall(r'\b[a-zA-ZáéíóúñÁÉÍÓÚÑ]{4,}\b', t.lower())
        palabras.extend([p for p in limpias if p not in STOPWORDS])
    
    if not palabras:
        return "Clúster General"
    
    comun = Counter(palabras).most_common(2)
    etiqueta = " / ".join([p[0].capitalize() for p in comun])
    return f"Tema: {etiqueta}"

def extraer_mar_de_tinta(percentil_corte=5, max_distancia_absoluta=0.22):
    print("[*] Drenando el Mar de Tinta con Clústers Inteligentes y Auto-etiquetado...")
    try:
        datos = coleccion.get(include=["metadatas", "documents", "embeddings"])
        nodos_ids = datos["ids"]
        vectores = np.array(datos["embeddings"])
        metadatos = datos["metadatas"]
        textos = datos["documents"]
        total = len(nodos_ids)
        enlaces = []

        G = nx.Graph()
        for nodo_id in nodos_ids:
            G.add_node(nodo_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")
                
                distancias_nodo = []
                for j in range(total):
                    if i == j:
                        continue
                    d = calcular_similitud_coseno(vectores[i], vectores[j])
                    distancias_nodo.append((d, nodos_ids[j]))
                
                if not distancias_nodo:
                    continue

                solo_distancias = [d[0] for d in distancias_nodo]
                umbral_dinamico = np.percentile(solo_distancias, percentil_corte)

                for dist, target_id in distancias_nodo:
                    if dist <= umbral_dinamico and dist <= max_distancia_absoluta:
                        if not G.has_edge(nodos_ids[i], target_id):
                            enlaces.append({
                                "source": nodos_ids[i],
                                "target": target_id,
                                "distancia": float(dist)
                            })
                            G.add_edge(nodos_ids[i], target_id, weight=1.0 / (dist + 0.1))

        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, weight='weight', k=0.7)

        # Detección de comunidades y auto-etiquetado inteligente
        try:
            comunidades = list(nx_comm.greedy_modularity_communities(G))
            mapeo_comunidad = {}
            for com in comunidades:
                titulos_com = [G.nodes[n].get("title", "") for n in com]
                nombre_inteligente = generar_nombre_cluster(titulos_com)
                for nodo_id in com:
                    mapeo_comunidad[nodo_id] = nombre_inteligente
        except Exception:
            mapeo_comunidad = {n: "Núcleo Central" for n in nodos_ids}

        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id,
                "title": metadatos[i].get("title", "Fragmento"),
                "domain": mapeo_comunidad.get(nodo_id, "Desconocido"),
                "snippet": textos[i][:250] + "..." if len(textos[i]) > 250 else textos[i],
                "x": float(coords[0]) * 300,
                "y": float(coords[1]) * 300,
                "z": float(coords[2]) * 300
            })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": metadatos,
            "textos": textos,
            "enlaces": enlaces,
            "nodos_espaciales": nodos_espaciales
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO INTELIGENTE: {e}")
        return None
    """
    Drena la topología semántica aplicando Similitud de Coseno, 
    percentil dinámico, Hard Cutoff y Detección de Comunidades por Modularidad.
    """
    print("[*] Drenando el Mar de Tinta con Topología Orgánica y Clústers Inteligentes...")
    try:
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = np.array(datos["embeddings"])
        metadatos = datos["metadatas"]
        textos = datos["documents"]
        total = len(nodos_ids)
        enlaces = []

        G = nx.Graph()
        for nodo_id in nodos_ids:
            G.add_node(nodo_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")
                
                distancias_nodo = []
                for j in range(total):
                    if i == j:
                        continue
                    d = calcular_similitud_coseno(vectores[i], vectores[j])
                    distancias_nodo.append((d, nodos_ids[j]))
                
                if not distancias_nodo:
                    continue

                solo_distancias = [d[0] for d in distancias_nodo]
                umbral_dinamico = np.percentile(solo_distancias, percentil_corte)

                for dist, target_id in distancias_nodo:
                    if dist <= umbral_dinamico and dist <= max_distancia_absoluta:
                        if not G.has_edge(nodos_ids[i], target_id):
                            enlaces.append({
                                "source": nodos_ids[i],
                                "target": target_id,
                                "distancia": float(dist)
                            })
                            G.add_edge(nodos_ids[i], target_id, weight=1.0 / (dist + 0.1))

        # Posicionamiento espacial con NetworkX
        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, weight='weight', k=0.7)

        # Detección automática de comunidades (Adiós a las categorías vagas)
        try:
            comunidades = list(nx_comm.greedy_modularity_communities(G))
            mapeo_comunidad = {}
            for idx, com in enumerate(comunidades):
                for nodo_id in com:
                    mapeo_comunidad[nodo_id] = f"Clúster Semántico #{idx + 1}"
        except Exception:
            mapeo_comunidad = {n: "Núcleo Central" for n in nodos_ids}

        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id,
                "title": metadatos[i].get("title", "Fragmento"),
                "domain": mapeo_comunidad.get(nodo_id, "Clúster Desconocido"),
                "snippet": textos[i][:250] + "..." if len(textos[i]) > 250 else textos[i],
                "x": float(coords[0]) * 300,
                "y": float(coords[1]) * 300,
                "z": float(coords[2]) * 300
            })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": metadatos,
            "textos": textos,
            "enlaces": enlaces,
            "nodos_espaciales": nodos_espaciales
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO ORGANICO: {e}")
        return None
    """
    Drena la topología semántica aplicando Similitud de Coseno, 
    percentil dinámico de densidad y un Hard Cutoff para evitar falsos positivos.
    """
    print("[*] Drenando el Mar de Tinta con filtro estricto y Hard Cutoff...")
    try:
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = np.array(datos["embeddings"])
        metadatos = datos["metadatas"]
        textos = datos["documents"]
        total = len(nodos_ids)
        enlaces = []

        G = nx.Graph()
        for nodo_id in nodos_ids:
            G.add_node(nodo_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")
                G.nodes[nodos_ids[i]]["domain"] = metadatos[i].get("domain", "General")
                
                distancias_nodo = []
                for j in range(total):
                    if i == j:
                        continue
                    d = calcular_similitud_coseno(vectores[i], vectores[j])
                    distancias_nodo.append((d, nodos_ids[j]))
                
                if not distancias_nodo:
                    continue

                solo_distancias = [d[0] for d in distancias_nodo]
                umbral_dinamico = np.percentile(solo_distancias, percentil_corte)

                for dist, target_id in distancias_nodo:
                    # VALIDACIÓN DE ARISTAS: Cumple el percentil local Y respeta el límite físico absoluto
                    if dist <= umbral_dinamico and dist <= max_distancia_absoluta:
                        if not G.has_edge(nodos_ids[i], target_id):
                            enlaces.append({
                                "source": nodos_ids[i],
                                "target": target_id,
                                "distancia": float(dist)
                            })
                            G.add_edge(nodos_ids[i], target_id, weight=1.0 / (dist + 0.1))

        # Posicionamiento espacial con NetworkX
        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, weight='weight', k=0.7)

        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id,
                "title": metadatos[i].get("title", "Fragmento"),
                "domain": metadatos[i].get("domain", "General"),
                "snippet": textos[i][:250] + "..." if len(textos[i]) > 250 else textos[i], # Carga útil para el Test del Chunk
                "x": float(coords[0]) * 300,
                "y": float(coords[1]) * 300,
                "z": float(coords[2]) * 300
            })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": metadatos,
            "textos": textos,
            "enlaces": enlaces,
            "nodos_espaciales": nodos_espaciales
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO FILTRADO: {e}")
        return None
    """
    Drena la topología semántica usando Similitud de Coseno y un 
    umbral dinámico basado en la densidad local de cada nodo.
    """
    print("[*] Drenando el Mar de Tinta con Topología Dinámica Adaptativa...")
    try:
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = np.array(datos["embeddings"]) # Convertimos a matriz numpy para optimizar
        metadatos = datos["metadatas"]
        total = len(nodos_ids)
        enlaces = []

        G = nx.Graph()
        for nodo_id in nodos_ids:
            G.add_node(nodo_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")
                G.nodes[nodos_ids[i]]["domain"] = metadatos[i].get("domain", "General")
                
                # Paso 1: Calcular distancias de coseno de este nodo contra todos los demás
                distancias_nodo = []
                for j in range(total):
                    if i == j:
                        continue
                    d = calcular_similitud_coseno(vectores[i], vectores[j])
                    distancias_nodo.append((d, nodos_ids[j]))
                
                if not distancias_nodo:
                    continue

                # Paso 2: Extraer solo los valores numéricos para calcular percentiles estadísticos
                solo_distancias = [d[0] for d in distancias_nodo]
                
                # Definimos el umbral dinámico: el X% de las distancias más cortas (más afines) para este nodo específico
                umbral_dinamico = np.percentile(solo_distancias, percentil_corte)

                # Paso 3: Conectar solo a los nodos que superen el filtro de densidad local
                for dist, target_id in distancias_nodo:
                    if dist <= umbral_dinamico:
                        if not G.has_edge(nodos_ids[i], target_id):
                            enlaces.append({
                                "source": nodos_ids[i],
                                "target": target_id,
                                "distancia": float(dist)
                            })
                            G.add_edge(nodos_ids[i], target_id, weight=1.0 / (dist + 0.1))

        # Posicionamiento espacial con NetworkX (Spring Layout adaptado a pesos)
        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, weight='weight', k=0.7)

        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id,
                "title": metadatos[i].get("title", "Fragmento"),
                "domain": metadatos[i].get("domain", "General"),
                "x": float(coords[0]) * 300,
                "y": float(coords[1]) * 300,
                "z": float(coords[2]) * 300
            })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": metadatos,
            "textos": datos["documents"],
            "enlaces": enlaces,
            "nodos_espaciales": nodos_espaciales
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO DINÁMICO: {e}")
        return None
    """
    Drena la topología semántica, construye el grafo y calcula las coordenadas 
    espaciales en 3D mediante NetworkX en el servidor (Offloading).
    """
    print("[*] Drenando el Mar de Tinta y calculando topología espacial en Python...")
    try:
        datos = coleccion.get(
            include=["metadatas", "documents", "embeddings"] 
        )
        
        nodos_ids = datos["ids"]
        vectores = datos["embeddings"]
        metadatos = datos["metadatas"]
        total = len(nodos_ids)
        enlaces = []

        # Construcción del Grafo lógico
        G = nx.Graph()
        for nodo_id in nodos_ids:
            G.add_node(nodo_id)

        if total > 1 and vectores is not None:
            for i in range(total):
                G.nodes[nodos_ids[i]]["title"] = metadatos[i].get("title", "Fragmento")
                G.nodes[nodos_ids[i]]["domain"] = metadatos[i].get("domain", "General")
                
                for j in range(i + 1, total):
                    dist = math.dist(vectores[i], vectores[j])
                    if dist < umbral_distancia:
                        enlaces.append({
                            "source": nodos_ids[i],
                            "target": nodos_ids[j],
                            "distancia": dist
                        })
                        G.add_edge(nodos_ids[i], nodos_ids[j], weight=1.0 / (dist + 0.1))

        # Cálculo de Posiciones 3D de forma desatendida en el Servidor
        # dim=3 mapea el espacio tridimensional exacto para WebGL
        posiciones_3d = nx.spring_layout(G, dim=3, seed=42, k=0.6)

        # Mapeo final de nodos con coordenadas espaciales ya resueltas
        nodos_espaciales = []
        for i, nodo_id in enumerate(nodos_ids):
            coords = posiciones_3d.get(nodo_id, [0.0, 0.0, 0.0])
            nodos_espaciales.append({
                "id": nodo_id,
                "title": metadatos[i].get("title", "Fragmento"),
                "domain": metadatos[i].get("domain", "General"),
                "x": float(coords[0]) * 250,  # Escala de dispersión espacial
                "y": float(coords[1]) * 250,
                "z": float(coords[2]) * 250
            })
        
        return {
            "total_nodos": total,
            "ids": nodos_ids,
            "metadatos": metadatos,
            "textos": datos["documents"],
            "enlaces": enlaces,
            "nodos_espaciales": nodos_espaciales # <- El servidor entrega todo hecho
        }
    except Exception as e:
        print(f"[-] ERROR AL EXTRAER EL GRAFO: {e}")
        return None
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