def segmentar_texto_deslizante(texto_acumulado: str, tamano_ventana: int = 400, solapamiento: int = 50) -> list:
    """
    Toma un texto masivo en crudo (proveniente del DOM web o de un PDF) 
    y lo fractura aplicando una ventana deslizante con solapamiento semántico.
    Garantiza que no perdamos contexto en las fronteras de los bloques.
    """
    if not texto_acumulado or not isinstance(texto_acumulado, str):
        return []

    palabras = texto_acumulado.split()
    if len(palabras) == 0:
        return []

    salto = tamano_ventana - solapamiento
    # Prevención de bucle infinito si el texto es menor que el tamaño de la ventana
    if salto <= 0:
        salto = tamano_ventana

    fragmentos = []
    
    for i in range(0, len(palabras), salto):
        bloque = palabras[i:i + tamano_ventana]
        fragmentos.append(" ".join(bloque))
        
    print(f"[*] Procesamiento: Texto fracturado en {len(fragmentos)} bloques semánticos continuos.")
    return fragmentos