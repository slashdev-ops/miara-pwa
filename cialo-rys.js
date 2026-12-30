// Rysowanie sylwetki 3D (23.12.2026): mały własny renderer WebGL, obracanie palcem, wskazywanie dotknięciem.
// Wymaga cialo.js; na zewnątrz wychodzi tylko Bryla.
(function () {
  const { V3 } = CIALO;
  const VS = `attribute vec3 p,n,q0;attribute float d;uniform vec3 t;uniform vec4 v,r;varying vec3 P,N;varying float D;
vec3 rot(vec3 a){a=vec3(r.x*a.x+r.y*a.z,a.y,-r.y*a.x+r.x*a.z);return vec3(a.x,r.z*a.y-r.w*a.z,r.w*a.y+r.z*a.z);}
void main(){P=q0;D=d;N=rot(n);vec3 q=rot(p-t);q.z-=v.z;gl_Position=vec4(q.x*v.x,q.y*v.y,-q.z*1.00753-.602,-q.z);}`;
  const FS = `precision highp float;varying vec3 P,N;varying float D;uniform vec4 c,g,s[8];uniform vec3 h,e,l[3];uniform vec4 b;uniform vec2 o;
void main(){if(o.x*P.x<-.02&&P.y<o.y)discard;vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;vec3 k=c.rgb;
if(g.w>0.){float w=abs(P.x);bool shorts=P.y<b.x&&P.y>b.y&&w<3.4;vec2 A=vec2(b.w-.12,b.z-1.19),D=e.xy-A,Q=vec2(w,P.y)-A;float u=dot(Q,normalize(D));bool arm=dot(Q,vec2(.93,-.37))>.12&&length(Q-normalize(D)*u)<e.z;bool top=P.y>=b.x&&P.y<b.z-1.15*(1.-smoothstep(.1,1.05,w))&&w<e.x-.1&&!arm;if(shorts||top)k=g.rgb;}
k=l[0].x<0.?mix(k,D<0.?vec3(.10,.38,.78):vec3(.76,.16,.46),.9*smoothstep(.04,1.,abs(D))):mix(k,D<.5?mix(l[0],l[1],D*2.):mix(l[1],l[2],D*2.-1.),.95*smoothstep(.02,.22,D));
float d=max(dot(n,normalize(vec3(-.35,.55,.8))),0.),f=max(dot(n,normalize(vec3(.8,.1,.35))),0.),q=pow(1.-max(n.z,0.),3.);
vec3 o=k*(.42+.62*d+.16*f)+q*.10;
for(int i=0;i<8;i++){if(s[i].w>0.){float m=1.-smoothstep(s[i].w*.45,s[i].w,distance(P,s[i].xyz));o=mix(o,h*(.62+.5*d),m*.88);}}
gl_FragColor=vec4(o,c.a);}`;

  class Bryla {
    constructor(cv, o = {}) {
      this.cv = cv;
      this.o = o;
      this.parts = [];
      this.spots = [];
      this.cam = { yaw: 0, pitch: 0, dist: 34, t: [0, 0, 0] };
      const gl = cv.getContext('webgl', { antialias: true, alpha: true });
      if (!gl) {
        this.dead = true;
        return;
      }
      this.gl = gl;
      cv.addEventListener('webglcontextlost', () => {
        if (this.dead) return; // zwolnione celowo
        this.dead = true;
        this.stop();
        this.o.lost?.();
      });
      const pr = gl.createProgram();
      for (const [k, src] of [
        [gl.VERTEX_SHADER, VS],
        [gl.FRAGMENT_SHADER, FS],
      ]) {
        const s = gl.createShader(k);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.bindAttribLocation(pr, 0, 'p');
      gl.bindAttribLocation(pr, 1, 'n');
      gl.bindAttribLocation(pr, 2, 'd');
      gl.bindAttribLocation(pr, 3, 'q0');
      gl.linkProgram(pr);
      gl.useProgram(pr);
      this.u = {};
      for (const k of ['t', 'v', 'r', 'c', 'g', 's', 'h', 'b', 'o', 'e', 'l']) this.u[k] = gl.getUniformLocation(pr, k);
      gl.enable(gl.DEPTH_TEST);
      gl.enableVertexAttribArray(0);
      gl.enableVertexAttribArray(1);
      gl.enableVertexAttribArray(3);
      this.drag();
      this.ro = new ResizeObserver(() => this.draw());
      this.ro.observe(cv);
    }
    part(m, o) {
      // o: {c:[r,g,b,a], wear:[r,g,b], band:[pas, dół, góra, szerokość]}
      const gl = this.gl,
        B = (t, d) => {
          const b = gl.createBuffer();
          gl.bindBuffer(t, b);
          gl.bufferData(t, d, gl.STATIC_DRAW);
          return b;
        };
      const x = { ...o, m, bp: B(gl.ARRAY_BUFFER, m.P), bn: B(gl.ARRAY_BUFFER, m.N), bi: B(gl.ELEMENT_ARRAY_BUFFER, m.I), len: m.I.length };
      this.parts.push(x);
      return x;
    }
    drag() {
      let a = null,
        moved = 0;
      const c = this.cv;
      c.addEventListener('pointerdown', (e) => {
        a = [e.clientX, e.clientY];
        moved = 0;
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', (e) => {
        if (!a) return;
        const dx = e.clientX - a[0],
          dy = e.clientY - a[1];
        moved += Math.abs(dx) + Math.abs(dy);
        a = [e.clientX, e.clientY];
        if (moved < 6) return;
        this.stop();
        this.cam.yaw += dx * 0.011;
        if (e.pointerType === 'mouse' || this.o.tilt) this.cam.pitch = Math.max(-1.3, Math.min(1.3, this.cam.pitch + dy * 0.008));
        this.draw();
        this.o.turn?.();
      });
      c.addEventListener('pointerup', (e) => {
        if (a && moved < 6) this.o.tap?.(this.pick(e.clientX, e.clientY));
        a = null;
      });
      c.addEventListener('pointercancel', () => {
        a = null;
      });
    }
    view() {
      const w = this.cv.clientWidth || 1,
        h = this.cv.clientHeight || 1,
        f = 1 / Math.tan(0.26);
      return {
        w,
        h,
        x: f * Math.min(1, h / w) * (h < w ? 1 : h / w),
        y: f,
        r: [Math.cos(this.cam.yaw), Math.sin(this.cam.yaw), Math.cos(this.cam.pitch), Math.sin(this.cam.pitch)],
      };
    }
    rot(a, r) {
      const x = r[0] * a[0] + r[1] * a[2],
        z = -r[1] * a[0] + r[0] * a[2];
      return [x, r[2] * a[1] - r[3] * z, r[3] * a[1] + r[2] * z];
    }
    inv(a, r) {
      const y = r[2] * a[1] + r[3] * a[2],
        z = -r[3] * a[1] + r[2] * a[2];
      return [r[0] * a[0] - r[1] * z, y, r[1] * a[0] + r[0] * z];
    }
    project(p) {
      const v = this.view(),
        q = this.rot(V3.sub(p, this.cam.t), v.r);
      q[2] -= this.cam.dist;
      return [(((q[0] * v.x) / -q[2] + 1) / 2) * v.w, ((1 - (q[1] * v.y) / -q[2]) / 2) * v.h];
    }
    facing(n) {
      return this.rot(n, this.view().r)[2];
    }
    ray(o, d) {
      // najbliższe trafienie w pierwszą część (skórę)
      const { P, I, N } = this.parts[0].m,
        only = this.only || [0, 0];
      let best = null;
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
          A = [P[a], P[a + 1], P[a + 2]];
        if (only[0] * A[0] < -0.02 && A[1] < only[1]) continue;
        const e1 = [P[b] - A[0], P[b + 1] - A[1], P[b + 2] - A[2]],
          e2 = [P[c] - A[0], P[c + 1] - A[1], P[c + 2] - A[2]];
        const h = V3.cross(d, e2),
          k = V3.dot(e1, h);
        if (k < 1e-9) continue;
        const s = V3.sub(o, A),
          u = V3.dot(s, h) / k;
        if (u < 0 || u > 1) continue;
        const q = V3.cross(s, e1),
          v = V3.dot(d, q) / k;
        if (v < 0 || u + v > 1) continue;
        const t = V3.dot(e2, q) / k;
        if (t > 0 && (!best || t < best.t)) best = { t, p: V3.add(o, V3.mul(d, t)), n: [N[a], N[a + 1], N[a + 2]] };
      }
      return best;
    }
    pick(cx, cy) {
      const b = this.cv.getBoundingClientRect(),
        v = this.view(),
        x = ((cx - b.left) / v.w) * 2 - 1,
        y = 1 - ((cy - b.top) / v.h) * 2;
      const o = V3.add(this.inv([0, 0, this.cam.dist], v.r), this.cam.t),
        d = V3.norm(this.inv([x / v.x, y / v.y, -1], v.r));
      return this.ray(o, d);
    }
    onSkin(c, dir, far = 6) {
      const d = V3.norm(dir);
      return this.ray(V3.add(c, V3.mul(d, far)), V3.mul(d, -1));
    }
    // Zwalnia kartę graficzną: telefon pozwala tylko na kilka rysunków WebGL naraz
    zwolnij() {
      this.stop();
      this.ro?.disconnect();
      this.dead = true;
      this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    stop() {
      cancelAnimationFrame(this.af);
    }
    go(to, ms = 650) {
      this.stop();
      const a = { ...this.cam },
        t0 = performance.now();
      const b = { ...a, ...to };
      b.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
      if (this.o.still?.()) ms = 0;
      const f = (n) => {
        const k = ms ? Math.min(1, (n - t0) / ms) : 1,
          e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        this.cam = {
          yaw: a.yaw + (b.yaw - a.yaw) * e,
          pitch: a.pitch + (b.pitch - a.pitch) * e,
          dist: a.dist + (b.dist - a.dist) * e,
          t: V3.mix(a.t, b.t, e),
        };
        this.draw();
        if (k < 1) this.af = requestAnimationFrame(f);
      };
      if (ms) this.af = requestAnimationFrame(f);
      else f(t0);
    }
    draw() {
      if (this.dead) return;
      const gl = this.gl,
        v = this.view(),
        q = Math.min(devicePixelRatio || 1, 2),
        W = Math.round(v.w * q),
        H = Math.round(v.h * q);
      if (this.cv.width !== W || this.cv.height !== H) {
        this.cv.width = W;
        this.cv.height = H;
      }
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(this.u.t, this.cam.t);
      gl.uniform3fv(this.u.l, this.ramp || [-1, 0, 0, 0, 0, 0, 0, 0, 0]);
      gl.uniform4f(this.u.v, v.x, v.y, this.cam.dist, 0);
      gl.uniform4fv(this.u.r, v.r);
      for (const p of [...this.parts].sort((a, b) => b.c[3] - a.c[3])) {
        if (p.hidden) continue;
        gl.uniform2fv(this.u.o, p.only || this.only || [0, 0]);
        if (p.bd && p.kolor) {
          gl.enableVertexAttribArray(2);
          gl.bindBuffer(gl.ARRAY_BUFFER, p.bd);
          gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
        } else {
          gl.disableVertexAttribArray(2);
          gl.vertexAttrib1f(2, 0);
        }
        const S = new Float32Array(32);
        if (!p.plain) this.spots.slice(0, 8).forEach((s, i) => S.set([...s.p, s.r], i * 4));
        gl.uniform4fv(this.u.s, S);
        gl.uniform4fv(this.u.c, p.c);
        gl.uniform4fv(this.u.g, p.wear ? [...p.wear, 1] : [0, 0, 0, 0]);
        gl.uniform4fv(this.u.b, p.band || [0, 0, 0, 0]);
        gl.uniform3fv(this.u.e, p.pacha || [0, 0, 0]);
        gl.uniform3fv(this.u.h, this.o.hot || [0.75, 0.22, 0.12]);
        if (p.c[3] < 1) {
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.enable(gl.CULL_FACE);
          gl.cullFace(p.rim ? gl.FRONT : gl.BACK);
        } else {
          gl.disable(gl.BLEND);
          gl.disable(gl.CULL_FACE);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, p.bp);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.bq || p.bp);
        gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.bn);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bi);
        if (p.rim) {
          gl.colorMask(false, false, false, false);
          gl.drawElements(gl.TRIANGLES, p.len, gl.UNSIGNED_SHORT, 0);
          gl.colorMask(true, true, true, true);
          gl.depthFunc(gl.LEQUAL);
        } // kontur bez prześwitów ze środka
        gl.drawElements(gl.TRIANGLES, p.len, gl.UNSIGNED_SHORT, 0);
        gl.depthFunc(gl.LESS);
      }
      this.o.after?.();
    }
    zmien(p, m, indeksy) {
      // podmiana kształtu części; m.D: zmiana skóry od -1 do 1 dla koloru

      const gl = this.gl;
      p.m = m;
      gl.bindBuffer(gl.ARRAY_BUFFER, p.bp);
      gl.bufferData(gl.ARRAY_BUFFER, m.P, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, p.bn);
      gl.bufferData(gl.ARRAY_BUFFER, m.N, gl.DYNAMIC_DRAW);
      if (m.Q && !p.bq) {
        p.bq = gl.createBuffer(); // położenie spoczynkowe: ubranie nie przesuwa się po skórze w ruchu
        gl.bindBuffer(gl.ARRAY_BUFFER, p.bq);
        gl.bufferData(gl.ARRAY_BUFFER, m.Q, gl.STATIC_DRAW);
      }
      if (indeksy) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.bi);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.DYNAMIC_DRAW);
        p.len = m.I.length;
      }
      if (m.D) {
        p.bd ||= gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, p.bd);
        gl.bufferData(gl.ARRAY_BUFFER, m.D, gl.DYNAMIC_DRAW);
      }
    }
  }

  globalThis.Bryla = Bryla;
})();
