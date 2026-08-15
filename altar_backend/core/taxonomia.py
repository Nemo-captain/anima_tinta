DOMINIOS_VALIDOS = {
    "Académico": [
        "aprendizaje_computacional",
        "simulacion",
        "procesos_estocasticos",
        "investigacion",
        "redes",
    ],
    "Investigación": [],
    "Exploratorio": [
        "anime",
        "filosofía",
        "religión",
        "ciencia",
    ],
}

def validar_taxonomia(domain: str, subdomain: str) -> bool:
    if domain not in DOMINIOS_VALIDOS:
        return False
    subdominios_permitidos = DOMINIOS_VALIDOS[domain]
    # Si la lista de subdominios para ese domain está vacía, se acepta cualquier subdomain
    # (útil para "ariadna", que aún no tiene subcategorías fijas)
    if subdominios_permitidos and subdomain not in subdominios_permitidos:
        return False
    return True