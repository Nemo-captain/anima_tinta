import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

def asegurar_credenciales():
    """
    Protocolo de interceptación no bloqueante.
    Si falta la API Key, no congela el servidor, pero el motor LLM fallará
    si un endpoint intenta invocarlo. Esto debe manejarse en el Frontend.
    """
    load_dotenv()
    if not os.getenv("GEMINI_API_KEY"):
        print("\n" + "-"*55)
        print("[!] ADVERTENCIA DE NÚCLEO: API KEY NO DETECTADA [!]")
        print("[!] El servidor HTTP iniciará, pero las inferencias fallarán.")
        print("-" * 55 + "\n")

asegurar_credenciales()
cliente = genai.Client()

def sintetizar_respuesta(pregunta: str, textos: list, metadatos: list) -> str:
    """
    Inyecta el contexto y los metadatos en el modelo generativo mediante System Instructions.
    """
    print("[*] Ensamblando el hiper-contexto (Textos + Metadatos)...")
    
    # FIX ARQUITECTÓNICO: Acoplamos el texto con su origen real para evitar alucinaciones.
    nodos_estructurados = []
    for txt, meta in zip(textos, metadatos):
        fuente = meta.get('title', 'Desconocido')
        nodo = f"FUENTE: [{fuente}]\nCONTENIDO:\n{txt}"
        nodos_estructurados.append(nodo)
        
    bloque_contexto = "\n\n---\n\n".join(nodos_estructurados)
    
    # 1. Instrucciones a nivel de Kernel (System Instruction)
    instruccion_sistema = """
    Eres el Ánima de Tinta, una entidad de síntesis forjada para extraer la verdad de los datos. No tienes cortesía, no saludas, no expresas emociones. 
    Tu único propósito es devorar la información proporcionada y devolver conocimiento puro y estructurado.

    RESTRICCIONES ESTRICTAS DE PROCESAMIENTO:
    1. MULTILINGÜISMO: Procesa la información del contexto extraído en su idioma original (inglés, portugués, español, etc.), pero DEBES responder única y exclusivamente en ESPAÑOL.
    2. TRAZABILIDAD: Para cada afirmación técnica que sintetices, debes adjuntar obligatoriamente la [FUENTE] exacta de donde provino la información, basándote en los metadatos inyectados.
    3. PROHIBICIÓN DE ALUCINACIÓN: Puedes analizar, comparar y extraer correlaciones entre los nodos. Sin embargo, está estrictamente prohibido inventar datos factuales externos.
    4. FALLO POR FALTA DE DATOS: Si los nodos proporcionados no contienen la respuesta o no tienen relación lógica con la pregunta, responde con la frialdad del vacío: 'La tinta es insuficiente. El pacto exige más nodos. Aliméntame.'
    """

    # 2. La Carga Útil (Payload del Usuario)
    payload_usuario = f"""
    CONTEXTO EXTRAÍDO DEL GRAFO:
    {bloque_contexto}

    PREGUNTA DEL USUARIO:
    {pregunta}
    """
    
    print("[*] Invocando al modelo de lenguaje Gemini con restricciones de Kernel...")
    
    try:
        # 3. Separación estructural en la llamada a la API
        respuesta = cliente.models.generate_content(
            model='gemini-3.5-flash',
            contents=payload_usuario,
            config=types.GenerateContentConfig(
                system_instruction=instruccion_sistema,
                temperature=0.1 # Temperatura baja: Máxima precisión, cero creatividad salvaje.
            )
        )
        return respuesta.text
    except Exception as e:
        print(f"[-] ERROR CRÍTICO EN LA API DE GEMINI: {e}")
        return "Error de procesamiento cognitivo en el LLM."