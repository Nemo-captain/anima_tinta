import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Environment, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { RespuestaDaemon } from '../services/hiperespacio';
import { EnfoqueCamara } from '../components/EnfoqueCamara';

// -----------------------------------------------------------------------
// UTILIDAD: Hashing Cromático Forzado (ID/Title) para evitar colisiones
// -----------------------------------------------------------------------
const generarColorUnico = (cadena: string = "default"): string => {
  let hash = 0;
  for (let i = 0; i < cadena.length; i++) {
    hash = cadena.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 90%, 60%)`;
};

// -----------------------------------------------------------------------
// COMPONENTE ATÓMICO: NODO NEURONAL ORGÁNICO (Con Interfaz Raycaster)
// -----------------------------------------------------------------------
interface NodoProps {
  position: [number, number, number];
  label: string;
  identificador: string;
  domain: string;
  vecinos: THREE.Vector3[];
  onSeleccionarNodo: (id: string, posicion: THREE.Vector3) => void;
}

const NodoNeurona: React.FC<NodoProps> = ({ position, label, identificador, domain, vecinos, onSeleccionarNodo }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const colorHex = generarColorUnico(identificador);
  
  // Estado local para el Raycasting
  const [hovered, setHovered] = useState(false);
  
  const currentPos = new THREE.Vector3(...position);

  const geometriaOrganica = useMemo(() => {
    const radioBase = 3.5;
    const baseGeo = new THREE.IcosahedronGeometry(radioBase, 48); 
    const positionAttribute = baseGeo.attributes.position;
    const vertex = new THREE.Vector3();

    if (vecinos.length === 0) return baseGeo;

    const direccionesVecinos = vecinos.map(v => v.clone().sub(currentPos).normalize());

    for (let i = 0; i < positionAttribute.count; i++) {
      vertex.fromBufferAttribute(positionAttribute, i);
      const vertexNorm = vertex.clone().normalize();
      
      let maxDot = -1;
      let direccionDominante: THREE.Vector3 | null = null;

      direccionesVecinos.forEach(dir => {
        const dot = vertexNorm.dot(dir);
        if (dot > maxDot) {
          maxDot = dot;
          direccionDominante = dir;
        }
      });

      // Umbral estricto: Aplicamos la deformación SOLO respecto al cono dominante
      if (maxDot > 0.75 && direccionDominante) { 
        // Normalizamos la influencia (0.0 en la base, 1.0 en la punta exacta)
        const t = (maxDot - 0.75) / 0.25;
        
        // Curva Cúbica (Ease-In): Mantiene la base redonda y estira violentamente al final
        const perfil = t * t * t;
        
        // FASE 1: Extrusión (Tiramos del vértice)
        const longitudDendrita = 12.0; 
        const elongacion = direccionDominante.clone().multiplyScalar(perfil * longitudDendrita);
        
        // FASE 2: Pinch (Afilado radial hacia el núcleo del tentáculo)
        const ejeDendrita = direccionDominante.clone().multiplyScalar(vertex.dot(direccionDominante));
        const distanciaAlEje = vertex.clone().sub(ejeDendrita);
        
        // Comprimimos la malla radialmente hacia el eje. 
        // Usamos un factor máximo de 0.85 para dejar un grosor de 15% en la punta y evitar el Z-Fighting
        const contraccion = distanciaAlEje.multiplyScalar(-perfil * 0.85); 
        
        vertex.add(elongacion).add(contraccion);
        positionAttribute.setXYZ(i, vertex.x, vertex.y, vertex.z);
      }
    }
    baseGeo.computeVertexNormals();
    return baseGeo;
  }, [position, vecinos]);

  useFrame((state) => {
    if (meshRef.current) {
      const t = state.clock.elapsedTime;
      // Incrementamos sutilmente la escala si el puntero está encima
      const targetScale = hovered ? 1.1 : 1 + Math.sin(t * 2 + position[0]) * 0.03;
      // Interpolación lineal simple para suavizar el crecimiento
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
  });

  return (
    <group 
      position={position}
      // Intercepción de Eventos de React Three Fiber
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'crosshair';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!hovered) return; 
        onSeleccionarNodo(identificador, currentPos); 
      }}
    >
      {/* EL FIX: Inyectamos userData directamente en las mallas físicas */}
      <mesh ref={meshRef} geometry={geometriaOrganica} userData={{ isNodeSoma: true }}>
        <meshStandardMaterial 
          color={colorHex} 
          wireframe={true} 
          transparent={true} 
          opacity={hovered ? 1.0 : 0.8} 
          emissive={colorHex}
          emissiveIntensity={hovered ? 0.5 : 0.2}
        />
      </mesh>

      <mesh userData={{ isNodeSoma: true }}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshBasicMaterial color={colorHex} />
      </mesh>

      {/* HUD Flotante */}
      {hovered && (
        <Html center position={[0, 8, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{
            background: 'rgba(12, 12, 16, 0.9)',
            border: `1px solid ${colorHex}`,
            color: '#e0e0e0',
            padding: '10px 15px',
            borderRadius: '4px',
            fontFamily: 'monospace',
            width: '200px',
            boxShadow: `0 0 15px ${colorHex}40`,
            textAlign: 'left'
          }}>
            <div style={{ fontSize: '10px', color: colorHex, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              {domain}
            </div>
            <div style={{ fontSize: '13px', lineHeight: '1.4' }}>
              {label}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

// -----------------------------------------------------------------------
// EL ENRUTADOR PRINCIPAL DEL HIPERESPACIO
// -----------------------------------------------------------------------
interface Props { 
  datos?: RespuestaDaemon | null; 
}

export const MarDeTinta: React.FC<Props> = ({ datos }) => {
  const [nodos, setNodos] = useState<any[]>([]);
  const [enlaces, setEnlaces] = useState<any[]>([]);

  const [estadoEnfoque, setEstadoEnfoque] = useState<{ id: string | null; posicion: THREE.Vector3 | null }>({
    id: null,
    posicion: null,
  });

  useEffect(() => {
    if (datos && datos.metadatos && datos.metadatos.length > 0) {
      const nodosCalculados = datos.metadatos.map((meta: any, index: number) => {
        const phi = Math.acos(1 - (2 * (index + 0.5)) / datos.metadatos.length);
        const theta = Math.sqrt(datos.metadatos.length * Math.PI) * phi;
        const radius = index === 0 ? 0 : 35 + (index * 4);
        
        return {
          id: datos.ids[index] || `node-${index}`,
          x: index === 0 ? 0 : radius * Math.sin(phi) * Math.cos(theta),
          y: index === 0 ? 0 : radius * Math.sin(phi) * Math.sin(theta),
          z: index === 0 ? 0 : radius * Math.cos(phi),
          label: meta.title || "Nodo de Conocimiento",
          domain: meta.domain || "General"
        };
      });
      setNodos(nodosCalculados);

      if (datos.enlaces && Array.isArray(datos.enlaces)) {
        const enlacesReales = datos.enlaces.map((enlaceRed: any) => {
          const sourceNode = nodosCalculados.find(n => n.id === enlaceRed.source);
          const targetNode = nodosCalculados.find(n => n.id === enlaceRed.target);
          if (sourceNode && targetNode) {
            return { source: sourceNode, target: targetNode };
          }
          return null;
        }).filter(Boolean);
        setEnlaces(enlacesReales);
      } else {
        setEnlaces([]);
      }
    } else {
      setNodos([{ id: 'singular', x: 0, y: 0, z: 0, label: 'Núcleo Inicial', domain: 'Singularidad' }]);
      setEnlaces([]);
    }
  }, [datos]);

  return (
    <Canvas camera={{ position: [0, 0, 150], fov: 60 }}>
      <Environment preset="studio" />
      <ambientLight intensity={0.2} />
      <pointLight position={[50, 50, 50]} intensity={3} color="#ffffff" />
      <OrbitControls enableDamping={true} />

      <EnfoqueCamara 
  nodoId={estadoEnfoque.id} 
  posicionNodo={estadoEnfoque.posicion} 
  onFinishedFocus={() => setEstadoEnfoque({ id: null, posicion: null })} 
/>

      {enlaces.map((enlace, index) => (
        <Line
          key={`link-${index}`}
          points={[
            [enlace.source.x, enlace.source.y, enlace.source.z],
            [enlace.target.x, enlace.target.y, enlace.target.z]
          ]}
          color={generarColorUnico(enlace.source.id)}
          lineWidth={2.5}
          transparent={true}
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      ))}

      {nodos.map((nodo) => {
        const vecinosRaw = enlaces
          .filter(e => e.source.id === nodo.id || e.target.id === nodo.id)
          .map(e => e.source.id === nodo.id ? e.target : e.source);
        
        const vecinosVector = vecinosRaw.map(v => new THREE.Vector3(v.x, v.y, v.z));

        return (
          <NodoNeurona
            key={nodo.id}
            position={[nodo.x, nodo.y, nodo.z]}
            label={nodo.label}
            identificador={nodo.id}
            domain={nodo.domain} 
            vecinos={vecinosVector} 
            onSeleccionarNodo={(id, posicion) => {
              setEstadoEnfoque({ id, posicion });
            }}
          />
        );
      })}
    </Canvas>
  );
};