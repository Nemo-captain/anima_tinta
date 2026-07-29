import { useState, useEffect } from 'react';
import { PanelCodice } from './components/PanelCodice';
import { drenarMarDeTinta, type RespuestaDaemon } from './services/hiperespacio';
import { MarDeTinta } from './engine/MarDeTinta';
import './index.css';

export function App() {
  const [vistaActiva, setVistaActiva] = useState<string>('tintero');
  const [datosTinta, setDatosTinta] = useState<RespuestaDaemon | null>(null);
  const [cargandoTinta, setCargandoTinta] = useState<boolean>(false);

  // EFECTO LAZY: Solo dispara la petición cuando la vista activa es 'tintero' y los datos están vacíos
  useEffect(() => {
    if (vistaActiva === 'tintero' && !datosTinta && !cargandoTinta) {
      const activarHipervisor = async () => {
        setCargandoTinta(true);
        const datos = await drenarMarDeTinta();
        if (datos) setDatosTinta(datos);
        setCargandoTinta(false);
      };
      activarHipervisor();
    }
  }, [vistaActiva, datosTinta, cargandoTinta]);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#0d1117', margin: 0, overflow: 'hidden' }}>
      
      <PanelCodice 
        vistaActiva={vistaActiva} 
        setVistaActiva={setVistaActiva} 
        nodosEnMemoria={datosTinta ? datosTinta.total_nodos : 0} 
      />
      
      <main style={{ flex: 1, position: 'relative' }}>
        {vistaActiva === 'tintero' ? (
          <div style={{ height: '100%', width: '100%' }}>
            {datosTinta ? (
              <MarDeTinta datos={datosTinta} />
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#8b0000', fontFamily: 'monospace' }}>
                {cargandoTinta ? "Despertando al Daemon y extrayendo topología..." : "Inactivo. Selecciona El Tintero."}
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#8b949e', fontFamily: 'monospace' }}>
            <h2>[ Módulo {vistaActiva.toUpperCase()} en construcción ]</h2>
          </div>
        )}
      </main>
      
    </div>
  );
}