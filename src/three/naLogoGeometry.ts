import * as THREE from 'three';
import type { NaMaterialSet } from './materials';

export interface LogoPartMetadata {
  partId: string;
  label: string;
  meaning: string;
  baseZ: number;
  explodeOffsetZ: number;
}

export interface NaLogoBuildResult {
  rootGroup: THREE.Group;
  emblemGroup: THREE.Group;
  plinthGroup: THREE.Group;
  interactiveMeshes: THREE.Mesh[];
  partGroups: Array<{
    object: THREE.Object3D;
    meta: LogoPartMetadata;
  }>;
  dispose: () => void;
}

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

function createDiamondFrameGeometry(
  outerDiagRadius: number,
  innerDiagRadius: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, outerDiagRadius);
  shape.lineTo(-outerDiagRadius, 0);
  shape.lineTo(0, -outerDiagRadius);
  shape.lineTo(outerDiagRadius, 0);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0, innerDiagRadius);
  hole.lineTo(innerDiagRadius, 0);
  hole.lineTo(0, -innerDiagRadius);
  hole.lineTo(-innerDiagRadius, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.032,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 4-faceted truncated pyramid inside the diamond representing
 * the four sides of the NA Service Symbol: Self, God, Society, Service.
 */
function createFourFacetPyramidGeometry(
  baseRadius: number,
  plateauRadius: number,
  baseZ: number,
  topZ: number,
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();

  // Four outer corners (N, W, S, E) and four inner plateau corners
  const bN = [0, baseRadius, baseZ];
  const bW = [-baseRadius, 0, baseZ];
  const bS = [0, -baseRadius, baseZ];
  const bE = [baseRadius, 0, baseZ];

  const tN = [0, plateauRadius, topZ];
  const tW = [-plateauRadius, 0, topZ];
  const tS = [0, -plateauRadius, topZ];
  const tE = [plateauRadius, 0, topZ];

  const centerFront = [0, 0, topZ + 0.03];
  const centerBack = [0, 0, baseZ - 0.02];

  const triangles: number[] = [
    // Side facet NW (Eu / Self)
    ...bN, ...bW, ...tW,
    ...bN, ...tW, ...tN,
    // Side facet WS (Deus / God)
    ...bW, ...bS, ...tS,
    ...bW, ...tS, ...tW,
    // Side facet SE (Sociedade / Society)
    ...bS, ...bE, ...tE,
    ...bS, ...tE, ...tS,
    // Side facet EN (Serviço / Service)
    ...bE, ...bN, ...tN,
    ...bE, ...tN, ...tE,
    // Front plateau (4 gentle facets meeting at slight center crown)
    ...tN, ...tW, ...centerFront,
    ...tW, ...tS, ...centerFront,
    ...tS, ...tE, ...centerFront,
    ...tE, ...tN, ...centerFront,
    // Back cap so exploded view is solid from behind
    ...bW, ...bN, ...centerBack,
    ...bS, ...bW, ...centerBack,
    ...bE, ...bS, ...centerBack,
    ...bN, ...bE, ...centerBack,
  ];

  geo.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Precision sculpted vector "N" shape positioned on the left inside the diamond.
 */
function createLetterNGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Counter-clockwise crisp geometric "N"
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

/**
 * Precision sculpted vector "A" shape positioned symmetrically on the right.
 */
function createLetterAGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Outer silhouette (counter-clockwise)
  shape.moveTo(0.08, -0.46);
  shape.lineTo(0.26, -0.46);
  shape.lineTo(0.315, -0.25);
  shape.lineTo(0.605, -0.25);
  shape.lineTo(0.66, -0.46);
  shape.lineTo(0.84, -0.46);
  shape.lineTo(0.55, 0.46);
  shape.lineTo(0.37, 0.46);
  shape.closePath();

  // Triangular counter hole (clockwise)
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
  // Rotate so cylinder caps face +Z / -Z
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createPedestalCradleGeometry(): THREE.LatheGeometry {
  // Architectural stepped circular base sitting flush at y = 0 in local space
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
  const partGroups: Array<{ object: THREE.Object3D; meta: LogoPartMetadata }> = [];

  const rootGroup = new THREE.Group();
  rootGroup.name = 'NaLogoMonument';

  // Emblem center at y = 0.05 so bottom of outer ring (R=2.25) rests cleanly
  // into the pedestal cradle seated on floor y = -2.42
  const emblemGroup = new THREE.Group();
  emblemGroup.position.set(0, 0.05, 0);
  rootGroup.add(emblemGroup);

  const registerPart = (
    obj: THREE.Object3D,
    meshes: THREE.Mesh[],
    meta: LogoPartMetadata,
  ) => {
    obj.position.z = meta.baseZ;
    obj.userData.meta = meta;
    meshes.forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.partMeta = meta;
      m.layers.enable(1); // Raycast interactive layer
      interactiveMeshes.push(m);
    });
    emblemGroup.add(obj);
    partGroups.push({ object: obj, meta });
  };

  // 1. Medallion Backing Disc (with engraved radial motto)
  const discGeo = createMedallionDiscGeometry(1.93, 0.12);
  geometries.push(discGeo);
  const discMesh = new THREE.Mesh(discGeo, materials.enamelDiscMat);
  registerPart(discMesh, [discMesh], {
    partId: 'medallion_disc',
    label: 'Disco Base Gravado',
    meaning: 'Base maciça com os princípios de Boa Vontade, Unidade e Serviço gravados em relevo.',
    baseZ: -0.11,
    explodeOffsetZ: -1.15,
  });

  // 2. Outer Universal Circle Ring
  const outerRingGeo = createExtrudedRingGeometry(2.25, 1.9, 0.24, 0.045, 0.04);
  geometries.push(outerRingGeo);
  const outerRingMesh = new THREE.Mesh(outerRingGeo, materials.outerRingMat);
  registerPart(outerRingMesh, [outerRingMesh], {
    partId: 'outer_ring',
    label: 'Círculo Universal',
    meaning: 'Representa o programa mundial e inclusivo de Narcóticos Anônimos, aberto a todos.',
    baseZ: 0.0,
    explodeOffsetZ: -0.5,
  });

  // 3. Inner Specular Rim Trim
  const rimTrimGeo = createExtrudedRingGeometry(1.94, 1.85, 0.14, 0.02, 0.018);
  geometries.push(rimTrimGeo);
  const rimTrimMesh = new THREE.Mesh(rimTrimGeo, materials.rimAccentMat);
  registerPart(rimTrimMesh, [rimTrimMesh], {
    partId: 'rim_trim',
    label: 'Aro de Acabamento Polido',
    meaning: 'Filete interno espelhado que enquadra e une o círculo ao losango central.',
    baseZ: 0.08,
    explodeOffsetZ: 0.05,
  });

  // 4. 4-Faceted Pyramid Core (Self, God, Society, Service)
  const pyramidGeo = createFourFacetPyramidGeometry(1.62, 1.15, -0.06, 0.08);
  geometries.push(pyramidGeo);
  const pyramidMesh = new THREE.Mesh(pyramidGeo, materials.pyramidMat);
  registerPart(pyramidMesh, [pyramidMesh], {
    partId: 'pyramid_core',
    label: 'Pirâmide de Quatro Faces',
    meaning: 'Base simbólica de quatro lados inclinados convergindo para a recuperação.',
    baseZ: 0.01,
    explodeOffsetZ: 0.35,
  });

  // 5. Inscribed Diamond Frame + 4 Cardinal Corner Studs
  const diamondGroup = new THREE.Group();
  const diamondGeo = createDiamondFrameGeometry(1.93, 1.56, 0.2);
  geometries.push(diamondGeo);
  const diamondMesh = new THREE.Mesh(diamondGeo, materials.diamondMat);
  diamondGroup.add(diamondMesh);

  const studGeo = new THREE.OctahedronGeometry(0.085, 0);
  geometries.push(studGeo);
  const studPositions: Array<[number, number, number]> = [
    [0, 1.9, 0.13],
    [1.9, 0, 0.13],
    [0, -1.9, 0.13],
    [-1.9, 0, 0.13],
  ];
  const diamondMeshes: THREE.Mesh[] = [diamondMesh];
  studPositions.forEach(([sx, sy, sz]) => {
    const stud = new THREE.Mesh(studGeo, materials.rimAccentMat);
    stud.position.set(sx, sy, sz);
    stud.scale.set(1, 1, 0.55);
    diamondGroup.add(stud);
    diamondMeshes.push(stud);
  });

  registerPart(diamondGroup, diamondMeshes, {
    partId: 'diamond_frame',
    label: 'Losango dos Quatro Pilares',
    meaning: 'Os quatro lados representam: Eu, Deus (como o concebemos), Sociedade e Serviço.',
    baseZ: 0.05,
    explodeOffsetZ: 0.78,
  });

  // 6. Sculpted 3D "NA" Monogram
  const monogramGroup = new THREE.Group();
  const letterNGeo = createLetterNGeometry();
  const letterAGeo = createLetterAGeometry();
  geometries.push(letterNGeo, letterAGeo);

  const letterNMesh = new THREE.Mesh(letterNGeo, materials.letterMat);
  const letterAMesh = new THREE.Mesh(letterAGeo, materials.letterMat);
  monogramGroup.add(letterNMesh, letterAMesh);

  registerPart(monogramGroup, [letterNMesh, letterAMesh], {
    partId: 'na_monogram',
    label: 'Monograma NA em Alto Relevo',
    meaning: 'As letras iniciais da irmandade de Narcóticos Anônimos esculpidas em destaque frontal.',
    baseZ: 0.16,
    explodeOffsetZ: 1.45,
  });

  // 7. Grounded Architectural Plinth Cradle (sits flush on y = -2.42)
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -2.42, 0);

  const plinthGeo = createPedestalCradleGeometry();
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, materials.plinthMat);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  plinthGroup.add(plinthMesh);

  // Subtle metallic trim ring around plinth collar
  const plinthCollarGeo = new THREE.TorusGeometry(1.37, 0.022, 16, 72);
  plinthCollarGeo.rotateX(Math.PI / 2);
  geometries.push(plinthCollarGeo);
  const plinthCollar = new THREE.Mesh(plinthCollarGeo, materials.rimAccentMat);
  plinthCollar.position.y = 0.24;
  plinthCollar.castShadow = true;
  plinthGroup.add(plinthCollar);

  // Two precision cradle brackets holding the bottom arc of the emblem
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
