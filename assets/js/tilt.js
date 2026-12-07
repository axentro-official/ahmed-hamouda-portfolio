/* Project cards: smooth 3D tilt with a soft glare that follows the pointer. */
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.proj-grid .showcase-card').forEach(function (card) {
    var glare = document.createElement('div'); glare.className = 'card-glare'; card.appendChild(glare);
    var tx = 0, ty = 0, cx = 0, cy = 0, gx = 50, gy = 50, gcx = 50, gcy = 50, running = false;
    function frame() {
      cx += (tx - cx) * 0.1; cy += (ty - cy) * 0.1; gcx += (gx - gcx) * 0.1; gcy += (gy - gcy) * 0.1;
      card.style.transform = 'rotateY(' + cy.toFixed(2) + 'deg) rotateX(' + cx.toFixed(2) + 'deg)';
      glare.style.background = 'radial-gradient(circle at ' + gcx + '% ' + gcy + '%, rgba(255,255,255,0.16) 0%, transparent 50%)';
      if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(gx - gcx) + Math.abs(gy - gcy) > 0.05) requestAnimationFrame(frame); else running = false;
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      ty = 8 * (x / r.width - 0.5); tx = -8 * (y / r.height - 0.5); gx = x / r.width * 100; gy = y / r.height * 100; kick();
    });
    card.addEventListener('mouseleave', function () { tx = 0; ty = 0; gx = 50; gy = 50; kick(); });
  });
})();
