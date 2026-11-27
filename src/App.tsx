/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { LIGHTING_PRESETS, type FinishId, type LightingId } from './three/materials';
import type { LogoPartMetadata } from './three/naLogoGeometry';
import { NaLogoScene, type CameraPresetId } from './three/NaLogoScene';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<NaLogoScene | null>(null);

  const [finishId, setFinishId] = useState<FinishId>('gold');
  const [lightingId, setLightingId] = useState<LightingId>('studio_dark');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('three_quarter');
  const [exploded, setExploded] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [hoveredPart, setHoveredPart] = useState<LogoPartMetadata | null>(null);
  const [selectedPart, setSelectedPart] = useState<LogoPartMetadata | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Mount Three.js scene once in isolated ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const sceneController = new NaLogoScene(container, 'gold', 'studio_dark', {
      onPartHover: (part) => setHoveredPart(part),
      onPartSelect: (part) => setSelectedPart(part),
      onContextLost: (lost) => setContextLost(lost),
    });
    sceneRef.current = sceneController;

    return () => {
      sceneController.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Keyboard shortcut 'H' to toggle Zen / Cinema mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectFinish = (next: FinishId) => {
    setFinishId(next);
    sceneRef.current?.setFinish(next);
  };

  const handleSelectLighting = (next: LightingId) => {
    setLightingId(next);
    sceneRef.current?.setLighting(next);
  };

  const handleSelectCamera = (next: CameraPresetId) => {
    setCameraPreset(next);
    sceneRef.current?.setCameraPreset(next);
  };

  const handleChangeExploded = (val: number) => {
    setExploded(val);
    sceneRef.current?.setExploded(val);
  };

  const handleToggleAutoRotate = () => {
    setAutoRotate((prev) => {
      const next = !prev;
      sceneRef.current?.setAutoRotate(next);
      return next;
    });
  };

  const handleExportPng = () => {
    const dataUrl = sceneRef.current?.exportPng();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `narcoticos-anonimos-3d-${finishId}.png`;
    link.href = dataUrl;
    link.click();
  };

  const isLightBg = LIGHTING_PRESETS[lightingId].isLightBg;
  const activePart = selectedPart ?? hoveredPart;

  return (
    <main
      className="relative w-screen h-screen overflow-hidden select-none"
      style={{ backgroundColor: LIGHTING_PRESETS[lightingId].bgCss }}
    >
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        className="w-full h-full"
        aria-label="Visualizador 3D do logotipo de Narcóticos Anônimos"
      />

      {/* Minimal Top-Left Header (zero pill enclosures, zero pulsing dots) */}
      <header className="fixed top-5 left-6 z-10 pointer-events-none max-w-md">
        <h1
          className={`font-display text-lg sm:text-xl font-semibold tracking-tight transition-colors duration-200 ${
            isLightBg ? 'text-slate-900' : 'text-slate-100'
          }`}
        >
          Narcóticos Anônimos
        </h1>
        <p
          className={`text-xs sm:text-[13px] mt-0.5 flex flex-wrap items-center gap-x-2 transition-colors duration-200 ${
            isLightBg ? 'text-slate-600' : 'text-slate-400'
          }`}
        >
          <span>Emblema Tridimensional</span>
          <span aria-hidden="true">·</span>
          <span>Arraste para orbitar</span>
          <span aria-hidden="true">·</span>
          <span>Clique nas camadas para inspecionar</span>
        </p>
      </header>

      {/* Graceful WebGL context loss fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f17]/95 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/12 bg-[#121926] p-6">
            <h2 className="font-display text-base font-semibold text-white">
              Contexto gráfico WebGL pausado
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              O navegador suspendeu temporariamente a renderização 3D. Recarregue a página para restaurar o emblema.
            </p>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((v) => !v)}
        finishId={finishId}
        onSelectFinish={handleSelectFinish}
        lightingId={lightingId}
        onSelectLighting={handleSelectLighting}
        cameraPreset={cameraPreset}
        onSelectCamera={handleSelectCamera}
        exploded={exploded}
        onChangeExploded={handleChangeExploded}
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        onExportPng={handleExportPng}
        activePart={activePart}
        isLightBg={isLightBg}
      />
    </main>
  );
}
