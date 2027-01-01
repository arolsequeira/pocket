function makeBlocks() {
  const COLS = 10;
  const ROWS = 18;
  const CELL = 7;
  const OX = 10;
  const OY = 9;

  const SHAPES = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]],
    [[1, 1, 0], [0, 1, 1]]
  ];

  let board = [];
  let cur = null;
  let nextType = 0;
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropTimer = 0;
  let moveTimer = 0;
  let dead = false;

  function blankBoard() {
    const b = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) row.push(0);
      b.push(row);
    }
    return b;
  }

  function cloneMat(m) {
    return m.map(row => row.slice());
  }

  function rotateMat(m) {
    const h = m.length;
    const w = m[0].length;
    const out = [];
    for (let x = 0; x < w; x++) {
      const row = [];
      for (let y = h - 1; y >= 0; y--) row.push(m[y][x]);
      out.push(row);
    }
    return out;
  }

  function fits(mat, px, py) {
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (!mat[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
        if (ny >= 0 && board[ny][nx]) return false;
      }
    }
    return true;
  }

  function spawn() {
    const t = nextType;
    nextType = Math.floor(Math.random() * SHAPES.length);
    const m = cloneMat(SHAPES[t]);
    cur = {
      m,
      x: Math.floor((COLS - m[0].length) / 2),
      y: 0
    };
    if (!fits(cur.m, cur.x, cur.y)) {
      dead = true;
    }
  }

  function lockPiece(host) {
    for (let r = 0; r < cur.m.length; r++) {
      for (let c = 0; c < cur.m[r].length; c++) {
        if (cur.m[r][c] && cur.y + r >= 0) {
          board[cur.y + r][cur.x + c] = 1;
        }
      }
    }
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      let full = true;
      for (let x = 0; x < COLS; x++) {
        if (!board[y][x]) {
          full = false;
          break;
        }
      }
      if (full) {
        board.splice(y, 1);
        board.unshift(new Array(COLS).fill(0));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      const pts = [0, 40, 100, 300, 1200];
      score += (pts[cleared] || 1200) * level;
      lines += cleared;
      level = Math.floor(lines / 8) + 1;
      host.saveScore('blocks', score);
    }
    spawn();
  }

  function reset() {
    board = blankBoard();
    score = 0;
    lines = 0;
    level = 1;
    dropTimer = 0;
    moveTimer = 0;
    dead = false;
    nextType = Math.floor(Math.random() * SHAPES.length);
    spawn();
  }

  reset();

  return {
    reset,
    update(dt, input, host) {
      if (dead) {
        if (input.pressed.a || input.pressed.start) reset();
        return;
      }

      if (input.pressed.left && fits(cur.m, cur.x - 1, cur.y)) {
        cur.x--;
        moveTimer = 0.16;
      } else if (input.pressed.right && fits(cur.m, cur.x + 1, cur.y)) {
        cur.x++;
        moveTimer = 0.16;
      } else if (input.held.left || input.held.right) {
        moveTimer -= dt;
        if (moveTimer <= 0) {
          const dx = input.held.left ? -1 : 1;
          if (fits(cur.m, cur.x + dx, cur.y)) cur.x += dx;
          moveTimer = 0.065;
        }
      } else {
        moveTimer = 0;
      }

      if (input.pressed.a || input.pressed.up) {
        const rot = rotateMat(cur.m);
        // wall kick
        const kicks = [0, -1, 1, -2, 2];
        for (const k of kicks) {
          if (fits(rot, cur.x + k, cur.y)) {
            cur.m = rot;
            cur.x += k;
            break;
          }
        }
      }

      if (input.pressed.b) {
        while (fits(cur.m, cur.x, cur.y + 1)) {
          cur.y++;
          score += 1;
        }
        host.saveScore('blocks', score);
        lockPiece(host);
        dropTimer = 0;
        return;
      }

      let stepTime = Math.max(0.11, 0.58 - (level - 1) * 0.055);
      if (input.held.down) stepTime = 0.05;

      dropTimer += dt;
      if (dropTimer >= stepTime) {
        dropTimer = 0;
        if (fits(cur.m, cur.x, cur.y + 1)) {
          cur.y++;
        } else {
          lockPiece(host);
        }
      }
    },
    draw(ctx, pal, host) {
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, 160, 144);

      ctx.strokeStyle = pal[3];
      ctx.lineWidth = 1;
      ctx.strokeRect(OX - 1.5, OY - 1.5, COLS * CELL + 3, ROWS * CELL + 3);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c]) {
            ctx.fillStyle = pal[3];
            ctx.fillRect(OX + c * CELL, OY + r * CELL, CELL - 1, CELL - 1);
            ctx.fillStyle = pal[1];
            ctx.fillRect(OX + c * CELL + 1, OY + r * CELL + 1, 2, 2);
          }
        }
      }

      if (cur && !dead) {
        for (let pr = 0; pr < cur.m.length; pr++) {
          for (let pc = 0; pc < cur.m[pr].length; pc++) {
            if (cur.m[pr][pc]) {
              ctx.fillStyle = pal[2];
              ctx.fillRect(OX + (cur.x + pc) * CELL, OY + (cur.y + pr) * CELL, CELL - 1, CELL - 1);
              ctx.fillStyle = pal[3];
              ctx.strokeRect(OX + (cur.x + pc) * CELL + 0.5, OY + (cur.y + pr) * CELL + 0.5, CELL - 2, CELL - 2);
            }
          }
        }
      }

      const sx = 90;
      ctx.fillStyle = pal[3];
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('NEXT', sx, 18);
      ctx.strokeRect(sx - 1.5, 22.5, 42, 28);

      const nm = SHAPES[nextType];
      for (let nr = 0; nr < nm.length; nr++) {
        for (let nc = 0; nc < nm[nr].length; nc++) {
          if (nm[nr][nc]) {
            ctx.fillStyle = pal[3];
            ctx.fillRect(sx + 6 + nc * 6, 29 + nr * 6, 5, 5);
          }
        }
      }

      ctx.fillStyle = pal[3];
      ctx.fillText('SCORE', sx, 68);
      ctx.fillText(String(score), sx, 78);
      ctx.fillText('LINES', sx, 94);
      ctx.fillText(String(lines), sx, 104);
      ctx.fillText('LV ' + level, sx, 118);
      ctx.fillText('HI ' + host.getBest('blocks'), sx, 132);

      if (dead) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(14, 52, 66, 36);
        ctx.strokeStyle = pal[3];
        ctx.strokeRect(14.5, 52.5, 65, 35);
        ctx.fillStyle = pal[3];
        ctx.textAlign = 'center';
        ctx.fillText('TOP OUT', 47, 67);
        ctx.fillText('A: AGAIN', 47, 80);
      }
    }
  };
}