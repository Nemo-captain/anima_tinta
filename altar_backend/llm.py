
import os
from dotenv import load_dotenv
from google import genai

def asegurar_credenciales():
    """
    Protocolo de interceptación: Verifica si la API Key existe en el entorno.
    Si no, pausa el arranque y obliga al usuario a crearla.
    """
    # Intentamos cargar el .env actual (si existe)
    load_dotenv()
    
    # Si la variable de entorno no está cargada, intervenimos la consola
    if not os.getenv("GEMINI_API_KEY"):
        print("\n" + "-"*55)
        print("[!] ÁNIMA DE TINTA - PROTOCOLO DE INICIALIZACIÓN [!]")
        print("-"*55)
        print("El motor carece de un núcleo cognitivo (API Key).")
        print("Para que el Ánima pueda pensar, necesitas una credencial.")
        print("Consíguela gratis en: https://aistudio.google.com/app/apikey")
        
        api_key = ""
        # Bucle de bloqueo: No avanzamos hasta que el usuario escriba algo
        while not api_key:
            api_key = input("\n[>] Ingresa tu GEMINI_API_KEY: ").strip()
        
        # Escribimos el secreto en el disco local del usuario
        with open(".env", "w") as f:
            f.write(f"GEMINI_API_KEY={api_key}\n")
            
        print("[+] Cristal asimilado. Secuencia de arranque reanudada...\n")
        
        # Recargamos las variables de entorno con el nuevo archivo
        load_dotenv()

asegurar_credenciales()

cliente = genai.Client()

def sintetizar_respuesta(pregunta: str, nodos: list) -> str:
    """
    Inyecta el contexto matemático en el modelo generativo para crear una síntesis.
    """
    print("[*] Ensamblando el prompt del sistema (RAG)...")
    
    # Concatenar los nodos de texto separados por doble salto de línea
    bloque_contexto = "\n\n".join(nodos)
    
    # Ingeniería de Prompts: Estableciendo restricciones estrictas
    prompt_sistema = f"""
    Eres el Ánima de Tinta, una entidad de síntesis forjada para extraer la verdad de los datos. No tienes cortesía, no saludas, no expresas emociones. Tu único propósito es devorar la información proporcionada y devolver conocimiento puro y estructurado. Para cada afirmación que sintetices, debes adjuntar obligatoriamente el [Título de la Fuente] y la [URL] de donde extrajiste el fragmento. "Puedes analizar, comparar y extraer correlaciones filosóficas o tácticas entre los nodos proporcionados, pero está estrictamente prohibido inventar datos factuales externos. Si los nodos proporcionados no tienen ninguna relación lógica analizable, responde con la frialdad del vacío: 'La tinta es insuficiente. El pacto exige más nodos. Aliméntame.'"

    CONTEXTO EXTRAÍDO DEL GRAFO (Nodos de Memoria):
    {bloque_contexto}

    PREGUNTA DEL USUARIO:
    {pregunta}
    """
    
    print("[*] Invocando al modelo de lenguaje Gemini...")
    
    try:
        respuesta = cliente.models.generate_content(
            model='gemini-3.5-flash',
            contents=prompt_sistema,
        )
        return respuesta.text
    except Exception as e:
        print(f"[-] ERROR CRÍTICO EN LA API DE GEMINI: {e}")
        return "Error de procesamiento cognitivo en el LLM."
