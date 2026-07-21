import { forceSimulation, forceLink, forceManyBody, forceCenter } from 'd3-force-3d';
import type { RespuestaDaemon } from '../services/hiperespacio';

export interface NodoFisico {
  id: string;
  isCore: boolean;
  name: string;
  x?: number;
  y?: number;
  z?: number;
}

// El motor d3-force muta los strings iniciales y los convierte en los objetos físicos reales
export interface EnlaceFisico {
  source: NodoFisico;
  target: NodoFisico;
}

export const encenderMotorFisico = (
  datos: RespuestaDaemon, 
  onTick: (nodos: NodoFisico[], enlaces: EnlaceFisico[]) => void
) => {
  const nodos: NodoFisico[] = [{ id: 'CORE', isCore: true, name: 'El Abismo' }];
  
  // Usamos 'any' en la inicialización porque d3 mutará esta estructura milisegundos después
  const enlaces: any[] = [];

  datos.ids.forEach((id, i) => {
    if (!id) return;
    nodos.push({ id, isCore: false, name: datos.metadatos[i]?.title || 'Fragmento' });
    enlaces.push({ source: id, target: 'CORE' });
  });

  const simulacion = forceSimulation(nodos as any)
    .numDimensions(3)
    .force('link', forceLink(enlaces).id((d: any) => d.id).distance(60)) 
    .force('charge', forceManyBody().strength((d: any) => d.isCore ? -400 : -30)) 
    .force('center', forceCenter(0, 0, 0)) 
    .on('tick', () => {
      // Ahora disparamos ambos arrays al lienzo WebGL
      onTick([...nodos], [...enlaces]); 
    });

  return simulacion;
};