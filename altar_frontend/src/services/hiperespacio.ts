// 1. Contratos de Transferencia (DTOs)
export interface MetadatoNodo {
  title?: string;
  [key: string]: any; // Permite metadatos adicionales sin romper el tipado
}

// NUEVO: Contrato estricto para los tensores sinápticos calculados por ChromaDB
export interface EnlaceRed {
  source: string;
  target: string;
  distancia: number;
}

export interface RespuestaDaemon {
  total_nodos: number;
  ids: string[];
  metadatos: MetadatoNodo[];
  textos: string[]; // La carga útil
  enlaces?: EnlaceRed[]; 
}

interface PaqueteRed {
  status: string;
  data: RespuestaDaemon;
}

// 2. Tubería de Extracción de Datos
export const drenarMarDeTinta = async (): Promise<RespuestaDaemon | null> => {
  try {
    const respuesta = await fetch('http://127.0.0.1:8000/api/altar/mar-de-tinta');
    
    if (!respuesta.ok) {
      throw new Error(`Colapso en la matriz de red. Código HTTP: ${respuesta.status}`);
    }
    
    const json: PaqueteRed = await respuesta.json();
    
    if (json.status === 'success') {
      return json.data;
    }
    return null;
  } catch (error) {
    console.error("[-] Fallo crítico en el puente hiperespacial. ¿Está Uvicorn encendido?", error);
    return null;
  }
};