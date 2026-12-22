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
          g.fillStyle = '#8b5e36';
          g.fillRect(0, 0, 256, 256);
          g.strokeStyle = '#4e331c';
          g.lineWidth = 8;
          g.strokeRect(4, 4, 248, 248);
          g.fillStyle = '#23170d';
          for (let y = 18; y < 244; y += 16) {
            for (let x = 18; x < 244; x += 16) {
              g.beginPath();
              g.arc(x, y, 2.4, 0, Math.PI * 2);
              g.fill();
            }
          }
          return wrapTex(c, 1, 1);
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

      // Night / dusk city skyline outside windows
      skyline(kind) {
        return get('skyline_' + kind, () => {
          const noon = kind === 'dayA' || kind === 'dayB'; if (noon) kind = kind === 'dayA' ? 'dusk' : 'night';
          const rng = makeRng(kind === 'dusk' ? 601 : 602);
          const c = makeCanvas(512, 256);
          const g = c.getContext('2d');

          const sky = g.createLinearGradient(0, 0, 0, 256);
          if (kind === 'dusk') {
            sky.addColorStop(0, '#0f182c');
            sky.addColorStop(0.48, '#233558');
            sky.addColorStop(0.76, '#5c465c');
            sky.addColorStop(0.95, '#b86c52');
            sky.addColorStop(1, '#d9935a');
          } else {
            sky.addColorStop(0, '#060c18');
            sky.addColorStop(0.55, '#10203a');
            sky.addColorStop(0.86, '#1c3354');
            sky.addColorStop(1, '#263f5e');
          }
          if (noon) { const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, '#5f97c9'); d.addColorStop(0.7, '#b4d0df'); d.addColorStop(1, '#e3e2d2'); g.fillStyle = d; } else g.fillStyle = sky;
          g.fillRect(0, 0, 512, 256);

          // Stars
          for (let i = 0; i < 75; i++) {
            g.fillStyle = `rgba(235,244,255,${(0.25 + rng() * 0.65) * (noon ? 0 : 1)})`;
            const sz = rng() > 0.85 ? 2 : 1.2;
            g.fillRect(rng() * 512, rng() * 110, sz, sz);
          }

          // Crescent / soft moon
          const mx = kind === 'dusk' ? 390 : 120;
          const my = 46;
          const mg = g.createRadialGradient(mx, my, 4, mx, my, 42);
          mg.addColorStop(0, 'rgba(255,245,214,0.85)');
          mg.addColorStop(0.35, 'rgba(210,228,255,0.22)');
          mg.addColorStop(1, 'rgba(0,0,0,0)');
          if (noon) { // clouds instead of the moon
            for (let i = 0; i < 26; i++) { const k = i % 4, x = [70, 210, 330, 460][k] + (i * 37 % 70) - 35, y = [44, 74, 34, 88][k] + (i * 13 % 18); g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(x, y, 26 + i % 5 * 5, 7 + i % 3 * 3, 0, 0, Math.PI * 2); g.fill(); }
          } else {
          g.fillStyle = mg;
          g.beginPath();
          g.arc(mx, my, 42, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fff5d6';
          g.beginPath();
          g.arc(mx, my, 11, 0, Math.PI * 2);
          g.fill();
          }

          // Distant silhouette buildings
          let bx = 0;
          while (bx < 512) {
            const bw = 20 + Math.floor(rng() * 34);
            const bh = (kind === 'dusk' ? 50 : 65) + Math.floor(rng() * (kind === 'dusk' ? 95 : 125));
            const by = 256 - bh;
            g.fillStyle = noon ? ['#7f8d98', '#93897f', '#6f8190', '#a09b92'][(bx * 7 | 0) % 4] : kind === 'dusk' ? '#161b29' : '#0b1220';
            g.fillRect(bx, by, bw - 2, bh);

            // Lit windows
            for (let wy = by + 8; wy < 246; wy += 10) {
              for (let wx = bx + 4; wx < bx + bw - 8; wx += 7) {
                if (rng() > 0.52) {
                  const warm = rng() > 0.3;
                  g.fillStyle = noon ? 'rgba(52,70,86,0.55)' : warm ? 'rgba(255,208,125,0.85)' : 'rgba(125,215,255,0.72)';
                  g.fillRect(wx, wy, 4, 5);
                }
              }
            }
            bx += bw;
          }

          // Foreground low silhouettes
          g.fillStyle = noon ? '#4c5650' : '#090d14';
          for (let i = 0; i < 14; i++) {
            const fx = i * 40 - 10;
            const fh = 24 + rng() * 36;
            g.fillRect(fx, 256 - fh, 46, fh);
          }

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
            if (L.id !== 'gudang' || Math.abs(r.x) > 8) {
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
      let daySky = null;
      function dayMat(kind) {
        if (!daySky) daySky = new THREE.MeshBasicMaterial({ map: textures.skyline(kind), transparent: true, opacity: 0, depthWrite: false });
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
      // ROOM 0: KAMAR KOS (3.4 x 2.6 x 2.7 m)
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
          stringLed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.3,
            emissive: new THREE.Color(0xffc773), emissiveIntensity: 1.9
          }),
          emergRed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.3,
            emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.1
          })
        };

        // --- Architectural Shell (Floor, Ceiling, 4 Walls with true window cutout on -x) ---
        const floorMat = new THREE.MeshStandardMaterial({
          map: textures.woodFloor(), roughness: 0.62, metalness: 0.05
        });
        const wallMat = new THREE.MeshStandardMaterial({
          map: textures.plaster(), roughness: 0.90, metalness: 0.02
        });
        const ceilMat = new THREE.MeshStandardMaterial({
          color: 0xd9cdb8, roughness: 0.94, metalness: 0.0
        });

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
        addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -Math.PI / 2, 0, 0, true);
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

        // Curtain rod & pulled-back warm cloth drapes
        b.cyl('metal', 0.012, 0.012, ww + 0.36, 8, -W + 0.06, winY1 + 0.11, wcz, 0x3b434a, Math.PI / 2, 0, 0);
        b.bevel('fabric', 0.06, wh + 0.28, 0.22, 0.02, -W + 0.06, wcy - 0.04, winZ0 - 0.04, 0xb56b4d);
        b.bevel('fabric', 0.06, wh + 0.28, 0.22, 0.02, -W + 0.06, wcy - 0.04, winZ1 + 0.04, 0xb56b4d);
        // Small terracotta pot + plant on window sill
        b.cyl('matte', 0.055, 0.04, 0.09, 10, -W + 0.05, winY0 + 0.055, winZ0 + 0.18, 0xb85c3c);
        b.sphere('matte', 0.065, 8, 6, -W + 0.05, winY0 + 0.13, winZ0 + 0.18, 0x4e8c54, 1, 1.2, 1);
        b.sphere('matte', 0.048, 8, 6, -W + 0.06, winY0 + 0.15, winZ0 + 0.23, 0x62a460);

        // Exterior Dusk Skyline Box (real parallax behind window!)
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('dusk') });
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
        // Baseboards around perimeter (skipping door opening x in [-2.2, -1.2] on +z)
        b.box('wood', W * 2, 0.10, 0.025, 0, 0.05, -D + 0.013, 0x6c462c);
        b.box('wood', 0.025, 0.10, D * 2, -W + 0.013, 0.05, 0, 0x6c462c);
        b.box('wood', 0.025, 0.10, D * 2, W - 0.013, 0.05, 0, 0x6c462c);
        b.box('wood', 1.2, 0.10, 0.025, -2.8, 0.05, D - 0.013, 0x6c462c);
        b.box('wood', 4.6, 0.10, 0.025, 1.1, 0.05, D - 0.013, 0x6c462c);

        // Crown moulding & ceiling cross-beams
        b.box('wood', W * 2, 0.07, 0.06, 0, H - 0.035, -D + 0.03, 0x7b5336);
        b.box('wood', W * 2, 0.07, 0.06, 0, H - 0.035, D - 0.03, 0x7b5336);
        b.box('wood', 0.06, 0.07, D * 2, -W + 0.03, H - 0.035, 0, 0x7b5336);
        b.box('wood', 0.06, 0.07, D * 2, W - 0.03, H - 0.035, 0, 0x7b5336);
        for (let bx = -1.7; bx <= 1.7; bx += 1.7) {
          b.box('wood', 0.11, 0.09, D * 2, bx, H - 0.045, 0, 0x6b462d);
        }

        // --- Door on +z wall at x = -1.7 (w = 1.0, h = 2.1) ---
        const dx = L.door.x;
        // Door frame
        b.bevel('wood', 0.08, 2.16, 0.09, 0.012, dx - 0.52, 1.08, D - 0.03, 0x5c3a24);
        b.bevel('wood', 0.08, 2.16, 0.09, 0.012, dx + 0.52, 1.08, D - 0.03, 0x5c3a24);
        b.bevel('wood', 1.12, 0.09, 0.09, 0.012, dx, 2.14, D - 0.03, 0x5c3a24);
        // Recessed wood door leaf with raised panels
        b.box('wood', 0.96, 2.08, 0.04, dx, 1.04, D - 0.02, 0x855534);
        b.bevel('wood', 0.68, 0.72, 0.025, 0.012, dx, 1.52, D - 0.045, 0x99653f);
        b.bevel('wood', 0.68, 0.62, 0.025, 0.012, dx, 0.62, D - 0.045, 0x99653f);
        // Brass knob & deadbolt
        b.sphere('metal', 0.032, 10, 8, dx + 0.37, 0.98, D - 0.07, 0xd8a84a);
        b.box('metal', 0.05, 0.14, 0.015, dx + 0.37, 1.01, D - 0.048, 0xb88c38);
        // Room plaque "KOS 04" above door
        const doorSignMat = new THREE.MeshStandardMaterial({
          map: textures.sign('kos04', '#3d281a', '#f3e5c8', '#ffc93c', 'ROOM 04', 'PRIVATE'),
          roughness: 0.65
        });
        addTexturedPlane(root, 0.42, 0.21, doorSignMat, dx, 2.34, D - 0.015, 0, Math.PI, 0, false);

        // --- Cosy Single Bed in Front-Right Corner (x: 1.48..3.34, z: 1.72..2.54) ---
        // Safely clear of desk (z <= 1.55) and spawn (0.3, 1.9)
        const bedX = 2.41, bedZ = 2.13;
        // Oak bed frame & 4 chunky legs
        b.bevel('wood', 1.88, 0.16, 0.84, 0.02, bedX, 0.25, bedZ, 0x8e5c36);
        b.bevel('wood', 0.09, 0.86, 0.86, 0.02, 3.31, 0.43, bedZ, 0x7a4d2c); // Headboard against +x
        b.bevel('wood', 0.07, 0.46, 0.86, 0.018, 1.50, 0.23, bedZ, 0x7a4d2c); // Footboard
        // Mattress & warm striped blanket
        b.bevel('fabric', 1.76, 0.18, 0.78, 0.04, bedX - 0.02, 0.41, bedZ, 0xe8dfd0);
        b.bevel('fabric', 1.24, 0.20, 0.81, 0.05, bedX - 0.26, 0.43, bedZ, 0x456775); // Teal-slate quilt
        b.bevel('fabric', 0.28, 0.21, 0.81, 0.04, bedX + 0.34, 0.43, bedZ, 0xc9734c); // Folded warm terracotta cuff
        // Plump pillow against headboard
        b.bevel('fabric', 0.34, 0.14, 0.56, 0.055, 3.06, 0.56, bedZ, 0xf2e8d4, 0, 0, 0.18);

        // Bedside Warm Wall Sconce Lamp above bed headboard (cleanly separated from poster above)
        b.box('wood', 0.04, 0.16, 0.10, W - 0.02, 1.08, bedZ + 0.04, 0x5f3d28);
        b.cyl('metal', 0.011, 0.011, 0.13, 8, W - 0.085, 1.10, bedZ + 0.04, 0xc89b44, 0, 0, Math.PI / 2);
        b.cyl('lampShade', 0.075, 0.115, 0.16, 12, W - 0.14, 1.15, bedZ + 0.04, 0xffe0aa);
        b.sphere('bulbWarm', 0.032, 8, 8, W - 0.14, 1.11, bedZ + 0.04, 0xfff0c8);

        // --- Woven Rug in centre walking area (flat 1.2cm pad) ---
        const rugMat = new THREE.MeshStandardMaterial({ map: textures.rug(), roughness: 0.94 });
        const rugGeo = new THREE.BoxGeometry(2.35, 0.012, 1.75);
        const rugMesh = new THREE.Mesh(rugGeo, rugMat);
        rugMesh.position.set(0.05, 0.006, -0.05);
        rugMesh.receiveShadow = true;
        root.add(rugMesh);

        // --- Wall Shelves, Clothes Hook, Posters & Storytelling Clutter ---
        // High wooden wall shelf on -z wall above racks (left side, clear of AC at x=1.6)
        b.bevel('wood', 2.3, 0.045, 0.22, 0.01, -1.75, 2.24, -D + 0.12, 0x99653d);
        b.box('metal', 0.03, 0.14, 0.18, -2.6, 2.15, -D + 0.10, 0x2f363c);
        b.box('metal', 0.03, 0.14, 0.18, -0.9, 2.15, -D + 0.10, 0x2f363c);
        // Items on high shelf: storage box, books, small plant
        b.bevel('matte', 0.34, 0.22, 0.18, 0.015, -2.55, 2.37, -D + 0.12, 0xc49a63);
        const bookCols = [0xb34d3e, 0x3b6c7a, 0xd8a648, 0x5c7a52, 0x8c5642];
        for (let k = 0; k < 5; k++) {
          b.box('matte', 0.042, 0.19 + (k % 2) * 0.03, 0.15, -2.02 + k * 0.05, 2.36, -D + 0.12, bookCols[k]);
        }
        b.cyl('matte', 0.06, 0.05, 0.14, 10, -1.15, 2.33, -D + 0.12, 0xc76d46);
        b.sphere('matte', 0.075, 8, 6, -1.15, 2.43, -D + 0.12, 0x4f8a52);

        // Floating shelf on +x wall between rack zone and desk (z in [-1.3, -0.3])
        b.bevel('wood', 0.22, 0.04, 0.96, 0.01, W - 0.12, 1.62, -0.82, 0xa26d42);
        b.bevel('matte', 0.16, 0.24, 0.16, 0.015, W - 0.12, 1.76, -1.08, 0x262d34); // Compact bookshelf speaker
        b.cyl('metal', 0.045, 0.045, 0.02, 10, W - 0.20, 1.73, -1.08, 0xd69f44, 0, 0, Math.PI / 2);
        b.box('matte', 0.15, 0.19, 0.05, W - 0.12, 1.74, -0.78, 0x3b6c7a);
        b.box('matte', 0.15, 0.21, 0.05, W - 0.12, 1.75, -0.71, 0xc9734c);
        b.cyl('matte', 0.045, 0.042, 0.10, 10, W - 0.12, 1.69, -0.50, 0xe8dcc6); // Mug

        // Clothes hook rail on -x wall between racks and breaker (z in [-1.35, -0.55])
        b.bevel('wood', 0.04, 0.12, 0.78, 0.01, -W + 0.025, 1.68, -0.95, 0x7b4f2f);
        for (let k = 0; k < 4; k++) {
          b.cyl('metal', 0.01, 0.01, 0.06, 6, -W + 0.06, 1.68, -1.22 + k * 0.18, 0x8d99a3, 0, 0, Math.PI / 2);
        }
        // Hanging denim jacket & cap silhouette (flush against wall, <= 0.16m depth)
        b.bevel('fabric', 0.11, 0.56, 0.34, 0.03, -W + 0.09, 1.36, -1.12, 0x3c5268);
        b.bevel('fabric', 0.09, 0.12, 0.18, 0.03, -W + 0.09, 1.67, -0.70, 0xc96c40);

        // Framed posters on +x and +z walls
        const p1Mat = new THREE.MeshStandardMaterial({ map: textures.poster('sunset'), roughness: 0.75 });
        const p2Mat = new THREE.MeshStandardMaterial({ map: textures.poster('hash'), roughness: 0.75 });
        // Poster on +x cleanly above bedside sconce
        b.bevel('wood', 0.03, 0.76, 0.60, 0.01, W - 0.015, 1.88, 2.08, 0x4b3120);
        addTexturedPlane(root, 0.52, 0.68, p1Mat, W - 0.035, 1.88, 2.08, 0, -Math.PI / 2, 0, false);
        // Poster on +z wall between door and bed (x = 0.2)
        b.bevel('wood', 0.64, 0.80, 0.03, 0.01, 0.25, 1.65, D - 0.015, 0x3b2a1e);
        addTexturedPlane(root, 0.56, 0.72, p2Mat, 0.25, 1.65, D - 0.035, 0, Math.PI, 0, false);

        // Wall clock & light switch near door on +z wall
        b.cyl('wood', 0.14, 0.14, 0.04, 16, -0.68, 1.92, D - 0.02, 0x5c3a24, Math.PI / 2, 0, 0);
        b.cyl('matte', 0.115, 0.115, 0.044, 16, -0.68, 1.92, D - 0.022, 0xf2e8d4, Math.PI / 2, 0, 0);
        b.box('matte', 0.08, 0.11, 0.02, -0.95, 1.25, D - 0.012, 0xe8dcc6); // Light switch plate

        // Emergency little red nightlight LED indicator near breaker (-x wall)
        b.box('metal', 0.05, 0.10, 0.06, -W + 0.03, 2.15, 0.20, 0x2b333a);
        b.box('emergRed', 0.03, 0.06, 0.04, -W + 0.05, 2.15, 0.20, 0xff4036);

        // --- Ceiling Warm Pendant Lamp + Draped String Lights ---
        const lx = 0.25, lz = -0.05;
        b.cyl('metal', 0.08, 0.09, 0.04, 12, lx, H - 0.02, lz, 0x2b3238);
        b.cyl('metal', 0.009, 0.009, 0.42, 6, lx, H - 0.23, lz, 0x1d2328);
        b.cyl('lampShade', 0.12, 0.26, 0.22, 16, lx, H - 0.44, lz, 0xf5d49a);
        b.sphere('bulbWarm', 0.055, 10, 8, lx, H - 0.49, lz, 0xfff3cf);

        // Draped warm string lights + connecting wire along back (-z) and left (-x) upper walls
        b.box('metal', 6.1, 0.008, 0.008, 0, H - 0.16, -D + 0.055, 0x262c32);
        b.box('metal', 0.008, 0.008, 4.5, -W + 0.055, H - 0.17, 0, 0x262c32);
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          const sx = -3.0 + t * 6.0;
          const sag = Math.sin(t * Math.PI * 2) * 0.07;
          const sy = H - 0.14 - Math.abs(sag);
          b.sphere('stringLed', 0.022, 6, 5, sx, sy, -D + 0.07, 0xffd27d);
        }
        for (let i = 0; i < 7; i++) {
          const t = i / 6;
          const sz = -2.2 + t * 4.4;
          const sy = H - 0.15 - Math.abs(Math.sin(t * Math.PI) * 0.08);
          b.sphere('stringLed', 0.022, 6, 5, -W + 0.07, sy, sz, 0xffd27d);
        }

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
        accentLight.position.set(W - 0.55, 1.38, 1.65);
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
            const twinkle = 0.88 + 0.12 * Math.sin(time * 2.4);
            mats.stringLed.emissiveIntensity = (1.75 * p + moon * 1.4) * twinkle;
            mats.stringLed.emissive.copy(cWarm).lerp(cGold, moon * 0.8);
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
      // ROOM 1: GARASI (6 x 4 x 3.4 m)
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
          rubber: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.04 }),
          tubeLed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.25,
            emissive: new THREE.Color(0xfff1d6), emissiveIntensity: 2.3
          }),
          frostedWin: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.4, metalness: 0.1,
            emissive: new THREE.Color(0x426ea3), emissiveIntensity: 0.65
          }),
          emergRed: new THREE.MeshStandardMaterial({
            vertexColors: true, roughness: 0.3,
            emissive: new THREE.Color(0xff3024), emissiveIntensity: 0.15
          })
        };

        // --- Shell (Concrete Floor, Cinderblock Walls, Corrugated Ceiling w/ Skylight Cutout) ---
        const floorMat = new THREE.MeshStandardMaterial({
          map: textures.garageFloor(), roughness: 0.68, metalness: 0.08
        });
        const wallMat = new THREE.MeshStandardMaterial({
          map: textures.garageWall(), roughness: 0.88, metalness: 0.04
        });
        const ceilMat = new THREE.MeshStandardMaterial({
          color: 0x3b4248, roughness: 0.82, metalness: 0.25
        });

        addTexturedPlane(root, W * 2, D * 2, floorMat, 0, 0, 0, -Math.PI / 2, 0, 0, true);
        addTexturedPlane(root, W * 2, H, wallMat, 0, H / 2, -D, 0, 0, 0, true);
        addTexturedPlane(root, W * 2, H, wallMat, 0, H / 2, D, 0, Math.PI, 0, true);
        addTexturedPlane(root, D * 2, H, wallMat, -W, H / 2, 0, 0, Math.PI / 2, 0, true);
        addTexturedPlane(root, D * 2, H, wallMat, W, H / 2, 0, 0, -Math.PI / 2, 0, true);

        // Ceiling split around central skylight: x in [-1.6, 1.6], z in [-0.7, 0.7]
        const skX = 1.6, skZ = 0.7;
        addTexturedPlane(root, W - skX, D * 2, ceilMat, -(W + skX) / 2, H, 0, Math.PI / 2, 0, 0, false);
        addTexturedPlane(root, W - skX, D * 2, ceilMat, (W + skX) / 2, H, 0, Math.PI / 2, 0, 0, false);
        addTexturedPlane(root, skX * 2, D - skZ, ceilMat, 0, H, -(D + skZ) / 2, Math.PI / 2, 0, 0, false);
        addTexturedPlane(root, skX * 2, D - skZ, ceilMat, 0, H, (D + skZ) / 2, Math.PI / 2, 0, 0, false);

        // Skylight recessed shaft & night sky above
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('night') });
        for (const m of [skyMat, dayMat('dayB')]) addTexturedPlane(root, skX * 2 + 0.4, skZ * 2 + 0.4, m, 0, H + 0.55, 0, Math.PI / 2, 0, 0, false);
        b.box('metal', skX * 2 + 0.16, 0.56, 0.08, 0, H + 0.28, -skZ, 0x2a3238);
        b.box('metal', skX * 2 + 0.16, 0.56, 0.08, 0, H + 0.28, skZ, 0x2a3238);
        b.box('metal', 0.08, 0.56, skZ * 2, -skX, H + 0.28, 0, 0x2a3238);
        b.box('metal', 0.08, 0.56, skZ * 2, skX, H + 0.28, 0, 0x2a3238);
        // Skylight mullions
        b.box('metal', 0.06, 0.06, skZ * 2, -0.55, H + 0.12, 0, 0x455059);
        b.box('metal', 0.06, 0.06, skZ * 2, 0.55, H + 0.12, 0, 0x455059);
        b.box('metal', skX * 2, 0.06, 0.06, 0, H + 0.12, 0, 0x455059);

        // --- Exposed Ceiling Beams & Suspended Tube Lights ---
        const beamZ = [-3.0, -1.4, 1.4, 3.0];
        for (let i = 0; i < beamZ.length; i++) {
          b.box('metal', W * 2, 0.18, 0.12, 0, H - 0.10, beamZ[i], 0x2e363d);
          // Diagonal gusset braces at wall ends
          b.box('metal', 0.52, 0.08, 0.08, -W + 0.24, H - 0.34, beamZ[i], 0x3b454d, 0, 0, 0.72);
          b.box('metal', 0.52, 0.08, 0.08, W - 0.24, H - 0.34, beamZ[i], 0x3b454d, 0, 0, -0.72);
        }

        // 4 suspended twin fluorescent tube fixtures
        const tubeCoords = [[-3.1, -1.6], [3.1, -1.6], [-3.1, 1.6], [3.1, 1.6]];
        for (let i = 0; i < tubeCoords.length; i++) {
          const [tx, tz] = tubeCoords[i];
          b.cyl('metal', 0.01, 0.01, 0.36, 6, tx - 0.62, H - 0.18, tz, 0x556069);
          b.cyl('metal', 0.01, 0.01, 0.36, 6, tx + 0.62, H - 0.18, tz, 0x556069);
          b.bevel('metal', 1.56, 0.06, 0.24, 0.015, tx, H - 0.36, tz, 0x455059);
          b.cyl('tubeLed', 0.022, 0.022, 1.44, 8, tx, H - 0.40, tz - 0.05, 0xfff8e8, 0, 0, Math.PI / 2);
          b.cyl('tubeLed', 0.022, 0.022, 1.44, 8, tx, H - 0.40, tz + 0.05, 0xfff8e8, 0, 0, Math.PI / 2);
        }

        // High frosted clerestory windows on -x and +x walls (4-bar frame = zero z-fighting)
        for (const side of [-1, 1]) {
          for (let wz = -2.4; wz <= 2.4; wz += 2.4) {
            const fx = side * (W - 0.035);
            b.box('frostedWin', 0.02, 0.46, 1.68, side * (W - 0.018), 2.86, wz, 0x6b9ad0);
            b.box('metal', 0.055, 0.05, 1.78, fx, 3.11, wz, 0x2c343b);
            b.box('metal', 0.055, 0.05, 1.78, fx, 2.61, wz, 0x2c343b);
            b.box('metal', 0.055, 0.54, 0.05, fx, 2.86, wz - 0.86, 0x2c343b);
            b.box('metal', 0.055, 0.54, 0.05, fx, 2.86, wz + 0.86, 0x2c343b);
            b.box('metal', 0.045, 0.46, 0.04, fx, 2.86, wz, 0x2c343b);
          }
        }

        // --- Corrugated Steel Roller Door at +z (x = -2.4, w = 3.2, h = 2.5) ---
        const dX = L.door.x, dW = L.door.w, dH = L.door.h;
        const shutMat = new THREE.MeshStandardMaterial({
          map: textures.shutter(), roughness: 0.52, metalness: 0.65
        });
        addTexturedPlane(root, dW, dH, shutMat, dX, dH / 2, D - 0.04, 0, Math.PI, 0, true);
        // Side guide channels, bottom weather bar & overhead drum housing
        b.box('metal', 0.12, dH + 0.15, 0.12, dX - dW / 2 - 0.04, dH / 2, D - 0.06, 0x2d353c);
        b.box('metal', 0.12, dH + 0.15, 0.12, dX + dW / 2 + 0.04, dH / 2, D - 0.06, 0x2d353c);
        b.bevel('metal', dW + 0.28, 0.36, 0.34, 0.03, dX, dH + 0.18, D - 0.17, 0x3b444c);
        b.box('metal', dW - 0.06, 0.08, 0.06, dX, 0.06, D - 0.07, 0xd8a63c); // Yellow bottom bar
        b.box('metal', 0.26, 0.04, 0.08, dX, 0.45, D - 0.09, 0x22282d); // Lift handle

        // --- Heavy Workbench & Pegboard with Tools in Front-Right Corner (x: 3.75..5.75, z: 3.22..3.94) ---
        const wbX = 4.78, wbZ = 3.58;
        // Steel frame legs & lower shelf
        b.box('metal', 0.07, 0.84, 0.07, wbX - 0.88, 0.42, wbZ - 0.30, 0x2b333a);
        b.box('metal', 0.07, 0.84, 0.07, wbX + 0.88, 0.42, wbZ - 0.30, 0x2b333a);
        b.box('metal', 0.07, 0.84, 0.07, wbX - 0.88, 0.42, wbZ + 0.30, 0x2b333a);
        b.box('metal', 0.07, 0.84, 0.07, wbX + 0.88, 0.42, wbZ + 0.30, 0x2b333a);
        b.box('wood', 1.72, 0.04, 0.58, wbX, 0.22, wbZ, 0x6f4a2d);
        // Thick butcher-block timber top
        b.bevel('wood', 1.92, 0.07, 0.70, 0.015, wbX, 0.86, wbZ, 0xb17845);
        // Bench vise, red toolbox, wire spool & oil bottle on workbench
        b.bevel('metal', 0.20, 0.16, 0.16, 0.02, wbX - 0.72, 0.96, wbZ - 0.16, 0x36648a);
        b.cyl('metal', 0.015, 0.015, 0.20, 8, wbX - 0.72, 0.94, wbZ - 0.28, 0xa8b4be, 0, 0, Math.PI / 2);
        b.bevel('metal', 0.44, 0.22, 0.22, 0.02, wbX + 0.44, 1.00, wbZ + 0.04, 0xb8382e); // Red toolbox
        b.box('metal', 0.16, 0.03, 0.03, wbX + 0.44, 1.13, wbZ + 0.04, 0x23292e);
        b.cyl('wood', 0.14, 0.14, 0.04, 12, wbX - 0.10, 0.92, wbZ + 0.06, 0x9b6b3e); // Cable spool
        b.cyl('matte', 0.11, 0.11, 0.11, 12, wbX - 0.10, 0.99, wbZ + 0.06, 0xff8a3c);
        b.cyl('wood', 0.14, 0.14, 0.04, 12, wbX - 0.10, 1.06, wbZ + 0.06, 0x9b6b3e);
        // Plastic crate underneath workbench
        b.bevel('matte', 0.48, 0.28, 0.38, 0.02, wbX - 0.35, 0.38, wbZ, 0x3b607a);
        b.bevel('matte', 0.42, 0.24, 0.36, 0.02, wbX + 0.35, 0.36, wbZ, 0xc49a63);

        // Pegboard on +z wall above workbench
        const pegMat = new THREE.MeshStandardMaterial({ map: textures.pegboard(), roughness: 0.78 });
        addTexturedPlane(root, 1.76, 1.04, pegMat, wbX, 1.68, D - 0.03, 0, Math.PI, 0, true);
        // Chunky hung tools on pegboard (wrenches, hammer, saw, screwdrivers, cable ring)
        for (let k = 0; k < 4; k++) {
          const tx = wbX - 0.66 + k * 0.13;
          const th = 0.24 + k * 0.04;
          b.box('metal', 0.025, th, 0.02, tx, 1.88 - th / 2, D - 0.06, 0x9aa6b0);
          b.torus('metal', 0.026, 0.009, 6, 10, tx, 1.88, D - 0.06, 0x9aa6b0);
        }
        // Hammer
        b.box('wood', 0.03, 0.34, 0.025, wbX - 0.02, 1.68, D - 0.06, 0xb97f4b);
        b.bevel('metal', 0.14, 0.055, 0.045, 0.01, wbX - 0.02, 1.86, D - 0.06, 0x363e45);
        // Screwdrivers
        const sdCols = [0xd64838, 0xffc93c, 0x38bdf8];
        for (let k = 0; k < 3; k++) {
          const sx = wbX + 0.22 + k * 0.09;
          b.cyl('matte', 0.018, 0.016, 0.11, 8, sx, 1.86, D - 0.06, sdCols[k]);
          b.cyl('metal', 0.006, 0.006, 0.18, 6, sx, 1.72, D - 0.06, 0xb0bcc6);
        }
        // Handsaw & coiled extension cable
        b.box('metal', 0.46, 0.09, 0.012, wbX + 0.28, 1.40, D - 0.055, 0x9ca7b0, 0, 0, -0.06);
        b.bevel('wood', 0.12, 0.12, 0.03, 0.01, wbX + 0.54, 1.40, D - 0.06, 0x99582c);
        b.torus('matte', 0.14, 0.026, 8, 16, wbX - 0.45, 1.42, D - 0.07, 0xff8a3c);

        // --- Stacked Tyres & Oil Jerrycan in Front-Left Corner (x: -5.85..-4.35, z: 3.25..3.90) ---
        for (let t = 0; t < 3; t++) {
          const tx = -5.32 + (t === 2 ? 0.04 : 0);
          const tz = 3.55 - (t === 1 ? 0.03 : 0);
          const ty = 0.13 + t * 0.25;
          b.torus('rubber', 0.26, 0.125, 10, 18, tx, ty, tz, 0x20252a, Math.PI / 2, 0, 0);
          b.cyl('metal', 0.16, 0.16, 0.12, 12, tx, ty, tz, 0x6f7b85);
        }
        // Leaning 4th tyre beside stack + red fuel jerrycan
        b.torus('rubber', 0.25, 0.115, 10, 18, -4.62, 0.36, 3.68, 0x1e2328, 0.22, 0.42, 0);
        b.bevel('metal', 0.22, 0.38, 0.14, 0.025, -4.46, 0.19, 3.36, 0xc2382c, 0, -0.3, 0);

        // --- Back Corner Pockets (outside all rack clear zones) ---
        // Back-left (-5.55, -3.55): compressed air cylinder & bucket
        b.cyl('metal', 0.16, 0.16, 0.85, 12, -5.58, 0.44, -3.55, 0x3b6a8a);
        b.sphere('metal', 0.16, 10, 8, -5.58, 0.86, -3.55, 0x3b6a8a);
        b.cyl('matte', 0.16, 0.13, 0.30, 10, -5.22, 0.15, -3.45, 0xd8a33a);
        // Back-right (5.55, -3.55): stacked industrial crates
        b.bevel('matte', 0.56, 0.38, 0.46, 0.02, 5.52, 0.19, -3.52, 0x3e5263);
        b.bevel('matte', 0.50, 0.34, 0.42, 0.02, 5.54, 0.55, -3.54, 0xc49a63, 0, 0.12, 0);

        // --- Electrical Conduit Pipes & Workshop Signage ---
        // Vertical conduit cleanly offset beside AWAS LISTRIK sign (z = 1.98)
        b.cyl('metal', 0.022, 0.022, 1.4, 8, -W + 0.04, 2.35, 1.98, 0x7b8790);
        b.cyl('metal', 0.022, 0.022, 5.8, 8, -W + 0.04, 2.48, -0.92, 0x7b8790, Math.PI / 2, 0, 0);
        b.cyl('metal', 0.022, 0.022, 11.4, 8, 0, 2.48, -D + 0.04, 0x7b8790, 0, 0, Math.PI / 2);

        // Warm task light mounted directly above the pegboard workbench
        b.box('metal', 0.86, 0.05, 0.09, wbX, 2.28, D - 0.09, 0x2c343b);
        b.box('tubeLed', 0.78, 0.03, 0.05, wbX, 2.24, D - 0.09, 0xffe9c2);

        // Red fire extinguisher mounted on +x wall beside workbench
        b.cyl('metal', 0.075, 0.075, 0.44, 10, W - 0.11, 1.15, 3.18, 0xc83428);
        b.cyl('metal', 0.025, 0.045, 0.09, 8, W - 0.11, 1.41, 3.18, 0x23292e);

        // Emergency red bulkhead lamp beside roller door & breaker
        b.bevel('metal', 0.24, 0.14, 0.10, 0.02, -4.35, 2.45, D - 0.05, 0x2b333a);
        b.bevel('emergRed', 0.18, 0.08, 0.08, 0.015, -4.35, 2.45, D - 0.08, 0xff3b30);

        // Workshop signs
        const s1Mat = new THREE.MeshStandardMaterial({
          map: textures.sign('bengkel', '#232a30', '#f3ece0', '#ff8a3c', 'GARAGE', 'POWER AREA', 'hazard'),
          roughness: 0.65
        });
        const s2Mat = new THREE.MeshStandardMaterial({
          map: textures.sign('awas', '#24292e', '#ffc93c', '#ff4d3d', 'DANGER', 'HIGH VOLTAGE', 'hazard'),
          roughness: 0.65
        });
        addTexturedPlane(root, 1.35, 0.66, s1Mat, -2.6, 2.86, -D + 0.02, 0, 0, 0, false);
        addTexturedPlane(root, 0.85, 0.42, s2Mat, -W + 0.02, 2.28, 2.5, 0, Math.PI / 2, 0, false);

        b.build(mats, root, {
          wood: { cast: true, receive: true },
          metal: { cast: true, receive: true },
          rubber: { cast: true, receive: true },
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

        // Cool moonlight shaft descending softly from skylight
        const skyShaftMat = new THREE.MeshBasicMaterial({
          map: textures.shaft(), color: 0x7cb0eb, transparent: true, opacity: 0.07,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        addTexturedPlane(root, 3.1, 3.3, skyShaftMat, 0, 1.75, 0.15, 0.10, 0, 0, false);

        // Emergency red halo
        const redGlowMat = new THREE.MeshBasicMaterial({
          map: textures.glow(), color: 0xff3024, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        });
        addTexturedPlane(root, 1.6, 1.6, redGlowMat, -4.35, 2.45, D - 0.12, 0, Math.PI, 0, false);

        const dust = createDustSystem(root, L, 150, 702);

        // --- Real Lights (1 shadow-casting + 5 non-shadow = 6 max) ---
        const hemi = new THREE.HemisphereLight(0xb8cae0, 0x3d3832, 0.62);
        root.add(hemi);

        const keyLight = new THREE.SpotLight(0xffe9cc, 22.0, 18, 1.32, 0.68, 1.35);
        keyLight.position.set(0, H - 0.25, 0.2);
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
        accentLight.position.set(0, H - 0.3, 0.1);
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
            keyLight.intensity = (21.0 * p * hum) + moon * 11.0;
            keyLight.color.setHex(0xffebd0).lerp(cHeat, heat * 0.45).lerp(cGold, moon * 0.72);

            // Skylight cool moonlit glow stays alive during blackout!
            accentLight.intensity = 2.8 + 2.8 * p + blackout * 1.4 + moon * 5.0;
            accentLight.color.setHex(0x8ab8eb).lerp(cMoonBlue, blackout * 0.6).lerp(cGold, moon * 0.8);

            hemi.intensity = 0.26 + 0.38 * p + moon * 0.32;
            cTmp.setHex(0xadc2dc).lerp(cMoonBlue, blackout * 0.7).lerp(cGold, moon * 0.62);
            cTmp2.setHex(0x3f3a34).lerp(cHue, load * (0.25 + blackout * 0.38)).lerp(cHeat, heat * 0.45);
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
            mats.frostedWin.emissiveIntensity = 0.55 + blackout * 0.35 + moon * 0.45 + st.day * 0.12;
            mats.frostedWin.emissive.setHex(0x4a7ab5).lerp(cGold, moon * 0.6).lerp(cDay, st.day * 0.85);
            mats.emergRed.emissiveIntensity = 0.2 + blackout * 4.2 * pulse;

            spillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            spillMat.opacity = (0.05 + load * 0.32) * (1 + blackout * 0.55);
            wallSpillMat.color.copy(cHue).lerp(cGold, moon * 0.35);
            wallSpillMat.opacity = (0.04 + load * 0.28) * (1 + blackout * 0.58);

            skyShaftMat.color.setHex(0x7cb0eb).lerp(cGold, moon * 0.85).lerp(cHeat, heat * 0.35);
            skyShaftMat.opacity = 0.06 + blackout * 0.10 + moon * 0.11;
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
        const floorMat = new THREE.MeshStandardMaterial({
          map: textures.warehouseFloor(), roughness: 0.24, metalness: 0.18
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

        // Left (-x) and Right (+x) walls split around high clerestory skyline windows:
        // z in [-6.6, 6.6], y in [4.75, 6.15]
        const wZ = 6.6, wY0 = 4.75, wY1 = 6.15;
        const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyline('night') });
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

      // ---------------- Public API ----------------
      const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

      return {
        stage(index) {
          clearRoom();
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
          else currentCtrl = buildGudang(root, L);

          // Apply initial default normal lighting immediately
          this.update(0, 0.016, { power: 1, heat: 0, moon: 0, hue: '#38bdf8', load: 0.35 });

          return { screen: currentCtrl ? currentCtrl.screen : null };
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
          currentCtrl.update(time || 0, cleanDt, { power, heat, moon, load, hue, day });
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
