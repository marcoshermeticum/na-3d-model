import * as THREE from 'three';
import type { NaMaterialSet } from './materials';

export interface LogoPartMetadata {
  partId: string;
  label: string;
  subtitle: string;
  shortMeaning: string;
  meaning: string;
  baseZ: number;
  explodeOffsetZ: number;
}

export interface InteractivePartGroup {
  object: THREE.Object3D;
  meta: LogoPartMetadata;
  materials: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>;
  currentHighlight: number;
  currentLiftZ: number;
}

export interface NaLogoBuildResult {
  rootGroup: THREE.Group;
  emblemGroup: THREE.Group;
  plinthGroup: THREE.Group;
  interactiveMeshes: THREE.Mesh[];
  partGroups: InteractivePartGroup[];
  dispose: () => void;
}

export const SYMBOLIC_PARTS_ORDER: Array<{ partId: string; label: string }> = [
  { partId: 'outer_ring', label: 'Círculo Universal' },
  { partId: 'pillar_self', label: '1º Pilar · Eu' },
  { partId: 'pillar_god', label: '2º Pilar · Poder Superior' },
  { partId: 'pillar_society', label: '3º Pilar · Sociedade' },
  { partId: 'pillar_service', label: '4º Pilar · Serviço' },
  { partId: 'pyramid_crown', label: 'Pirâmide · Unidade' },
  { partId: 'na_monogram', label: 'Monograma NA' },
  { partId: 'medallion_disc', label: 'Disco & Princípios' },
];

function createExtrudedRingGeometry(
  outerR: number,
  innerR: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 96,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates one mitered quadrant bar of the inscribed diamond so each of the four
 * symbolic sides (Eu, Poder Superior, Sociedade, Serviço) is independently interactive.
 */
function createDiamondQuadrantBarGeometry(
  quadrant: 'NW' | 'NE' | 'SE' | 'SW',
  outerR: number,
  innerR: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const inset = 0.026;
  const shape = new THREE.Shape();

  if (quadrant === 'NW') {
    shape.moveTo(-inset, outerR - inset);
    shape.lineTo(-outerR + inset, inset);
    shape.lineTo(-innerR + inset, inset);
    shape.lineTo(-inset, innerR - inset);
  } else if (quadrant === 'NE') {
    shape.moveTo(outerR - inset, inset);
    shape.lineTo(inset, outerR - inset);
    shape.lineTo(inset, innerR - inset);
    shape.lineTo(innerR - inset, inset);
  } else if (quadrant === 'SE') {
    shape.moveTo(inset, -outerR + inset);
    shape.lineTo(outerR - inset, -inset);
    shape.lineTo(innerR - inset, -inset);
    shape.lineTo(inset, -innerR + inset);
  } else {
    shape.moveTo(-outerR + inset, -inset);
    shape.lineTo(-inset, -outerR + inset);
    shape.lineTo(-inset, -innerR + inset);
    shape.lineTo(-innerR + inset, -inset);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.024,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one sloped side facet of the 4-sided pyramid corresponding to a quadrant.
 */
function createPyramidFacetGeometry(
  quadrant: 'NW' | 'NE' | 'SE' | 'SW',
  baseRadius: number,
  plateauRadius: number,
  baseZ: number,
  topZ: number,
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();

  const bN = [0, baseRadius, baseZ];
  const bW = [-baseRadius, 0, baseZ];
  const bS = [0, -baseRadius, baseZ];
  const bE = [baseRadius, 0, baseZ];

  const tN = [0, plateauRadius, topZ];
  const tW = [-plateauRadius, 0, topZ];
  const tS = [0, -plateauRadius, topZ];
  const tE = [plateauRadius, 0, topZ];

  let b1: number[];
  let b2: number[];
  let t1: number[];
  let t2: number[];

  if (quadrant === 'NW') {
    b1 = bN;
    b2 = bW;
    t1 = tN;
    t2 = tW;
  } else if (quadrant === 'SW') {
    b1 = bW;
    b2 = bS;
    t1 = tW;
    t2 = tS;
  } else if (quadrant === 'SE') {
    b1 = bS;
    b2 = bE;
    t1 = tS;
    t2 = tE;
  } else {
    b1 = bE;
    b2 = bN;
    t1 = tE;
    t2 = tN;
  }

  // Front slope + back cap triangle so exploded view stays solid from behind
  const triangles: number[] = [
    ...b1, ...b2, ...t2,
    ...b1, ...t2, ...t1,
    ...b2, ...b1, 0, 0, baseZ - 0.02,
  ];

  geo.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Central plateau crown of the 4-sided pyramid (Unidade).
 */
function createPyramidCrownGeometry(
  plateauRadius: number,
  baseZ: number,
  topZ: number,
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();

  const tN = [0, plateauRadius, topZ];
  const tW = [-plateauRadius, 0, topZ];
  const tS = [0, -plateauRadius, topZ];
  const tE = [plateauRadius, 0, topZ];
  const apex = [0, 0, topZ + 0.032];
  const backCenter = [0, 0, baseZ - 0.02];

  const triangles: number[] = [
    ...tN, ...tW, ...apex,
    ...tW, ...tS, ...apex,
    ...tS, ...tE, ...apex,
    ...tE, ...tN, ...apex,
    // Back cap
    ...tW, ...tN, ...backCenter,
    ...tS, ...tW, ...backCenter,
    ...tE, ...tS, ...backCenter,
    ...tN, ...tE, ...backCenter,
  ];

  geo.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geo.computeVertexNormals();
  return geo;
}

function createLetterNGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.8, -0.46);
  shape.lineTo(-0.63, -0.46);
  shape.lineTo(-0.63, 0.14);
  shape.lineTo(-0.28, -0.46);
  shape.lineTo(-0.1, -0.46);
  shape.lineTo(-0.1, 0.46);
  shape.lineTo(-0.27, 0.46);
  shape.lineTo(-0.27, -0.14);
  shape.lineTo(-0.62, 0.46);
  shape.lineTo(-0.8, 0.46);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -0.08);
  geo.computeVertexNormals();
  return geo;
}

function createLetterAGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.08, -0.46);
  shape.lineTo(0.26, -0.46);
  shape.lineTo(0.315, -0.25);
  shape.lineTo(0.605, -0.25);
  shape.lineTo(0.66, -0.46);
  shape.lineTo(0.84, -0.46);
  shape.lineTo(0.55, 0.46);
  shape.lineTo(0.37, 0.46);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0.46, 0.21);
  hole.lineTo(0.555, -0.09);
  hole.lineTo(0.365, -0.09);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -0.08);
  geo.computeVertexNormals();
  return geo;
}

function createMedallionDiscGeometry(radius: number, thickness: number): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius, thickness, 96, 1, false);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createPedestalCradleGeometry(): THREE.LatheGeometry {
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.75, 0.0),
    new THREE.Vector2(1.75, 0.08),
    new THREE.Vector2(1.66, 0.14),
    new THREE.Vector2(1.42, 0.14),
    new THREE.Vector2(1.36, 0.24),
    new THREE.Vector2(0.95, 0.24),
    new THREE.Vector2(0.88, 0.18),
    new THREE.Vector2(0.0, 0.18),
  ];
  const geo = new THREE.LatheGeometry(profile, 72);
  geo.computeVertexNormals();
  if (geo.index && geo.attributes.uv && geo.attributes.normal) {
    geo.computeTangents();
  }
  return geo;
}

export function buildNaLogo3D(materials: NaMaterialSet): NaLogoBuildResult {
  const geometries: THREE.BufferGeometry[] = [];
  const interactiveMeshes: THREE.Mesh[] = [];
  const partGroups: InteractivePartGroup[] = [];

  const rootGroup = new THREE.Group();
  rootGroup.name = 'NaLogoMonument';

  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0, 0.05, 0);
  rootGroup.add(emblemGroup);

  const registerPart = (
    obj: THREE.Object3D,
    meshes: THREE.Mesh[],
    partMats: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>,
    meta: LogoPartMetadata,
  ) => {
    obj.position.z = meta.baseZ;
    obj.userData.meta = meta;
    meshes.forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.partMeta = meta;
      m.layers.enable(1);
      interactiveMeshes.push(m);
    });
    emblemGroup.add(obj);
    partGroups.push({
      object: obj,
      meta,
      materials: partMats,
      currentHighlight: 0,
      currentLiftZ: 0,
    });
  };

  // 1. Engraved Medallion Backing Disc
  const discGeo = createMedallionDiscGeometry(1.93, 0.12);
  geometries.push(discGeo);
  const discMat = materials.createPartMaterial('enamelDisc');
  const discMesh = new THREE.Mesh(discGeo, discMat);
  registerPart(discMesh, [discMesh], [discMat], {
    partId: 'medallion_disc',
    label: 'Disco Base & Inscrição',
    subtitle: 'Boa Vontade · Unidade · Serviço',
    shortMeaning: 'Base gravada com os princípios fundamentais da irmandade.',
    meaning:
      'O disco gravado traz os valores que sustentam a caminhada: boa vontade como base da mudança, unidade para permanecer juntos e serviço para levar a mensagem.',
    baseZ: -0.11,
    explodeOffsetZ: -1.15,
  });

  // 2. Outer Universal Circle Ring + Inner Specular Rim Trim
  const outerRingGroup = new THREE.Group();
  const outerRingGeo = createExtrudedRingGeometry(2.25, 1.9, 0.24, 0.045, 0.04);
  const rimTrimGeo = createExtrudedRingGeometry(1.94, 1.85, 0.14, 0.02, 0.018);
  const studGeo = new THREE.OctahedronGeometry(0.088, 0);
  geometries.push(outerRingGeo, rimTrimGeo, studGeo);

  const outerRingMat = materials.createPartMaterial('outerRing');
  const rimTrimMat = materials.createPartMaterial('rimAccent');

  const outerRingMesh = new THREE.Mesh(outerRingGeo, outerRingMat);
  const rimTrimMesh = new THREE.Mesh(rimTrimGeo, rimTrimMat);
  rimTrimMesh.position.z = 0.08;
  outerRingGroup.add(outerRingMesh, rimTrimMesh);

  const studPositions: Array<[number, number, number]> = [
    [0, 1.9, 0.18],
    [1.9, 0, 0.18],
    [0, -1.9, 0.18],
    [-1.9, 0, 0.18],
  ];
  const outerMeshes: THREE.Mesh[] = [outerRingMesh, rimTrimMesh];
  studPositions.forEach(([sx, sy, sz]) => {
    const stud = new THREE.Mesh(studGeo, rimTrimMat);
    stud.position.set(sx, sy, sz);
    stud.scale.set(1, 1, 0.55);
    outerRingGroup.add(stud);
    outerMeshes.push(stud);
  });

  registerPart(outerRingGroup, outerMeshes, [outerRingMat, rimTrimMat], {
    partId: 'outer_ring',
    label: 'Círculo Universal',
    subtitle: 'Programa Mundial e Inclusivo',
    shortMeaning: 'Representa um programa aberto a todos os adictos que desejam recuperação.',
    meaning:
      'Representa o programa mundial e inclusivo de Narcóticos Anônimos. Como um círculo sem começo nem fim, há espaço para qualquer adicto que deseje parar de usar.',
    baseZ: 0.0,
    explodeOffsetZ: -0.5,
  });

  // 3. Central Pyramid Crown (Unidade)
  const crownGeo = createPyramidCrownGeometry(1.15, -0.06, 0.08);
  geometries.push(crownGeo);
  const crownMat = materials.createPartMaterial('pyramid');
  const crownMesh = new THREE.Mesh(crownGeo, crownMat);
  registerPart(crownMesh, [crownMesh], [crownMat], {
    partId: 'pyramid_crown',
    label: 'Pirâmide · Unidade',
    subtitle: 'Convergência dos Quatro Lados',
    shortMeaning: 'Os quatro pilares convergem para a unidade e a recuperação contínua.',
    meaning:
      'O plano central da pirâmide une os quatro pilares (Eu, Poder Superior, Sociedade e Serviço) em um único propósito comum: manter a unidade e a recuperação.',
    baseZ: 0.01,
    explodeOffsetZ: 0.28,
  });

  // 4–7. Four Individual Pillars of the Diamond & Pyramid (NW, NE, SE, SW)
  const pillarConfigs: Array<{
    quadrant: 'NW' | 'NE' | 'SE' | 'SW';
    partId: string;
    label: string;
    subtitle: string;
    shortMeaning: string;
    meaning: string;
    explodeOffsetZ: number;
  }> = [
    {
      quadrant: 'NW',
      partId: 'pillar_self',
      label: '1º Pilar · Eu',
      subtitle: 'Autoconhecimento e Rendição',
      shortMeaning: 'A recuperação começa na decisão pessoal e na honestidade consigo.',
      meaning:
        'O primeiro lado do losango simboliza o Eu. A jornada começa na aceitação pessoal, na honestidade interior e na disposição diária para viver limpo.',
      explodeOffsetZ: 0.72,
    },
    {
      quadrant: 'NE',
      partId: 'pillar_god',
      label: '2º Pilar · Poder Superior',
      subtitle: 'Deus como cada um O concebe',
      shortMeaning: 'Dimensão espiritual livre de dogmas, conforme cada membro O entende.',
      meaning:
        'O segundo lado representa a conexão com um Poder Superior amoroso e maior do que nós mesmos — sem vínculo religioso, na compreensão individual de cada pessoa.',
      explodeOffsetZ: 0.86,
    },
    {
      quadrant: 'SE',
      partId: 'pillar_society',
      label: '3º Pilar · Sociedade',
      subtitle: 'Reintegração e Convivência',
      shortMeaning: 'Reconstrução dos laços com a família, comunidade e vida social.',
      meaning:
        'O terceiro lado simboliza a Sociedade. Com a recuperação contínua, voltamos a construir relações saudáveis com a família, os amigos e o mundo ao redor.',
      explodeOffsetZ: 0.72,
    },
    {
      quadrant: 'SW',
      partId: 'pillar_service',
      label: '4º Pilar · Serviço',
      subtitle: 'Levar a Mensagem',
      shortMeaning: 'Só mantemos o que recebemos ao ajudar outro adicto que sofre.',
      meaning:
        'O quarto lado representa o Serviço. Apoiar o recém-chegado e servir na irmandade gratuitamente é o que mantém viva a esperança e fortalece a própria sobriedade.',
      explodeOffsetZ: 0.86,
    },
  ];

  for (const cfg of pillarConfigs) {
    const pillarGroup = new THREE.Group();
    const barGeo = createDiamondQuadrantBarGeometry(cfg.quadrant, 1.89, 1.59, 0.2);
    const facetGeo = createPyramidFacetGeometry(cfg.quadrant, 1.62, 1.15, -0.1, 0.04);
    geometries.push(barGeo, facetGeo);

    const barMat = materials.createPartMaterial('diamond');
    const facetMat = materials.createPartMaterial('pyramid');

    const barMesh = new THREE.Mesh(barGeo, barMat);
    const facetMesh = new THREE.Mesh(facetGeo, facetMat);
    pillarGroup.add(facetMesh, barMesh);

    registerPart(pillarGroup, [barMesh, facetMesh], [barMat, facetMat], {
      partId: cfg.partId,
      label: cfg.label,
      subtitle: cfg.subtitle,
      shortMeaning: cfg.shortMeaning,
      meaning: cfg.meaning,
      baseZ: 0.05,
      explodeOffsetZ: cfg.explodeOffsetZ,
    });
  }

  // 8. Sculpted 3D "NA" Monogram
  const monogramGroup = new THREE.Group();
  const letterNGeo = createLetterNGeometry();
  const letterAGeo = createLetterAGeometry();
  geometries.push(letterNGeo, letterAGeo);

  const letterMat = materials.createPartMaterial('letter');
  const letterNMesh = new THREE.Mesh(letterNGeo, letterMat);
  const letterAMesh = new THREE.Mesh(letterAGeo, letterMat);
  monogramGroup.add(letterNMesh, letterAMesh);

  registerPart(monogramGroup, [letterNMesh, letterAMesh], [letterMat], {
    partId: 'na_monogram',
    label: 'Monograma NA',
    subtitle: 'Identidade da Irmandade',
    shortMeaning: 'As iniciais de Narcóticos Anônimos unidas em alto relevo central.',
    meaning:
      'As letras N e A em destaque representam a Irmandade de Narcóticos Anônimos — homens e mulheres que se reúnem regularmente para ajudar uns aos outros a permanecerem limpos.',
    baseZ: 0.16,
    explodeOffsetZ: 1.48,
  });

  // Grounded Architectural Plinth Cradle (sits flush on y = -2.42)
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -2.42, 0);

  const plinthGeo = createPedestalCradleGeometry();
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, materials.plinthMat);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  plinthGroup.add(plinthMesh);

  const plinthCollarGeo = new THREE.TorusGeometry(1.37, 0.022, 16, 72);
  plinthCollarGeo.rotateX(Math.PI / 2);
  geometries.push(plinthCollarGeo);
  const plinthCollar = new THREE.Mesh(plinthCollarGeo, materials.rimAccentSharedMat);
  plinthCollar.position.y = 0.24;
  plinthCollar.castShadow = true;
  plinthGroup.add(plinthCollar);

  const bracketGeo = new THREE.BoxGeometry(0.18, 0.34, 0.44);
  geometries.push(bracketGeo);
  [-0.58, 0.58].forEach((bx) => {
    const bracket = new THREE.Mesh(bracketGeo, materials.plinthMat);
    bracket.position.set(bx, 0.3, 0);
    bracket.rotation.z = bx < 0 ? -0.22 : 0.22;
    bracket.castShadow = true;
    bracket.receiveShadow = true;
    plinthGroup.add(bracket);
  });

  rootGroup.add(plinthGroup);

  return {
    rootGroup,
    emblemGroup,
    plinthGroup,
    interactiveMeshes,
    partGroups,
    dispose() {
      geometries.forEach((g) => g.dispose());
    },
  };
}
