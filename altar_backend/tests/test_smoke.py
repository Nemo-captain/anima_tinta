import os
import sys
import shutil
import tempfile
from unittest.mock import patch

# --- Aislamiento: antes de importar nada del proyecto, apuntamos
# a una carpeta temporal, para no tocar tu memoria_daemon real ---
DIRECTORIO_TEMPORAL = tempfile.mkdtemp(prefix="anima_test_")
os.environ["ANIMA_DB_PATH"] = DIRECTORIO_TEMPORAL

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from db.vector_store import digerir_conocimiento, consultar_conocimiento
from core.taxonomia import validar_taxonomia, DOMINIOS_VALIDOS
from procesamiento import segmentar_texto_deslizante


# ============================================
# TAXONOMÍA
# ============================================

def test_taxonomia_domain_valido_sin_subdominios_predefinidos():
    # Cualquier subdomain es válido si el domain tiene lista vacía (ej. "Investigación")
    assert validar_taxonomia("Investigación", "lo_que_sea") is True

def test_taxonomia_domain_invalido_se_rechaza():
    assert validar_taxonomia("un_domain_que_no_existe", "algo") is False

def test_taxonomia_subdomain_invalido_se_rechaza():
    assert validar_taxonomia("Académico", "un_subdomain_inventado") is False

def test_taxonomia_combinacion_valida_se_acepta():
    domain_real = list(DOMINIOS_VALIDOS.keys())[0]
    subdominios = DOMINIOS_VALIDOS[domain_real]
    if subdominios:
        assert validar_taxonomia(domain_real, subdominios[0]) is True


# ============================================
# CHUNKING
# ============================================

def test_chunking_texto_vacio_no_truena():
    assert segmentar_texto_deslizante("") == []

def test_chunking_ningun_fragmento_supera_el_limite_de_tokens():
    texto = "Esta es una oración de prueba. " * 500  # texto largo a propósito
    fragmentos = segmentar_texto_deslizante(texto, max_tokens=400)
    from procesamiento import _obtener_tokenizer
    tokenizer = _obtener_tokenizer()
    for frag in fragmentos:
        n_tokens = len(tokenizer.encode(frag, add_special_tokens=False))
        assert n_tokens <= 400

def test_chunking_texto_corto_da_un_solo_fragmento():
    texto = "Una sola oración corta."
    fragmentos = segmentar_texto_deslizante(texto)
    assert len(fragmentos) == 1


# ============================================
# INGESTA Y CONSULTA — RONDA COMPLETA
# ============================================

class MetadataFalsa:
    class Taxonomy:
        domain = "Investigación"
        subdomain = "prueba_automatizada"
    class AccessControl:
        level = "private"
    title = "Documento de Prueba"
    source_url = "http://prueba.local"
    extraction_date = "2026-01-01T00:00:00Z"
    content_hash = "hash_de_prueba_12345"
    taxonomy = Taxonomy()
    access_control = AccessControl()

class PayloadFalso:
    raw_text = "El aprendizaje computacional permite a los sistemas identificar patrones en los datos sin ser programados explícitamente para cada tarea."

class DatosFalsos:
    document_metadata = MetadataFalsa()
    payload = PayloadFalso()


def test_ingesta_y_consulta_ronda_completa():
    resultado_ingesta = digerir_conocimiento(DatosFalsos())
    assert resultado_ingesta is True

    resultado_consulta = consultar_conocimiento(
        "¿Qué es el aprendizaje computacional?",
        nodos_limite=1,
        umbral_tolerancia=0.5  # umbral amplio, solo queremos confirmar que algo vuelve
    )
    assert resultado_consulta is not None
    assert len(resultado_consulta["textos"]) > 0
    assert "aprendizaje" in resultado_consulta["textos"][0].lower()


def test_consulta_sin_resultados_relevantes_no_truena():
    # Pregunta deliberadamente sin relación con nada ingerido, con umbral muy estricto
    resultado = consultar_conocimiento(
        "pregunta totalmente fuera de tema xyz123",
        nodos_limite=1,
        umbral_tolerancia=0.01
    )
    # No debe lanzar excepción — debe devolver None limpiamente (esto es la "ceguera" del sistema)
    assert resultado is None or isinstance(resultado, dict)


# ============================================
# LIMPIEZA — se ejecuta automáticamente al terminar todas las pruebas
# ============================================

def teardown_module(module):
    shutil.rmtree(DIRECTORIO_TEMPORAL, ignore_errors=True)