import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  Pause,
  Play,
  Sun,
} from 'lucide-react';
import {
  FINISH_PRESETS,
  LIGHTING_PRESETS,
  type FinishId,
  type LightingId,
} from '../three/materials';
import { CAMERA_PRESETS, type CameraPresetId } from '../three/NaLogoScene';
import type { LogoPartMetadata } from '../three/naLogoGeometry';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  finishId: FinishId;
  onSelectFinish: (id: FinishId) => void;
  lightingId: LightingId;
  onSelectLighting: (id: LightingId) => void;
  cameraPreset: CameraPresetId;
  onSelectCamera: (id: CameraPresetId) => void;
  exploded: number;
  onChangeExploded: (val: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onExportPng: () => void;
  activePart: LogoPartMetadata | null;
  isLightBg: boolean;
}

const FINISH_LIST = Object.values(FINISH_PRESETS);
const LIGHTING_LIST = Object.values(LIGHTING_PRESETS);
const CAMERA_LIST = Object.values(CAMERA_PRESETS);

export function ControlDock({
  collapsed,
  onToggleCollapse,
  finishId,
  onSelectFinish,
  lightingId,
  onSelectLighting,
  cameraPreset,
  onSelectCamera,
  exploded,
  onChangeExploded,
  autoRotate,
  onToggleAutoRotate,
  onExportPng,
  activePart,
  isLightBg,
}: ControlDockProps) {
  const surfaceClass = isLightBg
    ? 'bg-white/95 text-slate-900 border-slate-300/90 shadow-lg shadow-slate-900/10'
    : 'bg-[#0e141f]/95 text-slate-100 border-white/12 shadow-2xl shadow-black/60';

  const subtleTextClass = isLightBg ? 'text-slate-600' : 'text-slate-400';
  const dividerClass = isLightBg ? 'bg-slate-200' : 'bg-white/10';
  const segBgClass = isLightBg ? 'bg-slate-100' : 'bg-white/[0.05]';
  const segActiveClass = isLightBg
    ? 'bg-white text-slate-900 shadow-xs'
    : 'bg-white/15 text-white';
  const segIdleClass = isLightBg
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-slate-400 hover:text-slate-100';

  return (
    <div
      className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(940px, 94vw)' }}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        title="Alternar controles (tecla H)"
        className={`pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${surfaceClass}`}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mostrar controles</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ocultar controles</span>
          </>
        )}
      </button>

      {/* Main Collapsible Bottom Dock (never uses backdrop-filter over WebGL) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border transition-all duration-200 ease-out origin-bottom ${surfaceClass} ${
          collapsed
            ? 'opacity-0 translate-y-6 pointer-events-none h-0 overflow-hidden border-transparent'
            : 'opacity-100 translate-y-0 p-3 sm:px-4 sm:py-3'
        }`}
      >
        {/* Optional static symbolism readout when hovering or selecting a 3D part */}
        {activePart && (
          <div
            className={`mb-2.5 pb-2 border-b flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${
              isLightBg ? 'border-slate-200' : 'border-white/10'
            }`}
          >
            <span className="font-semibold tracking-tight">{activePart.label}</span>
            <span aria-hidden="true" className={subtleTextClass}>
              ·
            </span>
            <span className={subtleTextClass}>{activePart.meaning}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {/* 1. Material Finishes */}
          <div className="flex items-center gap-2.5">
            <span className={`text-xs font-medium whitespace-nowrap ${subtleTextClass}`}>
              Acabamento
            </span>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Acabamento do emblema">
              {FINISH_LIST.map((preset) => {
                const selected = preset.id === finishId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={preset.label}
                    aria-label={preset.label}
                    onClick={() => onSelectFinish(preset.id)}
                    className={`relative w-7 h-7 rounded-lg transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'scale-105 ring-2 ring-amber-400 ring-offset-1 ring-offset-transparent'
                        : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${preset.swatchColor} 52%, ${preset.swatchAccent} 52%)`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className={`hidden lg:block w-px h-6 ${dividerClass}`} aria-hidden="true" />

          {/* 2. Exploded View Slider */}
          <div className="flex items-center gap-2.5 min-w-[175px]">
            <Layers className={`w-3.5 h-3.5 shrink-0 ${subtleTextClass}`} aria-hidden="true" />
            <label
              htmlFor="exploded-slider"
              className={`text-xs font-medium whitespace-nowrap ${subtleTextClass}`}
            >
              Camadas
            </label>
            <input
              id="exploded-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(exploded * 100)}
              onChange={(e) => onChangeExploded(Number(e.target.value) / 100)}
              className="studio-slider w-24 sm:w-28"
              aria-label="Separação em vista explodida"
            />
            <span className={`text-xs font-mono-tabular w-9 text-right ${subtleTextClass}`}>
              {Math.round(exploded * 100)}%
            </span>
          </div>

          <div className={`hidden lg:block w-px h-6 ${dividerClass}`} aria-hidden="true" />

          {/* 3. Camera Angle Presets */}
          <div className="flex items-center gap-2">
            <Camera className={`w-3.5 h-3.5 shrink-0 hidden sm:block ${subtleTextClass}`} aria-hidden="true" />
            <div className={`flex items-center gap-0.5 p-0.5 rounded-lg ${segBgClass}`}>
              {CAMERA_LIST.map((cam) => {
                const active = cam.id === cameraPreset;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCamera(cam.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active ? segActiveClass : segIdleClass
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`hidden xl:block w-px h-6 ${dividerClass}`} aria-hidden="true" />

          {/* 4. Lighting, Auto-rotate & Export PNG */}
          <div className="flex items-center gap-1.5 ml-auto">
            <div className={`flex items-center gap-0.5 p-0.5 rounded-lg ${segBgClass}`}>
              <Sun className={`w-3.5 h-3.5 mx-1.5 shrink-0 ${subtleTextClass}`} aria-hidden="true" />
              {LIGHTING_LIST.map((light) => {
                const active = light.id === lightingId;
                const shortLabel =
                  light.id === 'studio_dark'
                    ? 'Noturno'
                    : light.id === 'gallery_light'
                      ? 'Claro'
                      : 'Dramático';
                return (
                  <button
                    key={light.id}
                    type="button"
                    onClick={() => onSelectLighting(light.id)}
                    title={light.label}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active ? segActiveClass : segIdleClass
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              title={autoRotate ? 'Pausar rotação' : 'Girar automaticamente'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${segBgClass} ${
                autoRotate ? (isLightBg ? 'text-amber-700' : 'text-amber-300') : segIdleClass
              }`}
            >
              {autoRotate ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{autoRotate ? 'Pausar' : 'Girar'}</span>
            </button>

            <button
              type="button"
              onClick={onExportPng}
              title="Baixar imagem PNG em alta resolução"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isLightBg
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exportar PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
