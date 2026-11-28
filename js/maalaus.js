// Maalauksellinen kansikuva: sukumökki talviyössä.
// Kuva maalataan kerroksittain canvasille. Päälle piirretään elävä kerros
// (lumisade, tuikkivat valot, savu, tähdenlento).
// Käyttää kuvitus.js:n funktioita rng() ja vakiota KANSI (900 x 1260).

const Maalaus = (() => {
  const W = 900;
  const H = 1260;
  const TAU = Math.PI * 2;
  // Puhelimen pystykuvaan lisätään taivasta ylös ja hankea alas.
  let YLA = 0;
  let ALA = 0;

  // Mökki on mitoitettu valokuvan pikseleinä; nämä sijoittavat sen kanteen.
  const MK = 0.438;
  const MX = 12;
  const MY = 912 - 862 * MK;
  const mx = (x) => MX + x * MK;
  const my = (y) => MY + y * MK;

  let r = rng(1850);
  const vali = (a, b) => a + r() * (b - a);
  const valitse = (lista) => lista[Math.floor(r() * lista.length)];

  // Elävän kerroksen kiinteät kohteet
  const valot = []; // { x, y, r, vari, vaihe }
  const ikkunat = []; // { x, y, r }
  const tuikkijat = []; // tähdet

  // ---------- Siveltimet ----------

  function liuku(c, x0, y0, x1, y1, pysakit) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [t, v] of pysakit) g.addColorStop(t, v);
    return g;
  }

  // Pehmeä valo. rgb muodossa '255,200,120'.
  function hehku(c, x, y, sade, rgb, a, tapa = 'lighter', litistys = 1) {
    if (tapa === 'lighter') { tapa = 'source-over'; a *= 0.55; }
    c.save();
    c.globalCompositeOperation = tapa;
    c.translate(x, y);
    c.scale(1, litistys);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, sade);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.45, `rgba(${rgb},${a * 0.4})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(-sade, -sade, sade * 2, sade * 2);
    c.restore();
  }

  function laikka(c, x, y, rx, ry, kulma, vari, a = 1) {
    c.globalAlpha = a;
    c.fillStyle = vari;
    c.beginPath();
    c.ellipse(x, y, rx, ry, kulma, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  }

  function polku(c, pisteet) {
    c.beginPath();
    pisteet.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }

  function veto(c, x0, y0, cx, cy, x1, y1, vari, leveys, a = 1) {
    c.globalAlpha = a;
    c.strokeStyle = vari;
    c.lineWidth = leveys;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(cx, cy, x1, y1);
    c.stroke();
    c.globalAlpha = 1;
  }

  // ---------- Taivas ----------

  function taivas(c) {
    c.fillStyle = liuku(c, 0, 0, 0, 860, [
      [0, '#3f5f72'], [0.28, '#5d808a'], [0.52, '#93aba0'], [0.7, '#d9cfa4'], [0.84, '#f0bd78'], [0.95, '#dd9063'], [1, '#c9816a'],
    ]);
    c.fillRect(0, -YLA, W, H + YLA + ALA);
    for (let i = 0; i < YLA * 4; i++) laikka(c, vali(-40, W + 40), vali(-YLA - 10, 20), vali(18, 70), vali(3, 9), vali(-0.2, 0.08), valitse(['#456778', '#557a86', '#36556a', '#668a90', '#4a6b70']), vali(0.16, 0.42));
    // Leveät, peittävät siveltimenvedot sävy sävyyn
    const nauhat = [
      [0, 240, ['#456778', '#557a86', '#36556a', '#668a90', '#4a6b70']],
      [220, 470, ['#6f9093', '#86a29c', '#9fb2a0', '#5f838c', '#b3bc9e']],
      [440, 640, ['#c9c6a0', '#e3cf9f', '#b0b9a0', '#efd49a', '#d9b98c']],
      [620, 830, ['#f2c27e', '#e7a468', '#f6d294', '#d4896a', '#c98d7e']],
    ];
    for (const [y0, y1, varit] of nauhat) {
      for (let i = 0; i < 520; i++) {
        const x = vali(-40, W + 40);
        const y = vali(y0 - 20, y1 + 20);
        const kulma = Math.sin(x * 0.006 + y * 0.011) * 0.22 - 0.07;
        laikka(c, x, y, vali(18, 70), vali(3, 9), kulma, valitse(varit), vali(0.16, 0.42));
      }
    }
    // Pitkät iltapilvet
    for (const [px, py, lev, vari] of [[150, 590, 230, '#f7dca8'], [640, 545, 270, '#e9b58c'], [420, 650, 300, '#f3c9a0'], [80, 470, 170, '#aebfae'], [780, 660, 210, '#b98287']]) {
      for (let i = 0; i < 90; i++) laikka(c, px + vali(-lev, lev) * 0.6, py + vali(-12, 12), vali(16, 60), vali(2, 7), -0.05, i % 3 ? vari : '#fbeac6', vali(0.14, 0.4));
    }
    // Muutama iltatähti
    for (let i = 0; i < 38; i++) {
      const x = vali(12, W - 12);
      const y = vali(12, 360);
      laikka(c, x, y, vali(0.9, 2), vali(0.9, 2), 0, '#fff2cc', vali(0.55, 1));
      if (i % 3 === 0) tuikkijat.push({ x, y, r: vali(3, 7), vaihe: vali(0, TAU), nopeus: vali(0.7, 1.8) });
    }
  }

  function kuu(c, x, y) {
    hehku(c, x, y, 70, '255,240,200', 0.45, 'source-over');
    c.save();
    c.beginPath();
    c.arc(x, y, 24, 0, TAU);
    c.clip();
    c.fillStyle = '#fbefc9';
    c.fillRect(x - 30, y - 30, 60, 60);
    for (let i = 0; i < 40; i++) laikka(c, x + vali(-22, 22), y + vali(-22, 22), vali(3, 11), vali(2, 6), vali(0, 3), valitse(['#e8d29a', '#fff9e4']), 0.35);
    c.restore();
  }

  // ---------- Puut ----------

  // Kuusi siveltimenvedoilla. savyt: tummasta vaaleaan.
  function kuusi(c, x, y, h, savyt, lumi, tiheys = 1) {
    const kerroksia = Math.max(7, Math.round(h / 15));
    veto(c, x, y, x, y - h * 0.5, x, y - h * 0.93, savyt[0], Math.max(2, h * 0.035));
    for (let i = 0; i < kerroksia; i++) {
      const t = i / kerroksia;
      const ty = y - h * 0.08 - t * h * 0.9;
      const lev = h * 0.27 * (1 - t) + h * 0.022;
      for (const m of [-1, 1]) {
        const pit = lev * vali(0.8, 1.18);
        const kx = x + m * pit;
        const ky = ty + pit * vali(0.2, 0.45);
        c.fillStyle = valitse(savyt);
        c.beginPath();
        c.moveTo(x, ty - h * 0.07);
        c.quadraticCurveTo(x + m * pit * 0.55, ty + 1, kx, ky);
        c.quadraticCurveTo(x + m * pit * 0.45, ky - 1, x, ty + h * 0.035);
        c.fill();
        const neulaset = Math.round(pit * 0.5 * tiheys);
        for (let j = 0; j < neulaset; j++) {
          const u = r();
          const px = x + m * pit * u;
          const py = ty - h * 0.03 + (ky - ty + h * 0.03) * u * u + vali(-1, h * 0.03);
          veto(c, px, py, px + m * 3, py + 2, px + m * vali(2, 7), py + vali(2, 7), valitse(savyt), vali(0.8, 2.2), 0.85);
        }
        if (lumi) {
          const kuunPuoli = m > 0 ? 1 : 0.78;
          const lunta = Math.round(pit * 0.2 * tiheys) + 2;
          for (let j = 0; j < lunta; j++) {
            const u = vali(0.12, 0.95);
            const px = x + m * pit * u;
            const py = ty - h * 0.05 + (ky - ty + h * 0.03) * u * u + vali(-2, 1);
            laikka(c, px, py + 1.6, vali(2, h * 0.032 + 2), vali(1, h * 0.011 + 1), m * 0.38, '#b4bcb8', 0.75 * kuunPuoli);
            laikka(c, px, py, vali(1.5, h * 0.026 + 1.5), vali(0.8, h * 0.008 + 0.8), m * 0.38, '#f8f0dc', kuunPuoli);
          }
        }
      }
    }
    if (lumi) laikka(c, x, y - h * 0.99, h * 0.012, h * 0.03, 0, '#f8f0dc');
  }

  function metsa(c) {
    const kerrokset = [
      { y: 744, h: [48, 96], vali: 14, savyt: ['#8ea39c', '#98aaa0', '#829891'] },
      { y: 768, h: [76, 140], vali: 25, savyt: ['#5f7c6e', '#6c8877', '#557165'] },
      { y: 792, h: [96, 175], vali: 46, savyt: ['#36503d', '#43604a', '#2c4436', '#566b45'] },
    ];
    kerrokset.forEach((k, i) => {
      for (let x = -20; x < W + 30; x += k.vali * vali(0.7, 1.3)) {
        kuusi(c, x, k.y + vali(-10, 10), vali(k.h[0], k.h[1]), k.savyt, i === 2, i === 2 ? 0.55 : 0.4);
      }
      for (let x = 0; x <= W; x += 80) hehku(c, x + vali(-30, 30), k.y - 6, vali(80, 130), '243,222,186', 0.2, 'source-over', 0.2);
    });
  }

  function oksa(c, x, y, kulma, pituus, leveys, taso) {
    const x1 = x + Math.cos(kulma) * pituus;
    const y1 = y + Math.sin(kulma) * pituus;
    veto(c, x, y, (x + x1) / 2 + vali(-5, 5), (y + y1) / 2 - vali(0, 6), x1, y1, taso > 2 ? '#7a4a26' : valitse(['#9a5a2c', '#7d4522', '#b07036']), leveys, 0.88);
    if (taso <= 0) return;
    for (let i = 0; i < 3; i++) {
      oksa(c, x1, y1, kulma + vali(-0.75, 0.75) + (taso < 2 ? 0.28 * Math.sign(Math.cos(kulma)) : 0), pituus * vali(0.62, 0.82), leveys * 0.6, taso - 1);
    }
  }

  function koivu(c, x, y, h) {
    const k = vali(-18, 18);
    for (let i = 0; i < 7; i++) {
      const t = 0.42 + i * 0.08;
      const m = i % 2 ? 1 : -1;
      oksa(c, x + k * t * t, y - h * t, -Math.PI / 2 + m * vali(0.45, 0.95), h * vali(0.08, 0.14), h * 0.0085, 3);
    }
    oksa(c, x + k, y - h * 0.96, -Math.PI / 2, h * 0.08, h * 0.008, 3);
    const lev = h * 0.045;
    c.fillStyle = liuku(c, x - lev, 0, x + lev, 0, [[0, '#a8823e'], [0.4, '#e2c783'], [0.75, '#f6ead0'], [1, '#d9bd84']]);
    c.beginPath();
    c.moveTo(x - lev / 2, y);
    c.quadraticCurveTo(x + k * 0.25 - lev / 3, y - h / 2, x + k - 1.5, y - h);
    c.lineTo(x + k + 1.5, y - h);
    c.quadraticCurveTo(x + k * 0.25 + lev / 3, y - h / 2, x + lev / 2, y);
    c.fill();
    for (let i = 0; i < 46; i++) {
      const t = r() * 0.85;
      laikka(c, x + k * t * t + vali(-lev * 0.25, lev * 0.25), y - h * t, vali(1, lev * 0.34), vali(0.6, 1.9), 0, '#3a2414', vali(0.55, 0.95));
    }
  }

  // ---------- Mökki ----------

  function lautaseina(c, pisteet, varjo = 0) {
    c.save();
    polku(c, pisteet);
    c.clip();
    c.fillStyle = '#93382a';
    c.fillRect(-60, 150, 2100, 740);
    for (let x = -40; x < 2040; x += 21) {
      c.fillStyle = valitse(['#9a3a2a', '#a8442f', '#8a3226', '#a03e2c', '#7f2f27']);
      c.fillRect(x, 150, 17, 740);
      c.fillStyle = 'rgba(244,180,130,.2)';
      c.fillRect(x + 17, 150, 3, 740);
      c.fillStyle = 'rgba(66,22,12,.5)';
      c.fillRect(x + 20, 150, 4, 740);
    }
    for (let i = 0; i < 1500; i++) {
      laikka(c, vali(-40, 2040), vali(160, 870), vali(2, 6), vali(10, 36), 0, valitse(['#c05a38', '#6a2418', '#b04a30', '#74302a']), vali(0.08, 0.3));
    }
    // Yön sinertävä varjo ylhäällä
    c.fillStyle = liuku(c, 0, 200, 0, 862, [[0, 'rgba(50,40,50,.22)'], [0.6, 'rgba(60,30,20,.04)'], [1, 'rgba(255,190,110,.12)']]);
    c.fillRect(-60, 150, 2100, 740);
    if (varjo) {
      c.fillStyle = `rgba(55,22,20,${varjo})`;
      c.fillRect(-60, 150, 2100, 740);
    }
    c.restore();
  }

  // Paksu lumi katolla.
  function lumikatto(c, pisteet, ylaY, alaY) {
    c.save();
    polku(c, pisteet);
    c.fillStyle = liuku(c, 0, ylaY, 0, alaY, [[0, '#fbf4e0'], [0.6, '#e9e2cf'], [1, '#bfc0b6']]);
    c.shadowColor = 'rgba(70,40,20,.4)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 5;
    c.fill();
    c.restore();
    c.save();
    polku(c, pisteet);
    c.clip();
    const xs = pisteet.map((p) => p[0]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    for (let i = 0; i < (x1 - x0) * 0.8; i++) {
      laikka(c, vali(x0, x1), vali(ylaY, alaY), vali(10, 44), vali(2, 8), vali(-0.15, 0.15), valitse(['#fffaea', '#c3c8c0', '#f4ecd8', '#aeb6b4', '#f6dcc0']), vali(0.12, 0.45));
    }
    c.restore();
  }

  // Lumen reuna: pyöreitä kinoksia viivaa pitkin ja jääpuikot räystäälle.
  function lumireuna(c, x0, y0, x1, y1, paksuus, puikot) {
    const pit = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d <= pit; d += 12) {
      const t = d / pit;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const kk = paksuus * vali(0.65, 1.25);
      const kulma = Math.atan2(y1 - y0, x1 - x0);
      laikka(c, x, y + kk * 0.35, 15, kk * 0.8, kulma, '#aab2ae');
      laikka(c, x, y, 14, kk * 0.7, kulma, '#f8f1de');
    }
    if (!puikot) return;
    for (let x = x0 + 12; x < x1 - 8; x += vali(9, 30)) {
      const y = y0 + (y1 - y0) * ((x - x0) / (x1 - x0)) + paksuus * 0.8;
      const l = vali(9, 38);
      c.fillStyle = liuku(c, 0, y, 0, y + l, [[0, 'rgba(238,236,222,.95)'], [1, 'rgba(190,200,196,.2)']]);
      polku(c, [[x - 3, y], [x + 3, y], [x, y + l]]);
      c.fill();
    }
  }

  function ikkuna(c, x, y, w, h, o = {}) {
    const puite = o.puite || '#2f5c35';
    c.fillStyle = '#e9e2d4';
    c.shadowColor = 'rgba(20,0,10,.55)';
    c.shadowBlur = 8;
    c.fillRect(x - 13, y - 13, w + 26, h + 26);
    c.fillRect(x - 20, y - 22, w + 40, 12);
    c.shadowBlur = 0;
    const g = c.createRadialGradient(x + w / 2, y + h * 0.66, 4, x + w / 2, y + h * 0.6, Math.max(w, h) * 0.85);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(0.35, '#f7b445');
    g.addColorStop(0.75, '#cf7122');
    g.addColorStop(1, '#7a3214');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    if (o.verhot !== false && w > 50) {
      c.fillStyle = 'rgba(255,238,205,.8)';
      for (const m of [0, 1]) {
        const sx = m ? x + w : x;
        const s = m ? -1 : 1;
        c.beginPath();
        c.moveTo(sx, y);
        c.lineTo(sx + s * w * 0.42, y);
        c.quadraticCurveTo(sx + s * w * 0.1, y + h * 0.4, sx + s * w * 0.14, y + h * 0.62);
        c.quadraticCurveTo(sx + s * w * 0.06, y + h * 0.8, sx + s * w * 0.12, y + h);
        c.lineTo(sx, y + h);
        c.fill();
      }
    }
    // Elävät kynttilät messinkijaloissa
    if (o.kynttilat) {
      for (const [osa, korkeus] of [[0.34, 0.24], [0.68, 0.17]]) {
        const kx = x + w * osa;
        const kk = h * korkeus;
        laikka(c, kx, y + h - 5, 10, 4, 0, '#8a5a12');
        c.fillStyle = '#8a5a12';
        c.fillRect(kx - 2, y + h - 14, 4, 10);
        c.fillStyle = '#fbf0cf';
        c.fillRect(kx - 3.2, y + h - 13 - kk, 6.4, kk);
        hehku(c, kx, y + h - 21 - kk, 28, '255,200,100', 0.8);
        laikka(c, kx, y + h - 21 - kk, 3.6, 9, 0, '#fffdf0');
      }
    }
    c.strokeStyle = puite;
    c.lineWidth = 7;
    c.strokeRect(x, y, w, h);
    c.lineWidth = 5;
    c.beginPath();
    const pystyt = o.ruudut ? o.ruudut[0] : 2;
    const vaakat = o.ruudut ? o.ruudut[1] : 2;
    for (let i = 1; i < pystyt; i++) { c.moveTo(x + (w * i) / pystyt, y); c.lineTo(x + (w * i) / pystyt, y + h); }
    for (let i = 1; i < vaakat; i++) {
      const vy = y + (o.ruudut ? (h * i) / vaakat : h * 0.34);
      c.moveTo(x, vy);
      c.lineTo(x + w, vy);
    }
    c.stroke();
    lumireuna(c, x - 14, y + h + 15, x + w + 14, y + h + 15, 9, false);
    lumireuna(c, x - 16, y - 24, x + w + 16, y - 24, 5, false);
    hehku(c, x + w / 2, y + h / 2, Math.max(w, h) * 1.25, '255,155,55', 0.24);
    ikkunat.push({ x: mx(x + w / 2), y: my(y + h / 2), r: Math.max(w, h) * MK * 1.1, vaihe: vali(0, TAU) });
  }

  function kranssi(c, x, y, sade) {
    for (let i = 0; i < 130; i++) {
      const a = vali(0, TAU);
      const d = sade + vali(-sade * 0.2, sade * 0.2);
      laikka(c, x + Math.cos(a) * d, y + Math.sin(a) * d, sade * 0.24, sade * 0.08, a + vali(0.8, 2), valitse(['#1f5a38', '#2f7448', '#16452b', '#448a55']));
    }
    for (let i = 0; i < 9; i++) {
      const a = vali(0, TAU);
      laikka(c, x + Math.cos(a) * sade, y + Math.sin(a) * sade, 3.4, 3.4, 0, '#e0342c');
    }
    c.fillStyle = '#d42c28';
    polku(c, [[x, y + sade], [x - 15, y + sade - 9], [x - 13, y + sade + 8]]);
    c.fill();
    polku(c, [[x, y + sade], [x + 15, y + sade - 9], [x + 13, y + sade + 8]]);
    c.fill();
    polku(c, [[x - 3, y + sade], [x - 9, y + sade + 28], [x, y + sade + 20], [x + 9, y + sade + 28], [x + 3, y + sade]]);
    c.fill();
  }

  function ovi(c, x, y, w, h, ruudut) {
    c.fillStyle = '#e9e2d4';
    c.fillRect(x - 11, y - 11, w + 22, h + 11);
    c.fillStyle = liuku(c, x, y, x, y + h, [[0, '#c98a12'], [0.45, '#f0b022'], [1, '#b87408']]);
    c.fillRect(x, y, w, h);
    for (let i = 0; i < 90; i++) laikka(c, x + vali(3, w - 3), y + vali(10, h - 10), vali(1, 3), vali(8, 22), 0, valitse(['#ffd060', '#a86c06']), vali(0.12, 0.35));
    c.strokeStyle = '#8c5a05';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x + w / 2, y);
    c.lineTo(x + w / 2, y + h);
    c.stroke();
    for (const px of [x + 9, x + w / 2 + 6]) {
      const pw = w / 2 - 15;
      c.strokeRect(px, y + h * 0.6, pw, h * 0.32);
      c.fillStyle = ruudut ? '#ffe28a' : '#ffd266';
      c.fillRect(px, y + 12, pw, h * 0.34);
      c.save();
      c.strokeStyle = '#c98a12';
      c.lineWidth = 3;
      c.strokeRect(px, y + 12, pw, h * 0.34);
      if (ruudut) {
        c.beginPath();
        c.moveTo(px + pw / 2, y + 12);
        c.lineTo(px + pw / 2, y + 12 + h * 0.34);
        c.moveTo(px, y + 12 + h * 0.17);
        c.lineTo(px + pw, y + 12 + h * 0.17);
        c.stroke();
      }
      c.restore();
      hehku(c, px + pw / 2, y + h * 0.24, 46, '255,180,70', 0.3);
    }
    kranssi(c, x + w / 2, y + h * 0.35, w * 0.23);
  }

  // Hieman elävä ruskea piirrosviiva, kuten vanhassa kuvituksessa.
  function aariviiva(c, pisteet, leveys = 5) {
    for (let i = 0; i < pisteet.length - 1; i++) {
      const [x0, y0] = pisteet[i];
      const [x1, y1] = pisteet[i + 1];
      veto(c, x0 + vali(-3, 3), y0 + vali(-3, 3), (x0 + x1) / 2 + vali(-7, 7), (y0 + y1) / 2 + vali(-6, 6), x1 + vali(-3, 3), y1 + vali(-3, 3), '#4a2414', leveys * vali(0.7, 1.2), 0.8);
    }
  }

  function mokki(c) {
    c.save();
    c.translate(MX, MY);
    c.scale(MK, MK);

    // Vasen pieni siipi
    lautaseina(c, [[35, 604], [158, 604], [158, 866], [35, 866]], 0.22);
    ikkuna(c, 62, 646, 76, 108, { ruudut: [2, 2] });
    lumikatto(c, [[-16, 614], [24, 522], [164, 522], [164, 614]], 522, 614);
    lumireuna(c, -16, 612, 160, 612, 13, true);

    // Savupiiput
    c.fillStyle = '#23222b';
    c.fillRect(641, 240, 30, 104);
    c.fillRect(633, 232, 46, 14);
    lumireuna(c, 634, 230, 678, 230, 7, false);
    c.fillStyle = liuku(c, 1118, 0, 1250, 0, [[0, '#101016'], [0.5, '#34343f'], [1, '#17171d']]);
    c.fillRect(1118, 222, 132, 190);
    c.strokeStyle = '#4a4a58';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(1122, 232); c.lineTo(1182, 330); c.moveTo(1182, 232); c.lineTo(1122, 330);
    c.moveTo(1186, 232); c.lineTo(1246, 330); c.moveTo(1246, 232); c.lineTo(1186, 330);
    c.moveTo(1184, 222); c.lineTo(1184, 400);
    c.stroke();
    c.fillStyle = '#26262f';
    c.fillRect(1106, 204, 156, 22);
    lumireuna(c, 1112, 198, 1256, 198, 14, false);

    // Pitkä siipi
    lautaseina(c, [[150, 504], [1022, 504], [1022, 866], [150, 866]]);
    c.fillStyle = 'rgba(60,24,14,.45)';
    c.fillRect(150, 512, 870, 26);
    lumikatto(c, [[60, 500], [226, 292], [1130, 330], [1130, 500]], 292, 500);
    lumireuna(c, 226, 294, 1120, 332, 12, false);
    c.fillStyle = '#1d1c24';
    c.fillRect(66, 496, 950, 15);
    lumireuna(c, 62, 494, 1010, 494, 15, true);
    ikkuna(c, 357, 610, 106, 158, { kynttilat: true });
    c.fillStyle = '#e9e2d4';
    c.fillRect(636, 597, 326, 15);
    ikkuna(c, 662, 628, 56, 120, { ruudut: [2, 3], verhot: false });
    ikkuna(c, 888, 628, 56, 120, { ruudut: [2, 3], verhot: false });
    ovi(c, 754, 630, 104, 176, false);
    c.fillStyle = '#4d3a2c';
    polku(c, [[700, 866], [700, 834], [735, 828], [735, 808], [880, 808], [880, 828], [915, 834], [915, 866]]);
    c.fill();
    lumireuna(c, 738, 808, 878, 808, 8, false);
    lumireuna(c, 702, 834, 912, 834, 9, false);

    // Päätysiipi
    lautaseina(c, [[1010, 866], [1010, 492], [1450, 200], [1750, 420], [1750, 866]]);
    c.fillStyle = '#541419';
    c.fillRect(1100, 464, 450, 11);
    c.fillRect(1006, 492, 9, 374);
    lumikatto(c, [[928, 522], [1450, 160], [1804, 430], [1750, 442], [1450, 214], [1004, 526]], 160, 522);
    lumireuna(c, 930, 520, 1450, 164, 11, false);
    lumireuna(c, 1450, 164, 1800, 430, 11, false);
    ikkuna(c, 1392, 306, 84, 132, { puite: '#cfc8bb', kynttilat: true, verhot: false });
    ikkuna(c, 1207, 606, 100, 164, { kynttilat: true });
    ikkuna(c, 1016, 612, 22, 148, { ruudut: [1, 3] });

    // Kuisti
    lautaseina(c, [[1450, 592], [1608, 584], [1608, 868], [1450, 854]], 0.24);
    ikkuna(c, 1470, 612, 118, 160, { puite: '#e9e2d4', ruudut: [4, 3], verhot: false });
    lautaseina(c, [[1606, 866], [1606, 580], [1800, 424], [1996, 580], [1908, 582], [1908, 866]]);
    c.fillStyle = '#e9e2d4';
    c.fillRect(1620, 570, 290, 24);
    for (let x = 1622; x < 1900; x += 20) { polku(c, [[x, 593], [x + 10, 608], [x + 20, 593]]); c.fill(); }
    ikkuna(c, 1646, 620, 42, 152, { puite: '#e9e2d4', ruudut: [1, 4] });
    ikkuna(c, 1842, 620, 42, 152, { puite: '#e9e2d4', ruudut: [1, 4] });
    ovi(c, 1708, 610, 112, 226, true);
    lumikatto(c, [[1388, 588], [1798, 402], [1626, 586]], 402, 590);
    c.fillStyle = '#f8f1de';
    polku(c, [[1798, 396], [2016, 578], [1980, 594], [1800, 446], [1624, 594], [1590, 582]]);
    c.fill();
    lumireuna(c, 1590, 578, 1798, 400, 9, false);
    lumireuna(c, 1798, 400, 2012, 576, 9, false);
    lumireuna(c, 1392, 590, 1600, 584, 11, true);
    veto(c, 1766, 478, 1766, 490, 1766, 500, '#1b130e', 4);
    hehku(c, 1766, 548, 105, '255,170,70', 0.55);
    c.fillStyle = '#4d3a2c';
    c.fillRect(1626, 838, 378, 30);
    lumireuna(c, 1628, 840, 2000, 840, 10, false);

    // Syöksytorvet
    c.strokeStyle = '#17161e';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(80, 505); c.quadraticCurveTo(154, 540, 152, 590); c.lineTo(152, 866);
    c.moveTo(1022, 505); c.quadraticCurveTo(1076, 560, 1070, 610); c.lineTo(1070, 862);
    c.stroke();

    aariviiva(c, [[152, 512], [152, 866]]);
    aariviiva(c, [[1010, 500], [1010, 866]]);
    aariviiva(c, [[1750, 440], [1750, 580]]);
    aariviiva(c, [[1908, 590], [1908, 862]]);
    aariviiva(c, [[1450, 598], [1450, 852]]);
    aariviiva(c, [[62, 505], [228, 296], [640, 312], [1120, 332]], 4);
    aariviiva(c, [[930, 524], [1450, 162], [1802, 432]], 4);
    aariviiva(c, [[1390, 592], [1798, 400], [2012, 578]], 4);
    aariviiva(c, [[150, 866], [1010, 866], [1450, 856], [1900, 866]]);
    c.restore();
    lyhty(c, mx(1766), my(576), 0.82, false);
  }

  // ---------- Piha ----------

  function kinos(c, ylareuna, savy0, savy1) {
    c.beginPath();
    c.moveTo(-20, H + ALA + 20);
    c.lineTo(-20, ylareuna(0));
    for (let x = 0; x <= W + 20; x += 12) c.lineTo(x, ylareuna(x));
    c.lineTo(W + 20, H + ALA + 20);
    c.closePath();
    c.fillStyle = liuku(c, 0, ylareuna(450), 0, ylareuna(450) + 230, [[0, savy0], [1, savy1]]);
    c.fill();
  }

  function lumipiha(c) {
    kinos(c, (x) => 902 + Math.sin(x * 0.014) * 6 + Math.sin(x * 0.041) * 3, '#f4ead2', '#dcd3bd');
    // Siveltimenvedot hangessa
    for (let i = 0; i < 2300 + ALA * 5; i++) {
      const y = 912 + Math.pow(r(), 1.1) * (350 + ALA);
      const x = vali(-20, W + 20);
      laikka(c, x, y, vali(10, 48), vali(1.5, 5), Math.sin(x * 0.01) * 0.12, valitse(['#fffaea', '#c6cac0', '#a9b4b2', '#efd3b4', '#f8f0da', '#d8cfba']), vali(0.14, 0.4));
    }
    // Lämmin valo ikkunoista ja ovilta hangelle
    for (const [x, y, s, a] of [[410, 870, 190, 0.42], [806, 870, 230, 0.5], [1258, 870, 170, 0.4], [1530, 872, 190, 0.45], [1764, 880, 240, 0.6], [100, 872, 140, 0.34]]) {
      hehku(c, mx(x), my(y) + 20, s * MK * 1.15, '255,150,50', a, 'soft-light', 0.55);
      hehku(c, mx(x), my(y) + 16, s * MK, '255,165,70', a * 0.55, 'source-over', 0.42);
    }
    // Polku ovelta
    c.save();
    c.filter = 'blur(6px)';
    c.fillStyle = 'rgba(140,140,132,.28)';
    c.beginPath();
    c.moveTo(mx(780), 906);
    c.bezierCurveTo(mx(760), 990, 520, 1040, 400, H);
    c.lineTo(560, H);
    c.bezierCurveTo(620, 1060, mx(880), 980, mx(850), 906);
    c.fill();
    c.restore();
    for (let i = 0; i < 17; i++) {
      const t = i / 17;
      const x = mx(812) + (478 - mx(812)) * t * t + (i % 2 ? 7 : -7);
      const y = 918 + t * (340 + ALA);
      laikka(c, x, y, 3.5 + t * 8, 2 + t * 3.6, 0.2, '#8d8f88', 0.7);
      laikka(c, x, y + 2 + t * 2, 3 + t * 6.5, 1 + t * 1.6, 0.2, '#fffaea', 0.8);
    }
    // Kimmellys
    for (let i = 0; i < 130; i++) {
      const x = vali(0, W);
      const y = vali(915, H);
      laikka(c, x, y, vali(0.5, 1.5), vali(0.5, 1.5), 0, '#ffffff', vali(0.4, 1));
      if (i % 12 === 0) tuikkijat.push({ x, y, r: vali(2.5, 5.5), vaihe: vali(0, TAU), nopeus: vali(1, 2.8) });
    }
    // Kinos seinänvierustalle
    for (let x = 0; x < W; x += 9) laikka(c, x, 909 + Math.sin(x * 0.05) * 3, vali(10, 20), vali(4, 9), 0, valitse(['#f6edd8', '#d6d3c4', '#fffaea']), 0.95);
  }

  // Taottu kynttilälyhty. (x, y) on lyhdyn pohja kannen koordinaateissa.
  function lyhty(c, x, y, k, maassa) {
    if (maassa) {
      hehku(c, x, y + 3, 62 * k, '255,150,50', 0.6, 'source-over', 0.3);
      hehku(c, x, y + 3, 80 * k, '255,170,70', 0.5, 'soft-light', 0.4);
    }
    hehku(c, x, y - 15 * k, 46 * k, '255,165,60', 0.5);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    const lasi = c.createRadialGradient(0, -13, 1, 0, -13, 17);
    lasi.addColorStop(0, '#fff3c0');
    lasi.addColorStop(0.45, '#ffb83f');
    lasi.addColorStop(1, '#a4501a');
    c.fillStyle = lasi;
    polku(c, [[-8, -3], [-10.5, -25], [10.5, -25], [8, -3]]);
    c.fill();
    // Kynttilä ja liekki
    c.fillStyle = '#f6e7bd';
    c.fillRect(-2.2, -12, 4.4, 9);
    laikka(c, 0, -16.5, 2.3, 5, 0, '#fffdf0');
    // Taottu runko
    c.strokeStyle = '#1b130e';
    c.lineWidth = 1.9;
    c.lineJoin = 'round';
    polku(c, [[-8, -3], [-10.5, -25], [10.5, -25], [8, -3]]);
    c.stroke();
    c.beginPath();
    c.moveTo(-5, -3); c.lineTo(-6.2, -25);
    c.moveTo(5, -3); c.lineTo(6.2, -25);
    c.stroke();
    c.fillStyle = '#1b130e';
    c.fillRect(-10, -4, 20, 4.5);
    polku(c, [[-13, -25], [-4, -33], [4, -33], [13, -25]]);
    c.fill();
    c.fillRect(-4, -36, 8, 3.5);
    c.beginPath();
    c.arc(0, -40, 4.5, 0, TAU);
    c.stroke();
    c.restore();
    // Lunta lyhdyn katolla
    laikka(c, x - 1 * k, y - 31.5 * k, 8 * k, 2.3 * k, 0, '#f8f1de', 0.95);
    ikkunat.push({ x, y: y - 14 * k, r: 36 * k, vaihe: vali(0, TAU) });
  }

  function lyhtytolppa(c, x, y) {
    c.fillStyle = liuku(c, x - 5, 0, x + 5, 0, [[0, '#2a1a10'], [0.6, '#6a4a2c'], [1, '#3a2616']]);
    c.fillRect(x - 5, y - 132, 10, 134);
    veto(c, x, y - 128, x + 22, y - 134, x + 38, y - 126, '#2a1a10', 5);
    veto(c, x, y - 100, x + 12, y - 106, x + 24, y - 128, '#2a1a10', 3);
    laikka(c, x, y - 133, 9, 4, 0, '#f8f1de');
    veto(c, x + 36, y - 126, x + 36, y - 118, x + 36, y - 112, '#1b130e', 1.8);
    lyhty(c, x + 36, y - 54, 1.45, false);
    hehku(c, x + 36, y + 2, 105, '255,155,55', 0.5, 'source-over', 0.28);
    for (let i = 0; i < 14; i++) laikka(c, x + vali(-18, 18), y + vali(-3, 4), vali(8, 18), vali(3, 6), 0, valitse(['#f6edd8', '#d3d0c2', '#fffaea']));
  }

  // Linnuille pystytetty kauralyhde punatulkkuineen.
  function kauralyhde(c, x, y) {
    c.fillStyle = '#4a3120';
    c.fillRect(x - 4, y - 118, 8, 120);
    const ty = y - 112;
    for (let i = 0; i < 150; i++) {
      const a = -Math.PI / 2 + vali(-0.72, 0.72);
      const l = vali(34, 76);
      const vari = valitse(['#d9ab4e', '#b98a34', '#eccb74', '#9c7128']);
      const x1 = x + Math.cos(a) * l;
      const y1 = ty + Math.sin(a) * l;
      veto(c, x, ty, x + Math.cos(a) * l * 0.5, ty + Math.sin(a) * l * 0.62, x1, y1, vari, 1.6);
      if (i % 2) laikka(c, x1, y1, 5, 1.9, a, vari);
    }
    for (let i = 0; i < 60; i++) {
      const a = Math.PI / 2 + vali(-0.5, 0.5);
      const l = vali(14, 34);
      veto(c, x, ty, x, ty + l * 0.5, x + Math.cos(a) * l, ty + Math.sin(a) * l, valitse(['#c99a40', '#a67a2c']), 1.6);
    }
    c.fillStyle = '#9c2a22';
    c.fillRect(x - 9, ty - 4, 18, 7);
    for (let i = 0; i < 18; i++) laikka(c, x + vali(-30, 30), ty - 66 + Math.abs(vali(-14, 14)), vali(4, 10), vali(1.5, 3), 0, '#f8f1de', 0.92);
    for (const [px, py, m] of [[x + 25, ty - 34, 1], [x - 27, ty - 16, -1]]) {
      laikka(c, px, py, 8, 6.5, 0, '#c9372b');
      laikka(c, px - 4 * m, py - 2, 6, 4, 0.4 * m, '#59616f');
      laikka(c, px + 6 * m, py - 5, 4.6, 4.3, 0, '#14131a');
      laikka(c, px - 10 * m, py + 2, 6, 1.8, 0.35 * m, '#14131a');
      laikka(c, px + 10.5 * m, py - 4.4, 2.2, 1.4, 0, '#d8c39a');
    }
  }

  function puukelkka(c, x, y) {
    laikka(c, x, y + 4, 52, 6, 0, '#8d8f88', 0.45);
    veto(c, x - 40, y, x, y + 4, x + 34, y, '#4a2f1b', 4.5);
    veto(c, x + 34, y, x + 56, y - 3, x + 48, y - 20, '#4a2f1b', 4.5);
    for (const px of [x - 28, x + 4, x + 28]) veto(c, px, y, px, y - 8, px, y - 17, '#5e3c22', 4);
    veto(c, x - 38, y - 18, x - 4, y - 20, x + 38, y - 18, '#87592f', 7);
    veto(c, x - 34, y - 22, x - 4, y - 25, x + 30, y - 22, '#f8f1de', 3.5);
    veto(c, x + 48, y - 20, x + 74, y - 2, x + 92, y + 2, '#6b5338', 1.4);
  }

  // ---------- Viimeistely ----------

  // Lyhyet, ympäristön väriset vedot tekevät pinnasta maalauksen näköisen.
  function sivellinpinta(c, s) {
    const lahde = c.getImageData(0, 0, W * s, (H + YLA + ALA) * s).data;
    const vedot = (n, y0, y1, pit, lev, a, hajonta) => {
      for (let i = 0; i < n; i++) {
        const x = vali(0, W - 1);
        const y = vali(y0, y1 - 1);
        const k = (Math.floor((y + YLA) * s) * W * s + Math.floor(x * s)) * 4;
        const e = vali(-hajonta, hajonta);
        const vari = `rgb(${lahde[k] + e},${lahde[k + 1] + e},${lahde[k + 2] + e * 0.6})`;
        const kulma = Math.sin(x * 0.009 + y * 0.005) * 0.7 + Math.cos(y * 0.014 - x * 0.004) * 0.4;
        laikka(c, x, y, vali(pit * 0.6, pit * 1.5), vali(lev * 0.6, lev * 1.4), kulma, vari, a);
      }
    };
    vedot(3600 + YLA * 6, -YLA, 590, 12, 3.6, 0.62, 13);
    vedot(2600, 590, 912, 3.6, 1.5, 0.42, 11);
    vedot(2400 + ALA * 6, 912, H + ALA, 14, 3.4, 0.55, 11);
    // Paperin läikät, kuidut ja rae
    c.save();
    c.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 260; i++) hehku(c, vali(0, W), vali(-YLA, H + ALA), vali(30, 110), valitse(['222,190,140', '205,180,150']), vali(0.05, 0.12), 'multiply');
    c.fillStyle = 'rgba(247,232,200,.34)';
    c.fillRect(0, -YLA, W, H + YLA + ALA);
    c.restore();
    for (let i = 0; i < 1100; i++) {
      const x = vali(0, W);
      const y = vali(-YLA, H + ALA);
      veto(c, x, y, x + vali(-4, 4), y + vali(-4, 4), x + vali(-9, 9), y + vali(-9, 9), i % 2 ? '#fff6dc' : '#6a4a2c', 0.6, 0.2);
    }
    for (let i = 0; i < 34000; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,248,224,.13)' : 'rgba(70,40,15,.11)';
      c.fillRect(vali(0, W), vali(-YLA, H + ALA), vali(0.7, 1.8), vali(0.7, 1.8));
    }
    const v = c.createRadialGradient(W / 2, 700, 430, W / 2, 660, 900 + YLA);
    v.addColorStop(0, 'rgba(110,64,24,0)');
    v.addColorStop(1, 'rgba(110,64,24,.34)');
    c.fillStyle = v;
    c.fillRect(0, -YLA, W, H + YLA + ALA);
  }

  // vainKuva: maalataan satukuvan taustaksi koskematta kannen eläviin kohteisiin.
  function maalaa(kangas, vainKuva = false) {
    r = rng(1850);
    const talteen = vainKuva ? [valot.slice(), ikkunat.slice(), tuikkijat.slice()] : null;
    valot.length = ikkunat.length = tuikkijat.length = 0;
    const s = 2;
    const [yla, ala] = [YLA, ALA];
    if (vainKuva) YLA = ALA = 0;
    kangas.width = W * s;
    kangas.height = (H + YLA + ALA) * s;
    const c = kangas.getContext('2d', { willReadFrequently: true });
    c.scale(s, s);
    c.translate(0, YLA);

    taivas(c);
    metsa(c);
    for (const [x, y, h] of [[70, 850, 300], [190, 820, 350], [300, 800, 290], [575, 790, 270], [850, 840, 330]]) koivu(c, x, y, h);
    kuusi(c, 8, 900, 330, ['#2c4535', '#3a5641', '#223629', '#4f6340'], true);
    kuusi(c, 898, 905, 300, ['#2c4535', '#3a5641', '#223629', '#4f6340'], true);
    lumipiha(c);
    mokki(c);
    // Kinos mökin eteen
    for (let x = 0; x < W; x += 7) laikka(c, x, my(868) + Math.sin(x * 0.037) * 3 + vali(-1, 2), vali(9, 18), vali(3, 7), 0, valitse(['#f6edd8', '#d3d0c2', '#fffaea']), 0.97);
    kuusi(c, 40, 944, 190, ['#2f4a38', '#3d5c44', '#243a2d', '#536a42'], true, 1.1);
    for (const [x, y, k] of [[mx(704), 936, 0.95], [mx(910), 936, 0.95], [mx(1664), 940, 1]]) lyhty(c, x, y, k, true);
    lyhtytolppa(c, 92, 956);
    puukelkka(c, 232, 950);
    kauralyhde(c, 868, 966);
    lyhty(c, 505, 962, 1.15, true);
    sivellinpinta(c, s);
    kuu(c, 846, 62 - YLA);
    // Valot vielä kirkkaiksi viimeistelyn jälkeen
    for (const v of valot) hehku(c, v.x, v.y, v.r * 1.3, v.rgb, 0.35);
    for (const i of ikkunat) hehku(c, i.x, i.y, i.r * 1.2, '255,170,70', 0.1, 'screen');
    if (talteen) [valot, ikkunat, tuikkijat].forEach((lista, i) => { lista.length = 0; lista.push(...talteen[i]); });
    [YLA, ALA] = [yla, ala];
  }

  // ---------- Elävä kerros ----------

  function elava(kangas, onkoTauolla) {
    const s = 1.5;
    kangas.width = W * s;
    kangas.height = (H + YLA + ALA) * s;
    const c = kangas.getContext('2d');
    c.scale(s, s);
    c.translate(0, YLA);
    const levossa = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = rng(77);
    const hiutaleet = Array.from({ length: 130 }, (_, i) => {
      const taso = i < 90 ? 0 : i < 122 ? 1 : 2;
      return {
        x: a() * W, y: a() * (H + YLA + ALA), taso,
        r: [0.9, 1.9, 4.2][taso] * (0.7 + a() * 0.7),
        v: [14, 28, 52][taso] * (0.8 + a() * 0.5),
        vaihe: a() * TAU,
      };
    });
    // Pehmeä hiutale valmiiksi piirrettynä
    const hiutale = document.createElement('canvas');
    hiutale.width = hiutale.height = 32;
    const hc = hiutale.getContext('2d');
    hehku(hc, 16, 16, 16, '255,255,255', 1, 'source-over');
    hc.fillStyle = 'rgba(255,255,255,.75)';
    hc.beginPath();
    hc.arc(16, 16, 6, 0, TAU);
    hc.fill();

    let edellinen = 0;
    function ruutu(ms) {
      if (!levossa) requestAnimationFrame(ruutu);
      if (onkoTauolla() || (ms && ms - edellinen < 32)) return;
      edellinen = ms;
      const t = ms / 1000;
      c.clearRect(0, -YLA, W, H + YLA + ALA);

      // Savu
      for (const [sx, sy] of [[mx(1184), my(192)], [mx(656), my(224)]]) {
        for (let i = 0; i < 9; i++) {
          const u = (t * 0.075 + i / 9) % 1;
          hehku(c, sx + Math.sin(u * 5 + t * 0.4) * 11 * u + u * 62, sy - u * 150, 9 + u * 36, '232,222,204', 0.34 * (1 - u), 'source-over');
        }
      }
      for (const i of ikkunat) hehku(c, i.x, i.y, i.r, '255,165,60', 0.05 + 0.035 * Math.sin(t * 3.1 + i.vaihe) * Math.sin(t * 1.3 + i.vaihe * 2));
      for (const v of valot) {
        const voima = Math.sin(t * 2.2 + v.vaihe);
        if (voima > 0) hehku(c, v.x, v.y, v.r * 1.9, v.rgb, voima * 0.6);
      }
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = '#fff';
      c.lineCap = 'round';
      for (const k of tuikkijat) {
        const voima = Math.pow(Math.max(0, Math.sin(t * k.nopeus + k.vaihe)), 6);
        if (voima < 0.03) continue;
        c.globalAlpha = voima;
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(k.x - k.r, k.y); c.lineTo(k.x + k.r, k.y);
        c.moveTo(k.x, k.y - k.r); c.lineTo(k.x, k.y + k.r);
        c.stroke();
      }
      c.restore();
      for (const h of hiutaleet) {
        const y = (h.y + t * h.v) % (H + YLA + ALA + 20) - 10 - YLA;
        const x = (h.x + Math.sin(t * 0.6 + h.vaihe) * (8 + h.taso * 12) + W) % W;
        c.globalAlpha = [0.65, 0.85, 0.5][h.taso];
        c.drawImage(hiutale, x - h.r * 1.7, y - h.r * 1.7, h.r * 3.4, h.r * 3.4);
      }
      c.globalAlpha = 1;
    }
    requestAnimationFrame(ruutu);
    if (levossa) ruutu(0);
  }

  // Sisäkuvien (sadunkuvat.js) käyttämät siveltimet.
  const tyokalut = { liuku, hehku, laikka, polku, veto, kuusi, vali, valitse, aseta: (siemen) => { r = rng(siemen); } };

  // Valitsee kuvan muodon: korkea = puhelin pystyssä. Palauttaa koko korkeuden.
  function muoto(korkea) {
    YLA = korkea ? 300 : 0;
    ALA = korkea ? 340 : 0;
    return { korkeus: H + YLA + ALA, yla: YLA };
  }

  return { maalaa, elava, muoto, tyokalut };
})();
