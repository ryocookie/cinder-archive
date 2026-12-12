// Vector art for Cinder Archive: every creature, the archivist, and the
// small icons on cards, map nodes and relics are drawn with canvas paths
// — no images, no emoji. Each creature is centred on (x, y) and drawn at
// `size` pixels tall; `t` is seconds for idle motion, `flash` 0..1
// whitens the silhouette right after a hit.

function shade(ctx, flash) {
  return flash > 0.4;
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function eye(ctx, x, y, r, color = '#ffd97a') {
  ellipse(ctx, x, y, r, r * 1.15, color);
  ellipse(ctx, x, y, r * 0.45, r * 0.6, '#1c110a');
}

function drawMoth(ctx, x, y, s, t, flash) {
  const flap = Math.sin(t * 9) * 0.35;
  const wing = shade(ctx, flash) ? '#ffffff' : '#7a5c8f';
  const body = shade(ctx, flash) ? '#ffffff' : '#4a3560';
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y - s * 0.1);
    ctx.rotate(dir * (0.5 + flap));
    ellipse(ctx, dir * s * 0.3, -s * 0.12, s * 0.3, s * 0.16, wing);
    ellipse(ctx, dir * s * 0.26, s * 0.12, s * 0.22, s * 0.12, wing);
    ctx.restore();
  }
  ellipse(ctx, x, y, s * 0.14, s * 0.3, body);
  ellipse(ctx, x, y - s * 0.3, s * 0.13, s * 0.13, body);
  eye(ctx, x - s * 0.05, y - s * 0.31, s * 0.035);
  eye(ctx, x + s * 0.05, y - s * 0.31, s * 0.035);
  ctx.strokeStyle = body;
  ctx.lineWidth = s * 0.03;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + dir * s * 0.05, y - s * 0.4);
    ctx.quadraticCurveTo(x + dir * s * 0.2, y - s * 0.55, x + dir * s * 0.26, y - s * 0.48);
    ctx.stroke();
  }
}

function drawWraith(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#5b6b7d';
  const dark = shade(ctx, flash) ? '#e8e8e8' : '#37424f';
  const sway = Math.sin(t * 2.2) * s * 0.03;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3 + sway, y + s * 0.42);
  ctx.quadraticCurveTo(x - s * 0.38 + sway, y - s * 0.3, x + sway, y - s * 0.42);
  ctx.quadraticCurveTo(x + s * 0.38 + sway, y - s * 0.3, x + s * 0.3 + sway, y + s * 0.42);
  for (let i = 0; i < 5; i += 1) {
    const fx = x + s * 0.3 - (i + 0.5) * s * 0.12 + sway;
    ctx.lineTo(fx, y + s * (0.32 + (i % 2) * 0.08));
  }
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x + sway, y - s * 0.22, s * 0.2, s * 0.18, dark);
  eye(ctx, x - s * 0.08 + sway, y - s * 0.24, s * 0.045, '#aee6ff');
  eye(ctx, x + s * 0.08 + sway, y - s * 0.24, s * 0.045, '#aee6ff');
  ellipse(ctx, x + sway, y - s * 0.1, s * 0.05, s * 0.08, '#10161d');
}

function drawImp(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#b5552d';
  const dark = shade(ctx, flash) ? '#f0f0f0' : '#7e3a1e';
  // Candle body with a flame for hair.
  blob(ctx, [[x - s * 0.2, y + s * 0.42], [x - s * 0.16, y - s * 0.1], [x + s * 0.16, y - s * 0.1], [x + s * 0.2, y + s * 0.42]], body);
  ellipse(ctx, x, y - s * 0.08, s * 0.19, s * 0.08, dark);
  const flick = Math.sin(t * 11) * s * 0.03;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.08, y - s * 0.12);
  ctx.quadraticCurveTo(x + flick, y - s * 0.45, x + s * 0.08, y - s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.04, y - s * 0.12);
  ctx.quadraticCurveTo(x + flick, y - s * 0.3, x + s * 0.04, y - s * 0.12);
  ctx.closePath();
  ctx.fill();
  eye(ctx, x - s * 0.07, y + s * 0.08, s * 0.04);
  eye(ctx, x + s * 0.07, y + s * 0.08, s * 0.04);
  ctx.strokeStyle = '#3a1c0c';
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.arc(x, y + s * 0.16, s * 0.08, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + dir * s * 0.18, y + s * 0.05);
    ctx.quadraticCurveTo(x + dir * s * 0.34, y - s * 0.05, x + dir * s * 0.36, y - s * 0.18);
    ctx.stroke();
  }
}

function drawHound(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#8a6b45';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#5d4527';
  ellipse(ctx, x - s * 0.05, y + s * 0.12, s * 0.34, s * 0.2, body);
  blob(ctx, [[x + s * 0.18, y - s * 0.12], [x + s * 0.44, y + s * 0.02], [x + s * 0.4, y + s * 0.16], [x + s * 0.16, y + s * 0.1]], body);
  blob(ctx, [[x + s * 0.14, y - s * 0.16], [x + s * 0.3, y - s * 0.34], [x + s * 0.32, y - s * 0.12]], dark);
  eye(ctx, x + s * 0.28, y - s * 0.04, s * 0.04, '#ff9d5c');
  ctx.fillStyle = '#f2e3c2';
  for (let i = 0; i < 3; i += 1) {
    const tx = x + s * (0.3 + i * 0.05);
    blob(ctx, [[tx, y + s * 0.13], [tx + s * 0.03, y + s * 0.13], [tx + s * 0.015, y + s * 0.2]], '#f2e3c2');
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = s * 0.06;
  for (const lx of [-0.26, -0.08, 0.12]) {
    ctx.beginPath();
    ctx.moveTo(x + s * lx, y + s * 0.26);
    ctx.lineTo(x + s * lx, y + s * 0.44);
    ctx.stroke();
  }
  ctx.strokeStyle = body;
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.36, y + s * 0.02);
  ctx.quadraticCurveTo(x - s * 0.52, y - s * 0.14 + Math.sin(t * 6) * s * 0.04, x - s * 0.46, y - s * 0.26);
  ctx.stroke();
  // Torn page patches.
  blob(ctx, [[x - s * 0.2, y - s * 0.04], [x - s * 0.02, y - s * 0.08], [x - s * 0.06, y + s * 0.1], [x - s * 0.22, y + s * 0.08]], shade(ctx, flash) ? '#ffffff' : '#e8dcc0');
}

function drawShade(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#3d4a63';
  const rim = shade(ctx, flash) ? '#ffffff' : '#8fb8d8';
  ellipse(ctx, x, y, s * 0.3, s * 0.42, body);
  ctx.strokeStyle = rim;
  ctx.lineWidth = s * 0.035;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.3, s * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ellipse(ctx, x, y - s * 0.05, s * 0.2, s * 0.3, shade(ctx, flash) ? '#ffffff' : '#232f45');
  eye(ctx, x - s * 0.07, y - s * 0.12, s * 0.04, '#cfe9ff');
  eye(ctx, x + s * 0.07, y - s * 0.12, s * 0.04, '#cfe9ff');
  ctx.strokeStyle = rim;
  ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.1, y + s * 0.1);
  ctx.lineTo(x + s * 0.02, y + s * 0.02);
  ctx.lineTo(x + s * 0.08, y + s * 0.14);
  ctx.stroke();
  const glint = 0.5 + 0.5 * Math.sin(t * 3);
  ctx.strokeStyle = `rgba(207,233,255,${0.25 + glint * 0.4})`;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y + s * 0.3);
  ctx.lineTo(x - s * 0.05, y - s * 0.3);
  ctx.stroke();
}

function drawBell(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#a8893c';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#6e5a26';
  const swing = Math.sin(t * 2.4) * 0.06;
  ctx.save();
  ctx.translate(x, y - s * 0.42);
  ctx.rotate(swing);
  blob(ctx, [[-s * 0.08, 0], [s * 0.08, 0], [s * 0.1, s * 0.14], [-s * 0.1, s * 0.14]], dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.12);
  ctx.quadraticCurveTo(-s * 0.3, s * 0.5, -s * 0.34, s * 0.66);
  ctx.lineTo(s * 0.34, s * 0.66);
  ctx.quadraticCurveTo(s * 0.3, s * 0.5, s * 0.12, s * 0.12);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 0, s * 0.7, s * 0.36, s * 0.07, dark);
  ellipse(ctx, 0, s * 0.78, s * 0.09, s * 0.09, dark);
  eye(ctx, -s * 0.1, s * 0.4, s * 0.045, '#3a2c10');
  eye(ctx, s * 0.1, s * 0.4, s * 0.045, '#3a2c10');
  ctx.restore();
  // Little keeper arms holding ropes.
  ctx.strokeStyle = dark;
  ctx.lineWidth = s * 0.045;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + dir * s * 0.3, y + s * 0.1);
    ctx.lineTo(x + dir * s * 0.44, y - s * 0.2);
    ctx.stroke();
  }
}

function drawGolem(ctx, x, y, s, t, flash) {
  const pages = shade(ctx, flash) ? '#ffffff' : '#e3d3ae';
  const cover = shade(ctx, flash) ? '#f4f4f4' : '#7e2f26';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#4c1d17';
  // Stacked tomes for a torso.
  blob(ctx, [[x - s * 0.3, y - s * 0.05], [x + s * 0.3, y - s * 0.05], [x + s * 0.34, y + s * 0.2], [x - s * 0.34, y + s * 0.2]], cover);
  blob(ctx, [[x - s * 0.26, y + s * 0.2], [x + s * 0.26, y + s * 0.2], [x + s * 0.3, y + s * 0.44], [x - s * 0.3, y + s * 0.44]], pages);
  blob(ctx, [[x - s * 0.22, y - s * 0.42], [x + s * 0.22, y - s * 0.42], [x + s * 0.24, y - s * 0.08], [x - s * 0.24, y - s * 0.08]], pages);
  blob(ctx, [[x - s * 0.22, y - s * 0.42], [x + s * 0.22, y - s * 0.42], [x + s * 0.22, y - s * 0.3], [x - s * 0.22, y - s * 0.3]], dark);
  eye(ctx, x - s * 0.09, y - s * 0.2, s * 0.04, '#ffb347');
  eye(ctx, x + s * 0.09, y - s * 0.2, s * 0.04, '#ffb347');
  ctx.strokeStyle = dark;
  ctx.lineWidth = s * 0.02;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.18, y + s * (0.28 + i * 0.06));
    ctx.lineTo(x + s * 0.18, y + s * (0.28 + i * 0.06));
    ctx.stroke();
  }
  for (const dir of [-1, 1]) {
    blob(ctx, [[x + dir * s * 0.3, y - s * 0.02], [x + dir * s * 0.46, y + s * 0.08], [x + dir * s * 0.44, y + s * 0.3], [x + dir * s * 0.3, y + s * 0.2]], cover);
  }
}

function drawCranes(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#e8dcc0';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#b9a27e';
  const spots = [[-0.22, -0.18], [0.16, -0.26], [0.02, 0.08], [-0.3, 0.16], [0.3, 0.12]];
  spots.forEach(([dx, dy], i) => {
    const cx = x + dx * s;
    const cy = y + dy * s + Math.sin(t * 5 + i * 1.7) * s * 0.03;
    const flap = Math.sin(t * 8 + i) * s * 0.05;
    blob(ctx, [[cx - s * 0.16, cy - flap], [cx, cy + s * 0.03], [cx + s * 0.16, cy - flap], [cx + s * 0.04, cy + s * 0.1], [cx - s * 0.04, cy + s * 0.1]], body);
    blob(ctx, [[cx, cy - s * 0.02], [cx + s * 0.14, cy - s * 0.1], [cx + s * 0.02, cy + s * 0.04]], dark);
  });
}

function drawChoir(ctx, x, y, s, t, flash) {
  const robe = shade(ctx, flash) ? '#ffffff' : '#5c4a6e';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#3a2d47';
  for (const [dx, dy, sc] of [[-0.24, 0.06, 0.8], [0.24, 0.06, 0.8], [0, -0.08, 1]]) {
    const cx = x + dx * s;
    const cy = y + dy * s;
    const cs = s * sc;
    blob(ctx, [[cx - cs * 0.18, cy + cs * 0.4], [cx - cs * 0.12, cy - cs * 0.2], [cx + cs * 0.12, cy - cs * 0.2], [cx + cs * 0.18, cy + cs * 0.4]], robe);
    ellipse(ctx, cx, cy - cs * 0.28, cs * 0.14, cs * 0.15, dark);
    ellipse(ctx, cx, cy - cs * 0.22, cs * 0.06, cs * 0.09, '#120b06');
    eye(ctx, cx - cs * 0.05, cy - cs * 0.32, cs * 0.03, '#d9c8ff');
    eye(ctx, cx + cs * 0.05, cy - cs * 0.32, cs * 0.03, '#d9c8ff');
  }
  ctx.fillStyle = 'rgba(217,200,255,0.5)';
  for (let i = 0; i < 3; i += 1) {
    const nx = x + Math.sin(t * 1.8 + i * 2.1) * s * 0.3;
    const ny = y - s * 0.42 - ((t * 0.3 + i * 0.33) % 1) * s * 0.18;
    ellipse(ctx, nx, ny, s * 0.025, s * 0.035, 'rgba(217,200,255,0.55)');
  }
}

function drawSerpent(ctx, x, y, s, t, flash) {
  const body = shade(ctx, flash) ? '#ffffff' : '#3f6e5a';
  const belly = shade(ctx, flash) ? '#eeeeee' : '#c9d8b8';
  ctx.strokeStyle = body;
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.34, y + s * 0.36);
  ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.42, x + s * 0.24, y + s * 0.1);
  ctx.quadraticCurveTo(x + s * 0.18, y - s * 0.16, x - s * 0.05, y - s * 0.24);
  ctx.stroke();
  ctx.strokeStyle = belly;
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y + s * 0.4);
  ctx.quadraticCurveTo(x + s * 0.26, y + s * 0.44, x + s * 0.22, y + s * 0.14);
  ctx.stroke();
  ellipse(ctx, x - s * 0.12, y - s * 0.28, s * 0.17, s * 0.12, body);
  eye(ctx, x - s * 0.18, y - s * 0.32, s * 0.04, '#ffd97a');
  ctx.strokeStyle = '#c9403d';
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.27, y - s * 0.24);
  ctx.lineTo(x - s * 0.4, y - s * 0.2 + Math.sin(t * 7) * s * 0.02);
  ctx.stroke();
  // Book spines along its back.
  const spines = ['#7e2f26', '#2c4a6e', '#6e5a26', '#3f6e5a'];
  spines.forEach((color, i) => {
    blob(ctx, [[x + s * (0.1 - i * 0.07), y - s * (0.12 + i * 0.05)], [x + s * (0.16 - i * 0.07), y - s * (0.12 + i * 0.05)], [x + s * (0.16 - i * 0.07), y - s * (0.02 + i * 0.05)], [x + s * (0.1 - i * 0.07), y - s * (0.02 + i * 0.05)]], shade(ctx, flash) ? '#ffffff' : color);
  });
}

function drawArchivist(ctx, x, y, s, t, flash, phase2) {
  const robe = shade(ctx, flash) ? '#ffffff' : '#4a3660';
  const trim = phase2 ? '#e07b2a' : '#9a7bd8';
  const dark = shade(ctx, flash) ? '#eeeeee' : '#171020';
  // Towering robe.
  blob(ctx, [[x - s * 0.3, y + s * 0.46], [x - s * 0.2, y - s * 0.24], [x + s * 0.2, y - s * 0.24], [x + s * 0.3, y + s * 0.46]], robe);
  ctx.strokeStyle = trim;
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.2);
  ctx.lineTo(x, y + s * 0.44);
  ctx.stroke();
  // Hooded head with ember eyes.
  ellipse(ctx, x, y - s * 0.34, s * 0.17, s * 0.19, dark);
  eye(ctx, x - s * 0.06, y - s * 0.36, s * 0.035, '#ffb347');
  eye(ctx, x + s * 0.06, y - s * 0.36, s * 0.035, '#ffb347');
  // Crown of candles.
  for (let i = -2; i <= 2; i += 1) {
    const cx = x + i * s * 0.09;
    const cy = y - s * 0.52 - (2 - Math.abs(i)) * s * 0.03;
    blob(ctx, [[cx - s * 0.025, cy + s * 0.07], [cx + s * 0.025, cy + s * 0.07], [cx + s * 0.025, cy], [cx - s * 0.025, cy]], '#f6ead2');
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.02, cy);
    ctx.quadraticCurveTo(cx + Math.sin(t * 10 + i) * s * 0.015, cy - s * 0.07, cx + s * 0.02, cy);
    ctx.closePath();
    ctx.fill();
  }
  // Arms: one holds a burning book, one points.
  ctx.strokeStyle = robe;
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.18, y - s * 0.1);
  ctx.lineTo(x - s * 0.4, y + s * 0.12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.18, y - s * 0.1);
  ctx.lineTo(x + s * 0.42, y - s * 0.22);
  ctx.stroke();
  const bx = x - s * 0.44;
  const by = y + s * 0.1;
  blob(ctx, [[bx - s * 0.12, by - s * 0.08], [bx, by - s * 0.12], [bx, by + s * 0.1], [bx - s * 0.12, by + s * 0.06]], '#e3d3ae');
  blob(ctx, [[bx + s * 0.12, by - s * 0.08], [bx, by - s * 0.12], [bx, by + s * 0.1], [bx + s * 0.12, by + s * 0.06]], '#f2e3c2');
  ctx.fillStyle = 'rgba(255,179,71,0.85)';
  ctx.beginPath();
  ctx.moveTo(bx - s * 0.06, by - s * 0.1);
  ctx.quadraticCurveTo(bx, by - s * 0.26 - Math.sin(t * 9) * s * 0.02, bx + s * 0.06, by - s * 0.1);
  ctx.closePath();
  ctx.fill();
  if (phase2) {
    ctx.strokeStyle = 'rgba(224,123,42,0.4)';
    ctx.lineWidth = s * 0.014;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x, y + s * 0.05, s * (0.36 + i * 0.055) + Math.sin(t * 3 + i) * s * 0.01, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

const CREATURE_DRAWERS = {
  moth: drawMoth,
  wraith: drawWraith,
  imp: drawImp,
  hound: drawHound,
  shade: drawShade,
  bell: drawBell,
  golem: drawGolem,
  cranes: drawCranes,
  choir: drawChoir,
  serpent: drawSerpent,
  archivist: drawArchivist,
};

export function drawCreature(ctx, art, x, y, size, t, flash = 0, phase2 = false) {
  const drawer = CREATURE_DRAWERS[art] || drawWraith;
  // Soft shadow.
  ellipse(ctx, x, y + size * 0.48, size * 0.34, size * 0.07, 'rgba(0,0,0,0.4)');
  drawer(ctx, x, y, size, t, flash, phase2);
}

/** The player: a lantern-bearing archivist in a teal coat. */
export function drawArchivistPlayer(ctx, x, y, s, t, flash = 0) {
  const coat = flash > 0.4 ? '#ffffff' : '#2c6e64';
  const dark = flash > 0.4 ? '#eeeeee' : '#1d4a43';
  ellipse(ctx, x, y + s * 0.48, s * 0.3, s * 0.06, 'rgba(0,0,0,0.4)');
  blob(ctx, [[x - s * 0.2, y + s * 0.44], [x - s * 0.14, y - s * 0.14], [x + s * 0.14, y - s * 0.14], [x + s * 0.2, y + s * 0.44]], coat);
  blob(ctx, [[x - s * 0.14, y - s * 0.14], [x + s * 0.14, y - s * 0.14], [x + s * 0.1, y + s * 0.06], [x - s * 0.1, y + s * 0.06]], dark);
  ellipse(ctx, x, y - s * 0.26, s * 0.13, s * 0.14, '#e8c9a0');
  // Hat with a candle stub.
  blob(ctx, [[x - s * 0.2, y - s * 0.34], [x + s * 0.2, y - s * 0.34], [x + s * 0.12, y - s * 0.42], [x - s * 0.12, y - s * 0.42]], dark);
  blob(ctx, [[x - s * 0.11, y - s * 0.42], [x + s * 0.11, y - s * 0.42], [x + s * 0.09, y - s * 0.54], [x - s * 0.09, y - s * 0.54]], dark);
  eye(ctx, x - s * 0.045, y - s * 0.27, s * 0.028, '#2a1a0c');
  eye(ctx, x + s * 0.045, y - s * 0.27, s * 0.028, '#2a1a0c');
  // Raised lantern arm with a warm glow.
  ctx.strokeStyle = coat;
  ctx.lineWidth = s * 0.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.12, y - s * 0.08);
  ctx.lineTo(x + s * 0.3, y - s * 0.22);
  ctx.stroke();
  const lx = x + s * 0.34;
  const ly = y - s * 0.12 + Math.sin(t * 2) * s * 0.015;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, s * 0.5);
  glow.addColorStop(0, 'rgba(255,217,122,0.5)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.5, 0, Math.PI * 2);
  ctx.fill();
  blob(ctx, [[lx - s * 0.07, ly - s * 0.1], [lx + s * 0.07, ly - s * 0.1], [lx + s * 0.06, ly + s * 0.08], [lx - s * 0.06, ly + s * 0.08]], '#3a2413');
  ellipse(ctx, lx, ly, s * 0.035, s * 0.05, '#ffd97a');
  // Satchel of cards.
  blob(ctx, [[x - s * 0.26, y + s * 0.08], [x - s * 0.12, y + s * 0.08], [x - s * 0.13, y + s * 0.26], [x - s * 0.25, y + s * 0.26]], '#7e4a26');
  blob(ctx, [[x - s * 0.23, y + s * 0.02], [x - s * 0.15, y + s * 0.02], [x - s * 0.15, y + s * 0.1], [x - s * 0.23, y + s * 0.1]], '#f2e3c2');
}

// ---- small icons ------------------------------------------------------
// Drawn inside a square of `size` centred on (x, y), single colour.

export function drawIcon(ctx, icon, x, y, size, color) {
  const u = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1 * u, y1 * u); ctx.lineTo(x2 * u, y2 * u); ctx.stroke(); };
  const dot = (cx, cy, r) => { ctx.beginPath(); ctx.arc(cx * u, cy * u, r * u, 0, Math.PI * 2); ctx.fill(); };
  const ring = (cx, cy, r) => { ctx.beginPath(); ctx.arc(cx * u, cy * u, r * u, 0, Math.PI * 2); ctx.stroke(); };

  switch (icon) {
    case 'quill':
      ctx.beginPath(); ctx.moveTo(-0.6 * u, 0.7 * u); ctx.quadraticCurveTo(0.1 * u, -0.2 * u, 0.65 * u, -0.7 * u); ctx.quadraticCurveTo(0.2 * u, 0.3 * u, -0.6 * u, 0.7 * u); ctx.fill();
      line(-0.6, 0.7, 0.5, -0.55);
      break;
    case 'shield':
    case 'plate':
      ctx.beginPath(); ctx.moveTo(0, -0.75 * u); ctx.lineTo(0.6 * u, -0.5 * u); ctx.lineTo(0.6 * u, 0.1 * u); ctx.quadraticCurveTo(0.6 * u, 0.55 * u, 0, 0.8 * u); ctx.quadraticCurveTo(-0.6 * u, 0.55 * u, -0.6 * u, 0.1 * u); ctx.lineTo(-0.6 * u, -0.5 * u); ctx.closePath(); ctx.stroke();
      if (icon === 'plate') { line(-0.35, -0.1, 0.35, -0.1); line(0, -0.45, 0, 0.45); }
      break;
    case 'drop':
    case 'venom':
      ctx.beginPath(); ctx.moveTo(0, -0.75 * u); ctx.quadraticCurveTo(0.55 * u, 0.05 * u, 0.5 * u, 0.3 * u); ctx.arc(0, 0.3 * u, 0.5 * u, 0, Math.PI); ctx.quadraticCurveTo(-0.55 * u, 0.05 * u, 0, -0.75 * u); ctx.fill();
      if (icon === 'venom') dot(0.15, 0.25, 0.12);
      break;
    case 'scroll':
      line(-0.5, -0.6, 0.5, -0.6); line(-0.5, 0.6, 0.5, 0.6);
      ctx.strokeRect(-0.4 * u, -0.6 * u, 0.8 * u, 1.2 * u);
      line(-0.2, -0.2, 0.2, -0.2); line(-0.2, 0.1, 0.2, 0.1); line(-0.2, 0.4, 0.05, 0.4);
      break;
    case 'flame':
    case 'everburn':
      ctx.beginPath(); ctx.moveTo(0, -0.8 * u); ctx.quadraticCurveTo(0.6 * u, -0.1 * u, 0.45 * u, 0.35 * u); ctx.arc(0, 0.35 * u, 0.45 * u, 0, Math.PI); ctx.quadraticCurveTo(-0.6 * u, -0.1 * u, 0, -0.8 * u); ctx.fill();
      if (icon === 'everburn') { ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, 0.35 * u, 0.2 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'seal':
      ring(0, 0, 0.55); ring(0, 0, 0.3); dot(0, 0, 0.1);
      break;
    case 'wind':
      line(-0.7, -0.3, 0.3, -0.3); ctx.beginPath(); ctx.arc(0.45 * u, -0.3 * u, 0.18 * u, Math.PI * 0.5, Math.PI * 1.8); ctx.stroke();
      line(-0.7, 0.15, 0.45, 0.15); line(-0.7, 0.55, 0.1, 0.55);
      break;
    case 'shelf':
      line(-0.7, 0.3, 0.7, 0.3);
      ctx.strokeRect(-0.6 * u, -0.5 * u, 0.3 * u, 0.8 * u);
      ctx.strokeRect(-0.15 * u, -0.7 * u, 0.3 * u, 1 * u);
      ctx.beginPath(); ctx.moveTo(0.3 * u, 0.3 * u); ctx.lineTo(0.55 * u, -0.4 * u); ctx.lineTo(0.75 * u, -0.3 * u); ctx.lineTo(0.55 * u, 0.3 * u); ctx.closePath(); ctx.stroke();
      break;
    case 'blot':
      dot(0, 0, 0.4); dot(-0.45, -0.3, 0.14); dot(0.5, 0.25, 0.16); dot(0.2, -0.5, 0.1); dot(-0.3, 0.45, 0.11);
      break;
    case 'index':
      ctx.strokeRect(-0.55 * u, -0.65 * u, 1.1 * u, 1.3 * u);
      line(-0.3, -0.3, 0.3, -0.3); line(-0.3, 0, 0.3, 0); line(-0.3, 0.3, 0.1, 0.3);
      break;
    case 'stitch':
      line(-0.5, -0.5, 0.5, 0.5); line(0.5, -0.5, -0.5, 0.5); line(-0.5, 0, 0.5, 0);
      break;
    case 'lance':
      line(-0.6, 0.6, 0.35, -0.35);
      ctx.beginPath(); ctx.moveTo(0.35 * u, -0.35 * u); ctx.lineTo(0.75 * u, -0.75 * u); ctx.lineTo(0.7 * u, -0.2 * u); ctx.closePath(); ctx.fill();
      dot(-0.35, 0.35, 0.12);
      break;
    case 'candle2':
    case 'grandcandle':
    case 'candle':
      ctx.strokeRect(-0.22 * u, -0.05 * u, 0.44 * u, 0.7 * u);
      ctx.beginPath(); ctx.moveTo(0, -0.7 * u); ctx.quadraticCurveTo(0.18 * u, -0.3 * u, 0, -0.12 * u); ctx.quadraticCurveTo(-0.18 * u, -0.3 * u, 0, -0.7 * u); ctx.fill();
      if (icon === 'candle2') { ctx.strokeRect(0.3 * u, 0.15 * u, 0.3 * u, 0.5 * u); }
      if (icon === 'grandcandle') { line(-0.6, 0.75, 0.6, 0.75); dot(-0.45, -0.35, 0.07); dot(0.45, -0.35, 0.07); }
      break;
    case 'cross':
      line(-0.55, -0.55, 0.55, 0.55); line(0.55, -0.55, -0.55, 0.55);
      ring(0, 0, 0.22);
      break;
    case 'expose':
      ring(0, 0, 0.35); dot(0, 0, 0.14);
      line(-0.7, -0.7, -0.4, -0.4); line(0.7, -0.7, 0.4, -0.4); line(-0.7, 0.7, -0.4, 0.4); line(0.7, 0.7, 0.4, 0.4);
      break;
    case 'thorns':
      line(0, 0.75, 0, -0.4);
      for (const [dx, dy] of [[-0.35, 0.2], [0.35, 0.05], [-0.3, -0.25], [0.28, -0.4]]) {
        line(0, dy + 0.25, dx, dy);
      }
      break;
    case 'hand':
      line(-0.3, 0.7, -0.3, -0.1); line(0, 0.7, 0, -0.45); line(0.3, 0.7, 0.3, -0.2);
      ctx.beginPath(); ctx.arc(0, 0.35 * u, 0.35 * u, 0, Math.PI); ctx.stroke();
      break;
    case 'storm':
      for (const [dx, dy] of [[-0.3, -0.3], [0.25, -0.45], [0, 0.1], [-0.4, 0.35], [0.4, 0.3]]) {
        ctx.strokeRect((dx - 0.12) * u, (dy - 0.16) * u, 0.24 * u, 0.32 * u);
      }
      break;
    case 'chapter':
      ctx.strokeRect(-0.5 * u, -0.7 * u, 1 * u, 1.4 * u);
      line(0, -0.7, 0, 0.7);
      ctx.beginPath(); ctx.moveTo(-0.3 * u, 0.2 * u); ctx.lineTo(0, -0.25 * u); ctx.lineTo(0.3 * u, 0.2 * u); ctx.stroke();
      break;
    case 'mend':
      line(0, -0.6, 0, 0.6); line(-0.6, 0, 0.6, 0);
      ring(0, 0, 0.72);
      break;
    case 'deluge':
      for (const dx of [-0.45, 0, 0.45]) {
        ctx.beginPath(); ctx.moveTo(dx * u, -0.6 * u); ctx.quadraticCurveTo((dx + 0.2) * u, 0, dx * u, 0.25 * u); ctx.quadraticCurveTo((dx - 0.2) * u, 0, dx * u, -0.6 * u); ctx.fill();
      }
      line(-0.7, 0.6, 0.7, 0.6);
      break;
    case 'lantern':
      ctx.strokeRect(-0.35 * u, -0.4 * u, 0.7 * u, 0.9 * u);
      line(-0.2, -0.4, 0, -0.7); line(0.2, -0.4, 0, -0.7);
      dot(0, 0.05, 0.16);
      break;
    case 'heart':
      ctx.beginPath(); ctx.moveTo(0, 0.65 * u); ctx.quadraticCurveTo(-0.85 * u, 0, -0.45 * u, -0.45 * u); ctx.quadraticCurveTo(-0.15 * u, -0.75 * u, 0, -0.35 * u); ctx.quadraticCurveTo(0.15 * u, -0.75 * u, 0.45 * u, -0.45 * u); ctx.quadraticCurveTo(0.85 * u, 0, 0, 0.65 * u); ctx.fill();
      break;
    case 'bookmark':
      ctx.beginPath(); ctx.moveTo(-0.35 * u, -0.7 * u); ctx.lineTo(0.35 * u, -0.7 * u); ctx.lineTo(0.35 * u, 0.7 * u); ctx.lineTo(0, 0.35 * u); ctx.lineTo(-0.35 * u, 0.7 * u); ctx.closePath(); ctx.stroke();
      break;
    case 'ring':
      ring(0, 0.15, 0.42); dot(0, -0.45, 0.14);
      break;
    case 'binding':
      ctx.strokeRect(-0.5 * u, -0.65 * u, 1 * u, 1.3 * u);
      line(-0.5, -0.3, 0.5, -0.3); line(-0.5, 0.3, 0.5, 0.3);
      break;
    case 'moth':
      ellipse(ctx, -0.35 * u, -0.1 * u, 0.3 * u, 0.18 * u, color);
      ellipse(ctx, 0.35 * u, -0.1 * u, 0.3 * u, 0.18 * u, color);
      ellipse(ctx, 0, 0.1 * u, 0.13 * u, 0.3 * u, color);
      break;
    case 'swords':
      line(-0.6, -0.6, 0.5, 0.5); line(0.6, -0.6, -0.5, 0.5);
      line(-0.55, 0.35, -0.35, 0.55); line(0.55, 0.35, 0.35, 0.55);
      break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -0.1 * u, 0.5 * u, Math.PI, 0); ctx.lineTo(0.5 * u, 0.3 * u); ctx.lineTo(-0.5 * u, 0.3 * u); ctx.closePath(); ctx.stroke();
      ctx.strokeRect(-0.25 * u, 0.3 * u, 0.5 * u, 0.3 * u);
      ctx.fillStyle = '#140b06'; dot(-0.2, -0.05, 0.11); dot(0.2, -0.05, 0.11);
      break;
    case 'coin':
      ring(0, 0, 0.55); dot(0, 0, 0.18);
      break;
    case 'question':
      ctx.font = `bold ${size * 0.95}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 0);
      break;
    case 'chest':
      ctx.strokeRect(-0.6 * u, -0.15 * u, 1.2 * u, 0.65 * u);
      ctx.beginPath(); ctx.arc(0, -0.15 * u, 0.6 * u, Math.PI, 0); ctx.stroke();
      ctx.strokeRect(-0.12 * u, -0.1 * u, 0.24 * u, 0.3 * u);
      break;
    case 'crown':
      ctx.beginPath(); ctx.moveTo(-0.65 * u, 0.5 * u); ctx.lineTo(-0.65 * u, -0.3 * u); ctx.lineTo(-0.3 * u, 0.05 * u); ctx.lineTo(0, -0.55 * u); ctx.lineTo(0.3 * u, 0.05 * u); ctx.lineTo(0.65 * u, -0.3 * u); ctx.lineTo(0.65 * u, 0.5 * u); ctx.closePath(); ctx.stroke();
      break;
    case 'sword':
      line(-0.55, 0.55, 0.3, -0.3);
      ctx.beginPath(); ctx.moveTo(0.3 * u, -0.3 * u); ctx.lineTo(0.7 * u, -0.7 * u); ctx.lineTo(0.65 * u, -0.15 * u); ctx.closePath(); ctx.fill();
      line(-0.5, 0.25, -0.25, 0.5);
      break;
    case 'buff':
      line(0, 0.6, 0, -0.5); line(-0.35, -0.15, 0, -0.55); line(0.35, -0.15, 0, -0.55);
      break;
    case 'debuff':
      line(0, -0.6, 0, 0.5); line(-0.35, 0.15, 0, 0.55); line(0.35, 0.15, 0, 0.55);
      break;
    case 'summon':
      ring(0, 0, 0.3); dot(0, 0, 0.1);
      line(0, -0.7, 0, -0.45); line(0, 0.45, 0, 0.7); line(-0.7, 0, -0.45, 0); line(0.45, 0, 0.7, 0);
      break;
    default:
      ring(0, 0, 0.4); dot(0, 0, 0.12);
      break;
  }
  ctx.restore();
}
