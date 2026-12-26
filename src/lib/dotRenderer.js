// Draws round dots. WebGL does it in one call; plain canvas is the fallback.
// dots: Float32Array of [x, y, radius, r, g, b] in device pixels and 0..255.
const STRIDE = 6;

const VERTEX = `
attribute vec3 dot;
attribute vec3 tint;
uniform vec2 view;
varying vec3 color;
varying float radius;
void main() {
  gl_Position = vec4(dot.xy / view * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = dot.z * 2.0 + 2.0;
  radius = dot.z;
  color = tint / 255.0;
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 color;
varying float radius;
void main() {
  float d = length(gl_PointCoord - 0.5) * (radius * 2.0 + 2.0);
  float a = clamp(radius - d + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(color * a, a);
}`;

function setUp(gl) {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [['dot', 0], ['tint', 12]].forEach(([name, offset]) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 3, gl.FLOAT, false, STRIDE * 4, offset);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return gl.getUniformLocation(program, 'view');
}

export function createRenderer(canvas, onRestore) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (gl) {
    let view = setUp(gl);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      view = setUp(gl);
      onRestore();
    });
    return (dots) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(view, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, dots, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, dots.length / STRIDE);
    };
  }

  const ctx = canvas.getContext('2d');
  return (dots) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // One path per colour (4 bits a channel) keeps this to a few hundred fills.
    const paths = new Map();
    for (let i = 0; i < dots.length; i += STRIDE) {
      const key = ((dots[i + 3] >> 4) << 8) | ((dots[i + 4] >> 4) << 4) | (dots[i + 5] >> 4);
      let path = paths.get(key);
      if (!path) paths.set(key, path = new Path2D());
      path.moveTo(dots[i] + dots[i + 2], dots[i + 1]);
      path.arc(dots[i], dots[i + 1], dots[i + 2], 0, Math.PI * 2);
    }
    paths.forEach((path, key) => {
      ctx.fillStyle = `#${key.toString(16).padStart(3, '0')}`;
      ctx.fill(path);
    });
  };
}
