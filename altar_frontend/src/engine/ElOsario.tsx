import { useState, useEffect } from 'react';

// Tipos de estado para la máquina de estados finitos del proceso
type ProcesoNigromancia = 'inactivo' | 'invocando_llm' | 'ensamblando' | 'completado' | 'error';

export default function ElOsario() {
  const [catalog, setCatalog] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null);
  const [reconstructedText, setReconstructedText] = useState('');
  
  // Nuevo sistema de estados
  const [estadoProceso, setEstadoProceso] = useState<ProcesoNigromancia>('inactivo');
  const [progresoEnsamblaje, setProgresoEnsamblaje] = useState<number>(0);
  const [metricas, setMetricas] = useState<{ raw: number; md: number } | null>(null);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/osario/cuerpos');
        if (!response.ok) throw new Error('Fallo en el enlace');
        const res = await response.json();
        if (res.status === 'success' && Array.isArray(res.data)) {
          setCatalog(res.data);
        }
      } catch (error) {
        console.error("[!] Error:", error);
      }
    };
    fetchCatalog();
  }, []);

  useEffect(() => {
    if (!selectedTitle) return;
    let isMounted = true;

    const fetchCorpseData = async () => {
      setEstadoProceso('invocando_llm');
      setReconstructedText('');
      setProgresoEnsamblaje(0);
      setMetricas(null);
      
      try {
        // Fase 1: Bloqueo de Red (Esperando al LLM)
        const response = await fetch(`http://127.0.0.1:8000/api/osario/resucitar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ titulo: selectedTitle }) 
        });
        
        if (!response.ok) throw new Error('Fallo al exhumar');
        const res = await response.json();
        
        if (!isMounted) return;

        // Fase 2: Recepción y Ensamblaje
        setEstadoProceso('ensamblando');
        const fullText = res.data.markdown_reconstruido;
        setMetricas({
            raw: res.data.metricas.longitud_cruda,
            md: res.data.metricas.longitud_markdown
        });

        let currentLength = 0;
        const chunkSize = Math.ceil(fullText.length / 50); 
        
        const interval = setInterval(() => {
          currentLength += chunkSize;
          if (currentLength > fullText.length) currentLength = fullText.length;
          
          setReconstructedText(fullText.substring(0, currentLength));
          setProgresoEnsamblaje(Math.floor((currentLength / fullText.length) * 100));
          
          if (currentLength >= fullText.length) {
            clearInterval(interval);
            setEstadoProceso('completado');
          }
        }, 30); 

      } catch (error) {
        if (isMounted) {
            setReconstructedText("[!] Fallo crítico. El LLM no pudo cristalizar el cuerpo.");
            setEstadoProceso('error');
        }
      }
    };

    fetchCorpseData();
    return () => { isMounted = false; };
  }, [selectedTitle]);

  const descargarCuerpo = () => {
    if (!selectedTitle || !reconstructedText) return;
    const blob = new Blob([reconstructedText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Frankenstein_${selectedTitle.replace(/\.[^/.]+$/, "")}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={styles.layout}>
      <style>{`
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #0B0E14; }
        ::-webkit-scrollbar-thumb { background: #2a0808; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #660000; }
        .cuerpo-item { transition: all 0.2s ease; border-left: 2px solid transparent; }
        .cuerpo-item:hover { background: #111116; border-left: 2px solid #8b0000; }
        .cuerpo-item.active { background: #1a0505; border-left: 2px solid #ff0000; color: #fff; }
        .cuerpo-item.locked { opacity: 0.4; pointer-events: none; }
        @keyframes pulse { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }
      `}</style>

      <div style={styles.fosa}>
        <h2 style={styles.header}>Fosa Común</h2>
        <div style={styles.lista}>
          {catalog.map((titulo, index) => (
            <div 
              key={index}
              className={`cuerpo-item ${selectedTitle === titulo ? 'active' : ''} ${['invocando_llm', 'ensamblando'].includes(estadoProceso) ? 'locked' : ''}`}
              style={styles.item}
              onClick={() => !['invocando_llm', 'ensamblando'].includes(estadoProceso) && setSelectedTitle(titulo)}
            >
              📄 {titulo}
            </div>
          ))}
        </div>
      </div>

      <div style={styles.mesa}>
        <h2 style={styles.header}>Mesa de Nigromancia</h2>
        
        {selectedTitle ? (
            <div style={styles.altar}>
              <div style={styles.toolbar}>
                 <span style={styles.titleDisplay}>{selectedTitle}</span>
                 <div style={styles.actionsBox}>
                   {estadoProceso === 'completado' && metricas && (
                     <span style={styles.badge}>Masa: {metricas.md} bytes</span>
                   )}
                   <button 
                     disabled={estadoProceso !== 'completado'} 
                     style={estadoProceso === 'completado' ? styles.btnDownload : styles.btnDisabled}
                     onClick={descargarCuerpo}
                   >
                     ⬇ Descargar Restos (.md)
                   </button>
                 </div>
              </div>

              {/* PANTALLA DE INFORMACIÓN DEL PROCESO */}
              {estadoProceso === 'invocando_llm' && (
                  <div style={styles.loadingState}>
                      <div style={{ animation: 'pulse 1.5s infinite', color: '#8b0000', fontSize: '1.2rem', marginBottom: '1rem' }}>
                          [!] Transfiriendo masa cruda al núcleo LLM...
                      </div>
                      <p style={{ color: '#555', fontSize: '0.9rem' }}>Cristalizando estructura semántica. Esto puede tomar varios segundos dependiendo del tamaño del nodo.</p>
                  </div>
              )}

              {estadoProceso === 'ensamblando' && (
                  <div style={styles.loadingState}>
                      <div style={{ color: '#d3d3d3', fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                          Ensamblando cuerpo: {progresoEnsamblaje}%
                      </div>
                      <div style={{ width: '60%', height: '4px', backgroundColor: '#111', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ width: `${progresoEnsamblaje}%`, height: '100%', backgroundColor: '#8b0000', transition: 'width 0.1s linear' }}></div>
                      </div>
                  </div>
              )}
              
              {/* TEXTO RESULTANTE */}
              {['completado', 'error'].includes(estadoProceso) && (
                  <div style={styles.textoContainer}>
                     <pre style={styles.pre}>{reconstructedText}</pre>
                  </div>
              )}
            </div>
        ) : (
            <div style={styles.emptyState}>Selecciona un cuerpo para iniciar el ritual.</div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  layout: { display: 'flex', height: '100%', width: '100%', backgroundColor: '#050507', color: '#a8a8a8', fontFamily: 'monospace' },
  fosa: { width: '30%', minWidth: '250px', borderRight: '1px solid #1a1a24', display: 'flex', flexDirection: 'column', padding: '2rem' },
  mesa: { flex: 1, display: 'flex', flexDirection: 'column', padding: '2rem', backgroundColor: '#0a0a0c' },
  header: { color: '#660000', borderBottom: '1px solid #222', paddingBottom: '1rem', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '1.2rem', marginTop: 0 },
  lista: { overflowY: 'auto', flex: 1, paddingRight: '1rem' },
  item: { padding: '1rem', borderBottom: '1px solid #111', cursor: 'pointer', fontSize: '0.9rem', wordBreak: 'break-word', lineHeight: '1.4' },
  altar: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
  toolbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px dashed #333' },
  titleDisplay: { color: '#d3d3d3', fontWeight: 'bold', fontSize: '1.1rem', maxWidth: '50%', wordBreak: 'break-word' },
  actionsBox: { display: 'flex', alignItems: 'center', gap: '1rem' },
  badge: { color: '#8b0000', border: '1px solid #8b0000', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem' },
  btnDownload: { backgroundColor: '#1a0505', color: '#ff4444', border: '1px solid #8b0000', padding: '0.6rem 1.2rem', cursor: 'pointer', fontWeight: 'bold', borderRadius: '4px', transition: 'all 0.2s' },
  btnDisabled: { backgroundColor: '#0B0E14', color: '#333', border: '1px solid #222', padding: '0.6rem 1.2rem', cursor: 'not-allowed', borderRadius: '4px' },
  loadingState: { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' },
  textoContainer: { flex: 1, overflowY: 'auto', paddingRight: '1rem', paddingBottom: '2rem' },
  pre: { whiteSpace: 'pre-wrap', color: '#e0e0e0', fontSize: '1rem', lineHeight: '1.6', margin: 0, fontFamily: 'monospace' },
  emptyState: { flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#444', fontStyle: 'italic', textAlign: 'center', padding: '2rem' }
};