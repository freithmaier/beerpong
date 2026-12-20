import { HALF_WIDTH, KNEE, OUTLINE, RIDGE } from "@/lib/room-dimensions";

/**
 * Gespielte Umgebungsverdunklung (Ambient Occlusion) für alle Flächen im Raum, ohne Nachbearbeitung
 * und ohne Kosten pro Bild: Ecken, in denen zwei Flächen zusammenlaufen (Boden und Wand, Wand und
 * Decke), werden aus der Position im Raum heraus abgedunkelt. Das gibt den weichen Kontakt, den
 * einfache Flächen sonst nicht haben.
 */

const f = (n: number) => n.toFixed(3);

const segments = OUTLINE.map(([x, z], i) => {
  const [nx, nz] = OUTLINE[(i + 1) % OUTLINE.length];
  return `vec4(${f(x)}, ${f(z)}, ${f(nx)}, ${f(nz)})`;
});

const GLSL = /* glsl */ `
varying vec3 vRoomPos;

const vec4 ROOM_WALLS[${segments.length}] = vec4[${segments.length}](${segments.join(", ")});

float roomWallDistance(vec2 p, vec4 w) {
  vec2 pa = p - w.xy;
  vec2 ba = w.zw - w.xy;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float roomAO(vec3 p) {
  float wall = 9.0;
  for (int i = 0; i < ${segments.length}; i++) wall = min(wall, roomWallDistance(p.xz, ROOM_WALLS[i]));
  float roof = ${f(KNEE)} + ${f(RIDGE - KNEE)} * (1.0 - min(abs(p.x), ${f(HALF_WIDTH)}) / ${f(HALF_WIDTH)});
  float nearFloor = exp(-max(p.y, 0.0) / 0.45);
  float nearWall = exp(-wall / 0.5);
  float nearRoof = exp(-max(roof - p.y, 0.0) / 0.45);
  float ao = 1.0 - 0.5 * nearFloor * nearWall - 0.38 * nearWall * nearRoof - 0.3 * nearFloor * nearRoof;
  return clamp(ao, 0.35, 1.0);
}
`;

type Shader = { vertexShader: string; fragmentShader: string };

/** Für `onBeforeCompile` eines MeshStandardMaterial. */
export function patchRoomAO(shader: Shader) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vRoomPos;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoomPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${GLSL}`)
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= roomAO(vRoomPos);");
}
