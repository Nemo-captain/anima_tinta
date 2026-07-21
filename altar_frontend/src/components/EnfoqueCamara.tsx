import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface EnfoqueCamaraProps {
  nodoId: string | null;
  posicionNodo: THREE.Vector3 | null;
  onFinishedFocus: () => void;
}

// -----------------------------------------------------------------------
// CONTROLADOR DE CÁMARA (Capa de Interacción Humana)
// -----------------------------------------------------------------------
export const EnfoqueCamara: React.FC<EnfoqueCamaraProps> = ({ nodoId, posicionNodo, onFinishedFocus }) => {
  const { camera, gl, controls, scene } = useThree();
  
  // Estado local para orquestar la animación
  const [focuseando, setFocuseando] = useState(false);
  const targetPosCámara = useRef(new THREE.Vector3());
  const radioEsferaSeguridad = 60; // Offset de la cámara respecto al nodo

  // 1. EFECTO DE INTERCEPTACIÓN: Detectamos clics en el "espacio vacío"
  // pero ahora solo los escuchamos cuando estamos focuseando
  useEffect(() => {
    const handleClickInEmptySpace = (event: MouseEvent) => {
      // Si no estamos en vuelo, no cancelamos
      if (!focuseando) return; 

      // Actualizamos las coordenadas del ratón (-1 a 1) para el Raycaster
      const mouse = new THREE.Vector2();
      mouse.x = (event.clientX / gl.domElement.clientWidth) * 2 - 1;
      mouse.y = -(event.clientY / gl.domElement.clientHeight) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      // Lanzamos el Rayo contra toda la escena
      const intersects = raycaster.intersectObjects(scene.children, true);

      // Buscamos si alguno de los objetos interceptados es un Nodo Soma (neurona polígono)
      // Buscaremos en userData si el backend inyectó esta marca (lo haremos en MarDeTinta)
      const hitANodeSoma = intersects.some(intersect => {
        return intersect.object.userData.isNodeSoma;
      });

      // Si no golpeamos una neurona, cancelamos el vuelo
      if (!hitANodeSoma) {
        console.log("[Cam] Enfoque cancelado: Clic en espacio vacío.");
        setFocuseando(false);
        // Reactivamos los controles en su estado actual
        if (controls) {
          (controls as any).enabled = true;
          (controls as any).target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(radioEsferaSeguridad));
        }
        onFinishedFocus(); // Limpiamos el estado en el padre
      }
    };

    gl.domElement.addEventListener('click', handleClickInEmptySpace);
    return () => gl.domElement.removeEventListener('click', handleClickInEmptySpace);
  }, [focuseando, gl.domElement, camera, scene, controls, onFinishedFocus]);

  // 2. EFECTO DE INICIALIZACIÓN: Cuando cambia el nodo, iniciamos vuelo
  useEffect(() => {
    if (posicionNodo && nodoId) {
      console.log("[Cam] Iniciando enfoque en nodo", nodoId);
      setFocuseando(true);
      
      // Calculamos la posición final de la cámara [x, y, z+offset]
      targetPosCámara.current.set(
        posicionNodo.x,
        posicionNodo.y,
        posicionNodo.z + radioEsferaSeguridad
      );
      
      // Apagamos los controles para no colisionar
      if (controls) {
        (controls as any).enabled = false;
      }
    }
  }, [nodoId, posicionNodo, controls]);

  // 3. EL BUCLE DE ANIMACIÓN (TWEEN PROCEDIMENTAL)
  useFrame((state, delta) => {
    // Si no estamos volando, no tocamos nada, LIBERTAD DE NAVEGACIÓN
    if (!focuseando || !posicionNodo) return;

    // A. Interpolación suave de la posición de la cámara (LERP)
    // El 0.05 es el factor de suavizado. Ajustalo si quieres un vuelo más rápido/lento.
    camera.position.lerp(targetPosCámara.current, 0.05);

    // B. Interpolación suave del Target de los OrbitControls
    if (controls) {
      (controls as any).target.lerp(posicionNodo, 0.05);
    }
    
    // C. Verificamos si la cámara ha llegado lo suficientemente cerca
    const distanciaRestante = camera.position.distanceTo(targetPosCámara.current);
    
    // Umbral de finalización.
    if (distanciaRestante < 0.1) {
      console.log("[Cam] Enfoque completado. Liberando controles.");
      setFocuseando(false);
      // Reactivamos los OrbitControls con el target fijado perfectamente en el nodo
      if (controls) {
        (controls as any).enabled = true;
        (controls as any).target.copy(posicionNodo);
      }
      onFinishedFocus(); // Limpiamos el estado en el padre
    }
  });

  return null; // Este componente no renderiza nada, solo orquesta la cámara
};