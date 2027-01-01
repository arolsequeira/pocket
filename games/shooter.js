function makeShooter() {
  const W = 160;
  const H = 144;

  let px = 76;
  let py = 128;
  let hp = 3;
  let score = 0;
  let wave = 1;
  let cool = 0;
  let invuln = 0;
  let bullets = [];
  let enemies = [];
  let stars = [];
  let over = false;

  function spawnWave() {
    enemies = [];
    if (wave % 3 === 0) {
      enemies.push({
        x: 64,
        y: 22,
        w: 32,
        h: 14,
        vx: 36 + wave * 3,
        vy: 6,
        hp: 8 + wave * 2,
        boss: true,
        flash: 0
      });
      return;
    }

    const cols = 5;
    const rows = Math.min(3, 1 + Math.floor(wave / 2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        enemies.push({
          x: 18 + c * 26,
          y: 20 + r * 16,
          w: 12,
          h: 9,
          vx: (24 + wave * 5) * (r % 2 === 0 ? 1 : -1),
          vy: 10,
          hp: r === 0 && wave > 2 ? 2 : 1,
          boss: false,
          flash: 0
        });
      }
    }
  }

  function reset() {
    px = 76;
    py = 128;
    hp = 3;
    score = 0;
    wave = 1;
    cool = 0;
    invuln = 0;
    bullets = [];
    enemies = [];
    stars = [];
    over = false;

    for (let i = 0; i < 18; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        sp: 14 + Math.random() * 24
      });
    }
    spawnWave();
  }

  reset();

  return {
    reset,
    update(dt, input, host) {
      if (over) {
        if (input.pressed.a || input.pressed.start) reset();
        return;
      }

      for (const s of stars) {
        s.y += s.sp * dt;
        if (s.y > H) {
          s.y = 14;
          s.x = Math.random() * W;
        }
      }

      const sp = 98;
      if (input.held.left) px -= sp * dt;
      if (input.held.right) px += sp * dt;
      if (input.held.up) py -= sp * 0.7 * dt;
      if (input.held.down) py += sp * 0.7 * dt;
      if (px < 4) px = 4;
      if (px > 146) px = 146;
      if (py < 88) py = 88;
      if (py > 132) py = 132;

      if (cool > 0) cool -= dt;
      if (invuln > 0) invuln -= dt;

      if ((input.held.a || input.pressed.a) && cool <= 0) {
        bullets.push({ x: px + 4, y: py - 4, vy: -175 });
        cool = 0.19;
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y += b.vy * dt;
        if (b.y < 12) bullets.splice(i, 1);
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.flash > 0) e.flash -= dt;
        e.x += e.vx * dt;
        if (e.x < 4 || e.x + e.w > 156) {
          e.vx = -e.vx;
          e.y += e.vy;
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.x + 2 >= e.x && b.x <= e.x + e.w && b.y <= e.y + e.h && b.y + 5 >= e.y) {
            bullets.splice(j, 1);
            e.hp--;
            e.flash = 0.08;
            if (e.hp <= 0) {
              score += e.boss ? 150 : 20;
              host.saveScore('shooter', score);
              enemies.splice(i, 1);
            }
            break;
          }
        }

        if (enemies[i] && e.y + e.h >= 142) {
          enemies.splice(i, 1);
          hp--;
          if (hp <= 0) over = true;
        } else if (
          enemies[i] &&
          invuln <= 0 &&
          px < e.x + e.w &&
          px + 10 > e.x &&
          py < e.y + e.h &&
          py + 8 > e.y
        ) {
          hp--;
          invuln = 1.1;
          if (hp <= 0) over = true;
        }
      }

      if (!over && enemies.length === 0) {
        wave++;
        spawnWave();
      }
    },
    draw(ctx, pal, host) {
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = pal[1];
      for (const s of stars) {
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 2);
      }

      ctx.fillStyle = pal[3];
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('W' + wave + '  ' + score, 4, 9);
      for (let h = 0; h < hp; h++) {
        ctx.fillRect(150 - h * 7, 3, 5, 5);
      }
      ctx.fillRect(0, 12, W, 1);

      ctx.fillStyle = pal[3];
      for (const b of bullets) {
        ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 5);
      }

      for (const e of enemies) {
        ctx.fillStyle = e.flash > 0 ? pal[1] : (e.boss ? pal[3] : pal[2]);
        ctx.fillRect(Math.round(e.x), Math.round(e.y), e.w, e.h);
        ctx.fillStyle = pal[0];
        if (e.boss) {
          ctx.fillRect(Math.round(e.x) + 6, Math.round(e.y) + 4, 4, 3);
          ctx.fillRect(Math.round(e.x) + e.w - 10, Math.round(e.y) + 4, 4, 3);
        } else {
          ctx.fillRect(Math.round(e.x) + 2, Math.round(e.y) + 2, 2, 2);
          ctx.fillRect(Math.round(e.x) + e.w - 4, Math.round(e.y) + 2, 2, 2);
        }
      }

      if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) {
        const x = Math.round(px);
        const y = Math.round(py);
        ctx.fillStyle = pal[3];
        ctx.fillRect(x + 4, y, 2, 3);
        ctx.fillRect(x + 2, y + 3, 6, 3);
        ctx.fillRect(x, y + 6, 10, 3);
      }

      if (over) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(36, 58, 88, 32);
        ctx.fillStyle = pal[3];
        ctx.textAlign = 'center';
        ctx.fillText('SHIP LOST', 80, 70);
        ctx.fillText('HI ' + host.getBest('shooter') + ' / A', 80, 82);
      }
    }
  };
}