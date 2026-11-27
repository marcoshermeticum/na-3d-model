/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { LIGHTING_PRESETS, type FinishId, type LightingId } from './three/materials';
import type { LogoPartMetadata } from './three/naLogoGeometry';
import { NaLogoScene, type CameraPresetId } from './three/NaLogoScene';

interface HoverState {
  part: LogoPartMetadata;
  x: number;
  y: number;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<NaLogoScene | null>(null);

  const [finishId, setFinishId] = useState<FinishId>('gold');
  const [lightingId, setLightingId] = useState<LightingId>('studio_dark');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('three_quarter');
  const [exploded, setExploded] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [hoverState, setHoverState] = useState<HoverState | null>(null);
  const [selectedPart, setSelectedPart] = useState<LogoPartMetadata | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Mount Three.js scene once in isolated ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const sceneController = new NaLogoScene(container, 'gold', 'studio_dark', {
      onPartHover: (part, clientX, clientY) => {
        if (!part) {
          setHoverState(null);
        } else {
          setHoverState({ part, x: clientX, y: clientY });
        }
      },
      onPartSelect: (part) => setSelectedPart(part),
      onContextLost: (lost) => setContextLost(lost),
    });
    sceneRef.current = sceneController;

    return () => {
      sceneController.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Keyboard shortcut 'H' to toggle Zen / Cinema mode, 'Escape' to clear selected part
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
      } else if (e.key === 'Escape') {
        sceneRef.current?.selectPartById(null);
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

  const handleSelectPartById = (partId: string | null) => {
    sceneRef.current?.selectPartById(partId);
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
  const showHoverTooltip =
    hoverState !== null &&
    hoverState.part.partId !== selectedPart?.partId;

  const tooltipLeft = hoverState
    ? Math.min(hoverState.x + 16, window.innerWidth - 296)
    : 0;
  const tooltipTop = hoverState
    ? Math.min(hoverState.y + 16, window.innerHeight - 160)
    : 0;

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
          <span>Arraste para girar</span>
          <span aria-hidden="true">·</span>
          <span>Passe o mouse ou clique nas partes</span>
        </p>
      </header>

      {/* Cursor-following hover inspection tooltip (solid/rgba surface, no backdrop-filter) */}
      {showHoverTooltip && hoverState && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-30 pointer-events-none w-[272px] rounded-xl border px-3.5 py-2.5 shadow-xl transition-opacity duration-150 ${
            isLightBg
              ? 'bg-white/95 text-slate-900 border-slate-300/90 shadow-slate-900/15'
              : 'bg-[#0e141f]/95 text-slate-100 border-white/15 shadow-black/70'
          }`}
          style={{
            left: `${Math.max(12, tooltipLeft)}px`,
            top: `${Math.max(12, tooltipTop)}px`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-semibold tracking-tight">
              {hoverState.part.label}
            </span>
          </div>
          <div
            className={`text-[11px] font-medium mt-0.5 ${
              isLightBg ? 'text-amber-700' : 'text-amber-300'
            }`}
          >
            {hoverState.part.subtitle}
          </div>
          <p
            className={`mt-1.5 text-xs leading-snug ${
              isLightBg ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            {hoverState.part.shortMeaning}
          </p>
          <div
            className={`mt-1.5 pt-1.5 border-t text-[11px] ${
              isLightBg
                ? 'border-slate-200 text-slate-500'
                : 'border-white/10 text-slate-400'
            }`}
          >
            Clique para fixar o significado completo
          </div>
        </div>
      )}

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
        selectedPart={selectedPart}
        hoveredPart={hoverState?.part ?? null}
        onSelectPartById={handleSelectPartById}
        isLightBg={isLightBg}
      />
    </main>
  );
}
