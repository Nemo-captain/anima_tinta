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

// --- TELEMETRÍA (EL OJO DE LAPLACE) ---
export interface TelemetriaOjo {
  total_nodos: number;
  masa_mb: number;
  carga_cognitiva: number;
  densidad_nodos: number;
  taxonomia: Record<string, number>;
  estado_metabolico: "Voraz" | "Insaciable" | "Famélica" | "Agonizante";
  tiempo_inanicion_horas: number;
  entropia_semantica: number;
  total_invocaciones: number;
  ultima_invocacion: string | null;
  dogmas_activos: {
    temperatura: number;
    tolerancia: number;
  };
  ratio_ceguera: number;
  tension_vectorial: number;
  tasa_colision: number;
}
export const consultarTelemetria = async (): Promise<TelemetriaOjo | null> => {
  try {
    const res = await fetch('http://127.0.0.1:8000/api/telemetria', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data;
  } catch (error) {
    console.error("[-] El Ojo está ciego. Servidor inaccesible.");
    return null;
  }
};

export const obtenerCatalogoOsario = async (): Promise<string[]> => {
  try {
    const res = await fetch('http://127.0.0.1:8000/api/osario/cuerpos');
    if (res.ok) {
      const json = await res.json();
      return json.data || [];
    }
  } catch (error) {
    console.error("[-] Fallo de red: No se pudo acceder al catálogo del Osario.", error);
  }
  return [];
};

export interface DatosResurreccion {
  titulo: string;
  markdown_reconstruido: string;
  metricas: { longitud_cruda: number; longitud_markdown: number };
}

export const resucitarDocumento = async (titulo: string): Promise<DatosResurreccion | null> => {
  try {
    const res = await fetch('http://127.0.0.1:8000/api/osario/resucitar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo })
    });
    if (res.ok) {
      const json = await res.json();
      return json.data;
    }
  } catch (error) {
    console.error("[-] Fallo de red: Anomalía en la resurrección.", error);
  }
  return null;
};