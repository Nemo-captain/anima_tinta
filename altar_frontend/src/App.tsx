import { useState, useEffect } from 'react';
import { PanelCodice } from './components/PanelCodice';
import { drenarMarDeTinta, type RespuestaDaemon } from './services/hiperespacio';
import { MarDeTinta } from './engine/MarDeTinta';
import { ElIncunable } from './engine/ElIncunable'; 
import { ElOjo } from './engine/ElOjo';
import './index.css';
import ElOsario from './engine/ElOsario';

export function App() {
  const [vistaActiva, setVistaActiva] = useState<string>('tintero');
  const [datosTinta, setDatosTinta] = useState<RespuestaDaemon | null>(null);
  const [cargandoTinta, setCargandoTinta] = useState<boolean>(false);

  // EFECTO LAZY: Carga la topología una sola vez
  useEffect(() => {
    if (!datosTinta && !cargandoTinta) {
      const activarHipervisor = async () => {
        setCargandoTinta(true);
        const datos = await drenarMarDeTinta();
        if (datos) setDatosTinta(datos);
        setCargandoTinta(false);
      };
      activarHipervisor();
    }
  }, [datosTinta, cargandoTinta]);

  // BUS DE EVENTOS: Escuchar peticiones de navegación desde El Incunable
  useEffect(() => {
    const cambiarVista = (e: any) => setVistaActiva(e.detail.vista);
    window.addEventListener('NavegacionSintetica', cambiarVista);
    return () => window.removeEventListener('NavegacionSintetica', cambiarVista);
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#0B0E14', margin: 0, overflow: 'hidden' }}>
      
      <PanelCodice vistaActiva={vistaActiva} setVistaActiva={setVistaActiva} nodosEnMemoria={datosTinta ? datosTinta.total_nodos : 0} />
      
      <main style={{ flex: 1, position: 'relative' }}>
        
        {/* Módulo 1: El Tintero (RENDERIZADO PERSISTENTE) */}
        <div style={{ height: '100%', width: '100%', display: vistaActiva === 'tintero' ? 'block' : 'none' }}>
          {datosTinta ? (
            <MarDeTinta datos={datosTinta} />
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#38bdf8', fontFamily: 'monospace' }}>
              {cargandoTinta ? "Despertando al Daemon y extrayendo topología..." : "Iniciando hipervisor..."}
            </div>
          )}
        </div>

        {/* Módulo 2: El Incunable (RENDERIZADO PERSISTENTE) */}
        <div style={{ height: '100%', width: '100%', display: vistaActiva === 'incunable' ? 'block' : 'none' }}>
          <ElIncunable />
        </div>

        {/* Módulo 3: El Pacto / El Ojo (RENDERIZADO CONDICIONAL) */}
        {vistaActiva === 'pacto' && (
          <ElOjo />
        )}

        {/* Módulo 4: El Osario (RENDERIZADO PERSISTENTE) */}
        <div style={{ height: '100%', width: '100%', display: vistaActiva === 'osario' ? 'block' : 'none' }}>
          <ElOsario />
        </div>

        {/* Módulos en Cuarentena */}
        {['ambar'].includes(vistaActiva) && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#8b949e', fontFamily: 'monospace' }}>
            <h2>[ Módulo {vistaActiva.toUpperCase()} en forja estructural ]</h2>
          </div>
        )}

      </main>
    </div>
  );
}