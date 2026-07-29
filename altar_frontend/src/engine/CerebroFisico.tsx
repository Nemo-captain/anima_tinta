import { forceSimulation, forceLink, forceManyBody, forceCenter } from 'd3-force-3d';
import type { RespuestaDaemon } from '../services/hiperespacio';

export const calcularTopologiaAsincrona = (
  datos: RespuestaDaemon, 
  onProgress: (progreso: number) => void
): Promise<{nodos: any[], enlaces: any[]}> => {
  
  return new Promise((resolve) => {
    const nodos: any[] = [];
    const enlaces: any[] = [];
    const idValidos = new Set<string>();

    datos.ids.forEach((id, i) => {
      if (!id) return;
      nodos.push({ 
        id, 
        label: datos.metadatos[i]?.title || 'Fragmento', 
        domain: datos.metadatos[i]?.domain || 'General',
        x: (Math.random() - 0.5) * 300,
        y: (Math.random() - 0.5) * 300,
        z: (Math.random() - 0.5) * 300
      });
      idValidos.add(id);
    });

    if (datos.enlaces && Array.isArray(datos.enlaces)) {
      datos.enlaces.forEach((e: any) => {
         if (idValidos.has(e.source) && idValidos.has(e.target)) {
           enlaces.push({ source: e.source, target: e.target });
         }
      });
    }

    const simulacion = forceSimulation(nodos)
      .numDimensions(3)
      .force('link', forceLink(enlaces).id((d: any) => d.id).distance(60)) 
      .force('charge', forceManyBody().strength(-200)) 
      .force('center', forceCenter(0, 0, 0)) 
      .stop(); 

    const totalTicks = 150; 
    let currentTick = 0;

    const procesarLote = () => {
      // Reducimos el lote a 5 para que el navegador respire mejor
      const ticksPorFrame = 5; 
      
      for(let i = 0; i < ticksPorFrame && currentTick < totalTicks; i++) {
        simulacion.tick();
        currentTick++;
      }

      onProgress(Math.floor((currentTick / totalTicks) * 100));

      if (currentTick < totalTicks) {
        // EL FIX DE LA RATA: Usamos setTimeout en lugar de rAF.
        // Esto le permite al navegador repintar la barra de carga.
        setTimeout(procesarLote, 10); 
      } else {
        resolve({ nodos, enlaces });
      }
    };

    // Le damos al navegador 50ms iniciales para pintar el HUD 
    // rojo de carga antes de encender la trituradora matemática.
    setTimeout(procesarLote, 50); 
  });
};