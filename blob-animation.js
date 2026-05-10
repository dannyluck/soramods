// Blob Animation Logic
const canvas = document.getElementById('blob-canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

// Jesli uzytkownik ma wylaczone animacje w systemie - ukryj canvas i nie animuj
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion) {
  canvas.style.display = 'none';
} else {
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

  // Zapisz pozycje blobow przed opuszczeniem strony
  window.addEventListener('beforeunload', () => {
    const blobData = blobs.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, color: b.color }));
    localStorage.setItem('blobs', JSON.stringify(blobData));
  });

  // Wczytaj zapisane pozycje jesli dostepne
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
}