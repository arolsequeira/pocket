function makeBreaker() {
  const W = 160;
  const H = 144;
  const PAD_W = 28;
  const PAD_Y = 132;

  let padX = 66;
  let ball = { x: 80, y: 126, vx: 58, vy: -74, stuck: true };
  let bricks = [];
  let score = 0;
  let lives = 3;
  let stage = 1;
  let over = false;

  function buildStage(num) {
    bricks = [];
    const cols = 8;
    const rows = 4 + (num % 2);
    const bw = 17;
    const bh = 7;
    const gap = 2;
    const left = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (num % 3 === 2 && (r + c) % 2 === 1) continue;
        if (num % 3 === 0 && (c === 3 || c === 4) && r === rows - 1) continue;
        const hp = r === 0 && num > 1 ? 2 : 1;
        bricks.push({
          x: left + c * (bw + gap),
          y: 22 + r * (bh + gap),
          w: bw,
          h: bh,
          hp: hp
        });
      }
    }
  }

  function resetBall() {
    ball.x = padX + PAD_W / 2;
    ball.y = PAD_Y - 4;
    ball.vx = (Math.random() < 0.5 ? -1 : 1) * (55 + stage * 6);
    ball.vy = -(72 + stage * 7);
    ball.stuck = true;
  }

  function reset() {
    padX = 66;
    score = 0;
    lives = 3;
    stage = 1;
    over = false;
    buildStage(stage);
    resetBall();
  }

  reset();

  return {
    reset,
    update(dt, input, host) {
      if (over) {
        if (input.pressed.a || input.pressed.start) reset();
        return;
      }

      const speed = 112;
      if (input.held.left) padX -= speed * dt;
      if (input.held.right) padX += speed * dt;
      if (padX < 2) padX = 2;
      if (padX > W - PAD_W - 2) padX = W - PAD_W - 2;

      if (ball.stuck) {
        ball.x = padX + PAD_W / 2;
        ball.y = PAD_Y - 4;
        if (input.pressed.a || input.pressed.up) {
          ball.stuck = false;
        }
        return;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x < 3) {
        ball.x = 3;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x > W - 3) {
        ball.x = W - 3;
        ball.vx = -Math.abs(ball.vx);
      }

      if (ball.y < 16) {
        ball.y = 16;
        ball.vy = Math.abs(ball.vy);
      }

      if (ball.vy > 0 && ball.y >= PAD_Y - 3 && ball.y <= PAD_Y + 5 && ball.x >= padX - 2 && ball.x <= padX + PAD_W + 2) {
        ball.y = PAD_Y - 3;
        const hit = (ball.x - (padX + PAD_W / 2)) / (PAD_W / 2);
        ball.vx = hit * 95;
        ball.vy = -Math.abs(ball.vy);
      }

      for (let i = bricks.length - 1; i >= 0; i--) {
        const b = bricks[i];
        if (ball.x + 2 >= b.x && ball.x - 2 <= b.x + b.w && ball.y + 2 >= b.y && ball.y - 2 <= b.y + b.h) {
          const overlapX = Math.min(ball.x + 2 - b.x, b.x + b.w - (ball.x - 2));
          const overlapY = Math.min(ball.y + 2 - b.y, b.y + b.h - (ball.y - 2));
          if (overlapX < overlapY) ball.vx = -ball.vx;
          else ball.vy = -ball.vy;

          b.hp--;
          if (b.hp <= 0) {
            bricks.splice(i, 1);
            score += 10 * stage;
          } else {
            score += 5;
          }
          host.saveScore('breaker', score);
          break;
        }
      }

      if (bricks.length === 0) {
        stage++;
        score += 50;
        host.saveScore('breaker', score);
        buildStage(stage);
        resetBall();
      }

      if (ball.y > H + 4) {
        lives--;
        if (lives <= 0) {
          over = true;
        } else {
          resetBall();
        }
      }
    },
    draw(ctx, pal, host) {
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = pal[3];
      ctx.fillRect(0, 0, W, 13);
      ctx.fillStyle = pal[0];
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SC:' + score, 4, 9);
      ctx.textAlign = 'center';
      ctx.fillText('ST:' + stage, 82, 9);
      ctx.textAlign = 'right';
      ctx.fillText('LP:' + lives, W - 4, 9);

      for (const b of bricks) {
        ctx.fillStyle = b.hp > 1 ? pal[3] : pal[2];
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (b.hp > 1) {
          ctx.fillStyle = pal[1];
          ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 2);
        }
      }

      ctx.fillStyle = pal[3];
      ctx.fillRect(Math.round(padX), PAD_Y, PAD_W, 5);
      ctx.fillStyle = pal[1];
      ctx.fillRect(Math.round(padX) + 2, PAD_Y + 1, PAD_W - 4, 1);

      ctx.fillStyle = pal[3];
      ctx.fillRect(Math.round(ball.x) - 2, Math.round(ball.y) - 2, 4, 4);

      if (ball.stuck && !over) {
        ctx.fillStyle = pal[3];
        ctx.textAlign = 'center';
        ctx.fillText('PRESS A', W / 2, 108);
      }

      if (over) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(30, 56, 100, 38);
        ctx.strokeStyle = pal[3];
        ctx.strokeRect(30.5, 56.5, 99, 37);
        ctx.fillStyle = pal[3];
        ctx.textAlign = 'center';
        ctx.fillText('NO LIVES', W / 2, 69);
        ctx.fillText('BEST ' + host.getBest('breaker'), W / 2, 80);
        ctx.fillText('A TO RETRY', W / 2, 90);
      }
    }
  };
}