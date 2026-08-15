import re
from transformers import AutoTokenizer

_tokenizer = None

def _obtener_tokenizer():
    global _tokenizer
    if _tokenizer is None:
        _tokenizer = AutoTokenizer.from_pretrained("intfloat/multilingual-e5-small")
    return _tokenizer

def _dividir_en_oraciones(texto: str) -> list:
    """
    División de oraciones simple pero robusta para español/inglés:
    corta después de . ! ? cuando le sigue un espacio y una mayúscula.
    """
    oraciones = re.split(r'(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])', texto.strip())
    return [o.strip() for o in oraciones if o.strip()]

def segmentar_texto_deslizante(texto_acumulado: str, max_tokens: int = 400, oraciones_solapamiento: int = 2) -> list:
    """
    Fractura un texto masivo en fragmentos conscientes de TOKENS reales del
    modelo E5 (no de palabras), respetando límites de oración y aplicando
    solapamiento por oraciones completas en vez de un corte ciego.
    """
    if not texto_acumulado or not isinstance(texto_acumulado, str):
        return []

    tokenizer = _obtener_tokenizer()
    oraciones = _dividir_en_oraciones(texto_acumulado)
    if not oraciones:
        return []

    fragmentos = []
    bloque_actual = []
    tokens_actuales = 0

    for oracion in oraciones:
        tokens_oracion = len(tokenizer.encode(oracion, add_special_tokens=False))

        # Seguridad: si una sola oración ya excede el límite (texto sin puntuación, URLs, etc.)
        if tokens_oracion > max_tokens:
            ids_truncados = tokenizer.encode(oracion, add_special_tokens=False)[:max_tokens]
            oracion = tokenizer.decode(ids_truncados)
            tokens_oracion = max_tokens

        if tokens_actuales + tokens_oracion > max_tokens and bloque_actual:
            fragmentos.append(" ".join(bloque_actual))
            # Solapamiento por oraciones completas, no por conteo arbitrario de palabras
            bloque_actual = bloque_actual[-oraciones_solapamiento:] if oraciones_solapamiento > 0 else []
            tokens_actuales = sum(len(tokenizer.encode(o, add_special_tokens=False)) for o in bloque_actual)

        bloque_actual.append(oracion)
        tokens_actuales += tokens_oracion

    if bloque_actual:
        fragmentos.append(" ".join(bloque_actual))

    print(f"[*] Procesamiento: Texto fracturado en {len(fragmentos)} bloques semánticos continuos (por tokens, no palabras).")
    return fragmentos