import * as THREE from 'three';
import { createBrushedMetalMap, createMedallionFaceTexture } from './textures';

export type FinishId = 'gold' | 'royal_blue' | 'platinum' | 'bronze' | 'emerald';
export type LightingId = 'studio_dark' | 'gallery_light' | 'dramatic_rim';

export interface FinishPreset {
  id: FinishId;
  label: string;
  swatchColor: string;
  swatchAccent: string;
  primaryHex: number;
  secondaryHex: number;
  enamelHex: number;
  highlightHex: number;
  enamelCss: string;
  ringCss: string;
  textCss: string;
  metalness: number;
  primaryRoughness: number;
  accentRoughness: number;
  enamelRoughness: number;
}

export const FINISH_PRESETS: Record<FinishId, FinishPreset> = {
  gold: {
    id: 'gold',
    label: 'Ouro & Marinho',
    swatchColor: '#D4A843',
    swatchAccent: '#142544',
    primaryHex: 0xdab14c,
    secondaryHex: 0xf4dc92,
    enamelHex: 0x11203d,
    highlightHex: 0xffcf5c,
    enamelCss: '#0f1c36',
    ringCss: '#d4a843',
    textCss: '#e9cb7c',
    metalness: 0.94,
    primaryRoughness: 0.18,
    accentRoughness: 0.09,
    enamelRoughness: 0.56,
  },
  royal_blue: {
    id: 'royal_blue',
    label: 'Azul NA & Prata',
    swatchColor: '#1E5BB8',
    swatchAccent: '#DCE3EE',
    primaryHex: 0xd9e1ec,
    secondaryHex: 0xffffff,
    enamelHex: 0x16499a,
    highlightHex: 0x6cb2ff,
    enamelCss: '#133e85',
    ringCss: '#9ec2ff',
    textCss: '#dce8ff',
    metalness: 0.92,
    primaryRoughness: 0.2,
    accentRoughness: 0.1,
    enamelRoughness: 0.48,
  },
  platinum: {
    id: 'platinum',
    label: 'Platina & Obsidiana',
    swatchColor: '#C9D0D9',
    swatchAccent: '#181C24',
    primaryHex: 0xcfd6df,
    secondaryHex: 0xf3f6fa,
    enamelHex: 0x151921,
    highlightHex: 0x8cc8ff,
    enamelCss: '#13171f',
    ringCss: '#a8b3c2',
    textCss: '#d5dde7',
    metalness: 0.96,
    primaryRoughness: 0.16,
    accentRoughness: 0.08,
    enamelRoughness: 0.58,
  },
  bronze: {
    id: 'bronze',
    label: 'Bronze Clássico',
    swatchColor: '#B87A4B',
    swatchAccent: '#2A1B14',
    primaryHex: 0xc2814f,
    secondaryHex: 0xe6b587,
    enamelHex: 0x261812,
    highlightHex: 0xffb36b,
    enamelCss: '#231610',
    ringCss: '#d29563',
    textCss: '#e8bf9a',
    metalness: 0.9,
    primaryRoughness: 0.24,
    accentRoughness: 0.12,
    enamelRoughness: 0.62,
  },
  emerald: {
    id: 'emerald',
    label: 'Verde Esperança',
    swatchColor: '#1E825C',
    swatchAccent: '#E7D59C',
    primaryHex: 0xe2ce92,
    secondaryHex: 0xf8ecc2,
    enamelHex: 0x145e43,
    highlightHex: 0x5be3aa,
    enamelCss: '#115139',
    ringCss: '#dfd09f',
    textCss: '#f0e2b5',
    metalness: 0.92,
    primaryRoughness: 0.18,
    accentRoughness: 0.09,
    enamelRoughness: 0.52,
  },
};

export interface LightingPreset {
  id: LightingId;
  label: string;
  bgHex: number;
  bgCss: string;
  floorHex: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  isLightBg: boolean;
}

export const LIGHTING_PRESETS: Record<LightingId, LightingPreset> = {
  studio_dark: {
    id: 'studio_dark',
    label: 'Estúdio Noturno',
    bgHex: 0x0b0f17,
    bgCss: '#0b0f17',
    floorHex: 0x0e141f,
    keyColor: 0xfff3de,
    keyIntensity: 2.6,
    hemiSky: 0x8fb3e8,
    hemiGround: 0x1a202c,
    hemiIntensity: 0.85,
    rimColor: 0x6ea8ff,
    rimIntensity: 1.75,
    exposure: 1.12,
    isLightBg: false,
  },
  gallery_light: {
    id: 'gallery_light',
    label: 'Galeria Clara',
    bgHex: 0xe6e9ef,
    bgCss: '#e6e9ef',
    floorHex: 0xd9dde5,
    keyColor: 0xfff8ed,
    keyIntensity: 2.2,
    hemiSky: 0xffffff,
    hemiGround: 0xb0b8c5,
    hemiIntensity: 1.1,
    rimColor: 0x8ab4f8,
    rimIntensity: 1.1,
    exposure: 1.02,
    isLightBg: true,
  },
  dramatic_rim: {
    id: 'dramatic_rim',
    label: 'Contraste Dramático',
    bgHex: 0x05070b,
    bgCss: '#05070b',
    floorHex: 0x070a10,
    keyColor: 0xffe4b8,
    keyIntensity: 3.1,
    hemiSky: 0x4b70b0,
    hemiGround: 0x090b10,
    hemiIntensity: 0.45,
    rimColor: 0x4d94ff,
    rimIntensity: 2.5,
    exposure: 1.18,
    isLightBg: false,
  },
};

export type MaterialRole =
  | 'outerRing'
  | 'rimAccent'
  | 'diamond'
  | 'pyramid'
  | 'enamelDisc'
  | 'letter';

export interface NaMaterialSet {
  plinthMat: THREE.MeshStandardMaterial;
  rimAccentSharedMat: THREE.MeshPhysicalMaterial;
  highlightColor: THREE.Color;
  createPartMaterial: (role: MaterialRole) => THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  applyFinish: (preset: FinishPreset, maxAnisotropy: number) => void;
  dispose: () => void;
}

export function createNaMaterials(
  initialFinish: FinishPreset,
  maxAnisotropy: number,
): NaMaterialSet {
  const brushedMap = createBrushedMetalMap(maxAnisotropy);
  let currentFinish = initialFinish;
  let faceTexture: THREE.CanvasTexture | null = createMedallionFaceTexture(
    maxAnisotropy,
    initialFinish.enamelCss,
    initialFinish.ringCss,
    initialFinish.textCss,
  );

  const highlightColor = new THREE.Color(initialFinish.highlightHex);

  const tracked: Array<{
    role: MaterialRole;
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  }> = [];

  const rimAccentSharedMat = new THREE.MeshPhysicalMaterial({
    color: initialFinish.secondaryHex,
    metalness: 0.98,
    roughness: initialFinish.accentRoughness,
    clearcoat: 0.65,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    metalness: 0.45,
    roughness: 0.42,
    roughnessMap: brushedMap,
    envMapIntensity: 0.8,
  });

  const createPartMaterial = (role: MaterialRole) => {
    let mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;

    switch (role) {
      case 'outerRing':
        mat = new THREE.MeshPhysicalMaterial({
          color: currentFinish.primaryHex,
          metalness: currentFinish.metalness,
          roughness: currentFinish.primaryRoughness,
          roughnessMap: brushedMap,
          anisotropy: 0.75,
          anisotropyRotation: Math.PI / 6,
          clearcoat: 0.35,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.2,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
      case 'rimAccent':
        mat = new THREE.MeshPhysicalMaterial({
          color: currentFinish.secondaryHex,
          metalness: 0.98,
          roughness: currentFinish.accentRoughness,
          clearcoat: 0.65,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.4,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
      case 'diamond':
        mat = new THREE.MeshPhysicalMaterial({
          color: currentFinish.primaryHex,
          metalness: currentFinish.metalness,
          roughness: Math.min(currentFinish.primaryRoughness + 0.05, 0.45),
          roughnessMap: brushedMap,
          anisotropy: 0.85,
          anisotropyRotation: Math.PI / 4,
          clearcoat: 0.4,
          clearcoatRoughness: 0.14,
          envMapIntensity: 1.25,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
      case 'pyramid':
        mat = new THREE.MeshStandardMaterial({
          color: currentFinish.enamelHex,
          metalness: 0.28,
          roughness: currentFinish.enamelRoughness,
          envMapIntensity: 0.9,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
      case 'enamelDisc':
        mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: faceTexture,
          metalness: 0.18,
          roughness: currentFinish.enamelRoughness + 0.08,
          envMapIntensity: 0.85,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
      case 'letter':
        mat = new THREE.MeshPhysicalMaterial({
          color: currentFinish.secondaryHex,
          metalness: 0.98,
          roughness: currentFinish.accentRoughness,
          clearcoat: 0.85,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.45,
          emissive: highlightColor.clone(),
          emissiveIntensity: 0,
        });
        break;
    }

    tracked.push({ role, mat });
    return mat;
  };

  return {
    plinthMat,
    rimAccentSharedMat,
    highlightColor,
    createPartMaterial,
    applyFinish(preset: FinishPreset, aniso: number) {
      currentFinish = preset;
      highlightColor.setHex(preset.highlightHex);

      const prevTex = faceTexture;
      faceTexture = createMedallionFaceTexture(
        aniso,
        preset.enamelCss,
        preset.ringCss,
        preset.textCss,
      );
      prevTex?.dispose();

      rimAccentSharedMat.color.setHex(preset.secondaryHex);
      rimAccentSharedMat.roughness = preset.accentRoughness;

      for (const item of tracked) {
        item.mat.emissive.copy(highlightColor);
        switch (item.role) {
          case 'outerRing':
            item.mat.color.setHex(preset.primaryHex);
            item.mat.metalness = preset.metalness;
            item.mat.roughness = preset.primaryRoughness;
            break;
          case 'rimAccent':
          case 'letter':
            item.mat.color.setHex(preset.secondaryHex);
            item.mat.roughness = preset.accentRoughness;
            break;
          case 'diamond':
            item.mat.color.setHex(preset.primaryHex);
            item.mat.metalness = preset.metalness;
            item.mat.roughness = Math.min(preset.primaryRoughness + 0.05, 0.45);
            break;
          case 'pyramid':
            item.mat.color.setHex(preset.enamelHex);
            item.mat.roughness = preset.enamelRoughness;
            break;
          case 'enamelDisc':
            item.mat.map = faceTexture;
            item.mat.roughness = preset.enamelRoughness + 0.08;
            item.mat.needsUpdate = true;
            break;
        }
      }
    },
    dispose() {
      tracked.forEach((item) => item.mat.dispose());
      rimAccentSharedMat.dispose();
      plinthMat.dispose();
      brushedMap.dispose();
      faceTexture?.dispose();
    },
  };
}
