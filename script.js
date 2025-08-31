// ---- Magical Password Strength Indicator ----
// Features implemented:
//  - real-time entropy calculation (bits)
//  - strength classification (Very weak -> Very strong)
//  - UI + tips updates
//  - show/hide + copy
//  - decorative sparkles (canvas)

(() => {
  // Elements
  const pwd = document.getElementById('password');
  const meterBar = document.getElementById('meterBar');
  const meterGlow = document.getElementById('meterGlow');
  const strengthText = document.getElementById('strengthText');
  const entropyText = document.getElementById('entropyText');
  const tipsUL = {
    length: document.getElementById('tip-length'),
    lower: document.getElementById('tip-lower'),
    upper: document.getElementById('tip-upper'),
    number: document.getElementById('tip-number'),
    symbol: document.getElementById('tip-symbol'),
  };
  const toggle = document.getElementById('toggle');
  const copyBtn = document.getElementById('copyBtn');

  // Character class tests
  const tests = {
    lower: /[a-z]/,
    upper: /[A-Z]/,
    number: /[0-9]/,
    symbol: /[^A-Za-z0-9]/,
  };

  // Map entropy bits -> label and color
  // These thresholds are conservative and intuitive, not exact "crack times".
  function classifyEntropy(bits) {
    // bits is number
    if (bits <= 28) return { label: 'Very weak', pct: 10, color: 'var(--bad)', glow: 0.06 };
    if (bits <= 40) return { label: 'Weak', pct: 28, color: 'var(--warn)', glow: 0.1 };
    if (bits <= 60) return { label: 'Reasonable', pct: 50, color: 'var(--ok)', glow: 0.22 };
    if (bits <= 80) return { label: 'Strong', pct: 75, color: 'var(--good)', glow: 0.45 };
    return { label: 'Very strong', pct: 100, color: 'var(--strong)', glow: 0.7 };
  }

  // Estimate pool size based on character classes present or potentially available.
  // We'll assume pool sizes when a class is included:
  // lower=26, upper=26, number=10, symbol=32 (approx for printable symbols)
  function computePoolSize(pw) {
    let pool = 0;
    if (tests.lower.test(pw)) pool += 26;
    if (tests.upper.test(pw)) pool += 26;
    if (tests.number.test(pw)) pool += 10;
    if (tests.symbol.test(pw)) pool += 32; // rough
    // If none matched (empty or weird), minimal pool = 1 to avoid log2(0)
    return Math.max(1, pool);
  }

  // Compute entropy in bits: bits = length * log2(pool)
  function computeEntropy(pw) {
    const L = pw.length;
    const pool = computePoolSize(pw);
    // use Math.log2; if pool == 1, bits=0
    const bits = pool <= 1 || L === 0 ? 0 : Math.round(L * Math.log2(pool));
    return bits;
  }

  // Update UI
  function updateUI() {
    const value = pwd.value || '';
    const bits = computeEntropy(value);
    const cls = classifyEntropy(bits);
    // Update meter (animated)
    meterBar.style.width = cls.pct + '%';
    meterBar.style.background = `linear-gradient(90deg, var(--accent1), var(--accent2))`;
    meterBar.style.boxShadow = `0 8px 28px ${cls.color}33, inset 0 -6px 20px ${cls.color}22`;
    meterGlow.style.opacity = cls.glow;
    meterGlow.style.background = `radial-gradient(closest-side, ${cls.color}55, transparent)`;

    // Update texts
    strengthText.textContent = `Strength: ${cls.label}`;
    entropyText.textContent = (bits === 0) ? 'Entropy: — bits' : `Entropy: ${bits} bits`;

    // Update tips: length threshold 12 recommended
    toggleTipClass(tipsUL.length, value.length >= 12);
    toggleTipClass(tipsUL.lower, tests.lower.test(value));
    toggleTipClass(tipsUL.upper, tests.upper.test(value));
    toggleTipClass(tipsUL.number, tests.number.test(value));
    toggleTipClass(tipsUL.symbol, tests.symbol.test(value));

    // Add small helpful suggestion when bits low
    if (bits < 28 && value.length > 0) {
      strengthText.textContent += ' — try longer & add varied characters';
    }
  }

  function toggleTipClass(el, ok) {
    if (ok) {
      el.classList.remove('missing');
      el.classList.add('ok');
    } else {
      el.classList.add('missing');
      el.classList.remove('ok');
    }
  }

  // Event listeners
  pwd.addEventListener('input', updateUI);
  pwd.addEventListener('paste', () => setTimeout(updateUI, 20)); // update after paste

  // Show/hide
  toggle.addEventListener('click', () => {
    const t = pwd.type === 'password' ? 'text' : 'password';
    pwd.type = t;
    toggle.setAttribute('aria-label', t === 'text' ? 'Hide password' : 'Show password');
    toggle.textContent = t === 'text' ? '🙈' : '👁️';
  });

  // Copy to clipboard
  copyBtn.addEventListener('click', async () => {
    const value = pwd.value || '';
    try {
      if (!value) {
        copyBtn.textContent = '❌';
        setTimeout(() => (copyBtn.textContent = '📋'), 900);
        return;
      }
      await navigator.clipboard.writeText(value);
      copyBtn.textContent = '✅';
      setTimeout(() => (copyBtn.textContent = '📋'), 1200);
    } catch (err) {
      copyBtn.textContent = '❌';
      setTimeout(() => (copyBtn.textContent = '📋'), 1200);
    }
  });

  // Initialize
  updateUI();

  // --- Decorative sparkle canvas (simple particle system) ---
  const canvas = document.getElementById('sparkle');
  const ctx = canvas.getContext('2d');
  let cw, ch, particles;

  function resize() {
    cw = canvas.width = canvas.clientWidth || canvas.parentElement.clientWidth;
    ch = canvas.height = canvas.parentElement.clientHeight || canvas.parentElement.clientHeight;
    initParticles();
  }

  function initParticles() {
    particles = [];
    const count = 22; // number of sparkles
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * cw,
        y: Math.random() * ch,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.2 - Math.random() * 0.4,
        life: Math.random() * 140 + 40,
        size: Math.random() * 2.6 + 0.8,
        hue: 160 + Math.random() * 60,
        alpha: Math.random() * 0.8 + 0.2,
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, cw, ch);
    // subtle gradient overlay
    const g = ctx.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, 'rgba(122,122,255,0.02)');
    g.addColorStop(1, 'rgba(0,255,200,0.02)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    for (let p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      p.alpha *= 0.998;

      // wrap around
      if (p.y < -10 || p.life <= 0) {
        p.x = Math.random() * cw;
        p.y = ch + 8;
        p.vx = (Math.random() - 0.5) * 0.4;
        p.vy = -0.2 - Math.random() * 0.4;
        p.life = Math.random() * 140 + 40;
        p.size = Math.random() * 2.6 + 0.8;
        p.alpha = Math.random() * 0.8 + 0.2;
      }

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 6);
      grad.addColorStop(0, `hsla(${p.hue}, 100%, 72%, ${p.alpha})`);
      grad.addColorStop(0.4, `hsla(${p.hue}, 90%, 60%, ${p.alpha * 0.6})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  // kick off canvas
  window.addEventListener('resize', resize);
  // small timeout to ensure layout settled
  setTimeout(() => {
    // Attach canvas to cover card element
    const parent = document.querySelector('.magic-canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    resize();
    draw();
  }, 80);

})();
