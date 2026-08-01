import fitz  # PyMuPDF
from rapidocr_onnxruntime import RapidOCR
from procesamiento import segmentar_texto_deslizante

# Instanciamos el motor ONNX en memoria una sola vez
motor_ocr = RapidOCR()

def procesar_pagina(pagina, umbral_caracteres=50):
    """
    Extrae el texto de una página PDF. Si detecta ceguera semántica (escaneo),
    desvía la ejecución hacia el motor de inferencia tensorial (RapidOCR).
    """
    texto_crudo = pagina.get_text().strip()
    imagenes_incrustadas = pagina.get_images()
    
    if len(texto_crudo) < umbral_caracteres and len(imagenes_incrustadas) > 0:
        print("[!] Ceguera detectada. Redirigiendo matriz al motor ONNX...")
        pix = pagina.get_pixmap(dpi=150)
        img_bytes = pix.tobytes("png")
        
        resultados, _ = motor_ocr(img_bytes)
        
        if resultados:
            textos_detectados = [linea[1] for linea in resultados]
            texto_crudo = "\n".join(textos_detectados)
        else:
            texto_crudo = ""
            
    return texto_crudo

def ingerir_documento_local(ruta_pdf):
    """
    Abre un PDF físico, itera sobre sus páginas aplicando heurística de ceguera,
    y delega la segmentación al módulo centralizado de procesamiento.
    """
    print(f"[*] Iniciando ingesta binaria: {ruta_pdf}")
    
    try:
        documento = fitz.open(ruta_pdf)
    except Exception as e:
        print(f"[-] Error fatal al abrir el contenedor PDF: {e}")
        return []

    texto_acumulado = ""

    for num_pagina in range(len(documento)):
        pagina = documento[num_pagina]
        texto_acumulado += procesar_pagina(pagina) + "\n"
    
    documento.close()

    # Delegación al procesador centralizado
    return segmentar_texto_deslizante(texto_acumulado)