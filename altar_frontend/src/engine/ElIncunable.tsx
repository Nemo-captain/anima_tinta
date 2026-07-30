import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import 'katex/dist/katex.min.css';

interface Fuente {
  title: string;
  chunk_index?: number;
  domain?: string;
}

interface Mensaje {
  id: string;
  rol: 'usuario' | 'anima';
  texto: string;
  nodos_usados?: number;
  fuentes?: Fuente[];
}

export const ElIncunable: React.FC = () => {
  const [inputUsuario, setInputUsuario] = useState('');
  
  // Mutex de I/O
  const [isProcesando, setIsProcesando] = useState(false);
  
  // Control del Layout Dinámico
  const [panelAbierto, setPanelAbierto] = useState(true);

  // Hidratación desde localStorage (Persistencia Efímera)
  const [historial, setHistorial] = useState<Mensaje[]>(() => {
    const caché = localStorage.getItem('historial_incunable');
    if (caché) {
      try {
        return JSON.parse(caché);
      } catch (e) {
        console.error("[-] Fallo al deserializar la caché local.");
      }
    }
    return [{
      id: '1',
      rol: 'anima',
      texto: "El tintero está abierto. Las leyes de invocación definen mi naturaleza.",
    }];
  });

  const [dogmas, setDogmas] = useState({
    system_prompt: "Analiza el contexto y busca relaciones implícitas. Si hay vacíos lógicos en la información, señálalos. Mantén un enfoque determinista y técnico.",
    temperatura: 0.1,
    tolerancia: 0.25,
  });

  const [estadoGuardado, setEstadoGuardado] = useState<'reposo' | 'procesando' | 'sellado' | 'error'>('reposo');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Guardar en disco local cada vez que mute el historial
  useEffect(() => {
    localStorage.setItem('historial_incunable', JSON.stringify(historial));
  }, [historial]);

  useEffect(() => {
    const leerDogmas = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8000/api/dogmas', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          setDogmas({
            system_prompt: json.data.system_prompt || "",
            temperatura: json.data.temperatura ?? 0.1,
            tolerancia: json.data.tolerancia ?? 0.25
          });
        }
      } catch (error) {
        console.error("[-] Fallo de telemetría: No se pudo contactar al núcleo.", error);
      }
    };
    leerDogmas();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [historial]);

  const sellarPacto = async () => {
    setEstadoGuardado('procesando');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/dogmas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dogmas)
      });
      
      if (res.ok) {
        setEstadoGuardado('sellado');
        setTimeout(() => setEstadoGuardado('reposo'), 2000); 
      } else {
        setEstadoGuardado('error');
      }
    } catch (error) {
      console.error("[-] Colapso de red al intentar sellar el pacto.", error);
      setEstadoGuardado('error');
      setTimeout(() => setEstadoGuardado('reposo'), 3000);
    }
  };

  const purgarHistorial = () => {
    const estadoLimpio: Mensaje[] = [{ id: Date.now().toString(), rol: 'anima', texto: "Memoria local purgada. El sistema se ha reiniciado." }];
    setHistorial(estadoLimpio);
    localStorage.removeItem('historial_incunable');
  };

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcesando) return; // Validación del Mutex

    const textoPregunta = inputUsuario.trim();
    if (!textoPregunta) return;

    setIsProcesando(true);
    const idUsuario = Date.now().toString();
    const idAnima = (Date.now() + 1).toString();

    setHistorial(prev => [...prev, { id: idUsuario, rol: 'usuario', texto: textoPregunta }]);
    setInputUsuario('');

    setHistorial(prev => [...prev, { id: idAnima, rol: 'anima', texto: "✦ Canalizando el hiperespacio..." }]);

    try {
      const res = await fetch('http://127.0.0.1:8000/consultar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pregunta: textoPregunta, nodos: 5 })
      });

      if (res.ok) {
        const json = await res.json();
        const respuestaLLM = json.data.respuesta;
        const arrayFuentes = json.data.fuentes || [];
        const nodosUsados = arrayFuentes.length;

        setHistorial(prev => prev.map(msg => 
          msg.id === idAnima ? { ...msg, texto: respuestaLLM, nodos_usados: nodosUsados, fuentes: arrayFuentes } : msg
        ));
      } else {
        const errorData = await res.json();
        setHistorial(prev => prev.map(msg => 
          msg.id === idAnima ? { ...msg, texto: `[ BLOQUEO COGNITIVO ]: ${errorData.detail || "Fallo en la síntesis."}` } : msg
        ));
      }
    } catch (error) {
      setHistorial(prev => prev.map(msg => 
        msg.id === idAnima ? { ...msg, texto: "[ ANOMALÍA DE RED ]: Conexión con el núcleo del Ánima interrumpida." } : msg
      ));
    } finally {
      setIsProcesando(false); // Liberación del Mutex
    }
  };

  const renderizarBotonGuardado = () => {
    switch (estadoGuardado) {
      case 'procesando': return { texto: '[ Cifrando... ]', color: '#8b949e', border: '#8b949e' };
      case 'sellado': return { texto: '[ PACTO INMUTABLE ]', color: '#0B0E14', bg: '#38bdf8', border: '#38bdf8' };
      case 'error': return { texto: '[ ANOMALÍA I/O ]', color: '#f43f5e', border: '#f43f5e' };
      default: return { texto: '[ Sellar Nuevo Pacto ]', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.1)', border: '#38bdf8' };
    }
  };

  const btnStyle = renderizarBotonGuardado();

  return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', backgroundColor: '#0B0E14', color: '#c9d1d9', fontFamily: 'monospace', overflow: 'hidden' }}>
      
      {/* PANEL IZQUIERDO: EL DIÁLOGO */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: panelAbierto ? '1px solid rgba(56, 189, 248, 0.1)' : 'none', position: 'relative', transition: 'all 0.3s ease' }}>
        
        {/* Cabecera dinámica con controles minimalistas */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 30px', borderBottom: '1px solid rgba(139, 148, 158, 0.2)', background: 'linear-gradient(180deg, rgba(21,25,33,1) 0%, rgba(11,14,20,0) 100%)' }}>
          <div>
            <h2 style={{ margin: 0, color: '#e0e0e0', fontWeight: 'normal', letterSpacing: '2px', fontSize: '18px' }}>
              <span style={{ color: '#38bdf8' }}>✦</span> EL INCUNABLE
            </h2>
            <span style={{ fontSize: '12px', color: '#8b949e' }}>Canal de Síntesis y Resonancia Cognitiva</span>
          </div>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {/* Botón Purgar (Orgánico y destructivo al hover) */}
            <button 
              onClick={purgarHistorial} 
              title="Purgar Memoria"
              style={{ background: 'transparent', border: '1px solid transparent', color: '#8b949e', cursor: 'pointer', padding: '6px', borderRadius: '4px', display: 'flex', alignItems: 'center', transition: 'all 0.2s ease' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#f43f5e'; e.currentTarget.style.background = 'rgba(244, 63, 94, 0.1)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = '#8b949e'; e.currentTarget.style.background = 'transparent'; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
              </svg>
            </button>
            
            {/* Divisor Visual */}
            <div style={{ width: '1px', height: '16px', background: 'rgba(139, 148, 158, 0.3)', margin: '0 4px' }}></div>

            {/* Botón Toggle Panel (Estado Táctico) */}
            <button 
              onClick={() => setPanelAbierto(!panelAbierto)} 
              title={panelAbierto ? "Ocultar Leyes de Invocación" : "Mostrar Leyes de Invocación"}
              style={{ background: panelAbierto ? 'rgba(56, 189, 248, 0.1)' : 'transparent', border: panelAbierto ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid transparent', color: panelAbierto ? '#38bdf8' : '#8b949e', cursor: 'pointer', padding: '6px', borderRadius: '4px', display: 'flex', alignItems: 'center', transition: 'all 0.2s ease' }}
              onMouseEnter={(e) => !panelAbierto && (e.currentTarget.style.color = '#c9d1d9')}
              onMouseLeave={(e) => !panelAbierto && (e.currentTarget.style.color = '#8b949e')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="15" y1="3" x2="15" y2="21"></line>
              </svg>
            </button>
          </div>
        </div>

        {/* Historial de Chat */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {historial.map((msg) => (
            <div key={msg.id} style={{ alignSelf: msg.rol === 'usuario' ? 'flex-end' : 'flex-start', maxWidth: panelAbierto ? '85%' : '70%', display: 'flex', flexDirection: 'column', alignItems: msg.rol === 'usuario' ? 'flex-end' : 'flex-start', transition: 'max-width 0.3s ease' }}>
              <span style={{ fontSize: '10px', color: msg.rol === 'usuario' ? '#8b949e' : '#38bdf8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                {msg.rol === 'usuario' ? 'Invocador' : 'Ánima de Tinta'}
              </span>
              
              <div style={{ padding: '14px 18px', borderRadius: '6px', background: msg.rol === 'usuario' ? 'rgba(48, 54, 61, 0.4)' : 'rgba(21, 25, 33, 0.8)', borderLeft: msg.rol === 'anima' ? '2px solid #38bdf8' : 'none', borderRight: msg.rol === 'usuario' ? '2px solid #8b949e' : 'none', lineHeight: '1.6', fontSize: '14px', color: '#e0e0e0', boxShadow: msg.rol === 'anima' ? '0 4px 20px rgba(0,0,0,0.3)' : 'none', overflowX: 'auto', width: '100%' }}>
                {msg.rol === 'usuario' ? (
                  <span style={{ whiteSpace: 'pre-wrap' }}>{msg.texto}</span>
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm, remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline && match ? (
                          <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" {...props}>
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        ) : (
                          <code className={className} style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', padding: '2px 4px', borderRadius: '4px' }} {...props}>{children}</code>
                        );
                      }
                    }}
                  >
                    {msg.texto}
                  </ReactMarkdown>
                )}
              </div>

              {msg.nodos_usados && msg.nodos_usados > 0 && (
                <details style={{ marginTop: '8px', cursor: 'pointer', outline: 'none', width: '100%' }}>
                  <summary style={{ fontSize: '10px', color: '#8b949e', userSelect: 'none' }}>
                    [ {msg.nodos_usados} Nodos de Tinta Extraídos. Haz clic para inspeccionar ]
                  </summary>
                  <div style={{ marginTop: '8px', padding: '10px', background: 'rgba(11, 14, 20, 0.6)', border: '1px solid rgba(139, 148, 158, 0.2)', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {msg.fuentes?.map((f, i) => (
                      <div key={i} style={{ fontSize: '11px', color: '#a5d6ff', display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                        <span style={{ color: '#38bdf8', flexShrink: 0 }}>◈</span>
                        {f.title ? (
                          <>
                            {/* Truncamiento inteligente del título */}
                            <span style={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }} title={f.title}>
                              {f.title}
                            </span>
                            
                            <span style={{ color: '#484f58', whiteSpace: 'nowrap', flexShrink: 0 }}>| Frag: {f.chunk_index ?? 'N/A'}</span>
                            <span style={{ color: '#484f58', marginLeft: 'auto', whiteSpace: 'nowrap', flexShrink: 0 }}>[{f.domain || 'Base'}]</span>
                            
                            {/* Botón con flexShrink: 0 para evitar el colapso */}
                            <button 
                              onClick={() => {
                                window.dispatchEvent(new CustomEvent('NavegacionSintetica', { detail: { vista: 'tintero' } }));
                                setTimeout(() => {
                                  window.dispatchEvent(new CustomEvent('FocalizarNodo', { detail: { title: f.title } }));
                                }, 100);
                              }}
                              style={{ 
                                background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8', 
                                cursor: 'pointer', fontSize: '10px', marginLeft: '10px', borderRadius: '3px', padding: '2px 6px',
                                whiteSpace: 'nowrap', flexShrink: 0 
                              }}
                            >
                              Ubicar
                            </button>
                          </>
                        ) : (
                          <span style={{ color: '#f43f5e' }}>ANOMALÍA METADATOS: {JSON.stringify(f)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Input Formulario */}
        <div style={{ padding: '20px 30px', background: '#0B0E14' }}>
          <form onSubmit={manejarEnvio} style={{ display: 'flex', gap: '10px' }}>
            <input 
              type="text" 
              value={inputUsuario} 
              onChange={(e) => setInputUsuario(e.target.value)} 
              disabled={isProcesando}
              placeholder={isProcesando ? "El Ánima está computando..." : "Escribe tu consulta al abismo..."} 
              style={{ flex: 1, background: 'rgba(21, 25, 33, 0.8)', border: '1px solid rgba(139, 148, 158, 0.3)', color: '#e0e0e0', padding: '15px 20px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '14px', outline: 'none', transition: 'border 0.3s ease', opacity: isProcesando ? 0.5 : 1 }} 
              onFocus={(e) => !isProcesando && (e.target.style.border = '1px solid #38bdf8')} 
              onBlur={(e) => !isProcesando && (e.target.style.border = '1px solid rgba(139, 148, 158, 0.3)')} 
            />
            <button 
              type="submit" 
              disabled={isProcesando}
              style={{ background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8', padding: '0 25px', borderRadius: '4px', cursor: isProcesando ? 'not-allowed' : 'pointer', fontFamily: 'monospace', textTransform: 'uppercase', fontWeight: 'bold', transition: 'all 0.2s ease', boxShadow: '0 0 10px rgba(56, 189, 248, 0.1)', opacity: isProcesando ? 0.5 : 1 }}
            >
              {isProcesando ? '...' : 'Invocar'}
            </button>
          </form>
        </div>
      </div>

      {/* PANEL DERECHO: LEYES DE INVOCACIÓN (Renderizado Condicional) */}
      {panelAbierto && (
        <div style={{ width: '380px', minWidth: '380px', background: '#11141A', padding: '30px', display: 'flex', flexDirection: 'column', gap: '25px', overflowY: 'auto', borderLeft: '1px solid rgba(139, 148, 158, 0.1)' }}>
          <h3 style={{ margin: 0, color: '#e0e0e0', fontSize: '14px', letterSpacing: '1px', borderBottom: '1px solid rgba(139, 148, 158, 0.2)', paddingBottom: '10px' }}>
            LEYES DE INVOCACIÓN
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>Los Grilletes</label>
            <span style={{ fontSize: '10px', color: '#484f58', marginBottom: '5px' }}>Define cómo el Ánima debe razonar: extracción literal, deducción lógica, búsqueda de vacíos, etc.</span>
            <textarea
              value={dogmas.system_prompt}
              onChange={(e) => setDogmas({...dogmas, system_prompt: e.target.value})}
              style={{ width: '100%', height: '140px', background: 'rgba(11, 14, 20, 0.8)', border: '1px solid rgba(139, 148, 158, 0.3)', color: '#a5d6ff', padding: '12px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '12px', resize: 'none', outline: 'none', lineHeight: '1.5', boxSizing: 'border-box' }}
              onFocus={(e) => e.target.style.border = '1px solid #38bdf8'} onBlur={(e) => e.target.style.border = '1px solid rgba(139, 148, 158, 0.3)'}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>Temperatura</label>
              <span style={{ color: '#38bdf8', fontSize: '12px' }}>{dogmas.temperatura}</span>
            </div>
            <span style={{ fontSize: '10px', color: '#484f58' }}>Controla la aleatoriedad. 0.0 produce respuestas deterministas. 1.0 permite extrapolación.</span>
            <input type="range" min="0" max="1" step="0.1" value={dogmas.temperatura} onChange={(e) => setDogmas({...dogmas, temperatura: parseFloat(e.target.value)})} style={{ width: '100%', cursor: 'pointer', accentColor: '#38bdf8' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>Umbral de Incertidumbre</label>
              <span style={{ color: '#38bdf8', fontSize: '12px' }}>{dogmas.tolerancia}</span>
            </div>
            <span style={{ fontSize: '10px', color: '#484f58' }}>Define el radio de búsqueda espacial (Distancia de Coseno).</span>
            <input type="range" min="0.1" max="1.0" step="0.05" value={dogmas.tolerancia} onChange={(e) => setDogmas({...dogmas, tolerancia: parseFloat(e.target.value)})} style={{ width: '100%', cursor: 'pointer', accentColor: '#38bdf8' }} />
          </div>

          <button 
            onClick={sellarPacto}
            disabled={estadoGuardado === 'procesando'}
            style={{ marginTop: 'auto', background: btnStyle.bg || 'transparent', border: `1px solid ${btnStyle.border}`, color: btnStyle.color, padding: '12px', borderRadius: '4px', cursor: estadoGuardado === 'procesando' ? 'not-allowed' : 'pointer', fontFamily: 'monospace', textTransform: 'uppercase', fontWeight: 'bold', transition: 'all 0.3s ease' }}
          >
            {btnStyle.texto}
          </button>
        </div>
      )}
    </div>
  );
};