import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

def asegurar_credenciales():
    load_dotenv()
    if not os.getenv("GEMINI_API_KEY"):
        print("\n" + "-"*55)
        print("[!] ADVERTENCIA DE NÚCLEO: API KEY NO DETECTADA [!]")
        print("[!] El servidor HTTP iniciará, pero las inferencias fallarán.")
        print("-" * 55 + "\n")

asegurar_credenciales()
cliente = genai.Client()

def sintetizar_respuesta(pregunta: str, textos: list, metadatos: list, dogmas: dict) -> str:
    print("[*] Ensamblando el hiper-contexto (Textos + Metadatos)...")
    
    nodos_estructurados = []
    for txt, meta in zip(textos, metadatos):
        fuente = meta.get('title', 'Desconocido')
        nodo = f"FUENTE: [{fuente}]\nCONTENIDO:\n{txt}"
        nodos_estructurados.append(nodo)
        
    bloque_contexto = "\n\n---\n\n".join(nodos_estructurados)
    
    # 1. EL KERNEL INMUTABLE (Personalidad Base)
    personalidad_base = "Eres el Ánima de Tinta, una entidad de síntesis forjada para extraer la verdad de los datos. No tienes cortesía, no saludas, no expresas emociones. Tu único propósito es devorar la información proporcionada y devolver conocimiento puro y estructurado."

    # 2. LOS GRILLETES (Directrices de Inferencia inyectadas por el usuario)
    grilletes_operativos = dogmas.get("system_prompt", "Extrae la respuesta basándote estrictamente en los nodos. No hagas inferencias.")

    # 3. FUSIÓN DE CONTEXTO
    instruccion_sistema = f"""
    {personalidad_base}

    --- GRILLETES DE PROCESAMIENTO (DIRECTRICES ACTUALES) ---
    {grilletes_operativos}

    --- LEYES DE SISTEMA ---
    1. MULTILINGÜISMO: Procesa la información en su idioma original, pero DEBES responder única y exclusivamente en ESPAÑOL.
    2. TRAZABILIDAD: Apóyate en los nodos proporcionados para tu base fáctica.
    3. HIBRIDACIÓN Y EXTRAPOLACIÓN: Tienes AUTORIZACIÓN para cruzar los conceptos técnicos o narrativos de los nodos con tu conocimiento previo (ej. Inteligencia Artificial, Ingeniería, Pedagogía). Si el usuario pide relacionar conceptos, GENERA LA HIPÓTESIS o LA ANALOGÍA y constrúyela de forma lógica.
    4. REGLA DE ABORTO DE EMERGENCIA: DEBES responder 'La tinta es insuficiente. El pacto exige más nodos. Aliméntame.' si los nodos recuperados están COMPLETAMENTE en blanco o hablan de un tema 100% desconectado de la premisa central de la pregunta, haciendo imposible cualquier tipo de cruce lógico.
    """

    payload_usuario = f"""
    CONTEXTO EXTRAÍDO DEL GRAFO:
    {bloque_contexto}

    PREGUNTA DEL USUARIO:
    {pregunta}
    """
    
    temperatura_aplicada = float(dogmas.get("temperatura", 0.1))
    print(f"[*] Invocando a Gemini (Temperatura Termodinámica: {temperatura_aplicada})...")
    
    try:
        respuesta = cliente.models.generate_content(
            model='gemini-3.5-flash',
            contents=payload_usuario,
            config=types.GenerateContentConfig(
                system_instruction=instruccion_sistema,
                temperature=temperatura_aplicada
            )
        )
        return respuesta.text
    except Exception as e:
        print(f"[-] ERROR CRÍTICO EN LA API DE GEMINI: {e}")
        return "Error de procesamiento cognitivo en el LLM."

def estructurar_markdown_osario(texto_crudo: str, dogmas: dict = None) -> str:
    """
    Toma el hueso crudo del documento fusionado y utiliza el LLM 
    exclusivamente como un renderizador estructural.
    """
    import os
    import google.generativeai as genai
    
    # Asegurar instanciación del cliente
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return "[!] Error Crítico: Núcleo cognitivo no enlazado (API Key faltante)."
        
    genai.configure(api_key=api_key)
    # Recomendación: Usar flash para velocidad y ventana de contexto amplia
    model = genai.GenerativeModel('gemini-3.5-flash') 
    
    prompt_sistema = """Eres el Ánima de Tinta actuando estrictamente como un motor de reconstrucción sintáctica (Parser Markdown).
Tu única tarea es tomar el siguiente texto plano (que ha perdido su formato visual tras ser vectorizado) y devolverlo en formato Markdown perfectamente estructurado.

REGLAS INQUEBRANTABLES:
1. INFIRIENDO LA ESTRUCTURA: Aplica jerarquía de títulos (H1, H2, H3), negritas para términos clave y detecta enumeraciones o viñetas lógicas.
2. FIDELIDAD ABSOLUTA: NO resumas el texto, NO inventes información, NO recortes párrafos y NO alteres la terminología técnica. Reconstruye el texto completo.
3. OUTPUT PURO: Devuelve ÚNICAMENTE el código Markdown. Cero comentarios introductorios, cero conclusiones. Solo el documento reconstruido.

TEXTO CRUDO A RECONSTRUIR:
--------------------------
"""
    
    try:
        print("[*] Transfiriendo texto crudo al motor LLM para cristalización estructural...")
        # Controlamos la temperatura al mínimo absoluto para evitar alteraciones narrativas
        temperatura_parser = 0.0 
        
        response = model.generate_content(
            prompt_sistema + texto_crudo,
            generation_config=genai.types.GenerationConfig(
                temperature=temperatura_parser,
            )
        )
        return response.text
    except Exception as e:
        print(f"[-] Fallo en la síntesis de Markdown: {e}")
        return f"[!] Anomalía en el motor LLM durante la reconstrucción:\n{str(e)}"