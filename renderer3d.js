(() => {
  "use strict";

  const FLOATS_PER_VERT = 12; // px, py, pz, nx, ny, nz, r, g, b, a, spec, emissive
  const MAX_BATCH_VERTS = 120000;

  function downsamplePts(pts, maxPts) {
    if (!pts || pts.length <= maxPts || maxPts < 4) return pts;
    const out = new Array(maxPts);
    const lastIdx = pts.length - 1;
    for (let i = 0; i < maxPts; i++) {
      const idx = i === maxPts - 1 ? lastIdx : Math.floor((i * lastIdx) / (maxPts - 1));
      out[i] = pts[idx];
    }
    return out;
  }

  function parseColorRgb(str, fallback = [0.2, 0.8, 0.4]) {
    if (!str) return fallback;
    const s = String(str).trim();
    if (s[0] === "#") {
      const hex = s.slice(1);
      const num = parseInt(hex.length === 3 ? hex.replace(/(.)/g, "$1$1") : hex, 16);
      if (!Number.isNaN(num)) {
        return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
      }
    }
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
    }
    return fallback;
  }

  function lerpRgb(c1, c2, t) {
    return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
  }

  function hslRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [r + m, g + m, b + m];
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  const VS_LIT = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec4 aCol;
    attribute vec2 aMat;

    uniform vec3 uCamPos;
    uniform vec2 uCamFwd;
    uniform vec2 uCamRight;
    uniform vec2 uPitchCS;
    uniform vec3 uProj;
    uniform vec2 uDepthAB;

    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec4 vCol;
    varying vec2 vMat;
    varying float vDepth;

    void main() {
      vec2 rel = aPos.xy - uCamPos.xy;
      float lz = dot(rel, uCamFwd);
      float lx = dot(rel, uCamRight);
      float ly = aPos.z - uCamPos.z;

      float viewY = ly * uPitchCS.x + lz * uPitchCS.y;
      float depth = lz * uPitchCS.x - ly * uPitchCS.y;

      vWorldPos = aPos;
      vNorm = aNorm;
      vCol = aCol;
      vMat = aMat;
      vDepth = depth;

      gl_Position = vec4(
        lx * uProj.x,
        viewY * uProj.y + depth * uProj.z,
        depth * uDepthAB.x + uDepthAB.y,
        depth
      );
    }
  `;

  const FS_LIT = `
    precision mediump float;

    uniform vec3 uCamPos;
    uniform vec3 uFogColor;
    uniform vec2 uFogRange;
    uniform float uLightAmbient;

    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec4 vCol;
    varying vec2 vMat;
    varying float vDepth;

    void main() {
      float nLen = length(vNorm);
      vec3 N = nLen > 0.0001 ? vNorm / nLen : vec3(0.0, 0.0, 1.0);
      vec3 vDiff = uCamPos - vWorldPos;
      float vLen = length(vDiff);
      vec3 V = vLen > 0.0001 ? vDiff / vLen : vec3(0.0, 0.0, 1.0);
      vec3 L1 = normalize(vec3(-0.36, -0.44, 0.82));
      vec3 L2 = normalize(vec3(0.45, 0.35, 0.42));

      float ndl1 = max(dot(N, L1), 0.0);
      float wrap1 = max(dot(N, L1) * 0.62 + 0.38, 0.0);
      float ndl2 = max(dot(N, L2), 0.0);

      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), 30.0) * vMat.x;
      float fresnel = pow(1.0 - max(abs(dot(N, V)), 0.0), 2.3) * 0.24;

      float diffuse = uLightAmbient + wrap1 * 0.68 + ndl2 * 0.24 + ndl1 * 0.16;
      vec3 lit = vCol.rgb * mix(diffuse, 1.0, vMat.y) + vec3(spec) + vCol.rgb * fresnel;

      float fogT = clamp((vDepth - uFogRange.x) / max(1.0, uFogRange.y - uFogRange.x), 0.0, 1.0);
      vec3 finalRgb = mix(lit, uFogColor, fogT * fogT * (1.0 - vMat.y * 0.65));

      gl_FragColor = vec4(finalRgb, vCol.a);
    }
  `;

  const VS_SKY = `
    attribute vec2 aPos;
    attribute vec4 aCol;
    varying vec4 vCol;
    void main() {
      vCol = aCol;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  const FS_SKY = `
    precision mediump float;
    varying vec4 vCol;
    void main() {
      gl_FragColor = vCol;
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    return prog;
  }

  class SnakeWebGLRenderer {
    constructor(glCanvas) {
      this.canvas = glCanvas;
      this.ready = false;
      this.gl = null;
      this.vertBuf = new Float32Array(MAX_BATCH_VERTS * FLOATS_PER_VERT);
      this.vertCount = 0;
      this.skyVerts = new Float32Array(256 * 6);
      this._listenersBound = false;
      this.init();
    }

    init() {
      if (!this.canvas) return;
      if (!this._listenersBound) {
        this._listenersBound = true;
        this.canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          this.ready = false;
        });
        this.canvas.addEventListener("webglcontextrestored", () => {
          this.init();
        });
      }
      let gl = null;
      try {
        gl = this.canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" }) ||
             this.canvas.getContext("experimental-webgl", { alpha: false, antialias: true });
      } catch (_) {
        gl = null;
      }
      if (!gl || (gl.isContextLost && gl.isContextLost())) return;

      const litProg = createProgram(gl, VS_LIT, FS_LIT);
      const skyProg = createProgram(gl, VS_SKY, FS_SKY);
      if (!litProg || !skyProg) return;

      this.gl = gl;
      this.litProg = litProg;
      this.skyProg = skyProg;

      this.litLoc = {
        aPos: gl.getAttribLocation(litProg, "aPos"),
        aNorm: gl.getAttribLocation(litProg, "aNorm"),
        aCol: gl.getAttribLocation(litProg, "aCol"),
        aMat: gl.getAttribLocation(litProg, "aMat"),
        uCamPos: gl.getUniformLocation(litProg, "uCamPos"),
        uCamFwd: gl.getUniformLocation(litProg, "uCamFwd"),
        uCamRight: gl.getUniformLocation(litProg, "uCamRight"),
        uPitchCS: gl.getUniformLocation(litProg, "uPitchCS"),
        uProj: gl.getUniformLocation(litProg, "uProj"),
        uDepthAB: gl.getUniformLocation(litProg, "uDepthAB"),
        uFogColor: gl.getUniformLocation(litProg, "uFogColor"),
        uFogRange: gl.getUniformLocation(litProg, "uFogRange"),
        uLightAmbient: gl.getUniformLocation(litProg, "uLightAmbient"),
      };

      this.skyLoc = {
        aPos: gl.getAttribLocation(skyProg, "aPos"),
        aCol: gl.getAttribLocation(skyProg, "aCol"),
      };

      this.vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, this.vertBuf.byteLength, gl.DYNAMIC_DRAW);

      this.skyVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyVbo);
      gl.bufferData(gl.ARRAY_BUFFER, this.skyVerts.byteLength, gl.DYNAMIC_DRAW);

      this.ready = true;
    }

    resetBatch() {
      this.vertCount = 0;
    }

    pushVert(px, py, pz, nx, ny, nz, r, g, b, a, spec, emissive) {
      if (this.vertCount >= MAX_BATCH_VERTS - 6 && this.vertCount % 3 === 0 && this._activeFlush) {
        this._activeFlush();
      }
      if (this.vertCount >= MAX_BATCH_VERTS) return;
      let o = this.vertCount * FLOATS_PER_VERT;
      const buf = this.vertBuf;
      buf[o] = px;
      buf[o + 1] = py;
      buf[o + 2] = pz;
      buf[o + 3] = nx;
      buf[o + 4] = ny;
      buf[o + 5] = nz;
      buf[o + 6] = r;
      buf[o + 7] = g;
      buf[o + 8] = b;
      buf[o + 9] = a;
      buf[o + 10] = spec;
      buf[o + 11] = emissive;
      this.vertCount++;
    }

    pushTriFlat(x0, y0, z0, x1, y1, z1, x2, y2, z2, r, g, b, a = 1, spec = 0.25, emissive = 0) {
      const ux = x1 - x0, uy = y1 - y0, uz = z1 - z0;
      const vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      this.pushVert(x0, y0, z0, nx, ny, nz, r, g, b, a, spec, emissive);
      this.pushVert(x1, y1, z1, nx, ny, nz, r, g, b, a, spec, emissive);
      this.pushVert(x2, y2, z2, nx, ny, nz, r, g, b, a, spec, emissive);
    }

    pushQuadFlat(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, r, g, b, a = 1, spec = 0.25, emissive = 0) {
      this.pushTriFlat(x0, y0, z0, x1, y1, z1, x2, y2, z2, r, g, b, a, spec, emissive);
      this.pushTriFlat(x0, y0, z0, x2, y2, z2, x3, y3, z3, r, g, b, a, spec, emissive);
    }

    pushQuadSmooth(v0, v1, v2, v3, r, g, b, a = 1, spec = 0.35, emissive = 0) {
      this.pushVert(v0[0], v0[1], v0[2], v0[3], v0[4], v0[5], r, g, b, a, spec, emissive);
      this.pushVert(v1[0], v1[1], v1[2], v1[3], v1[4], v1[5], r, g, b, a, spec, emissive);
      this.pushVert(v2[0], v2[1], v2[2], v2[3], v2[4], v2[5], r, g, b, a, spec, emissive);
      this.pushVert(v0[0], v0[1], v0[2], v0[3], v0[4], v0[5], r, g, b, a, spec, emissive);
      this.pushVert(v2[0], v2[1], v2[2], v2[3], v2[4], v2[5], r, g, b, a, spec, emissive);
      this.pushVert(v3[0], v3[1], v3[2], v3[3], v3[4], v3[5], r, g, b, a, spec, emissive);
    }

    pushDiscXY(cx, cy, cz, rx, ry, segs, r, g, b, a, emissive = 0.2) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        this.pushVert(cx, cy, cz, 0, 0, 1, r, g, b, a, 0, emissive);
        this.pushVert(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cz, 0, 0, 1, r, g, b, a * 0.72, 0, emissive);
        this.pushVert(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, cz, 0, 0, 1, r, g, b, a * 0.72, 0, emissive);
      }
    }

    pushRingXY(cx, cy, cz, rIn, rOut, segs, r, g, b, a, emissive = 0.7) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        this.pushQuadFlat(
          cx + c0 * rIn, cy + s0 * rIn, cz,
          cx + c0 * rOut, cy + s0 * rOut, cz,
          cx + c1 * rOut, cy + s1 * rOut, cz,
          cx + c1 * rIn, cy + s1 * rIn, cz,
          r, g, b, a, 0, emissive
        );
      }
    }

    pushSphere(cx, cy, cz, radius, latBands, lonBands, rgb, a = 1, spec = 0.65, emissive = 0.12) {
      for (let lat = 0; lat < latBands; lat++) {
        const t0 = (lat / latBands) * Math.PI;
        const t1 = ((lat + 1) / latBands) * Math.PI;
        const st0 = Math.sin(t0), ct0 = Math.cos(t0);
        const st1 = Math.sin(t1), ct1 = Math.cos(t1);
        for (let lon = 0; lon < lonBands; lon++) {
          const p0 = (lon / lonBands) * Math.PI * 2;
          const p1 = ((lon + 1) / lonBands) * Math.PI * 2;
          const cp0 = Math.cos(p0), sp0 = Math.sin(p0);
          const cp1 = Math.cos(p1), sp1 = Math.sin(p1);

          const n00 = [st0 * cp0, st0 * sp0, ct0];
          const n10 = [st1 * cp0, st1 * sp0, ct1];
          const n11 = [st1 * cp1, st1 * sp1, ct1];
          const n01 = [st0 * cp1, st0 * sp1, ct0];

          const v00 = [cx + radius * n00[0], cy + radius * n00[1], cz + radius * n00[2], n00[0], n00[1], n00[2]];
          const v10 = [cx + radius * n10[0], cy + radius * n10[1], cz + radius * n10[2], n10[0], n10[1], n10[2]];
          const v11 = [cx + radius * n11[0], cy + radius * n11[1], cz + radius * n11[2], n11[0], n11[1], n11[2]];
          const v01 = [cx + radius * n01[0], cy + radius * n01[1], cz + radius * n01[2], n01[0], n01[1], n01[2]];

          if (lat !== 0) {
            this.pushVert(v00[0], v00[1], v00[2], v00[3], v00[4], v00[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
            this.pushVert(v10[0], v10[1], v10[2], v10[3], v10[4], v10[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
            this.pushVert(v01[0], v01[1], v01[2], v01[3], v01[4], v01[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
          }
          if (lat !== latBands - 1) {
            this.pushVert(v01[0], v01[1], v01[2], v01[3], v01[4], v01[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
            this.pushVert(v10[0], v10[1], v10[2], v10[3], v10[4], v10[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
            this.pushVert(v11[0], v11[1], v11[2], v11[3], v11[4], v11[5], rgb[0], rgb[1], rgb[2], a, spec, emissive);
          }
        }
      }
    }

    pushStarCrystal3D(cx, cy, cz, rOuter, rInner, depthThick, rot, rgbTop, rgbBot) {
      const topZ = cz + depthThick * 0.5;
      const botZ = cz - depthThick * 0.5;
      const pts = [];
      for (let k = 0; k < 12; k++) {
        const ang = (k * Math.PI) / 6 + rot;
        const rad = k % 2 === 0 ? rOuter : rInner;
        pts.push([cx + Math.cos(ang) * rad * 0.85, cy + Math.sin(ang) * rad * 0.3, cz + Math.sin(ang) * rad]);
      }
      // Front/back pyramid fans tilted along facing camera-like axis? Actually keep Z-upright star spinning around Z!
      pts.length = 0;
      for (let k = 0; k < 12; k++) {
        const ang = (k * Math.PI) / 6 + rot;
        const rad = k % 2 === 0 ? rOuter : rInner;
        pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, cz]);
      }
      for (let k = 0; k < 12; k++) {
        const p0 = pts[k];
        const p1 = pts[(k + 1) % 12];
        this.pushTriFlat(cx, cy, topZ + depthThick * 0.65, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], rgbTop[0], rgbTop[1], rgbTop[2], 1, 0.8, 0.5);
        this.pushTriFlat(cx, cy, botZ - depthThick * 0.65, p1[0], p1[1], p1[2], p0[0], p0[1], p0[2], rgbBot[0], rgbBot[1], rgbBot[2], 1, 0.5, 0.35);
      }
    }

    pushCylinderSeg(x0, y0, z0, x1, y1, z1, r0, r1, sides, rgb, spec = 0.45, emissive = 0) {
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const len = Math.hypot(dx, dy, dz) || 1;
      const ax = dx / len, ay = dy / len, az = dz / len;
      let ux = -ay, uy = ax, uz = 0;
      let uLen = Math.hypot(ux, uy, uz);
      if (uLen < 0.05) { ux = 1; uy = 0; uz = 0; uLen = 1; }
      ux /= uLen; uy /= uLen; uz /= uLen;
      const vx = ay * uz - az * uy;
      const vy = az * ux - ax * uz;
      const vz = ax * uy - ay * ux;

      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2;
        const a1 = ((i + 1) / sides) * Math.PI * 2;
        const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
        const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
        const n0 = [ux * ca0 + vx * sa0, uy * ca0 + vy * sa0, uz * ca0 + vz * sa0];
        const n1 = [ux * ca1 + vx * sa1, uy * ca1 + vy * sa1, uz * ca1 + vz * sa1];

        const p00 = [x0 + n0[0] * r0, y0 + n0[1] * r0, z0 + n0[2] * r0, n0[0], n0[1], n0[2]];
        const p01 = [x0 + n1[0] * r0, y0 + n1[1] * r0, z0 + n1[2] * r0, n1[0], n1[1], n1[2]];
        const p10 = [x1 + n0[0] * r1, y1 + n0[1] * r1, z1 + n0[2] * r1, n0[0], n0[1], n0[2]];
        const p11 = [x1 + n1[0] * r1, y1 + n1[1] * r1, z1 + n1[2] * r1, n1[0], n1[1], n1[2]];
        this.pushQuadSmooth(p00, p10, p11, p01, rgb[0], rgb[1], rgb[2], 1, spec, emissive);
      }
    }

    pushPrismPyramid(cx, cy, cz, fx, fy, rx, ry, baseLen, baseW, heightZ, tiltFwd, rgbLight, rgbDark, spec = 0.55) {
      const tipX = cx + fx * tiltFwd;
      const tipY = cy + fy * tiltFwd;
      const tipZ = cz + heightZ;

      const fX = cx + fx * baseLen, fY = cy + fy * baseLen;
      const bX = cx - fx * baseLen, bY = cy - fy * baseLen;
      const lX = cx - fx * (baseLen * 0.2) - rx * baseW, lY = cy - fy * (baseLen * 0.2) - ry * baseW;
      const rX = cx - fx * (baseLen * 0.2) + rx * baseW, rY = cy - fy * (baseLen * 0.2) + ry * baseW;

      this.pushTriFlat(fX, fY, cz, tipX, tipY, tipZ, lX, lY, cz, rgbLight[0], rgbLight[1], rgbLight[2], 1, spec, 0.08);
      this.pushTriFlat(fX, fY, cz, rX, rY, cz, tipX, tipY, tipZ, rgbLight[0] * 0.92, rgbLight[1] * 0.92, rgbLight[2] * 0.92, 1, spec, 0.05);
      this.pushTriFlat(bX, bY, cz, lX, lY, cz, tipX, tipY, tipZ, rgbDark[0], rgbDark[1], rgbDark[2], 1, spec * 0.6, 0);
      this.pushTriFlat(bX, bY, cz, tipX, tipY, tipZ, rX, rY, cz, rgbDark[0] * 0.9, rgbDark[1] * 0.9, rgbDark[2] * 0.9, 1, spec * 0.6, 0);
    }

    drawSnake3D(entity, opts) {
      if (!entity || !Array.isArray(entity.pts) || entity.pts.length < 2) return;
      const { camX, camY, maxViewDist, radialSegs, detailDist, now, theme, armorDetail, maxPts } = opts;
      const pts = downsamplePts(entity.pts, maxPts || 110);
      if (!pts || pts.length < 2) return;
      const headPt = pts[0];
      if (!headPt || !Number.isFinite(headPt.x) || !Number.isFinite(headPt.y)) return;

      const shape = entity.shape || "smooth";
      const baseR = entity.radius || 11;
      const isBlack = entity.color === "black";
      const total = pts.length;

      const colHead = parseColorRgb(isBlack ? "#475569" : theme.head);
      const colStart = parseColorRgb(isBlack ? "#334155" : theme.bodyStart);
      const colEnd = parseColorRgb(isBlack ? "#0f172a" : theme.bodyEnd);
      const colStroke = parseColorRgb(theme.stroke);
      const colWhite = [0.96, 0.98, 1.0];
      const colDark = [0.05, 0.07, 0.11];

      // Check proximity before building detailed meshes
      const approxHeadDist = Math.hypot(headPt.x - camX, headPt.y - camY);
      if (!Number.isFinite(approxHeadDist) || approxHeadDist > maxViewDist + total * 12) return;

      // Build spine basis frames
      const rings = [];
      const flatShading = shape === "diamond" || shape === "neon";
      const useSegs = shape === "diamond" ? 6 : shape === "neon" ? 8 : shape === "bone" ? Math.max(6, radialSegs - 2) : radialSegs;
      const bodyMul = shape === "bone" ? 0.52 : shape === "neon" ? 0.94 : 0.98;
      const shininess = shape === "smooth" ? 0.68 : shape === "diamond" ? 0.82 : shape === "neon" ? 0.58 : shape === "dragon" ? 0.42 : 0.28;
      const boostEmissive = entity.boosting ? 0.24 : 0.04;

      for (let i = 0; i < total; i++) {
        const pt = pts[i];
        if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        const d = Math.hypot(pt.x - camX, pt.y - camY);
        if (d > maxViewDist + 90) continue;

        const prev = i > 0 ? pts[i - 1] : pt;
        const next = i < total - 1 ? pts[i + 1] : pt;
        let tx = prev.x - next.x;
        let ty = prev.y - next.y;
        const tLen = Math.hypot(tx, ty);
        if (tLen > 0.01) {
          tx /= tLen;
          ty /= tLen;
        } else {
          const ang = entity.angle || 0;
          tx = Math.cos(ang);
          ty = Math.sin(ang);
        }
        const rx = -ty;
        const ry = tx;

        const prog = i / Math.max(1, total - 1);
        const taper = 1 - prog * 0.48;
        const r = baseR * taper * bodyMul;
        const centerZ = r * 1.02 + 0.5;

        // Slightly tuck i=0 into head socket
        const sx = i === 0 ? pt.x - tx * (baseR * 0.25) : pt.x;
        const sy = i === 0 ? pt.y - ty * (baseR * 0.25) : pt.y;

        const ringVerts = [];
        for (let k = 0; k <= useSegs; k++) {
          const th = (k / useSegs) * Math.PI * 2;
          const sinT = Math.sin(th);
          const cosT = Math.cos(th);
          const wx = sx + rx * r * sinT;
          const wy = sy + ry * r * sinT;
          const wz = Math.max(0.5, centerZ + r * cosT);
          ringVerts.push([wx, wy, wz, rx * sinT, ry * sinT, cosT]);
        }

        const segRgb =
          shape === "bone"
            ? lerpRgb(colHead, colStart, prog)
            : lerpRgb(colStart, colEnd, prog);
        const finalRgb = entity.boosting ? lerpRgb(segRgb, colStroke, 0.3) : segRgb;

        rings.push({ i, dist: d, x: sx, y: sy, z: centerZ, tx, ty, rx, ry, r, prog, taper, verts: ringVerts, rgb: finalRgb });
      }

      if (rings.length < 2) return;

      // Connect rings seamlessly into a 3D cylindrical/prism tube
      for (let idx = 0; idx < rings.length - 1; idx++) {
        const a = rings[idx];
        const b = rings[idx + 1];
        // Skip gap if one chunk exited maxViewDist & re-entered
        if (Math.hypot(a.x - b.x, a.y - b.y) > baseR * 4.8) continue;

        const avgRgb = lerpRgb(a.rgb, b.rgb, 0.5);
        for (let k = 0; k < useSegs; k++) {
          const va0 = a.verts[k];
          const va1 = a.verts[k + 1];
          const vb0 = b.verts[k];
          const vb1 = b.verts[k + 1];

          // Darken underbelly subtly, brighten top ridge
          const thMid = ((k + 0.5) / useSegs) * Math.PI * 2;
          const topBias = Math.cos(thMid);
          let col = avgRgb;
          if (shape === "neon" && a.i % 2 === 0) {
            col = lerpRgb(colDark, avgRgb, 0.32);
          } else if (topBias < -0.25) {
            col = lerpRgb(avgRgb, colDark, Math.min(0.65, (-topBias - 0.25) * 0.72));
          } else if (topBias > 0.45 && shape === "smooth") {
            col = lerpRgb(avgRgb, colHead, (topBias - 0.45) * 0.5);
          }

          if (flatShading) {
            this.pushQuadFlat(
              va0[0], va0[1], va0[2],
              vb0[0], vb0[1], vb0[2],
              vb1[0], vb1[1], vb1[2],
              va1[0], va1[1], va1[2],
              col[0], col[1], col[2], 1, shininess, boostEmissive
            );
          } else {
            this.pushQuadSmooth(va0, vb0, vb1, va1, col[0], col[1], col[2], 1, shininess, boostEmissive);
          }
        }

        // Shape-Specific Real 3D Body Armor / Ribs / Scales / Facets
        if (armorDetail && a.dist < detailDist) {
          if (shape === "dragon" && a.i % 2 === 0 && a.i > 0) {
            // Raised 3D Dragon Dorsal Spine Crest + Side Swept Fins
            const spikeCol = isBlack ? [0.82, 0.86, 0.94] : lerpRgb(colHead, colWhite, 0.42);
            const spikeDark = isBlack ? [0.22, 0.28, 0.38] : colEnd;
            this.pushPrismPyramid(
              a.x, a.y, a.z + a.r * 0.78,
              a.tx, a.ty, a.rx, a.ry,
              a.r * 0.75, a.r * 0.36, a.r * 0.98, -a.r * 0.45,
              spikeCol, spikeDark, 0.6
            );
          } else if (shape === "neon" && a.i % 2 === 0 && a.i > 0) {
            // 3D Swept Steel Shoulder Blades + Raised Metallic Armor Plate + Glowing Reactor Core
            const steelCol = isBlack ? [0.42, 0.48, 0.58] : lerpRgb(colEnd, [0.35, 0.42, 0.52], 0.48);
            const steelDark = [0.06, 0.08, 0.13];
            for (const side of [-1, 1]) {
              const bx = a.x + a.rx * side * a.r * 0.78;
              const by = a.y + a.ry * side * a.r * 0.78;
              this.pushPrismPyramid(
                bx, by, a.z + a.r * 0.15,
                a.tx, a.ty, a.rx * side, a.ry * side,
                a.r * 0.56, a.r * 0.65, a.r * 0.45, -a.r * 0.65,
                steelCol, steelDark, 0.75
              );
            }
            const plateCol = isBlack ? [0.55, 0.62, 0.72] : lerpRgb(colHead, [0.8, 0.85, 0.92], 0.34);
            this.pushPrismPyramid(
              a.x, a.y, a.z + a.r * 0.86,
              a.tx, a.ty, a.rx, a.ry,
              a.r * 0.55, a.r * 0.58, a.r * 0.32, 0,
              plateCol, colDark, 0.72
            );
            const ledCol = a.i % 4 === 0 ? [0.96, 0.25, 0.25] : [0.99, 0.92, 0.48];
            this.pushSphere(a.x, a.y, a.z + a.r * 1.18, a.r * 0.22, 4, 6, ledCol, 1, 0.3, 0.95);
          } else if (shape === "diamond" && a.i % 2 === 1) {
            // Raised 3D Faceted Crystal Gem Prism on Top Spine
            const gemTop = lerpRgb(colHead, colWhite, 0.58);
            const gemSide = lerpRgb(colStart, colDark, 0.22);
            this.pushPrismPyramid(
              a.x, a.y, a.z + a.r * 0.84,
              a.tx, a.ty, a.rx, a.ry,
              a.r * 0.82, a.r * 0.62, a.r * 0.56, 0,
              gemTop, gemSide, 0.9
            );
          } else if (shape === "bone" && a.i % 2 === 1 && a.i > 0) {
            // 3D Ivory Ribcage Arches Wrapping Downward Around Marrow + Vertebra Joint Knot
            const ivory = [0.92, 0.95, 0.98];
            const ivoryShadow = [0.56, 0.62, 0.7];
            const rawR = baseR * a.taper;
            const ribThick = Math.max(1.5, rawR * 0.16);
            this.pushSphere(a.x, a.y, a.z + a.r * 0.78, rawR * 0.36, 4, 6, ivory, 1, 0.35, 0.05);

            for (const side of [-1, 1]) {
              const p0x = a.x + a.rx * side * rawR * 0.25;
              const p0y = a.y + a.ry * side * rawR * 0.25;
              const p0z = a.z + rawR * 0.55;

              const p1x = a.x + a.rx * side * rawR * 0.88 - a.tx * rawR * 0.22;
              const p1y = a.y + a.ry * side * rawR * 0.88 - a.ty * rawR * 0.22;
              const p1z = a.z + rawR * 0.28;

              const p2x = a.x + a.rx * side * rawR * 1.05 - a.tx * rawR * 0.55;
              const p2y = a.y + a.ry * side * rawR * 1.05 - a.ty * rawR * 0.55;
              const p2z = Math.max(1.2, a.z - rawR * 0.36);

              this.pushCylinderSeg(p0x, p0y, p0z, p1x, p1y, p1z, ribThick * 1.05, ribThick * 0.92, 5, ivory, 0.3, 0.04);
              this.pushCylinderSeg(p1x, p1y, p1z, p2x, p2y, p2z, ribThick * 0.92, ribThick * 0.6, 5, ivoryShadow, 0.2, 0);
            }
          }
        }
      }

      // Tail round cap
      const tail = rings[rings.length - 1];
      if (tail) {
        this.pushSphere(tail.x, tail.y, tail.z, tail.r * 0.96, 4, 6, tail.rgb, 1, shininess, boostEmissive);
      }

      // Sculpted 3D Volumetric Snake Head
      if (approxHeadDist <= maxViewDist + 40) {
        const ang = entity.angle || 0;
        const hx = Math.cos(ang), hy = Math.sin(ang);
        const rx = -hy, ry = hx;
        const hLen = baseR * 2.45;

        // Lofted 3D cranium slices from back (-0.36) to nose tip (+1.0)
        const slices = [
          { u: -0.34, rw: 0.92 * bodyMul, rh: 0.94 * bodyMul, cz: 1.0, col: colStart },
          { u: -0.02, rw: 1.38, rh: 1.18, cz: 1.12, col: lerpRgb(colHead, colStart, 0.45) },
          { u: 0.3, rw: 1.24, rh: 1.16, cz: 1.16, col: colHead },
          { u: 0.64, rw: 0.88, rh: 0.88, cz: 1.04, col: colHead },
          { u: 0.92, rw: 0.46, rh: 0.5, cz: 0.92, col: lerpRgb(colHead, colWhite, 0.18) },
          { u: 1.04, rw: 0.08, rh: 0.08, cz: 0.86, col: colHead },
        ];

        const headSegs = shape === "diamond" ? 6 : shape === "neon" ? 8 : Math.max(8, useSegs);
        const headRings = slices.map((sl) => {
          const cx = headPt.x + hx * sl.u * hLen;
          const cy = headPt.y + hy * sl.u * hLen;
          const cz = baseR * sl.cz + 0.5;
          const rxW = baseR * sl.rw;
          const rzH = baseR * sl.rh;
          let ringCol = sl.col;
          if (shape === "bone") {
            ringCol = lerpRgb([0.93, 0.96, 0.99], colHead, 0.16);
          } else if (isBlack) {
            ringCol = lerpRgb([0.24, 0.3, 0.4], [0.06, 0.09, 0.14], Math.max(0, 0.35 - sl.u * 0.2));
          }
          const rv = [];
          for (let k = 0; k <= headSegs; k++) {
            const th = (k / headSegs) * Math.PI * 2;
            const sinT = Math.sin(th);
            const cosT = Math.cos(th);
            const px = cx + rx * rxW * sinT;
            const py = cy + ry * rxW * sinT;
            const pz = Math.max(0.8, cz + rzH * cosT);
            rv.push([px, py, pz, rx * sinT, ry * sinT, cosT]);
          }
          return { verts: rv, col: ringCol };
        });

        for (let sIdx = 0; sIdx < headRings.length - 1; sIdx++) {
          const ha = headRings[sIdx];
          const hb = headRings[sIdx + 1];
          const segCol = lerpRgb(ha.col, hb.col, 0.5);
          for (let k = 0; k < headSegs; k++) {
            const thMid = ((k + 0.5) / headSegs) * Math.PI * 2;
            const topBias = Math.cos(thMid);
            let fCol = segCol;
            if (topBias < -0.25) {
              fCol = lerpRgb(segCol, colDark, Math.min(0.65, (-topBias - 0.25) * 0.72));
            } else if (topBias > 0.5) {
              fCol = lerpRgb(segCol, colWhite, shape === "bone" ? 0.28 : 0.2);
            }
            if (flatShading) {
              this.pushQuadFlat(
                ha.verts[k][0], ha.verts[k][1], ha.verts[k][2],
                hb.verts[k][0], hb.verts[k][1], hb.verts[k][2],
                hb.verts[k + 1][0], hb.verts[k + 1][1], hb.verts[k + 1][2],
                ha.verts[k + 1][0], ha.verts[k + 1][1], ha.verts[k + 1][2],
                fCol[0], fCol[1], fCol[2], 1, shininess, boostEmissive
              );
            } else {
              this.pushQuadSmooth(ha.verts[k], hb.verts[k], hb.verts[k + 1], ha.verts[k + 1], fCol[0], fCol[1], fCol[2], 1, shininess, boostEmissive);
            }
          }
        }

        // Back cap & snout cap
        const neckRing = headRings[0];
        const neckCx = headPt.x + hx * slices[0].u * hLen;
        const neckCy = headPt.y + hy * slices[0].u * hLen;
        const neckCz = baseR * slices[0].cz + 0.5;
        for (let k = 0; k < headSegs; k++) {
          this.pushTriFlat(
            neckCx, neckCy, neckCz,
            neckRing.verts[k + 1][0], neckRing.verts[k + 1][1], neckRing.verts[k + 1][2],
            neckRing.verts[k][0], neckRing.verts[k][1], neckRing.verts[k][2],
            colEnd[0], colEnd[1], colEnd[2], 1, 0.2, 0
          );
        }

        // 3D Eyes & Shape Head Sculpting
        const eyeLat = armorDetail ? 5 : 4;
        const eyeLon = armorDetail ? 8 : 6;
        for (const side of [-1, 1]) {
          const ex = headPt.x + hx * (0.28 * hLen) + rx * (side * baseR * 0.92);
          const ey = headPt.y + hy * (0.28 * hLen) + ry * (side * baseR * 0.92);
          const ez = baseR * 1.72;
          const er = baseR * 0.34;

          if (shape === "neon") {
            // Sleek angular red robotic eye sensor
            this.pushSphere(ex, ey, ez, er * 0.92, 4, 6, [0.95, 0.22, 0.22], 1, 0.4, 0.92);
          } else if (shape === "bone") {
            // Recessed dark eye socket + glowing iris
            this.pushSphere(ex, ey, ez, er * 1.15, 4, 6, colDark, 1, 0.1, 0);
            const iris = isBlack ? [0.49, 0.83, 0.99] : colHead;
            this.pushSphere(ex + hx * er * 0.55, ey + hy * er * 0.55, ez + er * 0.1, er * 0.48, 4, 6, iris, 1, 0.4, 0.9);
          } else {
            // Plump 3D glossy sclera + pupil
            this.pushSphere(ex, ey, ez, er, eyeLat, eyeLon, colWhite, 1, 0.8, 0.2);
            const pupCol = shape === "dragon" ? [0.92, 0.35, 0.05] : [0.04, 0.06, 0.1];
            this.pushSphere(
              ex + hx * er * 0.56 + rx * side * er * 0.22,
              ey + hy * er * 0.56 + ry * side * er * 0.22,
              ez + er * 0.12,
              er * 0.52,
              3, 6, pupCol, 1, 0.6, 0
            );
          }
        }

        // Per-shape 3D Head Horns / Mandibles / Fangs / Crown Crest
        if (shape === "dragon") {
          const hornLight = isBlack ? [0.85, 0.89, 0.96] : lerpRgb(colHead, colWhite, 0.48);
          for (const side of [-1, 1]) {
            const hbx = headPt.x - hx * baseR * 0.15 + rx * side * baseR * 0.86;
            const hby = headPt.y - hy * baseR * 0.15 + ry * side * baseR * 0.86;
            const hbz = baseR * 1.78;
            const htx = headPt.x - hx * baseR * 1.55 + rx * side * baseR * 1.58;
            const hty = headPt.y - hy * baseR * 1.55 + ry * side * baseR * 1.58;
            const htz = baseR * 2.85;
            this.pushCylinderSeg(hbx, hby, hbz, htx, hty, htz, baseR * 0.28, baseR * 0.05, 5, hornLight, 0.6, 0.1);
          }
        } else if (shape === "neon") {
          const steel = [0.65, 0.72, 0.8];
          for (const side of [-1, 1]) {
            const mbx = headPt.x + hx * (0.58 * hLen) + rx * side * baseR * 0.72;
            const mby = headPt.y + hy * (0.58 * hLen) + ry * side * baseR * 0.72;
            const mtx = headPt.x + hx * (1.26 * hLen) + rx * side * baseR * 0.42;
            const mty = headPt.y + hy * (1.26 * hLen) + ry * side * baseR * 0.42;
            this.pushCylinderSeg(mbx, mby, baseR * 0.92, mtx, mty, baseR * 0.86, baseR * 0.22, baseR * 0.06, 5, steel, 0.75, 0.05);
          }
        } else if (shape === "bone") {
          const ivory = [0.96, 0.98, 1.0];
          for (const side of [-1, 1]) {
            const fbx = headPt.x + hx * (0.76 * hLen) + rx * side * baseR * 0.5;
            const fby = headPt.y + hy * (0.76 * hLen) + ry * side * baseR * 0.5;
            const ftx = headPt.x + hx * (1.24 * hLen) + rx * side * baseR * 0.26;
            const fty = headPt.y + hy * (1.24 * hLen) + ry * side * baseR * 0.26;
            this.pushCylinderSeg(fbx, fby, baseR * 0.82, ftx, fty, baseR * 0.65, baseR * 0.18, baseR * 0.03, 5, ivory, 0.45, 0.05);
          }
        } else if (shape === "diamond") {
          this.pushPrismPyramid(
            headPt.x + hx * (0.18 * hLen),
            headPt.y + hy * (0.18 * hLen),
            baseR * 1.98,
            hx, hy, rx, ry,
            baseR * 0.9, baseR * 0.62, baseR * 0.58, -baseR * 0.1,
            colWhite, colHead, 0.95
          );
        }

        // Animated 3D Forked Tongue
        const phase = (now % 1100) / 1100;
        if (phase < 0.72 && approxHeadDist < detailDist * 1.25) {
          const ext = phase < 0.2 ? phase / 0.2 : phase > 0.52 ? Math.max(0, 1 - (phase - 0.52) / 0.2) : 1;
          const wig = Math.sin(now * 0.032) * baseR * 0.22 * ext;
          const tCol = entity.color === "red" ? [0.99, 0.64, 0.69] : [0.96, 0.25, 0.37];
          const sx = headPt.x + hx * (0.94 * hLen);
          const sy = headPt.y + hy * (0.94 * hLen);
          const mx = headPt.x + hx * ((0.94 + 0.34 * ext) * hLen) + rx * wig;
          const my = headPt.y + hy * ((0.94 + 0.34 * ext) * hLen) + ry * wig;
          const zT = baseR * 0.85;
          this.pushCylinderSeg(sx, sy, zT, mx, my, zT, baseR * 0.1, baseR * 0.07, 4, tCol, 0.2, 0.3);
          if (ext > 0.25) {
            for (const fSide of [-1, 1]) {
              const fx = mx + hx * (baseR * 0.4 * ext) + rx * fSide * baseR * 0.28 * ext;
              const fy = my + hy * (baseR * 0.4 * ext) + ry * fSide * baseR * 0.28 * ext;
              this.pushCylinderSeg(mx, my, zT, fx, fy, zT, baseR * 0.06, baseR * 0.03, 4, tCol, 0.2, 0.3);
            }
          }
        }
      }
    }

    drawSnakeShadow(entity, camX, camY, maxViewDist, isLight) {
      if (!entity || !Array.isArray(entity.pts) || entity.pts.length < 2) return;
      const pts = entity.pts;
      const baseR = (entity.radius || 11) * (entity.shape === "bone" ? 0.62 : 0.96);
      const col = isLight ? [0.06, 0.09, 0.16] : [0.0, 0.0, 0.0];
      const alpha = isLight ? 0.24 : 0.42;
      const total = pts.length;
      const shPts = [];
      for (let i = 0; i < total; i++) {
        const pt = pts[i];
        if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        if (Math.hypot(pt.x - camX, pt.y - camY) > maxViewDist) continue;
        const prev = i > 0 ? pts[i - 1] : pt;
        const next = i < total - 1 ? pts[i + 1] : pt;
        let tx = prev.x - next.x, ty = prev.y - next.y;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l; ty /= l;
        const rx = -ty, ry = tx;
        const r = baseR * (1 - (i / Math.max(1, total - 1)) * 0.48);
        shPts.push({ x: pt.x + 4, y: pt.y + 5, rx, ry, r });
      }
      for (let i = 0; i < shPts.length - 1; i++) {
        const a = shPts[i], b = shPts[i + 1];
        if (Math.hypot(a.x - b.x, a.y - b.y) > baseR * 5) continue;
        this.pushQuadFlat(
          a.x - a.rx * a.r, a.y - a.ry * a.r, 0.35,
          b.x - b.rx * b.r, b.y - b.ry * b.r, 0.35,
          b.x + b.rx * b.r, b.y + b.ry * b.r, 0.35,
          a.x + a.rx * a.r, a.y + a.ry * a.r, 0.35,
          col[0], col[1], col[2], alpha, 0, 1
        );
      }
    }

    renderScene(scene) {
      if (!this.ready || !this.gl || !scene) return;
      const gl = this.gl;
      if (gl.isContextLost && gl.isContextLost()) {
        this.ready = false;
        return;
      }
      const {
        width, height, camX, camY, camH, yaw, pitch, focal, screenCenterYFrac,
        arena, sky, arenaKey, worldRadius, now, quality,
        orbs, doubleXpEnabled, bombs, bombsEnabled, auraTrail, auraEnabled, auraColors, snakeThemes,
        orbPalette, particles, snakes,
      } = scene;
      if (!width || !height || width < 1 || height < 1 || !Number.isFinite(camX) || !Number.isFinite(camY) || !Number.isFinite(camH) || !Number.isFinite(yaw)) {
        return;
      }

      if (this.canvas.width !== width || this.canvas.height !== height) {
        this.canvas.width = width;
        this.canvas.height = height;
      }
      gl.viewport(0, 0, width, height);

      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const fx = Math.cos(yaw), fy = Math.sin(yaw);
      const rx = -fy, ry = fx;
      const horizonY = height * screenCenterYFrac - Math.tan(pitch) * focal;
      const horizonNdcY = 1.0 - 2.0 * (horizonY / height);

      const skyTop = parseColorRgb(sky.top);
      const skyMid = parseColorRgb(sky.mid);
      const skyHor = parseColorRgb(sky.hor);
      const bgCol = parseColorRgb(arena.bg);
      const gridCol = parseColorRgb(arena.grid);
      const fogCol = skyHor;
      gl.clearColor(fogCol[0], fogCol[1], fogCol[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Sky Dome Background + Horizon + Stars/Inferno Embers (Screen Space Pass)
      let sv = 0;
      const pushSkyVert = (x, y, c) => {
        const b = this.skyVerts;
        b[sv++] = x; b[sv++] = y; b[sv++] = c[0]; b[sv++] = c[1]; b[sv++] = c[2]; b[sv++] = 1;
      };
      const pushSkyQuad = (y0, y1, c0, c1) => {
        pushSkyVert(-1, y0, c0); pushSkyVert(1, y0, c0); pushSkyVert(1, y1, c1);
        pushSkyVert(-1, y0, c0); pushSkyVert(1, y1, c1); pushSkyVert(-1, y1, c1);
      };

      const midSkyY = horizonNdcY + (1.0 - horizonNdcY) * 0.42;
      pushSkyQuad(horizonNdcY, midSkyY, skyHor, skyMid);
      pushSkyQuad(midSkyY, 1.0, skyMid, skyTop);
      pushSkyQuad(-1.0, horizonNdcY, bgCol, skyHor);

      if (sky.stars) {
        const starCount = Math.min(34, quality.povStarCount || 24);
        const isInferno = arenaKey === "inferno";
        const spanY = Math.max(0.08, 1.0 - horizonNdcY - 0.04);
        for (let i = 0; i < starCount; i++) {
          const sx = (((i * 1.37 - yaw) / (Math.PI * 2)) * 3.2 % 2 + 2) % 2 - 1;
          const drift = isInferno ? (now * 0.00018 + i * 0.13) : 0;
          const sy = horizonNdcY + 0.03 + (((i * 0.19 + drift) % spanY + spanY) % spanY);
          const tw = 0.35 + 0.55 * Math.sin(now * 0.003 + i * 1.7);
          const sc = isInferno
            ? (i % 3 === 0 ? [0.99 * tw, 0.88 * tw, 0.28 * tw] : [0.98 * tw, 0.45 * tw, 0.09 * tw])
            : [0.88 * tw, 0.92 * tw, 0.98 * tw];
          const sz = (i % 4 === 0 ? 4.5 : 2.8) / width;
          const syz = (i % 4 === 0 ? 4.5 : 2.8) / height;
          pushSkyVert(sx - sz, sy - syz, sc); pushSkyVert(sx + sz, sy - syz, sc); pushSkyVert(sx + sz, sy + syz, sc);
          pushSkyVert(sx - sz, sy - syz, sc); pushSkyVert(sx + sz, sy + syz, sc); pushSkyVert(sx - sz, sy + syz, sc);
        }
      }

      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(this.skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.skyVerts.subarray(0, sv));
      gl.enableVertexAttribArray(this.skyLoc.aPos);
      gl.enableVertexAttribArray(this.skyLoc.aCol);
      gl.vertexAttribPointer(this.skyLoc.aPos, 2, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(this.skyLoc.aCol, 4, gl.FLOAT, false, 24, 8);
      gl.drawArrays(gl.TRIANGLES, 0, sv / 6);
      gl.disableVertexAttribArray(this.skyLoc.aPos);
      gl.disableVertexAttribArray(this.skyLoc.aCol);

      // Helper to flush current lit batch
      const flushBatch = () => {
        if (this.vertCount === 0) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vertBuf.subarray(0, this.vertCount * FLOATS_PER_VERT));
        const stride = FLOATS_PER_VERT * 4;
        gl.enableVertexAttribArray(this.litLoc.aPos);
        gl.enableVertexAttribArray(this.litLoc.aNorm);
        gl.enableVertexAttribArray(this.litLoc.aCol);
        gl.enableVertexAttribArray(this.litLoc.aMat);
        gl.vertexAttribPointer(this.litLoc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(this.litLoc.aNorm, 3, gl.FLOAT, false, stride, 12);
        gl.vertexAttribPointer(this.litLoc.aCol, 4, gl.FLOAT, false, stride, 24);
        gl.vertexAttribPointer(this.litLoc.aMat, 2, gl.FLOAT, false, stride, 40);
        gl.drawArrays(gl.TRIANGLES, 0, this.vertCount);
        gl.disableVertexAttribArray(this.litLoc.aPos);
        gl.disableVertexAttribArray(this.litLoc.aNorm);
        gl.disableVertexAttribArray(this.litLoc.aCol);
        gl.disableVertexAttribArray(this.litLoc.aMat);
        this.vertCount = 0;
      };
      this._activeFlush = flushBatch;

      const nearZ = 8.0, farZ = 3400.0;
      const depthA = (farZ + nearZ) / (farZ - nearZ);
      const depthB = (-2.0 * farZ * nearZ) / (farZ - nearZ);

      gl.useProgram(this.litProg);
      gl.uniform3f(this.litLoc.uCamPos, camX, camY, camH);
      gl.uniform2f(this.litLoc.uCamFwd, fx, fy);
      gl.uniform2f(this.litLoc.uCamRight, rx, ry);
      gl.uniform2f(this.litLoc.uPitchCS, cp, sp);
      gl.uniform3f(this.litLoc.uProj, (2.0 * focal) / width, (2.0 * focal) / height, 1.0 - 2.0 * screenCenterYFrac);
      gl.uniform2f(this.litLoc.uDepthAB, depthA, depthB);
      gl.uniform3f(this.litLoc.uFogColor, fogCol[0], fogCol[1], fogCol[2]);
      gl.uniform2f(this.litLoc.uFogRange, quality.povViewDist * 0.56, quality.povViewDist * 1.18);
      gl.uniform1f(this.litLoc.uLightAmbient, arena.isLight ? 0.56 : 0.34);

      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);

      // 2. Arena Circular Floor + Grid Mesh (Opaque floor base)
      this.resetBatch();
      const floorSegs = 48;
      for (let i = 0; i < floorSegs; i++) {
        const a0 = (i / floorSegs) * Math.PI * 2;
        const a1 = ((i + 1) / floorSegs) * Math.PI * 2;
        this.pushTriFlat(
          0, 0, 0,
          Math.cos(a0) * worldRadius, Math.sin(a0) * worldRadius, 0,
          Math.cos(a1) * worldRadius, Math.sin(a1) * worldRadius, 0,
          bgCol[0], bgCol[1], bgCol[2], 1, 0, 1
        );
      }

      // 3D Grid strips cleanly resting at wz = 0.15
      const gStep = Math.max(40, quality.povGridStep || 105);
      const gRange = Math.max(200, Math.min(2400, quality.povGridRange || 1050));
      const gxS = Math.floor((camX - gRange) / gStep) * gStep;
      const gxE = camX + gRange;
      const gyS = Math.floor((camY - gRange) / gStep) * gStep;
      const gyE = camY + gRange;
      const lw = 1.6;
      const gridAlphaCol = lerpRgb(bgCol, gridCol, arena.isLight ? 0.14 : 0.22);

      for (let x = gxS; x <= gxE; x += gStep) {
        if (Math.abs(x) >= worldRadius) continue;
        const maxY = Math.sqrt(worldRadius * worldRadius - x * x);
        const y0 = Math.max(-maxY, gyS);
        const y1 = Math.min(maxY, gyE);
        if (y1 > y0) {
          this.pushQuadFlat(x - lw, y0, 0.15, x + lw, y0, 0.15, x + lw, y1, 0.15, x - lw, y1, 0.15, gridAlphaCol[0], gridAlphaCol[1], gridAlphaCol[2], 1, 0, 1);
        }
      }
      for (let y = gyS; y <= gyE; y += gStep) {
        if (Math.abs(y) >= worldRadius) continue;
        const maxX = Math.sqrt(worldRadius * worldRadius - y * y);
        const x0 = Math.max(-maxX, gxS);
        const x1 = Math.min(maxX, gxE);
        if (x1 > x0) {
          this.pushQuadFlat(x0, y - lw, 0.15, x1, y - lw, 0.15, x1, y + lw, 0.15, x0, y + lw, 0.15, gridAlphaCol[0], gridAlphaCol[1], gridAlphaCol[2], 1, 0, 1);
        }
      }

      gl.depthMask(true);
      flushBatch();

      // 3. Translucent Ground Effects (Snake shadows, Aura pools, Bomb hazard rings)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      const maxViewDist = quality.povViewDist || 1100;
      for (const s of snakes) {
        this.drawSnakeShadow(s, camX, camY, maxViewDist, arena.isLight);
      }

      if (auraEnabled && auraTrail.length > 0) {
        for (let i = auraTrail.length - 1; i >= 0; i--) {
          const t = auraTrail[i];
          const age = now - t.createdAt;
          if (age >= t.duration) {
            auraTrail.splice(i, 1);
            continue;
          }
          if (Math.hypot(t.x - camX, t.y - camY) > maxViewDist) continue;
          const life = 1 - age / t.duration;
          const auraChoice = t.auraColorKey || "auto";
          let ac;
          if (auraChoice === "rainbow") {
            ac = hslRgb((t.createdAt * 0.16 + t.seed * 45) % 360, 0.92, 0.58);
          } else if (auraChoice !== "auto" && auraColors[auraChoice]) {
            ac = parseColorRgb(auraColors[auraChoice]);
          } else if (t.boosted) {
            ac = [0.22, 0.74, 0.97];
          } else {
            const th = snakeThemes[t.colorKey] || snakeThemes.green;
            ac = parseColorRgb(t.colorKey === "black" ? "#94a3b8" : th.bodyStart);
          }
          const ar = 18 + (1 - life) * 11;
          this.pushDiscXY(t.x, t.y, 0.7, ar, ar, 10, ac[0], ac[1], ac[2], (arena.isLight ? 0.36 : 0.48) * life * life, 0.9);
        }
      }

      if (bombsEnabled) {
        for (const b of bombs) {
          if (Math.hypot(b.x - camX, b.y - camY) > maxViewDist) continue;
          this.pushRingXY(b.x, b.y, 0.85, 16, 20, 14, 0.98, 0.45, 0.09, 0.55, 0.85);
        }
      }

      flushBatch();

      // 4. Opaque 3D Entities (All 3D Snakes + Orbs + 2x Stars + Bombs + Particles)
      gl.disable(gl.BLEND);
      gl.depthMask(true);

      const radialSegs = quality.label === "Low" ? 8 : quality.label === "Medium" ? 10 : 12;
      const orbLat = quality.label === "Low" ? 3 : quality.label === "Medium" ? 4 : 6;
      const orbLon = quality.label === "Low" ? 6 : quality.label === "Medium" ? 8 : 10;
      const detailDist = quality.povArmorDetailMaxDist || 680;
      const armorDetail = true;

      // Snakes
      for (const s of snakes) {
        this.drawSnake3D(s, {
          camX, camY, maxViewDist, radialSegs, detailDist, now,
          theme: snakeThemes[s.color] || snakeThemes.green,
          armorDetail,
          maxPts: quality.maxRenderPoints || 95,
        });
      }

      // Orbs & 2x XP Crystal Stars
      for (const orb of orbs) {
        if (!orb || !Number.isFinite(orb.x) || !Number.isFinite(orb.y)) continue;
        if (orb.v === "xp" && !doubleXpEnabled) continue;
        if (Math.hypot(orb.x - camX, orb.y - camY) > maxViewDist) continue;
        if (orb.v === "xp") {
          const elev = 22 + Math.sin(now * 0.005 + orb.x) * 4;
          this.pushStarCrystal3D(orb.x, orb.y, elev, 13.5, 7.2, 6.5, now * 0.002, [0.49, 0.83, 0.99], [0.11, 0.31, 0.85]);
        } else {
          const elev = 12 + Math.sin(now * 0.006 + orb.x * 0.04) * 3;
          const r = orb.v === 2 ? 9.5 : 5.8;
          const col = parseColorRgb(orbPalette[(orb.c || 0) % orbPalette.length]);
          this.pushSphere(orb.x, orb.y, elev, r, orbLat, orbLon, col, 1, 0.85, 0.35);
        }
      }

      // Bombs
      if (bombsEnabled) {
        for (let idx = 0; idx < bombs.length; idx++) {
          const bm = bombs[idx];
          if (!bm || !Number.isFinite(bm.x) || !Number.isFinite(bm.y)) continue;
          if (Math.hypot(bm.x - camX, bm.y - camY) > maxViewDist) continue;
          this.pushSphere(bm.x, bm.y, 15, 13.5, orbLat + 1, orbLon + 2, [0.14, 0.14, 0.17], 1, 0.72, 0.02);
          this.pushCylinderSeg(bm.x, bm.y, 27, bm.x + 5, bm.y, 33, 2.1, 1.3, 5, [0.55, 0.58, 0.65], 0.4, 0.05);
          const sparkCol = Math.sin(now * 0.02 + idx) > 0 ? [0.99, 0.94, 0.54] : [0.98, 0.45, 0.09];
          this.pushSphere(bm.x + 5.5, bm.y, 34, 3.6, 3, 6, sparkCol, 1, 0.3, 0.98);
        }
      }

      // Particles
      for (const p of particles) {
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (Math.hypot(p.x - camX, p.y - camY) > maxViewDist) continue;
        const pCol = parseColorRgb(p.color);
        this.pushSphere(p.x, p.y, 14, Math.max(1.5, p.r * p.life * 1.15), 3, 5, pCol, 1, 0.3, 0.8);
      }

      flushBatch();

      // 5. Translucent 3D Red Laser Arena Boundary Wall
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      const wallSegs = 64;
      const wallH = 74;
      for (let i = 0; i < wallSegs; i++) {
        const a0 = (i / wallSegs) * Math.PI * 2;
        const a1 = ((i + 1) / wallSegs) * Math.PI * 2;
        const x0 = Math.cos(a0) * worldRadius, y0 = Math.sin(a0) * worldRadius;
        const x1 = Math.cos(a1) * worldRadius, y1 = Math.sin(a1) * worldRadius;
        if (Math.hypot((x0 + x1) * 0.5 - camX, (y0 + y1) * 0.5 - camY) > maxViewDist * 1.45) continue;
        this.pushQuadFlat(x0, y0, 0, x1, y1, 0, x1, y1, wallH, x0, y0, wallH, 0.94, 0.27, 0.27, 0.24, 0, 0.85);
        this.pushQuadFlat(x0, y0, wallH - 3.5, x1, y1, wallH - 3.5, x1, y1, wallH + 1.5, x0, y0, wallH + 1.5, 0.98, 0.45, 0.45, 0.88, 0, 0.98);
      }
      flushBatch();
      gl.depthMask(true);
    }
  }

  window.SnakeWebGLRenderer = SnakeWebGLRenderer;
})();
