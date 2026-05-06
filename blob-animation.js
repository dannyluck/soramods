// Blob Animation Logic
const canvas = document.getElementById('blob-canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

const blobs = Array.from({ length: 6 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  r: 180 + Math.random() * 120,
  vx: (Math.random() - 0.5) * 0.8,
  vy: (Math.random() - 0.5) * 0.8,
  phase: Math.random() * Math.PI * 2,
  pulseSpeed: 0.0005 + Math.random() * 0.0005,
  color: ['#69ddff', '#96cdff', '#d8e1ff', '#dbbadd'][Math.floor(Math.random() * 4)]
}));

// Save blobs' positions and velocities to localStorage before navigating away
window.addEventListener('beforeunload', () => {
  const blobData = blobs.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, color: b.color }));
  localStorage.setItem('blobs', JSON.stringify(blobData));
});

// Load blobs' positions and velocities from localStorage if available
const savedBlobs = localStorage.getItem('blobs');
if (savedBlobs) {
  const parsedBlobs = JSON.parse(savedBlobs);
  parsedBlobs.forEach((b, i) => {
    if (blobs[i]) {
      blobs[i].x = b.x;
      blobs[i].y = b.y;
      blobs[i].vx = b.vx;
      blobs[i].vy = b.vy;
      blobs[i].r = b.r;
      blobs[i].color = b.color;
    }
  });
}

function drawBlobs() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const time = Date.now();

  blobs.forEach(b => {
    b.x += b.vx; b.y += b.vy;
    const pulse = Math.sin(time * b.pulseSpeed + b.phase) * 40;
    const currentR = b.r + pulse;
    if (b.x > canvas.width + b.r)  b.x = -b.r;
    if (b.x < -b.r)                b.x = canvas.width + b.r;
    if (b.y > canvas.height + b.r) b.y = -b.r;
    if (b.y < -b.r)                b.y = canvas.height + b.r;
    const grad = ctx.createRadialGradient(b.x - currentR * 0.2, b.y - currentR * 0.2, 0, b.x, b.y, currentR);
    grad.addColorStop(0, b.color + 'aa');
    grad.addColorStop(0.5, b.color + '44');
    grad.addColorStop(1, b.color + '00');
    ctx.beginPath();
    ctx.arc(b.x, b.y, currentR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  });
  requestAnimationFrame(drawBlobs);
}

drawBlobs();