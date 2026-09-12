import * as THREE from "three";

// All dimensions and UV distances in this module are feet. A common texture
// scale keeps the veneer grain the same size on curves, faces, and bevels.
const VENEER_TILE_FEET = 4;

function geometryWriter() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const firstEdge = new THREE.Vector3();
  const secondEdge = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();

  const triangle = (vertices, vertexNormals, vertexUvs) => {
    firstEdge.fromArray(vertices[1]).sub(new THREE.Vector3().fromArray(vertices[0]));
    secondEdge.fromArray(vertices[2]).sub(new THREE.Vector3().fromArray(vertices[0]));
    faceNormal.crossVectors(firstEdge, secondEdge);
    const referenceNormal = new THREE.Vector3().fromArray(vertexNormals[0]);
    const order = faceNormal.dot(referenceNormal) < 0 ? [0, 2, 1] : [0, 1, 2];
    order.forEach((index) => {
      positions.push(...vertices[index]);
      normals.push(...vertexNormals[index]);
      uvs.push(...vertexUvs[index]);
    });
  };

  const quad = (vertices, vertexNormals, vertexUvs) => {
    [[0, 1, 2], [0, 2, 3]].forEach((indices) => triangle(
      indices.map((index) => vertices[index]),
      indices.map((index) => vertexNormals[index]),
      indices.map((index) => vertexUvs[index]),
    ));
  };

  const finish = (name, userData) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    geometry.name = name;
    geometry.userData = { ...userData, veneerTileFeet: VENEER_TILE_FEET };
    return geometry;
  };

  return { triangle, quad, finish };
}

/**
 * A vertically cut hollow cylinder, with its concave interior facing +Z.
 * The rear of the outer curve touches `back`; its two open lips end at
 * `back + radius`. The opening has no diameter wall or solid half-disc cap.
 * Y coordinates are absolute local datums, matching the bookcase carcass.
 * `topSlope` cuts the shell against a ceiling plane rising along +Z.
 * A `topProfile` callback may instead return an absolute top Y for each Z.
 */
export function hollowHalfCylinderGeometry({
  bottom,
  top,
  topAtBack = top,
  topSlope = 0,
  topProfile,
  includeTopRim = true,
  verticalUvOrigin = bottom,
  back = 0,
  radius,
  wallThickness,
  arcSegments = 96,
}) {
  const usesTopProfile = topProfile !== undefined && topProfile !== null;
  if (usesTopProfile && typeof topProfile !== "function") {
    throw new TypeError("A hollow half-cylinder top profile must be a function.");
  }
  if (typeof includeTopRim !== "boolean") {
    throw new TypeError("A hollow half-cylinder includeTopRim option must be boolean.");
  }
  if (![bottom, topSlope, verticalUvOrigin, back, radius, wallThickness].every(Number.isFinite)
    || (!usesTopProfile && !Number.isFinite(topAtBack))
    || (!usesTopProfile && !(topAtBack > bottom))
    || !(radius > wallThickness && wallThickness > 0)) {
    throw new RangeError("A hollow half-cylinder needs positive height and radius greater than wall thickness.");
  }
  if (!Number.isInteger(arcSegments) || arcSegments < 8) {
    throw new RangeError("A hollow half-cylinder needs at least eight integer arc segments.");
  }

  const writer = geometryWriter();
  const innerRadius = radius - wallThickness;
  const centerZ = back + radius;
  const point = (r, theta, y) => [r * Math.cos(theta), y, centerZ - r * Math.sin(theta)];
  const topAtZ = (z) => {
    const profiledTop = usesTopProfile
      ? topProfile(z)
      : topAtBack + (z - back) * topSlope;
    if (!Number.isFinite(profiledTop) || !(profiledTop > bottom)) {
      throw new RangeError("A hollow half-cylinder top profile must return a finite height above the bottom for every generated vertex.");
    }
    return profiledTop;
  };
  const topPoint = (r, theta) => {
    const vertex = point(r, theta, 0);
    vertex[1] = topAtZ(vertex[2]);
    return vertex;
  };
  const topNormalLength = Math.hypot(1, topSlope);
  const topNormal = [0, 1 / topNormalLength, -topSlope / topNormalLength];
  const wallNormal = (theta, inside) => {
    const direction = inside ? -1 : 1;
    return [direction * Math.cos(theta), 0, -direction * Math.sin(theta)];
  };
  const wallUv = (theta, y) => [radius * theta / VENEER_TILE_FEET, (y - verticalUvOrigin) / VENEER_TILE_FEET];
  const planUv = (vertex) => [(vertex[0] + radius) / VENEER_TILE_FEET, (vertex[2] - back) / VENEER_TILE_FEET];

  [false, true].forEach((inside) => {
    const r = inside ? innerRadius : radius;
    for (let segment = 0; segment < arcSegments; segment += 1) {
      const thetaA = Math.PI * segment / arcSegments;
      const thetaB = Math.PI * (segment + 1) / arcSegments;
      const topA = topPoint(r, thetaA);
      const topB = topPoint(r, thetaB);
      writer.quad(
        [point(r, thetaA, bottom), point(r, thetaB, bottom), topB, topA],
        [wallNormal(thetaA, inside), wallNormal(thetaB, inside), wallNormal(thetaB, inside), wallNormal(thetaA, inside)],
        [wallUv(thetaA, bottom), wallUv(thetaB, bottom), wallUv(thetaB, topB[1]), wallUv(thetaA, topA[1])],
      );
    }
  });

  // Slim vertical exposed end grain closes only the shell thickness at each
  // cut edge. The entire space between these lips stays open toward the room.
  [0, Math.PI].forEach((theta) => {
    const outerTop = topPoint(radius, theta);
    const innerTop = topPoint(innerRadius, theta);
    const lipBottomV = (bottom - verticalUvOrigin) / VENEER_TILE_FEET;
    const lipTopV = (outerTop[1] - verticalUvOrigin) / VENEER_TILE_FEET;
    writer.quad(
      [point(radius, theta, bottom), point(innerRadius, theta, bottom), innerTop, outerTop],
      Array.from({ length: 4 }, () => [0, 0, 1]),
      [[0, lipBottomV], [wallThickness / VENEER_TILE_FEET, lipBottomV], [wallThickness / VENEER_TILE_FEET, lipTopV], [0, lipTopV]],
    );
  });

  // Only a narrow half-annular top rim: the half-circle interior remains
  // empty, including above the highest shelf. No bottom rim is necessary
  // where the shell sits on the cabinet top.
  if (includeTopRim) {
    for (let segment = 0; segment < arcSegments; segment += 1) {
      const thetaA = Math.PI * segment / arcSegments;
      const thetaB = Math.PI * (segment + 1) / arcSegments;
      const vertices = [topPoint(radius, thetaA), topPoint(radius, thetaB), topPoint(innerRadius, thetaB), topPoint(innerRadius, thetaA)];
      writer.quad(vertices, Array.from({ length: 4 }, () => topNormal), vertices.map(planUv));
    }
  }

  const resolvedTopAtBack = usesTopProfile ? topAtZ(back) : topAtBack;
  return writer.finish(
    includeTopRim
      ? "Open-front concave hollow half-cylinder with ceiling-cut annular rim"
      : "Open-front concave hollow half-cylinder without top annular rim",
    {
      crossSection: "hollow semicircular shell",
      hollow: true,
      openFront: true,
      openDirection: "+Z",
      concaveInteriorFacesRoom: true,
      diameterClosure: false,
      filledHalfDiscCap: false,
      topRim: includeTopRim
        ? (usesTopProfile ? "profiled half-annulus" : (topSlope === 0 ? "level half-annulus" : "ceiling-plane half-annulus"))
        : "omitted at adjoining surface",
      topRimIncluded: includeTopRim,
      topFollowsSlope: !usesTopProfile && topSlope !== 0,
      topFollowsProfile: usesTopProfile,
      topProfileApplied: usesTopProfile,
      topProfileMetadata: usesTopProfile ? "custom z-to-absolute-y callback; callback not serialized" : null,
      topProfileCallbackSerialized: false,
      topProfileInputUnits: "feet along Z",
      topProfileOutputUnits: "absolute Y in feet",
      topAtBack: resolvedTopAtBack,
      topAtFront: topAtZ(centerZ),
      topSlope,
      bottomCapIncluded: false,
      smoothAnalyticWallNormals: true,
      verticalGrainUVs: true,
      verticalUvOrigin,
      wallVUsesVerticalUvOrigin: true,
      continuousVerticalShell: true,
      radius,
      innerRadius,
      wallThickness,
      back,
      centerZ,
      bottom,
      top: resolvedTopAtBack,
      arcSegments,
    },
  );
}

function slabQuad(writer, vertices, normal, uvAxes, uvOrigin) {
  writer.quad(
    vertices,
    Array.from({ length: 4 }, () => normal),
    vertices.map((vertex) => [
      (vertex[uvAxes[0]] - uvOrigin[uvAxes[0]]) / VENEER_TILE_FEET,
      (vertex[uvAxes[1]] - uvOrigin[uvAxes[1]]) / VENEER_TILE_FEET,
    ]),
  );
}

/**
 * Closed slab with an exact rectangular top footprint, a short vertical
 * perimeter fascia, and a lower footprint inset beneath all four edges.
 * The four planar underside chamfers meet at crisp diagonal corner seams.
 */
export function fourSidedChamferedSlabGeometry({
  width,
  depth,
  height,
  fasciaHeight,
  inset,
  frontInset,
  backInset,
  leftInset,
  rightInset,
  back = 0,
}) {
  const sharedInset = inset ?? frontInset;
  const edgeInsets = {
    front: frontInset ?? sharedInset,
    back: backInset ?? sharedInset,
    left: leftInset ?? sharedInset,
    right: rightInset ?? sharedInset,
  };
  const inputs = [
    width,
    depth,
    height,
    fasciaHeight,
    back,
    ...Object.values(edgeInsets),
  ];
  if (!inputs.every(Number.isFinite)
    || !(height > fasciaHeight && fasciaHeight > 0)
    || !Object.values(edgeInsets).every((value) => value > 0)
    || !(width > edgeInsets.left + edgeInsets.right)
    || !(depth > edgeInsets.front + edgeInsets.back)) {
    throw new RangeError("Four-sided chamfer dimensions must leave a positive lower footprint and fascia.");
  }

  const writer = geometryWriter();
  const halfWidth = width / 2;
  const front = back + depth;
  const bevelTop = height - fasciaHeight;
  const top = {
    bl: [-halfWidth, height, back],
    br: [halfWidth, height, back],
    fr: [halfWidth, height, front],
    fl: [-halfWidth, height, front],
  };
  const fascia = {
    bl: [-halfWidth, bevelTop, back],
    br: [halfWidth, bevelTop, back],
    fr: [halfWidth, bevelTop, front],
    fl: [-halfWidth, bevelTop, front],
  };
  const lower = {
    bl: [-halfWidth + edgeInsets.left, 0, back + edgeInsets.back],
    br: [halfWidth - edgeInsets.right, 0, back + edgeInsets.back],
    fr: [halfWidth - edgeInsets.right, 0, front - edgeInsets.front],
    fl: [-halfWidth + edgeInsets.left, 0, front - edgeInsets.front],
  };

  slabQuad(writer, [top.bl, top.fl, top.fr, top.br], [0, 1, 0], [0, 2], top.bl);

  // Four vertical fascia faces retain every exact top boundary datum.
  slabQuad(writer, [top.bl, top.br, fascia.br, fascia.bl], [0, 0, -1], [0, 1], top.bl);
  slabQuad(writer, [top.br, top.fr, fascia.fr, fascia.br], [1, 0, 0], [2, 1], top.br);
  slabQuad(writer, [top.fr, top.fl, fascia.fl, fascia.fr], [0, 0, 1], [0, 1], top.fl);
  slabQuad(writer, [top.fl, top.bl, fascia.bl, fascia.fl], [-1, 0, 0], [2, 1], top.bl);

  const bevelDrop = bevelTop;
  const frontLength = Math.hypot(bevelDrop, edgeInsets.front);
  const backLength = Math.hypot(bevelDrop, edgeInsets.back);
  const leftLength = Math.hypot(bevelDrop, edgeInsets.left);
  const rightLength = Math.hypot(bevelDrop, edgeInsets.right);
  slabQuad(
    writer,
    [fascia.bl, fascia.br, lower.br, lower.bl],
    [0, -edgeInsets.back / backLength, -bevelDrop / backLength],
    [0, 1],
    fascia.bl,
  );
  slabQuad(
    writer,
    [fascia.br, fascia.fr, lower.fr, lower.br],
    [bevelDrop / rightLength, -edgeInsets.right / rightLength, 0],
    [2, 1],
    fascia.br,
  );
  slabQuad(
    writer,
    [fascia.fr, fascia.fl, lower.fl, lower.fr],
    [0, -edgeInsets.front / frontLength, bevelDrop / frontLength],
    [0, 1],
    fascia.fl,
  );
  slabQuad(
    writer,
    [fascia.fl, fascia.bl, lower.bl, lower.fl],
    [-bevelDrop / leftLength, -edgeInsets.left / leftLength, 0],
    [2, 1],
    fascia.bl,
  );
  slabQuad(writer, [lower.bl, lower.br, lower.fr, lower.fl], [0, -1, 0], [0, 2], lower.bl);

  const geometry = writer.finish("Exact-top slab with four-sided inward underside chamfer", {
    width,
    depth,
    height,
    fasciaHeight,
    back,
    edgeInsets: { ...edgeInsets },
    lowerWidth: width - edgeInsets.left - edgeInsets.right,
    lowerDepth: depth - edgeInsets.front - edgeInsets.back,
    bevelDrop,
    bevelAnglesFromHorizontalDegrees: {
      front: Math.atan2(bevelDrop, edgeInsets.front) * 180 / Math.PI,
      back: Math.atan2(bevelDrop, edgeInsets.back) * 180 / Math.PI,
      left: Math.atan2(bevelDrop, edgeInsets.left) * 180 / Math.PI,
      right: Math.atan2(bevelDrop, edgeInsets.right) * 180 / Math.PI,
    },
    crispTopPlane: true,
    fullTopFootprint: true,
    exactTopBoundaryDatums: true,
    verticalFasciaOnAllFourEdges: true,
    undersideChamferedEdges: ["front", "back", "left", "right"],
    allFourEdgesChamfered: true,
    closedManifold: true,
    localBottom: 0,
    localTop: height,
    physicalScaleUvs: true,
    materialGroups: {
      top: 0,
      fasciaChamfersAndUnderside: 1,
    },
  });
  // Group zero is the six-vertex top plane. The remaining nine quads share
  // the exposed-edge material, allowing the counter to retain its two-finish
  // material array while shelves may still use one material normally.
  geometry.addGroup(0, 6, 0);
  geometry.addGroup(6, geometry.getAttribute("position").count - 6, 1);
  return geometry;
}

/**
 * Display shelf with a dramatic uniform lower-edge retreat on all four
 * sides. The full-size top still meets both adjacent boundaries.
 */
export function beveledDisplayShelfGeometry({
  width,
  depth,
  thickness,
  fasciaHeight,
  frontInset,
  back = 0,
}) {
  const geometry = fourSidedChamferedSlabGeometry({
    width,
    depth,
    height: thickness,
    fasciaHeight,
    inset: frontInset,
    back,
  });
  const bevelDrop = thickness - fasciaHeight;
  geometry.name = "Full-span display shelf with four dramatic diagonal inward underside bevels";
  Object.assign(geometry.userData, {
    thickness,
    frontInset,
    backInset: frontInset,
    leftInset: frontInset,
    rightInset: frontInset,
    bevelAngleDegrees: Math.atan2(bevelDrop, frontInset) * 180 / Math.PI,
    diagonalUnderside: true,
    frontBevelOnly: false,
    squareButtEnds: false,
    chamferedOnAllEdges: true,
    topTouchesAllBoundaries: true,
    fullWidthTopAndBack: true,
    longitudinalPhysicalGrainUVs: true,
  });
  return geometry;
}
