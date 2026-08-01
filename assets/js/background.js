(function () {
  'use strict';

  const canvas = document.getElementById('bg-mesh');
  if (!canvas) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;
  let gl = null;
  let program = null;
  let timeLocation = null;
  let resolutionLocation = null;
  let animationFrame = 0;
  let startedAt = performance.now();
  let pausedAt = 0;
  let pausedDuration = 0;
  let resizePending = true;
  let contextLost = false;

  const vertexSource = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform float uTime;
    uniform vec2 uResolution;

    const vec3 BASE = vec3(0.0863, 0.0941, 0.1098);
    const vec3 FOG_DARK = vec3(0.2706, 0.2941, 0.3373);
    const vec3 FOG_LIGHT = vec3(0.5686, 0.5961, 0.6431);
    const vec3 CREAM = vec3(0.9294, 0.8784, 0.7804);

    vec2 hash22(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
    }

    float noise(vec2 p) {
      const float K1 = 0.366025404;
      const float K2 = 0.211324865;
      vec2 i = floor(p + (p.x + p.y) * K1);
      vec2 a = p - i + (i.x + i.y) * K2;
      vec2 o = a.x > a.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec2 b = a - o + K2;
      vec2 c = a - 1.0 + 2.0 * K2;
      vec3 h = max(0.5 - vec3(dot(a,a), dot(b,b), dot(c,c)), 0.0);
      vec3 n = h*h*h*h * vec3(
        dot(a, hash22(i)),
        dot(b, hash22(i + o)),
        dot(c, hash22(i + 1.0))
      );
      return dot(n, vec3(70.0));
    }

    float fbm(vec2 p) {
      float value = 0.0;
      float amplitude = 0.52;
      mat2 rotation = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p);
        p = rotation * p * 1.92 + 0.17;
        amplitude *= 0.50;
      }
      return value;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / max(uResolution.xy, vec2(1.0));
      vec2 centered = uv - 0.5;
      centered.x *= uResolution.x / max(uResolution.y, 1.0);

      float time = uTime * 0.018;
      vec2 flow = vec2(
        fbm(centered * 1.05 + vec2(time, -time * 0.6)),
        fbm(centered * 0.92 + vec2(3.7 - time * 0.7, 1.8 + time))
      );

      float broad = fbm(centered * 1.30 + flow * 0.72);
      float detail = fbm(centered * 2.35 - flow * 0.38 + vec2(-time * 0.55, time * 0.35));
      float mist = smoothstep(-0.48, 0.66, broad * 0.78 + detail * 0.22);
      float wisps = smoothstep(0.10, 0.75, detail + broad * 0.36);

      vec3 color = mix(BASE, FOG_DARK, mist * 0.44);
      color = mix(color, FOG_LIGHT, wisps * 0.085);

      float creamGlow = smoothstep(0.50, 0.92, broad) * smoothstep(0.95, 0.18, length(centered - vec2(0.42, -0.08)));
      color = mix(color, CREAM, creamGlow * 0.045);

      float vignette = smoothstep(0.94, 0.18, length(centered * vec2(0.92, 1.08)));
      color *= mix(0.72, 1.0, vignette);

      float grain = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
      color += (grain - 0.5) * 0.008;

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Background shader:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function initializeWebGL() {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power'
    }) || canvas.getContext('experimental-webgl');

    if (!gl) return false;

    const vertexShader = createShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = createShader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return false;

    program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Background program:', gl.getProgramInfoLog(program));
      return false;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1
    ]), gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    timeLocation = gl.getUniformLocation(program, 'uTime');
    resolutionLocation = gl.getUniformLocation(program, 'uResolution');
    resizePending = true;
    return true;
  }

  function resizeCanvas() {
    if (!gl || contextLost) return;

    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, rect.width || window.innerWidth);
    const cssHeight = Math.max(1, rect.height || window.innerHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(cssWidth * pixelRatio));
    const height = Math.max(1, Math.round(cssHeight * pixelRatio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    resizePending = false;
  }

  function render(now) {
    animationFrame = 0;
    if (document.hidden || contextLost || !gl || !program) return;

    if (resizePending) resizeCanvas();

    gl.useProgram(program);
    const elapsed = reducedMotion ? 0 : Math.max(0, now - startedAt - pausedDuration) / 1000;
    gl.uniform1f(timeLocation, elapsed);
    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (!reducedMotion) animationFrame = requestAnimationFrame(render);
  }

  function requestRender() {
    if (!animationFrame && !document.hidden && !contextLost) {
      animationFrame = requestAnimationFrame(render);
    }
  }

  function markResize() {
    resizePending = true;
    requestRender();
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  });

  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    program = null;
    timeLocation = null;
    resolutionLocation = null;
    if (initializeWebGL()) requestRender();
  });

  window.addEventListener('resize', markResize, { passive: true });
  window.addEventListener('orientationchange', markResize, { passive: true });
  window.visualViewport?.addEventListener('resize', markResize, { passive: true });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(markResize);
    observer.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pausedAt = performance.now();
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      return;
    }

    if (pausedAt) {
      pausedDuration += performance.now() - pausedAt;
      pausedAt = 0;
    }
    markResize();
  });

  const onMotionChange = event => {
    reducedMotion = event.matches;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    markResize();
  };
  reducedMotionQuery.addEventListener?.('change', onMotionChange);

  if (initializeWebGL()) {
    resizeCanvas();
    requestRender();
  }
})();
