import { useState, useEffect } from 'react';
import { PanelCodice } from './components/PanelCodice';
import { drenarMarDeTinta, type RespuestaDaemon } from './services/hiperespacio';
import { MarDeTinta } from './engine/MarDeTinta';
import './index.css';

function App() {
  const [vistaActiva, setVistaActiva] = useState<string>('tintero');
  const [datosTinta, setDatosTinta] = useState<RespuestaDaemon | null>(null);

  useEffect(() => {
    // Secuencia de arranque: Conectar a FastAPI
    const iniciarExtraccion = async () => {
      const datos = await drenarMarDeTinta();
      if (datos) setDatosTinta(datos);
    };
    iniciarExtraccion();
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#0d1117', margin: 0, overflow: 'hidden' }}>
      
      {/* 1. Módulo de Navegación Lateral */}
      <PanelCodice 
        vistaActiva={vistaActiva} 
        setVistaActiva={setVistaActiva} 
        nodosEnMemoria={datosTinta ? datosTinta.total_nodos : 0} 
      />
      
      {/* 2. Módulo de Renderizado Principal */}
      <main style={{ flex: 1, position: 'relative' }}>
        {vistaActiva === 'tintero' ? (
          <div style={{ height: '100%', width: '100%' }}>
            {datosTinta ? (
              <MarDeTinta datos={datosTinta} />
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#8b0000', fontFamily: 'monospace' }}>
                Extrayendo tinta...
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

export default App;