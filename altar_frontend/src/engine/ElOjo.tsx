import { useState, useEffect } from 'react';
import { consultarTelemetria, type TelemetriaOjo } from '../services/hiperespacio';

export function ElOjo() {
  const [telemetria, setTelemetria] = useState<TelemetriaOjo | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);

  const obtenerDatos = async () => {
    const datos = await consultarTelemetria();
    if (datos) setTelemetria(datos);
    setCargando(false);
  };

  useEffect(() => {
    obtenerDatos();
    const intervalo = setInterval(obtenerDatos, 15000); 
    return () => clearInterval(intervalo);
  }, []);

  if (cargando && !telemetria) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#38bdf8', fontFamily: 'monospace' }}>Calibrando Matriz de Telemetría...</div>;
  }

  if (!telemetria) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#f43f5e', fontFamily: 'monospace' }}>[!] Anomalía: Conexión con el núcleo interrumpida.</div>;
  }

  const obtenerColorInanicion = (estado: string) => {
    switch (estado) {
      case 'Voraz': return '#38bdf8'; 
      case 'Insaciable': return '#fbbf24'; 
      case 'Famélica': return '#f97316'; 
      case 'Agonizante': return '#f43f5e'; 
      default: return '#8b949e';
    }
  };

  const IconoInanicion = ({ estado, color }: { estado: string, color: string }) => {
    const s = { width: '32px', height: '32px', stroke: color, fill: 'none', strokeWidth: '2', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    switch (estado) {
      case 'Voraz': return <svg style={s} viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;
      case 'Insaciable': return <svg style={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"></circle><path d="M2 12c0 0 4-8 10-8s10 8 10 8-4 8-10 8-10-8-10-8z"></path></svg>;
      case 'Famélica': return <svg style={s} viewBox="0 0 24 24"><path d="M18 4H6M18 20H6M7 4v5.33c0 1.25.76 2.38 1.92 2.84L12 13.5l3.08-1.33A3 3 0 0 0 17 9.33V4M7 20v-5.33a3 3 0 0 1 1.92-2.84L12 10.5l3.08 1.33A3 3 0 0 1 17 14.67V20"></path></svg>;
      case 'Agonizante': return <svg style={s} viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>;
      default: return <svg style={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle></svg>;
    }
  };

  const formatearFecha = (isoString: string | null) => {
    if (!isoString || isoString === "Nunca") return "Nunca";
    return new Date(isoString).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  // --- VARIABLES DEFENSIVAS ---
  const colorInanicion = obtenerColorInanicion(telemetria.estado_metabolico);
  const horasInanicion = telemetria.tiempo_inanicion_horas ?? 0;
  const porcentajeInanicion = Math.max(0, 100 - (horasInanicion / 168) * 100);
  const entropiaFija = telemetria.entropia_semantica ?? 0;
  const entropiaColor = entropiaFija < 0.3 ? '#f43f5e' : entropiaFija < 0.7 ? '#fbbf24' : '#56d364';

  // --- MICRO-COMPONENTE HUD ---
  const InfoTooltip = ({ texto }: { texto: string }) => (
    <div className="tooltip-container">
      <span className="tooltip-icon">?</span>
      <span className="tooltip-text">{texto}</span>
    </div>
  );

  return (
    <div style={{ padding: '40px', height: '100%', overflowY: 'auto', boxSizing: 'border-box', backgroundColor: '#0B0E14', color: '#c9d1d9', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* INYECCIÓN DE ESTILOS PARA TOOLTIPS Y SCROLLBAR */}
      <style>{`
        .tooltip-container { position: relative; display: inline-flex; align-items: center; cursor: help; margin-left: 8px; vertical-align: middle; }
        .tooltip-icon { color: #8b949e; font-size: 11px; font-family: monospace; border: 1px solid #30363d; border-radius: 50%; width: 15px; height: 15px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
        .tooltip-container:hover .tooltip-icon { color: #38bdf8; border-color: #38bdf8; background: rgba(56,189,248,0.1); }
        .tooltip-text { visibility: hidden; width: 220px; background-color: #161b22; color: #c9d1d9; text-align: left; border-radius: 6px; padding: 12px; position: absolute; z-index: 50; bottom: 150%; left: 50%; transform: translateX(-50%); opacity: 0; transition: opacity 0.2s; border: 1px solid #30363d; font-size: 11px; text-transform: none; letter-spacing: normal; font-family: system-ui, -apple-system, sans-serif; box-shadow: 0 4px 15px rgba(0,0,0,0.5); font-weight: normal; pointer-events: none; }
        .tooltip-container:hover .tooltip-text { visibility: visible; opacity: 1; }
        .tooltip-text::after { content: ""; position: absolute; top: 100%; left: 50%; margin-left: -5px; border-width: 5px; border-style: solid; border-color: #30363d transparent transparent transparent; }
        
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #484f58; }
      `}</style>

      {/* Cabecera Táctica */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: '20px', marginBottom: '30px' }}>
        <div>
          <h2 style={{ margin: 0, color: '#f0f6fc', fontWeight: 600, letterSpacing: '1.5px', fontSize: '28px', textShadow: '0 0 10px rgba(56,189,248,0.2)' }}>
            EL OJO DE LAPLACE
          </h2>
          <span style={{ fontSize: '13px', color: '#8b949e', fontFamily: 'monospace', textTransform: 'uppercase' }}>Sistema de Telemetría Vectorial</span>
        </div>
        <div style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: '12px', color: '#8b949e', background: '#161b22', padding: '8px 12px', borderRadius: '6px', border: '1px solid #30363d' }}>
          ÚLTIMO ESCANEO<br/><span style={{ color: '#38bdf8' }}>{new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        
        {/* NIVEL 1: NÚCLEO DEL SISTEMA */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          
          <div style={{ background: 'linear-gradient(180deg, #161b22 0%, #0d1117 100%)', border: '1px solid #30363d', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
              <h3 style={{ margin: 0, fontSize: '13px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Carga Estructural
                <InfoTooltip texto="Métricas físicas de la base de datos vectorial ChromaDB. La densidad ideal ronda los 600-800 tokens por nodo para evitar fragmentación." />
              </h3>
              <span style={{ fontSize: '12px', color: '#38bdf8', fontFamily: 'monospace', background: 'rgba(56,189,248,0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                {telemetria.densidad_nodos ?? 0} tk/nodo
              </span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '20px' }}>
              <div>
                <div style={{ fontSize: '38px', fontWeight: '800', color: '#f0f6fc', lineHeight: '1' }}>{telemetria.masa_mb ?? 0}</div>
                <div style={{ fontSize: '13px', color: '#8b949e', marginTop: '4px' }}>Masa (MB)</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '28px', fontWeight: '600', color: '#c9d1d9', lineHeight: '1' }}>{telemetria.total_nodos ?? 0}</div>
                <div style={{ fontSize: '13px', color: '#8b949e', marginTop: '4px' }}>Nodos Vectoriales</div>
              </div>
            </div>

            <div style={{ background: '#0d1117', padding: '15px', borderRadius: '8px', border: '1px solid #21262d', borderLeft: '4px solid #38bdf8' }}>
               <div style={{ fontSize: '20px', fontWeight: '700', color: '#a5d6ff', fontFamily: 'monospace' }}>{(telemetria.carga_cognitiva ?? 0).toLocaleString()}</div>
               <div style={{ fontSize: '12px', color: '#8b949e' }}>Tokens Totales Estimados</div>
            </div>
          </div>

          <div style={{ background: 'linear-gradient(180deg, #161b22 0%, #0d1117 100%)', border: `1px solid ${colorInanicion}40`, padding: '30px', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: `0 4px 20px ${colorInanicion}15` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Índice de Inanición
                  <InfoTooltip texto="Calcula el tiempo de obsolescencia del sistema. Si el tiempo supera los 7 días sin recibir nueva información, el Ánima entra en estado Agonizante." />
                </h3>
                <div style={{ fontSize: '32px', fontWeight: '800', color: colorInanicion, letterSpacing: '-0.5px', textShadow: `0 0 15px ${colorInanicion}60` }}>
                  {telemetria.estado_metabolico?.toUpperCase() ?? "DESCONOCIDO"}
                </div>
              </div>
              <div style={{ background: `${colorInanicion}20`, padding: '10px', borderRadius: '50%' }}>
                <IconoInanicion estado={telemetria.estado_metabolico} color={colorInanicion} />
              </div>
            </div>
            
            <div style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px', color: '#c9d1d9' }}>
                <span>Integridad de Contexto</span>
                <span>{porcentajeInanicion.toFixed(1)}%</span>
              </div>
              <div style={{ height: '8px', background: '#0B0E14', borderRadius: '4px', overflow: 'hidden', border: '1px solid #30363d' }}>
                <div style={{ height: '100%', width: `${porcentajeInanicion}%`, background: colorInanicion, transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)' }}></div>
              </div>
              <div style={{ marginTop: '10px', fontSize: '12px', color: '#8b949e', display: 'flex', justifyContent: 'space-between' }}>
                <span>Degradación activa:</span>
                <span style={{ color: '#f0f6fc', fontFamily: 'monospace' }}>{horasInanicion}h</span>
              </div>
            </div>
          </div>
        </div>

        {/* NIVEL 2: RENDIMIENTO Y USO */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
          
          {/* Entropía Circular */}
          <div style={{ background: '#161b22', border: '1px solid #30363d', padding: '25px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '25px' }}>
            <div style={{ 
              width: '80px', height: '80px', borderRadius: '50%', flexShrink: 0,
              background: `conic-gradient(${entropiaColor} ${entropiaFija * 100}%, #0d1117 0)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 15px ${entropiaColor}20`
            }}>
              <div style={{ width: '66px', height: '66px', borderRadius: '50%', background: '#161b22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#f0f6fc' }}>{entropiaFija.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ width: '100%' }}>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#8b949e', textTransform: 'uppercase' }}>
                Entropía Semántica
                <InfoTooltip texto="Nivel de dispersión de temas. 0 = Sesgo masivo hacia un solo dominio. 1 = Conocimiento perfectamente diversificado." />
              </h3>
              <div style={{ fontSize: '12px', color: '#c9d1d9', lineHeight: '1.4', marginBottom: '8px' }}>Distribución de conocimiento en el hiperespacio.</div>
              
              <div style={{ fontSize: '11px', color: '#8b949e', borderTop: '1px solid #30363d', paddingTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
                <span>Tasa Colisión <InfoTooltip texto="Identifica redundancia. Muestra el % de vectores que son idénticos en más de un 98% a otros en el sistema." /></span>
                <span style={{ color: (telemetria.tasa_colision ?? 0) > 5 ? '#fbbf24' : '#a5d6ff', fontWeight: 'bold' }}>{telemetria.tasa_colision ?? 0}%</span>
              </div>
            </div>
          </div>

          {/* Invocaciones / Auditoría */}
          <div style={{ background: '#161b22', border: '1px solid #30363d', padding: '25px', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              
              <div>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e0e0e0' }}>{telemetria.total_invocaciones ?? 0}</div>
                <div style={{ fontSize: '12px', color: '#8b949e' }}>
                  Auditoría LLM <InfoTooltip texto="Registro global de consultas disparadas hacia el motor de inferencia de Gemini." />
                </div>
              </div>
              <svg style={{ width: '28px', height: '28px', stroke: '#38bdf8', fill: 'none', strokeWidth: '2', strokeLinecap: 'round', strokeLinejoin: 'round' }} viewBox="0 0 24 24">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '11px' }}>
              <span style={{ color: '#8b949e' }}>Ratio Ceguera <InfoTooltip texto="Tasa de aborto. Porcentaje de veces que el sistema respondió 'La tinta es insuficiente'." /></span>
              <span style={{ color: (telemetria.ratio_ceguera ?? 0) > 10 ? '#f43f5e' : '#56d364', fontWeight: 'bold' }}>{telemetria.ratio_ceguera ?? 0}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '11px' }}>
              <span style={{ color: '#8b949e' }}>Tensión Vectorial <InfoTooltip texto="Distancia de coseno promedio al recuperar nodos. Valores cercanos al umbral máximo indican que el modelo está 'adivinando' o forzando las asociaciones lógicas." /></span>
              <span style={{ color: '#a5d6ff', fontFamily: 'monospace' }}>{telemetria.tension_vectorial ?? 0}</span>
            </div>

            <div style={{ background: '#0d1117', padding: '8px 12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #21262d' }}>
              <span style={{ fontSize: '11px', color: '#8b949e' }}>Último LLM:</span>
              <span style={{ fontSize: '12px', color: '#a5d6ff', fontFamily: 'monospace' }}>{formatearFecha(telemetria.ultima_invocacion)}</span>
            </div>
          </div>

          {/* Dogmas Activos */}
          <div style={{ background: '#161b22', border: '1px solid #30363d', padding: '25px', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h3 style={{ margin: '0 0 15px 0', fontSize: '12px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Leyes Termodinámicas
              <InfoTooltip texto="Parámetros cognitivos extraídos del archivo dogmas.json que controlan la creatividad (Temp) y la tolerancia de la búsqueda vectorial (Umbral)." />
            </h3>
            <div style={{ display: 'flex', gap: '15px' }}>
              <div style={{ flex: 1, background: '#0d1117', padding: '12px', borderRadius: '6px', textAlign: 'center', border: '1px solid #21262d' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', marginBottom: '4px' }}>TEMP</div>
                <div style={{ fontSize: '16px', color: '#f0f6fc', fontWeight: 'bold', fontFamily: 'monospace' }}>{telemetria.dogmas_activos?.temperatura ?? 0}</div>
              </div>
              <div style={{ flex: 1, background: '#0d1117', padding: '12px', borderRadius: '6px', textAlign: 'center', border: '1px solid #21262d' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', marginBottom: '4px' }}>UMBRAL</div>
                <div style={{ fontSize: '16px', color: '#f0f6fc', fontWeight: 'bold', fontFamily: 'monospace' }}>{telemetria.dogmas_activos?.tolerancia ?? 0}</div>
              </div>
            </div>
          </div>

        </div>

        {/* NIVEL 3: DETALLES (Taxonomía) */}
        <div style={{ background: '#161b22', border: '1px solid #30363d', padding: '30px', borderRadius: '12px' }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Topología de Orígenes
            <InfoTooltip texto="Clasificación automática de la información almacenada según sus metadatos de dominio. Un sistema equilibrado debe mostrar barras niveladas." />
          </h3>
          
          {Object.keys(telemetria.taxonomia ?? {}).length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', color: '#8b949e', border: '1px dashed #30363d', borderRadius: '8px', fontFamily: 'monospace' }}>
              [ Vacío. No se detectan anomalías semánticas. ]
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '25px' }}>
              {Object.entries(telemetria.taxonomia)
                .sort((a, b) => b[1] - a[1])
                .map(([dominio, cantidad], index) => {
                const total = telemetria.total_nodos > 0 ? telemetria.total_nodos : 1;
                const porcentaje = ((cantidad / total) * 100).toFixed(1);
                const colorActual = ['#38bdf8', '#818cf8', '#2dd4bf', '#a78bfa'][index % 4];

                return (
                  <div key={dominio} style={{ background: '#0d1117', padding: '15px 20px', borderRadius: '8px', border: '1px solid #21262d' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '12px' }}>
                      <span style={{ color: '#e0e0e0', fontWeight: '500', fontSize: '14px', fontFamily: 'monospace', textShadow: '0 0 5px rgba(255,255,255,0.1)' }}>{dominio}</span>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ color: '#e0e0e0', fontWeight: 'bold', fontSize: '18px' }}>{cantidad}</span>
                        <span style={{ color: '#8b949e', fontSize: '12px', marginLeft: '6px' }}>({porcentaje}%)</span>
                      </div>
                    </div>
                    <div style={{ height: '4px', background: '#0B0E14', borderRadius: '2px', overflow: 'hidden', border: '1px solid #21262d' }}>
                      <div style={{ height: '100%', width: `${porcentaje}%`, background: colorActual, boxShadow: `0 0 8px ${colorActual}` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}