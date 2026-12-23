// Hash Empire — Environment, Architecture, Lighting & Mood System
// Exposes window.HEWorld = { create(THREE, { scene, renderer }) }
// Returns { stage(index), update(time, dt, state) }
(() => {
  'use strict';

  // ---------------- Seeded PRNG (Mulberry32) ----------------
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------- Geometry Merge & Builder Helpers ----------------
  function createGeomTools(THREE) {
    const tmpColor = new THREE.Color();
    const tmpMat = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler();
    const tmpScale = new THREE.Vector3();

    function bakeGeometry(srcGeo, hexColor, x, y, z, rx, ry, rz, sx, sy, sz) {
      const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
      tmpPos.set(x || 0, y || 0, z || 0);
      tmpEuler.set(rx || 0, ry || 0, rz || 0);
      tmpQuat.setFromEuler(tmpEuler);
      tmpScale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      g.applyMatrix4(tmpMat);

      if (!g.attributes.normal) g.computeVertexNormals();
      const count = g.attributes.position.count;
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      tmpColor.set(hexColor != null ? hexColor : 0xffffff);
      const cols = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        cols[i * 3] = tmpColor.r;
        cols[i * 3 + 1] = tmpColor.g;
        cols[i * 3 + 2] = tmpColor.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      return g;
    }

    function mergeGeometries(list) {
      if (!list.length) return null;
      let totalVerts = 0;
      for (let i = 0; i < list.length; i++) totalVerts += list[i].attributes.position.count;

      const pos = new Float32Array(totalVerts * 3);
      const norm = new Float32Array(totalVerts * 3);
      const uv = new Float32Array(totalVerts * 2);
      const col = new Float32Array(totalVerts * 3);

      let vOff = 0;
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        const p = g.attributes.position.array;
        const n = g.attributes.normal.array;
        const u = g.attributes.uv.array;
        const c = g.attributes.color.array;
        const cnt = g.attributes.position.count;

        pos.set(p, vOff * 3);
        norm.set(n, vOff * 3);
        uv.set(u, vOff * 2);
        col.set(c, vOff * 3);
        vOff += cnt;
        g.dispose();
      }

      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      out.computeBoundingSphere();
      return out;
    }

    // Reusable unit primitives for fast baking
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitPlane = new THREE.PlaneGeometry(1, 1);

    // Beveled chunky box helper (rounded X-Y corners extruded along Z)
    function makeBevelBoxGeo(w, h, d, r) {
      const cr = Math.min(r || 0.02, w * 0.25, h * 0.25, d * 0.25);
      const shape = new THREE.Shape();
      const hw = w * 0.5 - cr;
      const hh = h * 0.5 - cr;
      shape.moveTo(-hw, -hh - cr);
      shape.lineTo(hw, -hh - cr);
      shape.quadraticCurveTo(hw + cr, -hh - cr, hw + cr, -hh);
      shape.lineTo(hw + cr, hh);
      shape.quadraticCurveTo(hw + cr, hh + cr, hw, hh + cr);
      shape.lineTo(-hw, hh + cr);
      shape.quadraticCurveTo(-hw - cr, hh + cr, -hw - cr, hh);
      shape.lineTo(-hw - cr, -hh);
      shape.quadraticCurveTo(-hw - cr, -hh - cr, -hw, -hh - cr);

      const bevel = Math.min(cr * 0.65, d * 0.2);
      const depth = Math.max(0.002, d - bevel * 2);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 1,
        curveSegments: 2
      });
      geo.center();
      return geo;
    }

    function createBatcher() {
      const buckets = Object.create(null);
      function push(bucket, geo) {
        if (!buckets[bucket]) buckets[bucket] = [];
        buckets[bucket].push(geo);
      }
      return {
        box(bucket, w, h, d, x, y, z, color, rx, ry, rz) {
          push(bucket, bakeGeometry(unitBox, color, x, y, z, rx, ry, rz, w, h, d));
        },
        bevel(bucket, w, h, d, r, x, y, z, color, rx, ry, rz) {
          const g = makeBevelBoxGeo(w, h, d, r);
          push(bucket, bakeGeometry(g, color, x, y, z, rx, ry, rz, 1, 1, 1));
          g.dispose();
        },
        cyl(bucket, rt, rb, h, segs, x, y, z, color, rx, ry, rz) {
          const g = new THREE.CylinderGeometry(rt, rb, h, segs || 10);
          push(bucket, bakeGeometry(g, color, x, y, z, rx, ry, rz, 1, 1, 1));
          g.dispose();
        },
        sphere(bucket, r, ws, hs, x, y, z, color, sx, sy, sz) {
          const g = new THREE.SphereGeometry(r, ws || 10, hs || 8);
          push(bucket, bakeGeometry(g, color, x, y, z, 0, 0, 0, sx, sy, sz));
          g.dispose();
        },
        torus(bucket, r, tube, rs, ts, x, y, z, color, rx, ry, rz) {
          const g = new THREE.TorusGeometry(r, tube, rs || 8, ts || 16);
          push(bucket, bakeGeometry(g, color, x, y, z, rx, ry, rz, 1, 1, 1));
          g.dispose();
        },
        plane(bucket, w, h, x, y, z, color, rx, ry, rz) {
          push(bucket, bakeGeometry(unitPlane, color, x, y, z, rx, ry, rz, w, h, 1));
        },
        custom(bucket, geo, x, y, z, color, rx, ry, rz, sx, sy, sz) {
          push(bucket, bakeGeometry(geo, color, x, y, z, rx, ry, rz, sx, sy, sz));
        },
        build(materials, parent, shadowOpts) {
          const created = [];
          const opts = shadowOpts || {};
          for (const key in buckets) {
            const mat = materials[key];
            if (!mat) continue;
            const merged = mergeGeometries(buckets[key]);
            if (!merged) continue;
            const mesh = new THREE.Mesh(merged, mat);
            mesh.name = 'he_' + key;
            const sh = opts[key];
            mesh.castShadow = sh ? !!sh.cast : false;
            mesh.receiveShadow = sh ? sh.receive !== false : true;
            parent.add(mesh);
            created.push(mesh);
          }
          return created;
        }
      };
    }

    function disposeBase() {
      unitBox.dispose();
      unitPlane.dispose();
    }

    return { createBatcher, disposeBase };
  }

  // ---------------- Procedural Canvas Textures (<= 512px, reused) ----------------
  function createTextureBank(THREE) {
    const cache = Object.create(null);

    function makeCanvas(w, h) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }

    function wrapTex(canvas, repeatX, repeatY, isColor) {
      const tex = new THREE.CanvasTexture(canvas);
      if (isColor !== false) tex.colorSpace = THREE.SRGBColorSpace;
      if (repeatX || repeatY) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX || 1, repeatY || 1);
      }
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }

    function get(key, builder) {
      if (!cache[key]) cache[key] = builder();
      return cache[key];
    }

    return {
      // Warm plaster wall with lived-in wear
      plaster() {
        return get('plaster', () => {
          const rng = makeRng(101);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#e5d7be';
          g.fillRect(0, 0, 512, 512);

          // Soft mottled plaster clouds
          for (let i = 0; i < 160; i++) {
            const x = rng() * 512;
            const y = rng() * 512;
            const r = 24 + rng() * 64;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            const warm = rng() > 0.45 ? 'rgba(182,155,120,0.065)' : 'rgba(255,248,232,0.08)';
            gr.addColorStop(0, warm);
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }

          // Seamless fine speckle (no bottom edge bar so split window walls tile seamlessly)
          for (let i = 0; i < 1600; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(90,74,56,0.055)' : 'rgba(255,250,240,0.065)';
            g.fillRect(rng() * 512, rng() * 512, 2, 2);
          }

          // Subtle plaster hairline cracks
          g.strokeStyle = 'rgba(115,96,74,0.10)';
          g.lineWidth = 1;
          for (let k = 0; k < 4; k++) {
            let cx = 60 + rng() * 390;
            let cy = 40 + rng() * 260;
            g.beginPath();
            g.moveTo(cx, cy);
            for (let s = 0; s < 5; s++) {
              cx += (rng() - 0.5) * 14;
              cy += 14 + rng() * 20;
              g.lineTo(cx, cy);
            }
            g.stroke();
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Warm oak plank floorboards
      woodFloor() {
        return get('woodFloor', () => {
          const rng = makeRng(202);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#99663c';
          g.fillRect(0, 0, 512, 512);

          const rows = 8;
          const rh = 512 / rows;
          const tones = ['#a87043', '#b87d4b', '#9d673b', '#b17646', '#8f5d35'];
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const split = Math.floor((0.25 + rng() * 0.5) * 512);
            const segs = [[0, split], [split, 512]];
            for (let s = 0; s < segs.length; s++) {
              const x0 = segs[s][0];
              const w = segs[s][1] - x0;
              g.fillStyle = tones[Math.floor(rng() * tones.length)];
              g.fillRect(x0, y, w, rh);

              // Grain lines
              for (let l = 0; l < 18; l++) {
                const ly = y + rng() * rh;
                g.strokeStyle = rng() > 0.5 ? 'rgba(65,38,18,0.14)' : 'rgba(235,190,140,0.09)';
                g.lineWidth = 1 + rng() * 1.5;
                g.beginPath();
                g.moveTo(x0, ly);
                g.bezierCurveTo(x0 + w * 0.33, ly + (rng() - 0.5) * 5, x0 + w * 0.66, ly + (rng() - 0.5) * 5, x0 + w, ly);
                g.stroke();
              }

              // Knot occasionally
              if (rng() > 0.68) {
                g.fillStyle = 'rgba(68,40,20,0.28)';
                g.beginPath();
                g.ellipse(x0 + 25 + rng() * Math.max(10, w - 50), y + 10 + rng() * (rh - 20), 9, 4, 0, 0, Math.PI * 2);
                g.fill();
              }
            }
            // Plank bevel seams
            g.fillStyle = 'rgba(42,24,12,0.55)';
            g.fillRect(0, y, 512, 2);
            g.fillRect(split, y, 2, rh);
            g.fillStyle = 'rgba(255,220,175,0.12)';
            g.fillRect(0, y + 2, 512, 1.5);
          }
          return wrapTex(c, 3, 2.5);
        });
      },

      // Cosy patterned bedroom rug
      rug() {
        return get('rug', () => {
          const rng = makeRng(215);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#9a4332';
          g.fillRect(0, 0, 512, 512);

          // Borders
          g.strokeStyle = '#e5cfa7';
          g.lineWidth = 18;
          g.strokeRect(24, 24, 464, 464);
          g.strokeStyle = '#2d474d';
          g.lineWidth = 10;
          g.strokeRect(48, 48, 416, 416);

          // Inner warm ochre field
          g.fillStyle = '#b95b3c';
          g.fillRect(62, 62, 388, 388);

          // Geometric diamond motif
          g.fillStyle = '#e6cf9e';
          for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
              const cx = 136 + col * 120;
              const cy = 136 + row * 120;
              g.beginPath();
              g.moveTo(cx, cy - 36);
              g.lineTo(cx + 36, cy);
              g.lineTo(cx, cy + 36);
              g.lineTo(cx - 36, cy);
              g.closePath();
              g.fill();
              g.fillStyle = '#273c42';
              g.beginPath();
              g.moveTo(cx, cy - 18);
              g.lineTo(cx + 18, cy);
              g.lineTo(cx, cy + 18);
              g.lineTo(cx - 18, cy);
              g.closePath();
              g.fill();
              g.fillStyle = '#e6cf9e';
            }
          }

          // Woven yarn texture
          for (let y = 0; y < 512; y += 4) {
            g.fillStyle = y % 8 === 0 ? 'rgba(255,245,220,0.06)' : 'rgba(20,12,8,0.07)';
            g.fillRect(0, y, 512, 2);
          }
          for (let i = 0; i < 1200; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(255,235,200,0.07)' : 'rgba(20,14,10,0.08)';
            g.fillRect(rng() * 512, rng() * 512, 3, 2);
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Garage troweled concrete with oil stains & seams
      garageFloor() {
        return get('garageFloor', () => {
          const rng = makeRng(303);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#5c6368';
          g.fillRect(0, 0, 512, 512);

          // Concrete mottling
          for (let i = 0; i < 200; i++) {
            const x = rng() * 512;
            const y = rng() * 512;
            const r = 18 + rng() * 68;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, rng() > 0.5 ? 'rgba(130,138,142,0.08)' : 'rgba(38,42,46,0.09)');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }

          // Expansion joint grid
          g.strokeStyle = 'rgba(25,28,31,0.52)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(0, 256); g.lineTo(512, 256);
          g.moveTo(256, 0); g.lineTo(256, 512);
          g.stroke();

          // Dark mechanic oil stains
          const stains = [[140, 170, 52], [360, 340, 44], [385, 130, 32], [115, 390, 36]];
          for (let s = 0; s < stains.length; s++) {
            const [sx, sy, sr] = stains[s];
            const gr = g.createRadialGradient(sx, sy, 4, sx, sy, sr);
            gr.addColorStop(0, 'rgba(20,18,16,0.42)');
            gr.addColorStop(0.55, 'rgba(34,29,24,0.22)');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.beginPath();
            g.arc(sx, sy, sr, 0, Math.PI * 2);
            g.fill();
          }

          // Grit speckle
          for (let i = 0; i < 2200; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(210,218,224,0.07)' : 'rgba(24,28,32,0.11)';
            g.fillRect(rng() * 512, rng() * 512, 2, 2);
          }
          return wrapTex(c, 3, 2);
        });
      },

      // Garage concrete block + painted lower dado wall
      garageWall() {
        return get('garageWall', () => {
          const rng = makeRng(314);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          // Upper weathered plaster/block
          g.fillStyle = '#9aa09c';
          g.fillRect(0, 0, 512, 320);
          // Lower workshop dado
          g.fillStyle = '#47535b';
          g.fillRect(0, 320, 512, 192);
          // Yellow-black hazard accent stripe
          g.fillStyle = '#c89b3c';
          g.fillRect(0, 314, 512, 10);
          g.fillStyle = '#242a2f';
          g.fillRect(0, 324, 512, 5);

          // Cinderblock courses
          g.strokeStyle = 'rgba(35,40,44,0.24)';
          g.lineWidth = 2;
          for (let row = 0; row < 16; row++) {
            const y = row * 32;
            g.beginPath();
            g.moveTo(0, y); g.lineTo(512, y);
            g.stroke();
            const off = (row % 2) * 32;
            for (let x = off; x < 512; x += 64) {
              g.beginPath();
              g.moveTo(x, y); g.lineTo(x, y + 32);
              g.stroke();
            }
          }

          // Grime streaks & wear
          for (let i = 0; i < 120; i++) {
            const x = rng() * 512;
            const y = rng() * 512;
            const r = 16 + rng() * 44;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, rng() > 0.5 ? 'rgba(32,36,40,0.09)' : 'rgba(230,225,212,0.06)');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          return wrapTex(c, 3, 1);
        });
      },

      // Warehouse polished epoxy concrete floor
      warehouseFloor() {
        return get('warehouseFloor', () => {
          const rng = makeRng(404);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#2d353c';
          g.fillRect(0, 0, 512, 512);

          // Subtle epoxy polished clouding
          for (let i = 0; i < 140; i++) {
            const x = rng() * 512;
            const y = rng() * 512;
            const r = 24 + rng() * 75;
            const gr = g.createRadialGradient(x, y, 2, x, y, r);
            gr.addColorStop(0, rng() > 0.45 ? 'rgba(120,145,165,0.075)' : 'rgba(12,16,20,0.09)');
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }

          // Large crisp poured slab joints
          g.strokeStyle = 'rgba(14,18,22,0.68)';
          g.lineWidth = 3;
          g.strokeRect(1.5, 1.5, 509, 509);
          g.strokeStyle = 'rgba(150,175,195,0.12)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(0, 256); g.lineTo(512, 256);
          g.moveTo(256, 0); g.lineTo(256, 512);
          g.stroke();

          // Fine aggregate sparkle
          for (let i = 0; i < 1800; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(195,215,230,0.06)' : 'rgba(10,14,18,0.09)';
            g.fillRect(rng() * 512, rng() * 512, 2, 2);
          }
          return wrapTex(c, 6, 4);
        });
      },

      // Warehouse ribbed acoustic/steel wall cladding
      warehouseWall() {
        return get('warehouseWall', () => {
          const rng = makeRng(418);
          const c = makeCanvas(512, 512);
          const g = c.getContext('2d');
          g.fillStyle = '#2b333b';
          g.fillRect(0, 0, 512, 512);

          // Vertical ribbed cladding
          for (let x = 0; x < 512; x += 32) {
            g.fillStyle = 'rgba(255,255,255,0.045)';
            g.fillRect(x, 0, 10, 512);
            g.fillStyle = 'rgba(0,0,0,0.16)';
            g.fillRect(x + 24, 0, 8, 512);
          }

          // Horizontal panel seams + lower graphite dado
          g.fillStyle = '#20262c';
          g.fillRect(0, 360, 512, 152);
          g.fillStyle = '#d49a35';
          g.fillRect(0, 355, 512, 6);
          g.strokeStyle = 'rgba(10,13,16,0.5)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(0, 180); g.lineTo(512, 180);
          g.moveTo(0, 355); g.lineTo(512, 355);
          g.stroke();

          for (let i = 0; i < 900; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
            g.fillRect(rng() * 512, rng() * 512, 2, 2);
          }
          return wrapTex(c, 6, 1);
        });
      },

      // Pegboard perforated wood texture
      pegboard() {
        return get('pegboard', () => {
          const c = makeCanvas(256, 256);
          const g = c.getContext('2d');
          g.fillStyle = '#cda673';
          g.fillRect(0, 0, 256, 256);
          g.fillStyle = '#5a4022';
          for (let y = 8; y < 256; y += 16) {
            for (let x = 8; x < 256; x += 16) {
              g.beginPath();
              g.arc(x, y, 2.6, 0, Math.PI * 2);
              g.fill();
            }
          }
          return wrapTex(c, 3.6, 2);
        });
      },

      // Corrugated roller shutter door
      shutter() {
        return get('shutter', () => {
          const rng = makeRng(505);
          const c = makeCanvas(256, 256);
          const g = c.getContext('2d');
          g.fillStyle = '#6f7b84';
          g.fillRect(0, 0, 256, 256);
          for (let y = 0; y < 256; y += 14) {
            const gr = g.createLinearGradient(0, y, 0, y + 14);
            gr.addColorStop(0, '#8d99a3');
            gr.addColorStop(0.45, '#727e88');
            gr.addColorStop(0.85, '#465058');
            gr.addColorStop(1, '#31383e');
            g.fillStyle = gr;
            g.fillRect(0, y, 256, 14);
          }
          // Subtle grime near bottom
          const bot = g.createLinearGradient(0, 190, 0, 256);
          bot.addColorStop(0, 'rgba(30,26,22,0)');
          bot.addColorStop(1, 'rgba(30,26,22,0.34)');
          g.fillStyle = bot;
          g.fillRect(0, 190, 256, 66);
          for (let i = 0; i < 600; i++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
            g.fillRect(rng() * 256, rng() * 256, 2, 2);
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Red brick, one tile is about a metre
      brick() {
        return get('brick', () => {
          const rng = makeRng(515), c = makeCanvas(512, 512), g = c.getContext('2d'), tones = ['#9c4a36', '#a85440', '#8c4030', '#b0604a', '#96503e', '#7d3a2c'];
          g.fillStyle = '#6d5a50'; g.fillRect(0, 0, 512, 512);
          for (let r = 0; r < 12; r++) for (let k = -1; k < 5; k++) {
            const y = r * 512 / 12, x = k * 128 + (r % 2) * 64, q = (k + 4) % 4 + r * 4; g.fillStyle = tones[(q * 7 + (q * q % 5)) % 6]; g.fillRect(x + 3, y + 3, 122, 37);
            g.fillStyle = 'rgba(255,220,190,0.10)'; g.fillRect(x + 3, y + 3, 122, 4); g.fillStyle = 'rgba(30,12,8,0.18)'; g.fillRect(x + 3, y + 35, 122, 5);
          }
          for (let i = 0; i < 2600; i++) { g.fillStyle = rng() > 0.5 ? 'rgba(255,225,200,0.07)' : 'rgba(30,14,10,0.12)'; g.fillRect(rng() * 512, rng() * 512, 3, 2); }
          return wrapTex(c, 1, 1);
        });
      },

      // Sectional garage door with a row of small windows
      sectional() {
        return get('sectional', () => {
          const c = makeCanvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#d9d0bd'; g.fillRect(0, 0, 512, 512);
          for (let r = 0; r < 4; r++) {
            const y = r * 128; g.fillStyle = '#8f8674'; g.fillRect(0, y + 124, 512, 4); g.fillStyle = '#efe8d8'; g.fillRect(0, y, 512, 3);
            for (let k = 0; k < 4; k++) {
              const x = 16 + k * 124;
              if (!r) { g.fillStyle = '#5f5a50'; g.fillRect(x, y + 28, 108, 72); const sky = g.createLinearGradient(0, y + 32, 0, y + 96); sky.addColorStop(0, '#2b3f5e'); sky.addColorStop(1, '#6c6a78'); g.fillStyle = sky; g.fillRect(x + 6, y + 34, 96, 60); g.fillStyle = '#5f5a50'; g.fillRect(x + 52, y + 34, 5, 60); }
              else { g.fillStyle = '#b3a992'; g.fillRect(x, y + 24, 108, 80); g.fillStyle = '#e2dac8'; g.fillRect(x + 5, y + 29, 103, 75); g.fillStyle = '#d3cab6'; g.fillRect(x + 12, y + 36, 88, 60); }
            }
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Whiteboard with the plan for the rig
      whiteboard() {
        return get('whiteboard', () => {
          const c = makeCanvas(512, 340), g = c.getContext('2d'); g.fillStyle = '#eef0ec'; g.fillRect(0, 0, 512, 340); g.lineCap = 'round'; g.lineWidth = 4;
          const F = (z) => { g.font = z + 'px "Segoe Print","Bradley Hand","Comic Sans MS",cursive'; }, L = (col, ...p) => { g.strokeStyle = col; g.beginPath(); p.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.stroke(); };
          g.fillStyle = '#23406e'; F(34); g.fillText('the plan', 26, 50); L('#23406e', [26, 62], [170, 60]); F(24);
          ['garage', 'loft', 'data hall'].forEach((t, i) => { g.strokeStyle = '#2f3338'; g.strokeRect(28 + i * 158, 92, 132, 54); g.fillStyle = '#2f3338'; g.fillText(t, 42 + i * 158, 128); if (i < 2) { L('#c33b2e', [164 + i * 158, 119], [182 + i * 158, 119]); L('#c33b2e', [176 + i * 158, 112], [183 + i * 158, 119], [176 + i * 158, 126]); } });
          L('#2f3338', [34, 180], [34, 310], [250, 310]); L('#2c8a57', [40, 296], [80, 282], [112, 290], [150, 246], [186, 256], [238, 190]); F(22); g.fillStyle = '#c33b2e'; g.fillText('hold!', 172, 206); g.fillStyle = '#2f3338';
          ['cards', 'cables', 'cooling'].forEach((t, i) => { g.strokeStyle = '#2f3338'; g.strokeRect(300, 184 + i * 44, 20, 20); if (i < 2) L('#2c8a57', [303, 194 + i * 44], [309, 202 + i * 44], [324, 182 + i * 44]); g.fillText(t, 336, 202 + i * 44); });
          return wrapTex(c, 1, 1);
        });
      },

      // Neon lettering, drawn as glow plus a white core
      neon() {
        return get('neon', () => {
          const c = makeCanvas(1024, 256), g = c.getContext('2d'); g.font = '700 118px "Segoe Script","Brush Script MT","Comic Sans MS",cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
          g.shadowColor = '#ff9a3c'; g.shadowBlur = 38; g.strokeStyle = '#ff9a3c'; g.lineWidth = 9; g.strokeText('mine all night', 512, 124); g.strokeText('mine all night', 512, 124); g.shadowBlur = 0; g.strokeStyle = '#fff0d6'; g.lineWidth = 3.5; g.strokeText('mine all night', 512, 124);
          return wrapTex(c, 1, 1);
        });
      },

      // Night / dusk city skyline outside windows
      // floor display over the elevator
      floorNo() { const c = makeCanvas(256, 98), g = c.getContext('2d'); g.fillStyle = '#0d1012'; g.fillRect(0, 0, 256, 98); g.fillStyle = '#ffb347'; g.font = '700 70px Bahnschrift, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('42', 148, 53); g.beginPath(); g.moveTo(70, 26); g.lineTo(90, 62); g.lineTo(50, 62); g.fill(); return wrapTex(c); },

      skyline(kind, city) {
        return get('skyline_' + kind + (city || 0), () => {
          const c = makeCanvas(512, 256); window.HECity.paint(c.getContext('2d'), city || 0, makeRng(610 + (city || 0)), kind === 'dayA' || kind === 'dayB');
          return wrapTex(c, 1, 1);
        });
      },

      // Crisp short Indonesian signs & posters
      sign(key, bg, fg, accent, line1, line2, style) {
        return get('sign_' + key, () => {
          const c = makeCanvas(256, 128);
          const g = c.getContext('2d');
          g.fillStyle = bg;
          g.fillRect(0, 0, 256, 128);

          if (style === 'hazard') {
            g.fillStyle = accent;
            g.fillRect(0, 0, 256, 18);
            g.fillRect(0, 110, 256, 18);
            g.fillStyle = '#181c20';
            for (let x = -20; x < 280; x += 28) {
              g.beginPath();
              g.moveTo(x, 0); g.lineTo(x + 14, 0); g.lineTo(x + 4, 18); g.lineTo(x - 10, 18);
              g.fill();
              g.beginPath();
              g.moveTo(x, 110); g.lineTo(x + 14, 110); g.lineTo(x + 4, 128); g.lineTo(x - 10, 128);
              g.fill();
            }
          } else {
            g.strokeStyle = accent;
            g.lineWidth = 6;
            g.strokeRect(8, 8, 240, 112);
          }

          g.fillStyle = fg;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = '800 30px system-ui, sans-serif';
          g.fillText(line1, 128, line2 ? 50 : 65);
          if (line2) {
            g.fillStyle = accent;
            g.font = '700 20px system-ui, sans-serif';
            g.fillText(line2, 128, 86);
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Decorative bedroom posters
      poster(variant) {
        return get('poster_' + variant, () => {
          const c = makeCanvas(256, 320);
          const g = c.getContext('2d');
          if (variant === 'sunset') {
            const bg = g.createLinearGradient(0, 0, 0, 320);
            bg.addColorStop(0, '#1e2742');
            bg.addColorStop(0.55, '#c45e4b');
            bg.addColorStop(1, '#f3b263');
            g.fillStyle = bg;
            g.fillRect(0, 0, 256, 320);
            g.fillStyle = '#ffe08a';
            g.beginPath();
            g.arc(128, 138, 56, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#1b2232';
            g.beginPath();
            g.moveTo(0, 245); g.lineTo(75, 165); g.lineTo(148, 225); g.lineTo(205, 175); g.lineTo(256, 230); g.lineTo(256, 320); g.lineTo(0, 320);
            g.fill();
            g.fillStyle = '#f5e6cc';
            g.font = '800 22px system-ui, sans-serif';
            g.textAlign = 'center';
            g.fillText('CITY DUSK', 128, 286);
          } else {
            g.fillStyle = '#1b242c';
            g.fillRect(0, 0, 256, 320);
            g.strokeStyle = '#ffc93c';
            g.lineWidth = 4;
            g.strokeRect(14, 14, 228, 292);
            // Stylized hash chart graphic
            g.strokeStyle = '#43d9a3';
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(34, 220); g.lineTo(76, 195); g.lineTo(116, 206); g.lineTo(164, 132); g.lineTo(218, 92);
            g.stroke();
            g.fillStyle = '#ffc93c';
            g.beginPath();
            g.arc(218, 92, 9, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#f3ece0';
            g.font = '800 26px system-ui, sans-serif';
            g.textAlign = 'center';
            g.fillText('HASH COIN', 128, 58);
            g.fillStyle = '#8d99a3';
            g.font = '700 16px monospace';
            g.fillText('ALL-TIME CHART', 128, 272);
          }
          return wrapTex(c, 1, 1);
        });
      },

      // Warehouse 6m wall screen standby visual (game replaces material/map when running)
      standbyScreen() {
        return get('standbyScreen', () => {
          const c = makeCanvas(512, 288);
          const g = c.getContext('2d');
          const bg = g.createLinearGradient(0, 0, 0, 288);
          bg.addColorStop(0, '#0f171f');
          bg.addColorStop(1, '#16222c');
          g.fillStyle = bg;
          g.fillRect(0, 0, 512, 288);

          // Subtle telemetry grid
          g.strokeStyle = 'rgba(125,249,255,0.09)';
          g.lineWidth = 1;
          for (let x = 32; x < 512; x += 32) {
            g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 288); g.stroke();
          }
          for (let y = 32; y < 288; y += 32) {
            g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
          }

          // Sample telemetry curve
          g.strokeStyle = '#43d9a3';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(28, 210);
          g.lineTo(95, 194);
          g.lineTo(156, 204);
          g.lineTo(222, 152);
          g.lineTo(290, 162);
          g.lineTo(368, 108);
          g.lineTo(440, 118);
          g.lineTo(486, 74);
          g.stroke();

          g.fillStyle = '#ffc93c';
          g.font = '800 22px system-ui, sans-serif';
          g.fillText('DATA HALL MONITOR', 28, 42);
          g.fillStyle = '#8fa4b5';
          g.font = '600 14px monospace';
          g.fillText('STATUS: READY  |  NETWORK ONLINE', 28, 66);
          return wrapTex(c, 1, 1);
        });
      },

      // Soft radial additive glow texture
      glow() {
        return get('glow', () => {
          const c = makeCanvas(128, 128);
          const g = c.getContext('2d');
          const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
          gr.addColorStop(0, 'rgba(255,255,255,1)');
          gr.addColorStop(0.32, 'rgba(255,255,255,0.52)');
          gr.addColorStop(0.7, 'rgba(255,255,255,0.12)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(0, 0, 128, 128);
          return wrapTex(c, 1, 1, false);
        });
      },

      // Volumetric light beam gradient (ultra-soft feathered edges)
      shaft() {
        return get('shaft', () => {
          const c = makeCanvas(128, 256);
          const g = c.getContext('2d');
          const gr = g.createLinearGradient(0, 0, 0, 256);
          gr.addColorStop(0, 'rgba(255,255,255,0.42)');
          gr.addColorStop(0.35, 'rgba(255,255,255,0.16)');
          gr.addColorStop(0.75, 'rgba(255,255,255,0.04)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(0, 0, 128, 256);
          // Smooth bell-curve horizontal edge fade so plane/cone edges vanish
          g.globalCompositeOperation = 'destination-in';
          const gx = g.createLinearGradient(0, 0, 128, 0);
          gx.addColorStop(0, 'rgba(255,255,255,0)');
          gx.addColorStop(0.32, 'rgba(255,255,255,0.75)');
          gx.addColorStop(0.5, 'rgba(255,255,255,1)');
          gx.addColorStop(0.68, 'rgba(255,255,255,0.75)');
          gx.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gx;
          g.fillRect(0, 0, 128, 256);
          return wrapTex(c, 1, 1, false);
        });
      },

      // Particle dot sprite
      dot() {
        return get('dot', () => {
          const c = makeCanvas(64, 64);
          const g = c.getContext('2d');
          const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30);
          gr.addColorStop(0, 'rgba(255,255,255,1)');
          gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(0, 0, 64, 64);
          return wrapTex(c, 1, 1, false);
        });
      },

      // Floor marking for rack slots (subtle frame + corner brackets)
      rackMat(style) {
        return get('rackMat_' + style, () => {
          const c = makeCanvas(256, 128);
          const g = c.getContext('2d');
          if (style === 'kamar') {
            g.fillStyle = 'rgba(28,34,40,0.44)';
            g.fillRect(6, 6, 244, 116);
            g.strokeStyle = 'rgba(232,220,198,0.42)';
          } else if (style === 'garasi') {
            g.fillStyle = 'rgba(26,31,36,0.58)';
            g.fillRect(6, 6, 244, 116);
            g.strokeStyle = 'rgba(255,196,76,0.58)';
          } else {
            g.fillStyle = 'rgba(18,24,30,0.62)';
            g.fillRect(6, 6, 244, 116);
            g.strokeStyle = 'rgba(72,190,235,0.52)';
          }
          g.lineWidth = 4;
          // Crisp corner brackets
          const s = 26;
          const drawCorner = (x, y, dx, dy) => {
            g.beginPath();
            g.moveTo(x + dx * s, y);
            g.lineTo(x, y);
            g.lineTo(x, y + dy * s);
            g.stroke();
          };
          drawCorner(10, 10, 1, 1);
          drawCorner(246, 10, -1, 1);
          drawCorner(10, 118, 1, -1);
          drawCorner(246, 118, -1, -1);

          // Subtle center slot label dashes
          g.fillStyle = 'rgba(232,220,198,0.22)';
          g.fillRect(96, 61, 64, 5);
          return wrapTex(c, 1, 1);
        });
      },

      // Delivery drop zone floor tape
      deliveryZone() {
        return get('deliveryZone', () => {
          const c = makeCanvas(256, 256);
          const g = c.getContext('2d');
          g.clearRect(0, 0, 256, 256);
          g.strokeStyle = 'rgba(255,201,60,0.68)';
          g.lineWidth = 8;
          g.setLineDash([22, 14]);
          g.strokeRect(18, 18, 220, 220);
          g.setLineDash([]);
          g.fillStyle = 'rgba(255,201,60,0.10)';
          g.fillRect(22, 22, 212, 212);
          g.fillStyle = 'rgba(243,236,224,0.72)';
          g.font = '800 28px system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('PARCELS', 128, 128);
          return wrapTex(c, 1, 1);
        });
      },

      disposeAll() {
        for (const k in cache) {
          cache[k].dispose();
          delete cache[k];
        }
      }
    };
  }

  // ---------------- Main HEWorld Factory ----------------
  window.HEWorld = {
    create(THREE, opts) {
      const scene = opts && opts.scene;
      const renderer = opts && opts.renderer;
      if (!scene) throw new Error('HEWorld.create requires { scene }');

      // Configure renderer tone mapping & shadows per brief
      if (renderer) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
          renderer.outputColorSpace = THREE.SRGBColorSpace;
        }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      const geomTools = createGeomTools(THREE);
      const textures = createTextureBank(THREE);

      let currentRoot = null;
      let currentCtrl = null;
      let roomDisposables = [];

      // Pre-allocated colors for GC-free update()
      const cHue = new THREE.Color();
      const cTmp = new THREE.Color();
      const cTmp2 = new THREE.Color();
      const cGold = new THREE.Color(0xffd24a);
      const cWarm = new THREE.Color(0xffc27a);
      const cHeat = new THREE.Color(0xff6b2c);
      const cRed = new THREE.Color(0xff2e24);
      const cMoonBlue = new THREE.Color(0x3a5c8f);

      function track(obj) {
        roomDisposables.push(obj);
        return obj;
      }

      function clearRoom() {
        if (currentRoot) {
          currentRoot.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
              if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
              else o.material.dispose();
            }
          });
          scene.remove(currentRoot);
          currentRoot = null;
        }
        for (let i = 0; i < roomDisposables.length; i++) {
          const d = roomDisposables[i];
          if (d && typeof d.dispose === 'function') d.dispose();
        }
        roomDisposables = [];
        currentCtrl = null;
      }

      // Helper to add a flat textured plane (wall sign, poster, floor mat, glow)
      function addTexturedPlane(root, w, h, mat, x, y, z, rx, ry, rz, recvShadow) {
        const g = new THREE.PlaneGeometry(w, h);
        const m = new THREE.Mesh(g, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx || 0, ry || 0, rz || 0);
        m.receiveShadow = !!recvShadow;
        m.castShadow = false;
        root.add(m);
        return m;
      }

      // Wall piece with texture coordinates in metres, so pieces line up around openings
      function panel(root, mat, w, h, x, y, z, ry, tile, u0, v0) {
        const m = addTexturedPlane(root, w, h, mat, x, y, z, 0, ry, 0, true), uv = m.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + uv.getX(i) * w) / tile, (v0 + uv.getY(i) * h) / tile);
        return m;
      }
      // Potted plant: leaves are flattened spheres around a stem. Hanging ones trail down
      function plant(b, x, y, z, r, seed, hang) {
        const q = makeRng(seed), G = [0x3f7d46, 0x4f9152, 0x356b3f, 0x68a55c];
        b.cyl('matte', r * 0.5, r * 0.38, r * 0.7, 12, x, y + r * 0.35, z, hang ? 0xe5ded0 : 0xb5603f);
        if (hang) b.cyl('metal', 0.004, 0.004, hang, 5, x, y + r * 0.7 + hang / 2, z, 0x2a2d30);
        for (let i = 0; i < 16; i++) { const a = q() * 6.28, d = r * (0.25 + q() * 0.6), up = hang ? 0.6 - q() * 1.7 : 0.8 + q() * 1.5; b.sphere('matte', r * 0.3, 6, 4, x + Math.cos(a) * d, y + r * up, z + Math.sin(a) * d, G[i % 4], 1, 0.45 + q() * 0.6, 1); }
      }
      // Tools hung on a board that faces -z, listed from left to right as seen in the room
      function hangTools(b, cx, y, z) {
        const X = (d) => cx - d;
        for (let k = 0; k < 5; k++) { const h = 0.17 + k * 0.03; b.box('metal', 0.024, h, 0.014, X(-0.80 + k * 0.075), y + 0.34 - h / 2, z, 0x9aa6b0); b.torus('metal', 0.021, 0.008, 5, 9, X(-0.80 + k * 0.075), y + 0.34, z, 0x9aa6b0); }
        [0xc8352b, 0xc8352b, 0x2f6fb5].forEach((c, k) => { const x = X(-0.34 + k * 0.11); b.box('metal', 0.03, 0.10, 0.016, x, y + 0.33, z, 0x4b535a); b.box('matte', 0.018, 0.15, 0.018, x - 0.016, y + 0.21, z, c, 0, 0, 0.12); b.box('matte', 0.018, 0.15, 0.018, x + 0.016, y + 0.21, z, c, 0, 0, -0.12); });
        for (let k = 0; k < 4; k++) { const x = X(0.04 + k * 0.07); b.cyl('matte', 0.015, 0.013, 0.09, 8, x, y + 0.34, z, [0xe0b63a, 0xc8352b, 0x2c2f33, 0x2f6fb5][k]); b.cyl('metal', 0.005, 0.005, 0.13, 6, x, y + 0.23, z, 0xb0bcc6); }
        b.box('wood', 0.028, 0.30, 0.022, X(0.44), y + 0.20, z, 0xb97f4b); b.bevel('metal', 0.13, 0.05, 0.04, 0.01, X(0.44), y + 0.36, z, 0x363e45);
        b.box('wood', 0.028, 0.28, 0.022, X(0.62), y + 0.21, z, 0x2c2f33); b.bevel('metal', 0.12, 0.05, 0.04, 0.01, X(0.62), y + 0.36, z, 0x8a959d);
        b.torus('matte', 0.11, 0.022, 7, 18, X(0.76), y - 0.05, z - 0.01, 0x2f6fb5); b.torus('matte', 0.095, 0.02, 7, 18, X(0.75), y - 0.06, z - 0.03, 0x2f6fb5);
        // drill, drawer cabinet, saw, spirit level
        b.cyl('matte', 0.045, 0.05, 0.17, 10, X(0.34), y - 0.02, z - 0.03, 0x2c7a55, 0, 0, Math.PI / 2); b.box('matte', 0.05, 0.15, 0.05, X(0.39), y - 0.11, z - 0.03, 0x2c7a55, 0, 0, 0.15); b.box('matte', 0.09, 0.05, 0.06, X(0.41), y - 0.20, z - 0.03, 0x23282c); b.cyl('metal', 0.012, 0.012, 0.10, 6, X(0.21), y - 0.02, z - 0.03, 0x7d8890, 0, 0, Math.PI / 2);
        b.box('matte', 0.38, 0.32, 0.09, X(-0.08), y - 0.12, z - 0.03, 0x4d575e);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { b.box('matte', 0.082, 0.065, 0.012, X(-0.215 + k * 0.09), y - 0.235 + r * 0.076, z - 0.079, 0xc4cbcd); b.box('matte', 0.03, 0.01, 0.01, X(-0.215 + k * 0.09), y - 0.243 + r * 0.076, z - 0.087, 0x3a4349); }
        b.box('metal', 0.40, 0.075, 0.008, X(-0.60), y - 0.10, z, 0xa9b4bc, 0, 0, 0.05); b.bevel('wood', 0.11, 0.11, 0.024, 0.01, X(-0.84), y - 0.12, z, 0x99582c);
        b.box('matte', 0.46, 0.05, 0.022, X(-0.60), y - 0.27, z, 0xe0b63a); b.box('matte', 0.05, 0.028, 0.024, X(-0.60), y - 0.27, z, 0xc9f08a);
      }
      // Long timber bench with dark drawers and an open shelf, front facing -z
      function bench(b, x, z, w, d) {
        b.bevel('wood', w, 0.07, d, 0.014, x, 0.87, z, 0xa9683a); b.box('wood', w - 0.02, 0.02, 0.03, x, 0.915, z + d / 2 - 0.02, 0x8a5430);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('metal', 0.06, 0.84, 0.06, x + sx * (w / 2 - 0.05), 0.42, z + sz * (d / 2 - 0.05), 0x3a4147);
        b.box('metal', w - 0.1, 0.05, 0.04, x, 0.80, z - d / 2 + 0.06, 0x3a4147); b.box('wood', w - 0.12, 0.03, d - 0.08, x, 0.22, z, 0xb98a55);
        b.box('metal', 0.62, 0.50, d - 0.12, x + w / 2 - 0.42, 0.53, z, 0x30363b);
        for (let k = 0; k < 4; k++) { b.box('metal', 0.57, 0.105, 0.015, x + w / 2 - 0.42, 0.345 + k * 0.122, z - d / 2 + 0.055, 0x454d53); b.box('metal', 0.16, 0.014, 0.02, x + w / 2 - 0.42, 0.375 + k * 0.122, z - d / 2 + 0.042, 0xb9c2c8); }
        b.bevel('metal', 0.42, 0.20, 0.24, 0.02, x - w / 2 + 0.42, 0.335, z - 0.04, 0xc0281f); b.box('metal', 0.40, 0.012, 0.245, x - w / 2 + 0.42, 0.36, z - 0.04, 0x7d1712); b.box('metal', 0.16, 0.025, 0.025, x - w / 2 + 0.42, 0.455, z - 0.04, 0x22272b);
      }
      function outlet(b, x, y, z) { b.box('matte', 0.075, 0.12, 0.012, x, y, z, 0xe6dfcf); for (const o of [-0.026, 0.026]) b.box('matte', 0.034, 0.03, 0.014, x, y + o, z, 0x8b8577); }

      // Helper: build rack floor markings & additive LED floor/wall spill planes
      function addRackMarkingsAndSpills(root, L, matStyle, spillMat, wallSpillMat) {
        const rmMat = new THREE.MeshStandardMaterial({
          map: textures.rackMat(matStyle),
          transparent: true,
          roughness: 0.85,
          metalness: 0.05,
          depthWrite: false
        });
        const delMat = new THREE.MeshStandardMaterial({
          map: textures.deliveryZone(),
          transparent: true,
          roughness: 0.9,
          depthWrite: false
        });

        // Subtle delivery marker flat on floor
        addTexturedPlane(root, 1.12, 1.12, delMat, L.delivery.x, 0.007, L.delivery.z, -Math.PI / 2, 0, 0, true);

        // Rack floor mats + per-bank LED floor spill glows
        const rackMatGeo = new THREE.PlaneGeometry(1.58, 0.72);
        const spillGeo = new THREE.PlaneGeometry(2.35, 1.85);
        const wallGeo = new THREE.PlaneGeometry(2.1, 1.9);

        for (let i = 0; i < L.racks.length; i++) {
          const r = L.racks[i];
          const matMesh = new THREE.Mesh(rackMatGeo.clone(), rmMat);
          matMesh.position.set(r.x, 0.005, r.z);
          matMesh.rotation.set(-Math.PI / 2, 0, r.ry);
          matMesh.receiveShadow = true;
          root.add(matMesh);

          // Forward direction of rack (front is +z rotated by ry)
          const fx = Math.sin(r.ry);
          const fz = Math.cos(r.ry);

          // Only add spill sprite on every rack in small rooms, every 2nd in warehouse for crispness & low overdraw
          if (L.racks.length <= 12 || i % 2 === 0) {
            const sp = new THREE.Mesh(spillGeo.clone(), spillMat);
            sp.position.set(r.x + fx * 0.78, 0.016, r.z + fz * 0.78);
            sp.rotation.set(-Math.PI / 2, 0, r.ry);
            root.add(sp);

            // Back-wall LED wash for wall-backed racks
            if (L.id === 'kamar' || (L.id === 'garasi' ? r.ry : L.id === 'gudang' && Math.abs(r.x) > 8)) {
              const wsp = new THREE.Mesh(wallGeo.clone(), wallSpillMat);
              wsp.position.set(r.x - fx * 0.34, 1.12, r.z - fz * 0.34);
              wsp.rotation.set(0, r.ry, 0);
              root.add(wsp);
            }
          }
        }
        rackMatGeo.dispose();
        spillGeo.dispose();
        wallGeo.dispose();
      }

      // Helper: floating dust motes / moon gold shimmer particles
      function createDustSystem(root, L, count, seed) {
        const rng = makeRng(seed);
        const positions = new Float32Array(count * 3);
        const speeds = new Float32Array(count);
        const phases = new Float32Array(count);
        for (let i = 0; i < count; i++) {
          positions[i * 3] = (rng() * 2 - 1) * (L.x - 0.5);
          positions[i * 3 + 1] = 0.25 + rng() * (L.h - 0.55);
          positions[i * 3 + 2] = (rng() * 2 - 1) * (L.z - 0.5);
          speeds[i] = 0.04 + rng() * 0.09;
          phases[i] = rng() * Math.PI * 2;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
          map: textures.dot(),
          color: 0xffe4b5,
          size: L.h > 4 ? 0.072 : (L.h > 3 ? 0.046 : 0.032),
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true
        });
        const pts = new THREE.Points(geo, mat);
        pts.name = 'he_dust';
        root.add(pts);
        return { pts, geo, mat, positions, speeds, phases, count, L };
      }

      // Daytime sky fades in over the night sky on the same plane
      let daySky = null, city = 0, snow = null, pool = null;
      function dayMat(kind) {
        if (!daySky) daySky = new THREE.MeshBasicMaterial({ map: textures.skyline(kind, city), transparent: true, opacity: 0, depthWrite: false });
        return daySky;
      }
      const cSun = new THREE.Color(0xfff4e2), cDawn = new THREE.Color(0xffb27a), cDay = new THREE.Color(), cOut = new THREE.Color(0x8b9486);

      function updateDust(dust, time, dt, heat, moon, power) {
        const arr = dust.positions;
        const speedMult = 1 + heat * 2.8 + moon * 1.4;
        const maxY = dust.L.h - 0.3;
        for (let i = 0; i < dust.count; i++) {
          const i3 = i * 3;
          arr[i3 + 1] += dust.speeds[i] * speedMult * dt;
          arr[i3] += Math.sin(time * 0.7 + dust.phases[i]) * 0.015 * dt;
          if (arr[i3 + 1] > maxY) arr[i3 + 1] = 0.2;
        }
        dust.geo.attributes.position.needsUpdate = true;

        cTmp.setHex(0xffe0b0);
        if (power < 0.5) cTmp.lerp(cMoonBlue, (1 - power) * 0.45);
        if (heat > 0.01) cTmp.lerp(cHeat, heat * 0.65);
        if (moon > 0.01) cTmp.lerp(cGold, moon * 0.9);
        dust.mat.color.copy(cTmp);
        dust.mat.opacity = 0.10 + power * 0.10 + heat * 0.16 + moon * 0.36;
      }

      // ================================================================
      // ROOM 0: GARAGE WORKSHOP (3.4 x 2.6 x 2.7 m)
      // ================================================================
      function buildKamar(root, L) {
        const b = geomTools.createBatcher();
        const W = L.x; // 3.4
        const D = L.z; // 2.6
        const H = L.h; // 2.7

        // Materials shared by merged static meshes
        const mats = {
          matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.04 }),
          wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.06 }),
          metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.78 }),
          fabric: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0 }),
          lampShade: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.72, metalness: 0.02,
            emissive: new THREE.Color(0xffb45c), emissiveIntensity: 0.95
          }),
          bulbWarm: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.25, metalness: 0.0,
            emissive: new THREE.Color(0xffd28a), emissiveIntensity: 2.2
          }),
          benchLamp: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: new THREE.Color(0x1c6a40), emissiveIntensity: 0.5 }),
          emergRed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.3,
            emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.1
          })
        };

        // --- Architectural Shell (Floor, Ceiling, 4 Walls with true window cutout on -x) ---
        const floorMat = new THREE.MeshStandardMaterial({
          map: textures.garageFloor(), roughness: 0.8, metalness: 0.02
        });
        floorMat.color.setRGB(1.55, 1.42, 1.25);
        const wallMat = new THREE.MeshStandardMaterial({
          map: textures.plaster(), color: 0xe2b884, roughness: 0.90, metalness: 0.02
        });
        const ceilMat = new THREE.MeshStandardMaterial({
          map: textures.woodFloor(), color: 0x9a7a5c, roughness: 0.94, metalness: 0.0
        }); ceilMat.userData.up = true;

        // Helper to apply seamless world-scale UVs to split wall segments
        function addWallPanel(w, h, x, y, z, ry, uOff, vOff) {
          const g = new THREE.PlaneGeometry(w, h);
          const uv = g.attributes.uv;
          const tile = 2.6;
          for (let i = 0; i < uv.count; i++) {
            uv.setXY(i, (uOff + uv.getX(i) * w) / tile, (vOff + uv.getY(i) * h) / tile);
          }
          uv.needsUpdate = true;
          const m = new THREE.Mesh(g, wallMat);
          m.position.set(x, y, z);
          m.rotation.set(0, ry || 0, 0);
          m.receiveShadow = true;
          root.add(m);
          return m;
        }

        // Floor & Ceiling
        { const f = addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -Math.PI / 2, 0, 0, true), u = f.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.55 + 0.1, u.getY(i) * 0.6); }
        addTexturedPlane(root, W * 2, D * 2, ceilMat, 0, H, 0, Math.PI / 2, 0, 0, false);

        // Back wall (-z), Front wall (+z), Right wall (+x)
        addWallPanel(W * 2, H, 0, H / 2, -D, 0, 0, 0);
        addWallPanel(W * 2, H, 0, H / 2, D, Math.PI, 0, 0);
        addWallPanel(D * 2, H, W, H / 2, 0, -Math.PI / 2, 0, 0);

        // Left wall (-x) split cleanly around window opening: z in [0.95, 2.25], y in [0.95, 2.15]
        const winZ0 = 0.95, winZ1 = 2.25, winY0 = 0.95, winY1 = 2.15;
        addWallPanel(winZ0 - (-D), H, -W, H / 2, (-D + winZ0) / 2, Math.PI / 2, 0, 0);
        addWallPanel(D - winZ1, H, -W, H / 2, (winZ1 + D) / 2, Math.PI / 2, winZ1 + D, 0);
        addWallPanel(winZ1 - winZ0, winY0, -W, winY0 / 2, (winZ0 + winZ1) / 2, Math.PI / 2, winZ0 + D, 0);
        addWallPanel(winZ1 - winZ0, H - winY1, -W, (winY1 + H) / 2, (winZ0 + winZ1) / 2, Math.PI / 2, winZ0 + D, winY1);

        // --- Window Frame, Sill, Curtains & 3D City Dusk Diorama outside -x ---
        const wcz = (winZ0 + winZ1) / 2; // 1.60
        const wcy = (winY0 + winY1) / 2; // 1.55
        const ww = winZ1 - winZ0;        // 1.30
        const wh = winY1 - winY0;        // 1.20

        // Chunky oak window casing & recessed jambs
        b.bevel('wood', 0.14, 0.06, ww + 0.22, 0.015, -W + 0.03, winY0 - 0.02, wcz, 0x8f5b34);
        b.bevel('wood', 0.12, 0.07, ww + 0.18, 0.012, -W - 0.02, winY1 + 0.02, wcz, 0x734729);
        b.box('wood', 0.14, wh + 0.08, 0.07, -W - 0.02, wcy, winZ0 - 0.02, 0x734729);
        b.box('wood', 0.14, wh + 0.08, 0.07, -W - 0.02, wcy, winZ1 + 0.02, 0x734729);
        // Mullions (classic Indonesian casement cross)
        b.box('wood', 0.04, wh, 0.04, -W - 0.06, wcy, wcz, 0x5f3d28);
        b.box('wood', 0.04, 0.035, ww, -W - 0.06, wcy + 0.18, wcz, 0x5f3d28);

        // Small terracotta pot + plant on window sill
        b.cyl('matte', 0.055, 0.04, 0.09, 10, -W + 0.05, winY0 + 0.055, winZ0 + 0.18, 0xb85c3c);
        b.sphere('matte', 0.065, 8, 6, -W + 0.05, winY0 + 0.13, winZ0 + 0.18, 0x4e8c54, 1, 1.2, 1);
        b.sphere('matte', 0.048, 8, 6, -W + 0.06, winY0 + 0.15, winZ0 + 0.23, 0x62a460);

        // Exterior Dusk Skyline Box (real parallax behind window!)
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('dusk', city) });
        for (const m of [skyMat, dayMat('dayA')]) addTexturedPlane(root, 3.6, 2.3, m, -W - 1.45, wcy + 0.1, wcz, 0, Math.PI / 2, 0, false);
        // Side enclosures for exterior diorama (strictly outside x = -W so they never poke into room)
        const darkOutMat = new THREE.MeshBasicMaterial({ color: 0x131b2c });
        addTexturedPlane(root, 1.42, 2.3, darkOutMat, -W - 0.76, wcy + 0.1, wcz - 1.5, 0, 0, 0, false);
        addTexturedPlane(root, 1.42, 2.3, darkOutMat, -W - 0.76, wcy + 0.1, wcz + 1.5, 0, Math.PI, 0, false);
        addTexturedPlane(root, 1.42, 3.0, darkOutMat, -W - 0.76, wcy + 1.15, wcz, Math.PI / 2, 0, 0, false);
        addTexturedPlane(root, 1.42, 3.0, darkOutMat, -W - 0.76, wcy - 0.95, wcz, -Math.PI / 2, 0, 0, false);
        // Silhouetted neighboring rooftop & utility wire right outside window
        b.box('matte', 0.4, 0.9, 1.4, -W - 0.85, 0.72, wcz + 0.55, 0x6a5b55);
        b.cyl('metal', 0.025, 0.032, 2.2, 6, -W - 0.65, 1.65, wcz - 0.52, 0x1e2532);

        // --- Baseboards, Crown Moulding & Ceiling Wooden Trim ---
        // Baseboards around the room, open at the garage door
        b.box('wood', W * 2, 0.10, 0.025, 0, 0.05, -D + 0.013, 0x6c462c);
        b.box('wood', 0.025, 0.10, D * 2, -W + 0.013, 0.05, 0, 0x6c462c);
        b.box('wood', 0.025, 0.10, D * 2, W - 0.013, 0.05, 0, 0x6c462c);
        b.box('wood', 0.5, 0.10, 0.025, -3.14, 0.05, D - 0.013, 0x6c462c);
        b.box('wood', 3.9, 0.10, 0.025, 1.44, 0.05, D - 0.013, 0x6c462c);

        // Crown moulding & ceiling cross-beams
        b.box('wood', W * 2, 0.07, 0.06, 0, H - 0.035, -D + 0.03, 0x7b5336);
        b.box('wood', W * 2, 0.07, 0.06, 0, H - 0.035, D - 0.03, 0x7b5336);
        b.box('wood', 0.06, 0.07, D * 2, -W + 0.03, H - 0.035, 0, 0x7b5336);
        b.box('wood', 0.06, 0.07, D * 2, W - 0.03, H - 0.035, 0, 0x7b5336);
        for (let bx = -2.55; bx <= 2.6; bx += 0.85) {
          b.box('wood', 0.11, 0.09, D * 2, bx, H - 0.045, 0, 0x6b462d);
        }

        // --- Sectional garage door on the +z wall ---
        const dx = L.door.x, dw = L.door.w, dh = L.door.h;
        addTexturedPlane(root, dw, dh, new THREE.MeshStandardMaterial({ map: textures.sectional(), roughness: 0.7 }), dx, dh / 2, D - 0.02, 0, Math.PI, 0, true);
        for (const k of [-1, 1]) { b.bevel('wood', 0.22, dh + 0.04, 0.13, 0.03, dx + k * (dw / 2 + 0.1), dh / 2, D - 0.05, 0x6a4a30); for (const y of [0.45, 1.8]) b.cyl('metal', 0.035, 0.035, 0.03, 6, dx + k * (dw / 2 + 0.1), y, D - 0.12, 0x2b3136, Math.PI / 2, 0, 0); b.bevel('metal', 0.26, 0.3, 0.16, 0.03, dx + k * (dw / 2 + 0.1), 0.15, D - 0.055, 0x3b444b); }
        b.bevel('wood', dw + 0.62, 0.25, 0.16, 0.035, dx, dh + 0.12, D - 0.06, 0x7b5636);
        for (const k of [-1, 1]) b.box('metal', 0.04, 0.05, 1.5, dx + k * (dw / 2 - 0.03), H - 0.16, D - 0.78, 0x8b959c);
        b.bevel('metal', 0.30, 0.18, 0.42, 0.02, dx, H - 0.20, D - 1.35, 0x3b444b); b.box('metal', 0.05, 0.03, 1.2, dx, H - 0.15, D - 0.65, 0x8b959c); b.bevel('metal', 0.46, 0.08, 0.07, 0.02, dx, 0.34, D - 0.06, 0x30363b);

        // --- Workbench under a pegboard, whiteboard beside it ---
        const wx = 2.32, wz = 2.32;
        bench(b, wx, wz, 2.04, 0.5);
        addTexturedPlane(root, 1.96, 1.06, new THREE.MeshStandardMaterial({ map: textures.pegboard(), roughness: 0.82 }), wx, 1.72, D - 0.03, 0, Math.PI, 0, true);
        for (const k of [-1, 1]) { b.box('wood', 2.06, 0.05, 0.04, wx, 1.72 + k * 0.55, D - 0.03, 0x4b3524); b.box('wood', 0.05, 1.10, 0.04, wx + k * 1.0, 1.72, D - 0.03, 0x4b3524); }
        hangTools(b, wx, 1.78, D - 0.055);
        // green lamp, paint tin, circuit board and vise on the bench
        b.cyl('metal', 0.07, 0.08, 0.02, 14, 3.02, 0.915, 2.36, 0xb08a3c); b.cyl('metal', 0.009, 0.009, 0.28, 6, 3.02, 1.06, 2.40, 0xb08a3c); b.cyl('benchLamp', 0.05, 0.11, 0.10, 14, 3.02, 1.20, 2.34, 0x2f8a58, 0.25, 0, 0); b.sphere('bulbWarm', 0.03, 8, 6, 3.02, 1.165, 2.325, 0xfff0c8);
        b.cyl('metal', 0.07, 0.07, 0.15, 14, 1.50, 0.98, 2.40, 0xc9ced1); b.cyl('matte', 0.071, 0.071, 0.07, 14, 1.50, 0.98, 2.40, 0x2f6fb5);
        b.box('matte', 0.26, 0.02, 0.20, 2.02, 0.915, 2.28, 0x2c6b46, 0, 0.3, 0); b.box('metal', 0.05, 0.02, 0.05, 2.02, 0.93, 2.28, 0xb6bec4, 0, 0.3, 0); b.box('matte', 0.02, 0.03, 0.16, 2.10, 0.935, 2.27, 0x1d2328, 0, 0.3, 0);
        b.bevel('metal', 0.16, 0.13, 0.13, 0.02, 2.62, 0.97, 2.20, 0x36648a); b.cyl('metal', 0.012, 0.012, 0.18, 8, 2.62, 0.95, 2.10, 0xa8b4be, 0, 0, Math.PI / 2);
        b.bevel('matte', 0.98, 0.66, 0.02, 0.008, 0.78, 1.62, D - 0.015, 0x9aa3a8);
        addTexturedPlane(root, 0.92, 0.60, new THREE.MeshStandardMaterial({ map: textures.whiteboard(), roughness: 0.5 }), 0.78, 1.62, D - 0.03, 0, Math.PI, 0, false);
        b.box('metal', 0.60, 0.02, 0.05, 0.78, 1.28, D - 0.04, 0x9aa3a8); [0xc33b2e, 0x23406e, 0x2c8a57].forEach((c, k) => b.cyl('matte', 0.008, 0.008, 0.11, 6, 0.62 + k * 0.14, 1.298, D - 0.045, c, 0, 0, Math.PI / 2));
        outlet(b, 1.16, 1.10, D - 0.008); outlet(b, -0.45, 1.25, D - 0.008); outlet(b, -0.45, 0.42, D - 0.008);

        // Red shop vac in the corner between bench and desk
        b.cyl('matte', 0.17, 0.15, 0.26, 16, 3.12, 0.20, 1.74, 0x2a2e32); b.cyl('matte', 0.18, 0.175, 0.12, 16, 3.12, 0.38, 1.74, 0xc0281f); b.cyl('matte', 0.10, 0.15, 0.09, 16, 3.12, 0.48, 1.74, 0x23272b); b.torus('matte', 0.13, 0.024, 7, 18, 2.98, 0.06, 1.70, 0x1b1e21, Math.PI / 2, 0, 0);
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.sphere('metal', 0.03, 6, 5, 3.12 + ox * 0.12, 0.03, 1.74 + oz * 0.12, 0x5a636a);

        // --- Orange steel shelf between the racks and the desk ---
        for (const pz of [-1.30, -0.42]) for (const px of [W - 0.36, W - 0.03]) b.box('metal', 0.035, 1.96, 0.035, px, 0.98, pz, 0x39424a);
        for (const y of [0.18, 0.76, 1.34, 1.92]) { b.box('matte', 0.03, 0.07, 0.88, W - 0.36, y, -0.86, 0xe0701f); b.box('matte', 0.03, 0.07, 0.88, W - 0.03, y, -0.86, 0xe0701f); b.box('wood', 0.34, 0.025, 0.86, W - 0.195, y + 0.03, -0.86, 0xb98a55); }
        b.bevel('matte', 0.28, 0.30, 0.36, 0.015, W - 0.20, 0.37, -1.06, 0xb98a55); b.bevel('matte', 0.26, 0.22, 0.30, 0.015, W - 0.20, 0.33, -0.66, 0x2f6fb5);
        for (let k = 0; k < 3; k++) { b.cyl('metal', 0.065, 0.065, 0.14, 12, W - 0.20, 0.875, -1.18 + k * 0.17, 0xc9ced1); b.cyl('matte', 0.066, 0.066, 0.06, 12, W - 0.20, 0.875, -1.18 + k * 0.17, [0xc0281f, 0xe0b63a, 0x2c8a57][k]); }
        b.bevel('matte', 0.24, 0.18, 0.22, 0.015, W - 0.20, 0.90, -0.62, 0x23282c); b.bevel('matte', 0.26, 0.24, 0.40, 0.015, W - 0.20, 1.50, -1.05, 0xc79a63);
        for (let k = 0; k < 5; k++) b.box('matte', 0.17, 0.20 + (k % 2) * 0.03, 0.036, W - 0.20, 1.48, -0.74 + k * 0.045, [0xb34d3e, 0x3b6c7a, 0xd8a648, 0x5c7a52, 0x23406e][k]);
        b.bevel('matte', 0.26, 0.20, 0.52, 0.015, W - 0.20, 2.06, -0.92, 0xa97c49);

        // --- Red tool chest under the window ---
        const cx = -W + 0.24, cz = 1.62;
        b.bevel('metal', 0.42, 0.72, 0.72, 0.015, cx, 0.46, cz, 0xb5251c); b.bevel('metal', 0.44, 0.03, 0.74, 0.01, cx, 0.835, cz, 0x23282c);
        for (let k = 0; k < 5; k++) { b.box('metal', 0.012, 0.118, 0.66, cx + 0.213, 0.18 + k * 0.136, cz, 0xcb3126); b.box('metal', 0.02, 0.014, 0.50, cx + 0.226, 0.222 + k * 0.136, cz, 0xc3cbd0); }
        for (const oz of [-0.28, 0.28]) b.cyl('metal', 0.045, 0.045, 0.04, 10, cx + 0.12, 0.045, cz + oz, 0x23282c, Math.PI / 2, 0, 0);

        // High shelf above the racks: storage boxes, paint, helmet
        b.bevel('wood', 2.3, 0.045, 0.22, 0.01, -1.75, 2.24, -D + 0.12, 0xb98a55);
        b.box('metal', 0.03, 0.14, 0.18, -2.6, 2.15, -D + 0.10, 0x39424a); b.box('metal', 0.03, 0.14, 0.18, -0.9, 2.15, -D + 0.10, 0x39424a);
        b.bevel('matte', 0.40, 0.22, 0.18, 0.015, -2.55, 2.37, -D + 0.12, 0xb98a55); b.bevel('matte', 0.30, 0.18, 0.18, 0.015, -2.12, 2.35, -D + 0.12, 0x4d575e);
        for (let k = 0; k < 2; k++) b.cyl('metal', 0.07, 0.07, 0.16, 12, -1.72 + k * 0.17, 2.34, -D + 0.12, 0xc9ced1);
        b.sphere('matte', 0.12, 12, 8, -1.14, 2.28, -D + 0.13, 0xe0b63a, 1, 0.85, 0.9);

        // Poster near the breaker, conduit runs to the breaker and along the walls
        b.bevel('wood', 0.03, 0.80, 0.64, 0.01, -W + 0.015, 1.72, -0.95, 0x3b2a1e);
        addTexturedPlane(root, 0.56, 0.72, new THREE.MeshStandardMaterial({ map: textures.poster('hash'), roughness: 0.75 }), -W + 0.035, 1.72, -0.95, 0, Math.PI / 2, 0, false);
        const pipe = 0x8f9aa0; b.cyl('metal', 0.016, 0.016, 0.72, 8, -W + 0.03, 2.20, 0.2, pipe); b.cyl('metal', 0.016, 0.016, 4.9, 8, -W + 0.03, 2.55, 0, pipe, Math.PI / 2, 0, 0); b.cyl('metal', 0.016, 0.016, 6.7, 8, 0, 2.55, D - 0.03, pipe, 0, 0, Math.PI / 2);
        for (const [px, y0] of [[1.16, 1.16], [-0.45, 0.48]]) { b.cyl('metal', 0.013, 0.013, 2.55 - y0, 8, px, (2.55 + y0) / 2, D - 0.025, pipe); b.box('metal', 0.09, 0.09, 0.05, px, 2.55, D - 0.03, pipe); }

        // Wall clock
        b.cyl('metal', 0.14, 0.14, 0.04, 20, -0.12, 1.98, D - 0.02, 0x2a2e32, Math.PI / 2, 0, 0);
        b.cyl('matte', 0.122, 0.122, 0.044, 20, -0.12, 1.98, D - 0.022, 0xf2efe6, Math.PI / 2, 0, 0);

        // Emergency light above the breaker
        b.box('metal', 0.05, 0.10, 0.06, -W + 0.03, 2.15, -0.02, 0x2b333a);
        b.box('emergRed', 0.03, 0.06, 0.04, -W + 0.05, 2.15, -0.02, 0xff4036);

        // --- Ceiling Warm Pendant Lamp + Draped String Lights ---
        const lx = 0.25, lz = -0.05;
        b.cyl('metal', 0.08, 0.09, 0.04, 12, lx, H - 0.02, lz, 0x2b3238);
        b.cyl('metal', 0.009, 0.009, 0.42, 6, lx, H - 0.23, lz, 0x1d2328);
        b.cyl('metal', 0.05, 0.24, 0.16, 18, lx, H - 0.44, lz, 0x2b3a33); b.cyl('lampShade', 0.225, 0.225, 0.01, 18, lx, H - 0.529, lz, 0xffe0aa);
        b.sphere('bulbWarm', 0.055, 10, 8, lx, H - 0.49, lz, 0xfff3cf);

        // Build merged static room meshes
        b.build(mats, root, {
          wood: { cast: true, receive: true },
          fabric: { cast: true, receive: true },
          matte: { cast: true, receive: true },
          metal: { cast: false, receive: true }
        });

        // --- Additive Glows, Shafts & Rack Markings ---
        const spillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.22,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const wallSpillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.18,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addRackMarkingsAndSpills(root, L, 'kamar', spillMat, wallSpillMat);

        // Delicate warm pendant halo + ultra-soft atmospheric cone (never sharp or blown-out)
        const lampConeMat = new THREE.MeshBasicMaterial({
          map: textures.shaft(), color: 0xffc67d, transparent: true, opacity: 0.055,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        const coneGeo = new THREE.ConeGeometry(0.95, 1.65, 18, 1, true);
        const lampCone = new THREE.Mesh(coneGeo, lampConeMat);
        lampCone.position.set(lx, H - 1.32, lz);
        root.add(lampCone);

        const lampHaloMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0xffcc80, transparent: true, opacity: 0.24,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addTexturedPlane(root, 1.35, 1.35, lampHaloMat, lx, H - 0.48, lz, 0, 0, 0, false);

        // Soft dusk/moonlight window slant shaft
        const winShaftMat = new THREE.MeshBasicMaterial({
          map: textures.shaft(), color: 0x76a2db, transparent: true, opacity: 0.08,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        addTexturedPlane(root, 1.25, 2.2, winShaftMat, -W + 0.85, 1.05, wcz, 0, Math.PI / 2, -0.58, false);

        // Emergency red halo sprite near breaker
        const redGlowMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0xff3024, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addTexturedPlane(root, 0.85, 0.85, redGlowMat, -W + 0.08, 2.15, 0.20, 0, Math.PI / 2, 0, false);

        // Floating dust / gold celebration motes
        const dust = createDustSystem(root, L, 110, 701);

        // --- Real Lights (1 shadow-casting + 5 non-shadow = 6 max) ---
        const hemi = new THREE.HemisphereLight(0xc2c8dc, 0x4f3a2a, 0.58);
        root.add(hemi);

        // Single shadow-casting SpotLight right under the pendant lamp
        const keyLight = new THREE.SpotLight(0xffc785, 12.0, 11, 1.28, 0.72, 1.5);
        keyLight.position.set(lx, H - 0.52, lz);
        keyLight.target.position.set(0.1, 0, -0.9);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.25;
        keyLight.shadow.camera.far = 9.5;
        keyLight.shadow.bias = -0.0008;
        root.add(keyLight);
        root.add(keyLight.target);

        // Warm bedside / desk practical fill
        const accentLight = new THREE.PointLight(0xffb464, 3.8, 5.5, 1.7);
        accentLight.position.set(2.75, 1.45, 1.75);
        root.add(accentLight);

        // LED spill light A (front of rack row)
        const spillA = new THREE.PointLight(0x38bdf8, 2.2, 6.8, 1.6);
        spillA.position.set(0.2, 1.25, -1.25);
        root.add(spillA);

        // LED spill light B + window dusk fill
        const spillB = new THREE.PointLight(0x6c9bd8, 2.0, 6.2, 1.6);
        spillB.position.set(-2.35, 1.55, 1.15);
        root.add(spillB);

        // Emergency red / Moon celebratory gold accent
        const moodLight = new THREE.PointLight(0xffd24a, 0.0, 9.0, 1.4);
        moodLight.position.set(-1.4, 2.15, 0.2);
        root.add(moodLight);

        // Background & Fog
        scene.background = new THREE.Color(0x141922);
        const fog = new THREE.FogExp2(0x1b2029, 0.022);
        scene.fog = fog;

        return {
          screen: null,
          update(time, dt, st) {
            const p = st.power, heat = st.heat, moon = st.moon, load = st.load;
            cHue.set(st.hue);
            const blackout = 1 - p;

            // Main warm lamp & bedside lamp respond to power & moon
            keyLight.intensity = (13.0 * p) + moon * 5.0;
            keyLight.color.copy(cWarm).lerp(cHeat, heat * 0.45).lerp(cGold, moon * 0.65);

            accentLight.intensity = (4.2 * p) + moon * 2.4;
            accentLight.color.copy(cWarm).lerp(cGold, moon * 0.6);

            // Hemi keeps warm cosy plaster bounce in normal mode, shifting to cool moonlight in blackout!
            hemi.intensity = 0.28 + 0.42 * p + moon * 0.28;
            cTmp.setHex(0xe8d5b8).lerp(cMoonBlue, blackout * 0.88).lerp(cGold, moon * 0.58);
            cTmp2.setHex(0x634832).lerp(cHue, load * (0.20 + blackout * 0.42)).lerp(cHeat, heat * 0.45);
            hemi.color.copy(cTmp);
            hemi.groundColor.copy(cTmp2);

            // LED spill localized to racks in normal mode, dramatically carrying room on blackout
            const ledBoost = 1 + blackout * 1.15;
            spillA.color.copy(cHue).lerp(cGold, moon * 0.35);
            spillA.intensity = (0.45 + load * 3.1) * ledBoost;

            // Window dusk light blends with LED hue & moonlight
            spillB.color.copy(cMoonBlue).lerp(cHue, load * 0.35).lerp(cGold, moon * 0.55);
            spillB.intensity = 1.05 + blackout * 1.35 + load * 0.8 + moon * 2.0;

            // Mood light: pulsing emergency red on blackout, radiant gold on moon, warm ember on heat
            const pulse = 0.65 + 0.35 * Math.sin(time * 4.2);
            if (moon > 0.05) {
              moodLight.position.set(0.2, 2.2, -0.3);
              moodLight.color.copy(cGold);
              moodLight.intensity = moon * (7.5 + 1.5 * Math.sin(time * 3.1));
            } else if (blackout > 0.05) {
              moodLight.position.set(-2.95, 2.05, 0.2);
              moodLight.color.copy(cRed);
              moodLight.intensity = blackout * 4.2 * pulse;
            } else if (heat > 0.05) {
              moodLight.position.set(0.0, 1.8, -1.3);
              moodLight.color.copy(cHeat);
              moodLight.intensity = heat * 3.6;
            } else {
              moodLight.intensity = 0;
            }

            // Emissive fixture feedback
            mats.lampShade.emissiveIntensity = 0.95 * p + moon * 0.65;
            mats.bulbWarm.emissiveIntensity = 2.4 * p + moon * 1.2;
            mats.benchLamp.emissiveIntensity = 0.5 * p;
            mats.emergRed.emissiveIntensity = 0.15 + blackout * 3.6 * pulse;

            // Additive spill planes & volumetric shafts
            spillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            spillMat.opacity = (0.04 + load * 0.30) * (1 + blackout * 0.55);
            wallSpillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            wallSpillMat.opacity = (0.03 + load * 0.26) * (1 + blackout * 0.6);

            lampConeMat.color.copy(cWarm).lerp(cGold, moon * 0.7).lerp(cHeat, heat * 0.45);
            lampConeMat.opacity = (0.048 * p) + moon * 0.062;
            lampHaloMat.color.copy(cWarm).lerp(cGold, moon * 0.7);
            lampHaloMat.opacity = (0.22 * p) + moon * 0.20;

            winShaftMat.color.copy(cMoonBlue).lerp(cGold, moon * 0.75);
            winShaftMat.opacity = 0.065 + blackout * 0.12 + moon * 0.10 + st.day * 0.15;
            winShaftMat.color.lerp(cDay, st.day);
            spillB.color.lerp(cDay, st.day * 0.85);
            spillB.intensity += st.day * 5.5;
            darkOutMat.color.setHex(0x131b2c).lerp(cOut, st.day);
            redGlowMat.opacity = blackout * 0.52 * pulse;

            // Fog atmosphere
            cTmp.setHex(0x1c1e26)
              .lerp(new THREE.Color(0x0b101c), blackout * 0.75)
              .lerp(new THREE.Color(0x4a2414), heat * 0.72)
              .lerp(new THREE.Color(0x3a2d14), moon * 0.6);
            fog.color.copy(cTmp);
            fog.density = 0.018 + heat * 0.042 + blackout * 0.014;

            updateDust(dust, time, dt, heat, moon, p);
          }
        };
      }

      // ================================================================
      // ROOM 1: BRICK LOFT (6 x 4 x 4.4 m)
      // ================================================================
      function buildGarasi(root, L) {
        const b = geomTools.createBatcher();
        const W = L.x; // 6
        const D = L.z; // 4
        const H = L.h; // 3.4

        const mats = {
          matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.06 }),
          wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.05 }),
          metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.76 }),
          chair: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 }),
          tubeLed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.25,
            emissive: new THREE.Color(0xfff1d6), emissiveIntensity: 2.3
          }),
          stringLed: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: new THREE.Color(0xffc773), emissiveIntensity: 1.9 }),
          emergRed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.3,
            emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.15
          })
        };

        // --- Shell: plank floor, brick walls, three tall windows in the back wall ---
        const floorMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor(), color: 0xb9a898, roughness: 0.62, metalness: 0.05 });
        const wallMat = new THREE.MeshStandardMaterial({ map: textures.brick(), roughness: 0.92, metalness: 0.0 }); wallMat.color.setRGB(1.12, 1.2, 1.2);
        const ceilMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor(), color: 0x6f5a49, roughness: 0.94 }); ceilMat.userData.up = true;
        const flo = addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -Math.PI / 2, 0, 0, true), fuv = flo.geometry.attributes.uv;
        for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 1.6, fuv.getY(i) * 1.3);
        addTexturedPlane(root, W * 2, D * 2, ceilMat, 0, H, 0, Math.PI / 2, 0, 0, false);
        const T = 1.05, wy0 = 0.9, wy1 = 3.95, WX = [-3.95, 0, 3.95], ww = 3.0;
        panel(root, wallMat, W * 2, H, 0, H / 2, D, Math.PI, T, 0, 0);
        panel(root, wallMat, D * 2, H, -W, H / 2, 0, Math.PI / 2, T, 0, 0);
        panel(root, wallMat, D * 2, H, W, H / 2, 0, -Math.PI / 2, T, 0, 0);
        panel(root, wallMat, W * 2, wy0, 0, wy0 / 2, -D, 0, T, 0, 0);
        panel(root, wallMat, W * 2, H - wy1, 0, (H + wy1) / 2, -D, 0, T, 0, wy1);
        for (const [x0, x1] of [[-W, -5.45], [-2.45, -1.5], [1.5, 2.45], [5.45, W]]) panel(root, wallMat, x1 - x0, wy1 - wy0, (x0 + x1) / 2, (wy0 + wy1) / 2, -D, 0, T, x0 + W, wy0);

        // City outside, two layers so the day can fade in; three tiles, the middle one mirrored
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('night', city) });
        for (const m of [skyMat, dayMat('dayB')]) for (let k = -1; k < 2; k++) {
          const o = addTexturedPlane(root, 9, 4.6, m, k * 9, 2.55, -D - 2.2 + (m === skyMat ? 0 : 0.01), 0, 0, 0, false);
          if (!k) { const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
        }
        // Deep reveals, black steel grid, stone sill
        for (const x of WX) {
          for (const k of [-1, 1]) b.box('matte', 0.03, wy1 - wy0, 0.26, x + k * (ww / 2 + 0.012), (wy0 + wy1) / 2, -D - 0.13, 0x7a4334);
          b.box('matte', ww, 0.03, 0.26, x, wy1 + 0.012, -D - 0.13, 0x6a3a2d);
          b.bevel('matte', ww + 0.16, 0.07, 0.34, 0.012, x, wy0 - 0.02, -D - 0.08, 0xa39b8f); b.box('matte', ww + 0.2, 0.16, 0.03, x, wy1 + 0.10, -D + 0.01, 0x8d6a58);
          for (let k = 0; k <= 6; k++) b.box('metal', k % 6 ? 0.03 : 0.06, wy1 - wy0, 0.05, x - ww / 2 + k * ww / 6, (wy0 + wy1) / 2, -D - 0.12, 0x1d2124);
          for (let k = 0; k <= 5; k++) b.box('metal', ww, k % 5 ? 0.03 : 0.06, 0.05, x, wy0 + k * (wy1 - wy0) / 5, -D - 0.12, 0x1d2124);
        }

        // --- Timber beams, round duct, black dome pendants ---
        for (const z of [-3.1, -1.05, 1.05, 3.1]) b.box('wood', W * 2, 0.26, 0.2, 0, H - 0.13, z, 0x5a3d29);
        for (const x of [-3, 3]) b.box('wood', 0.16, 0.16, D * 2, x, H - 0.34, 0, 0x4e3524);
        b.cyl('metal', 0.19, 0.19, 11.9, 18, 0, H - 0.62, 2.35, 0x9aa4aa, 0, 0, Math.PI / 2);
        for (let k = -5; k <= 5; k++) b.cyl('metal', 0.2, 0.2, 0.04, 18, k * 1.15, H - 0.62, 2.35, 0x7e888e, 0, 0, Math.PI / 2);
        for (const x of [-3.4, 0, 3.4]) b.box('metal', 0.34, 0.04, 0.18, x, H - 0.81, 2.35, 0x4a5258);
        for (const [x, z] of [[-3.1, -0.9], [3.1, -0.9], [-3.1, 1.5], [3.1, 1.5]]) { b.cyl('metal', 0.008, 0.008, 1.3, 6, x, H - 0.65, z, 0x15181a); b.cyl('metal', 0.05, 0.24, 0.17, 18, x, H - 1.37, z, 0x1e2225); b.cyl('tubeLed', 0.225, 0.225, 0.01, 18, x, H - 1.455, z, 0xfff0d0); b.sphere('tubeLed', 0.05, 10, 8, x, H - 1.47, z, 0xfff6e2); }

        // String lights, four sagging runs from the windows to the door wall
        for (const [x0, x1] of [[-4.6, -3.2], [-1.9, -0.7], [1.0, 1.9], [3.5, 4.7]]) {
          let q0 = null;
          for (let i = 0; i <= 14; i++) {
            const t = i / 14, x = x0 + (x1 - x0) * t, z = -D + 0.05 + t * (D * 2 - 0.1), y = H - 0.42 - Math.sin(t * Math.PI) * 0.62;
            if (q0) { const dx = x - q0[0], dz = z - q0[2], dy = y - q0[1]; b.box('metal', 0.009, 0.009, Math.hypot(dx, dz, dy) + 0.01, (x + q0[0]) / 2, (y + q0[1]) / 2, (z + q0[2]) / 2, 0x17191b, -Math.atan2(dy, dz), Math.atan2(dx, dz), 0); }
            if (i && i < 14) { b.cyl('metal', 0.012, 0.012, 0.04, 6, x, y - 0.025, z, 0x17191b); b.sphere('stringLed', 0.034, 8, 6, x, y - 0.07, z, 0xffd27d); }
            q0 = [x, y, z];
          }
        }

        // --- Sliding timber door on a steel rail ---
        const dX = L.door.x, dW = L.door.w, dH = L.door.h;
        for (const k of [-1, 1]) {
          const x = dX + k * dW / 4; b.box('wood', dW / 2 - 0.02, dH, 0.05, x, dH / 2, D - 0.05, 0x6b4a33);
          for (let i = -2; i <= 2; i++) b.box('wood', 0.012, dH, 0.055, x + i * 0.26, dH / 2, D - 0.052, 0x3f2b1d);
          for (const y of [0.09, dH / 2, dH - 0.09]) b.box('metal', dW / 2 - 0.02, 0.13, 0.03, x, y, D - 0.085, 0x23282b);
          for (const i of [-1, 1]) { b.box('metal', 0.11, dH, 0.03, x + i * (dW / 4 - 0.07), dH / 2, D - 0.086, 0x23282b); b.cyl('metal', 0.16, 0.16, 0.05, 20, x + i * 0.45, dH + 0.15, D - 0.12, 0x23282b, Math.PI / 2, 0, 0); b.cyl('metal', 0.05, 0.05, 0.07, 12, x + i * 0.45, dH + 0.15, D - 0.13, 0xb9c2c8, Math.PI / 2, 0, 0); b.box('metal', 0.1, 0.42, 0.03, x + i * 0.45, dH - 0.04, D - 0.1, 0x23282b); }
          b.bevel('metal', 0.075, 0.62, 0.075, 0.02, dX + k * 0.19, 1.15, D - 0.15, 0xb9c2c8); for (const y of [0.88, 1.42]) b.box('metal', 0.05, 0.06, 0.09, dX + k * 0.19, y, D - 0.11, 0x23282b);
        }
        b.box('metal', dW + 0.7, 0.13, 0.06, dX, dH + 0.02, D - 0.07, 0x23282b);

        // --- Bench with plants and tools in the corner; framed prints above ---
        const wbX = 4.78, wbZ = 3.62;
        bench(b, wbX, wbZ, 2.0, 0.62);
        b.bevel('metal', 0.20, 0.16, 0.16, 0.02, wbX - 0.72, 0.99, wbZ - 0.14, 0x36648a); b.cyl('metal', 0.015, 0.015, 0.20, 8, wbX - 0.72, 0.97, wbZ - 0.26, 0xa8b4be, 0, 0, Math.PI / 2);
        b.cyl('wood', 0.13, 0.13, 0.03, 14, wbX - 0.24, 0.92, wbZ + 0.04, 0x9b6b3e); b.cyl('matte', 0.10, 0.10, 0.11, 14, wbX - 0.24, 0.99, wbZ + 0.04, 0xe0701f); b.cyl('wood', 0.13, 0.13, 0.03, 14, wbX - 0.24, 1.06, wbZ + 0.04, 0x9b6b3e);
        plant(b, wbX + 0.70, 0.905, wbZ + 0.04, 0.24, 31); plant(b, wbX + 0.28, 0.905, wbZ + 0.08, 0.14, 32);
        for (const [x, t] of [[wbX - 0.42, 'sunset'], [wbX + 0.42, 'hash']]) { b.bevel('wood', 0.62, 0.80, 0.03, 0.01, x, 1.85, D - 0.016, 0x1f1a16); addTexturedPlane(root, 0.54, 0.72, new THREE.MeshStandardMaterial({ map: textures.poster(t), roughness: 0.75 }), x, 1.85, D - 0.034, 0, Math.PI, 0, false).name = 'poster'; }

        // --- Front-left corner: leather chair and a tall plant ---
        const lx = -5.22, lz = 3.42;
        b.bevel('chair', 0.78, 0.24, 0.74, 0.05, lx, 0.30, lz, 0x8a4f2c); b.bevel('chair', 0.78, 0.56, 0.18, 0.05, lx, 0.60, lz + 0.34, 0x7d4727, 0.12, 0, 0);
        for (const k of [-1, 1]) { b.bevel('chair', 0.15, 0.44, 0.74, 0.04, lx + k * 0.40, 0.36, lz, 0x74411f); b.box('metal', 0.04, 0.16, 0.6, lx + k * 0.36, 0.08, lz, 0x1d2124); }
        plant(b, -4.42, 0, 3.62, 0.34, 33); b.cyl('wood', 0.02, 0.025, 0.9, 6, -4.42, 0.65, 3.62, 0x6b4a33);
        for (let i = 0; i < 12; i++) { const a = i * 2.4; b.sphere('matte', 0.15, 7, 5, -4.42 + Math.cos(a) * 0.24, 0.80 + i * 0.075, 3.62 + Math.sin(a) * 0.20, [0x3f7d46, 0x4f9152, 0x356b3f][i % 3], 1, 0.4, 0.7); }

        // Hanging plants by the windows, long shelves above the side racks
        for (const [x, z, h, n] of [[-1.98, -3.3, 1.0, 41], [1.98, -3.3, 1.25, 42], [-5.5, -3.3, 0.9, 43], [5.5, -3.3, 1.1, 44], [0.3, 3.4, 0.75, 45]]) plant(b, x, H - h - 0.4, z, 0.2, n, h + 0.26);
        for (const [sx, z] of [[-1, -0.5], [1, 0.2]]) {
          const X = sx * (W - 0.13); b.bevel('wood', 0.26, 0.045, 2.6, 0.01, X, 2.72, z, 0x8a5a36); for (const k of [-1, 1]) b.box('metal', 0.22, 0.03, 0.03, X, 2.68, z + k, 0x1d2124);
          for (let k = 0; k < 7; k++) b.box('matte', 0.17, 0.2 + (k % 3) * 0.03, 0.045, X, 2.85 + (k % 3) * 0.015, z - 1.0 + k * 0.055, [0xb34d3e, 0x3b6c7a, 0xd8a648, 0x5c7a52, 0x23406e, 0xd9d0bd, 0x7d4727][k]);
          b.bevel('matte', 0.2, 0.2, 0.34, 0.015, X, 2.845, z - 0.2, 0xb98a55); plant(b, X, 2.745, z + 0.35, 0.16, 50 + sx); b.bevel('matte', 0.2, 0.16, 0.3, 0.015, X, 2.825, z + 0.95, 0x4d575e);
        }

        // Rug in the middle, conduit along the brick, neon over the desk
        const rug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.012, 2.5), new THREE.MeshStandardMaterial({ map: textures.rug(), color: 0xb8aea6, roughness: 0.94 })); rug.position.set(0.2, 0.006, 0.5); rug.receiveShadow = true; rug.name = 'rug'; root.add(rug);
        b.cyl('metal', 0.022, 0.022, 2.1, 8, -W + 0.04, 2.95, 2.5, 0x8f9aa0); b.cyl('metal', 0.022, 0.022, 7.9, 8, -W + 0.04, 3.95, 0, 0x8f9aa0, Math.PI / 2, 0, 0); outlet(b, 1.56, 1.2, D - 0.008); b.cyl('metal', 0.016, 0.016, 3.1, 8, 1.56, 2.8, D - 0.03, 0x8f9aa0);
        const neonMat = new THREE.MeshBasicMaterial({ map: textures.neon(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        addTexturedPlane(root, 2.6, 0.65, neonMat, 2.4, 2.86, D - 0.05, 0, Math.PI, 0, false).name = 'neon';

        // Red fire extinguisher mounted on +x wall beside workbench
        b.cyl('metal', 0.075, 0.075, 0.44, 10, W - 0.11, 1.15, 3.05, 0xc83428);
        b.cyl('metal', 0.025, 0.045, 0.09, 8, W - 0.11, 1.41, 3.05, 0x23292e);

        // Emergency red bulkhead lamp beside roller door & breaker
        b.bevel('metal', 0.24, 0.14, 0.10, 0.02, -4.45, 2.85, D - 0.05, 0x2b333a);
        b.bevel('emergRed', 0.18, 0.08, 0.08, 0.015, -4.45, 2.85, D - 0.08, 0xff3b30);

        b.build(mats, root, {
          wood: { cast: true, receive: true },
          metal: { cast: true, receive: true },
          chair: { cast: true, receive: true },
          matte: { cast: true, receive: true }
        });

        // --- Rack Markings, Spill Planes & Volumetric Skylight/Tube Shafts ---
        const spillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.24,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const wallSpillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.20,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addRackMarkingsAndSpills(root, L, 'garasi', spillMat, wallSpillMat);

        // Light from the windows falling into the room
        const skyShaftMat = new THREE.MeshBasicMaterial({ map: textures.shaft(), color: 0x7cb0eb, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        for (const x of WX) addTexturedPlane(root, 2.8, 3.6, skyShaftMat, x, 2.0, -D + 1.2, -0.62, 0, 0, false);

        // Emergency red halo
        const redGlowMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0xff3024, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addTexturedPlane(root, 1.6, 1.6, redGlowMat, -4.45, 2.85, D - 0.12, 0, Math.PI, 0, false);

        const dust = createDustSystem(root, L, 150, 702);

        // --- Real Lights (1 shadow-casting + 5 non-shadow = 6 max) ---
        const hemi = new THREE.HemisphereLight(0xb8cae0, 0x3d3832, 0.62);
        root.add(hemi);

        const keyLight = new THREE.SpotLight(0xffd9a8, 30.0, 20, 1.32, 0.68, 1.35);
        keyLight.position.set(0, H - 0.7, 0.4);
        keyLight.target.position.set(0, 0, -1.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.4;
        keyLight.shadow.camera.far = 16;
        keyLight.shadow.bias = -0.0008;
        root.add(keyLight);
        root.add(keyLight.target);

        // Cool skylight + tube fill
        const accentLight = new THREE.PointLight(0x88b8ee, 5.5, 11, 1.4);
        accentLight.position.set(0, 2.6, -D + 0.7);
        root.add(accentLight);

        // LED spill A (back rack wall)
        const spillA = new THREE.PointLight(0x38bdf8, 4.0, 10.5, 1.45);
        spillA.position.set(0, 1.4, -2.2);
        root.add(spillA);

        // LED spill B (side racks & workbench area)
        const spillB = new THREE.PointLight(0x38bdf8, 3.2, 10.5, 1.45);
        spillB.position.set(3.2, 1.6, 0.8);
        root.add(spillB);

        // Emergency red / Moon celebratory gold
        const moodLight = new THREE.PointLight(0xffd24a, 0.0, 14, 1.3);
        moodLight.position.set(-4.1, 2.4, 3.1);
        root.add(moodLight);

        scene.background = new THREE.Color(0x10161e);
        const fog = new THREE.FogExp2(0x181f28, 0.016);
        scene.fog = fog;

        return {
          screen: null,
          update(time, dt, st) {
            const p = st.power, heat = st.heat, moon = st.moon, load = st.load;
            cHue.set(st.hue);
            const blackout = 1 - p;

            // Subtle fluorescent warmth & occasional tiny tube hum
            const hum = p > 0.2 ? 0.98 + 0.02 * Math.sin(time * 27.0) : 1.0;
            keyLight.intensity = (30.0 * p * hum) + moon * 13.0;
            keyLight.color.setHex(0xffd5a0).lerp(cHeat, heat * 0.45).lerp(cGold, moon * 0.72);

            // Skylight cool moonlit glow stays alive during blackout!
            accentLight.intensity = 2.8 + 2.8 * p + blackout * 1.4 + moon * 5.0;
            accentLight.color.setHex(0x8ab8eb).lerp(cMoonBlue, blackout * 0.6).lerp(cGold, moon * 0.8);

            hemi.intensity = 0.3 + 0.95 * p + moon * 0.32;
            cTmp.setHex(0xe6cdb0).lerp(cMoonBlue, blackout * 0.7).lerp(cGold, moon * 0.62);
            cTmp2.setHex(0x5a4030).lerp(cHue, load * (0.25 + blackout * 0.38)).lerp(cHeat, heat * 0.45);
            hemi.color.copy(cTmp);
            hemi.groundColor.copy(cTmp2);

            const ledBoost = 1 + blackout * 0.85;
            spillA.color.copy(cHue).lerp(cGold, moon * 0.32);
            spillA.intensity = (1.0 + load * 7.2) * ledBoost;
            spillB.color.copy(cHue).lerp(cWarm, p * 0.25).lerp(cGold, moon * 0.4);
            spillB.intensity = (0.8 + load * 5.5) * ledBoost;

            const pulse = 0.62 + 0.38 * Math.sin(time * 4.5);
            if (moon > 0.05) {
              moodLight.position.set(0, 2.8, 0.2);
              moodLight.color.copy(cGold);
              moodLight.intensity = moon * (13.0 + 2.5 * Math.sin(time * 3.0));
            } else if (blackout > 0.05) {
              moodLight.position.set(-4.2, 2.35, 3.2);
              moodLight.color.copy(cRed);
              moodLight.intensity = blackout * 7.5 * pulse;
            } else if (heat > 0.05) {
              moodLight.position.set(0, 2.1, -1.5);
              moodLight.color.copy(cHeat);
              moodLight.intensity = heat * 6.0;
            } else {
              moodLight.intensity = 0;
            }

            mats.tubeLed.emissiveIntensity = 2.4 * p * hum + moon * 1.1;
            mats.tubeLed.emissive.setHex(0xfff1d6).lerp(cGold, moon * 0.7);
            mats.stringLed.emissiveIntensity = (1.9 * p + moon * 1.4) * (0.92 + 0.08 * Math.sin(time * 2.4));
            mats.stringLed.emissive.setHex(0xffc773).lerp(cGold, moon * 0.8);
            neonMat.opacity = p;
            accentLight.color.lerp(cDay, st.day * 0.85);
            accentLight.intensity += st.day * 6;
            mats.emergRed.emissiveIntensity = 0.2 + blackout * 4.2 * pulse;

            spillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            spillMat.opacity = (0.05 + load * 0.32) * (1 + blackout * 0.55);
            wallSpillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            wallSpillMat.opacity = (0.04 + load * 0.28) * (1 + blackout * 0.58);

            skyShaftMat.color.setHex(0x7cb0eb).lerp(cGold, moon * 0.85).lerp(cHeat, heat * 0.35);
            skyShaftMat.color.lerp(cDay, st.day);
            skyShaftMat.opacity = 0.04 + blackout * 0.10 + moon * 0.11 + st.day * 0.09;
            redGlowMat.opacity = blackout * 0.62 * pulse;

            cTmp.setHex(0x181f28)
              .lerp(new THREE.Color(0x090f1a), blackout * 0.75)
              .lerp(new THREE.Color(0x4d2514), heat * 0.74)
              .lerp(new THREE.Color(0x3a2c12), moon * 0.62);
            fog.color.copy(cTmp);
            fog.density = 0.015 + heat * 0.036 + blackout * 0.012;

            updateDust(dust, time, dt, heat, moon, p);
          }
        };
      }

      // ================================================================
      // ROOM 2: GUDANG DATA (12 x 8 x 7 m)
      // ================================================================
      function buildGudang(root, L) {
        const b = geomTools.createBatcher();
        const W = L.x; // 12
        const D = L.z; // 8
        const H = L.h; // 7

        const mats = {
          matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.08 }),
          steel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.78 }),
          darkSteel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.68 }),
          duct: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.84 }),
          highBay: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.2,
            emissive: new THREE.Color(0xeef6ff), emissiveIntensity: 2.2
          }),
          dataLine: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.25,
            emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.8
          }),
          emergRed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.25,
            emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.2
          })
        };

        // --- Polished Reflective Concrete Floor & Industrial Cladding Walls ---
        pool = pool || window.HEPast.pool(THREE); // the hall was a swimming pool once, and still has the tiles
        const floorMat = new THREE.MeshStandardMaterial({
          map: pool.floor, color: 0xc4d0d6, roughness: 0.24, metalness: 0.18
        });
        const wallMat = new THREE.MeshStandardMaterial({
          map: textures.warehouseWall(), roughness: 0.74, metalness: 0.24
        });
        const ceilMat = new THREE.MeshStandardMaterial({
          color: 0x1c232a, roughness: 0.82, metalness: 0.30
        });

        addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -Math.PI / 2, 0, 0, true);
        addTexturedPlane(root, W * 2, D * 2, ceilMat, 0, H, 0, Math.PI / 2, 0, 0, false);
        addTexturedPlane(root, W * 2, H, wallMat, 0, H / 2, -D, 0, 0, 0, true);
        addTexturedPlane(root, W * 2, H, wallMat, 0, H / 2, D, 0, Math.PI, 0, true);

        { const tile = new THREE.MeshStandardMaterial({ map: pool.wall, roughness: 0.3 }), dw = L.door.w / 2 + 0.2; for (const s of [-1, 1]) { panel(root, tile, D * 2, 2.1, s * (W - 0.02), 1.05, 0, -s * Math.PI / 2, 1.6, 0, 1.1); panel(root, tile, W - dw, 2.1, s * (W + dw) / 2, 1.05, D - 0.02, Math.PI, 1.6, 0, 1.1); } panel(root, tile, W * 2, 2.1, 0, 1.05, -D + 0.02, 0, 1.6, 0, 1.1); }
        // Left (-x) and Right (+x) walls split around high clerestory skyline windows:
        // z in [-6.6, 6.6], y in [4.75, 6.15]
        const wZ = 6.6, wY0 = 4.75, wY1 = 6.15;
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('night', city) });
        const darkOutMat = new THREE.MeshBasicMaterial({ color: 0x070d18 });

        for (const side of [-1, 1]) {
          const wx = side * W;
          const ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          // Below window
          addTexturedPlane(root, D * 2, wY0, wallMat, wx, wY0 / 2, 0, 0, ry, 0, true);
          // Above window
          addTexturedPlane(root, D * 2, H - wY1, wallMat, wx, (wY1 + H) / 2, 0, 0, ry, 0, false);
          // End pillars flanking ribbon window
          const endW = D - wZ;
          addTexturedPlane(root, endW, wY1 - wY0, wallMat, wx, (wY0 + wY1) / 2, -(wZ + D) / 2, 0, ry, 0, false);
          addTexturedPlane(root, endW, wY1 - wY0, wallMat, wx, (wY0 + wY1) / 2, (wZ + D) / 2, 0, ry, 0, false);

          // Exterior night skyline backdrop & mullions
          for (const m of [skyMat, dayMat('dayB')]) addTexturedPlane(root, 15.6, 2.4, m, side * (W + 1.8), (wY0 + wY1) / 2 + 0.1, 0, 0, ry, 0, false);
          addTexturedPlane(root, 1.9, 15.6, darkOutMat, side * (W + 0.95), wY1 + 0.55, 0, Math.PI / 2, 0, 0, false);
          addTexturedPlane(root, 1.9, 15.6, darkOutMat, side * (W + 0.95), wY0 - 0.45, 0, -Math.PI / 2, 0, 0, false);

          // Window frame & steel mullions
          b.box('darkSteel', 0.18, 0.12, wZ * 2 + 0.2, side * (W - 0.05), wY0, 0, 0x262e36);
          b.box('darkSteel', 0.18, 0.12, wZ * 2 + 0.2, side * (W - 0.05), wY1, 0, 0x262e36);
          for (let mz = -6.6; mz <= 6.61; mz += 2.2) {
            b.box('darkSteel', 0.14, wY1 - wY0, 0.09, side * (W - 0.04), (wY0 + wY1) / 2, mz, 0x2c353e);
          }
        }

        // --- Large Blank 16:9 Wall Screen on Back Wall (-z) ---
        // Width ~5.84m, Height 3.285m (exact 16:9), centered at y = 3.62, z = -7.86
        // 4 perimeter bezel bars around screen so there is ZERO z-fighting!
        const scrW = 5.84;
        const scrH = scrW * 9 / 16; // 3.285
        const scrY = 3.62;
        const scrZ = -D + 0.14; // -7.86

        // Recessed backing plate sits well behind screenMesh (front face at z = -7.93)
        b.box('darkSteel', scrW + 0.28, scrH + 0.24, 0.07, 0, scrY, -D + 0.035, 0x161c22);
        // 4 chunky perimeter bezel trim bars framing screenMesh cleanly
        b.bevel('darkSteel', scrW + 0.36, 0.14, 0.12, 0.025, 0, scrY + scrH / 2 + 0.07, -D + 0.11, 0x1f262e);
        b.bevel('darkSteel', scrW + 0.36, 0.14, 0.12, 0.025, 0, scrY - scrH / 2 - 0.07, -D + 0.11, 0x1f262e);
        b.bevel('darkSteel', 0.16, scrH + 0.02, 0.12, 0.025, -scrW / 2 - 0.08, scrY, -D + 0.11, 0x1f262e);
        b.bevel('darkSteel', 0.16, scrH + 0.02, 0.12, 0.025, scrW / 2 + 0.08, scrY, -D + 0.11, 0x1f262e);
        b.box('dataLine', scrW * 0.42, 0.03, 0.02, 0, scrY - scrH / 2 - 0.14, -D + 0.17, 0x7df9ff);

        const screenGeo = new THREE.PlaneGeometry(scrW, scrH);
        const screenMat = new THREE.MeshBasicMaterial({ map: textures.standbyScreen() });
        const screenMesh = new THREE.Mesh(screenGeo, screenMat);
        screenMesh.name = 'he_wall_screen';
        screenMesh.position.set(0, scrY, scrZ);
        root.add(screenMesh);

        // --- Structural Steel Roof Trusses & Wall Pilasters ---
        const trussZs = [-6.4, -3.2, 0, 3.2, 6.4];
        for (let i = 0; i < trussZs.length; i++) {
          const tz = trussZs[i];
          // Top & bottom chords
          b.box('darkSteel', W * 2, 0.18, 0.18, 0, H - 0.22, tz, 0x262f37);
          b.box('darkSteel', W * 2, 0.18, 0.18, 0, H - 1.25, tz, 0x2b343d);
          // Warren truss diagonals
          for (let tx = -11; tx <= 10.5; tx += 2.2) {
            b.box('steel', 0.09, 1.32, 0.09, tx + 0.55, H - 0.74, tz, 0x45515c, 0, 0, 0.66);
            b.box('steel', 0.09, 1.32, 0.09, tx + 1.65, H - 0.74, tz, 0x45515c, 0, 0, -0.66);
          }
        }
        // Longitudinal roof purlins
        for (const px of [-8.5, -4.2, 0, 4.2, 8.5]) {
          b.box('darkSteel', 0.14, 0.14, D * 2, px, H - 0.16, 0, 0x222a31);
        }

        // Flush steel wall pilasters along -x and +x placed cleanly in gaps between racks
        const pilZ = [-7.6, -5.1, -2.9, -0.7, 1.5, 3.7, 5.8, 7.6];
        for (const side of [-1, 1]) {
          for (let i = 0; i < pilZ.length; i++) {
            b.box('darkSteel', 0.14, H, 0.22, side * (W - 0.07), H / 2, pilZ[i], 0x273038);
          }
        }

        // --- Overhead Cable Trays with Glowing Fibre-Optic Data Lines ---
        // Running directly above the 4 rack rows (x = -2.7, 2.7, -11.3, 11.3 at y = 2.75)
        const trayXs = [-11.3, -2.7, 2.7, 11.3];
        for (let i = 0; i < trayXs.length; i++) {
          const tx = trayXs[i];
          const len = Math.abs(tx) > 5 ? 11.0 : 12.2;
          const cz = Math.abs(tx) > 5 ? -1.8 : -1.7;
          // Twin side rails + ladder rungs
          b.box('steel', 0.05, 0.10, len, tx - 0.24, 2.75, cz, 0x5f6d78);
          b.box('steel', 0.05, 0.10, len, tx + 0.24, 2.75, cz, 0x5f6d78);
          // Glowing fibre-optic data strip running along underside/side
          b.box('dataLine', 0.06, 0.035, len - 0.3, tx, 2.71, cz, 0x7df9ff);
          // Threaded suspension rods to roof trusses
          for (let rz = cz - len / 2 + 1.0; rz <= cz + len / 2 - 0.8; rz += 3.2) {
            b.cyl('steel', 0.014, 0.014, H - 2.8, 6, tx, (H + 2.75) / 2, rz, 0x4b5660);
          }
        }
        // High cross-aisle cable bridge connecting all rows at z = -4.2 and z = 1.6, y = 4.35
        for (const bz of [-4.2, 1.6]) {
          b.box('steel', 22.8, 0.12, 0.42, 0, 4.35, bz, 0x515e69);
          b.box('dataLine', 22.2, 0.04, 0.06, 0, 4.29, bz, 0x7df9ff);
        }

        // --- Galvanized HVAC Ventilation Ducts & Chilled-Water Risers ---
        for (const dx of [-6.8, 6.8]) {
          b.bevel('duct', 0.82, 0.62, 14.6, 0.05, dx, 5.05, -0.3, 0x8d99a3);
          // Flange joints & diffuser grilles
          for (let fz = -6.0; fz <= 5.5; fz += 2.8) {
            b.box('steel', 0.90, 0.70, 0.06, dx, 5.05, fz, 0x626f7a);
            b.box('darkSteel', 0.56, 0.05, 0.42, dx, 4.72, fz + 1.2, 0x222930);
          }
          // Vertical chilled-water pipes in back wall corners
          b.cyl('duct', 0.14, 0.14, 5.2, 12, dx * 1.18, 2.6, -D + 0.28, 0x3b7ca5);
          b.cyl('duct', 0.11, 0.11, 5.2, 12, dx * 1.18 + (dx < 0 ? 0.34 : -0.34), 2.6, -D + 0.28, 0xd47e3c);
        }

        // --- Center Cold-Aisle Perforated Floor Grates & Floor Guide Strips ---
        for (let gz = -6.8; gz <= 3.6; gz += 1.7) {
          b.box('darkSteel', 1.45, 0.012, 1.50, 0, 0.006, gz, 0x222a32);
          b.box('steel', 1.25, 0.014, 0.04, 0, 0.007, gz - 0.35, 0x4c5964);
          b.box('steel', 1.25, 0.014, 0.04, 0, 0.007, gz + 0.35, 0x4c5964);
        }
        // Recessed glowing corridor edge lines along x = ±1.78
        b.box('dataLine', 0.05, 0.01, 11.4, -1.78, 0.008, -1.6, 0x7df9ff);
        b.box('dataLine', 0.05, 0.01, 11.4, 1.78, 0.008, -1.6, 0x7df9ff);

        // --- Massive Industrial Roller Door at +z (x = 0, w = 4.2, h = 3.8) ---
        const dW = L.door.w, dH = L.door.h;
        const shutMat = new THREE.MeshStandardMaterial({
          map: textures.shutter(), roughness: 0.48, metalness: 0.68
        });
        addTexturedPlane(root, dW, dH, shutMat, 0, dH / 2, D - 0.05, 0, Math.PI, 0, true);
        b.box('darkSteel', 0.22, dH + 0.3, 0.22, -dW / 2 - 0.10, dH / 2, D - 0.09, 0x262e36);
        b.box('darkSteel', 0.22, dH + 0.3, 0.22, dW / 2 + 0.10, dH / 2, D - 0.09, 0x262e36);
        b.bevel('darkSteel', dW + 0.56, 0.56, 0.48, 0.05, 0, dH + 0.28, D - 0.24, 0x2e3740);
        // Yellow safety bollards flanking the loading bay door
        for (const bx of [-2.42, 2.42]) {
          b.cyl('matte', 0.10, 0.11, 1.05, 10, bx, 0.525, D - 0.42, 0xe8b030);
          b.cyl('darkSteel', 0.104, 0.104, 0.14, 10, bx, 0.78, D - 0.42, 0x1d2328);
        }
        // Emergency red exit bulkheads flanking the big door
        for (const ex of [-2.75, 2.75]) {
          b.bevel('darkSteel', 0.42, 0.18, 0.10, 0.02, ex, 4.18, D - 0.06, 0x22282e);
          b.bevel('emergRed', 0.34, 0.11, 0.08, 0.015, ex, 4.18, D - 0.09, 0xff3b30);
        }

        // --- Front-Corner Industrial Props (well clear of desk, breaker, delivery, racks) ---
        // Front-left (-11.4..-8.8, z: 5.8..7.6): UPS power cabinets & heavy cable drum
        b.bevel('darkSteel', 1.15, 2.05, 0.85, 0.03, -10.8, 1.025, 7.15, 0x2a333c);
        b.bevel('darkSteel', 1.15, 2.05, 0.85, 0.03, -9.55, 1.025, 7.15, 0x2f3942);
        b.box('dataLine', 0.42, 0.05, 0.03, -10.8, 1.72, 6.71, 0x43d9a3);
        b.box('dataLine', 0.42, 0.05, 0.03, -9.55, 1.72, 6.71, 0x43d9a3);
        // Wooden industrial cable reel
        b.cyl('matte', 0.48, 0.48, 0.06, 14, -8.55, 0.48, 6.85, 0xa87646, Math.PI / 2, 0.3, 0);
        b.cyl('matte', 0.48, 0.48, 0.06, 14, -8.38, 0.48, 7.26, 0xa87646, Math.PI / 2, 0.3, 0);
        b.cyl('darkSteel', 0.34, 0.34, 0.40, 14, -8.46, 0.48, 7.05, 0x1d2328, Math.PI / 2, 0.3, 0);

        // Front-right (8.8..11.4, z: 5.8..7.6): Shipping pallet, stacked server crates & safety cones
        b.box('matte', 1.55, 0.14, 1.25, 10.35, 0.07, 6.95, 0xa27446);
        b.bevel('matte', 0.68, 0.56, 0.56, 0.02, 10.02, 0.42, 7.02, 0xc49a63);
        b.bevel('matte', 0.64, 0.52, 0.56, 0.02, 10.74, 0.40, 6.96, 0xb58a54, 0, -0.06, 0);
        b.bevel('matte', 0.60, 0.46, 0.52, 0.02, 10.36, 0.92, 7.00, 0xc99f68, 0, 0.14, 0);
        // Orange safety cones
        b.cyl('matte', 0.04, 0.15, 0.46, 10, 9.15, 0.23, 6.45, 0xff7a2f);
        b.cyl('matte', 0.04, 0.15, 0.46, 10, 8.75, 0.23, 7.15, 0xff7a2f);

        // --- 8 Overhead Industrial High-Bay Lamps ---
        const lampCoords = [
          [-6.4, -4.0], [6.4, -4.0], [-6.4, 2.2], [6.4, 2.2],
          [0, -5.2], [0, -1.6], [0, 2.0], [0, 5.2]
        ];
        for (let i = 0; i < lampCoords.length; i++) {
          const [lx, lz] = lampCoords[i];
          b.cyl('darkSteel', 0.025, 0.025, 0.95, 6, lx, H - 0.55, lz, 0x3b454e);
          b.cyl('darkSteel', 0.24, 0.46, 0.26, 12, lx, H - 1.12, lz, 0x2c353e);
          b.cyl('highBay', 0.36, 0.36, 0.06, 12, lx, H - 1.24, lz, 0x232b33);
        }

        // Warehouse Signage (cleanly unobstructed below overhead cable trays)
        const sLoadMat = new THREE.MeshStandardMaterial({
          map: textures.sign('muat', '#1b2228', '#f3ece0', '#ffc93c', 'LOADING DOOR', 'DATA HALL', 'hazard'),
          roughness: 0.6
        });
        const sZoneMat = new THREE.MeshStandardMaterial({
          map: textures.sign('zona', '#1a242e', '#7df9ff', '#38bdf8', 'COLD AISLE', 'MAIN CORRIDOR'),
          roughness: 0.6
        });
        addTexturedPlane(root, 2.4, 0.88, sLoadMat, 0, 4.92, D - 0.05, 0, Math.PI, 0, false);
        addTexturedPlane(root, 2.1, 0.78, sZoneMat, -6.4, 2.38, -D + 0.05, 0, 0, 0, false);
        addTexturedPlane(root, 2.1, 0.78, sZoneMat, 6.4, 2.38, -D + 0.05, 0, 0, 0, false);

        b.build(mats, root, {
          darkSteel: { cast: true, receive: true },
          steel: { cast: false, receive: true },
          duct: { cast: false, receive: true },
          matte: { cast: true, receive: true }
        });

        // --- Rack Markings, Spill Planes & High-Bay Volumetric Cones ---
        const spillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.26,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        const wallSpillMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0x38bdf8, transparent: true, opacity: 0.20,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addRackMarkingsAndSpills(root, L, 'gudang', spillMat, wallSpillMat);

        // Soft volumetric shafts under the 4 center corridor high-bay lamps
        const coneMat = new THREE.MeshBasicMaterial({
          map: textures.shaft(), color: 0xd8eeff, transparent: true, opacity: 0.11,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        const coneGeo = new THREE.ConeGeometry(2.15, 4.8, 14, 1, true);
        for (const lz of [-5.2, -1.6, 2.0, 5.2]) {
          const cMesh = new THREE.Mesh(coneGeo.clone(), coneMat);
          cMesh.position.set(0, H - 3.65, lz);
          root.add(cMesh);
        }
        coneGeo.dispose();

        // Emergency red glows near door
        const redGlowMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0xff3024, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addTexturedPlane(root, 2.6, 2.6, redGlowMat, -2.75, 4.18, D - 0.18, 0, Math.PI, 0, false);
        addTexturedPlane(root, 2.6, 2.6, redGlowMat, 2.75, 4.18, D - 0.18, 0, Math.PI, 0, false);

        const dust = createDustSystem(root, L, 180, 703);

        // --- Real Lights (1 shadow-casting + 5 non-shadow = 6 max) ---
        const hemi = new THREE.HemisphereLight(0xaec8e8, 0x262e38, 0.65);
        root.add(hemi);

        const keyLight = new THREE.SpotLight(0xf0f6ff, 44.0, 32, 1.35, 0.72, 1.25);
        keyLight.position.set(0, H - 0.85, 0.4);
        keyLight.target.position.set(0, 0, -2.0);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.8;
        keyLight.shadow.camera.far = 26;
        keyLight.shadow.bias = -0.0008;
        root.add(keyLight);
        root.add(keyLight.target);

        // Rear aisle & wall-screen overhead fill
        const accentLight = new THREE.PointLight(0xb2d8ff, 16.0, 22, 1.25);
        accentLight.position.set(0, 5.1, -4.6);
        root.add(accentLight);

        // LED spill A (central corridor left-right glow)
        const spillA = new THREE.PointLight(0x38bdf8, 9.0, 18, 1.3);
        spillA.position.set(0, 1.9, -1.8);
        root.add(spillA);

        // LED spill B (front corridor & side banks)
        const spillB = new THREE.PointLight(0x38bdf8, 8.0, 18, 1.3);
        spillB.position.set(0, 2.2, 3.2);
        root.add(spillB);

        // Emergency red / Moon celebratory gold
        const moodLight = new THREE.PointLight(0xffd24a, 0.0, 26, 1.2);
        moodLight.position.set(0, 4.2, 5.2);
        root.add(moodLight);

        scene.background = new THREE.Color(0x0b1017);
        const fog = new THREE.FogExp2(0x121922, 0.011);
        scene.fog = fog;

        return {
          screen: screenMesh,
          update(time, dt, st) {
            const p = st.power, heat = st.heat, moon = st.moon, load = st.load;
            cHue.set(st.hue);
            const blackout = 1 - p;

            keyLight.intensity = (42.0 * p) + moon * 22.0;
            keyLight.color.setHex(0xeef5ff).lerp(cHeat, heat * 0.48).lerp(cGold, moon * 0.78);

            accentLight.intensity = (16.0 * p) + blackout * 3.5 + moon * 12.0;
            accentLight.color.setHex(0xadd6ff).lerp(cMoonBlue, blackout * 0.65).lerp(cGold, moon * 0.75);

            hemi.intensity = 0.28 + 0.40 * p + moon * 0.34;
            cTmp.setHex(0xa8c4e4).lerp(cMoonBlue, blackout * 0.72).lerp(cGold, moon * 0.65);
            cTmp2.setHex(0x28303a).lerp(cHue, load * (0.28 + blackout * 0.42)).lerp(cHeat, heat * 0.48);
            hemi.color.copy(cTmp);
            hemi.groundColor.copy(cTmp2);

            const ledBoost = 1 + blackout * 0.9;
            spillA.color.copy(cHue).lerp(cGold, moon * 0.35);
            spillA.intensity = (2.2 + load * 16.0) * ledBoost;
            spillB.color.copy(cHue).lerp(cGold, moon * 0.4);
            spillB.intensity = (1.8 + load * 12.5) * ledBoost;

            const pulse = 0.60 + 0.40 * Math.sin(time * 4.4);
            if (moon > 0.05) {
              moodLight.position.set(0, 4.6, 0.5);
              moodLight.color.copy(cGold);
              moodLight.intensity = moon * (30.0 + 5.0 * Math.sin(time * 3.2));
            } else if (blackout > 0.05) {
              moodLight.position.set(0, 4.2, 6.2);
              moodLight.color.copy(cRed);
              moodLight.intensity = blackout * 18.0 * pulse;
            } else if (heat > 0.05) {
              moodLight.position.set(0, 3.2, -1.5);
              moodLight.color.copy(cHeat);
              moodLight.intensity = heat * 14.0;
            } else {
              moodLight.intensity = 0;
            }

            // Emissive high-bays, data lines, emergency lights
            mats.highBay.emissiveIntensity = 2.4 * p + moon * 1.4;
            mats.highBay.emissive.setHex(0xeef6ff).lerp(cGold, moon * 0.8);

            const dataPulse = 0.82 + 0.18 * Math.sin(time * 3.6);
            mats.dataLine.emissive.copy(cHue).lerp(cRed, blackout * 0.35).lerp(cGold, moon * 0.85);
            mats.dataLine.emissiveIntensity = (0.7 + load * 2.0 + moon * 1.4) * dataPulse;

            mats.emergRed.emissiveIntensity = 0.25 + blackout * 4.5 * pulse;

            spillMat.color.copy(cHue).lerp(cGold, moon * 0.38);
            spillMat.opacity = (0.05 + load * 0.34) * (1 + blackout * 0.55);
            wallSpillMat.color.copy(cHue).lerp(cGold, moon * 0.38);
            wallSpillMat.opacity = (0.04 + load * 0.28) * (1 + blackout * 0.55);

            coneMat.color.setHex(0xd8eeff).lerp(cGold, moon * 0.85).lerp(cHeat, heat * 0.45);
            coneMat.opacity = (0.06 * p) + moon * 0.095;
            redGlowMat.opacity = blackout * 0.65 * pulse;

            cTmp.setHex(0x121922)
              .lerp(new THREE.Color(0x070c16), blackout * 0.75)
              .lerp(new THREE.Color(0x4a2212), heat * 0.74)
              .lerp(new THREE.Color(0x382a10), moon * 0.62);
            fog.color.copy(cTmp);
            fog.density = 0.010 + heat * 0.026 + blackout * 0.008;

            updateDust(dust, time, dt, heat, moon, p);
          }
        };
      }

      // ================================================================
      // ROOM 3: THE TOWER (26 x 18 x 5.2 m, glass on three sides, the town far below)
      // ================================================================
      function buildMenara(root, L) {
        const b = geomTools.createBatcher(), W = L.x, D = L.z, H = L.h, P = Math.PI, std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
        const mats = { matte: std({ roughness: 0.8 }), wood: std({ roughness: 0.6 }), metal: std({ roughness: 0.4, metalness: 0.6 }), gold: std({ roughness: 0.3, emissive: new THREE.Color(0xd8952a), emissiveIntensity: 0.35 }), line: std({ emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 1.6 }), lamp: std({ emissive: new THREE.Color(0xffe2b4), emissiveIntensity: 1.6 }), alarm: std({ emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.2 }) };
        const far = track(window.HEHeights.create(THREE, { city, night: textures.skyline('dusk', city), noon: textures.skyline('dayA', city), rng: makeRng(900 + city) })); root.add(far.group);

        // floor, ceiling and the only solid wall, where the elevator comes up
        const floorMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor(), color: 0x8496a8, roughness: 0.4 }), wallMat = new THREE.MeshStandardMaterial({ map: textures.plaster(), color: 0xe2dbd0, roughness: 0.9 }), ceilMat = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.9 });
        { const f = addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -P / 2, 0, 0, true), uv = f.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2.2); }
        addTexturedPlane(root, W * 2, D * 2, ceilMat, 0, H, 0, P / 2, 0, 0, false); panel(root, wallMat, W * 2, H, 0, H / 2, D, P, 2.6, 0, 0);

        // glass on three sides: slim posts, a low sill, a deep head beam
        const glassMat = new THREE.MeshBasicMaterial({ color: 0xbfe0f2, transparent: true, opacity: 0.045, depthWrite: false }), shineMat = new THREE.MeshBasicMaterial({ map: textures.shaft(), color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending });
        const side = (len, n, place) => { for (let i = 0; i <= n; i++) { const [x, z, ry] = place(-len / 2 + i * len / n); b.box('metal', 0.07, H, 0.16, x, H / 2, z, 0x20262b, 0, ry, 0); } const [x, z, ry] = place(0); b.box('metal', len, 0.16, 0.26, x, 0.08, z, 0x262d33, 0, ry, 0); b.box('metal', len, 0.03, 0.34, x, 0.175, z, 0x3a434a, 0, ry, 0); b.box('metal', len, 0.42, 0.24, x, H - 0.21, z, 0x20262b, 0, ry, 0); b.box('metal', len, 0.035, 0.09, x, 3.3, z, 0x20262b, 0, ry, 0); b.box('lamp', len - 0.3, 0.02, 0.03, x * 0.985, H - 0.43, z * 0.985, 0xffffff, 0, ry, 0); addTexturedPlane(root, len, H, glassMat, x, H / 2, z, 0, ry, 0, false).renderOrder = 2; };
        side(W * 2, 10, (u) => [u, -D + 0.08, 0]); side(D * 2, 7, (u) => [-W + 0.08, u, P / 2]); side(D * 2, 7, (u) => [W - 0.08, u, -P / 2]);
        for (const [x, z, ry] of [[-7.8, -D + 0.2, 0], [5.2, -D + 0.2, 0], [-W + 0.2, 1.2, P / 2], [W - 0.2, -2.6, -P / 2]]) addTexturedPlane(root, 1.5, H, shineMat, x, H / 2, z, 0, ry, -0.12, false).renderOrder = 3;

        // ceiling: oak slats and light bars over the aisles, rings over the front
        for (const x of [-6.3, 0, 6.3]) { for (let k = -5; k <= 5; k++) b.box('wood', 0.07, 0.12, 8.8, x + k * 0.17, H - 0.07, -3.5, 0x8a5f3c); b.box('metal', 0.16, 0.05, 8.4, x, H - 0.34, -3.5, 0x20262b); b.box('lamp', 0.1, 0.02, 8.3, x, H - 0.372, -3.5, 0xffffff); for (const z of [-7, -3.5, 0]) b.cyl('metal', 0.008, 0.008, 0.3, 5, x, H - 0.2, z, 0x20262b); }
        for (const [x, z, r, y] of [[0, 4.6, 1.25, 4.1], [0, 4.6, 0.8, 3.75], [-9.6, 5.4, 1.1, 3.9], [7, 5.4, 1.1, 3.9]]) { b.torus('metal', r, 0.035, 6, 44, x, y + 0.025, z, 0x20262b, P / 2); b.torus('lamp', r, 0.024, 6, 44, x, y - 0.008, z, 0xffffff, P / 2); for (let k = 0; k < 3; k++) { const a = k * P * 2 / 3; b.cyl('metal', 0.005, 0.005, H - y, 4, x + Math.cos(a) * r, (H + y) / 2, z + Math.sin(a) * r, 0x20262b); } }
        for (const x of [-6.3, 6.3]) { b.cyl('matte', 0.21, 0.21, H, 20, x, H / 2, 2.9, 0xd9d2c6); b.cyl('gold', 0.225, 0.225, 0.05, 20, x, 0.03, 2.9, 0xc08a35); b.cyl('gold', 0.225, 0.225, 0.05, 20, x, H - 0.03, 2.9, 0xc08a35); }

        // cable trays over the four islands, light lines beside the main aisle
        for (const x of [-9.2, -3.41, 3.41, 9.2]) { for (const s of [-1, 1]) b.box('metal', 0.04, 0.09, 8.6, x + s * 0.3, 2.78, -3.4, 0x59646c); for (let z = -7.5; z < 1; z += 0.6) b.box('metal', 0.6, 0.02, 0.05, x, 2.75, z, 0x59646c); b.box('line', 0.05, 0.03, 8.3, x, 2.72, -3.4, 0xffffff);}
        for (const x of [-1.95, 1.95]) b.box('line', 0.035, 0.008, 9.4, x, 0.006, -3.2, 0xffffff);

        // the elevator, between walnut slats
        { const dw = L.door.w, dh = L.door.h; for (let x = -3.05; x <= 3.06; x += 0.122) if (Math.abs(x) > dw / 2 + 0.14) b.box('wood', 0.062, H, 0.05, x, H / 2, D - 0.03, 0x5c3b27); b.box('wood', dw + 0.4, H - dh - 0.1, 0.05, 0, (H + dh + 0.1) / 2, D - 0.03, 0x4a2f20);
          b.box('metal', dw + 0.3, 0.14, 0.14, 0, dh + 0.07, D - 0.08, 0x8b969d); for (const s of [-1, 1]) { b.box('metal', 0.14, dh, 0.14, s * (dw / 2 + 0.07), dh / 2, D - 0.08, 0x8b969d); b.box('metal', dw / 2 - 0.012, dh, 0.05, s * dw / 4, dh / 2, D - 0.04, 0xb9c2c7); b.box('metal', dw / 2 - 0.3, dh - 0.5, 0.012, s * dw / 4, dh / 2, D - 0.07, 0xcfd6da); }
          b.box('matte', 0.62, 0.26, 0.05, 0, dh + 0.42, D - 0.06, 0x14181b); b.box('metal', 0.09, 0.2, 0.03, 1.62, 1.15, D - 0.06, 0xc6ced2); b.cyl('lamp', 0.022, 0.022, 0.02, 12, 1.62, 1.18, D - 0.08, 0xffffff, P / 2);
          const fl = track(textures.floorNo()), m = addTexturedPlane(root, 0.52, 0.2, new THREE.MeshBasicMaterial({ map: fl, toneMapped: false }), 0, dh + 0.42, D - 0.088, 0, P, 0, false); m.name = 'floorno'; for (const s of [-1, 1]) b.bevel('alarm', 0.3, 0.08, 0.06, 0.012, s * 1.1, dh + 0.42, D - 0.07, 0xff3b30); }

        // lounge on the left: a wall screen, a corner sofa, a low table
        const sw = 4.1, sh = sw * 9 / 16, sx = -9.35, sy = 2.35; b.box('metal', sw + 0.12, sh + 0.12, 0.05, sx, sy, D - 0.03, 0x15191c); b.box('line', sw * 0.6, 0.02, 0.02, sx, sy - sh / 2 - 0.12, D - 0.05, 0xffffff);
        const screen = addTexturedPlane(root, sw, sh, new THREE.MeshBasicMaterial({ map: textures.standbyScreen() }), sx, sy, D - 0.062, 0, P, 0, false); screen.name = 'he_wall_screen';
        b.bevel('wood', 3.4, 0.34, 0.42, 0.02, sx, 0.4, D - 0.24, 0x6b452c); for (const s of [-1.5, 1.5]) b.box('metal', 0.05, 0.24, 0.36, sx + s, 0.12, D - 0.24, 0x20262b); for (let k = 0; k < 3; k++) b.box('wood', 1.06, 0.27, 0.012, sx - 1.12 + k * 1.12, 0.4, D - 0.455, 0x7d5335); plant(b, sx - 1.45, 0.57, D - 0.24, 0.15, 71); b.bevel('matte', 0.3, 0.05, 0.2, 0.01, sx + 1.2, 0.6, D - 0.26, 0x2d5b8f); b.bevel('matte', 0.27, 0.04, 0.19, 0.01, sx + 1.2, 0.645, D - 0.26, 0xc99a3c);
        const rugM = new THREE.MeshStandardMaterial({ map: textures.rug(), roughness: 0.95 }); addTexturedPlane(root, 4.6, 3, rugM, -9.6, 0.012, 5.7, -P / 2, 0, 0, true).name = 'rug';
        { const c = 0x3f5d66, c2 = 0x4c6e78, X = -9.6, Z = 4.35; b.bevel('matte', 3.2, 0.3, 0.92, 0.05, X, 0.27, Z, c); b.bevel('matte', 3.2, 0.5, 0.24, 0.06, X, 0.6, Z - 0.36, c); for (let k = 0; k < 3; k++) { b.bevel('matte', 0.92, 0.17, 0.66, 0.05, X - 0.96 + k * 0.96, 0.5, Z + 0.1, c2); b.bevel('matte', 0.86, 0.36, 0.16, 0.05, X - 0.96 + k * 0.96, 0.74, Z - 0.2, c2, -0.14); } for (const s of [-1, 1]) b.bevel('matte', 0.2, 0.46, 0.92, 0.05, X + s * 1.62, 0.42, Z, c);
          b.bevel('matte', 0.92, 0.3, 1.5, 0.05, X - 1.9, 0.27, Z + 1.4, c); b.bevel('matte', 0.8, 0.17, 1.4, 0.05, X - 1.86, 0.5, Z + 1.4, c2); b.bevel('matte', 0.24, 0.5, 1.5, 0.05, X - 2.26, 0.6, Z + 1.4, c); b.bevel('matte', 0.4, 0.36, 0.14, 0.05, X + 1.22, 0.76, Z - 0.08, 0xd9a441, -0.2, -0.2, 0.1); b.bevel('matte', 0.4, 0.36, 0.14, 0.05, X - 1.3, 0.76, Z - 0.08, 0xc8674a, -0.2, 0.25, -0.1);
          b.cyl('wood', 0.62, 0.62, 0.05, 28, X + 0.2, 0.4, Z + 1.55, 0x7d5335); for (let k = 0; k < 3; k++) b.cyl('metal', 0.018, 0.014, 0.38, 6, X + 0.2 + Math.cos(k * 2.1) * 0.4, 0.19, Z + 1.55 + Math.sin(k * 2.1) * 0.4, 0x20262b); b.cyl('matte', 0.04, 0.035, 0.09, 12, X + 0.4, 0.47, Z + 1.4, 0xe9e4da); b.bevel('matte', 0.3, 0.025, 0.22, 0.006, X + 0.05, 0.44, Z + 1.65, 0xb5321c, 0, 0.4); }

        // coffee corner on the right, a telescope at the glass, plants, and a big coin at the end of the aisle
        { const X = 10.2, Z = D - 0.34; b.bevel('wood', 2.6, 0.86, 0.56, 0.02, X, 0.45, Z, 0x6b452c); b.bevel('matte', 2.7, 0.05, 0.62, 0.012, X, 0.91, Z, 0xe6e0d4); for (let k = 0; k < 4; k++) { b.box('wood', 0.61, 0.74, 0.015, X - 0.96 + k * 0.64, 0.46, Z - 0.285, 0x7d5335); b.box('metal', 0.2, 0.012, 0.02, X - 0.96 + k * 0.64, 0.76, Z - 0.3, 0xc6ced2); }
          b.bevel('metal', 0.36, 0.42, 0.34, 0.02, X - 0.8, 1.15, Z, 0x2a3035); b.box('metal', 0.28, 0.05, 0.14, X - 0.8, 1.2, Z - 0.2, 0xc6ced2); b.cyl('metal', 0.014, 0.014, 0.08, 6, X - 0.8, 1.14, Z - 0.22, 0xc6ced2); b.cyl('matte', 0.032, 0.026, 0.06, 10, X - 0.8, 0.97, Z - 0.22, 0xf4f0e6); b.box('lamp', 0.03, 0.012, 0.01, X - 0.72, 1.31, Z - 0.175, 0xffffff); for (let k = 0; k < 4; k++) b.cyl('matte', 0.036, 0.03, 0.075, 10, X - 0.38 + k * 0.1, 0.975, Z + 0.08, [0xc8674a, 0xe9e4da, 0x3f5d66, 0xd9a441][k]); plant(b, X + 0.95, 0.935, Z, 0.17, 72); b.sphere('matte', 0.16, 14, 7, X + 0.4, 0.98, Z, 0xd9d2c6, 1, 0.4, 1); for (let k = 0; k < 4; k++) b.sphere('matte', 0.045, 8, 6, X + 0.33 + k * 0.05, 1.05, Z + (k % 2 ? 0.04 : -0.04), [0xd9603b, 0xe0a63a, 0x8fae4a, 0xd9603b][k]);
          b.box('wood', 1.9, 0.045, 0.22, X, 2.1, D - 0.12, 0x6b452c); for (let k = 0; k < 9; k++) b.bevel('matte', 0.05 + (k % 3) * 0.012, 0.24 + (k * 7 % 4) * 0.02, 0.17, 0.006, X - 0.8 + k * 0.078, 2.245, D - 0.13, [0xb5321c, 0x2d5b8f, 0xe0b63a, 0x3f6d4c, 0xe9e4da][k % 5]); plant(b, X + 0.45, 2.12, D - 0.14, 0.13, 73); }
        { const X = 11.7, Z = 2.9; for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; b.cyl('wood', 0.022, 0.016, 1.16, 8, X + Math.cos(a) * 0.2, 0.55, Z + Math.sin(a) * 0.2, 0x7d5335, -Math.sin(a) * 0.34, 0, Math.cos(a) * 0.34); } b.sphere('gold', 0.06, 12, 8, X, 1.12, Z, 0xc08a35); b.cyl('metal', 0.07, 0.055, 0.8, 16, X + 0.05, 1.24, Z, 0xe9e4da, 0, 0, -1.42); b.cyl('gold', 0.08, 0.08, 0.05, 16, X + 0.44, 1.3, Z, 0xc08a35, 0, 0, -1.42); b.cyl('gold', 0.035, 0.035, 0.14, 12, X - 0.4, 1.17, Z, 0xc08a35, 0, 0, -1.42); }
        for (const [x, z, s] of [[-12.2, 8.2, 81], [12.2, 5.4, 82], [-12.2, 2.9, 83], [12.2, -8.2, 84], [-12.2, -8.2, 85]]) { b.cyl('matte', 0.3, 0.24, 0.5, 18, x, 0.25, z, 0xe6e0d4); b.cyl('matte', 0.27, 0.27, 0.02, 14, x, 0.5, z, 0x3a2a20); b.cyl('wood', 0.02, 0.03, 0.9, 6, x, 0.9, z, 0x6b4a33); const q = makeRng(s); for (let k = 0; k < 26; k++) { const a = q() * 6.28, r = 0.12 + q() * 0.42; b.sphere('matte', 0.17, 6, 4, x + Math.cos(a) * r, 0.95 + q() * 0.95, z + Math.sin(a) * r, [0x3f7d46, 0x4f9152, 0x356b3f, 0x68a55c][k % 4], 1, 0.35 + q() * 0.4, 1); } }
        { const Z = -D + 0.95; b.cyl('matte', 0.36, 0.42, 0.5, 24, 0, 0.25, Z, 0x2a3035); b.cyl('gold', 0.375, 0.375, 0.03, 24, 0, 0.5, Z, 0xc08a35); b.cyl('metal', 0.03, 0.03, 0.14, 8, 0, 0.58, Z, 0x8b969d); b.cyl('gold', 0.46, 0.46, 0.09, 36, 0, 1.08, Z, 0xe0a63a, P / 2); b.torus('gold', 0.46, 0.055, 8, 40, 0, 1.08, Z, 0xf2c14e); for (const s of [-1, 1]) { b.box('gold', 0.085, 0.46, 0.14, s * 0.13, 1.08, Z, 0xffd972); } b.box('gold', 0.2, 0.085, 0.14, 0, 1.08, Z, 0xffd972); }

        b.build(mats, root, { matte: { cast: true, receive: true }, wood: { cast: true, receive: true }, metal: { cast: false, receive: true }, gold: { cast: true, receive: true }, line: { receive: false }, lamp: { receive: false } });

        const add = (o) => new THREE.MeshBasicMaterial({ map: textures.glow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o }), spillMat = add({ color: 0x38bdf8, opacity: 0.2 }), sunMat = add({ color: 0xffdfae, opacity: 0 }), coinMat = add({ color: 0xffc560, opacity: 0.22 }); addRackMarkingsAndSpills(root, L, 'gudang', spillMat, spillMat);
        for (const [x, z, w, h] of [[-W + 1.7, -1, 5, 17], [W - 1.7, -1, 5, 17], [0, -D + 1.4, 22, 4]]) addTexturedPlane(root, w, h, sunMat, x, 0.02, z, -P / 2, 0, 0, false); addTexturedPlane(root, 2.4, 2.4, coinMat, 0, 1.08, -D + 0.8, 0, 0, 0, false);
        const dust = createDustSystem(root, L, 90, 911);

        // one light with shadows and four without
        const hemi = new THREE.HemisphereLight(0xdfe3f0, 0x4a3a30, 0.6); root.add(hemi);
        const key = new THREE.SpotLight(0xffe9cc, 40, 34, 1.36, 0.8, 1.2); key.position.set(0, H - 0.4, 2.2); key.target.position.set(0, 0, 0.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.6; key.shadow.camera.far = 24; key.shadow.bias = -0.0008; root.add(key, key.target);
        const lamp = (c, i, r, x, y, z) => { const l = new THREE.PointLight(c, i, r, 1.3); l.position.set(x, y, z); root.add(l); return l; }, left = lamp(0xffdcae, 12, 16, -9.6, 3.5, 4.6), right = lamp(0xffdcae, 12, 16, 8, 3.5, 4.6), back = lamp(0xffe6c8, 12, 20, 0, 4, -5), glowL = lamp(0x38bdf8, 8, 12, -6.3, 1.7, -3.4), glowR = lamp(0x38bdf8, 8, 12, 6.3, 1.7, -3.4);
        const bg = scene.background = new THREE.Color(0x141a24), fog = scene.fog = new THREE.FogExp2(0x1a1f28, 0.006);
        return { screen, update(time, dt, st) {
          const { power: p, heat, moon, load, day } = st, dk = 1 - p, pulse = 0.6 + 0.4 * Math.sin(time * 4.4); cHue.set(st.hue); far.update(time, day);
          key.intensity = 38 * p + moon * 18; key.color.setHex(0xffe9cc).lerp(cHeat, heat * 0.45).lerp(cGold, moon * 0.7); for (const l of [left, right, back]) { l.intensity = 23 * p + dk * 4 + moon * 14; l.color.setHex(0xffdcae).lerp(cMoonBlue, dk * 0.7).lerp(cGold, moon * 0.7); }
          hemi.intensity = 0.34 + 0.75 * p + moon * 0.3; hemi.color.setHex(0xdfe3f0).lerp(cMoonBlue, dk * 0.7).lerp(cGold, moon * 0.6); hemi.groundColor.setHex(0x4a3a30).lerp(cHue, load * 0.2).lerp(cHeat, heat * 0.45);
          for (const l of [glowL, glowR]) { l.color.copy(cHue).lerp(cGold, moon * 0.4).lerp(cRed, dk > 0.05 ? 0.3 : 0); l.intensity = (1.6 + load * 11) * (1 + dk * 0.8); }
          mats.lamp.emissiveIntensity = 0.08 + 1.5 * p + moon; mats.lamp.emissive.setHex(0xffe2b4).lerp(cGold, moon * 0.7).lerp(cHeat, heat * 0.4); mats.line.emissive.copy(cHue).lerp(cRed, dk * 0.4).lerp(cGold, moon * 0.85); mats.line.emissiveIntensity = (0.7 + load * 1.6 + moon) * (0.86 + 0.14 * Math.sin(time * 3.2)); mats.alarm.emissiveIntensity = 0.15 + dk * 4 * pulse; mats.gold.emissiveIntensity = 0.3 + moon * 0.6;
          spillMat.color.copy(cHue).lerp(cGold, moon * 0.4); spillMat.opacity = (0.05 + load * 0.26) * (1 + dk * 0.5) * (1 - day * 0.4); sunMat.opacity = day * 0.34; sunMat.color.copy(cDay); shineMat.opacity = 0.025 + day * 0.05; coinMat.opacity = 0.18 + moon * 0.4;
          bg.copy(far.haze); fog.color.setHex(0x1a1f28).lerp(cHeat, heat * 0.25); fog.density = 0.004 + heat * 0.022; updateDust(dust, time, dt, heat, moon, p); } };
      }

      // ---------------- Public API ----------------
      // the same pattern nearly without its own colour, so that paint keeps the tone it was sold with
      const plain = (map) => { const i = map.image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.88; g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height); const t = map.clone(); t.source = new THREE.Source(c); t.needsUpdate = true; return { map: t, avg: average(c) }; };
      const average = (img) => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0], k = new THREE.Color(); for (let i = 0; i < d.length; i += 4) { k.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); s[0] += k.r; s[1] += k.g; s[2] += k.b; } return s.map((v) => Math.max(0.004, v / 256)); }; // mean colour in linear light
      const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

      return {
        sky: (noon) => textures.skyline(noon ? 'dayA' : 'dusk', city), // the painted view, for the street
        stage(index, where) {
          city = where || 0; snow = null; clearRoom();
          if (daySky) { daySky.dispose(); daySky = null; }
          const layouts = window.HELayout;
          if (!layouts || !layouts.length) throw new Error('window.HELayout not loaded');
          const idx = Math.max(0, Math.min(layouts.length - 1, index | 0));
          const L = layouts[idx];

          const root = new THREE.Group();
          root.name = 'HEWorldRoot_' + L.id;
          scene.add(root);
          currentRoot = root;

          if (idx === 0) currentCtrl = buildKamar(root, L);
          else if (idx === 1) currentCtrl = buildGarasi(root, L);
          else if (idx === 2) currentCtrl = buildGudang(root, L);
          else currentCtrl = buildMenara(root, L);
          // what the last tenant left behind
          { const was = window.HEPast.add(THREE, idx, { root, b: geomTools.createBatcher(), L, plane: addTexturedPlane, track }), upd = currentCtrl.update; currentCtrl.update = (time, dt, st) => { upd(time, dt, st); was(time, st.hour, st.power); }; }

          const look = window.HECity.CITY[city];
          { const t = (look.tint || [])[idx], walls = [textures.plaster(), textures.brick(), textures.warehouseWall()], floors = [textures.garageFloor(), textures.woodFloor(), textures.warehouseFloor(), pool && pool.floor], seen = new Set(), own = root.userData.paint = { wall: [], floor: [] }; root.traverse((o) => { const m = o.material; if (!m || !m.map || seen.has(m)) return; const k = walls.includes(m.map) ? 'wall' : floors.includes(m.map) ? 'floor' : null; if (!k) return; seen.add(m); if (t) m.color.setRGB(m.color.r * t[k][0], m.color.g * t[k][1], m.color.b * t[k][2]); if (!m.userData.up) own[k].push([m, m.color.clone(), m.map]); }); }
          if (look.snow) { // flakes between the glass and the view
            const n = [170, 170, 260, 900][idx], p = new Float32Array(n * 3), spot = (i) => { const u = Math.random(), v = Math.random(); if (idx === 0) { p[i] = -L.x - 0.2 - u * 1.1; p[i + 2] = 0.4 + v * 2.4; } else if (idx === 1) { p[i] = (u * 2 - 1) * L.x; p[i + 2] = -L.z - 0.3 - v * 1.7; } else if (idx === 2) { p[i] = (i % 2 ? 1 : -1) * (L.x + 0.3 + u * 1.3); p[i + 2] = (v * 2 - 1) * 6.6; } else if (i % 9 < 3) { p[i] = (v * 2 - 1) * 16; p[i + 2] = -L.z - 0.4 - u * 5; } else { p[i] = (i % 2 ? 1 : -1) * (L.x + 0.4 + u * 5); p[i + 2] = (v * 2 - 1) * 12; } }, lo = [0.8, 0.7, 4.5, -2.5][idx], hi = [2.5, 4.3, 6.4, 6.5][idx];
            for (let i = 0; i < n * 3; i += 3) { spot(i); p[i + 1] = lo + Math.random() * (hi - lo); }
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: textures.dot(), color: 0xf4f9ff, size: idx ? 0.06 : 0.035, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); pts.frustumCulled = false; root.add(pts);
            snow = (time, dt) => { for (let i = 0; i < p.length; i += 3) { p[i + 1] -= dt * (0.35 + (i % 7) * 0.05); p[i] += Math.sin(time + i) * dt * 0.08; if (p[i + 1] < lo) { spot(i); p[i + 1] = hi; } } geo.attributes.position.needsUpdate = true; };
          }

          // Apply initial default normal lighting immediately
          this.update(0, 0.016, { power: 1, heat: 0, moon: 0, hue: '#38bdf8', load: 0.35 });

          return { screen: currentCtrl ? currentCtrl.screen : null };
        },

        // what the decor shop changes: colours of walls and floor (null keeps the room's own), and which built-in things give way
        decor({ wall, floor, rug, neon, poster }) {
          if (!currentRoot) return; const own = currentRoot.userData.paint;
          for (const [k, hex] of [['wall', wall], ['floor', floor]]) for (const [m, base, map] of own[k]) { if (hex == null) { m.color.copy(base); m.map = map; continue; } const q = m.userData.plain ||= plain(map), a = q.avg; m.map = q.map; const t = new THREE.Color(hex); m.color.setRGB(Math.min(9, t.r / a[0]), Math.min(9, t.g / a[1]), Math.min(9, t.b / a[2])); }
          currentRoot.traverse((o) => { if (o.name === 'rug') o.visible = !rug; if (o.name === 'neon') o.visible = !neon; if (o.name === 'poster') o.visible = !poster; });
        },

        update(time, dt, state) {
          if (!currentCtrl) return;
          const s = state || {};
          const cleanDt = Math.min(0.1, Math.max(0, dt || 0.016));
          const power = s.power == null ? 1 : clamp01(s.power);
          const heat = s.heat == null ? 0 : clamp01(s.heat);
          const moon = s.moon == null ? 0 : clamp01(s.moon);
          const load = s.load == null ? 0.35 : clamp01(s.load);
          const hue = typeof s.hue === 'string' && s.hue ? s.hue : '#38bdf8';

          const day = clamp01(s.day || 0), low = 1 - Math.abs(day * 2 - 1);
          cDay.copy(cSun).lerp(cDawn, low * 0.8);
          if (snow) snow(time || 0, cleanDt);
          currentCtrl.update(time || 0, cleanDt, { power, heat, moon, load, hue, day, hour: s.hour == null ? 10.15 : s.hour });
          if (daySky) { daySky.opacity = day; daySky.color.setRGB(1, 1, 1).lerp(cDawn, low * 0.55); }
          if (!currentRoot.userData.hemi) currentRoot.traverse((o) => { if (o.isHemisphereLight) currentRoot.userData.hemi = o; });
          const sky = currentRoot.userData.hemi;
          if (sky && day > 0) { sky.intensity += day * 0.75; sky.color.lerp(cDay, day * 0.6); }

          if (renderer) {
            renderer.toneMappingExposure = 1.08 + power * 0.05 + moon * 0.14 - heat * 0.04;
          }
        }
      };
    }
  };
})();
