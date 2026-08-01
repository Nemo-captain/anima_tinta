import os
import json
import math
from datetime import datetime, timezone
from db.vector_store import coleccion, obtener_ruta_memoria

def obtener_telemetria_sistema():
    ruta_db = obtener_ruta_memoria()
    peso_bytes = sum(os.path.getsize(os.path.join(dirpath, filename)) 
                     for dirpath, _, filenames in os.walk(ruta_db) 
                     for filename in filenames if not os.path.islink(os.path.join(dirpath, filename))) if os.path.exists(ruta_db) else 0
    peso_mb = round(peso_bytes / (1024 * 1024), 2)

    datos = coleccion.get(include=["metadatas", "documents"])
    metadatos = datos["metadatas"] or []
    textos = datos["documents"] or []
    total_nodos = len(metadatos)
    
    conteo_taxonomia = {}
    fechas_ingesta = []
    caracteres_totales = sum(len(txt) for txt in textos)

    for meta in metadatos:
        dominio = meta.get("domain", "Desconocido")
        conteo_taxonomia[dominio] = conteo_taxonomia.get(dominio, 0) + 1
        fecha_str = meta.get("extraction_date")
        if fecha_str:
            try: fechas_ingesta.append(datetime.fromisoformat(fecha_str.replace("Z", "+00:00")))
            except ValueError: pass

    tokens_estimados = caracteres_totales // 4
    densidad_nodos = round(tokens_estimados / total_nodos, 1) if total_nodos > 0 else 0
    
    estado_metabolico = "Agonizante"
    horas_inanicion = 0
    if fechas_ingesta:
        delta = datetime.now(timezone.utc) - max(fechas_ingesta)
        horas_inanicion = round(delta.total_seconds() / 3600, 1)
        if horas_inanicion <= 24: estado_metabolico = "Voraz"
        elif horas_inanicion <= 72: estado_metabolico = "Insaciable"
        elif horas_inanicion <= 168: estado_metabolico = "Famélica"
    
    entropia = 0.0
    for conteo in conteo_taxonomia.values():
        probabilidad = conteo / total_nodos
        entropia -= probabilidad * math.log2(probabilidad)
    max_entropia = math.log2(len(conteo_taxonomia)) if len(conteo_taxonomia) > 1 else 1.0
    entropia_normalizada = round(entropia / max_entropia if max_entropia > 0 else 0.0, 2)

    ruta_base = os.path.dirname(os.path.dirname(__file__))
    ruta_stats = os.path.join(ruta_base, "core", "stats.json")
    stats = {"total_invocaciones": 0, "ultima_invocacion": "Nunca", "cegueras": 0, "tension_acumulada": 0.0, "consultas_exitosas": 0}
    if os.path.exists(ruta_stats):
        with open(ruta_stats, "r", encoding="utf-8") as f: stats.update(json.load(f))

    ruta_dogmas = os.path.join(ruta_base, "core", "dogmas.json")
    dogmas = {"temperatura": 0.0, "tolerancia": 0.0}
    if os.path.exists(ruta_dogmas):
        try:
            with open(ruta_dogmas, "r", encoding="utf-8") as f:
                data_dogmas = json.load(f)
                dogmas["temperatura"] = data_dogmas.get("temperatura", 0.0)
                dogmas["tolerancia"] = data_dogmas.get("tolerancia", 0.0)
        except Exception: pass

    # Cálculos Avanzados RAG
    total_invocaciones = stats["total_invocaciones"]
    ratio_ceguera = round((stats["cegueras"] / total_invocaciones) * 100, 1) if total_invocaciones > 0 else 0.0
    tension_vectorial = round(stats["tension_acumulada"] / stats["consultas_exitosas"], 3) if stats["consultas_exitosas"] > 0 else 0.0

    tasa_colision = 0.0
    try:
        if total_nodos > 1:
            import numpy as np
            vectores = coleccion.get(include=["embeddings"])["embeddings"]
            matriz = np.array(vectores)
            normas = np.linalg.norm(matriz, axis=1, keepdims=True)
            matriz_norm = matriz / (normas + 1e-10)
            similitudes = np.dot(matriz_norm, matriz_norm.T)
            np.fill_diagonal(similitudes, 0)
            # Detección de colisión estructural (>98% de similitud)
            colisiones = np.sum(similitudes > 0.98) / 2 
            tasa_colision = round((colisiones / total_nodos) * 100, 1)
    except Exception as e:
        print(f"[-] Fallo matricial al calcular colisiones: {e}")

    return {
        "status": "success",
        "data": {
             "masa_mb": peso_mb, "total_nodos": total_nodos, "carga_cognitiva": tokens_estimados, "densidad_nodos": densidad_nodos,
             "taxonomia": conteo_taxonomia, "estado_metabolico": estado_metabolico, "tiempo_inanicion_horas": horas_inanicion,
             "entropia_semantica": entropia_normalizada, "total_invocaciones": total_invocaciones, "ultima_invocacion": stats["ultima_invocacion"],
             "dogmas_activos": dogmas, "ratio_ceguera": ratio_ceguera, "tension_vectorial": tension_vectorial, "tasa_colision": tasa_colision
        }
    }