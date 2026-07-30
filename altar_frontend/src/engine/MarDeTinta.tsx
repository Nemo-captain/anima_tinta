import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Html, Instances, Instance } from '@react-three/drei';
import * as THREE from 'three';
import type { RespuestaDaemon } from '../services/hiperespacio';
import { EnfoqueCamara } from '../components/EnfoqueCamara';

interface DaemonEspacial extends RespuestaDaemon {
  nodos_espaciales?: Array<{
    id: string;
    title: string;
    domain: string;
    snippet: string;
    x: number;
    y: number;
    z: number;
  }>;
}

// Generador de colores vivos de alta saturación (adiós a los pasteles apagados)
// Los nodos sin tema claro o por defecto adoptan un tono oscuro/negro elegante.
const generarColorPorTema = (tema?: string): string => {
  if (!tema || tema === "General" || tema === "Desconocido" || tema === "Núcleo Central") {
    return '#18181b'; // Tono oscuro/negro elegante para reducir la fatiga visual por defecto
  }
  let hash = 0;
  for (let i = 0; i < tema.length; i++) {
    hash = tema.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash * 137.5) % 360;
  return `hsl(${hue}, 100%, 50%)`; // Colores intensos, nítidos y altamente diferenciables
};

// Sub-componente de Líneas con Pulsos Viajeros
const LineasDeRedConPulsosViajeros: React.FC<{ 
  enlaces: any[]; 
  nodosMap: Map<string, any>; 
  selectedId: string | null;
}> = ({ enlaces, nodosMap, selectedId }) => {
  const bgGeometryRef = useRef<THREE.BufferGeometry>(null);
  const pulseGeometryRef = useRef<THREE.BufferGeometry>(null);
  const pulseMaterialRef = useRef<THREE.ShaderMaterial>(null);

  const pulseShader = useRef({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aProgress;
      varying float vProgress;
      void main() {
        vProgress = aProgress;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vProgress;
      uniform float uTime;
      void main() {
        float wave = sin(vProgress * 10.0 - uTime * 6.0);
        float pulse = smoothstep(0.7, 1.0, wave);
        if (pulse < 0.1) discard;
        gl_FragColor = vec4(0.22, 0.74, 0.97, pulse);
      }
    `
  }).current;

  useFrame((state) => {
    if (pulseMaterialRef.current) {
      pulseMaterialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  useEffect(() => {
    if (!bgGeometryRef.current || !pulseGeometryRef.current || enlaces.length === 0) return;

    const bgPositions: number[] = [];
    const pulsePositions: number[] = [];
    const pulseProgress: number[] = [];
    const bgColors: number[] = [];

    enlaces.forEach(link => {
      const sourceNode = nodosMap.get(link.source);
      const targetNode = nodosMap.get(link.target);
      if (!sourceNode || !targetNode) return;

      const isConnectedToSelected = 
        selectedId && (link.source === selectedId || link.target === selectedId);

      bgPositions.push(sourceNode.x, sourceNode.y, sourceNode.z);
      bgPositions.push(targetNode.x, targetNode.y, targetNode.z);

      const alpha = selectedId ? (isConnectedToSelected ? 0.35 : 0.01) : 0.04;
      bgColors.push(alpha, alpha, alpha);
      bgColors.push(alpha, alpha, alpha);

      if (isConnectedToSelected) {
        pulsePositions.push(sourceNode.x, sourceNode.y, sourceNode.z);
        pulsePositions.push(targetNode.x, targetNode.y, targetNode.z);
        pulseProgress.push(0.0, 1.0);
      }
    });

    bgGeometryRef.current.setAttribute('position', new THREE.Float32BufferAttribute(bgPositions, 3));
    bgGeometryRef.current.setAttribute('color', new THREE.Float32BufferAttribute(bgColors, 3));
    bgGeometryRef.current.attributes.position.needsUpdate = true;
    bgGeometryRef.current.attributes.color.needsUpdate = true;

    pulseGeometryRef.current.setAttribute('position', new THREE.Float32BufferAttribute(pulsePositions, 3));
    pulseGeometryRef.current.setAttribute('aProgress', new THREE.Float32BufferAttribute(pulseProgress, 1));
    pulseGeometryRef.current.attributes.position.needsUpdate = true;
    pulseGeometryRef.current.attributes.aProgress.needsUpdate = true;

  }, [enlaces, nodosMap, selectedId]);

  return (
    <group>
      <lineSegments>
        <bufferGeometry ref={bgGeometryRef} />
        <lineBasicMaterial vertexColors={true} transparent blending={THREE.AdditiveBlending} />
      </lineSegments>

      <lineSegments>
        <bufferGeometry ref={pulseGeometryRef} />
        <shaderMaterial 
          ref={pulseMaterialRef}
          args={[pulseShader]}
          transparent={true}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
};

export const MarDeTinta: React.FC<{ datos?: DaemonEspacial | null }> = ({ datos }) => {
  const [nodoHover, setNodoHover] = useState<any | null>(null);
  const [nodoSeleccionado, setNodoSeleccionado] = useState<string | null>(null);
  const [terminoBusqueda, setTerminoBusqueda] = useState<string>('');
  const [dominioFiltro, setDominioFiltro] = useState<string>('TODOS');
  const [estadoEnfoque, setEstadoEnfoque] = useState<{ id: string | null; posicion: THREE.Vector3 | null }>({ id: null, posicion: null });
  
  // --- PUENTE VISUAL CON EL INCUNABLE ---
  useEffect(() => {
    const enfocarDesdeIncunable = (e: any) => {
      const { title } = e.detail;
      if (!datos?.nodos_espaciales) return;
      
      const nodoObjetivo = datos.nodos_espaciales.find(n => n.title === title);
      
      if (nodoObjetivo) {
        setNodoSeleccionado(nodoObjetivo.id);
        setEstadoEnfoque({ 
          id: nodoObjetivo.id, 
          posicion: new THREE.Vector3(nodoObjetivo.x, nodoObjetivo.y, nodoObjetivo.z) 
        });
      }
    };

    window.addEventListener('FocalizarNodo', enfocarDesdeIncunable);
    return () => window.removeEventListener('FocalizarNodo', enfocarDesdeIncunable);
  }, [datos]);
  // ----------------------------------------

  const nodosMap = useMemo(() => {
    const map = new Map();
    if (datos && datos.nodos_espaciales) {
      datos.nodos_espaciales.forEach((n) => map.set(n.id, n));
    }
    return map;
  }, [datos]);

  const dominiosDisponibles = useMemo(() => {
    const doms = new Set<string>();
    if (datos && datos.nodos_espaciales) {
      datos.nodos_espaciales.forEach((n) => doms.add(n.domain));
    }
    return Array.from(doms);
  }, [datos]);

  const vecinosSeleccionados = useMemo(() => {
    const vecinos = new Set<string>();
    if (!nodoSeleccionado || !datos?.enlaces) return vecinos;

    datos.enlaces.forEach(link => {
      if (link.source === nodoSeleccionado) vecinos.add(link.target);
      if (link.target === nodoSeleccionado) vecinos.add(link.source);
    });
    return vecinos;
  }, [nodoSeleccionado, datos]);

  const focalizarUltimoNodo = () => {
    if (datos && datos.nodos_espaciales && datos.nodos_espaciales.length > 0) {
      const ultimo = datos.nodos_espaciales[datos.nodos_espaciales.length - 1];
      setNodoSeleccionado(ultimo.id);
      setEstadoEnfoque({ id: ultimo.id, posicion: new THREE.Vector3(ultimo.x, ultimo.y, ultimo.z) });
    }
  };

  const seleccionarNodoPorTexto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value.toLowerCase();
    setTerminoBusqueda(query);
    if (!query || !datos?.nodos_espaciales) return;

    const coincidencia = datos.nodos_espaciales.find(n => 
      n.title.toLowerCase().includes(query) || n.snippet.toLowerCase().includes(query)
    );

    if (coincidencia) {
      setNodoSeleccionado(coincidencia.id);
      setEstadoEnfoque({ id: coincidencia.id, posicion: new THREE.Vector3(coincidencia.x, coincidencia.y, coincidencia.z) });
    }
  };

  if (!datos || !datos.nodos_espaciales) {
    return (
      <div style={{ width: '100%', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0c', color: '#c02626', fontFamily: 'monospace' }}>
        Estableciendo enlace con el hiperespacio del Daemon...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative' }}>
      
      {/* PANEL HUD SUPERIOR */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 20, display: 'flex', gap: '10px', alignItems: 'center' }}>
        
        <input 
          type="text"
          placeholder="[ 🔍 Buscar en el Mar de Tinta... ]"
          value={terminoBusqueda}
          onChange={seleccionarNodoPorTexto}
          style={{
            background: 'rgba(18, 18, 26, 0.9)', border: '1px solid #30363d', color: '#e0e0e0',
            padding: '8px 12px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '12px', outline: 'none', width: '220px'
          }}
        />

        <select 
          value={dominioFiltro}
          onChange={(e) => setDominioFiltro(e.target.value)}
          style={{
            background: 'rgba(18, 18, 26, 0.9)', border: '1px solid #30363d', color: '#38bdf8',
            padding: '8px 12px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '12px', outline: 'none', cursor: 'pointer'
          }}
        >
          <option value="TODOS">TEMA: TODOS</option>
          {dominiosDisponibles.map(dom => (
            <option key={dom} value={dom}>{dom.toUpperCase()}</option>
          ))}
        </select>

        <button 
          onClick={focalizarUltimoNodo}
          style={{
            background: '#12121a', border: '1px solid #38bdf8', color: '#38bdf8',
            padding: '8px 14px', borderRadius: '4px', fontFamily: 'monospace', cursor: 'pointer',
            boxShadow: '0 0 10px rgba(56, 189, 248, 0.3)'
          }}
        >
          [ ✦ Última Ingesta ]
        </button>

        {nodoSeleccionado && (
          <button 
            onClick={() => setNodoSeleccionado(null)}
            style={{
              background: '#1a1a24', border: '1px solid #c02626', color: '#e0e0e0',
              padding: '8px 14px', borderRadius: '4px', fontFamily: 'monospace', cursor: 'pointer',
              boxShadow: '0 0 10px rgba(192, 38, 38, 0.4)'
            }}
          >
            [ Liberar ]
          </button>
        )}
      </div>

      <Canvas camera={{ position: [0, 0, 350], fov: 60 }}>
        <Environment preset="studio" />
        <ambientLight intensity={0.8} />
        <pointLight position={[100, 100, 100]} intensity={1.5} />
        <OrbitControls enableDamping={true} />

        <EnfoqueCamara nodoId={estadoEnfoque.id} posicionNodo={estadoEnfoque.posicion} onFinishedFocus={() => setEstadoEnfoque({ id: null, posicion: null })} />

        <LineasDeRedConPulsosViajeros 
          enlaces={datos.enlaces || []} 
          nodosMap={nodosMap} 
          selectedId={nodoSeleccionado}
        />

        <Instances range={datos.nodos_espaciales.length}>
          <sphereGeometry args={[2.2, 32, 32]} />
          <meshStandardMaterial 
            roughness={0.2} 
            metalness={0.1} 
            emissiveIntensity={0.6} 
          />
          
          {datos.nodos_espaciales.map((nodo, index) => {
            const isSelected = nodo.id === nodoSeleccionado;
            const isNeighbor = vecinosSeleccionados.has(nodo.id);
            const isLatest = index === datos.nodos_espaciales!.length - 1;
            const cumpleFiltroDominio = dominioFiltro === 'TODOS' || nodo.domain === dominioFiltro;
            
            if (!cumpleFiltroDominio) {
              return <Instance key={nodo.id} position={[0, -9999, 0]} scale={[0,0,0]} />;
            }

            const colorHex = isSelected ? '#38bdf8' : isLatest ? '#f43f5e' : generarColorPorTema(nodo.domain);

            return (
              <Instance
                key={nodo.id}
                position={[nodo.x, nodo.y, nodo.z]}
                color={colorHex}
                scale={isSelected ? [2.5, 2.5, 2.5] : isNeighbor ? [1.5, 1.5, 1.5] : [1, 1, 1]}
                onClick={(e) => {
                  e.stopPropagation();
                  setNodoSeleccionado(nodo.id);
                  setEstadoEnfoque({ id: nodo.id, posicion: new THREE.Vector3(nodo.x, nodo.y, nodo.z) });
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setNodoHover(nodo);
                  document.body.style.cursor = 'crosshair';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  setNodoHover(null);
                  document.body.style.cursor = 'default';
                }}
              />
            );
          })}
        </Instances>

        {nodoHover && (
          <Html position={[nodoHover.x, nodoHover.y, nodoHover.z]} center style={{ pointerEvents: 'none', zIndex: 10 }}>
            <div style={{
              background: 'rgba(12, 12, 16, 0.95)', border: `1px solid ${generarColorPorTema(nodoHover.domain)}`, color: '#e0e0e0',
              padding: '12px 16px', borderRadius: '4px', fontFamily: 'monospace', width: '280px',
              transform: 'translateY(-40px)', boxShadow: `0 0 15px ${generarColorPorTema(nodoHover.domain)}40`, textAlign: 'left'
            }}>
              <div style={{ fontSize: '10px', color: '#aaa', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                {nodoHover.domain} {nodoSeleccionado === nodoHover.id ? '📍 [SELECCIONADO]' : ''}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#212121' }}>
                {nodoHover.title}
              </div>
              <div style={{ fontSize: '11px', lineHeight: '1.4', color: '#8b949e', borderTop: '1px solid #30363d', paddingTop: '6px' }}>
                "{nodoHover.snippet}"
              </div>
            </div>
          </Html>
        )}

      </Canvas>
    </div>
  );
};