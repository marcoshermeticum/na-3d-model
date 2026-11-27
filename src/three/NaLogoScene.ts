import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  createNaMaterials,
  FINISH_PRESETS,
  LIGHTING_PRESETS,
  type FinishId,
  type LightingId,
  type NaMaterialSet,
} from './materials';
import { buildNaLogo3D, type LogoPartMetadata, type NaLogoBuildResult } from './naLogoGeometry';
import { createContactShadowTexture } from './textures';

export type CameraPresetId = 'three_quarter' | 'front' | 'profile' | 'top';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  three_quarter: {
    id: 'three_quarter',
    label: 'Estúdio 3/4',
    position: [2.85, 0.85, 6.2],
    target: [0, -0.15, 0],
  },
  front: {
    id: 'front',
    label: 'Frontal',
    position: [0, 0.1, 6.8],
    target: [0, -0.1, 0],
  },
  profile: {
    id: 'profile',
    label: 'Perfil',
    position: [6.4, 0.3, 1.3],
    target: [0, -0.1, 0],
  },
  top: {
    id: 'top',
    label: 'Superior',
    position: [0.3, 5.4, 4.1],
    target: [0, -0.25, 0],
  },
};

export interface NaLogoSceneCallbacks {
  onPartHover?: (part: LogoPartMetadata | null, clientX: number, clientY: number) => void;
  onPartSelect?: (part: LogoPartMetadata | null) => void;
  onContextLost?: (lost: boolean) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class NaLogoScene {
  private container: HTMLElement;
  private callbacks: NaLogoSceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private materials: NaMaterialSet;
  private logoBuild: NaLogoBuildResult;
  private floorMesh: THREE.Mesh;
  private floorGeo: THREE.CircleGeometry;
  private floorMat: THREE.MeshStandardMaterial;
  private shadowPlane: THREE.Mesh;
  private shadowGeo: THREE.PlaneGeometry;
  private shadowMat: THREE.MeshBasicMaterial;
  private shadowTex: THREE.CanvasTexture;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private raycaster = new THREE.Raycaster();
  private lastRaycastTime = 0;
  private hoveredPartId: string | null = null;
  private selectedPartId: string | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  private targetExploded = 0;
  private currentExploded = 0;
  private autoRotate = true;
  private userInteracting = false;

  private cameraTransitionActive = false;
  private resettingTurntable = false;
  private transitionGoalPos = new THREE.Vector3();
  private transitionGoalTarget = new THREE.Vector3();

  private clock = new THREE.Clock();
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialFinish: FinishId,
    initialLighting: LightingId,
    callbacks: NaLogoSceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = LIGHTING_PRESETS[initialLighting].exposure;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const lightPreset = LIGHTING_PRESETS[initialLighting];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(lightPreset.bgHex);
    this.scene.fog = new THREE.FogExp2(lightPreset.bgHex, 0.038);

    // Mandatory RoomEnvironment IBL on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const startCam = CAMERA_PRESETS.three_quarter;
    this.camera.position.set(...startCam.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...startCam.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.6;
    this.controls.maxDistance = 12.5;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.autoRotate = false;
    this.controls.update();

    // Three-point warm/cool studio lighting rig
    this.keyLight = new THREE.DirectionalLight(lightPreset.keyColor, lightPreset.keyIntensity);
    this.keyLight.position.set(5.5, 7.5, 6.0);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    this.keyLight.shadow.camera.left = -4.5;
    this.keyLight.shadow.camera.right = 4.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -4.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight(
      lightPreset.hemiSky,
      lightPreset.hemiGround,
      lightPreset.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(lightPreset.rimColor, lightPreset.rimIntensity);
    this.rimLight.position.set(-4.8, 3.8, -5.5);
    this.scene.add(this.rimLight);

    // Studio Softboxes (RectAreaLight) for metallic & bevel highlights (skipped on software WebGL)
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xfff8eb, 3.2, 6, 3);
      topSoftbox.position.set(0, 5.2, 2.8);
      topSoftbox.lookAt(0, 0, 0);
      this.scene.add(topSoftbox);

      const leftSoftbox = new THREE.RectAreaLight(0xd4e5ff, 2.1, 3.5, 5);
      leftSoftbox.position.set(-5.2, 1.2, 3.4);
      leftSoftbox.lookAt(0, 0, 0);
      this.scene.add(leftSoftbox);
    }

    // Build PBR materials & composite 8-part interactive 3D NA Logo
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createNaMaterials(FINISH_PRESETS[initialFinish], maxAniso);
    this.logoBuild = buildNaLogo3D(this.materials);
    this.scene.add(this.logoBuild.rootGroup);

    // Grounded Studio Floor & Radial Contact Shadow
    this.floorGeo = new THREE.CircleGeometry(28, 72);
    this.floorGeo.rotateX(-Math.PI / 2);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: lightPreset.floorHex,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 0.45,
    });
    this.floorMesh = new THREE.Mesh(this.floorGeo, this.floorMat);
    this.floorMesh.position.y = -2.42;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.shadowTex = createContactShadowTexture();
    this.shadowGeo = new THREE.PlaneGeometry(7.2, 5.2);
    this.shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.shadowPlane = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    this.shadowPlane.position.y = -2.415;
    this.scene.add(this.shadowPlane);

    // Layer 1 for raycasting interactive parts
    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.requestRender();
  }

  private onControlsStart = () => {
    this.userInteracting = true;
    this.cameraTransitionActive = false;
    this.resettingTurntable = false;
    if (this.hoveredPartId !== null) {
      this.hoveredPartId = null;
      this.callbacks.onPartHover?.(null, 0, 0);
    }
    this.renderer.domElement.style.cursor = 'grabbing';
  };

  private onControlsEnd = () => {
    this.userInteracting = false;
    this.renderer.domElement.style.cursor = this.hoveredPartId ? 'pointer' : 'grab';
    this.requestRender();
  };

  private onControlsChange = () => {
    this.requestRender();
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  };

  private onPointerDown = (event: PointerEvent) => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.disposed || this.userInteracting) return;
    const now = performance.now();
    if (now - this.lastRaycastTime < 45) return;
    this.lastRaycastTime = now;

    const part = this.raycastPart(event);
    const nextId = part?.partId ?? null;
    if (nextId !== this.hoveredPartId) {
      this.hoveredPartId = nextId;
      this.renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
      this.clock.getDelta();
      this.requestRender();
    }
    this.callbacks.onPartHover?.(part, event.clientX, event.clientY);
  };

  private onPointerLeave = () => {
    if (this.hoveredPartId !== null) {
      this.hoveredPartId = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onPartHover?.(null, 0, 0);
      this.clock.getDelta();
      this.requestRender();
    }
  };

  private onPointerUp = (event: PointerEvent) => {
    if (this.disposed) return;
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    // Ignore drag gestures used for orbiting the camera
    if (dx * dx + dy * dy > 25) return;

    const part = this.raycastPart(event);
    const nextId = part?.partId ?? null;
    if (nextId === this.selectedPartId || nextId === null) {
      this.selectedPartId = null;
      this.callbacks.onPartSelect?.(null);
    } else {
      this.selectedPartId = nextId;
      this.callbacks.onPartSelect?.(part);
    }
    this.clock.getDelta();
    this.requestRender();
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost?.(false);
    this.requestRender();
  };

  private raycastPart(event: { clientX: number; clientY: number }): LogoPartMetadata | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.logoBuild.interactiveMeshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.partMeta as LogoPartMetadata) ?? null;
    }
    return null;
  }

  private bindEvents() {
    this.controls.addEventListener('start', this.onControlsStart);
    this.controls.addEventListener('end', this.onControlsEnd);
    this.controls.addEventListener('change', this.onControlsChange);

    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public selectPartById(partId: string | null) {
    this.selectedPartId = partId;
    if (partId === null) {
      this.callbacks.onPartSelect?.(null);
    } else {
      const found = this.logoBuild.partGroups.find((p) => p.meta.partId === partId);
      this.callbacks.onPartSelect?.(found?.meta ?? null);
    }
    this.clock.getDelta();
    this.requestRender();
  }

  public setFinish(finishId: FinishId) {
    const preset = FINISH_PRESETS[finishId];
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials.applyFinish(preset, maxAniso);
    this.requestRender();
  }

  public setLighting(lightingId: LightingId) {
    const preset = LIGHTING_PRESETS[lightingId];
    this.scene.background = new THREE.Color(preset.bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(preset.bgHex);
    }
    this.floorMat.color.setHex(preset.floorHex);
    this.keyLight.color.setHex(preset.keyColor);
    this.keyLight.intensity = preset.keyIntensity;
    this.hemiLight.color.setHex(preset.hemiSky);
    this.hemiLight.groundColor.setHex(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;
    this.rimLight.color.setHex(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.renderer.toneMappingExposure = preset.exposure;
    this.shadowMat.opacity = preset.isLightBg ? 0.34 : 0.56;
    this.requestRender();
  }

  public setExploded(amount: number) {
    this.targetExploded = THREE.MathUtils.clamp(amount, 0, 1);
    this.clock.getDelta();
    this.requestRender();
  }

  public setAutoRotate(enabled: boolean) {
    this.autoRotate = enabled;
    if (enabled) {
      this.clock.getDelta();
      this.requestRender();
    }
  }

  public setCameraPreset(presetId: CameraPresetId) {
    const cfg = CAMERA_PRESETS[presetId];
    this.transitionGoalPos.set(...cfg.position);
    this.transitionGoalTarget.set(...cfg.target);
    this.cameraTransitionActive = true;
    this.resettingTurntable = true;
    const twoPi = Math.PI * 2;
    let rot = this.logoBuild.rootGroup.rotation.y % twoPi;
    if (rot > Math.PI) rot -= twoPi;
    if (rot < -Math.PI) rot += twoPi;
    this.logoBuild.rootGroup.rotation.y = rot;
    this.clock.getDelta();
    this.requestRender();
  }

  public exportPng(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(delta: number): boolean {
    let needsMoreFrames = false;

    // Smooth exploded-view Z-layer separation
    if (Math.abs(this.currentExploded - this.targetExploded) > 0.001) {
      this.currentExploded = THREE.MathUtils.damp(
        this.currentExploded,
        this.targetExploded,
        7.5,
        delta,
      );
      needsMoreFrames = true;
    } else {
      this.currentExploded = this.targetExploded;
    }

    // Per-part interactive highlight + tactile Z-lift animation
    for (const part of this.logoBuild.partGroups) {
      const isSelected = this.selectedPartId === part.meta.partId;
      const isHovered = this.hoveredPartId === part.meta.partId;

      const targetHighlight = isSelected ? 0.45 : isHovered ? 0.3 : 0;
      const targetLiftZ = isSelected ? 0.095 : isHovered ? 0.05 : 0;

      if (Math.abs(part.currentHighlight - targetHighlight) > 0.004) {
        part.currentHighlight = THREE.MathUtils.damp(
          part.currentHighlight,
          targetHighlight,
          12.0,
          delta,
        );
        needsMoreFrames = true;
      } else {
        part.currentHighlight = targetHighlight;
      }

      if (Math.abs(part.currentLiftZ - targetLiftZ) > 0.001) {
        part.currentLiftZ = THREE.MathUtils.damp(
          part.currentLiftZ,
          targetLiftZ,
          11.0,
          delta,
        );
        needsMoreFrames = true;
      } else {
        part.currentLiftZ = targetLiftZ;
      }

      for (const mat of part.materials) {
        mat.emissiveIntensity = part.currentHighlight;
      }

      part.object.position.z =
        part.meta.baseZ +
        part.meta.explodeOffsetZ * this.currentExploded +
        part.currentLiftZ;
    }

    // Smooth camera preset transition
    if (this.cameraTransitionActive) {
      _camTargetPos.copy(this.camera.position);
      _camTargetLook.copy(this.controls.target);

      this.camera.position.x = THREE.MathUtils.damp(
        _camTargetPos.x,
        this.transitionGoalPos.x,
        6.5,
        delta,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        _camTargetPos.y,
        this.transitionGoalPos.y,
        6.5,
        delta,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        _camTargetPos.z,
        this.transitionGoalPos.z,
        6.5,
        delta,
      );

      this.controls.target.x = THREE.MathUtils.damp(
        _camTargetLook.x,
        this.transitionGoalTarget.x,
        6.5,
        delta,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        _camTargetLook.y,
        this.transitionGoalTarget.y,
        6.5,
        delta,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        _camTargetLook.z,
        this.transitionGoalTarget.z,
        6.5,
        delta,
      );

      const distPos = this.camera.position.distanceTo(this.transitionGoalPos);
      const distTarget = this.controls.target.distanceTo(this.transitionGoalTarget);
      if (distPos < 0.015 && distTarget < 0.01) {
        this.camera.position.copy(this.transitionGoalPos);
        this.controls.target.copy(this.transitionGoalTarget);
        this.cameraTransitionActive = false;
      } else {
        needsMoreFrames = true;
      }
    }

    // Smoothly reset turntable back to 0 when aligning to a canonical camera preset
    if (this.resettingTurntable) {
      const nextRot = THREE.MathUtils.damp(
        this.logoBuild.rootGroup.rotation.y,
        0,
        7.0,
        delta,
      );
      this.logoBuild.rootGroup.rotation.y = nextRot;
      if (Math.abs(nextRot) < 0.004) {
        this.logoBuild.rootGroup.rotation.y = 0;
        this.resettingTurntable = false;
      } else {
        needsMoreFrames = true;
      }
    }

    // Subtle showcase turntable rotation when enabled (paused when inspecting a selected part)
    if (
      this.autoRotate &&
      !this.userInteracting &&
      !this.cameraTransitionActive &&
      !this.resettingTurntable &&
      this.selectedPartId === null
    ) {
      if (!this.isSoftwareGl) {
        this.logoBuild.rootGroup.rotation.y += delta * 0.24;
        needsMoreFrames = true;
      }
    }

    const dampingActive = this.controls.update();
    if (dampingActive && !this.isSoftwareGl) {
      needsMoreFrames = true;
    }

    return needsMoreFrames;
  }

  public requestRender() {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const delta = Math.min(this.clock.getDelta(), 0.08);
      const keepAnimating = this.stepSimulation(delta);

      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (!this.disposed && (this.renderDirty || keepAnimating)) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.controls.removeEventListener('start', this.onControlsStart);
    this.controls.removeEventListener('end', this.onControlsEnd);
    this.controls.removeEventListener('change', this.onControlsChange);
    this.controls.dispose();

    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.logoBuild.dispose();
    this.materials.dispose();
    this.floorGeo.dispose();
    this.floorMat.dispose();
    this.shadowGeo.dispose();
    this.shadowMat.dispose();
    this.shadowTex.dispose();
    this.envRenderTarget.dispose();

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
