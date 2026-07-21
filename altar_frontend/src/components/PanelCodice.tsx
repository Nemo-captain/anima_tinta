import React from 'react';

// Contrato de Propiedades del Componente
interface Props {
  vistaActiva: string;
  setVistaActiva: (vista: string) => void;
  nodosEnMemoria: number;
}

export const PanelCodice: React.FC<Props> = ({ vistaActiva, setVistaActiva, nodosEnMemoria }) => {
  const menu = [
    { id: 'tintero', label: 'El Tintero (Grafo)' },
    { id: 'incunable', label: 'El Incunable' },
    { id: 'osario', label: 'El Osario' },
    { id: 'pacto', label: 'El Pacto' },
    { id: 'ambar', label: 'Sello de Ámbar' }
  ];

  return (
    <nav style={{ 
      width: '280px', 
      backgroundColor: '#161b22', 
      borderRight: '1px solid #30363d',
      display: 'flex',
      flexDirection: 'column',
      padding: '20px',
      boxSizing: 'border-box',
      zIndex: 10
    }}>
      <div style={{ marginBottom: '40px', textAlign: 'center' }}>
        <h1 style={{ color: '#8b0000', fontSize: '20px', letterSpacing: '2px', margin: '0 0 5px 0' }}>ALTAR DEL ÁNIMA</h1>
        <div style={{ fontSize: '12px', color: '#8b949e' }}>Sistema de Control</div>
      </div>

      {menu.map((btn) => (
        <button 
          key={btn.id}
          onClick={() => setVistaActiva(btn.id)}
          style={{
            padding: '15px',
            marginBottom: '10px',
            backgroundColor: vistaActiva === btn.id ? '#21262d' : 'transparent',
            color: vistaActiva === btn.id ? '#ffffff' : '#8b949e',
            border: `1px solid ${vistaActiva === btn.id ? '#8b0000' : 'transparent'}`,
            borderRadius: '8px',
            textAlign: 'left',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontFamily: 'monospace',
            transition: 'all 0.2s ease-in-out'
          }}
        >
          {btn.label}
        </button>
      ))}

      <div style={{ marginTop: 'auto', borderTop: '1px solid #30363d', paddingTop: '15px', fontSize: '11px', color: '#484f58' }}>
        Nodos Asimilados: {nodosEnMemoria}
      </div>
    </nav>
  );
};