// 数学用ヘルパー関数群（度数法対応）をグローバルに展開
window.sin = function(deg) { return Math.sin((Number(deg) || 0) * Math.PI / 180); };
window.cos = function(deg) { return Math.cos((Number(deg) || 0) * Math.PI / 180); };
window.tan = function(deg) { return Math.tan((Number(deg) || 0) * Math.PI / 180); };
window.atan2 = function(y, x) { return Math.atan2(Number(y) || 0, Number(x) || 0) * 180 / Math.PI; };
window.sqrt = Math.sqrt;
window.abs = Math.abs;
window.min = Math.min;
window.max = Math.max;
window.PI = Math.PI;
window.PI2 = Math.PI * 2;
window.pow = Math.pow;
window.log = Math.log;
window.exp = Math.exp;
window.floor = Math.floor;
window.trunc = Math.trunc || Math.floor;
window.int = Math.trunc || Math.floor;
window.round = Math.round;
window.ceil = Math.ceil;
window.Math = Math;

window.DanmakuCompilerRuntime = window.DanmakuCompilerRuntime || {};
window.DanmakuCompilerRuntime.rand = (a, b) => {
  if (window.showDebugProfiler) console.log(`[DEBUG AOT] rand(${a}, ${b}) called`);
  if (b !== undefined) return Number(a || 0) + Math.random() * (Number(b || 0) - Number(a || 0));
  if (a !== undefined) return Math.random() * Number(a || 0);
  return Math.random();
};
window.DanmakuCompilerRuntime.seedrandom = (baseSeed, a, b, vars) => {
  let s = (Math.floor(Number(baseSeed)) >>> 0) + 0x6D2B79F5;
  s = Math.imul(s ^ (s >>> 15), s | 1);
  s ^= s + Math.imul(s ^ (s >>> 7), s | 61);
  let r = ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  if (b !== undefined) return Number(a || 0) + r * (Number(b || 0) - Number(a || 0));
  if (a !== undefined) return r * Number(a || 0);
  return r;
};
window.DanmakuCompilerRuntime.fuzzyEqual = (a, b) => (typeof a === "number" && typeof b === "number") ? Math.abs(a - b) < (window.currentDt || 0.017) : a == b;
window.DanmakuCompilerRuntime.fuzzyNotEqual = (a, b) => (typeof a === "number" && typeof b === "number") ? Math.abs(a - b) >= (window.currentDt || 0.017) : a != b;
window.DanmakuCompilerRuntime.checkInterval = (currentVal, interval, stateKey, variables) => {
  if (!interval || interval <= 0) return false;
  let prevVal = variables[stateKey];
  variables[stateKey] = currentVal;
  if (prevVal === undefined) {
    prevVal = 0;
  }
  return Math.floor(prevVal / interval) !== Math.floor(currentVal / interval);
};

window.DanmakuCompilerRuntime._getCurrentX = (b, attacker, state) => {
    if (b) {
        return state.variables.x !== undefined ? state.variables.x : b.x;
    }
    if (state && state.variables) {
        if (state.variables.ex !== undefined && !isNaN(Number(state.variables.ex))) {
            let val = Number(state.variables.ex);
            if (attacker) attacker.x = val;
            return val;
        }
        if (state.variables.emitter_x !== undefined && !isNaN(Number(state.variables.emitter_x))) {
            let val = Number(state.variables.emitter_x);
            if (attacker) attacker.x = val;
            return val;
        }
    }
    return attacker.x;
};

window.DanmakuCompilerRuntime._getCurrentY = (b, attacker, state, canvasHeight) => {
    let cH = canvasHeight || (window.canvas ? window.canvas.height : 896);
    if (b) {
        return state.variables.y !== undefined ? (state.isPlayerSide ? cH - state.variables.y : state.variables.y) : b.y;
    }
    if (state && state.variables) {
        let isPlayerSide = state.isPlayerSide;
        if (state.variables.ey !== undefined && !isNaN(Number(state.variables.ey))) {
            let val = isPlayerSide ? (cH - Number(state.variables.ey)) : Number(state.variables.ey);
            if (attacker) attacker.y = val;
            return val;
        }
        if (state.variables.emitter_y !== undefined && !isNaN(Number(state.variables.emitter_y))) {
            let val = isPlayerSide ? (cH - Number(state.variables.emitter_y)) : Number(state.variables.emitter_y);
            if (attacker) attacker.y = val;
            return val;
        }
    }
    return attacker.y;
};


function isBulletAdditive(b) {
    if (!b) return false;
    if (b.blend === 'lighter' || b.blend === true || b.blend === 'true' || b.blendMode === 'lighter' || b.additive === true || b.additive === 'true' || b.isAdditive === true || b.isAdditive === 'true') return true;
    const vars = b.bulletState ? b.bulletState.variables : null;
    if (vars) {
        if (vars.blend === 'lighter' || vars.blend === true || vars.blend === 'true' || vars.blend === 1 || vars.blend === '1') return true;
        if (vars.blendMode === 'lighter' || vars.blendmode === 'lighter') return true;
        if (vars.additive === true || vars.additive === 'true' || vars.additive === 1 || vars.additive === '1') return true;
        if (vars.isAdditive === true || vars.isAdditive === 'true' || vars.isAdditive === 1 || vars.isAdditive === '1') return true;
        if (vars['加算合成'] === true || vars['加算合成'] === 'true' || vars['加算合成'] === 1 || vars['加算合成'] === '1') return true;
    }
    return false;
}
window.isBulletAdditive = isBulletAdditive;

// ============================================================================
// ショット着弾 ＆ 耐久弾破壊パーティクルシステム
// ============================================================================
const gameHitParticles = [];
const gameShockwaves = [];
window.gameHitParticles = gameHitParticles;
window.gameShockwaves = gameShockwaves;
const MAX_GAME_HIT_PARTICLES = 600;
const MAX_GAME_SHOCKWAVES = 60;
let lastLifeBulletDestroySoundTime = 0;

function parseBulletColorRgb(bullet) {
    let r = 255, g = 100, bVal = 100;
    if (!bullet) return [r, g, bVal];
    if (bullet.color) {
        let c = String(bullet.color).toLowerCase().trim();
        if (c === 'pink') return [255, 105, 180];
        if (c === 'lime') return [50, 255, 50];
        if (c === 'aqua') return [0, 255, 255];
        if (typeof parseColorToRgb === 'function') {
            return parseColorToRgb(bullet.color);
        }
    }
    if (bullet.bulletImage && typeof bullet.bulletImage === 'string') {
        let s = bullet.bulletImage.toLowerCase();
        if (s.includes('red') || s.startsWith('r_')) return [255, 60, 60];
        if (s.includes('blue') || s.startsWith('b_')) return [60, 140, 255];
        if (s.includes('green') || s.startsWith('g_')) return [60, 255, 100];
        if (s.includes('yellow') || s.startsWith('y_')) return [255, 230, 40];
        if (s.includes('purple') || s.startsWith('p_')) return [200, 80, 255];
        if (s.includes('aqua') || s.includes('cyan')) return [40, 240, 255];
        if (s.includes('pink') || s.includes('magenta')) return [255, 110, 200];
        if (s.includes('orange')) return [255, 140, 30];
        if (s.includes('white') || s.startsWith('w_')) return [240, 240, 255];
    }
    return [r, g, bVal];
}

function spawnShotHitEffect(x, y, bullet) {
    if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) return;

    const bvx = (bullet && typeof bullet.vx === 'number') ? bullet.vx : 0;
    const bvy = (bullet && typeof bullet.vy === 'number') ? bullet.vy : -1100;
    const kickX = -bvx * 0.08;
    const kickY = -bvy * 0.08;

    const count = 4 + Math.floor(Math.random() * 3);
    for (let k = 0; k < count; k++) {
        if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 160;
        const life = 0.12 + Math.random() * 0.10;

        let color;
        const rChoice = Math.random();
        if (rChoice < 0.40) color = '#ffffff';
        else if (rChoice < 0.75) color = '#99e8ff';
        else color = '#fff2a8';

        gameHitParticles.push({
            x: x + (Math.random() - 0.5) * 6,
            y: y + (Math.random() - 0.5) * 6,
            vx: Math.cos(angle) * speed + kickX,
            vy: Math.sin(angle) * speed + kickY,
            size: 1.6 + Math.random() * 2.0,
            color: color,
            alpha: 1.0,
            life: life,
            maxLife: life,
            drag: 0.88,
            type: 'spark'
        });
    }

    if (gameHitParticles.length < MAX_GAME_HIT_PARTICLES) {
        gameHitParticles.push({
            x: x,
            y: y,
            vx: 0,
            vy: 0,
            size: 6 + Math.random() * 4,
            color: '#ffffff',
            alpha: 0.95,
            life: 0.06,
            maxLife: 0.06,
            drag: 1.0,
            type: 'flash'
        });
    }
}
window.spawnShotHitEffect = spawnShotHitEffect;

function spawnLifeBulletDestroyEffect(bullet) {
    if (!bullet) return;
    const x = bullet.x;
    const y = bullet.y;
    const bRadius = Math.max(8, Number(bullet.hitRadius) || Number(bullet.radius) || 14);

    const [r, g, bVal] = parseBulletColorRgb(bullet);

    // 破片パーティクル
    const shardCount = Math.min(32, Math.max(16, Math.floor(bRadius * 0.85)));
    for (let k = 0; k < shardCount; k++) {
        if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = (110 + Math.random() * 250) * (0.8 + Math.min(bRadius, 40) * 0.015);
        const life = 0.32 + Math.random() * 0.28;

        let col;
        const pick = Math.random();
        if (pick < 0.25) {
            col = '#ffffff';
        } else if (pick < 0.70) {
            col = `rgb(${r}, ${g}, ${bVal})`;
        } else {
            col = `rgb(${Math.min(255, r + 80)}, ${Math.min(255, g + 80)}, ${Math.min(255, bVal + 80)})`;
        }

        gameHitParticles.push({
            x: x + (Math.random() - 0.5) * (bRadius * 0.6),
            y: y + (Math.random() - 0.5) * (bRadius * 0.6),
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2.2 + Math.random() * 3.5,
            color: col,
            alpha: 1.0,
            life: life,
            maxLife: life,
            drag: 0.92,
            type: 'shard'
        });
    }

    // 衝撃波リング
    if (gameShockwaves.length < MAX_GAME_SHOCKWAVES) {
        gameShockwaves.push({
            x: x,
            y: y,
            r: bRadius * 0.4,
            maxR: bRadius * 2.4 + 14,
            color: `rgba(${r}, ${g}, ${bVal}, 0.9)`,
            lineWidth: Math.max(1.8, Math.min(4.5, bRadius * 0.16)),
            life: 0.30,
            maxLife: 0.30
        });
    }

    // 中心フラッシュ
    if (gameHitParticles.length < MAX_GAME_HIT_PARTICLES) {
        gameHitParticles.push({
            x: x,
            y: y,
            vx: 0,
            vy: 0,
            size: bRadius * 1.3 + 4,
            color: '#ffffff',
            alpha: 1.0,
            life: 0.10,
            maxLife: 0.10,
            drag: 1.0,
            type: 'flash'
        });
    }


    // 破壊SE再生
    const now = performance.now();
    if (now - lastLifeBulletDestroySoundTime >= 45) {
        lastLifeBulletDestroySoundTime = now;
        if (window.soundManager && typeof window.soundManager.play === 'function') {
            window.soundManager.play('shot');
        } else if (window.playSound) {
            window.playSound('shot');
        }
    }
}
window.spawnLifeBulletDestroyEffect = spawnLifeBulletDestroyEffect;

function handleLifeBulletDestroyed(bullet) {
    if (!bullet || bullet._lifeDestroyedHandled) return;
    bullet._lifeDestroyedHandled = true;
    spawnLifeBulletDestroyEffect(bullet);
}
window.handleLifeBulletDestroyed = handleLifeBulletDestroyed;

function updateGameHitParticles(dt) {
    if (gameHitParticles.length === 0 && gameShockwaves.length === 0) return;

    for (let i = gameHitParticles.length - 1; i >= 0; i--) {
        const p = gameHitParticles[i];
        p.life -= dt;
        if (p.life <= 0) {
            gameHitParticles[i] = gameHitParticles[gameHitParticles.length - 1];
            gameHitParticles.pop();
            continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.drag && p.drag < 1.0) {
            const dragFactor = Math.pow(p.drag, dt * 60);
            p.vx *= dragFactor;
            p.vy *= dragFactor;
        }
        p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = gameShockwaves.length - 1; i >= 0; i--) {
        const sw = gameShockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
            gameShockwaves[i] = gameShockwaves[gameShockwaves.length - 1];
            gameShockwaves.pop();
            continue;
        }
        const progress = 1 - (sw.life / sw.maxLife);
        sw.curR = sw.r + (sw.maxR - sw.r) * Math.sin(progress * Math.PI / 2);
        sw.alpha = Math.max(0, sw.life / sw.maxLife);
    }
}
window.updateGameHitParticles = updateGameHitParticles;

function drawGameHitParticles(ctx) {
    if (gameHitParticles.length === 0 && gameShockwaves.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 衝撃波リング
    for (let i = 0; i < gameShockwaves.length; i++) {
        const sw = gameShockwaves[i];
        ctx.globalAlpha = sw.alpha * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.curR || sw.r, 0, Math.PI * 2);
        ctx.stroke();
    }

    // パーティクル＆フラッシュ
    for (let i = 0; i < gameHitParticles.length; i++) {
        const p = gameHitParticles[i];
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        ctx.beginPath();
        if (p.type === 'flash') {
            const progress = p.life / p.maxLife;
            const currentR = p.size * progress;
            ctx.arc(p.x, p.y, Math.max(0.1, currentR), 0, Math.PI * 2);
        } else {
            const progress = p.life / p.maxLife;
            const currentR = p.size * (0.35 + 0.65 * progress);
            ctx.arc(p.x, p.y, Math.max(0.1, currentR), 0, Math.PI * 2);
        }
        ctx.fill();
    }

    ctx.restore();
}
window.drawGameHitParticles = drawGameHitParticles;

const PLAYER_SHIP_SHOT_INTERVALS = {
    normal:  { boss: 0.07, battle: 0.14 },
    missile: { boss: 0.16, battle: 0.32 },
    slash:   { boss: 0.50, battle: 0.90 },
    snake:   { boss: 0.10, battle: 0.20 },
    knife:   { boss: 0.06, battle: 0.12 },
    wave:    { boss: 0.30, battle: 0.60 },
    idol:    { boss: 1.00, battle: 1.80 },
    butterfly: { boss: 0.08, battle: 0.16 }
};

function findNearestPlayerEnemyTarget(x, y) {
    let best = null;
    let bestDistSq = Infinity;
    if (typeof bullets !== 'undefined' && Array.isArray(bullets)) {
        for (let idx = 0; idx < bullets.length; idx++) {
            const eb = bullets[idx];
            if (!eb || eb._dead || eb.team === 'PLAYER' || !eb.isLifeBullet || eb.health <= 0) continue;
            const dx = eb.x - x;
            const dy = eb.y - y;
            const dSq = dx * dx + dy * dy;
            if (dSq < bestDistSq) {
                bestDistSq = dSq;
                best = eb;
            }
        }
    }
    if (typeof cpu !== 'undefined' && cpu && cpu.hp > 0) {
        const dx = cpu.x - x;
        const dy = cpu.y - y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = cpu;
        }
    }
    if (typeof window !== 'undefined' && window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0) {
        const dx = cpu2.x - x;
        const dy = cpu2.y - y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = cpu2;
        }
    }
    return best;
}

function updatePlayerMissile(b, dt) {
    b.age = (b.age || 0) + dt;
    b.vy = Math.max(b.maxVy, b.vy + b.accelY * dt);
}

function updatePlayerIdolShot(b, dt) {
    b.age = (b.age || 0) + dt;
    b.spinAngle = (b.spinAngle || 0) + (b.spinSpeed || 8.5) * dt;
}

function updatePlayerSlash(b, dt) {
    b.age = (b.age || 0) + dt;
    if (b.age >= b.maxLife || !player || player.hp <= 0 || (player.respawnDelay && player.respawnDelay > 0)) {
        b._expired = true;
        return;
    }
    b.x = player.x;
    b.y = player.y + (b.offsetY !== undefined ? b.offsetY : -46);
}

function isTargetInPlayerSlash(b, tx, ty, targetR) {
    const rx = (b.hitRx || b.radius || 158) + targetR;
    const ry = (b.hitRy || 88) + targetR;
    const dx = tx - b.x;
    const dy = ty - b.y;
    return ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)) <= 1;
}

function updatePlayerWaveShot(b, dt) {
    b.age = (b.age || 0) + dt;
    const target = findNearestPlayerEnemyTarget(b.x, b.y);
    if (!target) return;
    const curAng = Math.atan2(b.vy, b.vx);
    const targetAng = Math.atan2(target.y - b.y, target.x - b.x);
    let diff = targetAng - curAng;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const maxTurn = (b.turnRate || 0.45) * dt;
    const step = Math.max(-maxTurn, Math.min(maxTurn, diff));
    const nextAng = curAng + step;
    const spd = b.speed || 1150;
    b.vx = Math.cos(nextAng) * spd;
    b.vy = Math.sin(nextAng) * spd;
}

function updatePlayerSnakeShot(b, dt) {
    b.age = (b.age || 0) + dt;
    if (b.isHeadDead) {
        b.vx = 0;
        b.vy = 0;
        return;
    }
    const target = findNearestPlayerEnemyTarget(b.x, b.y);
    const upSpeed = b.upSpeed || 1200;
    if (!target) {
        b.snakePhase = 'forward';
        b.vx = 0;
        b.vy = -upSpeed;
        return;
    }

    const dx = target.x - b.x;
    const dy = target.y - b.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const yMatchThreshold = 26;

    // 1. まず前方に直進し、Y軸がある程度敵と合ったらX軸移動フェーズへ移行
    if (b.snakePhase !== 'x_align' && b.snakePhase !== 'vertical_chase') {
        const stepUp = upSpeed * dt;
        const willCrossY = (b.y >= target.y && (b.y - stepUp) <= target.y);
        if ((absDy <= yMatchThreshold || willCrossY) && absDx > 6) {
            b.snakePhase = 'x_align';
        } else {
            b.snakePhase = 'forward';
            b.vx = 0;
            b.vy = -upSpeed;
            return;
        }
    }

    // 2. X軸移動フェーズ：この間Y軸は一切変えず、最寄りの敵へ高速でX軸を合わせる
    if (b.snakePhase === 'x_align') {
        const alignSpeed = b.alignSpeed || 1700;
        const stepX = alignSpeed * dt;
        b.vy = 0;
        if (absDx <= stepX) {
            b.vx = dx / Math.max(dt, 1e-4);
            if (absDy > yMatchThreshold) {
                b.snakePhase = 'vertical_chase';
            }
        } else {
            b.vx = (dx >= 0 ? 1 : -1) * alignSpeed;
        }
        return;
    }

    // 3. X軸合致後に敵が上下へ移動して残っていた場合のみ縦に追尾
    if (absDx > 14 && absDy <= yMatchThreshold) {
        b.snakePhase = 'x_align';
        const alignSpeed = b.alignSpeed || 1700;
        b.vx = (dx >= 0 ? 1 : -1) * alignSpeed;
        b.vy = 0;
        return;
    }
    b.vx = 0;
    b.vy = (dy <= 0) ? -upSpeed : upSpeed;
}

function spawnPlayerShipShot(shipType, isBoss) {
    if (shipType === 'missile') {
        const initVy = isBoss ? -520 : -360;
        const accelY = isBoss ? -3800 : -2000;
        const maxVy = isBoss ? -2000 : -1100;
        const offsets = [-14, 14];
        for (let k = 0; k < offsets.length; k++) {
            bullets.push({
                x: player.x + offsets[k],
                y: player.y - 16,
                vx: 0,
                vy: initVy,
                accelY: accelY,
                maxVy: maxVy,
                radius: 12,
                hitRadius: 12,
                drawScale: 2.0,
                team: 'PLAYER',
                isNormal: true,
                isMissile: true,
                customDmg: 6,
                explosionDmg: 5,
                explosionRadius: 58,
                age: 0,
                update: updatePlayerMissile
            });
        }
        return;
    }

    if (shipType === 'slash') {
        const offsetY = -46;
        bullets.push({
            x: player.x,
            y: player.y + offsetY,
            offsetY: offsetY,
            vx: 0,
            vy: 0,
            radius: 166,
            rx: 166,
            ry: 90,
            hitRadius: 158,
            hitRx: 158,
            hitRy: 88,
            team: 'PLAYER',
            isNormal: true,
            isSlash: true,
            customDmg: 90,
            age: 0,
            maxLife: 0.24,
            hitTargets: new Set(),
            update: updatePlayerSlash
        });
        return;
    }

    if (shipType === 'snake') {
        const upSpeed = isBoss ? 1200 : 700;
        const alignSpeed = isBoss ? 1700 : 950;
        const strikeSpeed = isBoss ? 1800 : 1000;
        bullets.push({
            x: player.x,
            y: player.y - 14,
            vx: 0,
            vy: -upSpeed,
            upSpeed: upSpeed,
            alignSpeed: alignSpeed,
            strikeSpeed: strikeSpeed,
            radius: 11,
            hitRadius: 7,
            team: 'PLAYER',
            isNormal: true,
            isTrail: true,
            isSnakeShot: true,
            customDmg: 7,
            color: '#22ff66',
            growTime: 0.03,
            keepTime: 0.06,
            shrinkTime: 0.16,
            trailHistory: [],
            snakePhase: 'launch',
            age: 0,
            update: updatePlayerSnakeShot
        });
        return;
    }

    if (shipType === 'knife') {
        const speed = isBoss ? 2200 : 1100;
        const aimAngle = (player.knifeAimAngle !== undefined && !isNaN(player.knifeAimAngle))
            ? player.knifeAimAngle
            : (-Math.PI / 2);
        const dirX = Math.cos(aimAngle);
        const dirY = Math.sin(aimAngle);
        const perpX = -dirY;
        const perpY = dirX;
        const makeKnife = (x, y, vx, vy) => ({
            x: x,
            y: y,
            vx: vx,
            vy: vy,
            radius: 3,
            hitRadius: 2.0,
            team: 'PLAYER',
            isNormal: true,
            isKnife: true,
            customDmg: 11 / 3
        });
        // 1) 前方（上向き）に1本
        bullets.push(makeKnife(player.x, player.y - 16, 0, -speed));
        // 2) 進んだ方向と反対方向（低速時は固定向き）にそれぞれ2本ずつ（計5本、すべて同威力 11/3）
        const aimOffsets = [-4, 4];
        const aimSigns = [1, -1];
        for (let s = 0; s < aimSigns.length; s++) {
            const sign = aimSigns[s];
            const sx = dirX * sign;
            const sy = dirY * sign;
            for (let k = 0; k < aimOffsets.length; k++) {
                const off = aimOffsets[k];
                bullets.push(makeKnife(
                    player.x + sx * 12 + perpX * off,
                    player.y + sy * 12 + perpY * off,
                    sx * speed,
                    sy * speed
                ));
            }
        }
        return;
    }

    if (shipType === 'wave') {
        const speed = isBoss ? 1150 : 650;
        const spreads = [-0.09, 0, 0.09];
        const xOffsets = [-12, 0, 12];
        for (let k = 0; k < spreads.length; k++) {
            const ang = -Math.PI / 2 + spreads[k];
            bullets.push({
                x: player.x + xOffsets[k],
                y: player.y - 16,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                speed: speed,
                turnRate: 0.45, // ごくわずかな微追尾 (rad/s)
                radius: 9,
                hitRadius: 8,
                team: 'PLAYER',
                isNormal: true,
                isWave: true,
                isPiercing: true,
                customDmg: 11, // 3発全ヒットで33 / 0.3s -> 110.0 DPS (ノーマル120よりやや低い)
                hitTargets: new Set(),
                age: 0,
                update: updatePlayerWaveShot
            });
        }
        return;
    }

    if (shipType === 'idol') {
        const speed = isBoss ? -320 : -187;
        bullets.push({
            x: player.x,
            y: player.y - 20,
            vx: 0,
            vy: speed,
            radius: 88,
            hitRadius: 60,
            drawSize: 192,
            spinAngle: 0,
            spinSpeed: 8.5,
            team: 'PLAYER',
            isNormal: true,
            isIdol: true,
            customDmg: 15,
            explosionRadius: 120,
            explosionDmg: 100,
            age: 0,
            update: updatePlayerIdolShot
        });
        return;
    }

    if (shipType === 'butterfly') {
        // 蝶型: 超低速・大拡散・小ダメージ多弾。密着時のみ全弾ヒットで最高DPS
        const speed = isBoss ? 300 : 210;
        const count = 8;
        for (let k = 0; k < count; k++) {
            const spread = (Math.random() - 0.5) * 1.5;
            const spd = speed * (0.8 + Math.random() * 0.4);
            const ang = -Math.PI / 2 + spread;
            bullets.push({
                x: player.x + (Math.random() - 0.5) * 16,
                y: player.y - 14,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 7,
                hitRadius: 6,
                team: 'PLAYER',
                isNormal: true,
                isButterfly: true,
                flapSeed: Math.random() * 6.28,
                age: 0,
                customDmg: 2.4
            });
        }
        return;
    }
    // Default: ノーマル型 (Normal: 正面2本＋左右各2本の計6way)
    const pSpeed = isBoss ? 2200 : 1100;
    const normalWays = [
        { ox: -9, oy: -14, spread: -0.09 },
        { ox: -6, oy: -15, spread: -0.045 },
        { ox: -4, oy: -15, spread: 0 },
        { ox: 4,  oy: -15, spread: 0 },
        { ox: 6,  oy: -15, spread: 0.045 },
        { ox: 9,  oy: -14, spread: 0.09 }
    ];
    for (let k = 0; k < normalWays.length; k++) {
        const w = normalWays[k];
        const ang = -Math.PI / 2 + w.spread;
        bullets.push({
            x: player.x + w.ox,
            y: player.y + w.oy,
            vx: w.spread === 0 ? 0 : Math.cos(ang) * pSpeed,
            vy: w.spread === 0 ? -pSpeed : Math.sin(ang) * pSpeed,
            radius: 6,
            team: 'PLAYER',
            isNormal: true,
            customDmg: 2.25
        });
    }
}

function spawnMissileExplosionEffect(x, y, blastRadius, isIdol) {
    if (isIdol) {
        if (gameShockwaves.length < MAX_GAME_SHOCKWAVES) {
            gameShockwaves.push({
                x: x,
                y: y,
                r: 12,
                curR: 12,
                maxR: blastRadius || 135,
                color: '#f59e0b',
                lineWidth: 5.5,
                life: 0.34,
                maxLife: 0.34
            });
        }
        if (gameShockwaves.length < MAX_GAME_SHOCKWAVES) {
            gameShockwaves.push({
                x: x,
                y: y,
                r: 8,
                curR: 8,
                maxR: (blastRadius || 135) * 0.72,
                color: '#fde68a',
                lineWidth: 4.0,
                life: 0.26,
                maxLife: 0.26
            });
        }
        if (gameHitParticles.length < MAX_GAME_HIT_PARTICLES) {
            gameHitParticles.push({
                x: x, y: y, vx: 0, vy: 0,
                size: 40, color: '#fffbeb', alpha: 0.98,
                life: 0.16, maxLife: 0.16, drag: 1, type: 'flash'
            });
        }
        const idolColors = ['#f59e0b', '#fbbf24', '#fde68a', '#d97706'];
        for (let k = 0; k < 18; k++) {
            if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) break;
            const ang = (Math.PI * 2 * k) / 18 + (Math.random() - 0.5) * 0.3;
            const spd = 180 + Math.random() * 260;
            gameHitParticles.push({
                x: x,
                y: y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 4.5 + Math.random() * 3.5,
                color: idolColors[k % idolColors.length],
                alpha: 1,
                life: 0.26 + Math.random() * 0.12,
                maxLife: 0.38,
                drag: 0.90,
                type: 'spark'
            });
        }
        return;
    }

    if (gameShockwaves.length < MAX_GAME_SHOCKWAVES) {
        gameShockwaves.push({
            x: x,
            y: y,
            r: 6,
            curR: 6,
            maxR: blastRadius || 56,
            color: '#ff9944',
            lineWidth: 3.5,
            life: 0.22,
            maxLife: 0.22
        });
    }
    if (gameHitParticles.length < MAX_GAME_HIT_PARTICLES) {
        gameHitParticles.push({
            x: x, y: y, vx: 0, vy: 0,
            size: 20, color: '#fff3cc', alpha: 0.95,
            life: 0.12, maxLife: 0.12, drag: 1, type: 'flash'
        });
    }
    const colors = ['#ffaa33', '#ff5522', '#ffdd66'];
    for (let k = 0; k < 10; k++) {
        if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) break;
        const ang = (Math.PI * 2 * k) / 10 + (Math.random() - 0.5) * 0.4;
        const spd = 120 + Math.random() * 190;
        gameHitParticles.push({
            x: x,
            y: y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 3.5 + Math.random() * 2.5,
            color: colors[k % colors.length],
            alpha: 1,
            life: 0.20 + Math.random() * 0.10,
            maxLife: 0.30,
            drag: 0.91,
            type: 'spark'
        });
    }
}

function applyPlayerDamageToLifeBullet(eb, rawDmg, b, ctxFlags) {
    if (!eb || eb._dead || eb.team === 'PLAYER' || !eb.isLifeBullet || eb.health <= 0) return false;
    let dmg = rawDmg;
    if (!ctxFlags.isMainShot && ctxFlags._acLen2) dmg = Math.floor(dmg / 2);
    if (ctxFlags._pp8)  dmg = Math.floor(dmg * 1.25);
    if (ctxFlags._pp14) dmg = Math.floor(dmg * 1.10);
    if (ctxFlags._pp16) dmg = Math.floor(dmg * 1.25);
    if (ctxFlags._pp22) dmg = Math.floor(dmg * 1.20);

    eb.health = Math.max(0, eb.health - dmg);
    if (eb.bulletState && eb.bulletState.variables) {
        eb.bulletState.variables.health = eb.health;
        eb.bulletState.variables.hp = eb.health;
    }

    if (isCustomCardTesting && window.isBossMode) {
        window.totalScore = (window.totalScore || 0) + 50;
    }

    if (eb.health <= 0) {
        handleLifeBulletDestroyed(eb);
        if (!eb._hasRunDestroyScript) {
            eb._hasRunDestroyScript = true;
            eb.isDestroyed = true;
            if (eb.bulletState && eb.bulletState.variables) {
                eb.bulletState.variables.isDestroyed = true;
                eb.bulletState.variables.destroyed = true;
                eb.bulletState.variables.is_destroyed = true;
            }
            const updateFn = (typeof eb.update === 'function') ? eb.update : eb._origUpdate;
            if (typeof updateFn === 'function') {
                try { updateFn(eb, 0); } catch (e) {}
            }
        }
        eb._dead = true;
    }
    return true;
}


function getActiveBossUnits() {
    const list = [];
    if (typeof cpu !== 'undefined' && cpu && (!window.isBossMode || cpu.hp > 0)) {
        list.push(cpu);
    }
    if (typeof window !== 'undefined' && window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0) {
        list.push(cpu2);
    }
    return list;
}

function areAllBossesDefeated() {
    if (typeof cpu === 'undefined' || !cpu) return false;
    if (cpu.hp > 0) return false;
    if (typeof window !== 'undefined' && window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0) {
        return false;
    }
    return true;
}


function handleSingleBossUnitDefeated(bossUnit, isBomb) {
    if (!bossUnit) return;
    bossUnit.hp = 0;
    if (bossUnit.defeated) {
        if (areAllBossesDefeated()) handleBossDefeat(isBomb);
        return;
    }
    bossUnit.defeated = true;

    if (window.cardSharedVars && window.cardSharedVars.timeScale !== undefined) {
        window.cardSharedVars.timeScale = 1;
    }
    window.currentTimeScale = 1;

    if (areAllBossesDefeated()) {
        handleBossDefeat(isBomb);
        return;
    }

    // 片割れ撃破演出：該当ボスの弾を消去し、相方に戦闘を託す
    const key = bossUnit.bossKey || 'CPU';
    if (window.playSound) window.playSound('se_tan00');
    if (gameShockwaves.length < MAX_GAME_SHOCKWAVES) { gameShockwaves.push({ x: bossUnit.x, y: bossUnit.y, r: 10, curR: 10, maxR: 140, color: bossUnit === cpu ? '#ff4466' : '#44ddff', lineWidth: 5, life: 0.55, maxLife: 0.55 }); }
    for (let k = 0; k < 28; k++) {
        if (gameHitParticles.length >= MAX_GAME_HIT_PARTICLES) break;
        const ang = (Math.PI * 2 * k) / 28 + Math.random() * 0.2;
        const spd = 120 + Math.random() * 240;
        gameHitParticles.push({
            x: bossUnit.x, y: bossUnit.y,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            size: 5 + Math.random() * 4,
            color: bossUnit === cpu ? '#ff6688' : '#66eeff',
            alpha: 1, life: 0.45 + Math.random() * 0.25, maxLife: 0.7, drag: 0.93, type: 'spark'
        });
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
        const eb = bullets[i];
        if (!eb || eb.team === 'PLAYER' || eb.destroyResist) continue;
        const ebOwner = eb.bossOwner || (eb.bulletState && eb.bulletState.bossOwner) || (eb.sharedEmitterState && eb.sharedEmitterState.bossOwner);
        if (ebOwner === key) {
            bullets.splice(i, 1);
        }
    }
    for (let i = magicCircles.length - 1; i >= 0; i--) {
        const mc = magicCircles[i];
        if (!mc) continue;
        const mcOwner = mc.bossOwner || (mc.emitterState && mc.emitterState.bossOwner);
        if (mcOwner === key) {
            magicCircles.splice(i, 1);
        }
    }
}
window.handleSingleBossUnitDefeated = handleSingleBossUnitDefeated;

function applyPlayerDamageToBoss(targetBoss, rawDmg, b, ctxFlags, hitX, hitY) {
    if (!targetBoss) return false;
    if (ctxFlags._cInv || ctxFlags._cEndure) return false;
    if (isCustomCardTesting && window.isBossMode && targetBoss.hp <= 0) return false;
    let dmg = rawDmg;
    if (!ctxFlags.isMainShot && ctxFlags._acLen2) {
        dmg = Math.floor(dmg / 2);
    }
    if (ctxFlags._pp8)  dmg = Math.floor(dmg * 1.25);
    if (ctxFlags._pp14) dmg = Math.floor(dmg * 1.10);
    if (ctxFlags._pp16) dmg = Math.floor(dmg * 1.25);
    if (ctxFlags._pp22) dmg = Math.floor(dmg * 1.20);

    if (ctxFlags._cp1)                        dmg = Math.max(1, dmg - 20);
    if (ctxFlags._cp15 && !ctxFlags.isMainShot) dmg = Math.max(1, dmg - 15);
    if (ctxFlags._cp17)                       dmg = Math.floor(dmg * 0.80);

    targetBoss.pendingDamage += dmg;
    if (isCustomCardTesting && window.isBossMode) {
        window.totalScore = (window.totalScore || 0) + 100;
        targetBoss.hp = Math.max(0, targetBoss.hp - dmg);
        targetBoss.pendingDamage = 0;

        if (window.playSound && targetBoss.hp > 0) {
            const now = performance.now();
            if (!targetBoss.lastDamageSETime || now - targetBoss.lastDamageSETime >= 35) {
                targetBoss.lastDamageSETime = now;
                const hpRatio = targetBoss.maxHp > 0 ? (targetBoss.hp / targetBoss.maxHp) : 1.0;
                window.playSound(hpRatio <= 0.10 ? 'se_damage01' : 'se_damage00');
            }
        }

        if (targetBoss.hp <= 0) {
            handleSingleBossUnitDefeated(targetBoss, false);
        }
    }
    if (!targetBoss.recentHits) targetBoss.recentHits = [];
    targetBoss.recentHits.push({ damage: dmg, timestamp: performance.now() });
    targetBoss.hitLastTurn = true;

    spawnShotHitEffect(hitX, hitY, b);
    if (ctxFlags.dropBombPiece !== false) {
        if (ctxFlags.isMainShot) {
            if (Math.random() < 0.25) spawnBombPiece(targetBoss.x, targetBoss.y, 2);
        } else {
            spawnBombPiece(targetBoss.x, targetBoss.y, 15);
        }
    }
    return true;
}


function applyPlayerDamageToCpu(rawDmg, b, ctxFlags, hitX, hitY) {
    return applyPlayerDamageToBoss(cpu, rawDmg, b, ctxFlags, hitX, hitY);
}

function triggerPlayerMissileExplosion(b, ctxFlags) {
    const blastR = b.explosionRadius || 58;
    const blastDmg = b.explosionDmg || 3;
    spawnMissileExplosionEffect(b.x, b.y, blastR, !!b.isIdol);

    for (let ebIdx = 0; ebIdx < bullets.length; ebIdx++) {
        const eb = bullets[ebIdx];
        if (!eb || eb === b || eb._dead || eb.team === 'PLAYER' || !eb.isLifeBullet || eb.health <= 0) continue;
        const ebHitR = eb.hitRadius !== undefined ? Number(eb.hitRadius) : (eb.radius || 6);
        const dSq = (eb.x - b.x) ** 2 + (eb.y - b.y) ** 2;
        if (dSq <= (blastR + ebHitR) ** 2) {
            applyPlayerDamageToLifeBullet(eb, blastDmg, b, ctxFlags);
            spawnShotHitEffect(eb.x, eb.y, b);
        }
    }

    if (!(ctxFlags._cInv || ctxFlags._cEndure)) {
        const bosses = getActiveBossUnits();
        for (let bi = 0; bi < bosses.length; bi++) {
            const tb = bosses[bi];
            const hitR = (typeof tb.hitboxRadius === 'number') ? tb.hitboxRadius : ctxFlags._cHitR;
            const dSqBoss = (tb.x - b.x) ** 2 + (tb.y - b.y) ** 2;
            if (dSqBoss <= (blastR + hitR) ** 2) {
                applyPlayerDamageToBoss(tb, blastDmg, b, { ...ctxFlags, dropBombPiece: false }, b.x, b.y);
            }
        }
    }
}

const PLAYER_SHOT_BULLET_IMAGE_KEYS = new Set([
    'haniwa', 'idol', 'doguu',
    'player_normal', 'player_missile', 'player_slash',
    'player_snake', 'player_knife', 'player_wave'
]);

function resolveTextureMetaByKey(rawImgKey, color, isPaletteHint) {
    let imgKey = rawImgKey ? String(rawImgKey).trim().replace(/^['"]|['"]$/g, '') : null;
    if (!imgKey || imgKey === 'none' || imgKey === '""' || imgKey === "''") return null;

    let cleanImgKey = imgKey.replace(/\.png$/i, '').replace(/^pallets\//i, '');
    let isPalette = !!isPaletteHint ||
                    (window.paletteBulletSet && (window.paletteBulletSet.has(imgKey) || window.paletteBulletSet.has(cleanImgKey) || window.paletteBulletSet.has('pallets/' + cleanImgKey)));

    if (isPalette && (!cleanImgKey || cleanImgKey === 'none' || cleanImgKey === 'normal')) {
        cleanImgKey = 'rednormal';
        imgKey = 'rednormal';
    }

    if (typeof isOnryouBulletKey === 'function' && (isOnryouBulletKey(imgKey) || isOnryouBulletKey(cleanImgKey))) {
        const animTex = (typeof getOnryouAnimatedTexture === 'function') ? getOnryouAnimatedTexture(cleanImgKey, color, window.ONRYOU_ANIM_INTERVAL || 125, 0) : null;
        if (animTex) return { texture: animTex, imgKey, cleanImgKey, isPalette: true };
    }

    const baseImg = (window.bulletImages) ? (
        window.bulletImages[imgKey] ||
        window.bulletImages[cleanImgKey] ||
        window.bulletImages['pallets/' + cleanImgKey] ||
        window.bulletImages[cleanImgKey + '.png'] ||
        window.bulletImages['pallets/' + cleanImgKey + '.png'] ||
        null
    ) : null;

    if (!baseImg || (baseImg.complete !== undefined && !baseImg.complete)) return null;
    const bw = baseImg.naturalWidth || baseImg.width || 0;
    const bh = baseImg.naturalHeight || baseImg.height || 0;
    if (bw <= 0 || bh <= 0) return null;

    let texture = null;
    if (isPalette) {
        texture = baseImg;
    } else {
        if (!window.bulletTextureCache) window.bulletTextureCache = {};
        const cacheKey = `${cleanImgKey}_${color || '#ff3333'}`;
        texture = window.bulletTextureCache[cacheKey];
        if (!texture) {
            const offscreen = document.createElement('canvas');
            offscreen.width = bw;
            offscreen.height = bh;
            const oCtx = offscreen.getContext('2d');
            let colorStr = color || '#ff3333';
            let [rInt, gInt, bInt] = parseColorToRgb(colorStr);
            let r = rInt / 255, g = gInt / 255, bVal = bInt / 255;
            let isMonochrome = (Math.abs(r - g) < 0.05 && Math.abs(g - bVal) < 0.05);
            if (isMonochrome) {
                let brightness = (r + g + bVal) / 3;
                if (brightness > 0.9) {
                    oCtx.filter = 'grayscale(1) brightness(2.0) contrast(1.5)';
                } else if (brightness < 0.08) {
                    oCtx.filter = 'brightness(0)';
                } else {
                    oCtx.filter = `grayscale(1) brightness(${brightness * 1.5}) contrast(1.2)`;
                }
            } else {
                let max = Math.max(r, g, bVal), min = Math.min(r, g, bVal);
                let hue = 0;
                if (max !== min) {
                    let d = max - min;
                    switch (max) {
                        case r: hue = (g - bVal) / d + (g < bVal ? 6 : 0); break;
                        case g: hue = (bVal - r) / d + 2; break;
                        case bVal: hue = (r - g) / d + 4; break;
                    }
                    hue = Math.round((hue / 6) * 360);
                }
                oCtx.filter = `hue-rotate(${hue}deg)`;
            }
            oCtx.drawImage(baseImg, 0, 0, bw, bh);
            window.bulletTextureCache[cacheKey] = offscreen;
            texture = offscreen;
        }
    }

    return { texture, imgKey, cleanImgKey, isPalette };
}

function resolveBulletTextureMeta(b, vars) {
    let varImg = vars ? (vars.bulletImage || vars.image) : null;
    let rawImgKey = (varImg && varImg !== 'none' && varImg !== '""' && varImg !== "''") ? varImg : (b.bulletImage || varImg || 'none');
    let isPaletteHint = (b.bulletType === 'palette') || (vars && vars.bulletType === 'palette');
    return resolveTextureMetaByKey(rawImgKey, b.color, isPaletteHint);
}

function getStretchedLaserAngleRad(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null && vars.spriteAngle !== '') {
        let deg = Number(vars.spriteAngle) || 0;
        if (b.bulletState && b.bulletState.isPlayerSide) deg = -deg;
        return deg * Math.PI / 180;
    }
    if (vars && vars.angle !== undefined && vars.angle !== null && vars.angle !== '') {
        let deg = Number(vars.angle) || 0;
        if (b.bulletState && b.bulletState.isPlayerSide) deg = -deg;
        return deg * Math.PI / 180;
    }
    if (b && b.laserAngle !== undefined) {
        let deg = Number(b.laserAngle) || 0;
        if (b.bulletState && b.bulletState.isPlayerSide) deg = -deg;
        return deg * Math.PI / 180;
    }
    return Math.atan2((b && b.vy) || 0, (b && b.vx) || 1);
}

function getStretchedLaserLength(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    let raw = (vars && vars.laserLength !== undefined) ? vars.laserLength :
              ((vars && vars.length !== undefined) ? vars.length : (b ? b.laserLength : undefined));
    let len = typeof raw === 'number' ? raw : parseFloat(raw);
    if (!Number.isFinite(len) || len < 0) len = 1200;
    let multf = (b && b.multf !== undefined) ? Number(b.multf) : ((b && b.asba !== undefined) ? Number(b.asba) : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
    if (!Number.isFinite(multf) || multf < 0) multf = 1;
    return len * multf;
}

function getStretchedLaserWarningWidth(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    let raw = (vars && vars.warningWidth !== undefined) ? vars.warningWidth :
              ((vars && vars.warnWidth !== undefined) ? vars.warnWidth : (b ? b.warningWidth : undefined));
    let w = typeof raw === 'number' ? raw : parseFloat(raw);
    if (!Number.isFinite(w) || w <= 0) w = 4;
    return w;
}

function updateStretchedLaserState(b, dt) {
    if (!b || !b.isStretchedLaser) return;
    const vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    let warnT = (vars && vars.warningTime !== undefined) ? Number(vars.warningTime) : Number(b.warningTime);
    let growT = (vars && vars.growTime !== undefined) ? Number(vars.growTime) : Number(b.growTime);
    let actT = (vars && vars.activeTime !== undefined) ? Number(vars.activeTime) : Number(b.activeTime);
    let shrinkT = (vars && vars.shrinkTime !== undefined) ? Number(vars.shrinkTime) : Number(b.shrinkTime);
    if (!Number.isFinite(warnT) || warnT < 0) warnT = 0;
    if (!Number.isFinite(growT) || growT < 0) growT = 0;
    if (!Number.isFinite(actT) || actT < 0) actT = 0;
    if (!Number.isFinite(shrinkT) || shrinkT < 0) shrinkT = 0;

    b.laserElapsed = (b.laserElapsed || 0) + dt;
    const t = b.laserElapsed;
    const totalT = warnT + growT + actT + shrinkT;

    if (t < warnT) {
        b.isWarningLaser = true;
        b.isLaser = false;
        b.isLaserGrowing = false;
        b.laserWidthFactor = 0;
        b.laserWarningProgress = warnT > 0 ? Math.min(1, t / warnT) : 1;
    } else if (t < warnT + growT) {
        b.isWarningLaser = false;
        b.isLaser = true;
        b.isLaserGrowing = (warnT > 0);
        const p = growT > 0 ? Math.min(1, (t - warnT) / growT) : 1;
        b.laserWidthFactor = Math.sin(p * Math.PI * 0.5);
    } else if (t < warnT + growT + actT) {
        b.isWarningLaser = false;
        b.isLaser = true;
        b.isLaserGrowing = false;
        b.laserWidthFactor = 1.0;
    } else if (t < totalT) {
        b.isWarningLaser = false;
        b.isLaser = true;
        b.isLaserGrowing = false;
        const p = shrinkT > 0 ? Math.max(0, 1 - (t - warnT - growT - actT) / shrinkT) : 0;
        b.laserWidthFactor = Math.sin(p * Math.PI * 0.5);
    } else {
        b._expired = true;
        b.isWarningLaser = false;
        b.isLaser = false;
        b.isLaserGrowing = false;
        b.laserWidthFactor = 0;
    }
}
window.updateStretchedLaserState = updateStretchedLaserState;

function getStretchedLaserOffset(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    let raw = (vars && vars.laserOffset !== undefined) ? vars.laserOffset :
              ((vars && vars.forwardOffset !== undefined) ? vars.forwardOffset : (b ? b.laserOffset : 0));
    let off = typeof raw === 'number' ? raw : parseFloat(raw);
    return Number.isFinite(off) ? off : 0;
}

function getStretchedLaserHitOffset(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    let raw = (vars && vars.hitOffset !== undefined) ? vars.hitOffset :
              ((vars && vars.laserHitOffset !== undefined) ? vars.laserHitOffset :
              ((vars && vars.hitForwardOffset !== undefined) ? vars.hitForwardOffset : (b ? b.hitOffset : 0)));
    let off = typeof raw === 'number' ? raw : parseFloat(raw);
    return Number.isFinite(off) ? off : 0;
}

function drawStretchedBulletSprite(ctx, x, y, rad, width, length, texMeta, fallbackColor, isWarning, alpha, showOriginOrb, originOrbScale, forwardOffset) {
    if (width <= 0.1 || length <= 0.5 || alpha <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * alpha;
    ctx.translate(x, y);
    ctx.rotate(rad + Math.PI / 2);

    const halfW = width * 0.5;
    const fOff = Number.isFinite(forwardOffset) ? forwardOffset : 0;
    const baseBack = Math.min(length * 0.08, Math.max(halfW * 0.9, 4));
    const drawTopY = baseBack - length - fOff;
    const hasTex = !!(texMeta && texMeta.texture && (texMeta.texture.complete === undefined || texMeta.texture.complete));
    let bw = 0, bh = 0;
    if (hasTex) {
        bw = texMeta.texture.naturalWidth || texMeta.texture.width || 0;
        bh = texMeta.texture.naturalHeight || texMeta.texture.height || 0;
    }

    if (hasTex && bw > 0 && bh > 0) {
        const tex = texMeta.texture;
        // 弾画像全体をそのまま引き延ばす（multf 方式と同じ自然な丸み・先細りシルエット、向き方向オフセット反映）
        ctx.drawImage(tex, 0, 0, bw, bh, -halfW, drawTopY, width, length);

        // 発射元（根元）の光玉：同じ弾画像を等倍円形で根元に重ねて発射口を表現
        if (showOriginOrb) {
            const orbSize = Math.max(4, width * (originOrbScale || 1.25));
            const orbHalf = orbSize * 0.5;
            ctx.drawImage(tex, 0, 0, bw, bh, -orbHalf, -orbHalf, orbSize, orbSize);
        }
        ctx.restore();
        return;
    }

    // Fallback when image === 'none': stretched ellipse matching multf look + origin orb
    const col = fallbackColor || '#ff3333';
    const centerY = drawTopY + length * 0.5;
    const ry = length * 0.5;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, centerY, Math.max(0.1, halfW), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    ctx.fill();

    const coreHalfW = halfW * (isWarning ? 0.55 : 0.48);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, centerY, Math.max(0.1, coreHalfW), Math.max(0.1, ry * 0.96), 0, 0, Math.PI * 2);
    ctx.fill();

    if (showOriginOrb) {
        const orbR = Math.max(2, halfW * (originOrbScale || 1.25));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, orbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, orbR * 0.52, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function getStretchedLaserHitLength(b) {
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    const rawHL = (vars && vars.hitLength !== undefined && vars.hitLength !== '' && vars.hitLength !== null && vars.hitLength !== 'none')
        ? vars.hitLength
        : ((vars && vars.laserHitLength !== undefined && vars.laserHitLength !== '' && vars.laserHitLength !== null && vars.laserHitLength !== 'none')
            ? vars.laserHitLength
            : ((b && b.hitLength !== undefined && b.hitLength !== '' && b.hitLength !== null) ? b.hitLength : null));
    let baseLen;
    if (rawHL !== null) {
        const hlNum = typeof rawHL === 'number' ? rawHL : parseFloat(rawHL);
        if (Number.isFinite(hlNum)) {
            if (hlNum <= 0) return 0;
            baseLen = hlNum;
        }
    }
    if (baseLen === undefined) {
        let rawVis = (vars && vars.laserLength !== undefined) ? vars.laserLength :
                     ((vars && vars.length !== undefined) ? vars.length : (b ? b.laserLength : undefined));
        let visLen = typeof rawVis === 'number' ? rawVis : parseFloat(rawVis);
        if (!Number.isFinite(visLen) || visLen < 0) visLen = 1200;
        baseLen = visLen * 0.86;
    }
    let multf = (b && b.multf !== undefined) ? Number(b.multf) : ((b && b.asba !== undefined) ? Number(b.asba) : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
    if (!Number.isFinite(multf) || multf < 0) multf = 1;
    let hitmultf = (b && b.hitmultf !== undefined && b.hitmultf !== null && !isNaN(Number(b.hitmultf))) ? Number(b.hitmultf) :
                   (vars && vars.hitmultf !== undefined && vars.hitmultf !== null && vars.hitmultf !== '' && !isNaN(Number(vars.hitmultf)) ? Number(vars.hitmultf) : multf);
    if (!Number.isFinite(hitmultf) || hitmultf < 0) hitmultf = multf;
    return baseLen * hitmultf;
}

function getStretchedLaserEllipseHitData(b, bHitR) {
    const hitLen = getStretchedLaserHitLength(b);
    if (hitLen <= 0.1 || bHitR <= 0) return null;
    const vars = (b && b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    const rad = getStretchedLaserAngleRad(b);
    const visLen = getStretchedLaserLength(b);
    const wf = (b.laserWidthFactor !== undefined) ? b.laserWidthFactor : 1;
    const drawW = getLaserWidth(b) * wf;
    const baseBack = Math.min(visLen * 0.08, Math.max(drawW * 0.45, 4));
    let multlr = (b && b.multlr !== undefined) ? Number(b.multlr) : ((b && b.aslr !== undefined) ? Number(b.aslr) : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
    if (!Number.isFinite(multlr) || multlr < 0) multlr = 1;
    let hitmultlr = (b && b.hitmultlr !== undefined && b.hitmultlr !== null && !isNaN(Number(b.hitmultlr))) ? Number(b.hitmultlr) :
                    (vars && vars.hitmultlr !== undefined && vars.hitmultlr !== null && vars.hitmultlr !== '' && !isNaN(Number(vars.hitmultlr)) ? Number(vars.hitmultlr) : multlr);
    if (!Number.isFinite(hitmultlr) || hitmultlr < 0) hitmultlr = multlr;
    const dirX = Math.cos(rad);
    const dirY = Math.sin(rad);
    const lOff = getStretchedLaserOffset(b);
    const hOff = getStretchedLaserHitOffset(b);
    const centerOffset = ((hitLen <= visLen)
        ? (visLen * 0.5 - baseBack)
        : (hitLen * 0.5 - baseBack)) + lOff + hOff;
    return {
        isAspect: true,
        isEllipse: true,
        centerX: b.x + dirX * centerOffset,
        centerY: b.y + dirY * centerOffset,
        rx: bHitR * hitmultlr,
        ry: Math.max(0.5, hitLen * 0.5),
        dirX,
        dirY,
        rad
    };
}

function getTrailWebGLRenderer() {
    if (window._trailGlState !== undefined) return window._trailGlState;
    try {
        const glCanvas = document.createElement('canvas');
        const gl = glCanvas.getContext('webgl', {
            alpha: true,
            premultipliedAlpha: true,
            antialias: true,
            stencil: true,
            preserveDrawingBuffer: true
        });
        if (!gl || typeof gl.createShader !== 'function') {
            window._trailGlState = null;
            return null;
        }
        const vsSrc = `
            attribute vec2 a_pos;
            attribute vec2 a_uv;
            uniform vec2 u_res;
            varying vec2 v_uv;
            void main() {
                vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
                gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
                v_uv = a_uv;
            }
        `;
        const fsSrc = `
            precision mediump float;
            uniform sampler2D u_tex;
            uniform float u_alpha;
            varying vec2 v_uv;
            void main() {
                vec4 tex = texture2D(u_tex, v_uv);
                if (tex.a < 0.45) discard;
                gl_FragColor = tex * u_alpha;
            }
        `;
        const compile = (type, src) => {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                gl.deleteShader(sh);
                return null;
            }
            return sh;
        };
        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) {
            window._trailGlState = null;
            return null;
        }
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            window._trailGlState = null;
            return null;
        }
        gl.useProgram(prog);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        const aPos = gl.getAttribLocation(prog, 'a_pos');
        const aUv = gl.getAttribLocation(prog, 'a_uv');
        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uTex = gl.getUniformLocation(prog, 'u_tex');
        const uAlpha = gl.getUniformLocation(prog, 'u_alpha');
        gl.enableVertexAttribArray(aPos);
        gl.enableVertexAttribArray(aUv);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
        gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);
        gl.uniform1i(uTex, 0);
        gl.uniform1f(uAlpha, 1.0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.STENCIL_TEST);
        gl.clearStencil(0);

        window._trailGlState = {
            canvas: glCanvas,
            gl,
            prog,
            vbo,
            uRes,
            uAlpha,
            textures: new WeakMap(),
            failedTextures: new WeakSet(),
            verts: new Float32Array(8192),
            smoothPts: [],
            batch: {
                active: false,
                isAdd: false,
                stencilId: 0,
                W: 768,
                H: 896,
                minX: Infinity,
                minY: Infinity,
                maxX: -Infinity,
                maxY: -Infinity
            }
        };
        return window._trailGlState;
    } catch (e) {
        window._trailGlState = null;
        return null;
    }
}

function flushTrailWebGLBatch(ctx) {
    const glState = window._trailGlState;
    if (!glState || !glState.batch || !glState.batch.active) return;
    const batch = glState.batch;
    const W = batch.W;
    const H = batch.H;
    const bx = Math.max(0, Math.floor(batch.minX) - 2);
    const by = Math.max(0, Math.floor(batch.minY) - 2);
    const bx2 = Math.min(W, Math.ceil(batch.maxX) + 2);
    const by2 = Math.min(H, Math.ceil(batch.maxY) + 2);
    const bw = bx2 - bx;
    const bh = by2 - by;
    batch.active = false;
    batch.minX = Infinity; batch.minY = Infinity;
    batch.maxX = -Infinity; batch.maxY = -Infinity;
    if (bw <= 0 || bh <= 0) return;

    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = batch.isAdd ? 'lighter' : 'source-over';
    ctx.drawImage(glState.canvas, bx, by, bw, bh, bx, by, bw, bh);
    ctx.restore();
}

function drawTexturedTrail2D(ctx, spine, spineCount, texMeta, multlr, totalLen, texW, texH) {
    const texture = texMeta.texture;
    const widthScale = texMeta.cleanImgKey.toLowerCase().includes('laser') ? 4.0 : 3.0;
    const baseT = ctx.getTransform();

    let cumLen = 0;
    for (let i = 0; i < spineCount; i++) {
        const spStart = spine[i];
        const sStart = cumLen;
        const ax = spStart.p1x, ay = spStart.p1y, ar = spStart.r1;
        let bxPt = spStart.p2x, byPt = spStart.p2y, br = spStart.r2;
        let chunkDist = spStart.dist;

        // 直線かつ太さ変化が小さい区間は長さ上限なしで1枚に結合し、描画負荷と継ぎ目を激減させる
        let isCurved = false;
        while (i + 1 < spineCount) {
            const nextSp = spine[i + 1];
            const dot = spStart.nx * nextSp.nx + spStart.ny * nextSp.ny;
            if (dot > 0.9985 && Math.abs(nextSp.r2 - ar) < 1.2) {
                bxPt = nextSp.p2x;
                byPt = nextSp.p2y;
                br = nextSp.r2;
                chunkDist += nextSp.dist;
                i++;
            } else {
                if (dot <= 0.9985) isCurved = true;
                break;
            }
        }

        const sEnd = sStart + chunkDist;
        cumLen = sEnd;

        const cdx = bxPt - ax;
        const cdy = byPt - ay;
        const cDist = Math.hypot(cdx, cdy);
        if (cDist < 0.1) continue;

        const v1 = sStart / totalLen;
        const v2 = sEnd / totalLen;
        const sy1 = Math.max(0, Math.min(texH - 0.5, v1 * texH));
        const sy2 = Math.max(sy1 + 0.5, Math.min(texH, v2 * texH));
        const sh = sy2 - sy1;

        const rMid = (ar + br) * 0.5;
        const drawW = Math.max(0.5, rMid * widthScale * multlr);
        const padTail = isCurved ? 0.5 : 0;
        const segAngle = Math.atan2(cdy, cdx) - Math.PI / 2;
        const cosA = Math.cos(segAngle);
        const sinA = Math.sin(segAngle);
        ctx.setTransform(
            baseT.a * cosA + baseT.c * sinA,
            baseT.b * cosA + baseT.d * sinA,
            baseT.c * cosA - baseT.a * sinA,
            baseT.d * cosA - baseT.b * sinA,
            baseT.e + baseT.a * ax + baseT.c * ay,
            baseT.f + baseT.b * ax + baseT.d * ay
        );
        ctx.drawImage(texture, 0, sy1, texW, sh, -drawW * 0.5, 0, drawW, cDist + padTail);
    }

    ctx.setTransform(baseT);
    return true;
}


function drawTexturedTrail(ctx, spine, spineCount, texMeta, multlr, isAdd, alpha) {
    const texture = texMeta.texture;
    const texW = texture.naturalWidth || texture.width || 0;
    const texH = texture.naturalHeight || texture.height || 0;
    if (texW <= 0 || texH <= 0) return false;

    let totalLen = 0;
    for (let i = 0; i < spineCount; i++) {
        totalLen += spine[i].dist;
    }
    if (totalLen < 0.5) return true;

    const glState = getTrailWebGLRenderer();
    if (!glState || glState.failedTextures.has(texture)) {
        flushTrailWebGLBatch(ctx);
        return drawTexturedTrail2D(ctx, spine, spineCount, texMeta, multlr, totalLen, texW, texH);
    }

    const gl = glState.gl;
    const glCanvas = glState.canvas;
    const W = (typeof PLAY_WIDTH !== 'undefined' && PLAY_WIDTH > 0) ? PLAY_WIDTH : (ctx.canvas ? ctx.canvas.width : 768);
    const H = (ctx.canvas && ctx.canvas.height > 0) ? ctx.canvas.height : 896;
    if (glCanvas.width !== W || glCanvas.height !== H) {
        flushTrailWebGLBatch(ctx);
        glCanvas.width = W;
        glCanvas.height = H;
        gl.viewport(0, 0, W, H);
    }

    let glTex = glState.textures.get(texture);
    if (!glTex) {
        try {
            glTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, glTex);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
            glState.textures.set(texture, glTex);
        } catch (e) {
            glState.failedTextures.add(texture);
            flushTrailWebGLBatch(ctx);
            return drawTexturedTrail2D(ctx, spine, spineCount, texMeta, multlr, totalLen, texW, texH);
        }
    } else {
        gl.bindTexture(gl.TEXTURE_2D, glTex);
    }

    const isLaserTex = texMeta.cleanImgKey.toLowerCase().includes('laser');
    const uMin = isLaserTex ? 0.235 : 0.0;
    const uMax = isLaserTex ? 0.765 : 1.0;
    const halfScale = (isLaserTex ? 1.1 : 1.5) * multlr;

    // 曲線区間はベジェ補間で滑らかに細分化し、ポリゴン感（ギザギザ）を除去
    const pts = glState.smoothPts;
    let ptCount = 0;
    function pushPt(x, y, r, v, isBreak) {
        let p = pts[ptCount];
        if (!p) {
            p = { x: 0, y: 0, r: 0, v: 0, brk: false };
            pts[ptCount] = p;
        }
        p.x = x; p.y = y; p.r = r; p.v = v; p.brk = !!isBreak;
        ptCount++;
    }

    const sp0 = spine[0];
    pushPt(sp0.p1x, sp0.p1y, sp0.r1, 0, false);

    let cumLen = 0;
    for (let i = 1; i < spineCount; i++) {
        const prev = spine[i - 1];
        const curr = spine[i];
        cumLen += prev.dist;
        const v = cumLen / totalLen;

        if (Math.hypot(prev.p2x - curr.p1x, prev.p2y - curr.p1y) > 0.5) {
            pushPt(prev.p2x, prev.p2y, prev.r2, v, false);
            pushPt(curr.p1x, curr.p1y, curr.r1, v, true);
            continue;
        }

        const dot = prev.nx * curr.nx + prev.ny * curr.ny;
        const rMid = (prev.r2 + curr.r1) * 0.5;
        if (dot > 0.35 && dot < 0.996) {
            // 滑らかなカーブ：前後の中点を2次ベジェ補間してエッジを滑らかにする
            const m0x = (prev.p1x + prev.p2x) * 0.5;
            const m0y = (prev.p1y + prev.p2y) * 0.5;
            const m1x = (curr.p1x + curr.p2x) * 0.5;
            const m1y = (curr.p1y + curr.p2y) * 0.5;
            const r0 = (prev.r1 + rMid) * 0.5;
            const r1 = (rMid + curr.r2) * 0.5;
            const v0 = Math.max(0, (cumLen - prev.dist * 0.5) / totalLen);
            const v1 = Math.min(1, (cumLen + curr.dist * 0.5) / totalLen);
            const sub = dot < 0.88 ? 4 : 2;
            for (let s = 1; s <= sub; s++) {
                const t = s / (sub + 1);
                const omt = 1 - t;
                const bx = omt * omt * m0x + 2 * omt * t * curr.p1x + t * t * m1x;
                const by = omt * omt * m0y + 2 * omt * t * curr.p1y + t * t * m1y;
                const br = omt * omt * r0 + 2 * omt * t * rMid + t * t * r1;
                const bv = omt * omt * v0 + 2 * omt * t * v + t * t * v1;
                pushPt(bx, by, br, bv, false);
            }
        } else {
            pushPt(curr.p1x, curr.p1y, rMid, v, false);
        }
    }

    const spLast = spine[spineCount - 1];
    pushPt(spLast.p2x, spLast.p2y, spLast.r2, 1, false);
    if (ptCount < 2) return true;

    // TRIANGLE_STRIP 頂点 (x, y, u, v) × 4 floats を構築
    const maxVerts = ptCount * 10;
    if (glState.verts.length < maxVerts * 4) {
        glState.verts = new Float32Array(maxVerts * 4 * 2);
    }
    const verts = glState.verts;
    let vCount = 0;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    function pushPair(px, py, nx, ny, hw, v) {
        const lx = px + nx * hw;
        const ly = py + ny * hw;
        const rx = px - nx * hw;
        const ry = py - ny * hw;
        const idx = vCount * 4;
        verts[idx] = lx;     verts[idx + 1] = ly; verts[idx + 2] = uMin; verts[idx + 3] = v;
        verts[idx + 4] = rx; verts[idx + 5] = ry; verts[idx + 6] = uMax; verts[idx + 7] = v;
        vCount += 2;
        if (lx < minX) minX = lx; if (lx > maxX) maxX = lx;
        if (rx < minX) minX = rx; if (rx > maxX) maxX = rx;
        if (ly < minY) minY = ly; if (ly > maxY) maxY = ly;
        if (ry < minY) minY = ry; if (ry > maxY) maxY = ry;
    }

    function segNormal(a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 1e-4) return null;
        return { nx: -dy / d, ny: dx / d };
    }

    let firstN = segNormal(pts[0], pts[1]) || { nx: sp0.nx, ny: sp0.ny };
    pushPair(pts[0].x, pts[0].y, firstN.nx, firstN.ny, pts[0].r * halfScale, pts[0].v);

    for (let i = 1; i < ptCount - 1; i++) {
        const pPrev = pts[i - 1];
        const pCurr = pts[i];
        const pNext = pts[i + 1];

        if (pCurr.brk) {
            const nIn = segNormal(pts[Math.max(0, i - 2)], pPrev) || firstN;
            const nOut = segNormal(pCurr, pNext) || nIn;
            pushPair(pPrev.x, pPrev.y, nIn.nx, nIn.ny, pPrev.r * halfScale, pPrev.v);
            pushPair(pPrev.x, pPrev.y, nIn.nx, nIn.ny, 0, pPrev.v);
            pushPair(pCurr.x, pCurr.y, nOut.nx, nOut.ny, 0, pCurr.v);
            pushPair(pCurr.x, pCurr.y, nOut.nx, nOut.ny, pCurr.r * halfScale, pCurr.v);
            continue;
        }

        const nIn = segNormal(pPrev, pCurr);
        const nOut = segNormal(pCurr, pNext);
        if (!nIn || !nOut) continue;

        const dot = nIn.nx * nOut.nx + nIn.ny * nOut.ny;
        const hw = pCurr.r * halfScale;
        if (dot > 0.35) {
            const mx = nIn.nx + nOut.nx;
            const my = nIn.ny + nOut.ny;
            const mLen = Math.hypot(mx, my) || 1;
            const nx = mx / mLen;
            const ny = my / mLen;
            const miter = Math.min(1.4, 1.0 / Math.max(0.7, nIn.nx * nx + nIn.ny * ny));
            pushPair(pCurr.x, pCurr.y, nx, ny, hw * miter, pCurr.v);
        } else {
            // 急角度の折り返しは丸みファンで繋ぐ（ステンシルで自己重なりを防止）
            let angIn = Math.atan2(nIn.ny, nIn.nx);
            let angOut = Math.atan2(nOut.ny, nOut.nx);
            let diff = angOut - angIn;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const steps = 6;
            for (let s = 0; s <= steps; s++) {
                const a = angIn + diff * (s / steps);
                pushPair(pCurr.x, pCurr.y, Math.cos(a), Math.sin(a), hw, pCurr.v);
            }
        }
    }

    const lastN = segNormal(pts[ptCount - 2], pts[ptCount - 1]) || { nx: spLast.nx, ny: spLast.ny };
    pushPair(pts[ptCount - 1].x, pts[ptCount - 1].y, lastN.nx, lastN.ny, pts[ptCount - 1].r * halfScale, pts[ptCount - 1].v);

    if (vCount < 4 || maxX < 0 || maxY < 0 || minX > W || minY > H) return true;

    const batch = glState.batch;
    const wantAdd = !!isAdd;
    if (batch.active && batch.isAdd !== wantAdd) {
        flushTrailWebGLBatch(ctx);
    }
    if (!batch.active) {
        gl.stencilMask(0xFF);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        gl.blendFunc(gl.ONE, wantAdd ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        batch.active = true;
        batch.isAdd = wantAdd;
        batch.stencilId = 0;
        batch.W = W;
        batch.H = H;
        batch.minX = minX; batch.minY = minY;
        batch.maxX = maxX; batch.maxY = maxY;
    } else {
        if (minX < batch.minX) batch.minX = minX;
        if (minY < batch.minY) batch.minY = minY;
        if (maxX > batch.maxX) batch.maxX = maxX;
        if (maxY > batch.maxY) batch.maxY = maxY;
    }

    batch.stencilId++;
    if (batch.stencilId > 254) {
        gl.stencilMask(0xFF);
        gl.clear(gl.STENCIL_BUFFER_BIT);
        batch.stencilId = 1;
    }
    gl.stencilFunc(gl.NOTEQUAL, batch.stencilId, 0xFF);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);

    const drawAlpha = (alpha !== undefined && !isNaN(alpha)) ? Math.max(0, Math.min(1, alpha)) : 1.0;
    gl.uniform2f(glState.uRes, W, H);
    gl.uniform1f(glState.uAlpha, drawAlpha);
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, vCount * 4), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, vCount);
    return true;
}

function computeTrailHitNodes(b) {
    const history = b.trailHistory || [];
    const n = history.length;
    if (n === 0) return { count: 0, nodes: null, isLaserTex: false, hitR: 0, grazeR: 0 };

    if (!window._trailHitNodes) window._trailHitNodes = [];
    const nodes = window._trailHitNodes;

    const vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
    const baseR = b.radius || 8;
    const gT = (b.growTime !== undefined) ? Number(b.growTime) : 0.2;
    const kT = (b.keepTime !== undefined) ? Number(b.keepTime) : 0.3;
    const sT = (b.shrinkTime !== undefined) ? Number(b.shrinkTime) : 0.5;

    let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
    if (isNaN(multlr) || multlr < 0) multlr = 1;
    let hitmultlr = (b.hitmultlr !== undefined && b.hitmultlr !== null && !isNaN(Number(b.hitmultlr))) ? Number(b.hitmultlr) :
                    (vars && vars.hitmultlr !== undefined && vars.hitmultlr !== null && vars.hitmultlr !== '' && !isNaN(Number(vars.hitmultlr)) ? Number(vars.hitmultlr) : multlr);
    if (isNaN(hitmultlr) || hitmultlr < 0) hitmultlr = multlr;

    const texMeta = resolveBulletTextureMeta(b, vars);
    const isLaserTex = !!(texMeta && texMeta.cleanImgKey.toLowerCase().includes('laser'));

    const rawHit = (b.hitRadius !== undefined && b.hitRadius !== '' && b.hitRadius !== null) ? Number(b.hitRadius) : NaN;
    const hitBase = !isNaN(rawHit) ? rawHit : (baseR * (isLaserTex ? 0.48 : 0.60));
    const hitR = isLaserTex ? (hitBase * hitmultlr) : hitBase;
    const grazeR = isLaserTex ? (baseR * Math.max(1, multlr)) : baseR;

    for (let k = 0; k < n; k++) {
        const age = history[k].age;
        let env = 0;
        if (gT > 0 && age < gT) {
            env = Math.sin((age / gT) * Math.PI / 2);
        } else if (age < gT + kT) {
            env = 1;
        } else if (sT > 0 && age < gT + kT + sT) {
            env = Math.cos(((age - (gT + kT)) / sT) * Math.PI / 2);
        }
        let nd = nodes[k];
        if (!nd) {
            nd = { env: 0, s: 0, rHit: 0, rGraze: 0 };
            nodes[k] = nd;
        }
        nd.env = env;
        nd.s = 0;
        nd.rHit = hitR * env;
        nd.rGraze = grazeR * env;
    }

    if (isLaserTex && n > 1) {
        let totalLen = 0;
        for (let k = 0; k < n - 1; k++) {
            const e1 = nodes[k].env;
            const e2 = nodes[k + 1].env;
            if (baseR * e1 <= 0.05 && baseR * e2 <= 0.05) {
                nodes[k + 1].s = totalLen;
                continue;
            }
            const dist = Math.hypot(history[k + 1].x - history[k].x, history[k + 1].y - history[k].y);
            if (dist >= 0.01) totalLen += dist;
            nodes[k + 1].s = totalLen;
        }
        if (totalLen < 0.5) {
            for (let k = 0; k < n; k++) {
                nodes[k].rHit = 0;
                nodes[k].rGraze = 0;
            }
        } else {
            for (let k = 0; k < n; k++) {
                const v = nodes[k].s / totalLen;
                let lenFactor = 1.0;
                if (v <= 0.14 || v >= 0.85) {
                    lenFactor = 0;
                } else if (v < 0.28) {
                    lenFactor = Math.sin(((v - 0.14) / 0.14) * (Math.PI / 2));
                } else if (v > 0.72) {
                    lenFactor = Math.cos(((v - 0.72) / 0.13) * (Math.PI / 2));
                }
                const gFactor = (v <= 0.08 || v >= 0.92) ? 0 : 1.0;
                nodes[k].rHit *= lenFactor;
                nodes[k].rGraze *= gFactor;
            }
        }
    }

    return { count: n, nodes, isLaserTex, hitR, grazeR };
}

function drawPlayerShotAsBulletImage(ctx, b, shotKey, drawRadius, multf, multlr, vars) {
    let angle;
    if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
        let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
        if (b.bulletState && b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
        angle = spriteAngleRad + Math.PI / 2;
    } else {
        angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(angle);
    if (multf !== 1 || multlr !== 1) {
        ctx.scale(multlr, multf);
    }

    const r = Math.max(4, drawRadius);
    if (shotKey === 'haniwa' || shotKey === 'idol' || shotKey === 'doguu') {
        const sz = r * 2;
        const hImg = window.haniwaImg;
        if (hImg && hImg.complete && hImg.naturalWidth > 0) {
            const aspect = hImg.naturalWidth / (hImg.naturalHeight || hImg.naturalWidth);
            const drawW = aspect >= 1 ? sz : sz * aspect;
            const drawH = aspect >= 1 ? sz / aspect : sz;
            ctx.drawImage(hImg, -drawW / 2, -drawH / 2, drawW, drawH);
        } else {
            ctx.fillStyle = '#d99b66';
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = Math.max(1.2, sz * 0.03);
            ctx.beginPath();
            ctx.ellipse(0, -sz * 0.14, sz * 0.24, sz * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillRect(-sz * 0.18, sz * 0.04, sz * 0.36, sz * 0.32);
            ctx.strokeRect(-sz * 0.18, sz * 0.04, sz * 0.36, sz * 0.32);
            ctx.fillStyle = '#3b2412';
            const eyeR = Math.max(1.5, sz * 0.055);
            ctx.beginPath();
            ctx.arc(-sz * 0.08, -sz * 0.17, eyeR, 0, Math.PI * 2);
            ctx.arc(sz * 0.08, -sz * 0.17, eyeR, 0, Math.PI * 2);
            ctx.arc(0, -sz * 0.07, eyeR * 1.2, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (shotKey === 'player_normal') {
        const w = r * 1.1;
        const h = r * 2.4;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = '#88ddff';
        ctx.lineWidth = Math.max(1.2, r * 0.15);
        ctx.strokeRect(-w / 2, -h / 2, w, h);
    } else if (shotKey === 'player_missile') {
        const sc = r / 9;
        ctx.scale(sc, sc);
        const flameLen = 7 + Math.random() * 5;
        ctx.fillStyle = '#ffaa33';
        ctx.beginPath();
        ctx.moveTo(-3.5, 7); ctx.lineTo(0, 8 + flameLen); ctx.lineTo(3.5, 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.moveTo(-1.8, 7); ctx.lineTo(0, 7 + flameLen * 0.65); ctx.lineTo(1.8, 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff6622';
        ctx.beginPath();
        ctx.moveTo(-3, 2); ctx.lineTo(-7, 8); ctx.lineTo(-3, 7);
        ctx.moveTo(3, 2); ctx.lineTo(7, 8); ctx.lineTo(3, 7);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-3, -4, 6, 11);
        ctx.fillStyle = '#ff4411';
        ctx.beginPath();
        ctx.moveTo(-3, -4); ctx.lineTo(0, -11); ctx.lineTo(3, -4); ctx.closePath(); ctx.fill();
    } else if (shotKey === 'player_slash') {
        ctx.fillStyle = 'rgba(30, 200, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(-r * 1.2, r * 0.55);
        ctx.quadraticCurveTo(0, -r * 1.15, r * 1.2, r * 0.35);
        ctx.quadraticCurveTo(0, -r * 0.35, -r * 1.2, r * 0.55);
        ctx.fill();
        ctx.fillStyle = '#66eeff';
        ctx.beginPath();
        ctx.moveTo(-r * 1.1, r * 0.48);
        ctx.quadraticCurveTo(0, -r * 0.98, r * 1.1, r * 0.3);
        ctx.quadraticCurveTo(0, -r * 0.42, -r * 1.1, r * 0.48);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, r * 0.38);
        ctx.quadraticCurveTo(0, -r * 0.85, r * 0.95, r * 0.24);
        ctx.quadraticCurveTo(0, -r * 0.52, -r * 0.95, r * 0.38);
        ctx.fill();
    } else if (shotKey === 'player_snake') {
        ctx.fillStyle = 'rgba(34, 255, 102, 0.38)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, 0);
        ctx.quadraticCurveTo(0, r * 2.2, r * 0.72, 0);
        ctx.arc(0, 0, r * 0.72, 0, Math.PI, true);
        ctx.fill();
        ctx.fillStyle = '#22ff66';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
    } else if (shotKey === 'player_knife') {
        const sc = r / 7;
        ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(216, 180, 254, 0.42)';
        ctx.beginPath();
        ctx.moveTo(0, -14); ctx.lineTo(4.2, 2); ctx.lineTo(0, 10); ctx.lineTo(-4.2, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -12); ctx.lineTo(2.6, 2); ctx.lineTo(0, 6); ctx.lineTo(-2.6, 2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 8); ctx.stroke();
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-3, 4, 6, 2);
    } else if (shotKey === 'player_wave') {
        const pulse = 1 + Math.sin(performance.now() * 0.028 + b.x * 0.1) * 0.1;
        const wr = r * 0.88 * pulse;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
        ctx.beginPath();
        ctx.arc(0, 0, wr * 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = Math.max(1.5, wr * 0.22);
        ctx.beginPath();
        ctx.arc(0, 1, wr * 1.15, -Math.PI * 0.82, -Math.PI * 0.18, false);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, wr * 0.52, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

window._pendingLayerBullets = [];
window.requestBulletLayerChange = function(b, action) {
    if (!b) return;
    b._layer = action; // 'front' または 'back'
    window._pendingLayerBullets.push({ bullet: b, action: action });
};

function applyPendingBulletLayerChanges() {
    if (!window._pendingLayerBullets || window._pendingLayerBullets.length === 0) return;
    if (typeof bullets === 'undefined' || !Array.isArray(bullets)) return;
    for (let k = 0; k < window._pendingLayerBullets.length; k++) {
        const item = window._pendingLayerBullets[k];
        const b = item.bullet;
        if (!b || b._dead || b.isDestroyed) continue;
        const idx = bullets.indexOf(b);
        if (idx === -1) continue;
        bullets.splice(idx, 1);
        if (item.action === 'front') {
            bullets.push(b);
        } else if (item.action === 'back') {
            bullets.unshift(b);
        }
    }
    window._pendingLayerBullets.length = 0;
}
window.applyPendingBulletLayerChanges = applyPendingBulletLayerChanges;

function applyAbilityEffect(cardId, owner) {
            let user = owner === 'PLAYER' ? player : cpu;
            let target = owner === 'PLAYER' ? cpu : player;

            let cardData = defaultCards.ability.find(c => c.id === cardId);
            if (!cardData) return;

            if (!user.usedAbilities) user.usedAbilities = [];
            user.usedAbilities.push(cardId);

            let effectMsg = "";
            let color = "#ffcc00";

            switch (cardId) {
                case 'ab1': // 【急】霊力充填
                    user.bombs = Math.min(user.maxBombs, user.bombs + 1);
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【霊力充填】：ボムが1つ回復！`;
                    break;
                case 'ab2': // 【急】生命息吹
                    let heal = 200;
                    user.hp = Math.min(user.maxHp || 1000, user.hp + heal);
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【生命息吹】：HPが${heal}回復！`;
                    color = "#aaffaa";
                    break;
                case 'ab3': // 【急】精神統一
                    user.ab3Shield = true;
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【精神統一】：被弾半減結界を展開！`;
                    color = "#aae0ff";
                    break;
                case 'ab4': // 【急】波状爆撃
                    let dmg = 60;
                    target.hp = Math.max(0, target.hp - dmg);
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【波状爆撃】：相手に${dmg}の直接打撃！`;
                    color = "#ff8888";
                    checkDeath(); // 撃破判定
                    break;
                case 'ab5': // 【急】瞬間結界
                    user.isInvincible = true;
                    user.invincibleTimer = 1.5;
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【瞬間結界】：1.5秒間の完全無敵！`;
                    color = "#ffffff";
                    break;
                case 'ab6': // 【急】霊力還元
                    user.grazeCount = (user.grazeCount || 0) + 150;
                    user.hp = Math.min(1000, user.hp + 50);
                    effectMsg = `${owner === 'PLAYER' ? 'あなた' : '相手'}の【霊力還元】：グレイズ+150 ＆ HP+50！`;
                    color = "#ffffcc";
                    break;
            }

            // バトルエフェクトのフワッとした発動表示
            addBattleEffect(effectMsg, color);
        }

        function isCustomActiveCardId(cardId) {
            if (!cardId || String(cardId).startsWith('ab')) return false;
            const card = defaultCards.active.find(c => c.id === cardId);
            return !!(card && card.isCustom);
        }

        function filterCustomCompatibleCastIds(cardIds) {
            const ids = (cardIds || []).filter(Boolean);
            const hasCustom = ids.some(id => isCustomActiveCardId(id));
            if (!hasCustom) return ids;
            return ids.filter(id => String(id).startsWith('ab') || isCustomActiveCardId(id));
        }

        function castSelectedSpells() {
            if (selectedPlayerCards.length === 0) return;
            // インデックスが大きい方から順に取り除いてバグを防ぐ
            selectedPlayerCards.sort((a, b) => b - a);
            const selectedEntries = selectedPlayerCards.map(i => ({ index: i, id: player.hand[i] })).filter(e => e.id);
            let cardIds = filterCustomCompatibleCastIds(selectedEntries.map(e => e.id));
            selectedEntries
                .filter(e => cardIds.includes(e.id))
                .sort((a, b) => b.index - a.index)
                .forEach(e => player.hand.splice(e.index, 1));
            selectedPlayerCards = [];

            

            let abilityIds = cardIds.filter(id => id && id.startsWith('ab'));
            let activeIds = cardIds.filter(id => id && !id.startsWith('ab'));

            if (abilityIds.length > 0) {
                // アビリティの効果を即時適用
                abilityIds.forEach(id => {
                    applyAbilityEffect(id, 'PLAYER');
                });
            }

            // 減った手札枠をアビリティカードで即座に補充
            fillHandAbilities('PLAYER');
            renderHand();

            if (activeIds.length > 0) {
                startActionPhase(activeIds);
            } else {
                // アビリティのみの場合は即座に精算フェーズ（タイマーを極小の0.8秒にしてテンポ良く）に移行し、相手にターンを渡す
                changePhase('RESOLUTION', 'PLAYER');
                resolutionTimer = 0.8;
            }
        }

        function selectPlayerCard(idx) {
            let neededCount = turnCount >= 7 ? 2 : 1;
            neededCount = Math.min(neededCount, player.hand.length);
            const cardId = player.hand[idx];
            const isAbility = cardId && String(cardId).startsWith('ab');
            const isCustom = isCustomActiveCardId(cardId);
            let alreadyIdx = selectedPlayerCards.indexOf(idx);
            if (alreadyIdx !== -1) {
                // 選択解除
                selectedPlayerCards.splice(alreadyIdx, 1);
            } else {
                if (isCustom) {
                    selectedPlayerCards = selectedPlayerCards.filter(i => {
                        const id = player.hand[i];
                        return id && String(id).startsWith('ab');
                    });
                } else if (!isAbility) {
                    selectedPlayerCards = selectedPlayerCards.filter(i => !isCustomActiveCardId(player.hand[i]));
                }
                // 選択追加（Wave 7以降は最大2枚、それ以外は最大1枚）
                if (selectedPlayerCards.length < neededCount) {
                    selectedPlayerCards.push(idx);
                } else if (neededCount === 1) {
                    // 1枚制限の時に別のカードを選んだら、自動で前回の選択を上書きトグルする親切設計
                    selectedPlayerCards = [idx];
                }
            }
            renderHand();
        }

        function renderHand() {
            // 古い決定ボタンがあれば確実に削除
            const oldBtn = document.querySelector('.cast-btn');
            if (oldBtn) oldBtn.remove();

            handContainer.innerHTML = '';

            // 6ターンごとの一括カードリセットにするため、ここでの自動即時リロードは行いません。
            if (player.hand.length === 0) {
                const msg = document.createElement('div');
                msg.textContent = "手札がありません！次のリロード（6ターンごと）を待つか、ボムを使用してください。";
                msg.style.color = "#ff5555"; msg.style.marginBottom = "10px"; msg.style.fontSize = "13px";
                handContainer.appendChild(msg);
            }

            // カード要素を配置するコンテナ
            const cardsWrapper = document.createElement('div');
            cardsWrapper.style.display = 'flex';
            cardsWrapper.style.justifyContent = 'center';
            cardsWrapper.style.gap = '10px';
            cardsWrapper.style.flexWrap = 'wrap';

            // focusedCardIndex の調整（手札が減った場合のバグ防止）
            if (focusedCardIndex >= player.hand.length) {
                focusedCardIndex = Math.max(0, player.hand.length - 1);
            }

            player.hand.forEach((cardId, idx) => {
                const cardData = defaultCards.active.find(c => c.id === cardId) || defaultCards.ability.find(c => c.id === cardId);
                if (!cardData) return;

                const cardEl = document.createElement('div');
                const isSelected = selectedPlayerCards.includes(idx);
                const isFocused = (idx === focusedCardIndex);

                let classes = ['hand-card'];
                if (isSelected) classes.push('selected-card');
                if (isFocused) classes.push('focused-card');
                cardEl.className = classes.join(' ');

                let isAbility = cardId.startsWith('ab');
                if (isAbility) {
                    cardEl.style.border = '2px solid #ffcc00';
                    cardEl.style.boxShadow = isSelected ? '0 0 15px rgba(255,204,0,0.9)' : '0 0 8px rgba(255,204,0,0.5)';
                    cardEl.style.background = 'linear-gradient(135deg, #2a2200 0%, #110e00 100%)';
                }

                // キー名
                let shortcutKey = idx + 1;
                if (idx === 0 && keyConfig.card1 !== '1') shortcutKey = keyConfig.card1;
                if (idx === 1 && keyConfig.card2 !== '2') shortcutKey = keyConfig.card2;
                if (idx === 2 && keyConfig.card3 !== '3') shortcutKey = keyConfig.card3;
                if (idx === 3 && keyConfig.card4 !== '4') shortcutKey = keyConfig.card4;
                if (idx === 4 && keyConfig.card5 !== '5') shortcutKey = keyConfig.card5;
                if (idx === 5 && keyConfig.card6 !== '6') shortcutKey = keyConfig.card6;
                if (shortcutKey === ' ') shortcutKey = 'Space';

                if (isAbility) {
                    let descText = cardData.desc ? cardData.desc.replace('【即時アビリティ】', '') : '';
                    cardEl.innerHTML = `
                        <div class="card-shortcut" style="background:#ffcc00; color:#000;">${shortcutKey}</div>
                        <div class="card-name" style="color:#ffcc00; font-size:12px; margin-top:4px;">${cardData.name.replace('【急】', '')}</div>
                        <div class="card-desc" style="font-size:8.5px; color:#ffdd88; line-height:1.25; padding:4px 2px; text-align:center; flex-grow:1; display:flex; align-items:center; justify-content:center; word-break:break-all;">${descText}</div>
                        <div class="card-stats" style="font-size:9px; color:#ffcc00; border-top:1px solid rgba(255,204,0,0.2); padding-top:4px;">即時アビリティ</div>
                    `;
                } else {
                    let descText = cardData.desc ? cardData.desc.replace('【移植スペル】', '').replace('【靈刻門】', '').replace('【新スペル】', '').replace('【博麗霊夢】', '').replace('【霧雨魔理沙】', '').replace('【レミリア】', '') : '';
                    cardEl.innerHTML = `
                        <div class="card-shortcut">${shortcutKey}</div>
                        <div class="card-name" style="font-size:12px; margin-top:4px;">${cardData.name.replace('【A】', '')}</div>
                        <div class="card-desc" style="font-size:8.5px; color:#ccc; line-height:1.25; padding:4px 2px; text-align:center; flex-grow:1; display:flex; align-items:center; justify-content:center; word-break:break-all;">${descText}</div>
                        <div class="card-stats" style="font-size:9px; padding-top:4px;">時間 ${cardData.duration}s<br>間隔 ${cardData.interval}s</div>
                    `;
                }

                cardEl.onclick = () => {
                    focusedCardIndex = idx;
                    selectPlayerCard(idx);
                };

                cardsWrapper.appendChild(cardEl);
            });
            handContainer.appendChild(cardsWrapper);

            // 選択要件（T7以上なら2枚、それ以外なら1枚）を満たしているときのみ、決定ボタンを phaseMessage にふわっと表示
            let neededCount = turnCount >= 7 ? 2 : 1;
            neededCount = Math.min(neededCount, player.hand.length);
            if (selectedPlayerCards.length === neededCount) {
                const btnEl = document.createElement('button');
                btnEl.className = 'cast-btn';

                let castKeyName = keyConfig.castSpell === ' ' ? 'Space' : keyConfig.castSpell;
                btnEl.innerHTML = `弾幕展開！ <span style="font-size:11px;color:#88ffdd;">[${castKeyName} / Enter / GP(Y)]</span>`;
                btnEl.onclick = () => {
                    castSelectedSpells();
                };
                const phaseMessage = document.getElementById('phaseMessage');
                if (phaseMessage) {
                    phaseMessage.appendChild(btnEl);
                }
            }
        }

        function startActionPhase(cardIds) {
            let ids = filterCustomCompatibleCastIds(Array.isArray(cardIds) ? cardIds : [cardIds]);
            let attacker = turnOwner === 'PLAYER' ? player : cpu;
            let target = turnOwner === 'PLAYER' ? cpu : player;
            let selectedCards = ids.map(id => {
                let found = defaultCards.active.find(c => c.id === id);
                if (found) {
                    let copy = { ...found, spawnTimer: found.interval };
                    return copy;
                }
                return null;
            }).filter(Boolean);

            if (selectedCards.length === 0) return;
            if (selectedCards.some(c => c.isCustom)) {
                setCustomOwnerPosition(turnOwner, 'center', 0);
                attacker = turnOwner === 'PLAYER' ? player : cpu;
                target = turnOwner === 'PLAYER' ? cpu : player;
            }

            selectedCards.forEach(copy => {
                if (copy.isCustom) {
                    copy.emitterState = initEmitterState(copy.emitterScript, attacker, target, copy.x_offset || 0, copy.y_offset || 0, copy.id);
                    copy.emitterState.bulletScript = copy.bulletScript || [];
                    copy.emitterState.magicCircleScript = copy.magicCircleScript || [];
                }
            });

            activeCards = selectedCards;
            if (activeCards.length === 0) return;
            if (typeof checkBulletTouchRequirement === 'function') {
                checkBulletTouchRequirement();
            }
            actionTimer = Math.max(...activeCards.map(c => c.duration));
            window.currentCardSecond = 0;
            window.currentCardFrame = 0;
            if (typeof resetCardSharedVars === 'function') resetCardSharedVars();
            normalShotTimer = 0;
            changePhase('ACTION', turnOwner);
        }

        // 弾幕パターンジェネレータ (靈刻門から3つのスペルを追加インポート)
        const CardLogic = {
            'starbow': (attacker, target) => {
                // 星弓「スターボウ」
                let dx = target.x - attacker.x;
                let dy = target.y - attacker.y;
                let aimBase = Math.atan2(dy, dx);

                // ターン開始時に回転角度をリセットし、毎発0.42ラジアンずつスピン加速（通常比3倍速）
                if (actionTimer > 14.8) {
                    attacker.starbowAngle = 0;
                }
                attacker.starbowAngle = (attacker.starbowAngle || 0) + 0.42;

                let aim = aimBase + attacker.starbowAngle;
                let speed = 230;
                let res = [];
                let ways = 8;
                let bCurve = 1.85; // 3x accelerated curve rate (originally 0.95)
                for (let i = 0; i < ways; i++) {
                    let angle = aim + (Math.PI * 2 / ways) * i;
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        radius: 8.5,
                        team: attacker.team,
                        color: 'hsl(' + ((i * 72 + (attacker.timer || 0) * 100) % 360) + ', 100%, 65%)', // beautiful rainbow arrow!
                        curve: bCurve,
                        trailTimer: 0,
                        lifeTimer: 0,
                        update: (b, dt) => {
                            b.lifeTimer += dt;
                            // 1. Curve logic (accelerated 3x decay to match curve speed)
                            if (b.curve > 0) {
                                b.curve -= 1.05 * dt;
                                if (b.curve < 0) b.curve = 0;
                            }
                            let currentAngle = Math.atan2(b.vy, b.vx);
                            let newAngle = currentAngle + b.curve * dt;
                            let speedVal = Math.hypot(b.vx, b.vy);
                            b.vx = Math.cos(newAngle) * speedVal;
                            b.vy = Math.sin(newAngle) * speedVal;

                            // Trail spawn removed for performance
                        }
                    });
                }
                return res;
            },
            'hellcurve': (attacker, target) => {
                // 獄符「ヘルカーブ」
                let dx = target.x - attacker.x;
                let dy = target.y - attacker.y;
                let aim = Math.atan2(dy, dx);
                let speed = 230;
                let res = [];
                let ways = 4;
                let baseCurve = 0.55;

                let actionCount = attacker.actionCount || 0;
                let offset = actionCount * 0.18;

                for (let i = 0; i < ways; i++) {
                    let angleRight = aim + (Math.PI * 2 / ways) * i + offset;
                    let angleLeft = aim - (Math.PI * 2 / ways) * i - offset;

                    // Red bullet curving right (clockwise)
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(angleRight) * speed,
                        vy: Math.sin(angleRight) * speed,
                        radius: 7.5,
                        team: attacker.team,
                        color: '#ff3333',
                        curve: baseCurve,
                        update: (b, dt) => {
                            let currentAngle = Math.atan2(b.vy, b.vx);
                            let newAngle = currentAngle + b.curve * dt;
                            let speedVal = Math.hypot(b.vx, b.vy);
                            b.vx = Math.cos(newAngle) * speedVal;
                            b.vy = Math.sin(newAngle) * speedVal;
                        }
                    });

                    // Yellow bullet curving left (counter-clockwise)
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(angleLeft) * speed,
                        vy: Math.sin(angleLeft) * speed,
                        radius: 7.5,
                        team: attacker.team,
                        color: '#ffdd33',
                        curve: -baseCurve,
                        update: (b, dt) => {
                            let currentAngle = Math.atan2(b.vy, b.vx);
                            let newAngle = currentAngle + b.curve * dt;
                            let speedVal = Math.hypot(b.vx, b.vy);
                            b.vx = Math.cos(newAngle) * speedVal;
                            b.vy = Math.sin(newAngle) * speedVal;
                        }
                    });
                }
                attacker.actionCount = (actionCount + 1) % 100;
                return res;
            },
            '3way': (attacker, target) => {
                let dx = target.x - attacker.x;
                let dy = target.y - attacker.y;
                let baseAngle = Math.atan2(dy, dx);
                let speed = 380; let res = [];
                for (let i = -1; i <= 1; i++) {
                    let angle = baseAngle + i * 0.15;
                    res.push({ x: attacker.x, y: attacker.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 8.5, team: attacker.team });
                }
                return res;
            },
            'place': (attacker, target) => {
                let dir = attacker.team === 'CPU' ? 1 : -1;
                let res = [];
                for (let i = 0; i < 3; i++) {
                    res.push({
                        x: Math.max(15, Math.min(PLAY_WIDTH - 15, attacker.x + (Math.random() - 0.5) * 300)),
                        y: attacker.y + dir * (40 + Math.random() * 100),
                        vx: (Math.random() - 0.5) * 15,
                        vy: dir * 25, // 最初は極めてゆっくり浮遊
                        radius: 35,
                        hitRadius: 16,
                        team: attacker.team,
                        color: 'rgba(150, 50, 255, 0.3)',
                        isSweeper: true,
                        lifeTimer: 0,
                        update: (b, dt) => {
                            b.lifeTimer += dt;
                            // 0.5秒経過したあたりから、徐々に加速を開始する
                            if (b.lifeTimer >= 0.5) {
                                let accel = 320; // 毎秒320px/sの加速
                                b.vy += dir * accel * dt;
                                b.vx += (b.vx >= 0 ? 1 : -1) * 20 * dt;
                            }
                        }
                    });
                }
                return res;
            },
            'dense': (attacker, target) => {
                let dir = attacker.team === 'CPU' ? 1 : -1;
                let baseAngle = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
                let speed = 270;
                let res = [];
                for (let i = -2; i <= 2; i++) {
                    let angle = baseAngle + i * 0.15;
                    res.push({ x: attacker.x, y: attacker.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 6, team: attacker.team });
                }
                return res;
            },
            'evolution': (attacker, target) => {
                // 進符「エボリューション・ブラスト」の移植・カスタム版
                // 直進する親弾を放ち、親弾が一定時間ごとに左右に子弾を分裂させる
                let dir = attacker.team === 'CPU' ? 1 : -1;
                let speed = 220;
                let pAngle = dir === 1 ? Math.PI / 2 : -Math.PI / 2;

                // 親弾の生成
                let parentBullet = {
                    x: attacker.x,
                    y: attacker.y,
                    vx: Math.cos(pAngle) * speed,
                    vy: Math.sin(pAngle) * speed,
                    radius: 12,
                    team: attacker.team,
                    color: '#ffcc00', // 親弾は金色
                    customDmg: 30,
                    splitTimer: 0,
                    update: (b, dt) => {
                        b.splitTimer += dt;
                        if (b.splitTimer >= 0.22) {
                            b.splitTimer = 0;
                            // 左右へ子弾を分裂
                            let leftAngle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                            let rightAngle = Math.atan2(b.vy, b.vx) - Math.PI / 2;
                            let childSpeed = 160;
                            bullets.push(
                                { x: b.x, y: b.y, vx: Math.cos(leftAngle) * childSpeed, vy: Math.sin(leftAngle) * childSpeed, radius: 5.5, team: b.team, color: '#ff55aa', customDmg: 15 },
                                { x: b.x, y: b.y, vx: Math.cos(rightAngle) * childSpeed, vy: Math.sin(rightAngle) * childSpeed, radius: 5.5, team: b.team, color: '#ff55aa', customDmg: 15 }
                            );
                        }
                    }
                };
                return [parentBullet];
            },
            'vanishing': (attacker, target) => {
                // 滅符「消える魔球」の移植・カスタム版
                // 最初は全方位に弾を放ち、途中で完全静止した後、少し精度の悪い（バラつきのある）自機狙いになって再追尾・急加速！
                let ways = 8; // 全方位8方向
                let initSpeed = 200;
                let res = [];

                for (let i = 0; i < ways; i++) {
                    let angle = (Math.PI * 2 / ways) * i;
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(angle) * initSpeed,
                        vy: Math.sin(angle) * initSpeed,
                        radius: 8.5,
                        team: attacker.team,
                        color: '#00ffff', // 最初は青緑
                        lifeTimer: 0,
                        state: 0, // 0: 進む, 1: 停止中, 2: 再加速
                        update: (b, dt) => {
                            b.lifeTimer += dt;
                            if (b.state === 0 && b.lifeTimer >= 0.5) {
                                // 停止状態へ
                                b.state = 1;
                                b.vx = 0;
                                b.vy = 0;
                                b.color = '#aa00ff'; // 停止中は紫色
                            } else if (b.state === 1 && b.lifeTimer >= 1.1) {
                                // 再加速！ちょっと精度の悪い自機狙い
                                b.state = 2;
                                let currTarget = b.team === 'PLAYER' ? cpu : player;
                                let rDx = currTarget.x - b.x;
                                let rDy = currTarget.y - b.y;

                                // 自機狙い角度を計算し、少しバラつき（精度を落とす）を付与する
                                let baseAngle = Math.atan2(rDy, rDx);
                                let spreadAngle = baseAngle + (Math.random() - 0.5) * 0.38; // 少しブレを持たせる

                                let chaseSpeed = 480; // 高速で襲いかかる
                                b.vx = Math.cos(spreadAngle) * chaseSpeed;
                                b.vy = Math.sin(spreadAngle) * chaseSpeed;
                                b.color = '#ff0055'; // 急加速時は真っ赤に光る！
                            }
                        }
                    });
                }
                return res;
            },
            'spiral': (attacker, target) => {
                // 捻符「スパイラル・リバーサル」の移植・カスタム版
                // 回転全方位弾。時間の経過とともに回転角度が急激に逆回転する
                let dir = attacker.team === 'CPU' ? 1 : -1;
                let res = [];
                let speed = 250;

                // 現在のアクションタイマーの時間を使って回転角度を求める
                let rotateAngle = actionTimer * 8.5; // 回転速度
                let ways = 4; // 同時に4方向

                // 3秒経過するごとに回転方向を逆転する
                if (Math.floor(actionTimer / 3) % 2 === 0) {
                    rotateAngle = -rotateAngle;
                }

                for (let i = 0; i < ways; i++) {
                    let angle = rotateAngle + (Math.PI * 2 / ways) * i;
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        radius: 6.5,
                        team: attacker.team,
                        color: 'hsl(' + (Math.floor(actionTimer * 60) % 360) + ', 100%, 70%)' // 虹色にきらめく
                    });
                }
                return res;
            },
            'charge_corner': (attacker, target) => {
                // 突符「チャージ曲がり角」の移植・回転高速化版 (15倍速・逆回転・長鎖対応)
                attacker.speed = 27; // マスパのさらに半分 (80 / 2) の 2/3
                attacker.slowSpeed = 10; // マスパのさらに半分 (30 / 2) の 2/3

                let res = [];
                let lines = 8; // 8 lines
                let bulletsPerLine = 8; // 8 bullets per line for perfect spacing
                
                // Rotation angle increment (reversed: subtraction instead of addition)
                attacker.chargeCornerAngle = (attacker.chargeCornerAngle || 0) - 0.16;
                let baseAngle = attacker.chargeCornerAngle;
                
                let minSpeed = 20; // 30 * 2/3
                let maxSpeed = 410; // 620 * 2/3
                let accelSpd = 120; // 180 * 2/3

                // Throttled charge sound
                if (typeof attacker.lastChargeCornerSound === 'undefined' || actionTimer - attacker.lastChargeCornerSound > 1.2) {
                    attacker.lastChargeCornerSound = actionTimer;
                    if (typeof playSound === 'function') {
                        playSound('charge');
                    }
                }

                // Define local functions to reuse for this invocation (captures current context)
                const ccChildUpdate = (cb, cdt) => {
                    cb.vx += cb.accelX * cdt;
                    cb.vy += cb.accelY * cdt;
                };

                const ccMainUpdate = (b, dt) => {
                    b.lifeTimer += dt;
                    if (b.state === 0) {
                        // Decelerate quickly but allow spreading out
                        b.vx *= 0.95;
                        b.vy *= 0.95;
                        if (b.lifeTimer >= 0.8) {
                            b.state = 1;
                            b.vx = 0;
                            b.vy = 0;
                            b.color = b.colorIndex % 2 === 0 ? '#ff3366' : '#33ffaa'; // alternating colors
                        }
                    } else if (b.state === 1) {
                        // Shrink slightly to indicate splitting
                        if (b.radius > 3) {
                            b.radius -= 12 * dt;
                        }
                        if (b.lifeTimer >= 1.1) {
                            b.state = 2;
                            
                            // Throttled kawaru sound
                            if (typeof playSound === 'function') {
                                let now = Date.now();
                                if (typeof attacker.lastKawaruTime === 'undefined' || now - attacker.lastKawaruTime > 120) {
                                    attacker.lastKawaruTime = now;
                                    playSound('kawaru');
                                }
                            }
                            
                            // Spawn two child bullets splitting perpendicular (90 degrees) to original trajectory
                            let splitAngle1 = b.initAngle + Math.PI / 2;
                            let splitAngle2 = b.initAngle - Math.PI / 2;
                            
                            let child1 = {
                                x: b.x,
                                y: b.y,
                                vx: Math.cos(splitAngle1) * 40, // 60 * 2/3
                                vy: Math.sin(splitAngle1) * 40, // 60 * 2/3
                                radius: 3.75, // half of 7.5
                                team: b.team,
                                color: b.color,
                                accelX: Math.cos(splitAngle1) * b.accelSpeed,
                                accelY: Math.sin(splitAngle1) * b.accelSpeed,
                                update: ccChildUpdate
                            };
                            
                            let child2 = {
                                x: b.x,
                                y: b.y,
                                vx: Math.cos(splitAngle2) * 40, // 60 * 2/3
                                vy: Math.sin(splitAngle2) * 40, // 60 * 2/3
                                radius: 3.75, // half of 7.5
                                team: b.team,
                                color: b.color,
                                accelX: Math.cos(splitAngle2) * b.accelSpeed,
                                accelY: Math.sin(splitAngle2) * b.accelSpeed,
                                update: ccChildUpdate
                            };
                            
                            bullets.push(child1, child2);
                            
                            b.x = -9999;
                            b.y = -9999;
                        }
                    }
                };

                for (let i = 0; i < lines; i++) {
                    let lineAngle = baseAngle + (Math.PI * 2 / lines) * i;
                    for (let j = 0; j < bulletsPerLine; j++) {
                        let angle = lineAngle + (Math.random() - 0.5) * 0.01;
                        let speed = minSpeed + (maxSpeed - minSpeed) * (j / (bulletsPerLine - 1));
                        
                        res.push({
                            x: attacker.x,
                            y: attacker.y,
                            vx: Math.cos(angle) * speed,
                            vy: Math.sin(angle) * speed,
                            radius: 7.5,
                            team: attacker.team,
                            color: '#ffffff', // white bullet
                            lifeTimer: 0,
                            state: 0, // 0: moving & decelerating, 1: stopped, 2: split
                            initAngle: angle,
                            accelSpeed: accelSpd,
                            colorIndex: i,
                            update: ccMainUpdate
                        });
                    }
                }
                
                // Throttled shot sound
                if (typeof playSound === 'function') {
                    let now = Date.now();
                    if (typeof attacker.lastCCShotTime === 'undefined' || now - attacker.lastCCShotTime > 150) {
                        attacker.lastCCShotTime = now;
                        playSound('shot');
                    }
                }
                
                return res;
            },
            'cross': (attacker, target) => {
                // 交符「クロスカーブ・レクイエム」
                // さらに後ろめで、大量の70発が一斉にばらけながら射出。
                let targetDx = target.x - attacker.x;
                let targetDy = target.y - attacker.y;
                let baseAngle = Math.atan2(targetDy, targetDx);

                let res = [];
                let totalBulletsPerSide = 35; // 左右35発ずつ（計70発の圧倒的弾幕！）

                for (let i = 0; i < totalBulletsPerSide; i++) {
                    // 速度に大きなランダムばらつき
                    let speed = 190 + Math.random() * 170;

                    // 完全に背後（基準角度から約150度＝ほぼ真後ろの極めてキツい角度）＋ 横方向へ超大拡散させる大きなばらつき (1.35ラジアン)
                    let leftAngle = (baseAngle - Math.PI * 0.83) + (Math.random() - 0.5) * 1.35;
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(leftAngle) * speed,
                        vy: Math.sin(leftAngle) * speed,
                        radius: 5.5,
                        team: attacker.team,
                        color: '#ff00aa', // 鮮やかなネオンピンク
                        lifeTimer: 0,
                        moveAngle: leftAngle,
                        speed: speed,
                        isLeft: true,
                        state: 0, // 0: ぶれ拡散後退, 1: 大外カーブ, 2: 軌道修正＆超加速突撃
                        update: (b, dt) => {
                            b.lifeTimer += dt;

                            // フェーズ0: ぶれながら後退（約0.48秒間）
                            if (b.state === 0) {
                                // 角度にランダムな微小ノイズを加え、激しく「ブルブル」と横揺れさせてばらけさせる
                                b.moveAngle += (Math.random() - 0.5) * 1.65 * dt;
                                if (b.lifeTimer >= 0.48) {
                                    b.state = 1;
                                }
                            }

                            // フェーズ1: 大外カーブ（0.48s 〜 1.08s の約0.6秒間）
                            if (b.state === 1) {
                                // 左側は時計回り（プラス）に固定の角速度（毎秒4.8ラジアン）で旋回
                                let angularSpeed = 4.8;
                                b.moveAngle += angularSpeed * dt;

                                if (b.lifeTimer >= 1.08) {
                                    b.state = 2;
                                    // 直進フェーズ突入時にターゲットの最新座標をロックオンして「軌道を完璧に修正＆収束」
                                    let currTarget = b.team === 'PLAYER' ? cpu : player;
                                    let rDx = currTarget.x - b.x;
                                    let rDy = currTarget.y - b.y;
                                    b.moveAngle = Math.atan2(rDy, rDx) + (Math.random() - 0.5) * 0.05; // 収束しつつ微小な余韻ブレ
                                }
                            }

                            // フェーズ2: 直進＆超々加速
                            if (b.state === 2) {
                                b.speed += 620 * dt; // 毎秒620pxの超急加速！
                            }

                            b.vx = Math.cos(b.moveAngle) * b.speed;
                            b.vy = Math.sin(b.moveAngle) * b.speed;
                        }
                    });

                    // 右側ストリーム：完全に背後（基準角度から約150度）＋ 横方向へ超大拡散させる大きなばらつき (1.35ラジアン)
                    let rightAngle = (baseAngle + Math.PI * 0.83) + (Math.random() - 0.5) * 1.35;
                    res.push({
                        x: attacker.x,
                        y: attacker.y,
                        vx: Math.cos(rightAngle) * speed,
                        vy: Math.sin(rightAngle) * speed,
                        radius: 5.5,
                        team: attacker.team,
                        color: '#00ffcc', // 鮮やかなネオンシアン
                        lifeTimer: 0,
                        moveAngle: rightAngle,
                        speed: speed,
                        isLeft: false,
                        state: 0,
                        update: (b, dt) => {
                            b.lifeTimer += dt;

                            if (b.state === 0) {
                                b.moveAngle += (Math.random() - 0.5) * 1.65 * dt;
                                if (b.lifeTimer >= 0.48) {
                                    b.state = 1;
                                }
                            }

                            if (b.state === 1) {
                                let angularSpeed = 4.8;
                                b.moveAngle -= angularSpeed * dt; // 右側は反時計回り

                                if (b.lifeTimer >= 1.08) {
                                    b.state = 2;
                                    let currTarget = b.team === 'PLAYER' ? cpu : player;
                                    let rDx = currTarget.x - b.x;
                                    let rDy = currTarget.y - b.y;
                                    b.moveAngle = Math.atan2(rDy, rDx) + (Math.random() - 0.5) * 0.05;
                                }
                            }

                            if (b.state === 2) {
                                b.speed += 620 * dt;
                            }

                            b.vx = Math.cos(b.moveAngle) * b.speed;
                            b.vy = Math.sin(b.moveAngle) * b.speed;
                        }
                    });
                }
                return res;
            },
            'overdrive': (attacker, target) => {
                // 「オーバードライブ」の移植・プレミアム版
                let res = [];
                res.push({
                    x: PLAY_WIDTH / 2,
                    y: canvas.height / 2,
                    vx: 0,
                    vy: 0,
                    radius: 0.1,
                    team: attacker.team,
                    color: 'transparent',
                    isNormal: false,
                    lifeTimer: 0,
                    phase: 0, // 0: charge, 1: dash, 2: mesh, 3: bounce burst
                    phaseTimer: 0,
                    shootTimer: 0,
                    placedBullets: [],
                    dashVx: 0,
                    dashVy: 0,
                    shootAngle: 0,
                    update: (b, dt) => {
                        b.lifeTimer += dt;
                        b.phaseTimer += dt;

                        if (b.lifeTimer >= 20.0) {
                            b.x = -9999;
                            b.y = -9999;
                            return;
                        }

                        // Keep controller bullet inside boundaries so it is never cleaned up
                        b.x = PLAY_WIDTH / 2;
                        b.y = canvas.height / 2;

                        // Phase 0: Charge (0s - 2.0s)
                        if (b.phase === 0) {
                            b.shootTimer -= dt;
                            if (b.shootTimer <= 0) {
                                b.shootTimer = 0.08;
                                if (typeof playSound === 'function') {
                                    playSound('charge');
                                }
                                let angle = Math.random() * Math.PI * 2;
                                let dist = 50 + Math.random() * 50;
                                let orbBullet = {
                                    x: attacker.x + Math.cos(angle) * dist,
                                    y: attacker.y + Math.sin(angle) * dist,
                                    vx: 0,
                                    vy: 0,
                                    radius: 6,
                                    team: b.team,
                                    color: '#ff3344',
                                    isOrbit: true,
                                    angle: angle,
                                    dist: dist,
                                    orbitSpeed: 3.5,
                                    update: (ob, odt) => {
                                        if (ob.isOrbit) {
                                            ob.angle += ob.orbitSpeed * odt;
                                            ob.x = attacker.x + Math.cos(ob.angle) * ob.dist;
                                            ob.y = attacker.y + Math.sin(ob.angle) * ob.dist;
                                        }
                                    }
                                };
                                bullets.push(orbBullet);
                                b.placedBullets.push(orbBullet);
                            }

                            if (b.phaseTimer >= 2.0) {
                                b.phase = 1;
                                b.phaseTimer = 0;
                                b.shootTimer = 0;
                                
                                if (typeof playSound === 'function') {
                                    playSound('bomb_explode');
                                }
                                let aimAngle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
                                let dashSpeed = 550;
                                b.dashVx = Math.cos(aimAngle) * dashSpeed;
                                b.dashVy = Math.sin(aimAngle) * dashSpeed;

                                // Launch the charged bullets forward
                                for (let ob of b.placedBullets) {
                                    if (ob && bullets.includes(ob)) {
                                        ob.isOrbit = false;
                                        ob.update = null;
                                        let spread = Math.PI / 3;
                                        let obAngle = aimAngle + (Math.random() - 0.5) * spread;
                                        let obSpd = 200 + Math.random() * 250;
                                        ob.vx = Math.cos(obAngle) * obSpd;
                                        ob.vy = Math.sin(obAngle) * obSpd;
                                    }
                                }
                                b.placedBullets = [];
                            }
                        }
                        // Phase 1: Dash (2.0s - 5.0s)
                        else if (b.phase === 1) {
                            // Dash movement
                            attacker.x += b.dashVx * dt;
                            attacker.y += b.dashVy * dt;

                            // Keep caster within play area boundaries
                            let limitMinY = 15;
                            let limitMaxY = canvas.height - 15;
                            attacker.x = Math.max(15, Math.min(PLAY_WIDTH - 15, attacker.x));
                            attacker.y = Math.max(limitMinY, Math.min(limitMaxY, attacker.y));

                            b.shootTimer -= dt;
                            if (b.shootTimer <= 0) {
                                b.shootTimer = 0.06;
                                if (typeof playSound === 'function') {
                                    playSound('shot');
                                }
                                let ways = 3;
                                for (let i = 0; i < ways; i++) {
                                    let angle = Math.random() * Math.PI * 2;
                                    let speed = 90 + Math.random() * 120;
                                    bullets.push({
                                        x: attacker.x,
                                        y: attacker.y,
                                        vx: Math.cos(angle) * speed,
                                        vy: Math.sin(angle) * speed,
                                        radius: 5.5,
                                        team: b.team,
                                        color: '#ffaa00'
                                    });
                                }
                            }

                            if (b.phaseTimer >= 3.0) {
                                b.phase = 2;
                                b.phaseTimer = 0;
                                b.shootTimer = 0;
                                // Reset position
                                let startX = PLAY_WIDTH / 2;
                                let startY = b.team === 'PLAYER' ? canvas.height * 0.8 : canvas.height * 0.2;
                                attacker.x = startX;
                                attacker.y = startY;
                            }
                        }
                        // Phase 2: Mesh / Cross patterns (5.0s - 12.0s)
                        else if (b.phase === 2) {
                            b.shootTimer -= dt;
                            if (b.shootTimer <= 0) {
                                b.shootTimer = 0.12;
                                if (typeof playSound === 'function') {
                                    playSound('shot');
                                }
                                b.shootAngle += 0.08;

                                let ways = 4;
                                let speed = 160;

                                let spawnCircle = (cx, cy, ways, angle, speed, color) => {
                                    for (let i = 0; i < ways; i++) {
                                        let a = angle + (Math.PI * 2 / ways) * i;
                                        bullets.push({
                                            x: cx,
                                            y: cy,
                                            vx: Math.cos(a) * speed,
                                            vy: Math.sin(a) * speed,
                                            radius: 6,
                                            team: b.team,
                                            color: color
                                        });
                                    }
                                };

                                spawnCircle(attacker.x, attacker.y, ways, b.shootAngle, speed, '#00ffff');
                                spawnCircle(attacker.x, attacker.y, ways, -b.shootAngle, speed, '#3366ff');

                                // Extra side-spawners
                                let topY = b.team === 'PLAYER' ? canvas.height - 20 : 20;
                                spawnCircle(20, topY, 2, b.shootAngle * 0.5, speed * 0.8, '#00ffff');
                                spawnCircle(PLAY_WIDTH - 20, topY, 2, -b.shootAngle * 0.5, speed * 0.8, '#3366ff');
                            }

                            if (b.phaseTimer >= 7.0) {
                                b.phase = 3;
                                b.phaseTimer = 0;
                                b.shootTimer = 0;
                            }
                        }
                        // Phase 3: Bouncing Burst (12.0s - 20.0s)
                        else if (b.phase === 3) {
                            b.shootTimer -= dt;
                            if (b.shootTimer <= 0) {
                                b.shootTimer = 0.6;
                                if (typeof playSound === 'function') {
                                    playSound('shot');
                                }
                                let ways = 16;
                                let speed = 150;
                                let bx = attacker.x + (Math.random() - 0.5) * 80;
                                let by = attacker.y + (Math.random() - 0.5) * 80;

                                for (let i = 0; i < ways; i++) {
                                    let angle = (Math.PI * 2 / ways) * i;
                                    bullets.push({
                                        x: bx,
                                        y: by,
                                        vx: Math.cos(angle) * speed,
                                        vy: Math.sin(angle) * speed,
                                        radius: 6,
                                        team: b.team,
                                        color: '#ff33aa',
                                        reflectCount: 0,
                                        maxReflect: 1,
                                        update: (mb, mdt) => {
                                            let margin = mb.radius;
                                            let hitWall = false;
                                            
                                            if (mb.x < margin && mb.vx < 0) { mb.vx = -mb.vx; hitWall = true; }
                                            if (mb.x > PLAY_WIDTH - margin && mb.vx > 0) { mb.vx = -mb.vx; hitWall = true; }
                                            
                                            let minY = 0;
                                            let maxY = canvas.height;
                                            if (mb.y < minY + margin && mb.vy < 0) { mb.vy = -mb.vy; hitWall = true; }
                                            if (mb.y > maxY - margin && mb.vy > 0) { mb.vy = -mb.vy; hitWall = true; }

                                            if (hitWall) {
                                                mb.reflectCount++;
                                                if (mb.reflectCount > mb.maxReflect) {
                                                    mb.x = -9999;
                                                    mb.y = -9999;
                                                }
                                            }
                                        }
                                    });
                                }
                            }
                        }
                    }
                });
                return res;
            },
            'myouju': (attacker, target) => {
                let res = [];
                let ways = 25;
                let startRadius = 15;
                for (let i = 0; i < ways; i++) {
                    let initialAngle = (Math.PI * 2 / ways) * i;
                    res.push({
                        x: attacker.x + Math.cos(initialAngle) * startRadius,
                        y: attacker.y + Math.sin(initialAngle) * startRadius,
                        vx: 0,
                        vy: 0,
                        radius: 9,
                        team: attacker.team,
                        color: 'hsl(' + (i * (360 / ways)) + ', 100%, 70%)',
                        state: 0, // 0: 回転拡大, 1: 追尾
                        rotAngle: initialAngle,
                        distRadius: startRadius,
                        lifeTimer: 0,
                        update: (b, dt) => {
                            b.lifeTimer += dt;
                            b.color = 'hsl(' + ((b.rotAngle * 180 / Math.PI + b.lifeTimer * 200) % 360) + ', 100%, 70%)';

                            if (b.state === 0) {
                                b.rotAngle += 4.5 * dt;
                                b.distRadius = Math.min(80, b.distRadius + 75 * dt);
                                b.x = attacker.x + Math.cos(b.rotAngle) * b.distRadius;
                                b.y = attacker.y + Math.sin(b.rotAngle) * b.distRadius;

                                if (b.lifeTimer >= 0.8) {
                                    b.state = 1;
                                    let currTarget = b.team === 'PLAYER' ? cpu : player;
                                    let angle = Math.atan2(currTarget.y - b.y, currTarget.x - b.x);
                                    b.vx = Math.cos(angle) * 350;
                                    b.vy = Math.sin(angle) * 350;
                                }
                            } else {
                                // 🌟 15秒経過するか、壁に当たったら爆発して6分裂する！
                                let margin = 12;
                                let hitWall = false;
                                if (b.x < margin && b.vx < 0) hitWall = true;
                                if (b.x > PLAY_WIDTH - margin && b.vx > 0) hitWall = true;
                                if (b.y < margin && b.vy < 0) hitWall = true;
                                if (b.y > canvas.height - margin && b.vy > 0) hitWall = true;

                                if (b.lifeTimer >= 15.0 || hitWall) {
                                    // 爆発分裂！
                                    let splitWays = 18;
                                    let childSpeed = 260;
                                    for (let k = 0; k < splitWays; k++) {
                                        let splitAngle = (Math.PI * 2 / splitWays) * k + (Math.random() - 0.5) * 0.1;
                                        bullets.push({
                                            x: b.x,
                                            y: b.y,
                                            vx: Math.cos(splitAngle) * childSpeed,
                                            vy: Math.sin(splitAngle) * childSpeed,
                                            radius: 6,
                                            team: b.team,
                                            color: 'hsl(' + (k * (360 / splitWays)) + ', 100%, 75%)',
                                            isNormal: true,
                                            customDmg: 15,
                                            lifeTimer: 0,
                                            update: (cb, cdt) => {
                                                cb.lifeTimer += cdt;
                                                // 0.6秒間進んだら消滅 (一定距離で消滅)
                                                if (cb.lifeTimer >= 6.0) {
                                                    cb.x = -9999;
                                                    cb.y = -9999;
                                                }
                                            }
                                        });
                                    }
                                    // 親弾消滅
                                    b.x = -9999;
                                    b.y = -9999;
                                    return;
                                }

                                let currTarget = b.team === 'PLAYER' ? cpu : player;
                                let tx = currTarget.x;
                                let ty = currTarget.y;
                                let dx = tx - b.x;
                                let dy = ty - b.y;
                                let dist = Math.hypot(dx, dy) || 1;

                                // 現在の慣性（速度ベクトル）に相手方向のベクトルを加算するベクトル追尾ロジック
                                let speed = 350;
                                let force = 580; // 追尾力（加速度）の調整値
                                b.vx += (dx / dist) * force * dt;
                                b.vy += (dy / dist) * force * dt;

                                // 速度を一定スピード(350)に正規化
                                let currentSpeed = Math.hypot(b.vx, b.vy) || 1;
                                b.vx = (b.vx / currentSpeed) * speed;
                                b.vy = (b.vy / currentSpeed) * speed;
                            }
                        }
                    });
                }
                return res;
            },
            'masterspark': (attacker, target) => {
                let res = [];
                res.push({
                    x: attacker.x,
                    y: attacker.y,
                    vx: 0,
                    vy: 0,
                    radius: 8, // 初期半径 (予告フェーズ用)
                    warningWidth: 180, // 予告範囲の枠幅 (ビーム実サイズに連動)
                    team: attacker.team,
                    color: 'rgba(255, 255, 255, 0.95)',
                    isBeam: true,
                    isWarning: true,
                    lifeTimer: 0,
                    angle: attacker.team === 'CPU' ? Math.PI / 2 : -Math.PI / 2, // プレイヤーは上向き、CPUは下向き
                    update: (b, dt) => {
                        b.lifeTimer += dt;

                        // 26秒のスペルカード時間切れでビーム消滅
                        if (b.lifeTimer >= 26.0) {
                            b.x = -9999;
                            b.y = -9999;
                            return;
                        }

                        // キャスター（攻撃側）の速度をマスタースパーク中は激減
                        attacker.speed = 80;
                        attacker.slowSpeed = 30;

                        // マスタースパークの強烈な反動（ノックバック）
                        let knockbackDir = attacker.team === 'PLAYER' ? 1 : -1;
                        attacker.y += knockbackDir * 20 * dt;
                        let boundaryY = 120;
                        attacker.y = Math.max(boundaryY + attacker.grazeRadius, Math.min(canvas.height - attacker.grazeRadius, attacker.y));

                        // 7秒間のサイクルループ：1sチャージ、3s発射、1s収束、2s休憩
                        let cycleTime = b.lifeTimer % 7.0;

                        // 1. チャージフェーズ (0.0秒 〜 1.0秒): 吸い込みチャージ粒子を発生
                        if (cycleTime < 1.0) {
                            b.isWarning = true;
                            b.isResting = false;
                            b.radius = 8;
                            b.x = attacker.x; // キャスター位置に完全固定（自動追尾なし）

                            // 周囲からキャスターの元へと急激に収束する美しい魔力粒子（星）を生成
                            if (Math.random() < 0.45) {
                                let spawnAngle = Math.random() * Math.PI * 2;
                                let spawnDist = 120 + Math.random() * 160;
                                let starX = attacker.x + Math.cos(spawnAngle) * spawnDist;
                                let starY = attacker.y + Math.sin(spawnAngle) * spawnDist;

                                bullets.push({
                                    x: starX,
                                    y: starY,
                                    vx: -Math.cos(spawnAngle) * 230,
                                    vy: -Math.sin(spawnAngle) * 230,
                                    radius: 7.0,
                                    team: b.team,
                                    color: 'hsl(' + (Math.random() * 360) + ', 100%, 70%)',
                                    isNormal: false,
                                    lifeTimer: 0,
                                    update: (cb, cdt) => {
                                        cb.lifeTimer += cdt;
                                        // キャスターに近づいたら消去
                                        let dx = attacker.x - cb.x;
                                        let dy = attacker.y - cb.y;
                                        let dist = Math.hypot(dx, dy);
                                        if (dist < 15 || cb.lifeTimer > 1.0) {
                                            cb.x = -9999;
                                            cb.y = -9999;
                                        }
                                    }
                                });
                            }
                        }
                        // 2. 本射フェーズ (1.0秒 〜 4.0秒): 画面を揺らす極太レーザー ＆ 七色星弾スプレー
                        else if (cycleTime >= 1.0 && cycleTime < 4.0) {
                            b.isWarning = false;
                            b.isResting = false;

                            // 急激に極太サイズまでビームを拡大
                            let targetRadius = 90;
                            b.radius = Math.min(targetRadius, b.radius + (targetRadius - b.radius) * 12 * dt);

                            // 自動追尾なし、キャスターのX座標に完全に追従
                            b.x = attacker.x;

                            // 画面を豪快に揺らす
                            screenShakeAmount = 9.0;

                            // レーザーの判定幅の中に入った相手の通常弾をすべて消滅（かき消し）させる
                            let beamLeft = b.x - b.radius;
                            let beamRight = b.x + b.radius;
                            for (let k = bullets.length - 1; k >= 0; k--) {
                                let eb = bullets[k];
                                if (eb.team !== b.team && eb.isNormal) {
                                    if (eb.x >= beamLeft && eb.x <= beamRight) {
                                        if (attacker.team === 'PLAYER' && eb.y < b.y) {
                                            bullets.splice(k, 1);
                                        } else if (attacker.team === 'CPU' && eb.y > b.y) {
                                            bullets.splice(k, 1);
                                        }
                                    }
                                }
                            }

                            // ビーム射線上の相手に連続ヒット
                            let targetDx = Math.abs(target.x - b.x);
                            if (targetDx < b.radius + target.hitboxRadius) {
                                let isTargetInBeam = false;
                                if (attacker.team === 'PLAYER' && target.y < b.y) {
                                    isTargetInBeam = true;
                                } else if (attacker.team === 'CPU' && target.y > b.y) {
                                    isTargetInBeam = true;
                                }

                                if (isTargetInBeam && !target.isInvincible) {
                                    target.pendingDamage += 75 * dt; // 極太レーザーの壊滅的持続ダメージ
                                }
                            }

                            // 美しい虹色のうねる星弾スプレー射出
                            if (b.starSpawnTimer === undefined) b.starSpawnTimer = 0;
                            b.starSpawnTimer += dt;
                            if (b.starSpawnTimer >= 0.10) {
                                b.starSpawnTimer = 0;
                                let ways = 4;
                                let baseAngle = attacker.team === 'CPU' ? Math.PI / 2 : -Math.PI / 2;
                                for (let i = 0; i < ways; i++) {
                                    let offsetAngle = -0.45 + (0.9 / (ways - 1)) * i;
                                    let sprayAngle = baseAngle + offsetAngle + (Math.random() - 0.5) * 0.1;
                                    let starSpeed = 160 + Math.random() * 100;
                                    bullets.push({
                                        x: attacker.x + (Math.random() - 0.5) * 30,
                                        y: attacker.y + knockbackDir * 15,
                                        vx: Math.cos(sprayAngle) * starSpeed,
                                        vy: Math.sin(sprayAngle) * starSpeed,
                                        radius: 6.5,
                                        team: b.team,
                                        color: 'hsl(' + ((performance.now() / 3.5 + i * 120) % 360) + ', 100%, 65%)',
                                        isNormal: false,
                                        isStar: true,
                                        customDmg: 15, // かすり傷程度の15ダメージ
                                        curve: (Math.random() - 0.5) * 0.5,
                                        update: (sb, sdt) => {
                                            if (sb.curve !== 0) {
                                                let currentAngle = Math.atan2(sb.vy, sb.vx);
                                                let newAngle = currentAngle + sb.curve * sdt;
                                                let speedVal = Math.hypot(sb.vx, sb.vy);
                                                sb.vx = Math.cos(newAngle) * speedVal;
                                                sb.vy = Math.sin(newAngle) * speedVal;
                                            }
                                        }
                                    });
                                }
                            }
                        }
                        // 3. 収束フェーズ (4.0秒 〜 5.0秒): レーザーが超高速でしぼみながら消失
                        else if (cycleTime >= 4.0 && cycleTime < 5.0) {
                            b.isWarning = false;
                            b.isResting = false;
                            b.radius = Math.max(0, b.radius - 320 * dt);
                            b.x = attacker.x;
                        }
                        // 4. 休憩フェーズ (5.0秒 〜 7.0秒): 判定と描画を完全にオフ
                        else {
                            b.isWarning = false;
                            b.isResting = true;
                            b.radius = 0;
                            b.x = attacker.x;
                        }
                    }
                });
                return res;
            },
            'gungnir': (attacker, target) => {
                let res = [];
                let angle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
                res.push({
                    x: attacker.x,
                    y: attacker.y,
                    vx: Math.cos(angle) * 750, // 存在感のあるスピード
                    vy: Math.sin(angle) * 750,
                    radius: 20, // 槍の判定サイズ
                    team: attacker.team,
                    color: '#ff1111',
                    isGungnir: true,
                    state: 0,
                    lifeTimer: 0,
                    hasHitTarget: false,
                    update: (b, dt) => {
                        b.lifeTimer += dt;

                        if (b.state === 0) {
                            // 槍が通過した跡（軌跡）に赤い弾幕を撒き散らす
                            // Trail spawn removed for performance

                            // すべての敵弾を貫通して消滅させる (55pxの超広範囲)
                            for (let k = bullets.length - 1; k >= 0; k--) {
                                let eb = bullets[k];
                                if (eb && eb.team !== b.team) {
                                    let dist = Math.hypot(eb.x - b.x, eb.y - b.y);
                                    if (dist < 55) {
                                        bullets.splice(k, 1);
                                    }
                                }
                            }

                            // ターゲット（機体）との当たり判定（貫通時の一撃）
                            let distToTarget = Math.hypot(target.x - b.x, target.y - b.y);
                            if (distToTarget < (target.hitboxRadius + b.radius)) {
                                if (!b.hasHitTarget) {
                                    b.hasHitTarget = true;
                                    if (!target.isInvincible) {
                                        target.pendingDamage += 50; // 貫通時に50ダメージ！
                                        if (!target.recentHits) target.recentHits = [];
                                        target.recentHits.push({ damage: 50, timestamp: performance.now() });
                                        addBattleEffect("◆ GUNGNIR PIERCE! ◆", "#ff3333");
                                    }
                                }
                            }

                            let reachWall = b.x < 10 || b.x > PLAY_WIDTH - 10 || b.y < 10 || b.y > canvas.height - 10;
                            if (reachWall || b.lifeTimer >= 1.2) {
                                b.state = 1;
                                b.vx = 0;
                                b.vy = 0;
                                b.radius = 20;
                                b.lifeTimer = 0;

                                let distToTarget = Math.hypot(target.x - b.x, target.y - b.y);
                                if (distToTarget < 120 && !target.isInvincible) {
                                    target.pendingDamage += 30; // 爆発時に追加で30ダメージ！
                                    if (!target.recentHits) target.recentHits = [];
                                    target.recentHits.push({ damage: 30, timestamp: performance.now() });
                                }

                                let ways = 16; // 爆発破片を16方向に減らしてダメージを抑える
                                let fragmentSpeed = 300;
                                for (let i = 0; i < ways; i++) {
                                    let fragAngle = (Math.PI * 2 / ways) * i;
                                    bullets.push({
                                        x: b.x,
                                        y: b.y,
                                        vx: Math.cos(fragAngle) * fragmentSpeed,
                                        vy: Math.sin(fragAngle) * fragmentSpeed,
                                        radius: 6,
                                        team: b.team,
                                        color: '#ff3355',
                                        isNormal: false,
                                        customDmg: 15
                                    });
                                }
                            }
                        } else if (b.state === 1) {
                            b.radius = 20 + b.lifeTimer * 250; // 爆発規模拡大
                            if (b.lifeTimer >= 0.45) {
                                b.x = -9999;
                                b.y = -9999;
                            }
                        }
                    }
                });
                return res;
            }
        };

        let lastTime = 0;
        let timeAccumulator = 0;
        let gameLoopFrameId = null;
        let fpsDisplay = 60;
        let fpsFrameCount = 0;
        let fpsAccumTime = 0;
        const FIXED_FPS = 60;
        const FIXED_DT = 1 / FIXED_FPS;
        const FRAME_TOLERANCE = 0.001; // 60Hz等の微小ジッター吸収用 (1ms)


        function startGameLoop() {
            if (gameLoopFrameId !== null) {
                cancelAnimationFrame(gameLoopFrameId);
            }
            gameLoopFrameId = requestAnimationFrame(update);
        }

        function update(timestamp) {
            gameLoopFrameId = null;


            if (!isGameRunning) return;
            if (!lastTime) lastTime = timestamp;
            let dt = (timestamp - lastTime) / 1000;
            lastTime = timestamp;
            if (dt < 0) dt = 0;
            if (dt > 0.1) dt = 0.1;

            // ポーズ中はシミュレーション更新を停止し描画状態を維持
            if (window.isGamePaused) {
                timeAccumulator = 0;
                updateInputState();
                draw();
                startGameLoop();
                return;
            }

            timeAccumulator += dt;
            if (timeAccumulator > 0.1) {
                timeAccumulator = 0.1;
            }

            // 60FPS固定: 75Hz/120Hz/144Hz等でも次フレーム時刻に達するまで更新・描画をスキップ
            if (timeAccumulator < FIXED_DT - FRAME_TOLERANCE) {
                fpsAccumTime += dt;
                startGameLoop();
                return;
            }

            window.currentDt = FIXED_DT;

            // FPS計測（実際に更新・描画したフレーム数ベース）
            fpsFrameCount++;
            fpsAccumTime += dt;
            if (fpsAccumTime >= 0.5) {
                fpsDisplay = Math.round(fpsFrameCount / fpsAccumTime);
                fpsFrameCount = 0;
                fpsAccumTime = 0;
            }


            let tStart = performance.now();

            // 毎フレーム入力を更新（ゲームパッド ＆ キーコンフィグ）
            updateInputState();
            window.perfInput = performance.now() - tStart;

            let tSimStart = performance.now();
            let stepCount = 0;
            let ended = false;
            while (timeAccumulator >= FIXED_DT - FRAME_TOLERANCE && stepCount < 1) {
                let res = tickSimulation(FIXED_DT);
                timeAccumulator -= FIXED_DT;
                stepCount++;
                if (res === 'ended') {
                    ended = true;
                    break;
                }
            }
            window.perfSim = performance.now() - tSimStart;

            if (ended) return;

            let tDrawStart = performance.now();
            draw();
            window.perfDraw = performance.now() - tDrawStart;
            window.perfTotal = performance.now() - tStart;

            // 10フレームごとに詳細プロファイルをコンソールに垂れ流す（window.showDebugProfiler が有効な場合のみ）
            if (window.showDebugProfiler) {
                if (!window.profileFrameCount) window.profileFrameCount = 0;
                window.profileFrameCount++;
                if (window.profileFrameCount % 10 === 0) {
                    console.log(
                        `[PERF] FPS:${fpsDisplay} | ` +
                        `Total:${window.perfTotal.toFixed(1)}ms | ` +
                        `Sim:${window.perfSim.toFixed(1)}ms (Touch:${(window.perfTouch || 0).toFixed(1)}ms, Bullet:${(window.perfBullet || 0).toFixed(1)}ms, Emitter:${(window.perfEmitter || 0).toFixed(1)}ms) | ` +
                        `Draw:${window.perfDraw.toFixed(1)}ms (BltDraw:${(window.perfDrawB || 0).toFixed(1)}ms) | ` +
                        `Bullets:${bullets.length} | ` +
                        `Cache:${numericExprCache.size}`
                    );
                }
            }
            window.perfTouch      = 0;
            window.perfBullet     = 0;
            window.perfBltUpd     = 0;
            window.perfBltPhx     = 0;
            window.perfBltCol     = 0;
            window.perfEmitter    = 0;

            startGameLoop();
        }

        function handleBossDefeat(isBomb) {
            if (!isCustomCardTesting || !window.isBossMode || window.isEnduranceSpell) return;
            if (!areAllBossesDefeated()) return;
            let deathEff = (typeof customCardDeathEffect !== 'undefined' ? customCardDeathEffect : (window.customCardDeathEffect || null));
            if (deathEff || window.customCardClearEffect || (window.spellTransitionTimer && window.spellTransitionTimer > 0)) {
                return;
            }
            if (window.cardSharedVars && window.cardSharedVars.timeScale !== undefined) {
                window.cardSharedVars.timeScale = 1;
            }
            window.currentTimeScale = 1;
            // 画面全体の弾消し
            bullets.length = 0;
            magicCircles.length = 0;

            // 敵撃破音 SE (se_tan00.wav)
            if (window.playSound) {
                window.playSound('se_tan00');
            }

            let currentCardObj = (typeof activeCards !== 'undefined' && activeCards && activeCards[0]) ? activeCards[0] : null;
            let isNonSpell = !currentCardObj || !currentCardObj.name || !currentCardObj.name.trim();

            if (isNonSpell) {
                // 通常弾幕はボーナスなし＆待機なしで即座に次のスペカへ！
                window.spellClearResult = null;
                window.spellTransitionTimer = 0;
                if (!window.isBossPracticeMode && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss' && typeof currentBoss !== 'undefined' && currentBoss && typeof currentBossSpellIndex === 'number' && currentBossSpellIndex + 1 < (currentBoss.spells || []).length) {
                    if (typeof playBossBattle === 'function') {
                        playBossBattle(currentBossIndex, currentBossSpellIndex + 1, true);
                    }
                } else {
                    triggerCustomCardClear();
                }
            } else {
                // スペルカードフェーズは1.5秒間のボーナス演出待機
                window.spellTransitionTimer = 1.5;
                let cardDur = (currentCardObj && currentCardObj.duration !== undefined) ? (Number(currentCardObj.duration) || 30) : 30;
                let curRemTime = Math.max(0, (typeof actionTimer === 'number') ? actionTimer : 0);
                let clearElapsed = Math.max(0, cardDur - curRemTime);
                let isGet = !isBomb && (window.isS2Danmaku || (!window.spellBonusFailed && (window.spellMissCount || 0) === 0 && (window.spellBombCount || 0) === 0));
                if (isGet) {
                    if (window.playSound) {
                        window.playSound('se_cardget');
                    }
                    let awardedBonus = window.spellCurrentBonus || 0;
                    window.spellClearResult = { type: 'GET', bonus: awardedBonus, timer: 1.5, clearTime: clearElapsed, duration: cardDur, isTimeout: false };
                    window.totalScore = (window.totalScore || 0) + awardedBonus;
                } else {
                    window.spellBonusFailed = true;
                    window.spellClearResult = { type: 'FAILED', timer: 1.5, clearTime: clearElapsed, duration: cardDur, isTimeout: false };
                }
            }
        }
        window.handleBossDefeat = handleBossDefeat;

// ========================================================
// 【オートよけ機能】9方向スコアリング自機自動回避AI
// ========================================================
window.autoDodgeMode = false;
window.toggleAutoDodge = function() {
    window.autoDodgeMode = !window.autoDodgeMode;
    if (typeof window.playSound === 'function') {
        window.playSound(window.autoDodgeMode ? 'se_cardget' : 'change');
    }
    console.log(`[AutoDodge] ${window.autoDodgeMode ? 'ON 🛡️' : 'OFF'}`);
};

function calculateAutoDodge(player, bullets, canvas, dt) {
    const playW = (typeof PLAY_WIDTH !== 'undefined') ? PLAY_WIDTH : (canvas ? canvas.width : 560);
    const cH = canvas ? canvas.height : 896;
    const playBottom = cH - 24;
    const stepDt = (dt && dt > 0 && dt < 0.1) ? dt : (1 / 60);

    // 画面端の移動制限境界（tickSimulationのクランプと完全一致）
    const boundMargin = player.grazeRadius || 30;
    const minX = boundMargin;
    const maxX = playW - boundMargin;
    const minY = boundMargin;
    const maxY = playBottom - boundMargin;

    // 実際の当たり判定(2.25px)に安全マージン(+4.5px)を加えた回避判定半径
    const rawHitR = player.hitboxRadius || 2.25;
    const safePlayerR = rawHitR + 4.5;

    // 敵（ボス）の目標X座標を特定（生存中のボスを優先参照）
    let targetX = playW / 2;
    if (typeof cpu !== 'undefined' && cpu && cpu.hp > 0 && typeof cpu.x === 'number' && !isNaN(cpu.x)) {
        targetX = cpu.x;
    } else if (typeof window !== 'undefined' && window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0 && typeof cpu2.x === 'number' && !isNaN(cpu2.x)) {
        targetX = cpu2.x;
    }
    targetX = Math.max(minX + 4, Math.min(maxX - 4, targetX));

    // 敵弾の抽出＆実効速度ベクトルの事前計算（スクリプト直接座標操作・tween弾にも対応）
    const enemyBullets = [];
    for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (!b || b._dead || b.isDestroyed || b.team === 'PLAYER' || b.isBombPiece) continue;
        if (b.hitRadius === 0 || b.isResting) continue;

        let bVx = b.vx || 0;
        let bVy = b.vy || 0;
        if (b._avx !== undefined && b._avy !== undefined) {
            // 物理ループで計測した実移動速度（x/y直接加算・tween込み）を優先
            bVx = b._avx;
            bVy = b._avy;
        } else if (bVx === 0 && bVy === 0 && b._autoPrevX !== undefined && b._autoPrevY !== undefined) {
            const estVx = (b.x - b._autoPrevX) / stepDt;
            const estVy = (b.y - b._autoPrevY) / stepDt;
            if (Math.abs(estVx) < 2500 && Math.abs(estVy) < 2500) {
                bVx = estVx;
                bVy = estVy;
            }
        }
        b._autoPrevX = b.x;
        b._autoPrevY = b.y;
        b._effVx = bVx;
        b._effVy = bVy;

        const isLongRange = b.isBeam || b.isLaser || b.isWarningLaser || b.isCustomBeam || b.isGungnir || b.isTrail;
        if (!isLongRange) {
            const dx = b.x - player.x;
            const dy = b.y - player.y;
            if (dx * dx + dy * dy > 320 * 320) continue;
        }
        enemyBullets.push(b);
    }

    // 9方向の基本ベクトル
    const rawDirs = [
        { x: 0, y: 0 },
        { x: -1, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: 1 },
        { x: 1, y: 1 },
        { x: 0, y: -1 },
        { x: -1, y: -1 },
        { x: 1, y: -1 }
    ];

    // 静止(1) + 8方向×(通常移動・低速移動) = 17候補
    const candidates = [];
    for (let i = 0; i < rawDirs.length; i++) {
        const d = rawDirs[i];
        let nx = d.x;
        let ny = d.y;
        if (nx !== 0 && ny !== 0) {
            nx *= 0.70710678;
            ny *= 0.70710678;
        }
        if (d.x === 0 && d.y === 0) {
            candidates.push({ dx: 0, dy: 0, rawX: 0, rawY: 0, isSlow: false });
        } else {
            candidates.push({ dx: nx, dy: ny, rawX: d.x, rawY: d.y, isSlow: false });
            candidates.push({ dx: nx, dy: ny, rawX: d.x, rawY: d.y, isSlow: true });
        }
    }

    // 2段階連続予測ホライズン:
    // Phase A (0 〜 T_STEP=0.045s): 直近ステップ移動中の連続スイープ判定（すり抜け完全防止）
    // Phase B (T_STEP 〜 T_HORIZON=0.18s): ステップ後に「停止(Hold)」または「継続移動(Continue)」の安全な方の未来リスクを採用
    // → これにより上方の落下弾の下を駆け抜ける動き（切り返し・ボス真下への潜り込み）が阻害されない
    const T_STEP = 0.045;
    const T_HORIZON = 0.18;
    const TAU_MAX = T_HORIZON - T_STEP;
    const LINE_SAMPLES = [0.0, stepDt, 0.03, T_STEP, 0.09, 0.13, T_HORIZON];

    const curDistX = Math.abs(player.x - targetX);
    const homeY = cH * 0.82;
    const maxStepDist = (player.speed || 405) * stepDt;

    let bestScore = -Infinity;
    let bestCand = candidates[0];

    for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        const spd = cand.isSlow ? (player.slowSpeed || 135) : (player.speed || 405);
        const cmdVx = cand.dx * spd;
        const cmdVy = cand.dy * spd;

        const unclampedNextX = player.x + cmdVx * stepDt;
        const unclampedNextY = player.y + cmdVy * stepDt;
        const nextPx = Math.max(minX, Math.min(maxX, unclampedNextX));
        const nextPy = Math.max(minY, Math.min(maxY, unclampedNextY));

        const unclampedStepX = player.x + cmdVx * T_STEP;
        const unclampedStepY = player.y + cmdVy * T_STEP;
        const pStepX = Math.max(minX, Math.min(maxX, unclampedStepX));
        const pStepY = Math.max(minY, Math.min(maxY, unclampedStepY));

        const effVpx = (pStepX - player.x) / T_STEP;
        const effVpy = (pStepY - player.y) / T_STEP;

        const pContEndX = Math.max(minX, Math.min(maxX, player.x + cmdVx * T_HORIZON));
        const pContEndY = Math.max(minY, Math.min(maxY, player.y + cmdVy * T_HORIZON));
        const contVpx = (pContEndX - pStepX) / TAU_MAX;
        const contVpy = (pContEndY - pStepY) / TAU_MAX;

        let hitPenaltyA = 0;
        let proxPenaltyA = 0;
        let futurePenaltyHold = 0;
        let futurePenaltyCont = 0;
        let minClearanceA = Infinity;

        // 壁への押し付けペナルティ
        if (unclampedStepX < minX || unclampedStepX > maxX) {
            hitPenaltyA += 3500;
        }
        if (unclampedStepY < minY || unclampedStepY > maxY) {
            hitPenaltyA += 3500;
        }

        // 全敵弾を走査（途中でbreakせず全弾の危険度を合算）
        for (let bIdx = 0; bIdx < enemyBullets.length; bIdx++) {
            const b = enemyBullets[bIdx];
            const bVx = b._effVx;
            const bVy = b._effVy;
            const bHitR = (typeof getBulletHitRadius === 'function') ? getBulletHitRadius(b) : (b.hitRadius || b.radius || 8);

            let clA = Infinity;
            let tA = T_STEP;
            let clBHold = Infinity;
            let tBHold = T_HORIZON;
            let clBCont = Infinity;
            let tBCont = T_HORIZON;

            if (b.isBeam) {
                const isWarn = !!b.isWarning;
                const cycleTime = (b.lifeTimer || 0) % 7.0;
                const beamHalfW = isWarn ? ((b.warningWidth || 180) * 0.5) : (b.radius || 90);
                const totalR = beamHalfW + safePlayerR;
                const ang = (b.angle !== undefined) ? b.angle : (Math.PI / 2);
                const cosA = Math.cos(ang);
                const sinA = Math.sin(ang);
                const beamLen = b.laserLength || 1200;

                for (let s = 0; s < LINE_SAMPLES.length; s++) {
                    const t = LINE_SAMPLES[s];
                    const mt = Math.min(t, T_STEP);
                    const px = player.x + effVpx * mt;
                    const py = player.y + effVpy * mt;
                    const rx = px - b.x;
                    const ry = py - b.y;
                    const along = rx * cosA + ry * sinA;
                    const perp = Math.abs(-rx * sinA + ry * cosA);
                    if (along > -safePlayerR && along < beamLen) {
                        const cl = (isWarn && cycleTime < 0.45) ? Math.max(2, perp - totalR) : (perp - totalR);
                        if (t <= T_STEP) {
                            if (cl < clA) { clA = cl; tA = t; }
                        } else {
                            if (cl < clBHold) { clBHold = cl; tBHold = t; }
                            if (cl < clBCont) { clBCont = cl; tBCont = t; }
                        }
                    }
                }
            } else if (b.isWarningLaser && (b.isStretchedLaser || b.bulletState)) {
                const vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : {};
                let rad = b.isStretchedLaser ? getStretchedLaserAngleRad(b) : ((Number(vars.angle) || 0) * Math.PI / 180);
                if (!b.isStretchedLaser && b.bulletState && b.bulletState.isPlayerSide) rad = -rad;
                const laserLen = b.isStretchedLaser ? getStretchedLaserHitLength(b) : 1200;
                if (laserLen > 0) {
                    const dirX = Math.cos(rad), dirY = Math.sin(rad);
                    const startShift = b.isStretchedLaser ? (getStretchedLaserOffset(b) + getStretchedLaserHitOffset(b)) : 0;
                    const x1 = b.x + dirX * startShift, y1 = b.y + dirY * startShift;
                    const x2 = x1 + dirX * laserLen;
                    const y2 = y1 + dirY * laserLen;
                    const C = x2 - x1, D = y2 - y1;
                    const lenSq = C * C + D * D || 1;
                    const lHalfW = (typeof getLaserWidth === 'function' ? getLaserWidth(b) : 12) * (b.isStretchedLaser ? 0.35 : 0.5);
                    const totalR = lHalfW + safePlayerR + 4;

                    const warnT = parseFloat(vars.warningTime !== undefined ? vars.warningTime : b.warningTime) || 1.0;
                    const remWarn = b.isStretchedLaser
                        ? (warnT - Math.max(0, b.laserElapsed || 0))
                        : (warnT - Math.max(0, (vars.timer || 0) - (vars.laserStartTime || 0)));

                    const A = pStepX - x1, B = pStepY - y1;
                    const param = Math.max(0, Math.min(1, (A * C + B * D) / lenSq));
                    const dist = Math.hypot(pStepX - (x1 + param * C), pStepY - (y1 + param * D));
                    const rawCl = dist - totalR;
                    if (remWarn < 0.30) {
                        clA = rawCl; tA = Math.max(0.01, remWarn * 0.2);
                        clBHold = rawCl; clBCont = rawCl;
                    } else {
                        clA = Math.max(8, rawCl);
                        clBHold = clA; clBCont = clA;
                    }
                }
            } else if (b.isLaser) {
                const lHalfW = b.isStretchedLaser ? getBulletHitRadius(b) : ((typeof getLaserWidth === 'function' ? getLaserWidth(b) : 12) * 0.5);
                const totalR = lHalfW + safePlayerR;

                if (b.isStretchedLaser) {
                    const slHit = (lHalfW > 0) ? getStretchedLaserEllipseHitData(b, lHalfW) : null;
                    if (slHit) {
                        const x1Base = slHit.centerX - slHit.dirX * slHit.ry;
                        const y1Base = slHit.centerY - slHit.dirY * slHit.ry;
                        const C = slHit.dirX * (slHit.ry * 2);
                        const D = slHit.dirY * (slHit.ry * 2);
                        const lenSq = C * C + D * D || 1;
                        const effTotalR = slHit.rx + safePlayerR;
                        for (let s = 0; s < 4; s++) {
                            const t = LINE_SAMPLES[s];
                            const px = player.x + effVpx * t;
                            const py = player.y + effVpy * t;
                            const x1 = x1Base + bVx * t;
                            const y1 = y1Base + bVy * t;
                            const param = Math.max(0, Math.min(1, ((px - x1) * C + (py - y1) * D) / lenSq));
                            const dist = Math.hypot(px - (x1 + param * C), py - (y1 + param * D));
                            const cl = dist - effTotalR;
                            if (cl < clA) { clA = cl; tA = t; }
                        }
                        clBHold = clA; clBCont = clA;
                    }
                } else if (b.isCustomBeam && b.bulletState) {
                    const vars = b.bulletState.variables || {};
                    let rad = (Number(vars.angle) || 0) * Math.PI / 180;
                    if (b.bulletState.isPlayerSide) rad = -rad;
                    const x1 = b.x, y1 = b.y;
                    const x2 = x1 + Math.cos(rad) * 1200;
                    const y2 = y1 + Math.sin(rad) * 1200;
                    const C = x2 - x1, D = y2 - y1;
                    const lenSq = C * C + D * D || 1;

                    for (let s = 0; s < 4; s++) {
                        const t = LINE_SAMPLES[s];
                        const px = player.x + effVpx * t;
                        const py = player.y + effVpy * t;
                        const param = Math.max(0, Math.min(1, ((px - x1) * C + (py - y1) * D) / lenSq));
                        const dist = Math.hypot(px - (x1 + param * C), py - (y1 + param * D));
                        const cl = dist - totalR;
                        if (cl < clA) { clA = cl; tA = t; }
                    }
                    clBHold = clA; clBCont = clA;
                } else {
                    const speed = Math.hypot(bVx, bVy) || 1;
                    const dirX = bVx / speed;
                    const dirY = bVy / speed;
                    const len = b.laserLength || 80;
                    const C = -dirX * len;
                    const D = -dirY * len;
                    const lenSq = C * C + D * D || 1;

                    for (let s = 0; s < LINE_SAMPLES.length; s++) {
                        const t = LINE_SAMPLES[s];
                        const mt = Math.min(t, T_STEP);
                        const px = player.x + effVpx * mt;
                        const py = player.y + effVpy * mt;
                        const x1 = b.x + bVx * t;
                        const y1 = b.y + bVy * t;
                        const param = Math.max(0, Math.min(1, ((px - x1) * C + (py - y1) * D) / lenSq));
                        const dist = Math.hypot(px - (x1 + param * C), py - (y1 + param * D));
                        const cl = dist - totalR;
                        if (t <= T_STEP) {
                            if (cl < clA) { clA = cl; tA = t; }
                        } else {
                            if (cl < clBHold) { clBHold = cl; tBHold = t; }
                            if (cl < clBCont) { clBCont = cl; tBCont = t; }
                        }
                    }
                }
            } else if (b.isTrail) {
                const trailInfo = computeTrailHitNodes(b);
                if (!b.isHeadDead && !trailInfo.isLaserTex) {
                    const totalR = trailInfo.hitR + safePlayerR;
                    const R0x = player.x - b.x, R0y = player.y - b.y;
                    const VrelX = effVpx - bVx, VrelY = effVpy - bVy;
                    const vRelSq = VrelX * VrelX + VrelY * VrelY;
                    const tClose = vRelSq > 0.0001 ? Math.max(0, Math.min(T_STEP, -(R0x * VrelX + R0y * VrelY) / vRelSq)) : 0;
                    clA = Math.hypot(R0x + VrelX * tClose, R0y + VrelY * tClose) - totalR;
                    tA = tClose;
                }
                const history = b.trailHistory || [];
                const tNodes = trailInfo.nodes;
                const step = history.length > 20 ? 2 : 1;
                for (let k = 0; k < history.length - 1; k += step) {
                    const kNext = Math.min(history.length - 1, k + step);
                    const r1Hit = tNodes[k].rHit;
                    const r2Hit = tNodes[kNext].rHit;
                    if (r1Hit <= 0.1 && r2Hit <= 0.1) continue;
                    const p1 = history[k];
                    const p2 = history[kNext];
                    const C = p2.x - p1.x, D = p2.y - p1.y;
                    const lenSq = C * C + D * D;
                    const param = lenSq > 0 ? Math.max(0, Math.min(1, ((pStepX - p1.x) * C + (pStepY - p1.y) * D) / lenSq)) : 0;
                    const rClosest = r1Hit + param * (r2Hit - r1Hit);
                    if (rClosest <= 0.1) continue;
                    const d = Math.hypot(pStepX - (p1.x + param * C), pStepY - (p1.y + param * D)) - (rClosest + safePlayerR);
                    if (d < clA) { clA = d; tA = stepDt; }
                }
            } else if (b.bulletImage === 'sword') {
                const speed = Math.hypot(bVx, bVy) || 1;
                const dirX = bVx / speed;
                const dirY = bVy / speed;
                const step = bHitR * 1.3;
                const totalR = bHitR + safePlayerR;
                const VrelX = effVpx - bVx;
                const VrelY = effVpy - bVy;
                const vRelSq = VrelX * VrelX + VrelY * VrelY;
                const bSpdSq = bVx * bVx + bVy * bVy;
                const VrelContX = contVpx - bVx;
                const VrelContY = contVpy - bVy;
                const vRelContSq = VrelContX * VrelContX + VrelContY * VrelContY;

                for (let k = 0; k <= 4; k++) {
                    const cx0 = b.x + dirX * (k * step);
                    const cy0 = b.y + dirY * (k * step);
                    const R0x = player.x - cx0;
                    const R0y = player.y - cy0;

                    const tkA = vRelSq > 0.0001 ? Math.max(0, Math.min(T_STEP, -(R0x * VrelX + R0y * VrelY) / vRelSq)) : 0;
                    const dkA = Math.hypot(R0x + VrelX * tkA, R0y + VrelY * tkA) - totalR;
                    if (dkA < clA) { clA = dkA; tA = tkA; }

                    const cStepX = cx0 + bVx * T_STEP;
                    const cStepY = cy0 + bVy * T_STEP;
                    const RBx = pStepX - cStepX;
                    const RBy = pStepY - cStepY;

                    const tauHold = bSpdSq > 0.0001 ? Math.max(0, Math.min(TAU_MAX, (RBx * bVx + RBy * bVy) / bSpdSq)) : 0;
                    const dkHold = Math.hypot(RBx - bVx * tauHold, RBy - bVy * tauHold) - totalR;
                    if (dkHold < clBHold) { clBHold = dkHold; tBHold = T_STEP + tauHold; }

                    const tauCont = vRelContSq > 0.0001 ? Math.max(0, Math.min(TAU_MAX, -(RBx * VrelContX + RBy * VrelContY) / vRelContSq)) : 0;
                    const dkCont = Math.hypot(RBx + VrelContX * tauCont, RBy + VrelContY * tauCont) - totalR;
                    if (dkCont < clBCont) { clBCont = dkCont; tBCont = T_STEP + tauCont; }
                }
            } else {
                const aspectData = (typeof getAspectBulletHitData === 'function') ? getAspectBulletHitData(b, bHitR) : null;
                if (aspectData && aspectData.isAspect) {
                    const effRx = Math.max(1, aspectData.rx + safePlayerR);
                    const effRy = Math.max(1, aspectData.ry + safePlayerR);
                    const scaleR = Math.min(effRx, effRy);
                    const dirX = aspectData.dirX;
                    const dirY = aspectData.dirY;

                    const dx0 = player.x - aspectData.centerX;
                    const dy0 = player.y - aspectData.centerY;
                    const nx0 = (-dx0 * dirY + dy0 * dirX) / effRx;
                    const ny0 = (dx0 * dirX + dy0 * dirY) / effRy;

                    const VrelX = effVpx - bVx;
                    const VrelY = effVpy - bVy;
                    const vnx = (-VrelX * dirY + VrelY * dirX) / effRx;
                    const vny = (VrelX * dirX + VrelY * dirY) / effRy;
                    const vnSq = vnx * vnx + vny * vny;

                    tA = vnSq > 0.000001 ? Math.max(0, Math.min(T_STEP, -(nx0 * vnx + ny0 * vny) / vnSq)) : 0;
                    const uA = Math.hypot(nx0 + vnx * tA, ny0 + vny * tA);
                    clA = (uA - 1.0) * scaleR;

                    const cStepX = aspectData.centerX + bVx * T_STEP;
                    const cStepY = aspectData.centerY + bVy * T_STEP;
                    const dxB = pStepX - cStepX;
                    const dyB = pStepY - cStepY;
                    const nxB = (-dxB * dirY + dyB * dirX) / effRx;
                    const nyB = (dxB * dirX + dyB * dirY) / effRy;

                    // Hold
                    const bnx = (-bVx * dirY + bVy * dirX) / effRx;
                    const bny = (bVx * dirX + bVy * dirY) / effRy;
                    const bnSq = bnx * bnx + bny * bny;
                    const tauHold = bnSq > 0.000001 ? Math.max(0, Math.min(TAU_MAX, (nxB * bnx + nyB * bny) / bnSq)) : 0;
                    clBHold = (Math.hypot(nxB - bnx * tauHold, nyB - bny * tauHold) - 1.0) * scaleR;
                    tBHold = T_STEP + tauHold;

                    // Continue
                    const VrelContX = contVpx - bVx;
                    const VrelContY = contVpy - bVy;
                    const vcnx = (-VrelContX * dirY + VrelContY * dirX) / effRx;
                    const vcny = (VrelContX * dirX + VrelContY * dirY) / effRy;
                    const vcnSq = vcnx * vcnx + vcny * vcny;
                    const tauCont = vcnSq > 0.000001 ? Math.max(0, Math.min(TAU_MAX, -(nxB * vcnx + nyB * vcny) / vcnSq)) : 0;
                    clBCont = (Math.hypot(nxB + vcnx * tauCont, nyB + vcny * tauCont) - 1.0) * scaleR;
                    tBCont = T_STEP + tauCont;
                } else {
                    const extraR = b.isGungnir ? 12 : 0;
                    const totalR = bHitR + safePlayerR + extraR;
                    const R0x = player.x - b.x;
                    const R0y = player.y - b.y;
                    const VrelX = effVpx - bVx;
                    const VrelY = effVpy - bVy;
                    const vRelSq = VrelX * VrelX + VrelY * VrelY;

                    tA = vRelSq > 0.0001 ? Math.max(0, Math.min(T_STEP, -(R0x * VrelX + R0y * VrelY) / vRelSq)) : 0;
                    const distA = Math.hypot(R0x + VrelX * tA, R0y + VrelY * tA);
                    const dist1F = Math.hypot(R0x + VrelX * stepDt, R0y + VrelY * stepDt);
                    if (dist1F < distA) {
                        clA = dist1F - totalR;
                        tA = stepDt;
                    } else {
                        clA = distA - totalR;
                    }

                    const bStepX = b.x + bVx * T_STEP;
                    const bStepY = b.y + bVy * T_STEP;
                    const RBx = pStepX - bStepX;
                    const RBy = pStepY - bStepY;

                    // Hold
                    const bSpdSq = bVx * bVx + bVy * bVy;
                    const tauHold = bSpdSq > 0.0001 ? Math.max(0, Math.min(TAU_MAX, (RBx * bVx + RBy * bVy) / bSpdSq)) : 0;
                    clBHold = Math.hypot(RBx - bVx * tauHold, RBy - bVy * tauHold) - totalR;
                    tBHold = T_STEP + tauHold;

                    // Continue
                    const VrelContX = contVpx - bVx;
                    const VrelContY = contVpy - bVy;
                    const vRelContSq = VrelContX * VrelContX + VrelContY * VrelContY;
                    const tauCont = vRelContSq > 0.0001 ? Math.max(0, Math.min(TAU_MAX, -(RBx * VrelContX + RBy * VrelContY) / vRelContSq)) : 0;
                    clBCont = Math.hypot(RBx + VrelContX * tauCont, RBy + VrelContY * tauCont) - totalR;
                    tBCont = T_STEP + tauCont;
                }
            }

            if (clA < minClearanceA) minClearanceA = clA;

            // (1) 直近ステップ(Phase A: 0〜0.045s)での衝突・近接減点
            if (clA <= 0) {
                hitPenaltyA += 600000 + (T_STEP - tA) * 6000000 + (-clA) * 50000;
            } else if (clA < 24) {
                const d = 24 - clA;
                proxPenaltyA += d * d * 2.2;
            } else if (clA < 42) {
                const d = 42 - clA;
                proxPenaltyA += d * d * 0.07;
            }

            // (2) 先読みホライズン(Phase B: Hold vs Continue)
            if (clBHold <= 0) {
                const u = (T_HORIZON + 0.03 - tBHold) / (TAU_MAX + 0.03);
                futurePenaltyHold += (18000 + (-clBHold) * 1800) * u * u;
            } else if (clBHold < 20) {
                const u = (T_HORIZON + 0.03 - tBHold) / (TAU_MAX + 0.03);
                const d = 20 - clBHold;
                futurePenaltyHold += d * d * 0.6 * u;
            }

            if (clBCont <= 0) {
                const u = (T_HORIZON + 0.03 - tBCont) / (TAU_MAX + 0.03);
                futurePenaltyCont += (18000 + (-clBCont) * 1800) * u * u;
            } else if (clBCont < 20) {
                const u = (T_HORIZON + 0.03 - tBCont) / (TAU_MAX + 0.03);
                const d = 20 - clBCont;
                futurePenaltyCont += d * d * 0.6 * u;
            }
        }

        // 敵の霊撃（ボム）圏外への退避
        if (typeof activeReigekis !== 'undefined' && Array.isArray(activeReigekis)) {
            for (let rIdx = 0; rIdx < activeReigekis.length; rIdx++) {
                const r = activeReigekis[rIdx];
                if (r && r.team === 'CPU') {
                    const d = Math.hypot(pStepX - r.x, pStepY - r.y) - (r.radius + safePlayerR + 25);
                    if (d <= 0) hitPenaltyA += 500000 + (-d) * 20000;
                    else if (d < 60) proxPenaltyA += (60 - d) * 30;
                }
            }
        }

        // 最接近弾とのクリアランス減点（32px以内の時のみ）
        if (minClearanceA < 32 && minClearanceA > 0) {
            proxPenaltyA += (32 - minClearanceA) * 5.0;
        }

        // ステップ後に「そのまま進む(Continue)」か「止まる(Hold)」のより安全な方の未来ペナルティを採用
        const futurePenalty = Math.min(futurePenaltyHold, futurePenaltyCont);

        let score = -hitPenaltyA - proxPenaltyA - futurePenalty;

        // ──────── 敵の真下にじりじり寄っていくポジショニング ────────
        const nextDistX = Math.abs(nextPx - targetX);
        const progressX = curDistX - nextDistX;

        if (curDistX <= 3.0) {
            if (cand.rawX === 0) {
                score += 90;
            } else {
                score -= 40;
            }
        } else {
            score += (progressX / maxStepDist) * 110.0;
            if (progressX > 0.1) {
                score += 45.0;
            } else if (progressX < -0.1) {
                score -= 45.0;
            }
            if (curDistX < 10.0 && cand.isSlow && progressX > 0) {
                score += 30.0;
            }
        }

        // ──────── 上方向にはうっすらと点数が減点される ────────
        if (cand.rawY < 0) {
            score -= 18.0 * Math.abs(cand.dy);
        }
        const curDistHomeY = Math.abs(player.y - homeY);
        const nextDistHomeY = Math.abs(nextPy - homeY);
        if (nextPy < homeY) {
            score += (curDistHomeY - nextDistHomeY) * 5.0;
            if (nextPy < cH * 0.62) {
                score += (player.y - nextPy) * -8.0;
            }
        } else if (nextPy > maxY - 28 && minClearanceA > 32) {
            score += (curDistHomeY - nextDistHomeY) * 4.5;
        }

        if (nextPx < minX + 24) {
            score -= (minX + 24 - nextPx) * 1.2;
        } else if (nextPx > maxX - 24) {
            score -= (nextPx - (maxX - 24)) * 1.2;
        }

        // ──────── 精密回避（低速移動）とチャタリング防止 ────────
        if (minClearanceA < 28) {
            if (cand.isSlow) score += 18.0;
        } else if (minClearanceA > 42 && curDistX > 12) {
            if (!cand.isSlow && cand.rawX !== 0) score += 12.0;
        }

        if (player._lastAutoCand) {
            if (player._lastAutoCand.rawX === cand.rawX && player._lastAutoCand.rawY === cand.rawY) {
                score += 6.0;
                if (player._lastAutoCand.isSlow === cand.isSlow) {
                    score += 3.0;
                }
            }
        }

        if (score > bestScore) {
            bestScore = score;
            bestCand = cand;
        }
    }

    player._lastAutoCand = bestCand;
    return bestCand;
}

        function getActiveTimeScale() {
            if (typeof window !== 'undefined' && window.cardSharedVars && window.cardSharedVars.timeScale !== undefined) {
                const ts = Number(window.cardSharedVars.timeScale);
                if (!isNaN(ts)) return Math.max(0.05, Math.min(4.0, ts));
            }
            return 1;
        }
        window.getActiveTimeScale = getActiveTimeScale;

        function tickSimulation(dt) {
            // エディタ表示中、またはゲーム中(BATTLE)でない場合はシミュレーションを進めない (裏でのエミッターや弾の暴走を完全にブロック)
            if (!isGameRunning || gameState !== 'BATTLE') {
                return;
            }

            const _activeTimeScale = getActiveTimeScale();
            window.currentTimeScale = _activeTimeScale;
            dt = dt * _activeTimeScale;


            // バトルエフェクトのタイマー更新
            for (let i = activeEffects.length - 1; i >= 0; i--) {
                activeEffects[i].timer -= dt;
                if (activeEffects[i].timer <= 0) {
                    activeEffects.splice(i, 1);
                }
            }

            // 被弾履歴タイマーの更新
            if (player.recentHits) {
                let now = performance.now();
                player.recentHits = player.recentHits.filter(h => now - h.timestamp <= 250);
            }
            if (cpu.recentHits) {
                let now = performance.now();
                cpu.recentHits = cpu.recentHits.filter(h => now - h.timestamp <= 250);
            }

            // 画面揺れ（スクリーンの振動）の減衰更新
            if (screenShakeAmount > 0) {
                screenShakeAmount -= 15 * dt;
                if (screenShakeAmount < 0) screenShakeAmount = 0;
            }

            // 毎フレーム入力を更新（ゲームパッド ＆ キーコンフィグ）
            updateInputState();



            if (gameState === 'BATTLE') {
                // オンライン対戦時、相手からキャスト情報（カード決定）が届いたらアクションフェーズを開始
                if (isOnlineMode && battlePhase === 'PLANNING' && turnOwner === 'CPU' && receivedCastIds) {
                    let cardIds = filterCustomCompatibleCastIds(receivedCastIds);
                    receivedCastIds = null; // リセット

                    // 相手手札から消費
                    cardIds.forEach(id => {
                        if (cpu.hand && id) {
                            let idx = cpu.hand.indexOf(id);
                            if (idx !== -1) cpu.hand.splice(idx, 1);
                        }
                    });

                    let abilityIds = cardIds.filter(id => id && id.startsWith('ab'));
                    let activeIds = cardIds.filter(id => id && !id.startsWith('ab'));

                    if (abilityIds.length > 0) {
                        // 相手側のアビリティ効果を即時適用
                        abilityIds.forEach(id => {
                            applyAbilityEffect(id, 'CPU');
                        });
                    }

                    // 相手の手札を補充
                    fillHandAbilities('CPU');

                    if (activeIds.length > 0) {
                        startActionPhase(activeIds);
                    } else {
                        // 精算フェーズへ直行
                        changePhase('RESOLUTION', 'CPU');
                        resolutionTimer = 0.8;
                    }
                }

                // 霊撃の発動処理 (回避側で戦闘フェーズ中のみ)
                if (battlePhase === 'ACTION' && (turnOwner === 'CPU' || isCustomCardTesting)) {
                    let bombTriggered = (inputState.bomb && !prevBombInput) || mobileBombTriggered;
                    if (isCustomCardTesting) {
                        if (bombTriggered) {
                            triggerCustomCardBomb();
                        }
                        bombTriggered = false;
                    }
                    mobileBombTriggered = false; // 消費
                    if (bombTriggered && player.bombs >= 1 && !player.isInvincible) {
                        let consumed = true;
                        if (turnCount > 1 && player.passives.includes('p20') && Math.random() < 0.08) {
                            consumed = false;
                            addBattleEffect("【霊力節約】 ボムが消費されなかった！", "#aaffaa");
                        }
                        if (consumed) {
                            player.bombs -= 1;
                        }
                        player.isInvincible = true;
                        let now = performance.now();
                        let refund = player.recentHits ? player.recentHits
                            .filter(h => now - h.timestamp <= 250)
                            .reduce((sum, h) => sum + h.damage, 0) : 0;
                        player.pendingDamage = Math.max(0, player.pendingDamage - refund);
                        player.recentHits = [];

                        // p19 乾坤一擲
                        if (turnCount > 1 && player.passives.includes('p19')) {
                            cpu.hp = Math.max(0, cpu.hp - 30);
                            addBattleEffect("【乾坤一擲】 霊撃で相手に30ダメージ！", "#ff8888");
                            checkDeath();
                        }

                        // パッシブp11判定 (無敵時間2.0s ➔ 3.0s)
                        if (turnCount > 1 && player.passives.includes('p11')) {
                            player.invincibleTimer = 3.0;
                            addBattleEffect("【八卦の加護】 霊撃の無敵時間延長！", "#00ffff");
                        } else {
                            player.invincibleTimer = 2.0;
                        }

                        activeReigekis.push({
                            team: 'PLAYER',
                            x: player.x,
                            y: player.y,
                            radius: 30,
                            maxRadius: 260,
                            duration: 2.0,
                            timer: 0
                        });

                        reigekiCutinTimer = 1.0;
                        reigekiCutinOwner = 'PLAYER';

                        // オンライン対戦中は相手にボム発動を通知
                        if (isOnlineMode && conn && onlineConnected) {
                            conn.send({
                                type: 'bomb'
                            });
                        }
                    }
                }
                prevBombInput = inputState.bomb;

                // CPU（または相手プレイヤー）のボム発動処理 (回避側で戦闘フェーズ中のみ)
                if (battlePhase === 'ACTION' && turnOwner === 'PLAYER') {
                    if (isOnlineMode) {
                        // 相手からボム発動情報を受信した場合
                        if (receivedBomb) {
                            receivedBomb = false;
                            let consumed = true;
                            if (turnCount > 1 && cpu.passives.includes('p20') && Math.random() < 0.08) {
                                consumed = false;
                                addBattleEffect("【霊力節約】 相手のボムが消費されなかった！", "#ffaacc");
                            }
                            if (consumed) {
                                    cpu.bombs -= 1;
                                }
                                cpu.isInvincible = true;
                                let now = performance.now();
                                let refund = cpu.recentHits ? cpu.recentHits
                                    .filter(h => now - h.timestamp <= 250)
                                    .reduce((sum, h) => sum + h.damage, 0) : 0;
                                cpu.pendingDamage = Math.max(0, cpu.pendingDamage - refund);
                                cpu.recentHits = [];

                            // p19 乾坤一擲
                            if (turnCount > 1 && cpu.passives.includes('p19')) {
                                player.hp = Math.max(0, player.hp - 30);
                                addBattleEffect("【乾坤一擲】 霊撃であなたに30ダメージ！", "#ff8888");
                                checkDeath();
                            }

                            if (turnCount > 1 && cpu.passives.includes('p11')) {
                                cpu.invincibleTimer = 3.0;
                                addBattleEffect("【八卦の加護】 相手の霊撃無敵時間が延長！", "#ff5555");
                            } else {
                                cpu.invincibleTimer = 2.0;
                            }

                            activeReigekis.push({
                                team: 'CPU',
                                x: cpu.x,
                                y: cpu.y,
                                radius: 30,
                                maxRadius: 260,
                                duration: 2.0,
                                timer: 0
                            });

                            reigekiCutinTimer = 1.0;
                            reigekiCutinOwner = 'CPU';
                        }
                    }
                }

                // CPUのボムクールダウンと無敵更新
                if (cpu.bombCooldown > 0) {
                    cpu.bombCooldown -= dt;
                }
                if (cpu.isInvincible) {
                    cpu.invincibleTimer -= dt;
                    if (cpu.invincibleTimer <= 0) {
                        cpu.isInvincible = false;
                    }
                }

                // 無敵タイマーの更新
                if (player.isInvincible) {
                    player.invincibleTimer -= dt;
                    if (player.invincibleTimer <= 0) {
                        player.isInvincible = false;
                    }
                }

                // 霊撃カットインタイマーの更新
                if (reigekiCutinTimer > 0) {
                    reigekiCutinTimer -= dt;
                }

                // 霊撃の更新
                for (let i = activeReigekis.length - 1; i >= 0; i--) {
                    let r = activeReigekis[i];
                    r.timer += dt;

                    // 半径を徐々に広げる
                    r.radius = 30 + (r.maxRadius - 30) * (r.timer / r.duration);

                    if (r.team === 'PLAYER') {
                        r.x = player.x;
                        r.y = player.y;

                        // 敵の弾を消去
                        for (let j = bullets.length - 1; j >= 0; j--) {
                            let b = bullets[j];
                            if (b.team === 'CPU') {
                                if (b.hitRadius === 0) continue;
                                if (b.destroyResist) continue;
                                const isLaserOrBeam = b.isLaser || b.isBeam || b.isWarningLaser || b.isCustomBeam || b.isGungnir;
                                if (isLaserOrBeam) continue;
                                let distSq = (b.x - r.x) ** 2 + (b.y - r.y) ** 2;
                                let bHitR = getBulletHitRadius(b);
                                if (distSq < (r.radius + bHitR) ** 2) {
                                    bullets.splice(j, 1); // 弾消去のみ（ボムによる弾消去時はかけらはドロップしない）
                                }
                            }
                        }

                        // 敵(CPU)に持続ダメージ
                        let distCpuSq = (cpu.x - r.x) ** 2 + (cpu.y - r.y) ** 2;
                        if (distCpuSq < (r.radius + cpu.hitboxRadius) ** 2) {
                            cpu.pendingDamage += 120 * dt;
                        }
                    } else if (r.team === 'CPU') {
                        r.x = cpu.x;
                        r.y = cpu.y;

                        // プレイヤーの弾を消去
                        for (let j = bullets.length - 1; j >= 0; j--) {
                            let b = bullets[j];
                            if (b.team === 'PLAYER') {
                                if (b.hitRadius === 0) continue;
                                if (b.destroyResist) continue;
                                const isLaserOrBeam = b.isLaser || b.isBeam || b.isWarningLaser || b.isCustomBeam || b.isGungnir;
                                if (isLaserOrBeam) continue;
                                let distSq = (b.x - r.x) ** 2 + (b.y - r.y) ** 2;
                                let bHitR = getBulletHitRadius(b);
                                if (distSq < (r.radius + bHitR) ** 2) {
                                    bullets.splice(j, 1);
                                }
                            }
                        }

                        // プレイヤーに持続ダメージ
                        let distPlayerSq = (player.x - r.x) ** 2 + (player.y - r.y) ** 2;
                        if (distPlayerSq < (r.radius + player.hitboxRadius) ** 2) {
                            player.pendingDamage += 120 * dt;
                        }
                    }

                    if (r.timer >= r.duration) {
                        activeReigekis.splice(i, 1);
                    }
                }

                if (player.respawnDelay && player.respawnDelay > 0) {
                    player.respawnDelay -= dt;
                    player.x = PLAY_WIDTH / 2;
                    player.y = player.respawnStartY || (canvas.height + 40);
                } else if (player.respawnTimer && player.respawnTimer > 0) {
                    player.respawnTimer -= dt;
                    let p = 1 - Math.max(0, player.respawnTimer) / 0.6;
                    let ease = Math.sin(p * Math.PI / 2);
                    player.y = player.respawnStartY + (player.respawnTargetY - player.respawnStartY) * ease;
                    player.x = PLAY_WIDTH / 2;
                    if (player.respawnTimer <= 0) {
                        player.respawnTimer = 0;
                        player.bombLockTimer = 1.0; // 復活してから1秒間ボム禁止
                    }
                } else {
                    // 自機・敵機の移動処理（統合入力マネージャ inputState を参照 - 斜め移動の正規化処理を追加）
                    let dx = 0;
                    let dy = 0;
                    let useSlow = (inputState.slow || mobileSlowActive);

                    if (window.autoDodgeMode) {
                        const dodgeResult = calculateAutoDodge(player, bullets, canvas, dt);
                        dx = dodgeResult.dx;
                        dy = dodgeResult.dy;
                        if (dodgeResult.isSlow !== undefined) {
                            useSlow = dodgeResult.isSlow;
                        }
                        player.autoDodgeDx = dx;
                        player.autoDodgeDy = dy;
                    } else {
                        player.autoDodgeDx = undefined;
                        player.autoDodgeDy = undefined;
                        if (inputState.up) dy -= 1;
                        if (inputState.down) dy += 1;
                        if (inputState.left) dx -= 1;
                        if (inputState.right) dx += 1;

                        if (dx !== 0 && dy !== 0) {
                            dx *= 0.70710678;
                            dy *= 0.70710678;
                        }
                    }

                    const prevTrackX = (player.lastKnifeTrackX !== undefined) ? player.lastKnifeTrackX : player.x;
                    const prevTrackY = (player.lastKnifeTrackY !== undefined) ? player.lastKnifeTrackY : player.y;
                    const currentSpeed = useSlow ? player.slowSpeed : player.speed;
                    player.x += dx * currentSpeed * dt;
                    player.y += dy * currentSpeed * dt;

                    const playBottom = canvas.height - 24;
                    player.x = Math.max(player.grazeRadius, Math.min(PLAY_WIDTH - player.grazeRadius, player.x));
                    player.y = Math.max(player.grazeRadius, Math.min(playBottom - player.grazeRadius, player.y));

                    player.isSlowMoving = !!useSlow;
                    if (!useSlow) {
                        const trackDx = player.x - prevTrackX;
                        const trackDy = player.y - prevTrackY;
                        if (dx !== 0 || dy !== 0) {
                            player.knifeAimAngle = Math.atan2(dy, dx);
                        } else if (trackDx * trackDx + trackDy * trackDy > 0.25) {
                            player.knifeAimAngle = Math.atan2(trackDy, trackDx);
                        }
                    }
                    player.lastKnifeTrackX = player.x;
                    player.lastKnifeTrackY = player.y;
                }
                if (isCustomActionLocked('PLAYER')) {
                    applyCustomOwnerPositionLock('PLAYER', dt);
                }

                // --- CPUの自律移動（CPU戦は廃止されたためAIによる計算・移動処理を全削除） ---
                const _cpuHome = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
                cpu.x = _cpuHome.x;
                cpu.y = _cpuHome.y;
                cpu.targetX = cpu.x;
                cpu.targetY = cpu.y;
                cpu.prevX = cpu.x;
                if (typeof window !== 'undefined' && window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) {
                    const _cpu2Home = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU2') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
                    cpu2.x = _cpu2Home.x;
                    cpu2.y = _cpu2Home.y;
                    cpu2.targetX = cpu2.x;
                    cpu2.targetY = cpu2.y;
                    cpu2.prevX = cpu2.x;
                }

                enforceCustomActionLock(dt);

                // アクションフェーズの弾幕展開
                if (battlePhase === 'ACTION') {
                    // ボスのフェーズ切り替え直後は、定位置への移動完了まで
                    // 制限時間と弾幕スクリプトの開始を待機する。
                    const isBossPhaseEntryMoving = window.isBossMode && (Number(window.bossPhaseEntryMoveTimer) || 0) > 0;
                    if (isBossPhaseEntryMoving) {
                        window.bossPhaseEntryMoveTimer = Math.max(0, window.bossPhaseEntryMoveTimer - dt);
                    } else {
                        actionTimer -= dt;
                        window.currentCardSecond = (window.currentCardSecond || 0) + dt;
                        const _cardFrameStep = (Math.abs(dt * 60 - 1) < 1e-6) ? 1 : (dt * 60);
                        window.currentCardFrame = (window.currentCardFrame || 0) + _cardFrameStep;
                    }

                    // スペル宣言アニメーションのタイマー更新（ボス戦専用）
                    if (window.isBossMode && typeof window.spellDeclarationTimer === 'number' && window.spellDeclarationTimer > 0) {
                        window.spellDeclarationTimer -= dt;
                    }

                    // スペルボーナス計算（ボス戦専用）
                    if (window.isBossMode && isCustomCardTesting && !customCardTestEmitterDone) {
                        if (!window.spellBonusFailed || window.isS2Danmaku) {
                            let duration = (activeCards && activeCards[0] && activeCards[0].duration) ? activeCards[0].duration : 30;
                            let timeRatio = Math.max(0, actionTimer / duration);
                            let maxB = window.spellMaxBonus || 10000000;
                            window.spellCurrentBonus = window.isEnduranceSpell ? maxB : Math.floor(maxB * (0.3 + 0.7 * timeRatio));
                        } else {
                            window.spellCurrentBonus = 0;
                        }
                    }

                    // 残り10秒以下のカウントダウンSE (ボス戦専用: 1秒減るごとに se_timeout.wav)
                    if (window.isBossMode && isCustomCardTesting && !customCardTestEmitterDone) {
                        let t = Math.max(0, actionTimer);
                        if (t <= 10.0 && t > 0) {
                            let sec = Math.ceil(t);
                            if (sec <= 10 && sec >= 1 && sec !== window.lastTimeoutSecond) {
                                window.lastTimeoutSecond = sec;
                                if (window.playSound) {
                                    window.playSound('se_timeout');
                                }
                            }
                        }
                    }

                    // 制限時間内かつスペル遷移中でない場合のみ弾・エミッターを生成する
                    let isSpellActive = !isBossPhaseEntryMoving && (actionTimer > 0) && (!window.spellTransitionTimer || window.spellTransitionTimer <= 0) && (!window.isBossMode || !areAllBossesDefeated());

                    if (isSpellActive) {
                        let attacker = turnOwner === 'PLAYER' ? player : cpu;
                        let target = turnOwner === 'PLAYER' ? cpu : player;

                        let tEmitStart = performance.now();
                        activeCards.forEach(c => {
                            if (c.isCustom) {
                                if (c.emitterState && (!window.isBossMode || cpu.hp > 0)) {
                                    stepEmitter(c, c.emitterState, attacker, target, dt);
                                }
                                if (window.isDoubleBossMode && c.emitterState2 && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0) {
                                    stepEmitter(c, c.emitterState2, cpu2, player, dt);
                                }
                            } else {
                                c.spawnTimer += dt;
                                let currentInterval = c.interval;
                                if (turnOwner === 'CPU') {
                                    if (cpuDifficulty === 'EASY') {
                                        currentInterval = c.interval * 1.25; // 弾幕が25%まばらに
                                    } else if (cpuDifficulty === 'HARD') {
                                        currentInterval = c.interval * 0.8; // 20%短縮 (弾幕密度アップ)
                                    } else if (cpuDifficulty === 'LUNATIC') {
                                        currentInterval = c.interval * 0.6; // 40%短縮 (超高密度弾幕)
                                    }
                                }
                                if (c.spawnTimer >= currentInterval) {
                                    c.spawnTimer -= currentInterval;
                                    bullets.push(...CardLogic[c.pattern](attacker, target));
                                }
                            }
                        });
                        window.perfEmitter = (window.perfEmitter || 0) + (performance.now() - tEmitStart);

                        // 魔法陣の更新処理
                        if (magicCircles.length > 0) {
                            magicCircles.forEach(mc => {
                                if (mc.emitterState && !mc.emitterState.finished) {
                                    mc.emitterState.variables.x = mc.x;
                                    mc.emitterState.variables.y = mc.y;
                                    mc.emitterState.variables.tx = target.x;
                                    mc.emitterState.variables.ty = target.y;

                                    let mcCardObj = {
                                        bulletScript: mc.bulletScript || []
                                    };

                                    stepEmitter(mcCardObj, mc.emitterState, mc, target, dt);
                                }
                            });
                        }

                        // 常時発射：自機ショット（機体別ショット：同時攻撃、死亡・被弾待機中は発射不可、ボム無敵中は発射可能）
                        normalShotTimer += dt;
                        const activeShipType = player.shipType || (window.getPlayerShipType ? window.getPlayerShipType() : 'normal');
                        const shipIntervals = PLAYER_SHIP_SHOT_INTERVALS[activeShipType] || PLAYER_SHIP_SHOT_INTERVALS.normal;
                        let shotInterval = (window.isBossMode) ? shipIntervals.boss : shipIntervals.battle;
                        if (window.devHyperMode) shotInterval *= 0.1; // 開発者超攻撃モード: 10倍連射
                        if (normalShotTimer >= shotInterval) {
                            normalShotTimer = 0;
                            let canPlayerShoot = (!customCardDeathEffect && !window.customCardClearEffect && (!player.respawnDelay || player.respawnDelay <= 0) && player.hp > 0);
                            if (canPlayerShoot) {
                                // スペル発動中（ターンオーナー）は通常攻撃を撃たない（防御側のみ反撃）
                                if ((turnOwner !== 'PLAYER' && !isCustomCardTesting) || (isCustomCardTesting && window.isBossMode)) {
                                    spawnPlayerShipShot(activeShipType, !!window.isBossMode);
                                }
                            }
                            if (turnOwner !== 'CPU') {
                                let bCount = cpu.bombs;
                                if (bCount <= 1) {
                                    bullets.push({ x: cpu.x, y: cpu.y + 15, vx: 0, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                } else if (bCount === 2) {
                                    bullets.push({ x: cpu.x - 8, y: cpu.y + 15, vx: -20, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x + 8, y: cpu.y + 15, vx: 20, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                } else if (bCount === 3) {
                                    bullets.push({ x: cpu.x, y: cpu.y + 15, vx: 0, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x - 16, y: cpu.y + 10, vx: -30, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x + 16, y: cpu.y + 10, vx: 30, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                } else if (bCount >= 4) {
                                    bullets.push({ x: cpu.x, y: cpu.y + 15, vx: 0, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x - 12, y: cpu.y + 12, vx: -25, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x + 12, y: cpu.y + 12, vx: 25, vy: 450, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x - 24, y: cpu.y + 8, vx: -60, vy: 430, radius: 3, team: 'CPU', isNormal: true });
                                    bullets.push({ x: cpu.x + 24, y: cpu.y + 8, vx: 60, vy: 430, radius: 3, team: 'CPU', isNormal: true });
                                }
                            }
                        }
                    } else if (window.spellTransitionTimer > 0) {
                        // 撃破・時間切れ後の遷移待機中は敵弾・魔法陣を完全にクリア
                        bullets = bullets.filter(b => b.team === 'PLAYER');
                        magicCircles.length = 0;
                    }

                    // 制限時間が切れ、かつ画面上の弾がすべて消えたら精算フェーズへ（自作カードテストプレイ中は除く）
                    if (actionTimer <= 0 && bullets.length === 0 && !isCustomCardTesting) {
                        if (isOnlineMode) {
                            if (!sentDamageSync) {
                                sentDamageSync = true;
                                conn.send({
                                    type: 'damageSync',
                                    damage: player.pendingDamage,
                                    heal: player.pendingHeal,
                                    bombs: player.bombs
                                });
                            }
                            // 相手からも精算完了（damageSync）が届いたらRESOLUTIONフェーズへ移行
                            if (receivedDamageSync) {
                                receivedDamageSync = false;
                                sentDamageSync = false;
                                changePhase('RESOLUTION', turnOwner);
                            }
                        } else {
                            changePhase('RESOLUTION', turnOwner);
                        }
                    }
                } else if (battlePhase === 'RESOLUTION') {
                    resolutionTimer -= dt;
                    if (resolutionTimer <= 0) {
                        // 自然治癒 (p13) の適用
                        if (player.passives.includes('p13')) {
                            player.hp = Math.min(player.maxHp || 1000, player.hp + 30);
                        }
                        if (cpu.passives.includes('p13')) {
                            cpu.hp = Math.min(cpu.maxHp || 1000, cpu.hp + 30);
                        }

                        let nextOwner = turnOwner === 'PLAYER' ? 'CPU' : 'PLAYER';
                        // 後手(CPU)の精算が終わったタイミングで次のターンに進む
                        if (turnOwner === 'CPU') {
                            turnCount++;
                        }
                        changePhase('PLANNING', nextOwner);
                    }
                }

                // 弾の更新と当たり判定
                let tTouchStart = performance.now();
                updateBulletTouchStates();
                window.perfTouch = (window.perfTouch || 0) + (performance.now() - tTouchStart);

                let tBulletStart = performance.now();
                const useFastRemove = bullets.length > 200;
                const COLL_SKIP_SQ = 400 * 400;
                let _collSkipped = 0;
                // フェーズ別計測: b.update(スクリプト実行) / 移動・delete / 当たり判定
                let _perfUpd = 0, _perfPhx = 0, _perfCol = 0, _updCount = 0;
                let _perfUpdAot = 0, _perfUpdInt = 0, _updAotCount = 0, _updIntCount = 0;
                // --- ループ前キャッシュ: passives/無敵/共通値を1回だけ評価 ---
                const _tc1          = turnCount > 1;
                const _acLen2       = activeCards.length >= 2;
                const _isCustomTest = isCustomCardTesting;
                const _pInv         = player.isInvincible || (typeof window.playerInvincibleTimer === 'number' && window.playerInvincibleTimer > 0) || window.devInvincibleMode === true;
                const _cInv         = cpu.isInvincible;
                const _cEndure      = window.isEnduranceSpell;
                const _pHitR        = player.hitboxRadius;
                const _pGrazeR      = player.grazeRadius;
                const _cHitR        = cpu.hitboxRadius;
                const _cGrazeR      = cpu.grazeRadius;
                const _canvasH      = canvas.height;
                const _despawnLimit = (activeCards && activeCards[0] && activeCards[0].despawnTime !== undefined)
                                        ? (Number(activeCards[0].despawnTime) || 1.5) : 1.5;
                // player passives
                const _pp1  = _tc1 && player.passives.includes('p1');
                const _pp5  = _tc1 && player.passives.includes('p5');
                const _pp6  = _tc1 && player.passives.includes('p6');
                const _pp8  = _tc1 && player.passives.includes('p8')  && player.bombs === 0;
                const _pp10 = _tc1 && player.passives.includes('p10');
                const _pp14 = _tc1 && player.passives.includes('p14');
                const _pp15 = _tc1 && player.passives.includes('p15');
                const _pp16 = _tc1 && player.passives.includes('p16') && player.hp <= 300;
                const _pp17 = _tc1 && player.passives.includes('p17') && player.hp <= 300;
                const _pp21 = _tc1 && player.passives.includes('p21');
                const _pp22 = _tc1 && player.p22Buff               && player.passives.includes('p22');
                // cpu passives
                const _cp1  = _tc1 && cpu.passives.includes('p1');
                const _cp5  = _tc1 && cpu.passives.includes('p5');
                const _cp6  = _tc1 && cpu.passives.includes('p6');
                const _cp8  = _tc1 && cpu.passives.includes('p8')  && cpu.bombs === 0;
                const _cp10 = _tc1 && cpu.passives.includes('p10');
                const _cp13 = _tc1 && cpu.passives.includes('p13');
                const _cp14 = _tc1 && cpu.passives.includes('p14');
                const _cp15 = _tc1 && cpu.passives.includes('p15');
                const _cp16 = _tc1 && cpu.passives.includes('p16') && cpu.hp <= 300;
                const _cp17 = _tc1 && cpu.passives.includes('p17') && cpu.hp <= 300;
                const _cp21 = _tc1 && cpu.passives.includes('p21');
                const _cp22 = _tc1 && cpu.p22Buff                && cpu.passives.includes('p22');
                // ---------------------------------------------------
                for (let i = bullets.length - 1; i >= 0; i--) {
                    let b = bullets[i];
                    if (!b) continue;

                    // フェーズ① b.update — bulletScriptの実行
                    let _phxStart;
                    if (b.update) {
                        const _tu = performance.now();
                        b.update(b, dt);
                        const _tuEnd = performance.now();
                        const _tuDelta = _tuEnd - _tu;
                        _perfUpd += _tuDelta;
                        _updCount++;
                        // AOT vs インタプリタ判定
                        const _bState = b.bulletState;
                        if (_bState && _bState.compiledFn) {
                            _perfUpdAot += _tuDelta;
                            _updAotCount++;
                        } else {
                            _perfUpdInt += _tuDelta;
                            _updIntCount++;
                        }
                        _phxStart = _tuEnd;
                    } else {
                        _phxStart = performance.now();
                    }

                    // フェーズ② 物理・delete
                    if (b.isLifeBullet) {
                        if (b.bulletState && b.bulletState.variables) {
                            if (b.bulletState.variables.health !== undefined && !isNaN(Number(b.bulletState.variables.health))) {
                                b.health = Number(b.bulletState.variables.health);
                            } else if (b.bulletState.variables.hp !== undefined && !isNaN(Number(b.bulletState.variables.hp))) {
                                b.health = Number(b.bulletState.variables.hp);
                            }
                        }
                        if (b.health <= 0) {
                            handleLifeBulletDestroyed(b);
                            if (!b._hasRunDestroyScript) {
                                b._hasRunDestroyScript = true;
                                b.isDestroyed = true;
                                if (b.bulletState && b.bulletState.variables) {
                                    b.bulletState.variables.isDestroyed = true;
                                    b.bulletState.variables.destroyed = true;
                                    b.bulletState.variables.is_destroyed = true;
                                }
                                let updateFn = (typeof b.update === 'function') ? b.update : b._origUpdate;
                                if (typeof updateFn === 'function') {
                                    try { updateFn(b, 0); } catch(e) {}
                                }
                            }
                            if (useFastRemove) { b._dead = true; _perfPhx += performance.now() - _phxStart; continue; }
                            bullets.splice(i, 1); _perfPhx += performance.now() - _phxStart; continue;
                        }
                    }
                    if (b.isStretchedLaser) {
                        updateStretchedLaserState(b, dt);
                    }
                    if (isBulletExpired(b)) {
                        if (useFastRemove) { b._dead = true; _perfPhx += performance.now() - _phxStart; continue; }
                        bullets.splice(i, 1); _perfPhx += performance.now() - _phxStart; continue;
                    }
                    if (!b.isHeadDead) {
                        const _bVars = b.bulletState && b.bulletState.variables;
                        const _rawAcc = (_bVars && _bVars.accel !== undefined) ? _bVars.accel : ((_bVars && _bVars.acceleration !== undefined) ? _bVars.acceleration : (b.accel !== undefined ? b.accel : b.acceleration));
                        const _acc = (_rawAcc !== undefined && _rawAcc !== '' && _rawAcc !== null) ? Number(_rawAcc) : 0;
                        if (_acc !== 0 && !isNaN(_acc)) {
                            const _fStep = (Math.abs(dt * 60 - 1) < 1e-6) ? 1 : (dt * 60);
                            if (_bVars) {
                                _bVars.speed = (Number(_bVars.speed) || 0) + _acc * _fStep;
                                let _aRad = (Number(_bVars.angle) || 0) * Math.PI / 180;
                                if (b.bulletState.isPlayerSide) _aRad = -_aRad;
                                b.vx = Math.cos(_aRad) * _bVars.speed;
                                b.vy = Math.sin(_aRad) * _bVars.speed;
                            } else {
                                const _curSpd = Math.hypot(b.vx, b.vy);
                                const _aRad = Math.atan2(b.vy, b.vx);
                                const _newSpd = _curSpd + _acc * _fStep;
                                b.vx = Math.cos(_aRad) * _newSpd;
                                b.vy = Math.sin(_aRad) * _newSpd;
                            }
                        }
                        b.x += b.vx * dt; b.y += b.vy * dt;
                    }

                    // 実移動速度の計測（スクリプトで x/y を直接加算した分も含む）
                    // → 弾スプライトの自動向き(spriteAuto)とオートよけの弾速予測に使用
                    if (dt > 0) {
                        if (b._mpx !== undefined) {
                            const _mvx = (b.x - b._mpx) / dt, _mvy = (b.y - b._mpy) / dt;
                            if (Math.abs(_mvx) < 3000 && Math.abs(_mvy) < 3000) {
                                b._avx = _mvx; b._avy = _mvy;
                            }
                        }
                        b._mpx = b.x; b._mpy = b.y;
                    }
                    {
                        // spriteAngle = "auto" / spriteAuto = 1 : 実移動方向にスプライトを向ける
                        const _sv = b.bulletState && b.bulletState.variables;
                        if (_sv) {
                            let _auto = false;
                            const _sa = _sv.spriteAngle;
                            if (typeof _sa === 'string' && _sa.trim().replace(/^['"]|['"]$/g, '').toLowerCase() === 'auto') _auto = true;
                            else if (_sa !== undefined && _sa !== null && _sa === b._autoSpriteWritten) _auto = true;
                            if (_sv.spriteAuto !== undefined && _sv.spriteAuto !== null && _sv.spriteAuto !== '') {
                                _auto = !!Number(_sv.spriteAuto) || _sv.spriteAuto === true || _sv.spriteAuto === 'true';
                            }
                            if (_auto) {
                                let _vx = (b._avx !== undefined) ? b._avx : b.vx;
                                let _vy = (b._avy !== undefined) ? b._avy : b.vy;
                                if (Math.abs(_vx) > 1e-3 || Math.abs(_vy) > 1e-3) {
                                    let _deg = Math.atan2(_vy, _vx) * 180 / Math.PI;
                                    if (b.bulletState.isPlayerSide) _deg = -_deg;
                                    _sv.spriteAngle = _deg;
                                    b._autoSpriteWritten = _deg;
                                } else if (typeof _sa === 'string') {
                                    _sv.spriteAngle = (b._autoSpriteWritten !== undefined) ? b._autoSpriteWritten : 90;
                                    b._autoSpriteWritten = _sv.spriteAngle;
                                }
                            } else {
                                b._autoSpriteWritten = undefined;
                            }
                        }
                    }

                    let isOff = (b.x < 0 || b.x > PLAY_WIDTH || b.y < 0 || b.y > canvas.height);
                    if (isOff) {
                        b.offscreenTime = (b.offscreenTime || 0) + dt;
                    } else {
                        b.offscreenTime = 0;
                    }

                    let shouldDespawn = false;
                    if (b.isBombPiece) {
                        let maxY = canvas.height + 60;
                        if (b.y > maxY || b.y < -30 || b.x < -30 || b.x > PLAY_WIDTH + 30) {
                            shouldDespawn = true;
                        }
                    } else if (b.isStretchedLaser) {
                        // 引き延ばしレーザーは画面外から撃つこともあるため、寿命(laserElapsed)で消滅させる（極端な遠方のみガード）
                        if (b.x < -1500 || b.x > PLAY_WIDTH + 1500 || b.y < -1500 || b.y > _canvasH + 1500) {
                            shouldDespawn = true;
                        }
                    } else if (b.isCustom) {
                        // Custom spells: can go offscreen, keep active up to despawnTime (default 1.5) to prevent mobile lag
                        if (b.x < -500 || b.x > PLAY_WIDTH + 500 || b.y < -500 || b.y > _canvasH + 500) {
                            shouldDespawn = true;
                        } else if (b.offscreenTime >= _despawnLimit) {
                            shouldDespawn = true;
                        }
                    } else {
                        // Default spells and normal shots: despawn immediately when offscreen (with a small 30px visual margin; larger for giant idol shot)
                        const despawnMargin = b.isIdol ? ((b.drawSize || 192) * 0.6 + 20) : 30;
                        if (b.x < -despawnMargin || b.x > PLAY_WIDTH + despawnMargin || b.y < -despawnMargin || b.y > canvas.height + despawnMargin) {
                            shouldDespawn = true;
                        }
                    }

                    if (b.isTrail) {
                        if (!b.trailHistory) b.trailHistory = [];
                        if (!b.isHeadDead) {
                            b.trailHistory.unshift({ x: b.x, y: b.y, age: 0 });
                        }
                        let gT = (b.growTime !== undefined) ? Number(b.growTime) : 0.2;
                        let kT = (b.keepTime !== undefined) ? Number(b.keepTime) : 0.3;
                        let sT = (b.shrinkTime !== undefined) ? Number(b.shrinkTime) : 0.5;
                        let totalLife = Math.max(0.01, gT + kT + sT);

                        for (let k = b.trailHistory.length - 1; k >= 0; k--) {
                            b.trailHistory[k].age += dt;
                            if (b.trailHistory[k].age >= totalLife) {
                                b.trailHistory.splice(k, 1);
                            }
                        }

                        if (shouldDespawn) {
                            b.isHeadDead = true;
                            shouldDespawn = false;
                        }
                        if (b.isHeadDead && b.trailHistory.length === 0) {
                            shouldDespawn = true;
                        }
                    }

                    if (shouldDespawn) {
                        if (useFastRemove) { b._dead = true; _perfPhx += performance.now() - _phxStart; continue; }
                        bullets.splice(i, 1); _perfPhx += performance.now() - _phxStart; continue;
                    }

                    if (b.isBeam || b.isGungnir) { _perfPhx += performance.now() - _phxStart; continue; }
                    if (b.hitRadius === 0)        { _perfPhx += performance.now() - _phxStart; continue; }
                    _perfPhx += performance.now() - _phxStart;

                    // フェーズ③ 当たり判定
                    const _tc = performance.now();
                    // 遠距離コライドスキップ
                    if (!b.isBombPiece && !b.isLaser && !b.isTrail) {
                        const _dxP = b.x - player.x, _dyP = b.y - player.y;
                        const _dxC = b.x - cpu.x,    _dyC = b.y - cpu.y;
                        if (_dxP*_dxP + _dyP*_dyP > COLL_SKIP_SQ &&
                            _dxC*_dxC + _dyC*_dyC > COLL_SKIP_SQ) {
                            _collSkipped++; _perfCol += performance.now() - _tc; continue;
                        }
                    }

                    let bHitR = getBulletHitRadius(b);

                    if (b.isBombPiece) {
                        let distSq = (player.x - b.x) ** 2 + (player.y - b.y) ** 2;
                        if (distSq < (15 + b.radius) ** 2) {
                            player.bombPieces += b.pieceValue;
                            if (player.bombPieces >= 100) {
                                if (player.bombs < player.maxBombs) {
                                    player.bombs++;
                                } else {
                                    player.hp = Math.min(player.maxHp, player.hp + 20); // ボムMAXならHP回復
                                }
                                player.bombPieces -= 100;
                            }
                            bullets.splice(i, 1);
                            continue;
                        }
                    } else if (b.team === 'CPU') {
                        let isInv = _pInv;
                        if (isInv || b.isWarningLaser) {
                            continue;
                        }
                        let distSq;
                        if (b.isTrail) {
                            let history = b.trailHistory || [];
                            const trailInfo = computeTrailHitNodes(b);
                            const tNodes = trailInfo.nodes;

                            let isHit = false;
                            let isGraze = false;
                            let step = history.length > 20 ? 2 : 1;
                            for (let k = 0; k < history.length - 1; k += step) {
                                let kNext = Math.min(history.length - 1, k + step);
                                let p1 = history[k];
                                let p2 = history[kNext];
                                let r1Hit = tNodes[k].rHit;
                                let r2Hit = tNodes[kNext].rHit;
                                let r1Graze = tNodes[k].rGraze;
                                let r2Graze = tNodes[kNext].rGraze;
                                if (r1Graze <= 0.1 && r2Graze <= 0.1) continue;

                                let A = player.x - p1.x;
                                let B = player.y - p1.y;
                                let C = p2.x - p1.x;
                                let D = p2.y - p1.y;
                                let dot = A * C + B * D;
                                let lenSq = C * C + D * D;
                                let param = lenSq !== 0 ? dot / lenSq : -1;
                                if (param < 0) param = 0;
                                else if (param > 1) param = 1;

                                let cx = p1.x + param * C;
                                let cy = p1.y + param * D;
                                let rClosestHit = r1Hit + param * (r2Hit - r1Hit);
                                let rClosestGraze = r1Graze + param * (r2Graze - r1Graze);
                                let dSq = (player.x - cx) ** 2 + (player.y - cy) ** 2;
                                if (rClosestHit > 0.1 && dSq < (_pHitR + rClosestHit) ** 2) { isHit = true; break; }
                                if (!b.grazed && dSq < (_pGrazeR + rClosestGraze) ** 2) { isGraze = true; }
                            }
                            distSq = isHit ? 0 : (isGraze ? (_pHitR + bHitR) ** 2 + 1 : Infinity);
                        } else if (b.isLaser) {
                            if (b.isStretchedLaser) {
                                const slData = (bHitR > 0) ? getStretchedLaserEllipseHitData(b, bHitR) : null;
                                if (!slData) {
                                    distSq = Infinity;
                                } else {
                                    const isHit = isPointInAspectEllipse(player.x, player.y, _pHitR, slData);
                                    const isGraze = !b.grazed && isPointInAspectEllipse(player.x, player.y, _pGrazeR, slData);
                                    distSq = isHit ? 0 : (isGraze ? (_pHitR + bHitR) ** 2 + 1 : Infinity);
                                }
                            } else {
                                let x1 = b.x;
                                let y1 = b.y;
                                let x2, y2;
                                if (b.isCustomBeam && b.bulletState) {
                                    let rad = (b.bulletState.variables.angle || 0) * Math.PI / 180;
                                    if (b.bulletState.isPlayerSide) {
                                        rad = -rad;
                                    }
                                    x2 = b.x + Math.cos(rad) * 1200;
                                    y2 = b.y + Math.sin(rad) * 1200;
                                } else {
                                    let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                    let dx = b.vx / (speed || 1);
                                    let dy = b.vy / (speed || 1);
                                    let len = 80;
                                    x2 = b.x - dx * len;
                                    y2 = b.y - dy * len;
                                }
                                
                                let A = player.x - x1;
                                let B = player.y - y1;
                                let C = x2 - x1;
                                let D = y2 - y1;
                                
                                let dot = A * C + B * D;
                                let lenSq = C * C + D * D;
                                let param = -1;
                                if (lenSq !== 0) param = dot / lenSq;
                                
                                let xx, yy;
                                if (param < 0) {
                                    xx = x1;
                                    yy = y1;
                                } else if (param > 1) {
                                    xx = x2;
                                    yy = y2;
                                } else {
                                    xx = x1 + param * C;
                                    yy = y1 + param * D;
                                }
                                distSq = (player.x - xx) ** 2 + (player.y - yy) ** 2;
                            }
                        } else if (b.bulletImage === 'sword') {
                            // 剣弾の5点マルチサークル判定（プレイヤー）
                            let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                            let dx = b.vx / (speed || 1);
                            let dy = b.vy / (speed || 1);
                            let step = bHitR * 1.3;
                            
                            let isSwordHit = false;
                            let isSwordGraze = false;
                            for (let k = 0; k <= 4; k++) {
                                let cx = b.x + dx * (k * step);
                                let cy = b.y + dy * (k * step);
                                let dSq = (player.x - cx) ** 2 + (player.y - cy) ** 2;
                                if (dSq < (player.hitboxRadius + bHitR) ** 2) isSwordHit = true;
                                if (!b.grazed && dSq < (player.grazeRadius + bHitR) ** 2) isSwordGraze = true;
                            }
                            
                            distSq = isSwordHit ? 0 : (isSwordGraze ? (player.hitboxRadius + bHitR) ** 2 + 1 : Infinity);
                        } else {
                            let aspectData = getAspectBulletHitData(b, bHitR);
                            if (aspectData.isAspect) {
                                let isHit = isPointInAspectEllipse(player.x, player.y, _pHitR, aspectData);
                                let isGraze = !b.grazed && isPointInAspectEllipse(player.x, player.y, _pGrazeR, aspectData);
                                distSq = isHit ? 0 : (isGraze ? (_pHitR + bHitR) ** 2 + 1 : Infinity);
                            } else {
                                distSq = (player.x - b.x) ** 2 + (player.y - b.y) ** 2;
                            }
                        }
                        if (distSq < (_pHitR + bHitR) ** 2) {
                            let dmg = b.customDmg !== undefined ? b.customDmg : (b.isNormal ? 2 : 50);
                            if (!b.isNormal && _acLen2) {
                                dmg = Math.floor(dmg / 2);
                            }
                            // 攻撃側（CPU）のパッシブ補正
                            if (_cp8)  { dmg = Math.floor(dmg * 1.25); }
                            if (_cp14) { dmg = Math.floor(dmg * 1.10); } // 気炎万丈 (+10%)
                            if (_cp16) { dmg = Math.floor(dmg * 1.25); } // 背水の陣 (+25%)
                            if (_cp22) { dmg = Math.floor(dmg * 1.20); } // 憤怒の炎 (+20%)

                            // 防御側（PLAYER）のパッシブ補正
                            if (_pp1)                    dmg = Math.max(1, dmg - 20); // 被弾軽減
                            if (_pp15 && !b.isNormal)   dmg = Math.max(1, dmg - 15); // 弾幕結界
                            if (_pp17)                   dmg = Math.floor(dmg * 0.80); // 金剛結界 (-20%)

                            player.pendingDamage += dmg;
                            if (!player.recentHits) player.recentHits = [];
                            player.recentHits.push({ damage: dmg, timestamp: performance.now() });
                            player.hitLastTurn = true; // 被弾履歴
                            if (window.isBossPracticeMode) {
                                endBossPractice();
                                return;
                            }
                            // 食らいボム猶予タイマー開始（まだ動いていなければ6〜45フレーム）＆ピコ音再生
                            if (isCustomCardTesting && !(player.deathbombTimer > 0)) {
                                const deathbombFrames = Math.max(6, Math.min(45, Number(player.deathbombWindowFrames) || 20));
                                player.deathbombWindowFrames = Math.min(45, deathbombFrames + 5);
                                player.deathbombTimer = deathbombFrames / 60;
                                player.deathbombMaxTimer = deathbombFrames / 60;
                                if (window.soundManager && typeof window.soundManager.playPiko === 'function') {
                                    window.soundManager.playPiko();
                                } else if (window.playSound) {
                                    window.playSound('piko');
                                }
                            }

                            if (!isCustomCardTesting && !b.destroyResist) {
                                spawnShotHitEffect(b.x, b.y, b);
                                if (useFastRemove) { b._dead = true; continue; }
                                bullets.splice(i, 1); continue;
                            }
                        }
                        if (!b.grazed && distSq < (_pGrazeR + bHitR) ** 2) {
                            b.grazed = true; player.grazeCount++;
                            if (_pp6 && Math.random() < 0.5) {
                                player.pendingHeal += 1;
                            }

                            // p21 吸血の牙 (20グレイズごとにHP回復)
                            if (_pp21 && player.grazeCount % 20 === 0) {
                                player.pendingHeal += 10;
                                addBattleEffect("【吸血の牙】 HP回復量+10！", "#88ff88");
                            }

                            spawnBombPiece(b.x, b.y, 3);

                            // パッシブp5の判定 (500グレイズごとに回復に調整)
                            if (_pp5 && player.grazeCount % 500 === 0) {
                                if (player.bombs < player.maxBombs) player.bombs++;
                            }
                            // パッシブp10の判定 (1%でボム回復)
                            if (_pp10 && Math.random() < 0.01) {
                                if (player.bombs < player.maxBombs) {
                                    player.bombs++;
                                    addBattleEffect("【霊力還元】 ボムが1つ回復！", "#aaffaa");
                                }
                            }
                        }
                    } else if (b.team === 'PLAYER') {
                        if (b.isWarningLaser) {
                            continue;
                        }

                        const playerDmgCtx = {
                            _pp8, _pp14, _pp16, _pp22,
                            _cp1, _cp15, _cp17,
                            _acLen2, _cInv, _cEndure, _cHitR,
                            isMainShot: !!b.isNormal
                        };
                        const rawBulletDmg = b.customDmg !== undefined ? b.customDmg : (b.isNormal ? 5 : 40);

                        // life弾（耐久値つき敵弾）への当たり判定（攻撃が吸われる）
                        let hitLifeBullet = false;
                        let bHitR = b.hitRadius !== undefined ? Number(b.hitRadius) : (b.radius || 6);
                        for (let ebIdx = 0; ebIdx < bullets.length; ebIdx++) {
                            let eb = bullets[ebIdx];
                            if (!eb || eb === b || eb._dead || eb.team === 'PLAYER' || !eb.isLifeBullet || eb.health <= 0) continue;
                            const isPierce = !!(b.isSlash || b.isPiercing);
                            if (isPierce && b.hitTargets && b.hitTargets.has(eb)) continue;
                            let ebHitR = eb.hitRadius !== undefined ? Number(eb.hitRadius) : (eb.radius || 6);
                            let isHitLB = b.isSlash
                                ? isTargetInPlayerSlash(b, eb.x, eb.y, ebHitR)
                                : (((eb.x - b.x) ** 2 + (eb.y - b.y) ** 2) < (ebHitR + bHitR) ** 2);
                            if (isHitLB) {
                                applyPlayerDamageToLifeBullet(eb, rawBulletDmg, b, playerDmgCtx);
                                if (isPierce) {
                                    if (b.hitTargets) b.hitTargets.add(eb);
                                    spawnShotHitEffect(eb.x, eb.y, b);
                                    continue;
                                }
                                hitLifeBullet = true;
                                break;
                            }
                        }
                        if (hitLifeBullet) {
                            spawnShotHitEffect(b.x, b.y, b);
                            if (b.isMissile || b.isIdol) {
                                triggerPlayerMissileExplosion(b, playerDmgCtx);
                            }
                            if (b.isSnakeShot) {
                                b.isHeadDead = true;
                                b.hitRadius = 0;
                                continue;
                            }
                            if (useFastRemove) { b._dead = true; continue; }
                            bullets.splice(i, 1); continue;
                        }

                        if (_cInv || _cEndure) {
                            continue;
                        }
                        const _bossTargets = getActiveBossUnits();
                        let _bulletConsumed = false;
                        for (let _bti = 0; _bti < _bossTargets.length; _bti++) {
                            const _tb = _bossTargets[_bti];
                            const _tbHitR = (typeof _tb.hitboxRadius === 'number') ? _tb.hitboxRadius : _cHitR;
                            const _tbGrazeR = (typeof _tb.grazeRadius === 'number') ? _tb.grazeRadius : _cGrazeR;
                            const _tbKey = _tb.bossKey || 'CPU';
                            let distSq;
                            if (b.isTrail && !b.isSnakeShot) {
                                let history = b.trailHistory || [];
                                const trailInfo = computeTrailHitNodes(b);
                                const tNodes = trailInfo.nodes;

                                let isHit = false;
                                let step = history.length > 20 ? 2 : 1;
                                for (let k = 0; k < history.length - 1; k += step) {
                                    let kNext = Math.min(history.length - 1, k + step);
                                    let p1 = history[k];
                                    let p2 = history[kNext];
                                    let r1 = tNodes[k].rHit;
                                    let r2 = tNodes[kNext].rHit;
                                    if (r1 <= 0.1 && r2 <= 0.1) continue;
                                    let A = _tb.x - p1.x;
                                    let B = _tb.y - p1.y;
                                    let C = p2.x - p1.x;
                                    let D = p2.y - p1.y;
                                    let dot = A * C + B * D;
                                    let lenSq = C * C + D * D;
                                    let param = lenSq !== 0 ? dot / lenSq : -1;
                                    if (param < 0) param = 0;
                                    else if (param > 1) param = 1;

                                    let cx = p1.x + param * C;
                                    let cy = p1.y + param * D;
                                    let rClosest = r1 + param * (r2 - r1);
                                    let dSq = (_tb.x - cx) ** 2 + (_tb.y - cy) ** 2;
                                    if (rClosest > 0.1 && dSq < (_tbHitR + rClosest) ** 2) { isHit = true; break; }
                                }
                                distSq = isHit ? 0 : Infinity;
                            } else if (b.isLaser) {
                                if (b.isStretchedLaser) {
                                    const slData = (bHitR > 0) ? getStretchedLaserEllipseHitData(b, bHitR) : null;
                                    if (!slData) {
                                        distSq = Infinity;
                                    } else {
                                        distSq = isPointInAspectEllipse(_tb.x, _tb.y, _tbHitR, slData) ? 0 : Infinity;
                                    }
                                } else {
                                    let x1 = b.x;
                                    let y1 = b.y;
                                    let x2, y2;
                                    if (b.isCustomBeam && b.bulletState) {
                                        let rad = (b.bulletState.variables.angle || 0) * Math.PI / 180;
                                        if (b.bulletState.isPlayerSide) {
                                            rad = -rad;
                                        }
                                        x2 = b.x + Math.cos(rad) * 1200;
                                        y2 = b.y + Math.sin(rad) * 1200;
                                    } else {
                                        let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                        let dx = b.vx / (speed || 1);
                                        let dy = b.vy / (speed || 1);
                                        let len = 80;
                                        x2 = b.x - dx * len;
                                        y2 = b.y - dy * len;
                                    }
                                    
                                    let A = _tb.x - x1;
                                    let B = _tb.y - y1;
                                    let C = x2 - x1;
                                    let D = y2 - y1;
                                    
                                    let dot = A * C + B * D;
                                    let lenSq = C * C + D * D;
                                    let param = -1;
                                    if (lenSq !== 0) param = dot / lenSq;
                                    
                                    let xx, yy;
                                    if (param < 0) {
                                        xx = x1;
                                        yy = y1;
                                    } else if (param > 1) {
                                        xx = x2;
                                        yy = y2;
                                    } else {
                                        xx = x1 + param * C;
                                        yy = y1 + param * D;
                                    }
                                    distSq = (_tb.x - xx) ** 2 + (_tb.y - yy) ** 2;
                                }
                            } else if (b.bulletImage === 'sword') {
                                // 剣弾 of 5点マルチサークル判定（CPU）
                                let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                let dx = b.vx / (speed || 1);
                                let dy = b.vy / (speed || 1);
                                let step = bHitR * 1.3;
                                
                                let isSwordHit = false;
                                for (let k = 0; k <= 4; k++) {
                                    let cx = b.x + dx * (k * step);
                                    let cy = b.y + dy * (k * step);
                                    let dSq = (_tb.x - cx) ** 2 + (_tb.y - cy) ** 2;
                                    if (dSq < (_tbHitR + bHitR) ** 2) {
                                        isSwordHit = true;
                                        break;
                                    }
                                }
                                distSq = isSwordHit ? 0 : Infinity;
                            } else if (b.isSlash) {
                                distSq = isTargetInPlayerSlash(b, _tb.x, _tb.y, _tbHitR) ? 0 : Infinity;
                            } else {
                                let aspectData = getAspectBulletHitData(b, bHitR);
                                if (aspectData.isAspect) {
                                    let isHit = isPointInAspectEllipse(_tb.x, _tb.y, _tbHitR, aspectData);
                                    distSq = isHit ? 0 : Infinity;
                                } else {
                                    distSq = (_tb.x - b.x) ** 2 + (_tb.y - b.y) ** 2;
                                }
                            }
                            if (distSq < (_tbHitR + bHitR) ** 2) {
                                const isPierce = !!(b.isSlash || b.isPiercing);
                                const hitPosX = b.isSlash ? _tb.x : b.x;
                                const hitPosY = b.isSlash ? _tb.y : b.y;
                                if (isPierce && b.hitTargets && b.hitTargets.has(_tbKey)) {
                                    // Already pierced/cleaved this boss once
                                } else {
                                    applyPlayerDamageToBoss(_tb, rawBulletDmg, b, playerDmgCtx, hitPosX, hitPosY);
                                    if (isPierce) {
                                        if (b.hitTargets) b.hitTargets.add(_tbKey);
                                    } else {
                                        if (b.isMissile || b.isIdol) {
                                            triggerPlayerMissileExplosion(b, playerDmgCtx);
                                        }
                                        if (b.isSnakeShot) {
                                            b.isHeadDead = true;
                                            b.hitRadius = 0;
                                            _bulletConsumed = true;
                                            break;
                                        }
                                        if (useFastRemove) { b._dead = true; _bulletConsumed = true; break; }
                                        bullets.splice(i, 1); _bulletConsumed = true; break;
                                    }
                                }
                            }
                            if (!b.grazed && distSq < (_tbGrazeR + bHitR) ** 2) {
                                b.grazed = true; _tb.grazeCount++;
                                if (_tb === cpu) {
                                    if (_cp6 && Math.random() < 0.5) {
                                        cpu.pendingHeal += 1;
                                    }
                                    if (_cp21 && cpu.grazeCount % 20 === 0) {
                                        cpu.pendingHeal += 10;
                                        addBattleEffect("【吸血の牙】 相手のHP回復量+10！", "#ffaacc");
                                    }
                                    if (_cp5 && cpu.grazeCount % 500 === 0) {
                                        if (cpu.bombs < cpu.maxBombs) cpu.bombs++;
                                    }
                                    if (_cp10 && Math.random() < 0.01) {
                                        if (cpu.bombs < cpu.maxBombs) {
                                            cpu.bombs++;
                                            addBattleEffect("【霊力還元】 相手のボムが回復！", "#ff8888");
                                        }
                                    }
                                }
                            }
                        }
                        if (_bulletConsumed) continue;
                    }
                }
                // 弾ループの最後: 残存弾を先頭から詰める
                // 最後の弾の当たり判定後に _perfCol に加算する残りの performance.now()は巣なので略
                if (useFastRemove) {
                    let writeIdx = 0;
                    for (let i = 0; i < bullets.length; i++) {
                        if (!bullets[i]._dead) bullets[writeIdx++] = bullets[i];
                    }
                    bullets.length = writeIdx;
                }
                applyPendingBulletLayerChanges();
                const _bltTotalMs = performance.now() - tBulletStart;
                window.perfBullet     = (window.perfBullet  || 0) + _bltTotalMs;
                window.perfBltUpd     = (window.perfBltUpd  || 0) + _perfUpd;
                window.perfBltPhx     = (window.perfBltPhx  || 0) + _perfPhx;
                window.perfBltCol     = (window.perfBltCol  || 0) + _perfCol;
                window.perfBltUpdN    = _updCount;   // おこの弾数
                window.perfBltSkipped = _collSkipped;
                window.perfBltUpdAot  = (window.perfBltUpdAot || 0) + _perfUpdAot;
                window.perfBltUpdInt  = (window.perfBltUpdInt || 0) + _perfUpdInt;
                window.perfBltUpdAotN = _updAotCount;
                window.perfBltUpdIntN = _updIntCount;
            }

            if (isCustomCardTesting) {
                // 被弾無敵時間の更新
                if (typeof window.playerInvincibleTimer === 'number' && window.playerInvincibleTimer > 0) {
                    window.playerInvincibleTimer -= dt;
                    player.pendingDamage = 0; // 無敵中はダメージを無効化
                    player.deathbombTimer = 0; // 無敵中は食らいボム猶予不要
                }

                // 開発者無敵モード中はダメージを常時ゼロ（deathbombTimerは残して被弾サークル表示を維持）
                if (window.devInvincibleMode) {
                    player.pendingDamage = 0;
                    // deathbombTimer は消さない → 被弾タイミングの可視化を維持
                }

                // 食らいボム猶予タイマーのカウントダウン
                if (player.deathbombTimer > 0) {
                    player.deathbombTimer -= dt;
                    if (player.deathbombTimer < 0) player.deathbombTimer = 0;
                }

                // 復活後ボム禁止タイマーのカウントダウン
                if (player.bombLockTimer > 0) {
                    player.bombLockTimer -= dt;
                    if (player.bombLockTimer < 0) player.bombLockTimer = 0;
                }


                // ショット着弾・耐久弾破壊パーティクルの更新
                updateGameHitParticles(dt);

                // 耐えた時の小さな爆発パーティクルの更新
                if (window.miniExplosionEffect) {
                    window.miniExplosionEffect.forEach(p => {
                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                        p.life -= dt;
                        p.alpha = Math.max(0, p.life / p.maxLife);
                    });
                    window.miniExplosionEffect = window.miniExplosionEffect.filter(p => p.life > 0);
                    if (window.miniExplosionEffect.length === 0) window.miniExplosionEffect = null;
                }

                // 衝撃波（波紋）の更新と当たり判定による弾消去（回転処理付き）
                if (window.miniExplosionShockwave) {
                    let sw = window.miniExplosionShockwave;
                    sw.r += sw.speed * dt;
                    if (typeof sw.maxR === 'number' && sw.r > sw.maxR) sw.r = sw.maxR;
                    sw.life -= dt;
                    sw.angle = (sw.angle || 0) + 3.5 * dt; // 毎秒回転
                    
                    bullets = bullets.filter(b => {
                        const isLaserOrBeam = b.isLaser || b.isBeam || b.isWarningLaser || b.isCustomBeam || b.isGungnir;
                        if (b.team === 'PLAYER') return true; // 自機の弾はボム衝撃波で消さない
                        let dist = Math.sqrt((b.x - sw.x) ** 2 + (b.y - sw.y) ** 2);
                        let bHitR = getBulletHitRadius(b);
                        let inRange = (dist <= sw.r + bHitR);

                        if (inRange && b.isLifeBullet && b.health > 0) {
                            let bombDmg = 250 * dt; // ボムの持続ダメージ
                            b.health = Math.max(0, b.health - bombDmg);
                            if (b.bulletState && b.bulletState.variables) {
                                b.bulletState.variables.health = b.health;
                                b.bulletState.variables.hp = b.health;
                            }
                            if (b.health <= 0) {
                                handleLifeBulletDestroyed(b);
                                if (!b._hasRunDestroyScript) {
                                    b._hasRunDestroyScript = true;
                                    b.isDestroyed = true;
                                    if (b.bulletState && b.bulletState.variables) {
                                        b.bulletState.variables.isDestroyed = true;
                                        b.bulletState.variables.destroyed = true;
                                        b.bulletState.variables.is_destroyed = true;
                                    }
                                    let updateFn = (typeof b.update === 'function') ? b.update : b._origUpdate;
                                    if (typeof updateFn === 'function') {
                                        try { updateFn(b, 0); } catch(e) {}
                                    }
                                }
                                return false; // 破壊消滅
                            }
                            return true; // 耐久が残っていれば耐える
                        }

                        if (isLaserOrBeam || b.destroyResist) return true;
                        return !inRange;
                    });

                    // ボムの範囲内の敵（ボス・CPU）に毎秒100ダメージ
                    if (isCustomCardTesting && window.isBossMode && !window.isEnduranceSpell && !customCardDeathEffect && !window.customCardClearEffect && (!window.spellTransitionTimer || window.spellTransitionTimer <= 0)) {
                        const _bombBossTargets = getActiveBossUnits();
                        for (let _bbi = 0; _bbi < _bombBossTargets.length; _bbi++) {
                            const _bb = _bombBossTargets[_bbi];
                            let bossHitR = (typeof _bb.hitboxRadius === 'number') ? _bb.hitboxRadius : 20;
                            let distBoss = Math.sqrt((_bb.x - sw.x) ** 2 + (_bb.y - sw.y) ** 2);
                            if (distBoss <= sw.r + bossHitR) {
                                let bombDmg = 100 * dt;
                                _bb.hp = Math.max(0, _bb.hp - bombDmg);

                                if (window.playSound && _bb.hp > 0) {
                                    let now = performance.now();
                                    if (!_bb.lastDamageSETime || now - _bb.lastDamageSETime >= 100) {
                                        _bb.lastDamageSETime = now;
                                        let hpRatio = _bb.maxHp > 0 ? (_bb.hp / _bb.maxHp) : 1.0;
                                        window.playSound(hpRatio <= 0.10 ? 'se_damage01' : 'se_damage00');
                                    }
                                }

                                if (_bb.hp <= 0) {
                                    handleSingleBossUnitDefeated(_bb, true);
                                }
                            }
                        }
                    }
                    
                    if (sw.life <= 0) {
                        window.miniExplosionShockwave = null;
                    }
                }

                // スペル撃破・時間切れ後の1.5秒待機インターバル進行
                if (window.spellTransitionTimer && window.spellTransitionTimer > 0) {
                    window.spellTransitionTimer -= dt;
                    if (window.spellTransitionTimer <= 0) {
                        window.spellTransitionTimer = 0;
                        window.spellClearResult = null;
                        if (!window.isBossPracticeMode && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss' && typeof currentBoss !== 'undefined' && currentBoss && typeof currentBossSpellIndex === 'number' && currentBossSpellIndex + 1 < (currentBoss.spells || []).length) {
                            if (typeof playBossBattle === 'function') {
                                playBossBattle(currentBossIndex, currentBossSpellIndex + 1, true);
                            }
                        } else {
                            triggerCustomCardClear();
                        }
                        return;
                    }
                    return; // 1.5秒の間は被弾・射撃・タイマー減少等を停止
                }

                // クリアエフェクト進行中はタイマーを減らして待つ
                if (window.customCardClearEffect) {
                    window.customCardClearEffect.elapsed = (window.customCardClearEffect.elapsed || 0) + dt;
                    // お祝いの虹色パーティクルを更新
                    window.customCardClearEffect.particles.forEach(p => {
                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                        p.vy += p.gravity * dt; // 重力
                        p.life -= dt;
                        p.alpha = Math.max(0, p.life / p.maxLife);
                    });
                    window.customCardClearEffect.particles = window.customCardClearEffect.particles.filter(p => p.life > 0);
                    // タップ5回で終了
                    if (window.customCardClearEffect.tapCount >= 5) {
                        window.customCardClearEffect = null;
                        endCustomCardTest(true);
                        return 'ended';
                    }
                    return; // エフェクト中は他の処理をスキップ
                }

                // 死亡エフェクト進行中はタイマーを減らして待つ
                if (customCardDeathEffect) {
                    customCardDeathEffect.timer -= dt;
                    // パーティクルを更新
                    customCardDeathEffect.particles.forEach(p => {
                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                        p.vy += 200 * dt; // 重力
                        p.life -= dt;
                        p.alpha = Math.max(0, p.life / p.maxLife);
                    });
                    customCardDeathEffect.particles = customCardDeathEffect.particles.filter(p => p.life > 0);
                    if (customCardDeathEffect.timer <= 0) {
                        customCardDeathEffect = null;
                        endCustomCardTest(false);
                        return 'ended';
                    }
                    return; // エフェクト中はダメージ判定・終了チェックをスキップ
                }

                if (player.pendingDamage > 0 && !(player.deathbombTimer > 0) && !window.devInvincibleMode) {
                    if (window.playSound) {
                        window.playSound('se_pldead00');
                    }
                    if (typeof window.playerMissCount !== 'number') {
                        window.playerMissCount = 0;
                    }
                    if (window.isBossMode) {
                        window.spellMissCount = (window.spellMissCount || 0) + 1;
                        window.spellBonusFailed = true;
                        window.spellCurrentBonus = 0;
                    }
                    
                    let maxMisses = (typeof window.playerMaxMisses === 'number') ? window.playerMaxMisses : 2;
                    if (window.playerMissCount < maxMisses) {
                        window.playerMissCount++;
                        
                        if (window.isBossMode) {
                            const isBossBattle = (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss');
                            player.pendingDamage = 0;
                            window.playerInvincibleTimer = 4.0; // ボス戦は無敵時間4秒
                            if (isBossBattle) {
                                player.bombs = 2; // ボス戦のみ被弾時に残ボム破棄＆新たに2個付与
                                bullets = bullets.filter(b => {
                                    const isLaserOrBeam = b.isLaser || b.isBeam || b.isWarningLaser || b.isCustomBeam || b.isGungnir;
                                    return isLaserOrBeam || b.destroyResist;
                                });
                                magicCircles.length = 0;
                            }
                            
                            // 0.5秒間はその場に演出を出し、その後下からにょきっと復活
                            let hitX = player.x;
                            let hitY = player.y;
                            player.respawnDelay = 0.5;
                            player.respawnTimer = 0.6;
                            player.bombLockTimer = 2.1; // リスポーン中(1.1s)〜復活後1秒までボム禁止
                            player.respawnStartY = canvas.height + 40;
                            player.respawnTargetY = canvas.height * 0.8;
                            player.x = PLAY_WIDTH / 2;
                            player.y = player.respawnStartY;
                            player.targetX = player.x;
                            player.targetY = player.respawnTargetY;
                            
                            // 大きめの火花エフェクト
                            let particles = [];
                            for (let i = 0; i < 50; i++) {
                                let angle = Math.random() * Math.PI * 2;
                                let speed = 80 + Math.random() * 280;
                                particles.push({
                                    x: hitX,
                                    y: hitY,
                                    vx: Math.cos(angle) * speed,
                                    vy: Math.sin(angle) * speed,
                                    life: 0.5 + Math.random() * 0.4,
                                    maxLife: 0.5 + Math.random() * 0.4,
                                    alpha: 1,
                                    r: 6 + Math.random() * 8,
                                    color: Math.random() < 0.5 ? '#ff3344' : '#ffcc00'
                                });
                            }
                            window.miniExplosionEffect = particles;
                            window.miniExplosionShockwave = null;
                        } else {
                            // 既存のスペルテストプレイの元の被弾耐え処理（SEなし）
                            player.pendingDamage = 0;
                            window.playerInvincibleTimer = 1.5;
                            let particles = [];
                            for (let i = 0; i < 30; i++) {
                                let angle = Math.random() * Math.PI * 2;
                                let speed = 50 + Math.random() * 180;
                                particles.push({
                                    x: player.x, y: player.y,
                                    vx: Math.cos(angle) * speed,
                                    vy: Math.sin(angle) * speed,
                                    life: 0.3 + Math.random() * 0.3,
                                    maxLife: 0.3 + Math.random() * 0.3,
                                    alpha: 1,
                                    r: 2 + Math.random() * 4,
                                    color: '#00ffff'
                                });
                            }
                            window.miniExplosionEffect = particles;
                            window.miniExplosionShockwave = {
                                x: player.x,
                                y: player.y,
                                r: 10,
                                maxR: 200,
                                speed: 380,
                                life: 0.5
                            };
                            bullets = bullets.filter(b => {
                                const isLaserOrBeam = b.isLaser || b.isBeam || b.isWarningLaser || b.isCustomBeam || b.isGungnir;
                                if (isLaserOrBeam || b.destroyResist) return true;
                                let dist = Math.sqrt((b.x - player.x) ** 2 + (b.y - player.y) ** 2);
                                return dist > 200;
                            });
                        }
                    } else {
                        // 死亡エフェクト開始（3秒） - ゲームオーバー時は画面全体の弾を消さない
                        if (window.isBossMode) {
                            if (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.id && typeof updateBossHighScore === 'function') {
                                updateBossHighScore(currentBoss.id, window.totalScore || 0);
                            }
                        }
                        let particles = [];
                        for (let i = 0; i < 60; i++) {
                            let angle = Math.random() * Math.PI * 2;
                            let speed = 80 + Math.random() * 300;
                            particles.push({
                                x: player.x, y: player.y,
                                vx: Math.cos(angle) * speed,
                                vy: Math.sin(angle) * speed - 150,
                                life: 0.8 + Math.random() * 1.5,
                                maxLife: 0.8 + Math.random() * 1.5,
                                alpha: 1,
                                r: 3 + Math.random() * 6,
                                hue: Math.random() * 60 // 赤〜オレンジ
                            });
                        }
                        customCardDeathEffect = { timer: 3.0, particles };
                    }
                }
                // スクリプト操作等も含めたボス戦モードの敵HP0による撃破チェック
                if (isCustomCardTesting && window.isBossMode && !window.isEnduranceSpell) {
                    if (typeof cpu !== 'undefined' && cpu && cpu.hp <= 0 && !cpu.defeated) {
                        handleSingleBossUnitDefeated(cpu, false);
                    }
                    if (window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp <= 0 && !cpu2.defeated) {
                        handleSingleBossUnitDefeated(cpu2, false);
                    }
                    if (areAllBossesDefeated()) {
                        handleBossDefeat(false);
                    }
                }

                // actionTimer が切れた時の処理
                if (actionTimer <= 0 && !customCardDeathEffect && !window.customCardClearEffect) {
                    if (window.cardSharedVars && window.cardSharedVars.timeScale !== undefined) {
                        window.cardSharedVars.timeScale = 1;
                    }
                    window.currentTimeScale = 1;
                    if (window.isBossMode) {
                        let currentCardObj = (typeof activeCards !== 'undefined' && activeCards && activeCards[0]) ? activeCards[0] : null;
                        let isNonSpell = !currentCardObj || !currentCardObj.name || !currentCardObj.name.trim();

                        if (isNonSpell) {
                            // 通常弾幕の時間切れ: 弾消し＆即座に次のスペカへ！
                            bullets.length = 0;
                            magicCircles.length = 0;
                            if (window.playSound) window.playSound('se_tan00');
                            if (!window.isBossPracticeMode && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss' && typeof currentBoss !== 'undefined' && currentBoss && typeof currentBossSpellIndex === 'number' && currentBossSpellIndex + 1 < (currentBoss.spells || []).length) {
                                if (typeof playBossBattle === 'function') {
                                    playBossBattle(currentBossIndex, currentBossSpellIndex + 1, true);
                                }
                            } else {
                                triggerCustomCardClear();
                            }
                            return;
                        } else {
                            // スペルカードの時間切れ
                            if (!window.spellTransitionTimer || window.spellTransitionTimer <= 0) {
                                bullets.length = 0;
                                magicCircles.length = 0;
                                window.spellTransitionTimer = 1.5;
                                let cardDur = (activeCards && activeCards[0] && activeCards[0].duration !== undefined) ? (Number(activeCards[0].duration) || 30) : 30;

                                if (window.isEnduranceSpell || window.isS2Danmaku) {
                                    // 耐久スペル / S2弾幕: 時間切れ耐えきりでボーナス獲得
                                    let maxB = window.spellMaxBonus || 10000000;
                                    let awarded = window.isEnduranceSpell ? maxB : Math.floor(maxB * 0.3);
                                    window.spellBonusFailed = false;
                                    window.spellCurrentBonus = awarded;
                                    window.spellClearResult = { type: 'GET', bonus: awarded, timer: 1.5, clearTime: cardDur, duration: cardDur, isTimeout: true };
                                    window.totalScore = (window.totalScore || 0) + awarded;
                                    if (window.playSound) {
                                        window.playSound('se_tan00');
                                        window.playSound('se_cardget');
                                    }
                                } else {
                                    window.spellBonusFailed = true;
                                    window.spellCurrentBonus = 0;
                                    window.spellClearResult = { type: 'FAILED', timer: 1.5, clearTime: cardDur, duration: cardDur, isTimeout: true };
                                    if (window.playSound) {
                                        window.playSound('se_tan00');
                                        window.playSound('se_fault');
                                    }
                                }
                            }
                        }
                    } else {
                        // 既存のスペルテストプレイ: 時間切れ時は即座に全弾消去してクリアへ移行
                        bullets.length = 0;
                        magicCircles.length = 0;
                        triggerCustomCardClear();
                    }
                }
            }
        }

        function checkDeath() {
            // パッシブ p7：豊穣の守り（HPが25%以下になったとき、一度だけHPを300回復）
            if (turnCount > 1) {
                if (player.hp > 0 && player.hp <= player.maxHp * 0.25 && player.passives.includes('p7') && !player.p7Triggered) {
                    player.hp = Math.min(player.maxHp, player.hp + 300);
                    player.p7Triggered = true;
                    addBattleEffect("【豊穣の守り】 PLAYER: HPが300自動回復！", "#55ff55");
                }
                if (cpu.hp > 0 && cpu.hp <= cpu.maxHp * 0.25 && cpu.passives.includes('p7') && !cpu.p7Triggered) {
                    cpu.hp = Math.min(cpu.maxHp, cpu.hp + 300);
                    cpu.p7Triggered = true;
                    let oppLabel = isOnlineMode ? "ENEMY" : "CPU";
                    addBattleEffect(`【豊穣の守り】 ${oppLabel}: HPが300自動回復！`, "#ff5555");
                }
            }

            if (player.hp <= 0 || cpu.hp <= 0) {
                gameState = 'RESULT';
                battleOverlay.classList.remove('hidden');
                handContainer.innerHTML = '';
                phaseText.textContent = player.hp <= 0 ? "YOU LOSE..." : "YOU WIN!!";
                phaseText.style.color = player.hp <= 0 ? "#ff5555" : "#55ff55";

                const btn = document.createElement('button');
                btn.className = 'hand-btn'; btn.textContent = 'タイトルに戻る';
                btn.onclick = () => {
                    isGameRunning = false;
                    battleOverlay.classList.add('hidden');
                    document.getElementById('titleScreen').style.display = 'flex';
                    showScreen('screen-menu');
                };
                handContainer.appendChild(btn);
            }
        }

        function draw() {
            ctx.save(); // 画面揺れ用のカメラ状態保存
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
            if (screenShakeAmount > 0) {
                let dx = (Math.random() - 0.5) * screenShakeAmount;
                let dy = (Math.random() - 0.5) * screenShakeAmount;
                ctx.translate(dx, dy);
            }

            ctx.clearRect(0, 0, PLAY_WIDTH, canvas.height);
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, PLAY_WIDTH, canvas.height);

            // ── プレイ領域の境界線（東方風のゲーム枠 ＆ 下部外枠スペース） ──────
            {
                const W = PLAY_WIDTH;
                const H = canvas.height;
                const playBottom = H - 24; // 下部にエネミーマーカー用の外枠領域を確保
                const t = performance.now();

                // 2D疑似3D背景プリセットの描画
                const _activeBgPreset = (typeof activeCards !== 'undefined' && activeCards && activeCards[0] && activeCards[0].bg) ? activeCards[0].bg : 'none';
                const _bgBrightness = (typeof window.bg3dBrightnessSetting === 'number' ? window.bg3dBrightnessSetting : 70) / 100;
                const _bgTimeSec = (typeof window.currentCardSecond === 'number' && isCustomCardTesting) ? window.currentCardSecond : (t / 1000);
                let _bg3dDrawn = false;
                if (_activeBgPreset && _activeBgPreset !== 'none' && typeof window.drawPseudo3DBackground === 'function') {
                    _bg3dDrawn = window.drawPseudo3DBackground(ctx, _activeBgPreset, W, playBottom, _bgTimeSec, _bgBrightness);
                }

                ctx.save();

                // 下枠フレームの背景（外枠スペース）
                ctx.fillStyle = '#06060c';
                ctx.fillRect(0, playBottom, W, 24);

                // 薄いグリッド線（3D背景オフ時は標準、オン時は控えめに描画）
                ctx.strokeStyle = _bg3dDrawn ? 'rgba(255,255,255,0.012)' : 'rgba(255,255,255,0.03)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                const cols = 4, rows = 6;
                for (let i = 1; i < cols; i++) {
                    const x = W / cols * i;
                    ctx.moveTo(x, 0); ctx.lineTo(x, playBottom);
                }
                for (let j = 1; j < rows; j++) {
                    const y = playBottom / rows * j;
                    ctx.moveTo(0, y); ctx.lineTo(W, y);
                }
                ctx.stroke();

                // 四辺のボーダー（アニメーションするグロー）
                const glow = 0.55 + 0.2 * Math.sin(t / 800);
                ctx.lineWidth = 2;
                ctx.strokeStyle = `rgba(120, 200, 255, ${glow})`;
                ctx.shadowColor = 'rgba(100, 180, 255, 0.8)';
                ctx.shadowBlur = 8;
                ctx.strokeRect(1, 1, W - 2, playBottom - 2);

                // 四隅のコーナーマーカー（L字）
                const cLen = 18, cW = 3;
                ctx.lineWidth = cW;
                ctx.strokeStyle = `rgba(180, 230, 255, ${0.7 + 0.3 * Math.sin(t / 500)})`;
                ctx.shadowColor = 'rgba(120, 200, 255, 1.0)';
                ctx.shadowBlur = 10;
                // 左上
                ctx.beginPath(); ctx.moveTo(0, cLen); ctx.lineTo(0, 0); ctx.lineTo(cLen, 0); ctx.stroke();
                // 右上
                ctx.beginPath(); ctx.moveTo(W - cLen, 0); ctx.lineTo(W, 0); ctx.lineTo(W, cLen); ctx.stroke();
                // 左下
                ctx.beginPath(); ctx.moveTo(0, playBottom - cLen); ctx.lineTo(0, playBottom); ctx.lineTo(cLen, playBottom); ctx.stroke();
                // 右下
                ctx.beginPath(); ctx.moveTo(W - cLen, playBottom); ctx.lineTo(W, playBottom); ctx.lineTo(W, playBottom - cLen); ctx.stroke();

                ctx.shadowBlur = 0;
                ctx.restore();
            }

            const blurScale = 0; // shadowBlur is disabled for performance
            let tDrawBStart = performance.now();
            const _drawNow = tDrawBStart; // performance.now() をループ外で1回だけキャッシュ

            // ── 弾の描画：自機弾（PLAYER）を先に描画し、相手弾が必ず上位レイヤーになるようにする ──
            let _hasPlayerBullets = false;
            for (let _chk = 0; _chk < bullets.length; _chk++) {
                if (bullets[_chk].team === 'PLAYER') {
                    _hasPlayerBullets = true;
                    break;
                }
            }
            const _startTeamPass = _hasPlayerBullets ? 0 : 1;
            for (let _teamPass = _startTeamPass; _teamPass < 2; _teamPass++) {
                const _wantPlayer = (_teamPass === 0);

            // ── 光弾・光式怨霊のオーラ（グロー）を先行して描画（加算合成＋揺らぎエフェクト） ──
            // 最適化: 事前の bullets.some() 全走査を排除し、最初の対象弾が見つかった時点で lighter モードを開始
            let _auraPassStarted = false;
            for (let _li = 0; _li < bullets.length; _li++) {
                const b = bullets[_li];
                if (b.radius <= 0) continue;
                if ((b.team === 'PLAYER') !== _wantPlayer) continue;
                const isLightB = (b.bulletImage === 'light');
                const isOnryouB = !isLightB && (isOnryouBulletKey(b.bulletImage) && isLightOnryouBulletKey(b.bulletImage));
                if (!isLightB && !isOnryouB) continue;

                if (!_auraPassStarted) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter'; // 加算合成で光っぽく繋げる
                    _auraPassStarted = true;
                }

                if (isLightB) {
                    // 変数から光の範囲 (auraRange) と強さ (auraIntensity) を高速取得（空振り走査を完全排除）
                    let auraRangeVal = 2.75;
                    let auraIntensityVal = 1.0;
                    let auraTransVal = 0;
                    const bVars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    if (bVars) {
                        const vr = bVars.auraRange !== undefined ? bVars.auraRange : bVars.aurarange;
                        if (vr !== undefined && vr !== null) auraRangeVal = parseFloat(vr) || 0;
                        const vi = bVars.auraIntensity !== undefined ? bVars.auraIntensity : bVars.auraintensity;
                        if (vi !== undefined && vi !== null) auraIntensityVal = parseFloat(vi) || 0;
                        const vt = bVars.transparency !== undefined ? bVars.transparency : bVars.alpha;
                        if (vt !== undefined && vt !== null) auraTransVal = parseFloat(vt) || 0;
                    } else if (b.transparency !== undefined) {
                        auraTransVal = parseFloat(b.transparency) || 0;
                    }
                    if (isNaN(auraTransVal)) auraTransVal = 0;
                    auraTransVal = Math.max(0, Math.min(100, auraTransVal));
                    if (auraTransVal >= 100) continue; // 完全透明ならオーラも描画スキップ
                    if (auraTransVal > 0) {
                        auraIntensityVal *= (1.0 - auraTransVal / 100);
                    }
                    
                    // オーラのサイズは auraRangeVal を基準にし、微弱な揺らぎ（sinは1回のみ高速計算）
                    const seed = (b.x + b.y) * 0.05;
                    const auraRadius = b.radius * (auraRangeVal + 0.08 * Math.sin(_drawNow * 0.002 + seed));
                    if (auraRadius <= 0) continue;

                    // 正確なオーラ半径での画面外カリング
                    if (b.x < -auraRadius || b.x > PLAY_WIDTH + auraRadius || b.y < -auraRadius || b.y > canvas.height + auraRadius) continue;

                    const auraColor = b.color || '#ff3333';
                    const tex = window.getLightBulletTexture(auraColor, b.radius);
                    if (tex && tex.canvas) {
                        const drawSize = auraRadius * 2;
                        ctx.globalAlpha = Math.max(0, Math.min(1.0, auraIntensityVal));
                        let multf = (b.multf !== undefined) ? b.multf : ((b.asba !== undefined) ? b.asba : (bVars ? (bVars.multf !== undefined ? Number(bVars.multf) : (bVars.asba !== undefined ? Number(bVars.asba) : 1)) : 1));
                        if (isNaN(multf) || multf < 0) multf = 1;
                        let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (bVars ? (bVars.multlr !== undefined ? Number(bVars.multlr) : (bVars.aslr !== undefined ? Number(bVars.aslr) : 1)) : 1));
                        if (isNaN(multlr) || multlr < 0) multlr = 1;

                        if (multf === 1 && multlr === 1) {
                            ctx.drawImage(
                                tex.canvas,
                                b.x - auraRadius,
                                b.y - auraRadius,
                                drawSize,
                                drawSize
                            );
                        } else {
                            let angle;
                            if (bVars && bVars.spriteAngle !== undefined && bVars.spriteAngle !== null) {
                                let spriteAngleRad = (Number(bVars.spriteAngle) || 0) * Math.PI / 180;
                                if (b.bulletState && b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
                                angle = spriteAngleRad + Math.PI / 2;
                            } else {
                                angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                            }
                            const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                            ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                            ctx.drawImage(
                                tex.canvas,
                                -auraRadius * multlr,
                                auraRadius * (1 - 2 * multf),
                                drawSize * multlr,
                                drawSize * multf
                            );
                            ctx.setTransform(1, 0, 0, 1, 0, 0);
                        }
                    }
                } else if (isOnryouB) {
                    // 光式怨霊のオーラ（怨霊スプライト画像）を加算合成で先行描画
                    let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    if (b.animOffset === undefined) {
                        b.animOffset = (vars && vars.animOffset !== undefined) ? Number(vars.animOffset) : (Math.random() * 10000);
                    }
                    let spriteScale = (vars && vars.spriteScale !== undefined) ? Number(vars.spriteScale) : 1.6;
                    let spriteRadius = b.radius * spriteScale;
                    let spriteOffsetY = (vars && vars.spriteOffsetY !== undefined) ? Number(vars.spriteOffsetY) : (spriteRadius * 0.22);

                    let multf = (b.multf !== undefined) ? b.multf : ((b.asba !== undefined) ? b.asba : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
                    if (isNaN(multf) || multf < 0) multf = 1;
                    let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
                    if (isNaN(multlr) || multlr < 0) multlr = 1;

                    let animInterval = (vars && vars.animInterval !== undefined) ? Number(vars.animInterval) :
                                       ((vars && vars.animSpeed !== undefined) ? Number(vars.animSpeed) : (window.ONRYOU_ANIM_INTERVAL || 125));
                    let texture = getOnryouAnimatedTexture(b.bulletImage, b.color, animInterval, b.animOffset);
                    if (texture && (texture.complete === undefined || texture.complete)) {
                        let angle;
                        if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                            let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                            if (b.bulletState && b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
                            angle = spriteAngleRad + Math.PI / 2;
                        } else {
                            angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                        }
                        const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                        ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                        if (multf === 1 && multlr === 1) {
                            ctx.drawImage(texture, -spriteRadius, spriteOffsetY - spriteRadius, spriteRadius * 2, spriteRadius * 2);
                        } else {
                            ctx.drawImage(texture, -spriteRadius * multlr, spriteOffsetY + spriteRadius * (1 - 2 * multf), spriteRadius * 2 * multlr, spriteRadius * 2 * multf);
                        }
                        ctx.setTransform(1, 0, 0, 1, 0, 0);
                    }
                }
            }
            if (_auraPassStarted) {
                ctx.globalAlpha = 1.0;
                ctx.restore();
            }

            // ── 弾の描画 ─────────────────────────────────────────────────────────
            // 最適化: 通常の円弾を色でグループ化してバッチ描画 + 特殊弾の抽出を1回のループで行う
            // オブジェクト・配列の使い回しプールでGC（ガベージコレクション）を完全に排除
            {
                if (!window._globalCircleGroups) window._globalCircleGroups = new Map();
                if (!window._globalSpecialBullets) window._globalSpecialBullets = [];
                if (!window._globalBackBullets) window._globalBackBullets = [];
                if (!window._globalFrontBullets) window._globalFrontBullets = [];
                if (!window._globalLightCoreXs) window._globalLightCoreXs = [];
                if (!window._globalLightCoreYs) window._globalLightCoreYs = [];
                if (!window._globalLightCoreRs) window._globalLightCoreRs = [];
                const _circleGroups = window._globalCircleGroups;
                const _specialBullets = window._globalSpecialBullets;
                const _backBullets = window._globalBackBullets;
                const _frontBullets = window._globalFrontBullets;
                const _lightCoreXs = window._globalLightCoreXs;
                const _lightCoreYs = window._globalLightCoreYs;
                const _lightCoreRs = window._globalLightCoreRs;

                // プールリセット
                _circleGroups.forEach(g => { g.xs.length = 0; g.ys.length = 0; });
                _specialBullets.length = 0;
                _backBullets.length = 0;
                _frontBullets.length = 0;
                _lightCoreXs.length = 0;
                _lightCoreYs.length = 0;
                _lightCoreRs.length = 0;

                for (let _bi = 0; _bi < bullets.length; _bi++) {
                    const b = bullets[_bi];
                    if (b.radius <= 0) continue;
                    if ((b.team === 'PLAYER') !== _wantPlayer) continue;

                    // レイヤー振り分け (最背面・最前面)
                    if (b._layer === 'back') {
                        _backBullets.push(b);
                        continue;
                    }
                    if (b._layer === 'front') {
                        _frontBullets.push(b);
                        continue;
                    }

                    const _bVars = b.bulletState ? b.bulletState.variables : null;
                    const _hasAspect = (b.multf !== undefined && b.multf !== 1) || (b.multlr !== undefined && b.multlr !== 1) ||
                                       (b.asba !== undefined && b.asba !== 1) || (b.aslr !== undefined && b.aslr !== 1) ||
                                       (_bVars && ((_bVars.multf !== undefined && Number(_bVars.multf) !== 1) ||
                                                  (_bVars.multlr !== undefined && Number(_bVars.multlr) !== 1) ||
                                                  (_bVars.asba !== undefined && Number(_bVars.asba) !== 1) ||
                                                  (_bVars.aslr !== undefined && Number(_bVars.aslr) !== 1)));
                    const _hasDynImg = (b.bulletImage && b.bulletImage !== 'none') || 
                                       (_bVars && ((_bVars.bulletImage && _bVars.bulletImage !== 'none') || (_bVars.image && _bVars.image !== 'none')));
                    const _bTrans = (_bVars && _bVars.transparency !== undefined) ? Number(_bVars.transparency) : 
                                    ((_bVars && _bVars.alpha !== undefined) ? Number(_bVars.alpha) : 
                                    (b.transparency !== undefined ? Number(b.transparency) : 0));
                    const _hasTrans = !isNaN(_bTrans) && _bTrans > 0;
                    const _isAdditive = isBulletAdditive(b);
                    const _isSpecial = b.isBeam || b.isLaser || b.isWarningLaser || b.isCustomBeam ||
                                       b.isGungnir || b.isStar || b.isBombPiece || b.isTrail ||
                                       b.isSweeper || b.isMissile || b.isSlash || b.isKnife || b.isWave || b.isButterfly || b.isIdol || _hasDynImg || b.isNormal || _hasAspect || _hasTrans || _isAdditive;

                    // 光弾かつ変形なし・透明度なしの場合、光弾コア専用バッチで1回のfill()に集約して超高速化
                    const _isSimpleLight = (b.bulletImage === 'light') && !_hasAspect && !_hasTrans && !_isAdditive &&
                                           !b.isBeam && !b.isLaser && !b.isWarningLaser && !b.isCustomBeam &&
                                           !b.isGungnir && !b.isStar && !b.isBombPiece && !b.isTrail && !b.isSweeper;

                    if (_isSimpleLight) {
                        const _drawR = b.radius * 1.2;
                        if (b.x < -_drawR - 4 || b.x > PLAY_WIDTH + _drawR + 4 || b.y < -_drawR - 4 || b.y > canvas.height + _drawR + 4) continue;
                        _lightCoreXs.push(b.x);
                        _lightCoreYs.push(b.y);
                        _lightCoreRs.push(_drawR);
                    } else if (!_isSpecial) {
                        // 通常の円弾のカリング
                        if (b.x < -b.radius - 4 || b.x > PLAY_WIDTH + b.radius + 4 || b.y < -b.radius - 4 || b.y > canvas.height + b.radius + 4) continue;
                        // バッチ用グループに追加
                        const _col = b.color || (b.team === 'PLAYER' ? '#55aaff' : '#ff4444');
                        const _r = b.radius * 1.5;
                        const _gKey = _col + '|' + _r;
                        let _g = _circleGroups.get(_gKey);
                        if (!_g) {
                            _g = { color: _col, radius: _r, xs: [], ys: [] };
                            _circleGroups.set(_gKey, _g);
                        }
                        _g.xs.push(b.x);
                        _g.ys.push(b.y);
                    } else {
                        _specialBullets.push(b);
                    }
                }
            }

            // ── 特殊弾・個別弾の描画（最背面 → 円弾バッチ → 通常特殊弾 → 最前面の順に描画） ─────────────
            for (let _pass = 0; _pass < 3; _pass++) {
                if (_pass === 1) {
                    // バッチ円弾描画: 同じ色・同じ半径の弾を1回のfill()でまとめて描画
                    for (const [, _g] of window._globalCircleGroups) {
                        if (_g.xs.length === 0) continue;
                        ctx.fillStyle = _g.color;
                        ctx.beginPath();
                        for (let _k = 0; _k < _g.xs.length; _k++) {
                            ctx.moveTo(_g.xs[_k] + _g.radius, _g.ys[_k]);
                            ctx.arc(_g.xs[_k], _g.ys[_k], _g.radius, 0, Math.PI * 2);
                        }
                        ctx.fill();
                    }

                    // バッチ光弾コア描画: 全ての光弾コア（白色円）をたった1回のfill()で超高速一括描画！
                    if (window._globalLightCoreXs && window._globalLightCoreXs.length > 0) {
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath();
                        const _lxs = window._globalLightCoreXs;
                        const _lys = window._globalLightCoreYs;
                        const _lrs = window._globalLightCoreRs;
                        for (let _k = 0; _k < _lxs.length; _k++) {
                            ctx.moveTo(_lxs[_k] + _lrs[_k], _lys[_k]);
                            ctx.arc(_lxs[_k], _lys[_k], _lrs[_k], 0, Math.PI * 2);
                        }
                        ctx.fill();
                    }
                }
                const bullets_special = (_pass === 0) ? window._globalBackBullets : ((_pass === 1) ? window._globalSpecialBullets : window._globalFrontBullets);
                for (let _bsi = 0; _bsi < bullets_special.length; _bsi++) {
            const b = bullets_special[_bsi];
            let _bVars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : {};
            let curTrans = (_bVars.transparency !== undefined) ? Number(_bVars.transparency) : 
                           ((_bVars.alpha !== undefined) ? Number(_bVars.alpha) : 
                           (b.transparency !== undefined ? Number(b.transparency) : 0));
            if (isNaN(curTrans)) curTrans = 0;
            curTrans = Math.max(0, Math.min(100, curTrans));
            if (curTrans >= 100 && !window.debugShowHitboxes) continue;

            // 画面外カリング（通常弾のみ）
            // 予告線・設置ビームは発射点が画面外でも線本体が画面内に伸びるためカリング除外
            if (!b.isBeam && !b.isLaser && !b.isWarningLaser && !b.isCustomBeam && !b.isGungnir && !b.isStar && !b.isBombPiece && !b.isTrail) {
                let maxAspect = Math.max(1, Number(b.multf) || 1, Number(b.multlr) || 1, Number(b.asba) || 1, Number(b.aslr) || 1, Number(_bVars.multf) || 1, Number(_bVars.multlr) || 1, Number(_bVars.asba) || 1, Number(_bVars.aslr) || 1);
                let cullMargin = b.radius * maxAspect * 2 + 10;
                if (b.x < -cullMargin || b.x > PLAY_WIDTH + cullMargin || b.y < -cullMargin || b.y > canvas.height + cullMargin) continue;
            }
            {
            if (!b.isTrail) flushTrailWebGLBatch(ctx);
            /* ↑ 以降の描画コードは従来の forEach ブロックの中身と同一 */
            let prevAlpha = ctx.globalAlpha;
            let bulletBaseAlpha = (curTrans > 0) ? Math.max(0, 1.0 - curTrans / 100) : 1.0;
            if (curTrans > 0) {
                ctx.globalAlpha = Math.max(0, prevAlpha * bulletBaseAlpha);
            }
            let isAdd = isBulletAdditive(b);
            let prevComposite = ctx.globalCompositeOperation;
            if (isAdd) {
                ctx.globalCompositeOperation = 'lighter';
            }

                if (b.isBombPiece) {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    let size = b.pieceValue >= 30 ? 18 : 12;
                    ctx.fillStyle = b.color;

                    ctx.beginPath();
                    for (let k = 0; k < 6; k++) {
                        let angle = (Math.PI / 3) * k;
                        let rx = Math.cos(angle) * (size / 2);
                        let ry = Math.sin(angle) * (size / 2);
                        if (k === 0) ctx.moveTo(rx, ry);
                        else ctx.lineTo(rx, ry);
                    }
                    ctx.closePath();
                    ctx.fill();

                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = `bold ${b.pieceValue >= 30 ? '12px' : '9px'} sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('B', 0, 0);
                    ctx.restore();
                } else if (b.isTrail) {
                    let history = b.trailHistory || [];
                    if (history.length > 1) {
                        let baseR = b.radius || 8;
                        let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (_bVars ? (_bVars.multlr !== undefined ? Number(_bVars.multlr) : (_bVars.aslr !== undefined ? Number(_bVars.aslr) : 1)) : 1));
                        if (isNaN(multlr) || multlr < 0) multlr = 1;

                        // 画面外カリング（全ノードが完全に画面外なら描画スキップ）
                        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                        for (let k = 0; k < history.length; k++) {
                            let hx = history[k].x, hy = history[k].y;
                            if (hx < minX) minX = hx;
                            if (hx > maxX) maxX = hx;
                            if (hy < minY) minY = hy;
                            if (hy > maxY) maxY = hy;
                        }
                        let margin = baseR * Math.max(1, multlr) * 2 + 20;
                        if (maxX < -margin || minX > PLAY_WIDTH + margin || maxY < -margin || minY > canvas.height + margin) {
                            if (curTrans > 0) {
                                ctx.globalAlpha = prevAlpha;
                            }
                            if (isAdd) {
                                ctx.globalCompositeOperation = prevComposite;
                            }
                            continue;
                        }

                        ctx.save();
                        let gT = (b.growTime !== undefined) ? Number(b.growTime) : 0.2;
                        let kT = (b.keepTime !== undefined) ? Number(b.keepTime) : 0.3;
                        let sT = (b.shrinkTime !== undefined) ? Number(b.shrinkTime) : 0.5;

                        function getTrailNodeRadius(age, scale) {
                            let res = 0;
                            if (gT > 0 && age < gT) {
                                let t = age / gT;
                                res = baseR * scale * Math.sin(t * Math.PI / 2);
                            } else if (age < gT + kT) {
                                res = baseR * scale;
                            } else if (sT > 0 && age < gT + kT + sT) {
                                let t = (age - (gT + kT)) / sT;
                                res = baseR * scale * Math.cos(t * Math.PI / 2);
                            }
                            return res;
                        }

                        // 節ごとの法線ベクトルと基準半径(scale=1.0)を事前計算（オブジェクト生成をプールで完全ゼロ化）
                        if (!window._trailSpine) window._trailSpine = [];
                        let spine = window._trailSpine;
                        let spineCount = 0;

                        for (let k = 0; k < history.length - 1; k++) {
                            let p1 = history[k];
                            let p2 = history[k + 1];
                            let r1 = getTrailNodeRadius(p1.age, 1.0);
                            let r2 = getTrailNodeRadius(p2.age, 1.0);
                            if (r1 <= 0.05 && r2 <= 0.05) continue;

                            let dx = p2.x - p1.x;
                            let dy = p2.y - p1.y;
                            let dist = Math.hypot(dx, dy);
                            if (dist < 0.01) continue;

                            let invDist = 1 / dist;
                            let nx = -dy * invDist;
                            let ny = dx * invDist;

                            let sp = spine[spineCount];
                            if (!sp) {
                                sp = { p1x: 0, p1y: 0, r1: 0, p2x: 0, p2y: 0, r2: 0, nx: 0, ny: 0, dist: 0 };
                                spine[spineCount] = sp;
                            }
                            sp.p1x = p1.x; sp.p1y = p1.y; sp.r1 = r1;
                            sp.p2x = p2.x; sp.p2y = p2.y; sp.r2 = r2;
                            sp.nx = nx; sp.ny = ny; sp.dist = dist;
                            spineCount++;
                        }

                        if (spineCount > 0) {
                            const trailTexMeta = resolveBulletTextureMeta(b, _bVars);
                            const drewTexture = trailTexMeta ? drawTexturedTrail(ctx, spine, spineCount, trailTexMeta, multlr, isAdd, bulletBaseAlpha) : false;

                            if (!drewTexture) {
                                flushTrailWebGLBatch(ctx);
                                function buildRibbonDirect(scale) {
                                    let sp0 = spine[0];
                                    ctx.moveTo(sp0.p1x + sp0.nx * (sp0.r1 * scale), sp0.p1y + sp0.ny * (sp0.r1 * scale));
                                    for (let i = 0; i < spineCount; i++) {
                                        let sp = spine[i];
                                        ctx.lineTo(sp.p2x + sp.nx * (sp.r2 * scale), sp.p2y + sp.ny * (sp.r2 * scale));
                                    }
                                    for (let i = spineCount - 1; i >= 0; i--) {
                                        let sp = spine[i];
                                        ctx.lineTo(sp.p2x - sp.nx * (sp.r2 * scale), sp.p2y - sp.ny * (sp.r2 * scale));
                                    }
                                    ctx.lineTo(sp0.p1x - sp0.nx * (sp0.r1 * scale), sp0.p1y - sp0.ny * (sp0.r1 * scale));
                                    ctx.closePath();
                                }

                                let mainColor = b.color || '#00ffff';

                                // 1. 外側メインカラー
                                ctx.fillStyle = mainColor;
                                ctx.beginPath();
                                buildRibbonDirect(1.0);
                                ctx.fill();

                                // 2. サイズ20以上の極太レーザーのみ多段階グラデーションを描画
                                if (baseR >= 20) {
                                    function parseRGB(cStr) {
                                        if (!cStr) return { r: 0, g: 255, b: 255 };
                                        if (cStr.startsWith('#')) {
                                            let hex = cStr.slice(1);
                                            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
                                            let num = parseInt(hex, 16);
                                            if (!isNaN(num)) return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
                                        }
                                        let m = cStr.match(/\d+/g);
                                        if (m && m.length >= 3) return { r: Number(m[0]), g: Number(m[1]), b: Number(m[2]) };
                                        return { r: 0, g: 255, b: 255 };
                                    }
                                    let baseRGB = parseRGB(mainColor);

                                    let steps = 6;
                                    for (let s = steps; s >= 0; s--) {
                                        let ratio = s / steps;
                                        let scale = 0.50 + ratio * 0.30;
                                        let r = Math.round(255 * (1 - ratio) + baseRGB.r * ratio);
                                        let g = Math.round(255 * (1 - ratio) + baseRGB.g * ratio);
                                        let bVal = Math.round(255 * (1 - ratio) + baseRGB.b * ratio);
                                        ctx.fillStyle = `rgb(${r}, ${g}, ${bVal})`;
                                        ctx.beginPath();
                                        buildRibbonDirect(scale);
                                        ctx.fill();
                                    }
                                }

                                // 3. 内側：純白コア
                                ctx.fillStyle = '#ffffff';
                                ctx.beginPath();
                                buildRibbonDirect(0.50);
                                ctx.fill();
                            }

                            // 蛇型ショットの先端発光ヘッド
                            if (b.isSnakeShot && !b.isHeadDead) {
                                ctx.save();
                                ctx.translate(b.x, b.y);
                                ctx.fillStyle = '#33ff77';
                                ctx.globalAlpha = 0.65;
                                ctx.beginPath();
                                ctx.arc(0, 0, 10, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.fillStyle = '#ffffff';
                                ctx.globalAlpha = 0.95;
                                ctx.beginPath();
                                ctx.arc(0, 0, 5, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.restore();
                            }
                        }
                        ctx.restore();
                    }
                    ctx.restore();
                } else if (b.isBeam) {
                    if (b.isResting) return;
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(b.angle - Math.PI / 2); // 角度可変に対応した回転

                    if (b.isWarning) {
                        // 予告レーザーの描画：半透明の赤と細い白線で本家風のチャージ警告を表現
                        let pulseAlpha = 0.08 + Math.abs(Math.sin(performance.now() / 90)) * 0.16;
                        ctx.fillStyle = `rgba(255, 50, 50, ${pulseAlpha})`;
                        ctx.fillRect(-b.warningWidth / 2, 0, b.warningWidth, 1200);
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, 1200);
                        ctx.stroke();

                        // 魔理沙風：キャスターの手元にチャージ魔法陣リングを重ねる
                        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + Math.random() * 0.5})`;
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.arc(0, 0, 35 + Math.random() * 15, 0, Math.PI * 2);
                        ctx.stroke();
                    } else {
                        let grad = ctx.createLinearGradient(-b.radius, 0, b.radius, 0);
                        let baseHue = (performance.now() / 6) % 360;
                        grad.addColorStop(0, `hsla(${baseHue}, 100%, 50%, 0.15)`);
                        grad.addColorStop(0.2, `hsla(${(baseHue + 60) % 360}, 100%, 50%, 0.85)`);
                        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
                        grad.addColorStop(0.8, `hsla(${(baseHue + 180) % 360}, 100%, 50%, 0.85)`);
                        grad.addColorStop(1, `hsla(${(baseHue + 240) % 360}, 100%, 50%, 0.15)`);

                        ctx.fillStyle = grad;
                        ctx.fillRect(-b.radius, 0, b.radius * 2, 1200);

                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(-b.radius * 0.35, 0, b.radius * 0.7, 1200);

                        // 飛び散る七色スパーク粒子の量を少し増量して豪華に！
                        for (let k = 0; k < 4; k++) {
                            let sparkX = (Math.random() - 0.5) * b.radius * 2.5;
                            let sparkY = Math.random() * 1200;
                            ctx.fillStyle = `hsla(${Math.random() * 360}, 100%, 75%, 0.95)`;
                            ctx.beginPath();
                            ctx.arc(sparkX, sparkY, 4 + Math.random() * 7, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                    ctx.restore();
                } else if (b.isStretchedLaser && b.isWarningLaser) {
                    // 引き延ばしレーザーの予告線描画（指定した予告線用弾画像を丸ごと細く引き延ばして描画）
                    const vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    const rad = getStretchedLaserAngleRad(b);
                    const len = getStretchedLaserLength(b);
                    const warnW = getStretchedLaserWarningWidth(b);
                    let rawWarnImg = (vars && vars.warningImage !== undefined) ? vars.warningImage :
                                     ((vars && vars.warnImage !== undefined) ? vars.warnImage : b.warningImage);
                    if (rawWarnImg === 'same') {
                        rawWarnImg = (vars && (vars.bulletImage || vars.image)) || b.bulletImage || 'none';
                    }
                    const warnTexMeta = resolveTextureMetaByKey(rawWarnImg, b.color, false);
                    const prog = b.laserWarningProgress || 0;
                    const warnAlpha = 0.78 + 0.22 * prog;
                    const showOrb = (b.originOrb !== false) && !(vars && (vars.originOrb === false || vars.originOrb === 'false'));
                    const warnOrbScale = 2.0 + 0.8 * prog;
                    const lOff = getStretchedLaserOffset(b);
                    drawStretchedBulletSprite(ctx, b.x, b.y, rad, warnW, len, warnTexMeta, b.color || '#ffffff', true, warnAlpha, showOrb, warnOrbScale, lOff);
                } else if (b.isStretchedLaser && b.isLaser) {
                    // 引き延ばしレーザー本体描画（既存の弾画像を multf 方式で丸ごと引き延ばし＋根元玉）
                    const vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    const rad = getStretchedLaserAngleRad(b);
                    const len = getStretchedLaserLength(b);
                    let multlr = (b.multlr !== undefined) ? Number(b.multlr) : ((b.aslr !== undefined) ? Number(b.aslr) : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
                    if (!Number.isFinite(multlr) || multlr < 0) multlr = 1;
                    const wf = (b.laserWidthFactor !== undefined) ? b.laserWidthFactor : 1;
                    const drawW = getLaserWidth(b) * wf * multlr;
                    const texMeta = resolveBulletTextureMeta(b, vars);
                    const showOrb = (b.originOrb !== false) && !(vars && (vars.originOrb === false || vars.originOrb === 'false'));
                    const lOff = getStretchedLaserOffset(b);

                    // 展開フェーズ中も予告線を表示し続け、照射フェーズ移行時に消す
                    if (b.isLaserGrowing) {
                        const warnW = getStretchedLaserWarningWidth(b);
                        let rawWarnImg = (vars && vars.warningImage !== undefined) ? vars.warningImage :
                                         ((vars && vars.warnImage !== undefined) ? vars.warnImage : b.warningImage);
                        if (rawWarnImg === 'same') {
                            rawWarnImg = (vars && (vars.bulletImage || vars.image)) || b.bulletImage || 'none';
                        }
                        const warnTexMeta = resolveTextureMetaByKey(rawWarnImg, b.color, false);
                        const showWarnOrb = showOrb && (drawW * 1.35 < warnW * 2.8);
                        drawStretchedBulletSprite(ctx, b.x, b.y, rad, warnW, len, warnTexMeta, b.color || '#ffffff', true, 1.0, showWarnOrb, 2.8, lOff);
                    }

                    drawStretchedBulletSprite(ctx, b.x, b.y, rad, drawW, len, texMeta, b.color || '#ff3333', false, 1.0, showOrb, 1.35, lOff);
                } else if (b.isWarningLaser && b.bulletState) {
                    // 予告線（ガイドライン）の描画 - 東方STG風
                    ctx.save();
                    let rad = (b.bulletState.variables.angle || 0) * Math.PI / 180;
                    if (b.bulletState.isPlayerSide) {
                        rad = -rad;
                    }
                    let x2 = b.x + Math.cos(rad) * 1200;
                    let y2 = b.y + Math.sin(rad) * 1200;
                    
                    let warnT = parseFloat(b.bulletState.variables.warningTime) || 1.0;
                    let laserStart = b.bulletState.variables.laserStartTime || 0;
                    let elapsed = Math.max(0, b.bulletState.variables.timer - laserStart);
                    let progress = Math.min(1.0, elapsed / warnT);
                    let laserWidth = getLaserWidth(b);
                    
                    // パルス（点滅）効果
                    let pulse = 0.5 + 0.5 * Math.sin(performance.now() / 80);
                    let lineAlpha = (0.15 + 0.25 * progress) * (0.6 + 0.4 * pulse);
                    
                    // 弾の色のグロー
                    ctx.shadowBlur = (6 + 4 * pulse) * blurScale;
                    ctx.shadowColor = b.color || '#ff3333';
                    ctx.strokeStyle = `rgba(255, 255, 255, ${lineAlpha})`;
                    ctx.lineWidth = Math.max(1.5, laserWidth * 0.12);
                    ctx.beginPath();
                    ctx.moveTo(b.x, b.y);
                    ctx.lineTo(x2, y2);
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                    
                    // 射出位置に小さなチャージ円（progress に応じて拡大）
                    let ringR = 3 + 5 * progress + pulse * 2;
                    ctx.strokeStyle = b.color || '#ff3333';
                    ctx.lineWidth = 1.5;
                    ctx.globalAlpha = (0.5 + 0.5 * progress) * bulletBaseAlpha;
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, ringR, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.globalAlpha = 1.0 * bulletBaseAlpha;
                    ctx.restore();
                } else if (b.isLaser) {
                    ctx.save();
                    if (b.isCustomBeam && b.bulletState) {
                        // 設置ビーム（ビーム状レーザー）の描画 - 東方STG風
                        let rad = (b.bulletState.variables.angle || 0) * Math.PI / 180;
                        if (b.bulletState.isPlayerSide) {
                            rad = -rad;
                        }
                        let x2 = b.x + Math.cos(rad) * 1200;
                        let y2 = b.y + Math.sin(rad) * 1200;
                        
                        let laserStart = b.bulletState.variables.laserStartTime || 0;
                        let elapsed = b.bulletState.variables.timer - laserStart - parseFloat(b.bulletState.variables.warningTime);
                        let actT = parseFloat(b.bulletState.variables.activeTime) || 1.0;
                        let laserWidth = getLaserWidth(b);
                        
                        // アニメーション：開始0.08秒で太くなり、終了前0.15秒で細くなる
                        let widthFactor = 1.0;
                        if (elapsed < 0.08) {
                            widthFactor = elapsed / 0.08;
                        } else {
                            let timeLeft = actT - elapsed;
                            if (timeLeft < 0.15) {
                                widthFactor = Math.max(0, timeLeft / 0.15);
                            }
                        }
                        
                        // 外側：弾の色で発光する広めのグロー
                        ctx.shadowBlur = 18 * blurScale;
                        ctx.shadowColor = b.color || '#ff3333';
                        ctx.strokeStyle = b.color || '#ff3333';
                        ctx.lineWidth = Math.max(0.1, laserWidth * widthFactor);
                        ctx.globalAlpha = 0.5 * bulletBaseAlpha;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(b.x, b.y);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                        
                        // 内側：細い白いコア
                        ctx.shadowBlur = 8 * blurScale;
                        ctx.shadowColor = '#ffffff';
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = Math.max(0.1, laserWidth * 0.42 * widthFactor);
                        ctx.globalAlpha = 1.0 * bulletBaseAlpha;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(b.x, b.y);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                        
                        ctx.shadowBlur = 0;
                        ctx.globalAlpha = 1.0 * bulletBaseAlpha;
                    } else {
                        // 通常の移動レーザーの描画（画像指定があれば弾画像を引き延ばし、未指定時は従来フォールバック）
                        let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                        let dx = b.vx / (speed || 1);
                        let dy = b.vy / (speed || 1);
                        let len = b.laserLength || 80;
                        let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                        let texMeta = resolveBulletTextureMeta(b, vars);
                        if (texMeta) {
                            let rad = Math.atan2(dy, dx);
                            let drawW = Math.max(2, getLaserWidth(b));
                            drawStretchedBulletSprite(ctx, b.x - dx * len, b.y - dy * len, rad, drawW, len, texMeta, b.color || '#00ffff', false, 1.0);
                        } else {
                            let laserW = Math.max(0.1, getLaserWidth(b) * 0.5);
                            // 外側：弾の色で描画
                            ctx.shadowBlur = 12 * blurScale;
                            ctx.shadowColor = b.color || '#00ffff';
                            ctx.strokeStyle = b.color || '#00ffff';
                            ctx.lineWidth = laserW;
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(b.x, b.y);
                            ctx.lineTo(b.x - dx * len, b.y - dy * len);
                            ctx.stroke();
                            
                            // 内側：細い白コア
                            ctx.shadowBlur = 0;
                            ctx.strokeStyle = '#ffffff';
                            ctx.lineWidth = Math.max(0.1, laserW * 0.45);
                            ctx.beginPath();
                            ctx.moveTo(b.x, b.y);
                            ctx.lineTo(b.x - dx * len, b.y - dy * len);
                            ctx.stroke();
                        }
                    }
                    ctx.restore();
                } else if (b.isGungnir) {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    if (b.state === 0) {
                        let angle = Math.atan2(b.vy, b.vx);
                        ctx.rotate(angle);

                        ctx.fillStyle = 'rgba(255, 10, 10, 0.2)';
                        ctx.beginPath();
                        ctx.moveTo(90, 0);
                        ctx.lineTo(-65, -45);
                        ctx.lineTo(-65, 45);
                        ctx.closePath();
                        ctx.fill();

                        ctx.fillStyle = 'rgba(255, 30, 30, 0.45)';
                        ctx.beginPath();
                        ctx.moveTo(80, 0);
                        ctx.lineTo(-55, -35);
                        ctx.lineTo(-55, 35);
                        ctx.closePath();
                        ctx.fill();

                        ctx.fillStyle = '#ff1111';
                        ctx.beginPath();
                        ctx.moveTo(70, 0);
                        ctx.lineTo(-45, -16);
                        ctx.lineTo(-45, 16);
                        ctx.closePath();
                        ctx.fill();

                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath();
                        ctx.moveTo(55, 0);
                        ctx.lineTo(-30, -6);
                        ctx.lineTo(-30, 6);
                        ctx.closePath();
                        ctx.fill();
                    } else if (b.state === 1) {
                        let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, b.radius);
                        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
                        grad.addColorStop(0.2, 'rgba(255, 50, 50, 0.9)');
                        grad.addColorStop(0.7, 'rgba(255, 0, 0, 0.4)');
                        grad.addColorStop(1, 'rgba(255, 0, 0, 0)');
                        ctx.fillStyle = grad;
                        ctx.beginPath();
                        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                } else if (b.isMissile && b.team === 'PLAYER') {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
                    const mScale = b.drawScale || 1;
                    if (mScale !== 1) ctx.scale(mScale, mScale);

                    // 噴射炎
                    const flameLen = 7 + Math.random() * 6;
                    ctx.fillStyle = '#ffaa33';
                    ctx.beginPath();
                    ctx.moveTo(-3.5, 7);
                    ctx.lineTo(0, 8 + flameLen);
                    ctx.lineTo(3.5, 7);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#fff3b0';
                    ctx.beginPath();
                    ctx.moveTo(-1.8, 7);
                    ctx.lineTo(0, 7 + flameLen * 0.65);
                    ctx.lineTo(1.8, 7);
                    ctx.closePath();
                    ctx.fill();

                    // 安定翼
                    ctx.fillStyle = '#ff6622';
                    ctx.beginPath();
                    ctx.moveTo(-3, 2);
                    ctx.lineTo(-7, 8);
                    ctx.lineTo(-3, 7);
                    ctx.moveTo(3, 2);
                    ctx.lineTo(7, 8);
                    ctx.lineTo(3, 7);
                    ctx.closePath();
                    ctx.fill();

                    // 弾体
                    ctx.fillStyle = '#e2e8f0';
                    ctx.fillRect(-3, -4, 6, 11);

                    // 弾頭
                    ctx.fillStyle = '#ff4411';
                    ctx.beginPath();
                    ctx.moveTo(-3, -4);
                    ctx.lineTo(0, -11);
                    ctx.lineTo(3, -4);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                } else if (b.isSlash && b.team === 'PLAYER') {
                    const p = Math.min(1, (b.age || 0) / (b.maxLife || 0.24));
                    const startAng = -Math.PI * 0.92; // 左下寄りから開始
                    const endAng = -Math.PI * 0.06;   // 右側へ大きく薙ぎ払う
                    const headT = Math.min(1, p / 0.58);
                    const headEase = 1 - Math.pow(1 - headT, 3);
                    const tailT = Math.max(0, (p - 0.12) / 0.88);
                    const tailEase = Math.pow(tailT, 1.65);

                    const curTail = startAng + (endAng - startAng) * tailEase;
                    const curHead = startAng + (endAng - startAng) * headEase;
                    const span = curHead - curTail;
                    if (span > 0.02) {
                        const rx = b.rx || b.radius || 166;
                        const ry = b.ry || 90;
                        const fade = p < 0.68 ? 1 : Math.max(0.04, 1 - (p - 0.68) / 0.32);
                        const segs = 26;

                        const drawBladeSweep = (scaleX, scaleY, thickScale, color, alpha) => {
                            const oRx = rx * scaleX;
                            const oRy = ry * scaleY;
                            ctx.globalAlpha = alpha;
                            ctx.fillStyle = color;
                            ctx.beginPath();
                            for (let s = 0; s <= segs; s++) {
                                const t = s / segs;
                                const ang = curTail + span * t;
                                const px = Math.cos(ang) * oRx;
                                const py = Math.sin(ang) * oRy;
                                if (s === 0) ctx.moveTo(px, py);
                                else ctx.lineTo(px, py);
                            }
                            for (let s = segs; s >= 0; s--) {
                                const t = s / segs;
                                const ang = curTail + span * t;
                                // 尾は針のように細く、刃先寄りが鋭く張り出す三日月ブレード形状
                                const profile = Math.sin(t * Math.PI * 0.94) * (0.18 + 0.82 * t);
                                const iRx = Math.max(12, oRx - (rx * 0.26 * thickScale) * profile);
                                const iRy = Math.max(8, oRy - (ry * 0.42 * thickScale) * profile);
                                ctx.lineTo(Math.cos(ang) * iRx, Math.sin(ang) * iRy + (profile * 6 * thickScale));
                            }
                            ctx.closePath();
                            ctx.fill();
                        };

                        ctx.save();
                        ctx.translate(b.x, b.y + 24);
                        ctx.rotate(-0.07);
                        ctx.globalCompositeOperation = 'lighter';

                        // 振り抜き時の高速モーション残像ライン
                        ctx.strokeStyle = '#44ddff';
                        ctx.lineWidth = 1.6;
                        ctx.globalAlpha = 0.32 * fade;
                        ctx.beginPath();
                        ctx.ellipse(0, 4, rx * 0.84, ry * 0.78, 0, curTail, curTail + span * 0.82, false);
                        ctx.stroke();
                        ctx.globalAlpha = 0.20 * fade;
                        ctx.beginPath();
                        ctx.ellipse(0, 8, rx * 0.72, ry * 0.64, 0, curTail + span * 0.08, curTail + span * 0.72, false);
                        ctx.stroke();

                        // 外側シアン光輪・青白ブレード・鋭利純白コア
                        drawBladeSweep(1.04, 1.05, 1.35, '#1ec8ff', 0.38 * fade);
                        drawBladeSweep(1.00, 1.00, 1.00, '#66eeff', 0.78 * fade);
                        drawBladeSweep(0.99, 0.98, 0.48, '#ffffff', 0.96 * fade);

                        // 先端の剣閃スパーク
                        if (p < 0.74) {
                            const hx = Math.cos(curHead) * rx * 0.98;
                            const hy = Math.sin(curHead) * ry * 0.98;
                            const tx = -Math.sin(curHead) * rx;
                            const ty = Math.cos(curHead) * ry;
                            const tLen = Math.hypot(tx, ty) || 1;
                            const ux = tx / tLen;
                            const uy = ty / tLen;
                            const tipAlpha = (1 - p / 0.74) * 0.92;

                            ctx.globalAlpha = tipAlpha;
                            ctx.fillStyle = '#ffffff';
                            ctx.beginPath();
                            ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
                            ctx.fill();

                            ctx.strokeStyle = '#aef8ff';
                            ctx.lineWidth = 2.6;
                            ctx.beginPath();
                            ctx.moveTo(hx - ux * 20, hy - uy * 20);
                            ctx.lineTo(hx + ux * 22, hy + uy * 22);
                            ctx.stroke();
                        }

                        ctx.restore();
                    }
                } else if (b.isKnife && b.team === 'PLAYER') {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);

                    // 銀紫のアウタールミナス
                    ctx.fillStyle = 'rgba(216, 180, 254, 0.42)';
                    ctx.beginPath();
                    ctx.moveTo(0, -14);
                    ctx.lineTo(4.2, 2);
                    ctx.lineTo(0, 10);
                    ctx.lineTo(-4.2, 2);
                    ctx.closePath();
                    ctx.fill();

                    // 鋭利なナイフ刃体
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.moveTo(0, -12);
                    ctx.lineTo(2.6, 2);
                    ctx.lineTo(0, 6);
                    ctx.lineTo(-2.6, 2);
                    ctx.closePath();
                    ctx.fill();

                    // 中央の紫ライン＆鍔
                    ctx.strokeStyle = '#c084fc';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(0, -10);
                    ctx.lineTo(0, 8);
                    ctx.stroke();

                    ctx.fillStyle = '#a855f7';
                    ctx.fillRect(-3, 4, 6, 2);
                    ctx.restore();
                } else if (b.isButterfly && b.team === 'PLAYER') {
                    b.age = (b.age || 0) + 0.016;
                    const flap = 0.55 + Math.abs(Math.sin(b.age * 14 + (b.flapSeed || 0))) * 0.45;
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
                    ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
                    ctx.beginPath();
                    ctx.ellipse(-5 * flap, -2, 5.5 * flap, 4.5, -0.5, 0, Math.PI * 2);
                    ctx.ellipse(5 * flap, -2, 5.5 * flap, 4.5, 0.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(251, 207, 232, 0.9)';
                    ctx.beginPath();
                    ctx.ellipse(-3.5 * flap, 3, 3.5 * flap, 3, 0.4, 0, Math.PI * 2);
                    ctx.ellipse(3.5 * flap, 3, 3.5 * flap, 3, -0.4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(-1, -5, 2, 11);
                    ctx.restore();
                } else if (b.isWave && b.team === 'PLAYER') {
                    const pulse = 1 + Math.sin((b.age || 0) * 28) * 0.12;
                    const r = (b.radius || 9) * pulse;
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
                    ctx.globalCompositeOperation = 'lighter';

                    // 後方波動リング
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.ellipse(0, 7, r * 0.85, r * 0.42, 0, 0, Math.PI * 2);
                    ctx.stroke();

                    // 外側エネルギー波紋
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
                    ctx.fill();

                    // メイン波動オーラ・前衛三日月波
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath();
                    ctx.arc(0, 0, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = '#bae6fd';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.arc(0, 1, r * 1.18, -Math.PI * 0.82, -Math.PI * 0.18, false);
                    ctx.stroke();

                    // 純白エネルギーコア
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.restore();
                } else if (b.isIdol && b.team === 'PLAYER') {
                    const spin = (b.spinAngle !== undefined) ? b.spinAngle : ((b.age || 0) * (b.spinSpeed || 8.5));
                    const sz = b.drawSize || 48;
                    ctx.save();
                    ctx.translate(b.x, b.y);

                    // 偶像弾の黄金オーラ輪
                    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
                    ctx.lineWidth = Math.max(2, sz * 0.02);
                    ctx.beginPath();
                    ctx.arc(0, 0, sz * 0.52, spin, spin + Math.PI * 1.45);
                    ctx.stroke();

                    ctx.rotate(spin);
                    const hImg = window.haniwaImg;
                    if (hImg && hImg.complete && hImg.naturalWidth > 0) {
                        const aspect = hImg.naturalWidth / (hImg.naturalHeight || hImg.naturalWidth);
                        const drawW = aspect >= 1 ? sz : sz * aspect;
                        const drawH = aspect >= 1 ? sz / aspect : sz;
                        ctx.drawImage(hImg, -drawW / 2, -drawH / 2, drawW, drawH);
                    } else {
                        // 画像未読込時フォールバック（埴輪シルエット）
                        ctx.fillStyle = '#d99b66';
                        ctx.strokeStyle = '#fef3c7';
                        ctx.lineWidth = Math.max(1.4, sz * 0.025);
                        ctx.beginPath();
                        ctx.ellipse(0, -sz * 0.14, sz * 0.24, sz * 0.22, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                        ctx.fillRect(-sz * 0.18, sz * 0.04, sz * 0.36, sz * 0.32);
                        ctx.strokeRect(-sz * 0.18, sz * 0.04, sz * 0.36, sz * 0.32);
                        ctx.fillStyle = '#3b2412';
                        const eyeR = Math.max(2.6, sz * 0.055);
                        const mouthR = Math.max(3.2, sz * 0.068);
                        ctx.beginPath();
                        ctx.arc(-sz * 0.08, -sz * 0.17, eyeR, 0, Math.PI * 2);
                        ctx.arc(sz * 0.08, -sz * 0.17, eyeR, 0, Math.PI * 2);
                        ctx.arc(0, -sz * 0.07, mouthR, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                } else if (b.isNormal && b.team === 'PLAYER') {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
                    let w = 11, h = 24;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(-w / 2, -h / 2, w, h);
                    ctx.strokeStyle = '#88ddff';
                    ctx.lineWidth = 1.4;
                    ctx.strokeRect(-w / 2, -h / 2, w, h);
                    ctx.restore();
                } else if (b.isSweeper) {
                    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
                    let grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius);
                    grad.addColorStop(0, 'rgba(0, 100, 255, 0)');
                    grad.addColorStop(0.5, 'rgba(0, 100, 255, 0)');
                    grad.addColorStop(0.75, 'rgba(0, 100, 255, 0.6)');
                    grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.9)');
                    grad.addColorStop(1, 'rgba(255, 255, 255, 1)');

                    ctx.fillStyle = grad;
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'; ctx.lineWidth = 1; ctx.stroke();
                } else if (b.isStar) {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    let rotAngle = (performance.now() * 0.005) + (b.x * 0.05);
                    ctx.rotate(rotAngle);
                    let drawRadius = b.radius * 1.6;
                    let color = b.color || (b.team === 'PLAYER' ? '#55aaff' : '#ff4444');
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    for (let i = 0; i < 10; i++) {
                        let r = (i % 2 === 0) ? drawRadius : drawRadius * 0.45;
                        let a = (Math.PI * 2 / 10) * i - Math.PI / 2;
                        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                    }
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(0, 0, drawRadius * 0.3, 0, Math.PI * 2); ctx.fill();

                    ctx.restore();
                } else if (b.bulletImage === 'light') {
                    // 光弾の実体（白い円、コア）の描画
                    let drawRadius = b.radius * 1.2;
                    let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    let multf = (b.multf !== undefined) ? b.multf : ((b.asba !== undefined) ? b.asba : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
                    if (isNaN(multf) || multf < 0) multf = 1;
                    let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
                    if (isNaN(multlr) || multlr < 0) multlr = 1;

                    ctx.fillStyle = '#ffffff'; // 中央は白固定
                    if (multf === 1 && multlr === 1) {
                        ctx.beginPath();
                        ctx.arc(b.x, b.y, drawRadius, 0, Math.PI * 2);
                        ctx.fill();
                    } else {
                        let angle;
                        if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                            let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                            if (b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
                            angle = spriteAngleRad + Math.PI / 2;
                        } else {
                            angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                        }
                        const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                        ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                        ctx.beginPath();
                        ctx.ellipse(0, drawRadius * (1 - multf), Math.max(0.1, drawRadius * multlr), Math.max(0.1, drawRadius * multf), 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.setTransform(1, 0, 0, 1, 0, 0);
                    }
                } else {
                    let drawRadius = b.radius * 1.5;
                    let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                    let multf = (b.multf !== undefined) ? b.multf : ((b.asba !== undefined) ? b.asba : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
                    if (isNaN(multf) || multf < 0) multf = 1;
                    let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
                    if (isNaN(multlr) || multlr < 0) multlr = 1;

                    let varImg = vars ? (vars.bulletImage || vars.image) : null;
                    let rawImgKey = (varImg && varImg !== 'none' && varImg !== '""' && varImg !== "''") ? varImg : (b.bulletImage || varImg || 'none');
                    let imgKey = rawImgKey ? String(rawImgKey).trim().replace(/^['"]|['"]$/g, '') : null;
                    if (imgKey === '""' || imgKey === "''" || !imgKey) imgKey = 'none';

                    let cleanImgKey = (imgKey !== 'none') ? imgKey.replace(/\.png$/i, '').replace(/^pallets\//i, '') : 'none';

                    let isPalette = (b.bulletType === 'palette') || (vars && vars.bulletType === 'palette') ||
                                    (window.paletteBulletSet && (window.paletteBulletSet.has(imgKey) || window.paletteBulletSet.has(cleanImgKey) || window.paletteBulletSet.has('pallets/' + cleanImgKey)));

                    if (isPalette && (!cleanImgKey || cleanImgKey === 'none' || cleanImgKey === 'normal')) {
                        cleanImgKey = 'rednormal';
                        imgKey = 'rednormal';
                    }

                    if (PLAYER_SHOT_BULLET_IMAGE_KEYS.has(cleanImgKey)) {
                        drawPlayerShotAsBulletImage(ctx, b, cleanImgKey, drawRadius, multf, multlr, vars);
                    } else if (imgKey && imgKey !== 'none') {
                        let texture = null;
                        const isOnryou = isOnryouBulletKey(imgKey) || isOnryouBulletKey(cleanImgKey);
                        const isLightOnryou = isOnryou && (isLightOnryouBulletKey(imgKey) || isLightOnryouBulletKey(cleanImgKey));

                        if (isOnryou) {
                            if (b.animOffset === undefined) {
                                b.animOffset = (vars && vars.animOffset !== undefined) ? Number(vars.animOffset) : (Math.random() * 10000);
                            }
                            let animInterval = (vars && vars.animInterval !== undefined) ? Number(vars.animInterval) :
                                               ((vars && vars.animSpeed !== undefined) ? Number(vars.animSpeed) : (window.ONRYOU_ANIM_INTERVAL || 125));
                            texture = getOnryouAnimatedTexture(cleanImgKey, b.color, animInterval, b.animOffset);
                        } else {
                            const texMeta = resolveBulletTextureMeta(b, vars);
                            texture = texMeta ? texMeta.texture : null;
                        }

                        if (isOnryou) {
                            // 怨霊弾の描画（通常怨霊: 加算スプライト+白弾 / 光式怨霊: 白弾コアを最前面に乗せる）
                            let angle;
                            if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                                let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                                if (b.bulletState.isPlayerSide) {
                                    spriteAngleRad = -spriteAngleRad;
                                }
                                angle = spriteAngleRad + Math.PI / 2;
                            } else {
                                angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                            }
                            const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                            ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);

                            let spriteScale = (vars && vars.spriteScale !== undefined) ? Number(vars.spriteScale) : 1.6;
                            let spriteRadius = b.radius * spriteScale;
                            let spriteOffsetY = (vars && vars.spriteOffsetY !== undefined) ? Number(vars.spriteOffsetY) : (spriteRadius * 0.22);

                            if (!isLightOnryou && texture && (texture.complete === undefined || texture.complete)) {
                                // 通常怨霊: 怨霊スプライト画像を加算合成（lighter）で描画
                                ctx.globalCompositeOperation = 'lighter';
                                if (multf === 1 && multlr === 1) {
                                    ctx.drawImage(texture, -spriteRadius, spriteOffsetY - spriteRadius, spriteRadius * 2, spriteRadius * 2);
                                } else {
                                    ctx.drawImage(texture, -spriteRadius * multlr, spriteOffsetY + spriteRadius * (1 - 2 * multf), spriteRadius * 2 * multlr, spriteRadius * 2 * multf);
                                }
                                ctx.globalCompositeOperation = isAdd ? 'lighter' : 'source-over';
                            }
                            // （光式怨霊は先行オーラパスでオーラ画像を既に加算描画済み）

                            // 白い弾（コア）を中心 (0, 0) に描画（当たり判定と完全一致）
                            let coreOffsetY = (vars && vars.coreOffset !== undefined) ? Number(vars.coreOffset) : ((vars && vars.coreOffsetY !== undefined) ? Number(vars.coreOffsetY) : 0);
                            let coreR = (vars && vars.coreRadius !== undefined) ? Number(vars.coreRadius) : ((vars && vars.coreR !== undefined) ? Number(vars.coreR) : (b.radius * 0.6));
                            ctx.fillStyle = '#ffffff';
                            ctx.beginPath();
                            ctx.arc(0, coreOffsetY, Math.max(0.5, coreR), 0, Math.PI * 2);
                            ctx.fill();

                            ctx.setTransform(1, 0, 0, 1, 0, 0); // リセット
                        } else if (texture && (texture.complete === undefined || texture.complete)) {
                            // 最適化: ctx.save/restore の代わりに setTransform を使用
                            // spriteAngleが定義されている場合はその絶対角度、なければ進行方向の角度を使用
                            let angle;
                            if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                                let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                                if (b.bulletState.isPlayerSide) {
                                    spriteAngleRad = -spriteAngleRad;
                                }
                                angle = spriteAngleRad + Math.PI / 2;
                            } else {
                                angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                            }
                            const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                            ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                            if (multf === 1 && multlr === 1) {
                                ctx.drawImage(texture, -drawRadius, -drawRadius, drawRadius * 2, drawRadius * 2);
                            } else {
                                ctx.drawImage(texture, -drawRadius * multlr, drawRadius * (1 - 2 * multf), drawRadius * 2 * multlr, drawRadius * 2 * multf);
                            }
                            ctx.setTransform(1, 0, 0, 1, 0, 0); // リセット
                        } else {
                            let color = b.color || (b.team === 'PLAYER' ? '#55aaff' : '#ff4444');
                            ctx.fillStyle = color;
                            if (multf === 1 && multlr === 1) {
                                ctx.beginPath(); ctx.arc(b.x, b.y, drawRadius, 0, Math.PI * 2); ctx.fill();
                            } else {
                                let angle;
                                if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                                    let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                                    if (b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
                                    angle = spriteAngleRad + Math.PI / 2;
                                } else {
                                    angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                                }
                                const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                                ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                                ctx.beginPath();
                                ctx.ellipse(0, drawRadius * (1 - multf), Math.max(0.1, drawRadius * multlr), Math.max(0.1, drawRadius * multf), 0, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.setTransform(1, 0, 0, 1, 0, 0);
                            }
                        }
                    } else {
                        let color = b.color || (b.team === 'PLAYER' ? '#55aaff' : '#ff4444');
                        ctx.fillStyle = color;
                        if (multf === 1 && multlr === 1) {
                            ctx.beginPath(); ctx.arc(b.x, b.y, drawRadius, 0, Math.PI * 2); ctx.fill();
                        } else {
                            let angle;
                            if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                                let spriteAngleRad = (Number(vars.spriteAngle) || 0) * Math.PI / 180;
                                if (b.bulletState.isPlayerSide) spriteAngleRad = -spriteAngleRad;
                                angle = spriteAngleRad + Math.PI / 2;
                            } else {
                                angle = Math.atan2(b.vy, b.vx) + Math.PI / 2;
                            }
                            const _cosA = Math.cos(angle), _sinA = Math.sin(angle);
                            ctx.setTransform(_cosA, _sinA, -_sinA, _cosA, b.x, b.y);
                            ctx.beginPath();
                            ctx.ellipse(0, drawRadius * (1 - multf), Math.max(0.1, drawRadius * multlr), Math.max(0.1, drawRadius * multf), 0, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.setTransform(1, 0, 0, 1, 0, 0);
                        }
                    }
                }

                if (curTrans > 0) {
                    ctx.globalAlpha = prevAlpha;
                }
                if (isAdd) {
                    ctx.globalCompositeOperation = prevComposite;
                }

                // デバッグ用当たり判定の描画（Dキー押下時）
                if (window.debugShowHitboxes) {
                    flushTrailWebGLBatch(ctx);
                    let bHitR = getBulletHitRadius(b);
                    ctx.save();
                    if (b.isLaser) {
                        if (b.isStretchedLaser) {
                            const slData = (bHitR > 0) ? getStretchedLaserEllipseHitData(b, bHitR) : null;
                            if (slData) {
                                ctx.translate(slData.centerX, slData.centerY);
                                ctx.rotate(slData.rad + Math.PI / 2);
                                ctx.beginPath();
                                ctx.ellipse(0, 0, Math.max(0.5, slData.rx), Math.max(0.5, slData.ry), 0, 0, Math.PI * 2);
                                ctx.fillStyle = 'rgba(0, 255, 0, 0.35)';
                                ctx.strokeStyle = '#00ff00';
                                ctx.lineWidth = 1.5;
                                ctx.fill();
                                ctx.stroke();
                            }
                        } else {
                            let x1 = b.x;
                            let y1 = b.y;
                            let x2, y2;
                            if (b.isCustomBeam && b.bulletState) {
                                let rad = (b.bulletState.variables.angle || 0) * Math.PI / 180;
                                if (b.bulletState.isPlayerSide) rad = -rad;
                                x2 = b.x + Math.cos(rad) * 1200;
                                y2 = b.y + Math.sin(rad) * 1200;
                            } else {
                                let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                let dx = b.vx / (speed || 1);
                                let dy = b.vy / (speed || 1);
                                let len = 80;
                                x2 = b.x - dx * len;
                                y2 = b.y - dy * len;
                            }
                            ctx.beginPath();
                            ctx.moveTo(x1, y1);
                            ctx.lineTo(x2, y2);
                            ctx.lineWidth = bHitR * 2;
                            ctx.strokeStyle = 'rgba(0, 255, 0, 0.4)';
                            ctx.stroke();
                        }
                    } else if (b.isTrail) {
                        let history = b.trailHistory || [];
                        if (history.length > 0) {
                            const trailInfo = computeTrailHitNodes(b);
                            const tNodes = trailInfo.nodes;

                            ctx.strokeStyle = '#00ff00';
                            ctx.lineWidth = 1.5;
                            ctx.fillStyle = 'rgba(0, 255, 0, 0.35)';

                            ctx.beginPath();
                            // ノードを適度にサンプリングしてポリゴンパスをバッチ構築
                            let step = Math.max(1, Math.floor(history.length / 12));
                            for (let k = 0; k < history.length - 1; k += step) {
                                let kNext = Math.min(history.length - 1, k + step);
                                let p1 = history[k];
                                let p2 = history[kNext];
                                let r1 = tNodes[k].rHit;
                                let r2 = tNodes[kNext].rHit;
                                if (r1 <= 0.1 && r2 <= 0.1) continue;

                                let dx = p2.x - p1.x;
                                let dy = p2.y - p1.y;
                                let dist = Math.hypot(dx, dy);

                                if (dist > 0.1) {
                                    let angle = Math.atan2(dy, dx);
                                    let nx = -Math.sin(angle);
                                    let ny = Math.cos(angle);

                                    let ax = p1.x + nx * r1;
                                    let ay = p1.y + ny * r1;
                                    let bx = p1.x - nx * r1;
                                    let by = p1.y - ny * r1;
                                    let cx = p2.x + nx * r2;
                                    let cy = p2.y + ny * r2;
                                    let dxPt = p2.x - nx * r2;
                                    let dyPt = p2.y - ny * r2;

                                    ctx.moveTo(ax, ay);
                                    ctx.lineTo(cx, cy);
                                    ctx.lineTo(dxPt, dyPt);
                                    ctx.lineTo(bx, by);
                                    ctx.closePath();
                                }
                            }
                            if (history.length > 0) {
                                let pHead = history[0];
                                let rHead = tNodes[0].rHit;
                                if (rHead > 0.1) {
                                    ctx.moveTo(pHead.x + rHead, pHead.y);
                                    ctx.arc(pHead.x, pHead.y, rHead, 0, Math.PI * 2);
                                }
                            }
                            ctx.fill();
                            ctx.stroke();
                        }
                    } else if (b.bulletImage === 'sword') {
                        ctx.strokeStyle = '#00ff00';
                        ctx.lineWidth = 1.5;
                        ctx.fillStyle = 'rgba(0, 255, 0, 0.35)';
                        
                        let speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                        let dx = b.vx / (speed || 1);
                        let dy = b.vy / (speed || 1);
                        let step = bHitR * 1.3;
                        
                        for (let k = 0; k <= 4; k++) {
                            let cx = b.x + dx * (k * step);
                            let cy = b.y + dy * (k * step);
                            ctx.beginPath();
                            ctx.arc(cx, cy, bHitR, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                        }
                    } else {
                        let aspectData = getAspectBulletHitData(b, bHitR);
                        if (aspectData.isAspect) {
                            ctx.save();
                            ctx.translate(aspectData.centerX, aspectData.centerY);
                            let angle = Math.atan2(aspectData.dirY, aspectData.dirX) + Math.PI / 2;
                            ctx.rotate(angle);
                            ctx.strokeStyle = '#00ff00';
                            ctx.lineWidth = 1.5;
                            ctx.fillStyle = 'rgba(0, 255, 0, 0.35)';
                            ctx.beginPath();
                            ctx.ellipse(0, 0, aspectData.rx, aspectData.ry, 0, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                            ctx.restore();
                        } else {
                            ctx.strokeStyle = '#00ff00';
                            ctx.lineWidth = 1.5;
                            ctx.fillStyle = 'rgba(0, 255, 0, 0.35)';
                            ctx.beginPath();
                            ctx.arc(b.x, b.y, bHitR, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                        }
                    }
                    ctx.restore();
                }
            } // end of special bullet draw block
            } // end of for _bsi loop
            flushTrailWebGLBatch(ctx);
            } // end of for _pass loop
            } // end of for _teamPass loop
            window.perfDrawB = performance.now() - tDrawBStart;

            // 魔法陣（Magic Circles）の描画
            magicCircles.forEach(mc => {
                ctx.save();
                
                // 外側リング
                let pulse = 1 + 0.05 * Math.sin(performance.now() / 120 + mc.x);
                let angle = (performance.now() * 0.001) % (Math.PI * 2);
                
                ctx.strokeStyle = mc.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(mc.x, mc.y, mc.radius * pulse, 0, Math.PI * 2);
                ctx.stroke();
                
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(mc.x, mc.y, mc.radius * pulse * 0.85, 0, Math.PI * 2);
                ctx.stroke();
                
                ctx.translate(mc.x, mc.y);
                ctx.rotate(angle);
                ctx.shadowBlur = 0;
                
                // 六角星の描画
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    let a1 = (Math.PI / 3) * i;
                    let a2 = (Math.PI / 3) * (i + 2);
                    let x1 = Math.cos(a1) * mc.radius * 0.75;
                    let y1 = Math.sin(a1) * mc.radius * 0.75;
                    let x2 = Math.cos(a2) * mc.radius * 0.75;
                    let y2 = Math.sin(a2) * mc.radius * 0.75;
                    if (i === 0) ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                }
                ctx.strokeStyle = mc.color;
                ctx.lineWidth = 1;
                ctx.stroke();
                
                // 内側の小さな円
                ctx.beginPath();
                ctx.arc(0, 0, mc.radius * 0.4, 0, Math.PI * 2);
                ctx.stroke();
                
                ctx.restore();
            });

            // 自機の描画
            let pImg = reimuImg_idle;
            let pFlipX = false;
 
            if (window.autoDodgeMode && player.autoDodgeDx !== undefined) {
                if (player.autoDodgeDx < -0.01) { pImg = reimuImg_left; }
                else if (player.autoDodgeDx > 0.01) { pImg = reimuImg_left; pFlipX = true; }
                else { pImg = reimuImg_idle; }
            } else if (inputState.left) {
                pImg = reimuImg_left;
            } else if (inputState.right) {
                pImg = reimuImg_left; pFlipX = true;
            } else {
                pImg = reimuImg_idle;
            }
 
            const animIndex = Math.floor(performance.now() / 150) % 4;
            const drawW = 48, drawH = 48;
 
            let showPlayer = true;
            if (player.respawnDelay && player.respawnDelay > 0) {
                showPlayer = false;
            } else if (window.devInvincibleMode) {
                showPlayer = true; // 無敵DEVモード中は常に表示（点滅なし）
            } else if (isCustomCardTesting && typeof window.playerInvincibleTimer === 'number' && window.playerInvincibleTimer > 0) {
                showPlayer = (Math.floor(performance.now() / 80) % 2 === 0);
            }
 
            if (showPlayer) {
                // --- オートよけモード エメラルドオーラ（後ろに描画）---
                if (window.autoDodgeMode) {
                    const now = performance.now();
                    const pulse = 0.7 + 0.3 * Math.sin(now / 150);
                    const rotAngle = (now / 350) % (Math.PI * 2);
                    ctx.save();
                    ctx.translate(player.x, player.y);

                    // 外側グロー
                    const outerR = 34 + 6 * pulse;
                    const gGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, outerR);
                    gGlow.addColorStop(0, `rgba(0, 255, 180, ${0.45 * pulse})`);
                    gGlow.addColorStop(0.5, `rgba(0, 220, 200, ${0.25 * pulse})`);
                    gGlow.addColorStop(1, 'rgba(0, 200, 200, 0)');
                    ctx.fillStyle = gGlow;
                    ctx.beginPath();
                    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
                    ctx.fill();

                    // 回転する8方角サークル＆スパーク
                    ctx.rotate(rotAngle);
                    ctx.strokeStyle = `rgba(0, 255, 200, ${0.65 * pulse})`;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.arc(0, 0, 20, 0, Math.PI * 2);
                    ctx.stroke();

                    // 4方向のミニ菱形
                    for (let s = 0; s < 4; s++) {
                        const a = s * Math.PI / 2;
                        const distR = 25;
                        ctx.beginPath();
                        ctx.arc(Math.cos(a) * distR, Math.sin(a) * distR, 2.5, 0, Math.PI * 2);
                        ctx.fillStyle = '#00ffff';
                        ctx.fill();
                    }

                    // 自機頭上の AUTO バッジ
                    ctx.rotate(-rotAngle);
                    ctx.font = 'bold 9px monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    ctx.fillStyle = '#00ffcc';
                    ctx.shadowColor = '#00ffcc';
                    ctx.shadowBlur = 4;
                    ctx.fillText('AUTO', 0, -26);

                    ctx.restore();
                }

                // --- 開発者黄金オーラ（後ろに描画）---
                if (window.devInvincibleMode) {
                    const now = performance.now();
                    const pulse = 0.6 + 0.4 * Math.sin(now / 180); // 呼吸するパルス
                    const rotAngle = (now / 400) % (Math.PI * 2);
                    ctx.save();
                    ctx.translate(player.x, player.y);

                    // 外側の放射グロー
                    const outerR = 38 + 8 * pulse;
                    const gGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, outerR);
                    gGlow.addColorStop(0,   `rgba(255, 240, 80, ${0.55 * pulse})`);
                    gGlow.addColorStop(0.5, `rgba(255, 200, 0, ${0.35 * pulse})`);
                    gGlow.addColorStop(1,   'rgba(255, 180, 0, 0)');
                    ctx.fillStyle = gGlow;
                    ctx.beginPath();
                    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
                    ctx.fill();

                    // 回転する8角星形スパーク
                    ctx.rotate(rotAngle);
                    ctx.strokeStyle = `rgba(255, 230, 50, ${0.7 * pulse})`;
                    ctx.lineWidth = 1.5;
                    const spikes = 8, innerR2 = 18, outerR2 = 30;
                    ctx.beginPath();
                    for (let s = 0; s < spikes * 2; s++) {
                        const r2 = s % 2 === 0 ? outerR2 : innerR2;
                        const a = (s * Math.PI) / spikes;
                        if (s === 0) ctx.moveTo(Math.cos(a) * r2, Math.sin(a) * r2);
                        else ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
                    }
                    ctx.closePath();
                    ctx.stroke();

                    ctx.restore();
                }

                ctx.save();
                ctx.translate(player.x, player.y);
                if (pFlipX) ctx.scale(-1, 1);

                // devInvincibleMode 時は黄金tintを自機スプライトに重ねる
                if (window.devInvincibleMode) {
                    ctx.filter = 'sepia(1) saturate(5) hue-rotate(10deg) brightness(1.4)';
                }

                if (pImg && pImg.complete && pImg.naturalWidth > 0 && pImg.src.indexOf("dummy") === -1) {
                    let spriteW = pImg.naturalWidth >= 192 ? 48 : pImg.naturalWidth;
                    let spriteH = pImg.naturalHeight >= 48 ? 48 : pImg.naturalHeight;
                    let srcX = (pImg.naturalWidth >= 192) ? animIndex * 48 : 0;
                    ctx.drawImage(pImg, srcX, 0, spriteW, spriteH, -drawW / 2, -drawH / 2, drawW, drawH);
                } else {
                    ctx.fillStyle = '#888888';
                    ctx.fillRect(-12, -16, 24, 32);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText("自機", 0, 0);
                }
                ctx.filter = 'none';
                ctx.restore();
            }

            // 霊撃（ボム）の描画
            activeReigekis.forEach(r => {
                ctx.save();
                let isPlayer = r.team === 'PLAYER';
                let grad = ctx.createRadialGradient(r.x, r.y, r.radius * 0.4, r.x, r.y, r.radius);
                if (isPlayer) {
                    grad.addColorStop(0, 'rgba(0, 255, 120, 0)');
                    grad.addColorStop(0.7, 'rgba(0, 255, 150, 0.15)');
                    grad.addColorStop(0.9, 'rgba(0, 255, 180, 0.45)');
                    grad.addColorStop(1, 'rgba(200, 255, 220, 0.8)');
                } else {
                    grad.addColorStop(0, 'rgba(255, 0, 80, 0)');
                    grad.addColorStop(0.7, 'rgba(255, 50, 100, 0.15)');
                    grad.addColorStop(0.9, 'rgba(255, 80, 120, 0.45)');
                    grad.addColorStop(1, 'rgba(255, 200, 220, 0.8)');
                }

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = isPlayer ? 'rgba(150, 255, 200, 0.7)' : 'rgba(255, 150, 180, 0.7)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.stroke();

                let spellCount = 8;
                for (let k = 0; k < spellCount; k++) {
                    let spellAngle = (r.timer * 3) + (Math.PI * 2 / spellCount) * k;
                    let sx = r.x + Math.cos(spellAngle) * (r.radius * 0.8);
                    let sy = r.y + Math.sin(spellAngle) * (r.radius * 0.8);

                    ctx.save();
                    ctx.translate(sx, sy);
                    ctx.rotate(spellAngle + Math.PI / 2);

                    if (isPlayer) {
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(-4, -9, 8, 18);
                        ctx.strokeStyle = '#ff3333';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(-4, -9, 8, 18);

                        ctx.fillStyle = '#ff3333';
                        ctx.fillRect(-2, -5, 4, 10);
                    } else {
                        ctx.fillStyle = '#ffbbee';
                        ctx.beginPath();
                        ctx.ellipse(0, 0, 5, 8, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#ff66aa';
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                    ctx.restore();
                }
                ctx.restore();
            });

            // オプション（陰陽玉）の描画
            let bCount = player.bombs;
            if (bCount >= 2 && showPlayer) {
                player.optionAngle = (player.optionAngle || 0) + 0.05;
                let optionCount = bCount - 1;
                if (bCount >= 4) optionCount = 4;

                for (let k = 0; k < optionCount; k++) {
                    let angle = player.optionAngle + (Math.PI * 2 / optionCount) * k;
                    let radius = 24;
                    let ox = player.x + Math.cos(angle) * radius;
                    let oy = player.y + Math.sin(angle) * radius + 5;

                    ctx.save();
                    ctx.translate(ox, oy);
                    ctx.rotate(angle * 2);

                    ctx.beginPath();
                    ctx.arc(0, 0, 6, 0, Math.PI * 2);
                    ctx.fillStyle = '#ffffff';
                    ctx.fill();
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = 1;
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.arc(0, 0, 6, -Math.PI / 2, Math.PI / 2);
                    ctx.fillStyle = '#000000';
                    ctx.fill();

                    ctx.beginPath();
                    ctx.arc(0, -3, 3, 0, Math.PI * 2);
                    ctx.fillStyle = '#000000';
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(0, 3, 3, 0, Math.PI * 2);
                    ctx.fillStyle = '#ffffff';
                    ctx.fill();
                    ctx.restore();
                }
            }

            // 低速移動（Shiftキー）押下時のみグレイズ範囲を表示
            if (inputState.slow) {
                ctx.beginPath();
                ctx.arc(player.x, player.y, player.grazeRadius, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // 自機の当たり判定（白と枠線の色の逆転＆赤・青切り替え）
            if (showPlayer) {
                let outerColor = (window.hitboxColorSetting === 'blue') ? '#0088ff' : 'red';
                ctx.beginPath();
                ctx.arc(player.x, player.y, player.hitboxRadius + 1.5, 0, Math.PI * 2);
                ctx.fillStyle = 'white';
                ctx.fill();
                ctx.strokeStyle = outerColor;
                ctx.lineWidth = 1;
                ctx.stroke();

                // スローイングナイフ型：現在の射撃方向インジケーター
                const curShip = player.shipType || (window.getPlayerShipType ? window.getPlayerShipType() : 'normal');
                if (curShip === 'knife') {
                    const aimAng = (player.knifeAimAngle !== undefined && !isNaN(player.knifeAimAngle))
                        ? player.knifeAimAngle
                        : (-Math.PI / 2);
                    ctx.save();
                    ctx.translate(player.x, player.y);
                    ctx.rotate(aimAng + Math.PI / 2);
                    const baseAlpha = player.isSlowMoving ? 0.92 : 0.72;
                    ctx.fillStyle = player.isSlowMoving ? '#f0abfc' : '#d8b4fe';
                    const markerDirs = [1, -1];
                    for (let m = 0; m < markerDirs.length; m++) {
                        const s = markerDirs[m];
                        ctx.globalAlpha = s > 0 ? baseAlpha : baseAlpha * 0.65;
                        ctx.beginPath();
                        ctx.moveTo(0, -28 * s);
                        ctx.lineTo(5, -18 * s);
                        ctx.lineTo(0, -21 * s);
                        ctx.lineTo(-5, -18 * s);
                        ctx.closePath();
                        ctx.fill();
                    }
                    if (player.isSlowMoving) {
                        ctx.globalAlpha = baseAlpha;
                        ctx.strokeStyle = '#e879f9';
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.arc(0, 0, 19, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }

            // 食らいボム猶予サークル（被弾瞬間に現れ、可変猶予で自機中心へと収縮する可視化円）
            if (isCustomCardTesting && player.deathbombTimer > 0) {
                ctx.save();
                let maxT = player.deathbombMaxTimer || ((Number(player.deathbombWindowFrames) || 20) / 60);
                let progress = Math.max(0, Math.min(1, player.deathbombTimer / maxT)); // 1.0 -> 0.0
                let radius = Math.max(1, 56 * progress); // 56px -> 0pxに収縮

                // サークル内部の薄い危険警告フィル
                ctx.beginPath();
                ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 0, 80, ' + (0.22 * progress) + ')';
                ctx.fill();

                // 外側ネオン発光リング
                ctx.beginPath();
                ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = '#ff0055';
                ctx.lineWidth = 3.5;
                ctx.shadowBlur = 16;
                ctx.shadowColor = '#ff0055';
                ctx.stroke();

                // 内側ホワイトコアリング
                ctx.beginPath();
                ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.shadowBlur = 6;
                ctx.shadowColor = '#ffffff';
                ctx.stroke();

                // ターゲットロック風十字ガイドライン（四方から収縮）
                let markLen = 12 * progress;
                if (markLen > 2) {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y - radius - markLen);
                    ctx.lineTo(player.x, player.y - radius);
                    ctx.moveTo(player.x, player.y + radius);
                    ctx.lineTo(player.x, player.y + radius + markLen);
                    ctx.moveTo(player.x - radius - markLen, player.y);
                    ctx.lineTo(player.x - radius, player.y);
                    ctx.moveTo(player.x + radius, player.y);
                    ctx.lineTo(player.x + radius + markLen, player.y);
                    ctx.stroke();
                }

                ctx.restore();
            }

            // ショット着弾＆耐久弾破壊パーティクルの描画
            drawGameHitParticles(ctx);

            // 耐えた時の小さな爆発エフェクトの描画
            if (isCustomCardTesting && window.miniExplosionEffect) {
                window.miniExplosionEffect.forEach(p => {
                    ctx.save();
                    ctx.globalAlpha = p.alpha;
                    ctx.fillStyle = p.color || 'white';
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                });
            }

            // 衝撃波（波紋）の描画
            if (isCustomCardTesting && window.miniExplosionShockwave) {
                ctx.save();
                let sw = window.miniExplosionShockwave;
                if (window.isBossMode) {
                    // ボス戦（ボム波紋）: 回転する多重魔法波紋
                    let maxL = sw.maxLife || 1.0;
                    let alpha = Math.max(0, sw.life / maxL);
                    ctx.globalAlpha = alpha;
                    
                    ctx.translate(sw.x, sw.y);
                    ctx.rotate(sw.angle || 0);

                    // 外側メインリング
                    ctx.strokeStyle = '#00ffff';
                    ctx.lineWidth = 3.5;
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = '#00e5ff';
                    ctx.beginPath();
                    ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
                    ctx.stroke();

                    // 内側の逆回転破線リング
                    ctx.save();
                    ctx.rotate(-(sw.angle || 0) * 1.8);
                    ctx.setLineDash([14, 10]);
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(0, 0, sw.r * 0.75, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();

                    // 8方向の回転放射光芒線
                    ctx.strokeStyle = 'rgba(0, 255, 200, 0.7)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    for (let k = 0; k < 8; k++) {
                        let a = (Math.PI * 2 / 8) * k;
                        let cosA = Math.cos(a);
                        let sinA = Math.sin(a);
                        ctx.moveTo(cosA * sw.r * 0.4, sinA * sw.r * 0.4);
                        ctx.lineTo(cosA * sw.r * 0.95, sinA * sw.r * 0.95);
                    }
                    ctx.stroke();
                } else {
                    // 通常スペルテスト（被弾時波紋）: 過去のシンプルな白・シアン円波紋
                    let alpha = Math.max(0, sw.life / 0.5);
                    ctx.globalAlpha = alpha;
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 3;
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#00ffff';
                    ctx.beginPath();
                    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // 敵機の描画（シングル / ダブル対応）
            const drawBossUnitSprite = (bossUnit, isSecondBoss) => {
                if (!bossUnit) return;
                if (window.isBossMode && bossUnit.hp <= 0) return;

                let cImg;
                if (bossUnit.moveDir === -1) { cImg = youmuImg_left; }
                else if (bossUnit.moveDir === 1) { cImg = youmuImg_right; }
                else { cImg = youmuImg_idle; }

                const cpuAnimIndex = Math.floor(performance.now() / 150) % 4;
                const cpuDrawW = 72, cpuDrawH = 72; // 見た目サイズ 3/4 (72x72)

                ctx.save();
                ctx.translate(bossUnit.x, bossUnit.y);
                if (window.isEnduranceSpell) ctx.globalAlpha = 0.45;

                // ダブルボス時は区別用の回転マジックリングを描画
                if (window.isDoubleBossMode) {
                    ctx.save();
                    ctx.rotate((performance.now() / 1000) * (isSecondBoss ? -1.4 : 1.4));
                    ctx.strokeStyle = isSecondBoss ? 'rgba(80, 225, 255, 0.55)' : 'rgba(255, 95, 130, 0.55)';
                    ctx.lineWidth = 2;
                    ctx.setLineDash([8, 6]);
                    ctx.beginPath();
                    ctx.arc(0, 0, 42, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                if (cImg && cImg.complete && cImg.naturalWidth > 0 && cImg.src.indexOf("dummy") === -1) {
                    let spriteW = cImg.naturalWidth >= 192 ? 48 : cImg.naturalWidth;
                    let spriteH = cImg.naturalHeight >= 48 ? 48 : cImg.naturalHeight;
                    let srcX = (cImg.naturalWidth >= 192) ? cpuAnimIndex * 48 : 0;
                    if (isSecondBoss) {
                        // ボス2用のシアン系オフスクリーンキャッシュで見た目を差別化
                        if (!window._boss2TintCache) window._boss2TintCache = new Map();
                        const cacheKey = (cImg.src || '') + '_' + srcX;
                        let tinted = window._boss2TintCache.get(cacheKey);
                        if (!tinted) {
                            const off = document.createElement('canvas');
                            off.width = spriteW;
                            off.height = spriteH;
                            const octx = off.getContext('2d');
                            octx.drawImage(cImg, srcX, 0, spriteW, spriteH, 0, 0, spriteW, spriteH);
                            octx.globalCompositeOperation = 'source-atop';
                            octx.fillStyle = 'rgba(0, 200, 255, 0.35)';
                            octx.fillRect(0, 0, spriteW, spriteH);
                            tinted = off;
                            window._boss2TintCache.set(cacheKey, tinted);
                        }
                        ctx.drawImage(tinted, 0, 0, spriteW, spriteH, -cpuDrawW / 2, -cpuDrawH / 2, cpuDrawW, cpuDrawH);
                    } else {
                        ctx.drawImage(cImg, srcX, 0, spriteW, spriteH, -cpuDrawW / 2, -cpuDrawH / 2, cpuDrawW, cpuDrawH);
                    }
                } else {
                    ctx.fillStyle = isSecondBoss ? '#44ccff' : '#ff5555';
                    ctx.fillRect(-18, -24, 36, 48);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 14px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(isSecondBoss ? "敵2" : "敵機", 0, 0);
                }
                ctx.restore();
            };

            drawBossUnitSprite(cpu, false);
            if (window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active && cpu2.hp > 0) {
                drawBossUnitSprite(cpu2, true);
            }

            // 霊撃カットイン
            if (reigekiCutinTimer > 0) {
                ctx.save();
                ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
                ctx.fillRect(0, canvas.height / 2 - 60, PLAY_WIDTH, 120);

                let isPlayer = reigekiCutinOwner === 'PLAYER';
                ctx.strokeStyle = isPlayer ? 'rgba(0, 255, 150, 0.8)' : 'rgba(255, 50, 100, 0.8)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(0, canvas.height / 2 - 60);
                ctx.lineTo(PLAY_WIDTH, canvas.height / 2 - 60);
                ctx.moveTo(0, canvas.height / 2 + 60);
                ctx.lineTo(PLAY_WIDTH, canvas.height / 2 + 60);
                ctx.stroke();

                ctx.shadowColor = isPlayer ? 'rgba(0, 255, 120, 0.8)' : 'rgba(255, 50, 100, 0.8)';
                ctx.shadowBlur = 15;
                ctx.fillStyle = '#ffffff';
                ctx.font = "italic bold 36px 'Noto Serif JP', serif";
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(isPlayer ? '霊 撃 展開' : '敵 霊 撃 展開', PLAY_WIDTH / 2, canvas.height / 2 - 10);

                ctx.shadowBlur = 8;
                ctx.fillStyle = isPlayer ? '#ffdd33' : '#ff55aa';
                ctx.font = "bold 16px sans-serif";
                ctx.fillText(isPlayer ? '- REIGEKI CASTING -' : '- ENEMY REIGEKI CASTING -', PLAY_WIDTH / 2, canvas.height / 2 + 25);
                ctx.restore();
            }

            // バトルエフェクトの描画
            if (activeEffects.length > 0) {
                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                activeEffects.forEach((eff, idx) => {
                    let alpha = Math.min(1, eff.timer / 0.5); // フェードアウト
                    if (eff.timer > eff.maxTime - 0.3) {
                        alpha = Math.min(1, (eff.maxTime - eff.timer) / 0.3); // フェードイン
                    }
                    ctx.fillStyle = eff.color;
                    ctx.globalAlpha = alpha;
                    ctx.font = "bold 16px sans-serif";

                    // 重ならないようにずらす。かつ、徐々に上にスライドする
                    let slideY = (eff.maxTime - eff.timer) * 35;
                    let yPos = canvas.height / 2 - 100 - idx * 24 - slideY;

                    ctx.shadowColor = 'rgba(0,0,0,0.8)';
                    ctx.shadowBlur = 4;
                    ctx.fillText(eff.text, PLAY_WIDTH / 2, yPos);
                });
                ctx.restore();
            }

            if (isCustomCardTesting) {
                ctx.save();
                if (customCardTestEmitterDone && window.showDebugProfiler) {
                    // 弾消滅待ちフェーズ
                    ctx.fillStyle = 'rgba(0, 180, 255, 0.2)';
                    ctx.fillRect(0, 0, PLAY_WIDTH, 40);
                    ctx.strokeStyle = 'rgba(0, 180, 255, 0.6)';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(PLAY_WIDTH, 40); ctx.stroke();
                    ctx.fillStyle = '#00cfff';
                    ctx.font = "bold 14px 'Noto Serif JP', sans-serif";
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`◆ 弾消滅待ち… 残り${bullets.length}発 (全弾が消えたらクリア) ◆`, PLAY_WIDTH / 2, 20);
                    
                    if (bullets.length > 0) {
                        ctx.fillStyle = '#ffffff';
                        ctx.font = "10px monospace";
                        let first = bullets[0];
                        let stateText = `x:${first.x ? first.x.toFixed(1) : 'null'} y:${first.y ? first.y.toFixed(1) : 'null'} vx:${first.vx ? first.vx.toFixed(1) : 'null'} vy:${first.vy ? first.vy.toFixed(1) : 'null'} isL:${first.isLaser} isW:${first.isWarningLaser} isCB:${first.isCustomBeam}`;
                        if (first.bulletState) {
                            let vars = first.bulletState.variables;
                            stateText += ` timer:${vars.timer.toFixed(1)} warn:${vars.warningTime} active:${vars.activeTime}`;
                        }
                        ctx.fillText(stateText, PLAY_WIDTH / 2, 35);
                    }
                } else {
                    // 自作弾幕テストプレイ中の上部バナー表示を非表示にする
                }
                ctx.restore();
            }

            // スローモーション演出（timeScale < 1 の間、白銀・蒼白のフォーカスフィルターを薄く重ねる）
            if (typeof window.currentTimeScale === 'number' && window.currentTimeScale < 0.99) {
                const slowStrength = Math.min(1, Math.max(0, (1 - window.currentTimeScale) / 0.7));
                const playBottom = canvas.height - 24;
                ctx.save();
                ctx.fillStyle = `rgba(170, 225, 255, ${(0.14 * slowStrength).toFixed(3)})`;
                ctx.fillRect(0, 0, PLAY_WIDTH, playBottom);
                const vig = ctx.createRadialGradient(
                    PLAY_WIDTH * 0.5, playBottom * 0.5, PLAY_WIDTH * 0.22,
                    PLAY_WIDTH * 0.5, playBottom * 0.5, PLAY_WIDTH * 0.72
                );
                vig.addColorStop(0, 'rgba(180, 235, 255, 0)');
                vig.addColorStop(1, `rgba(10, 30, 55, ${(0.32 * slowStrength).toFixed(3)})`);
                ctx.fillStyle = vig;
                ctx.fillRect(0, 0, PLAY_WIDTH, playBottom);
                ctx.restore();
            }

            ctx.restore(); // 画面揺れ用のカメラ状態復元（右側UI描画の前に揺れを停止）

            // ── 東方星蓮船スタイル エネミーマーカー (Enemy Marker: ゲーム画面下の外枠内だけに配置) ──────────────────────────────
            {
                const playBottom = canvas.height - 24;
                ctx.save();
                // 弾やエフェクトが下枠にはみ出さないように下枠フレームを最前面で塗りつぶし
                ctx.fillStyle = '#06060c';
                ctx.fillRect(0, playBottom, PLAY_WIDTH, 24);

                // 下枠境界線（ボーダー）
                const glow = 0.55 + 0.2 * Math.sin(performance.now() / 800);
                ctx.strokeStyle = `rgba(120, 200, 255, ${glow})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, playBottom);
                ctx.lineTo(PLAY_WIDTH, playBottom);
                ctx.stroke();

                const drawEnemyMarkerForUnit = (bossUnit, labelText, isSecondBoss) => {
                    if (!bossUnit) return;
                    let isAlive = bossUnit.hp > 0 && (!window.spellTransitionTimer || window.spellTransitionTimer <= 0) && (!customCardDeathEffect && !window.customCardClearEffect);
                    if (!isAlive) return;
                    let markerX = Math.max(28, Math.min(PLAY_WIDTH - 28, bossUnit.x));
                    let textCenterY = playBottom + 12;
                    let now = performance.now();
                    let pulse = 0.85 + 0.15 * Math.sin(now / 150);

                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, playBottom, PLAY_WIDTH, 24);
                    ctx.clip();

                    let badgeGrad = ctx.createRadialGradient(markerX, textCenterY, 2, markerX, textCenterY, 36);
                    if (isSecondBoss) {
                        badgeGrad.addColorStop(0, `rgba(40, 210, 255, ${0.6 * pulse})`);
                        badgeGrad.addColorStop(0.6, `rgba(0, 140, 220, ${0.25 * pulse})`);
                    } else {
                        badgeGrad.addColorStop(0, `rgba(255, 20, 60, ${0.6 * pulse})`);
                        badgeGrad.addColorStop(0.6, `rgba(200, 0, 30, ${0.25 * pulse})`);
                    }
                    badgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = badgeGrad;
                    ctx.fillRect(markerX - 40, playBottom, 80, 24);

                    ctx.fillStyle = isSecondBoss ? '#22ddff' : '#ff2244';
                    ctx.shadowColor = isSecondBoss ? '#00ccff' : '#ff0033';
                    ctx.shadowBlur = 6 * pulse;
                    ctx.beginPath();
                    ctx.moveTo(markerX - 24, textCenterY);
                    ctx.lineTo(markerX - 20, textCenterY - 4.5);
                    ctx.lineTo(markerX - 16, textCenterY);
                    ctx.lineTo(markerX - 20, textCenterY + 4.5);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(markerX - 20, textCenterY, 1.2, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.font = "italic 900 11px 'Trebuchet MS', 'Arial Black', sans-serif";
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
                    ctx.lineWidth = 2.5;
                    ctx.strokeText(labelText, markerX + 5, textCenterY);

                    ctx.fillStyle = isSecondBoss
                        ? `rgb(${Math.floor(80 + 50 * pulse)}, ${Math.floor(220 + 35 * pulse)}, 255)`
                        : `rgb(255, ${Math.floor(60 + 50 * pulse)}, ${Math.floor(80 + 50 * pulse)})`;
                    ctx.shadowColor = isSecondBoss ? '#00ccff' : '#ff2244';
                    ctx.shadowBlur = 6 * pulse;
                    ctx.fillText(labelText, markerX + 5, textCenterY);
                    ctx.restore();
                };

                if (typeof cpu !== 'undefined' && cpu && (window.isBossMode || isCustomCardTesting || (typeof gameState !== 'undefined' && gameState === 'BATTLE'))) {
                    const isDouble = !!(window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active);
                    drawEnemyMarkerForUnit(cpu, isDouble ? "Boss 1" : "Enemy", false);
                    if (isDouble) {
                        drawEnemyMarkerForUnit(cpu2, "Boss 2", true);
                    }
                }
                ctx.restore();
            }

            // ── HUD描画 ──────────────────────────────
            if (isCustomCardTesting && !customCardTestEmitterDone && activeCards && activeCards[0]) {
                ctx.save();
                let card = activeCards[0];
                let t = Math.max(0, actionTimer);

                if (window.isBossMode) {
                    // ── 東方星蓮船スタイル ボス戦 HUD ──────────────────────────────
                    let isWarning = t <= 10;
                    let spellName = (card.name && card.name.trim()) ? card.name.trim() : '';
                    let isNonSpell = !spellName;

                    // 1. 最上部 HPバー (シングル1本 / ダブル2本)
                    const isDoubleHud = !!(window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active);
                    let hpBarX = isDoubleHud ? 26 : 12;
                    let hpBarW = PLAY_WIDTH - (isDoubleHud ? 144 : 130);

                    if (isDoubleHud) {
                        const drawSingleHpStrip = (unit, barY, barH, badge, isBoss2Bar) => {
                            let ratio = (unit && unit.maxHp > 0) ? Math.max(0, Math.min(1, unit.hp / unit.maxHp)) : 0;
                            ctx.fillStyle = isBoss2Bar ? '#44ddff' : '#ff6688';
                            ctx.font = "bold 10px sans-serif";
                            ctx.textAlign = 'right';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(badge, hpBarX - 5, barY + barH / 2);

                            ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
                            ctx.fillRect(hpBarX - 1, barY - 1, hpBarW + 2, barH + 2);
                            ctx.strokeStyle = isBoss2Bar ? 'rgba(100, 225, 255, 0.55)' : 'rgba(255, 160, 180, 0.55)';
                            ctx.lineWidth = 1;
                            ctx.strokeRect(hpBarX - 1, barY - 1, hpBarW + 2, barH + 2);

                            let grad = ctx.createLinearGradient(hpBarX, 0, hpBarX + hpBarW, 0);
                            if (isBoss2Bar) {
                                grad.addColorStop(0, '#33bbff');
                                grad.addColorStop(1, '#7755ff');
                            } else {
                                grad.addColorStop(0, '#ff9900');
                                grad.addColorStop(1, '#ff3355');
                            }
                            ctx.fillStyle = grad;
                            ctx.fillRect(hpBarX, barY, hpBarW * ratio, barH);
                        };
                        drawSingleHpStrip(cpu, 6, 4, '1', false);
                        drawSingleHpStrip(cpu2, 13, 4, '2', true);
                    } else {
                        let hpBarY = 8;
                        let hpBarH = 5;
                        let hpRatio = cpu.maxHp > 0 ? Math.max(0, Math.min(1, cpu.hp / cpu.maxHp)) : 1.0;

                        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
                        ctx.fillRect(hpBarX - 1, hpBarY - 1, hpBarW + 2, hpBarH + 2);
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(hpBarX - 1, hpBarY - 1, hpBarW + 2, hpBarH + 2);

                        let hpGrad = ctx.createLinearGradient(hpBarX, 0, hpBarX + hpBarW, 0);
                        if (isNonSpell) {
                            hpGrad.addColorStop(0, '#ffffff');
                            hpGrad.addColorStop(0.5, '#e8e8e8');
                            hpGrad.addColorStop(1, '#c0c0c0');
                        } else {
                            if (hpRatio > 0.5) {
                                hpGrad.addColorStop(0, '#ff9900');
                                hpGrad.addColorStop(1, '#ff3344');
                            } else if (hpRatio > 0.2) {
                                hpGrad.addColorStop(0, '#ffcc00');
                                hpGrad.addColorStop(1, '#ff6600');
                            } else {
                                hpGrad.addColorStop(0, '#ff3366');
                                hpGrad.addColorStop(1, '#ff0033');
                            }
                        }
                        ctx.fillStyle = hpGrad;
                        ctx.fillRect(hpBarX, hpBarY, hpBarW * hpRatio, hpBarH);
                    }

                    // 2. 右上 残り時間 (東方風: 整数部大・小数部小のスタイリッシュな斜体デジタル)
                    let totalFormatted = t.toFixed(2);
                    let parts = totalFormatted.split('.');
                    let intPart = parts[0];
                    let decPart = '.' + parts[1];

                    let rightEdge = PLAY_WIDTH - 12;
                    let baseY = 27; // ベースライン位置

                    let intFont = "italic bold 28px 'Trebuchet MS', 'Arial', 'Segoe UI', sans-serif";
                    let decFont = "italic bold 18px 'Trebuchet MS', 'Arial', 'Segoe UI', sans-serif";

                    // 小数部の幅計測
                    ctx.font = decFont;
                    let decW = ctx.measureText(decPart).width;
                    let decX = rightEdge - decW;
                    let intX = decX - 1;

                    let textColor = isWarning ? '#ff4444' : '#ffffff';
                    let timerAlpha = isWarning ? (0.7 + 0.3 * Math.sin(performance.now() / 150)) : 1.0;

                    // 影の描画
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
                    ctx.textBaseline = 'alphabetic';
                    
                    ctx.font = intFont;
                    ctx.textAlign = 'right';
                    ctx.fillText(intPart, intX + 1.5, baseY + 1.5);

                    ctx.font = decFont;
                    ctx.textAlign = 'left';
                    ctx.fillText(decPart, decX + 1.5, baseY + 1.5);

                    // 文字本体の描画
                    ctx.save();
                    ctx.globalAlpha = timerAlpha;
                    ctx.fillStyle = textColor;

                    ctx.font = intFont;
                    ctx.textAlign = 'right';
                    ctx.fillText(intPart, intX, baseY);

                    ctx.font = decFont;
                    ctx.textAlign = 'left';
                    ctx.fillText(decPart, decX, baseY);
                    ctx.restore();

                    // 3. 左上 ボス名 (大きめフォント) & 残りスペカ数
                    let bossName = (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.name) ? currentBoss.name : (isDoubleHud ? '双璧ボス' : '敵機');
                    if (bossName) {
                        const nameY = isDoubleHud ? 22 : 16;
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'top';
                        ctx.font = "bold 18px 'Noto Serif JP', sans-serif";
                        
                        // 影
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                        ctx.fillText(bossName, 13, nameY + 1);

                        // 本体
                        ctx.fillStyle = (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.color) ? currentBoss.color : '#88ffaa';
                        ctx.fillText(bossName, 12, nameY);

                        // ボス残機星マーク (★★★★: 通常弾幕は除外して名前付きスペルカードの残数のみ表示)
                        let starStr = '';
                        if (typeof currentBoss !== 'undefined' && currentBoss && Array.isArray(currentBoss.spells)) {
                            let currentSpellIdx = (typeof currentBossSpellIndex === 'number') ? currentBossSpellIndex : 0;
                            let remainingSpellCount = 0;
                            for (let si = currentSpellIdx; si < currentBoss.spells.length; si++) {
                                let spellRef = currentBoss.spells[si];
                                let spellObj = (typeof getBossSpell === 'function') ? getBossSpell(spellRef) : null;
                                let isNamedSpell = spellObj && spellObj.name && String(spellObj.name).trim().length > 0;
                                if (isNamedSpell) {
                                    remainingSpellCount++;
                                }
                            }
                            for (let si = 0; si < remainingSpellCount; si++) starStr += '★';
                        } else {
                            starStr = '★';
                        }
                        
                        if (starStr.length > 0) {
                            const starY = isDoubleHud ? 43 : 37;
                            ctx.font = "bold 13px sans-serif";
                            ctx.fillStyle = 'rgba(0,0,0,0.85)';
                            ctx.fillText(starStr, 13, starY + 1);
                            ctx.fillStyle = '#88ffaa';
                            ctx.fillText(starStr, 12, starY);
                        }
                    }

                    // 4. 右上 スペル名 ＆ 発動時アニメーション（通常弾幕時はスキップ）
                    let bannerEndX = PLAY_WIDTH - 10;
                    let bannerEndY = 34; // 右上・時間の下
                    let bannerStartY = canvas.height * 0.76; // 右下 (発動時)
                    let bannerH = 34;

                    let curBannerY = bannerEndY;
                    let isDeclaring = typeof window.spellDeclarationTimer === 'number' && window.spellDeclarationTimer > 0;
                    
                    if (isDeclaring && spellName) {
                        let elapsed = 2.8 - window.spellDeclarationTimer;
                        if (elapsed <= 2.0) {
                            // 最初の2秒間は画面右下に留まる
                            curBannerY = bannerStartY;
                        } else {
                            // 2秒後から0.8秒かけて加減速（Ease-In-Out）で上へスライド
                            let slideProgress = Math.min(1.0, (elapsed - 2.0) / 0.8);
                            let ease = slideProgress < 0.5 
                                ? 2 * slideProgress * slideProgress 
                                : 1 - Math.pow(-2 * slideProgress + 2, 2) / 2;
                            curBannerY = bannerStartY + (bannerEndY - bannerStartY) * ease;
                        }
                    }

                    if (spellName) {
                        ctx.font = "italic bold 24px 'Noto Serif JP', serif";
                        let textMetrics = ctx.measureText(spellName);
                        let bannerW = Math.max(260, textMetrics.width + 48);

                        // 背景帯 (深紅グラデーション帯)
                        let ribbonGrad = ctx.createLinearGradient(bannerEndX - bannerW, 0, bannerEndX, 0);
                        ribbonGrad.addColorStop(0, 'rgba(120, 0, 30, 0.0)');
                        ribbonGrad.addColorStop(0.25, 'rgba(120, 0, 30, 0.75)');
                        ribbonGrad.addColorStop(1.0, 'rgba(60, 0, 15, 0.9)');

                        ctx.fillStyle = ribbonGrad;
                        ctx.fillRect(bannerEndX - bannerW, curBannerY, bannerW, bannerH);

                        // 下部の赤い光るライン
                        let lineGrad = ctx.createLinearGradient(bannerEndX - bannerW, 0, bannerEndX, 0);
                        lineGrad.addColorStop(0, 'rgba(255, 50, 80, 0)');
                        lineGrad.addColorStop(0.3, 'rgba(255, 80, 120, 0.9)');
                        lineGrad.addColorStop(1.0, 'rgba(255, 200, 220, 1.0)');
                        ctx.fillStyle = lineGrad;
                        ctx.fillRect(bannerEndX - bannerW, curBannerY + bannerH - 2, bannerW, 2);

                        // スペル名テキスト
                        ctx.textAlign = 'right';
                        ctx.textBaseline = 'middle';
                        
                        // 黒シャドウ
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
                        ctx.fillText(spellName, bannerEndX - 13.5, curBannerY + bannerH / 2 + 1.5);

                        // 金・白グラデーション文字
                        let textGrad = ctx.createLinearGradient(0, curBannerY, 0, curBannerY + bannerH);
                        textGrad.addColorStop(0, '#ffffff');
                        textGrad.addColorStop(1, '#ffdd88');
                        ctx.fillStyle = textGrad;
                        ctx.fillText(spellName, bannerEndX - 15, curBannerY + bannerH / 2);

                        // 5. ボーナス情報表示（スペル名直下）
                        let bonusY = curBannerY + bannerH + 11;
                        ctx.textAlign = 'right';
                        ctx.textBaseline = 'middle';
                        if (!window.spellBonusFailed || window.isS2Danmaku) {
                            ctx.font = "italic bold 12px 'Trebuchet MS', 'Arial', sans-serif";
                            ctx.fillStyle = 'rgba(0,0,0,0.85)';
                            ctx.fillText('Bonus  ' + (window.spellCurrentBonus || 0).toLocaleString(), bannerEndX - 13.5, bonusY + 1);
                            ctx.fillStyle = '#ffdd88';
                            ctx.fillText('Bonus  ' + (window.spellCurrentBonus || 0).toLocaleString(), bannerEndX - 15, bonusY);
                        } else {
                            ctx.font = "italic bold 12px sans-serif";
                            ctx.fillStyle = 'rgba(0,0,0,0.85)';
                            ctx.fillText('Spell Bonus Failed', bannerEndX - 13.5, bonusY + 1);
                            ctx.fillStyle = '#ff6677';
                            ctx.fillText('Spell Bonus Failed', bannerEndX - 15, bonusY);
                        }

                        // 撃破演出中は右上バナー下にも撃破時間を併記
                        if (window.spellClearResult && window.spellClearResult.clearTime !== undefined) {
                            let rTimeStr = window.spellClearResult.isTimeout 
                                ? ('Time Out (' + (window.spellClearResult.duration || 30).toFixed(2) + 's)')
                                : ('Time  ' + window.spellClearResult.clearTime.toFixed(2) + 's');
                            let timeY = bonusY + 13;
                            ctx.font = "italic bold 11px monospace";
                            ctx.fillStyle = 'rgba(0,0,0,0.85)';
                            ctx.fillText(rTimeStr, bannerEndX - 13.5, timeY + 1);
                            ctx.fillStyle = '#e0e0ff';
                            ctx.fillText(rTimeStr, bannerEndX - 15, timeY);
                        }
                    }

                    // 6. プレイヤー情報（スコア、残機、ボム）
                    let missCount = typeof window.playerMissCount === 'number' ? window.playerMissCount : 0;
                    let maxMisses = typeof window.playerMaxMisses === 'number' ? window.playerMaxMisses : 2;
                    let lives = Math.max(0, maxMisses - missCount);
                    
                    let starText = 'Player: ';
                    if (maxMisses === Infinity) {
                        starText += '∞';
                    } else {
                        for (let li = 0; li < lives; li++) starText += '★';
                    }

                    let bombText = 'Bomb: ';
                    for (let bi = 0; bi < player.bombs; bi++) bombText += '★';

                    let scoreText = 'Score:  ' + (window.totalScore || 0).toLocaleString();

                    const shipSpec = (typeof window.getPlayerShipSpec === 'function') ? window.getPlayerShipSpec() : null;
                    let playerInfoW = 165;
                    let playerInfoX = PLAY_WIDTH - playerInfoW - 10;
                    let playerInfoY = spellName ? (bannerEndY + bannerH + 28) : 48;
                    let playerInfoH = shipSpec ? 64 : 50;

                    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
                    ctx.fillRect(playerInfoX, playerInfoY, playerInfoW, playerInfoH);
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(playerInfoX, playerInfoY, playerInfoW, playerInfoH);

                    ctx.font = "bold 13px monospace";
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';

                    // 1行目: 現在スコア
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(scoreText, playerInfoX + 10, playerInfoY + 10);

                    // 2行目: 残機
                    ctx.fillStyle = lives === 0 ? '#ff6666' : '#ff99bb';
                    ctx.fillText(starText, playerInfoX + 10, playerInfoY + 25);

                    // 3行目: ボム
                    ctx.fillStyle = player.bombs > 0 ? '#33ffaa' : '#888888';
                    ctx.fillText(bombText, playerInfoX + 10, playerInfoY + 39);

                    // 4行目: 機体
                    if (shipSpec) {
                        ctx.fillStyle = shipSpec.color || '#88ddff';
                        ctx.fillText('Unit:   ' + shipSpec.name, playerInfoX + 10, playerInfoY + 54);
                    }

                    // 7. スペル取得・失敗演出（中央上部表示）
                    if (window.spellClearResult) {
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        let resY = canvas.height * 0.35;

                        let timeStr = '';
                        if (window.spellClearResult.clearTime !== undefined) {
                            if (window.spellClearResult.isTimeout) {
                                timeStr = 'Time Out (' + (window.spellClearResult.duration || 30).toFixed(2) + 's)';
                            } else {
                                timeStr = 'Clear Time: ' + window.spellClearResult.clearTime.toFixed(2) + 's';
                            }
                        }

                        if (window.spellClearResult.type === 'GET') {
                            // 1行目: Spell Card Bonus!
                            ctx.font = "italic bold 32px 'Noto Serif JP', serif";
                            ctx.shadowBlur = 18;
                            ctx.shadowColor = '#ffcc00';
                            ctx.fillStyle = 'rgba(0,0,0,0.9)';
                            ctx.fillText('Spell Card Bonus!', PLAY_WIDTH / 2 + 2, resY + 2);
                            
                            let goldGrad = ctx.createLinearGradient(0, resY - 16, 0, resY + 16);
                            goldGrad.addColorStop(0, '#ffffff');
                            goldGrad.addColorStop(0.5, '#ffee88');
                            goldGrad.addColorStop(1, '#ffbb22');
                            ctx.fillStyle = goldGrad;
                            ctx.fillText('Spell Card Bonus!', PLAY_WIDTH / 2, resY);

                            // 2行目: +ボーナス得点
                            ctx.font = "bold 26px 'Trebuchet MS', 'Arial', monospace";
                            ctx.shadowBlur = 15;
                            ctx.shadowColor = '#00ffff';
                            let bonusStr = '+' + (window.spellClearResult.bonus || 0).toLocaleString();
                            ctx.fillStyle = 'rgba(0,0,0,0.9)';
                            ctx.fillText(bonusStr, PLAY_WIDTH / 2 + 2, resY + 40);
                            ctx.fillStyle = '#66ffff';
                            ctx.fillText(bonusStr, PLAY_WIDTH / 2, resY + 38);

                            // 3行目: 撃破時間 (Clear Time: XX.XXs)
                            if (timeStr) {
                                ctx.font = "bold 20px 'Trebuchet MS', 'Arial', monospace";
                                ctx.shadowBlur = 12;
                                ctx.shadowColor = '#ffffff';
                                ctx.fillStyle = 'rgba(0,0,0,0.9)';
                                ctx.fillText(timeStr, PLAY_WIDTH / 2 + 2, resY + 74);
                                ctx.fillStyle = '#fff0bb';
                                ctx.fillText(timeStr, PLAY_WIDTH / 2, resY + 72);
                            }
                        } else {
                            // 1行目: Spell Bonus Failed
                            ctx.font = "italic bold 28px 'Noto Serif JP', serif";
                            ctx.shadowBlur = 15;
                            ctx.shadowColor = '#880000';
                            ctx.fillStyle = 'rgba(0,0,0,0.9)';
                            ctx.fillText('Spell Bonus Failed', PLAY_WIDTH / 2 + 2, resY + 2);
                            ctx.fillStyle = '#ff5566';
                            ctx.fillText('Spell Bonus Failed', PLAY_WIDTH / 2, resY);

                            // 2行目: 撃破時間 (Clear Time: XX.XXs / Time Out)
                            if (timeStr) {
                                ctx.font = "bold 20px 'Trebuchet MS', 'Arial', monospace";
                                ctx.shadowBlur = 12;
                                ctx.shadowColor = '#ff6666';
                                ctx.fillStyle = 'rgba(0,0,0,0.9)';
                                ctx.fillText(timeStr, PLAY_WIDTH / 2 + 2, resY + 38);
                                ctx.fillStyle = '#ffcccc';
                                ctx.fillText(timeStr, PLAY_WIDTH / 2, resY + 36);
                            }
                        }
                        ctx.restore();
                    }
                } else {
                    // ── 既存の「スペルに挑戦！」オリジナル HUD ──────────────────────────────
                    // 1. 左上 スペルカード名 ＆ 難易度バッジ
                    ctx.save();
                    let selectVal = document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value : null;
                    let rawDiff = (card && card.difficulty) ? card.difficulty : (window.cpuDifficulty || window.currentDifficulty || selectVal || (typeof cpuDifficulty !== 'undefined' ? cpuDifficulty : 'NORMAL'));

                    let cardDiff = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(rawDiff) : String(rawDiff || 'NORMAL').toUpperCase();
                    let diffChar = cardDiff.charAt(0).toUpperCase();
                    
                    // グラデーションの定義
                    let badgeGrad = ctx.createLinearGradient(10, 10, 34, 34);
                    if (cardDiff === 'EASY') {
                        badgeGrad.addColorStop(0, '#00b09b');
                        badgeGrad.addColorStop(1, '#96c93d');
                    } else if (cardDiff === 'HARD') {
                        badgeGrad.addColorStop(0, '#ff416c');
                        badgeGrad.addColorStop(1, '#ff4b2b');
                    } else if (cardDiff === 'LUNATIC') {
                        badgeGrad.addColorStop(0, '#f80759');
                        badgeGrad.addColorStop(1, '#bc4e9c');
                    } else {
                        badgeGrad.addColorStop(0, '#00c6ff');
                        badgeGrad.addColorStop(1, '#0072ff');
                    }
                    
                    // 角丸四角形描画用の簡易ヘルパー
                    const drawRoundRect = (x, y, w, h, r) => {
                        if (ctx.roundRect) {
                            ctx.beginPath();
                            ctx.roundRect(x, y, w, h, r);
                            ctx.fill();
                        } else {
                            ctx.fillRect(x, y, w, h);
                        }
                    };
                    
                    // 難易度マークの正方形を描画
                    // シャドウ
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                    drawRoundRect(11, 11, 24, 24, 4);
                    // 本体
                    ctx.fillStyle = badgeGrad;
                    drawRoundRect(10, 10, 24, 24, 4);
                    
                    // 難易度文字 (E, N, H, L)
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font = "900 18px 'Arial Black', 'Impact', sans-serif";
                    
                    // 黒の輪郭線シャドウ
                    ctx.fillStyle = '#000000';
                    ctx.fillText(diffChar, 21, 22.5);
                    ctx.fillText(diffChar, 23, 22.5);
                    ctx.fillText(diffChar, 22, 21.5);
                    ctx.fillText(diffChar, 22, 23.5);
                    
                    // 文字本体（白）
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(diffChar, 22, 22.5); // 中央寄せ
                    
                    // 2. スペルカード名を描画
                    ctx.textAlign = 'left';
                    ctx.textBaseline = 'middle';
                    ctx.font = "italic bold 16px 'Noto Serif JP', sans-serif";
                    
                    // カード名シャドウ
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                    ctx.fillText(card.name, 46, 24);
                    
                    // カード名本体（金〜白のグラデーション）
                    let grad = ctx.createLinearGradient(44, 14, 44, 30);
                    grad.addColorStop(0, '#ffffff');
                    grad.addColorStop(1, '#ffe066');
                    ctx.fillStyle = grad;
                    ctx.fillText(card.name, 44, 22);
                    
                    ctx.restore();

                    // 2. 右上 残り時間
                    ctx.save();
                    ctx.textAlign = 'right';
                    ctx.textBaseline = 'top';
                    let isWarning = t <= 5;
                    if (isWarning) {
                        let blink = 0.6 + 0.4 * Math.sin(performance.now() / 120);
                        ctx.globalAlpha = blink;
                        ctx.fillStyle = '#ff4444';
                    } else {
                        ctx.fillStyle = '#ffffff';
                    }
                    ctx.fillStyle = isWarning ? 'rgba(180,0,0,0.45)' : 'rgba(0,0,0,0.45)';
                    ctx.fillRect(PLAY_WIDTH - 90, 6, 84, 36);
                    ctx.globalAlpha = isWarning ? (0.6 + 0.4 * Math.sin(performance.now() / 120)) : 1.0;
                    ctx.fillStyle = isWarning ? '#ff6666' : '#ffffff';
                    ctx.font = 'bold 26px monospace';
                    ctx.fillText(t.toFixed(1) + 's', PLAY_WIDTH - 10, 10);
                    ctx.restore();

                    // 3. 右上 ライフ（被弾耐性）
                    let missCount = typeof window.playerMissCount === 'number' ? window.playerMissCount : 0;
                    let maxMisses = typeof window.playerMaxMisses === 'number' ? window.playerMaxMisses : 2;
                    let lives = Math.max(0, maxMisses - missCount);
                    
                    ctx.save();
                    ctx.textAlign = 'right';
                    ctx.textBaseline = 'top';
                    let starText = '';
                    if (maxMisses === Infinity) {
                        starText = 'Miss: ' + missCount;
                    } else {
                        for (let li = 0; li < lives; li++) starText += '★';
                        if (starText === '') starText = '無残機';
                    }
                    ctx.font = 'bold 14px sans-serif';
                    let textWidth = ctx.measureText(starText).width;
                    let panelWidth = Math.max(84, textWidth + 16);
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                    ctx.fillRect(PLAY_WIDTH - panelWidth - 6, 46, panelWidth, 24);
                    ctx.fillStyle = lives === 0 ? '#ff6666' : '#ff99bb';
                    ctx.fillText(starText, PLAY_WIDTH - 14, 50);
                    ctx.restore();
                }

                ctx.restore();
            }

            // ── 死亡エフェクト描画 ───────────────────────────────
            if (isCustomCardTesting && customCardDeathEffect) {
                ctx.save();
                // パーティクル
                customCardDeathEffect.particles.forEach(p => {
                    ctx.globalAlpha = p.alpha * 0.9;
                    ctx.fillStyle = `hsl(${p.hue}, 100%, 65%)`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                });
                // 「FAILED」テキスト（エフェクト開始から0.5秒後にフェードイン）
                let elapsed = 3.0 - customCardDeathEffect.timer;
                let textAlpha = Math.min(1.0, Math.max(0, (elapsed - 0.4) / 0.3));
                if (textAlpha > 0) {
                    ctx.globalAlpha = textAlpha;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    // 影
                    ctx.fillStyle = 'rgba(0,0,0,0.7)';
                    ctx.font = 'bold 72px sans-serif';
                    ctx.fillText('FAILED', PLAY_WIDTH / 2 + 3, canvas.height / 2 + 3);
                    // 本体（赤グラデ）
                    let grad = ctx.createLinearGradient(0, canvas.height/2 - 40, 0, canvas.height/2 + 40);
                    grad.addColorStop(0, '#ff8888');
                    grad.addColorStop(1, '#cc0000');
                    ctx.fillStyle = grad;
                    ctx.fillText('FAILED', PLAY_WIDTH / 2, canvas.height / 2);
                    // 残り秒数
                    ctx.font = 'bold 20px sans-serif';
                    ctx.fillStyle = '#ffaaaa';
                    ctx.fillText(Math.ceil(customCardDeathEffect.timer) + '秒後に終了...', PLAY_WIDTH / 2, canvas.height / 2 + 55);
                }
                ctx.globalAlpha = 1.0;
                ctx.restore();
            }

            // ── クリアエフェクト描画 ───────────────────────────────
            if (isCustomCardTesting && window.customCardClearEffect) {
                ctx.save();
                const clearEff = window.customCardClearEffect;
                // 虹色の紙吹雪（パーティクル）
                clearEff.particles.forEach(p => {
                    ctx.globalAlpha = p.alpha * 0.9;
                    ctx.fillStyle = `hsl(${p.hue}, 100%, 65%)`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                });
                
                // 「SPELL CARD CLEAR!」テキスト（エフェクト開始から0.3秒でフェードイン）
                let elapsed = clearEff.elapsed || 0;
                let textAlpha = Math.min(1.0, Math.max(0, (elapsed - 0.3) / 0.3));
                if (textAlpha > 0) {
                    ctx.globalAlpha = textAlpha;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    const isBossClear = clearEff.isBossClear !== undefined ? clearEff.isBossClear : (window.isBossMode && !window.isBossPracticeMode && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss');
                    const clearLabel = isBossClear ? 'BOSS' : 'SPELL CARD';
                    const centerY = canvas.height / 2;

                    // 背景の帯状の半透明パネル（レイアウト拡張）
                    let panelH = 322;
                    let panelY = centerY - 122;
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
                    ctx.fillRect(0, panelY, PLAY_WIDTH, panelH);

                    // パネルの上下アクセント金枠線
                    ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(0, panelY);
                    ctx.lineTo(PLAY_WIDTH, panelY);
                    ctx.moveTo(0, panelY + panelH);
                    ctx.lineTo(PLAY_WIDTH, panelY + panelH);
                    ctx.stroke();

                    // ラベル ("SPELL CARD" / "BOSS")
                    let gradText = ctx.createLinearGradient(0, centerY - 99, 0, centerY - 4);
                    gradText.addColorStop(0, '#ffe066');
                    gradText.addColorStop(0.5, '#f5b041');
                    gradText.addColorStop(1, '#d35400');
                    
                    ctx.fillStyle = 'rgba(0,0,0,0.85)';
                    ctx.font = "italic bold 30px sans-serif";
                    ctx.fillText(clearLabel, PLAY_WIDTH / 2 + 2, centerY - 82 + 2);
                    ctx.fillStyle = gradText;
                    ctx.fillText(clearLabel, PLAY_WIDTH / 2, centerY - 82);

                    // 「CLEAR!」
                    ctx.fillStyle = 'rgba(0,0,0,0.85)';
                    ctx.font = "italic bold 52px sans-serif";
                    ctx.fillText('CLEAR!', PLAY_WIDTH / 2 + 3, centerY - 34 + 3);
                    ctx.fillStyle = gradText;
                    ctx.fillText('CLEAR!', PLAY_WIDTH / 2, centerY - 34);

                    // クリアしたスペル名の描画
                    let spellName = clearEff.spellName || '';
                    if (!spellName) {
                        let c = (typeof activeCards !== 'undefined' && activeCards && activeCards[0]) ? activeCards[0] : null;
                        if (c && c.name) spellName = c.name.replace(/^【未コンパイル】/, '').trim();
                        else if (typeof currentSharedDanmakuName !== 'undefined' && currentSharedDanmakuName) spellName = currentSharedDanmakuName.replace(/^【未コンパイル】/, '').trim();
                    }
                    if (spellName) {
                        let displaySpell = (isBossClear && clearEff.bossName) ? `${clearEff.bossName} - ${spellName}` : spellName;
                        let maxW = PLAY_WIDTH - 36;
                        let fontSize = 22;
                        ctx.font = `bold ${fontSize}px sans-serif`;
                        let measured = ctx.measureText(displaySpell).width;
                        while (measured > maxW && fontSize > 13) {
                            fontSize--;
                            ctx.font = `bold ${fontSize}px sans-serif`;
                            measured = ctx.measureText(displaySpell).width;
                        }
                        // 影
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
                        ctx.fillText(displaySpell, PLAY_WIDTH / 2 + 1.5, centerY + 16 + 1.5);
                        // 本体文字（淡い水色〜白グラデーション）
                        let gradSpell = ctx.createLinearGradient(0, centerY + 6, 0, centerY + 26);
                        gradSpell.addColorStop(0, '#ffffff');
                        gradSpell.addColorStop(1, '#d0f0ff');
                        ctx.fillStyle = gradSpell;
                        ctx.fillText(displaySpell, PLAY_WIDTH / 2, centerY + 16);
                    }

                    // 使用機体の表示
                    let clearShipName = clearEff.shipName || '';
                    let clearShipColor = clearEff.shipColor || '#88ddff';
                    if (!clearShipName) {
                        const fallbackShipSpec = typeof getPlayerShipSpec === 'function' ? getPlayerShipSpec() : null;
                        clearShipName = fallbackShipSpec ? fallbackShipSpec.name : ((typeof getPlayerShipType === 'function') ? getPlayerShipType() : 'ノーマル型');
                        if (fallbackShipSpec && fallbackShipSpec.color) clearShipColor = fallbackShipSpec.color;
                    }
                    if (clearShipName) {
                        const shipLabel = '使用機体: ';
                        ctx.font = 'bold 19px sans-serif';
                        const labelW = ctx.measureText(shipLabel).width;
                        const nameW = ctx.measureText(clearShipName).width;
                        const totalW = labelW + nameW;
                        const startX = (PLAY_WIDTH - totalW) / 2;
                        const shipY = centerY + 52;
                        ctx.save();
                        ctx.textAlign = 'left';
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                        ctx.fillText(shipLabel + clearShipName, startX + 1.5, shipY + 1.5);
                        ctx.fillStyle = '#d8e6f2';
                        ctx.fillText(shipLabel, startX, shipY);
                        ctx.fillStyle = clearShipColor;
                        ctx.fillText(clearShipName, startX + labelW, shipY);
                        ctx.restore();
                    }

                    // ミス数 ＆ ボム数（使用数・残数）の表示
                    let missCount = typeof clearEff.missCount === 'number' ? clearEff.missCount : (typeof window.playerMissCount === 'number' ? window.playerMissCount : 0);
                    let bombCount = typeof clearEff.bombCount === 'number' ? clearEff.bombCount : (typeof window.spellBombCount === 'number' ? window.spellBombCount : 0);
                    let remBombs = typeof clearEff.remBombs === 'number' ? clearEff.remBombs : (typeof player !== 'undefined' && typeof player.bombs === 'number' ? player.bombs : 0);
                    
                    let statsText = `Miss: ${missCount}    Bomb: ${bombCount} (残 ${remBombs})`;
                    ctx.font = 'bold 20px sans-serif';
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                    ctx.fillText(statsText, PLAY_WIDTH / 2 + 1.5, centerY + 84 + 1.5);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(statsText, PLAY_WIDTH / 2, centerY + 84);

                    // ── ノーミス / ノーボム / NN 達成バッジ ──
                    let isNoMiss = missCount === 0;
                    let isNoBomb = bombCount === 0;
                    if (isNoMiss && isNoBomb) {
                        ctx.font = "italic bold 22px 'Trebuchet MS', sans-serif";
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                        ctx.fillText('★ NO MISS NO BOMB (NN)! ★', PLAY_WIDTH / 2 + 2, centerY + 118 + 2);
                        ctx.fillStyle = '#66ffff';
                        ctx.fillText('★ NO MISS NO BOMB (NN)! ★', PLAY_WIDTH / 2, centerY + 118);
                    } else if (isNoMiss) {
                        ctx.font = "italic bold 22px 'Trebuchet MS', sans-serif";
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                        ctx.fillText('NO MISS!', PLAY_WIDTH / 2 + 2, centerY + 118 + 2);
                        ctx.fillStyle = '#66ffff';
                        ctx.fillText('NO MISS!', PLAY_WIDTH / 2, centerY + 118);
                    } else if (isNoBomb) {
                        ctx.font = "italic bold 22px 'Trebuchet MS', sans-serif";
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                        ctx.fillText('NO BOMB!', PLAY_WIDTH / 2 + 2, centerY + 118 + 2);
                        ctx.fillStyle = '#ffe066';
                        ctx.fillText('NO BOMB!', PLAY_WIDTH / 2, centerY + 118);
                    }
                    
                    // タップ数インジケーター（5回でエディタに戻る）
                    let tapCount = clearEff.tapCount || 0;
                    ctx.fillStyle = '#aaffaa';
                    ctx.font = 'bold 16px sans-serif';
                    ctx.fillText('タップして戻る (' + tapCount + '/5)', PLAY_WIDTH / 2, centerY + 153);
                    
                    // ●の連打インジケーター
                    let dotSpacing = 22;
                    let dotStartX = PLAY_WIDTH / 2 - dotSpacing * 2;
                    for (let di = 0; di < 5; di++) {
                        ctx.globalAlpha = textAlpha;
                        ctx.beginPath();
                        ctx.arc(dotStartX + di * dotSpacing, centerY + 178, 7, 0, Math.PI * 2);
                        ctx.fillStyle = di < tapCount ? '#ffe066' : 'rgba(255,255,255,0.25)';
                        ctx.fill();
                    }
                }
                ctx.globalAlpha = 1.0;
                ctx.restore();
            }

            // ── オートよけモード (AUTO DODGE) インジケータ描画 ──
            if (window.autoDodgeMode) {
                ctx.save();
                ctx.font = 'bold 12px monospace';
                const badgeText = 'AUTO DODGE [ON]';
                const textMetrics = ctx.measureText(badgeText);
                const badgeW = textMetrics.width + 16;
                const badgeH = 22;
                const badgeX = PLAY_WIDTH - badgeW - 10;
                const badgeY = 76;

                // 背景
                ctx.fillStyle = 'rgba(0, 30, 25, 0.8)';
                ctx.strokeStyle = '#00ffcc';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                if (typeof ctx.roundRect === 'function') {
                    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 4);
                } else {
                    ctx.rect(badgeX, badgeY, badgeW, badgeH);
                }
                ctx.fill();
                ctx.stroke();

                // テキスト
                ctx.fillStyle = '#00ffcc';
                ctx.shadowColor = '#00ffcc';
                ctx.shadowBlur = 6;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2);
                ctx.restore();
            }

            // 右側UI領域の描画
            if (canvas.width > PLAY_WIDTH) {
                const UI_X = PLAY_WIDTH + 20;
                ctx.fillStyle = '#222';
                ctx.fillRect(PLAY_WIDTH, 0, canvas.width - PLAY_WIDTH, canvas.height);

                // クリア・死亡エフェクト進行中は右側UIのテキストやライフバーを非表示にする
                if (isCustomCardTesting && (customCardDeathEffect || window.customCardClearEffect)) {
                    return;
                }

                ctx.strokeStyle = '#555';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(PLAY_WIDTH, 0);
                ctx.lineTo(PLAY_WIDTH, canvas.height);
                ctx.stroke();

                ctx.textAlign = 'left';

                // CPU情報
                ctx.fillStyle = '#fff';
                ctx.font = '20px sans-serif';
                ctx.fillText(isOnlineMode ? 'ENEMY' : 'CPU', UI_X, 40);

                // CPUのボム（スペル）残数表示 (星マーク) - 表示位置は 75 (HPの上)
                ctx.fillStyle = '#ff3366';
                ctx.font = 'bold 20px sans-serif';
                ctx.fillText('Spell: ', UI_X, 75);
                let cpuBombStr = '';
                for (let k = 0; k < cpu.maxBombs; k++) {
                    cpuBombStr += k < cpu.bombs ? '★' : '☆';
                }
                ctx.fillStyle = '#ff3366';
                ctx.fillText(cpuBombStr, UI_X + 60, 75);

                // CPUのHP表示 - 表示位置は 110 (逆レイアウト)
                ctx.fillStyle = cpu.hp < 300 ? '#ff5555' : '#55ff55';
                ctx.font = 'bold 24px sans-serif';
                ctx.fillText('HP: ' + Math.floor(Math.max(0, cpu.hp)), UI_X, 110);
                if (cpu.pendingDamage > 0) {
                    let t = turnCount - 1;
                    let dmgMult = Math.pow(2, (t * t + 15 * t) / 450);
                    ctx.fillStyle = '#ff5555';
                    ctx.font = '18px sans-serif';
                    ctx.fillText(`(-${Math.floor(cpu.pendingDamage * dmgMult)})`, UI_X + 120, 110);
                }

                ctx.fillStyle = '#aaffaa';
                ctx.font = '20px sans-serif';
                ctx.fillText('Graze: ' + cpu.grazeCount, UI_X, 145);

                // フェーズ・ターン情報
                ctx.fillStyle = '#fff';
                ctx.font = '20px sans-serif';
                let phaseName = battlePhase === 'PLANNING' ? '策謀' : (battlePhase === 'ACTION' ? '戦闘' : '精算');
                ctx.fillText('Phase: ' + phaseName, UI_X, 400);

                let ownerText = turnOwner === 'PLAYER' ? '自ターン' : '敵ターン';
                ctx.fillStyle = turnOwner === 'PLAYER' ? '#55ff55' : '#ff5555';
                ctx.fillText(ownerText, UI_X, 435);

                if (battlePhase === 'ACTION' || battlePhase === 'RESOLUTION') {
                    let displayTime = battlePhase === 'ACTION' ? actionTimer : resolutionTimer;
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 28px sans-serif';
                    ctx.fillText(Math.max(0, displayTime).toFixed(1) + 's', UI_X, 475);
                }

                // プレイヤー情報
                ctx.fillStyle = '#fff';
                ctx.font = '20px sans-serif';
                ctx.fillText('PLAYER', UI_X, 765);
                const battleShipSpec = (typeof window.getPlayerShipSpec === 'function') ? window.getPlayerShipSpec() : null;
                if (battleShipSpec) {
                    ctx.fillStyle = battleShipSpec.color || '#88ddff';
                    ctx.font = 'bold 14px sans-serif';
                    ctx.fillText(`[${battleShipSpec.name}]`, UI_X + 92, 765);
                }

                // プレイヤーのHP表示 - 表示位置は 800 (位置を上げる)
                ctx.fillStyle = player.hp < 300 ? '#ff5555' : '#55ff55';
                ctx.font = 'bold 24px sans-serif';
                ctx.fillText('HP: ' + Math.floor(Math.max(0, player.hp)), UI_X, 800);
                if (player.pendingDamage > 0) {
                    let t = turnCount - 1;
                    let dmgMult = Math.pow(2, (t * t + 15 * t) / 450);
                    ctx.fillStyle = '#ff5555';
                    ctx.font = '18px sans-serif';
                    ctx.fillText(`(-${Math.floor(player.pendingDamage * dmgMult)})`, UI_X + 120, 800);
                }

                // プレイヤーのボム表示 - 表示位置は 835 (HPがあった位置)
                ctx.fillStyle = '#ffcc00';
                ctx.font = 'bold 20px sans-serif';
                ctx.fillText('Bomb: ', UI_X, 835);
                let playerBombStr = '';
                for (let k = 0; k < player.maxBombs; k++) {
                    playerBombStr += k < player.bombs ? '★' : '☆';
                }
                ctx.fillStyle = '#ffaa00';
                ctx.fillText(playerBombStr, UI_X + 65, 835);

                ctx.fillStyle = '#aaffaa';
                ctx.font = '18px sans-serif';
                ctx.fillText('Graze: ' + player.grazeCount, UI_X, 875);
            }

            // FPS表示（プレイ領域の左上）と詳細プロファイラー表示 (window.showDebugProfiler が有効な場合のみ描画)
            if (window.showDebugProfiler) {
                const fpsColor = fpsDisplay >= 55 ? '#00ff88' : fpsDisplay >= 30 ? '#ffcc00' : '#ff4444';
                ctx.font = 'bold 11px monospace';
                ctx.fillStyle = 'rgba(0,0,0,0.85)';
                ctx.fillRect(4, 4, 195, 312);
                ctx.fillStyle = fpsColor;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText('FPS  : ' + fpsDisplay, 8, 8);
                ctx.fillStyle = '#ffffff';
                ctx.fillText('Total: ' + (window.perfTotal  || 0).toFixed(1) + 'ms', 8, 22);
                ctx.fillText('Sim  : ' + (window.perfSim    || 0).toFixed(1) + 'ms', 8, 36);
                ctx.fillText(' -Tch: ' + (window.perfTouch  || 0).toFixed(1) + 'ms', 8, 50);
                ctx.fillText(' -Blt: ' + (window.perfBullet || 0).toFixed(1) + 'ms', 8, 64);
                // 細分化: スクリプト実行 / 移動物理 / 当たり判定
                ctx.fillStyle = '#ffdd88';
                ctx.fillText('  .upd: ' + (window.perfBltUpd || 0).toFixed(1) + 'ms (' + (window.perfBltUpdN || 0) + ' fn)', 8, 78);
                ctx.fillStyle = '#ffaa44';
                ctx.fillText('   -aot: ' + (window.perfBltUpdAot || 0).toFixed(1) + 'ms (' + (window.perfBltUpdAotN || 0) + ')', 8, 92);
                ctx.fillStyle = '#ff6666';
                ctx.fillText('   -int: ' + (window.perfBltUpdInt || 0).toFixed(1) + 'ms (' + (window.perfBltUpdIntN || 0) + ')', 8, 106);
                // runCustomBulletScript 内部フェーズ
                const _bsT = window._bsT || { tw:0, su:0, sc:0, po:0 };
                ctx.fillStyle = '#cc88ff';
                ctx.fillText('   └tw: ' + (_bsT.tw || 0).toFixed(1) + 'ms  su: ' + (_bsT.su || 0).toFixed(1) + 'ms', 8, 120);
                ctx.fillStyle = '#88ffcc';
                ctx.fillText('   └sc: ' + (_bsT.sc || 0).toFixed(1) + 'ms  po: ' + (_bsT.po || 0).toFixed(1) + 'ms', 8, 134);
                ctx.fillStyle = '#88ddff';
                ctx.fillText('  .phx: ' + (window.perfBltPhx || 0).toFixed(1) + 'ms', 8, 148);
                ctx.fillStyle = '#88ffaa';
                const _skipPct = bullets.length > 0 ? Math.round((window.perfBltSkipped || 0) / bullets.length * 100) : 0;
                ctx.fillText('  .col: ' + (window.perfBltCol || 0).toFixed(1) + 'ms (skip ' + _skipPct + '%)', 8, 162);
                ctx.fillStyle = '#ffffff';
                ctx.fillText(' -Emt: ' + (window.perfEmitter || 0).toFixed(1) + 'ms', 8, 176);
                ctx.fillText('Draw : ' + (window.perfDraw   || 0).toFixed(1) + 'ms', 8, 190);
                ctx.fillText(' -Blt: ' + (window.perfDrawB  || 0).toFixed(1) + 'ms', 8, 204);
                ctx.fillStyle = '#ffcc00';
                ctx.fillText('Count: ' + bullets.length + ' bullets', 8, 218);
                ctx.fillStyle = '#88ff88';
                ctx.fillText('Skip : ' + (window.perfBltSkipped || 0) + ' (' + _skipPct + '%)', 8, 232);
                ctx.fillStyle = '#ffaaff';
                ctx.fillText('Upd/f: ' + (window.perfBltUpdN || 0) + ' bullets w/ fn', 8, 246);
            }
            ctx.textBaseline = 'alphabetic';
        }


        // ==========================================
        // ボスモード・カスタムカード クリア＆ボム実行ヘルパー
        // ==========================================
        function endBossPractice() {
            if (window.bossPracticeResultOpen) return;
            window.bossPracticeResultOpen = true;
            window.isGamePaused = true;
            bullets.length = 0;
            magicCircles.length = 0;
            const old = document.getElementById('boss-practice-result');
            if (old) old.remove();
            let pSpell = (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.spells && typeof currentBossSpellIndex === 'number' && currentBoss.spells[currentBossSpellIndex]) ? currentBoss.spells[currentBossSpellIndex].name : '';
            const panel = document.createElement('div');
            panel.id = 'boss-practice-result';
            panel.style.cssText = 'position:fixed; inset:0; z-index:10000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; background:rgba(0,0,0,0.72); color:#fff; font-family:sans-serif;';
            let spellHtml = pSpell ? `<div style="font-size:18px;font-weight:bold;color:#ffe066;">${pSpell}</div>` : '';
            panel.innerHTML = `<div style="font-size:30px;font-weight:bold;color:#66ddff;text-shadow:0 0 12px #00aaff;">SPELL PRACTICE</div>${spellHtml}<div style="font-size:15px;color:#d0d0e0;">リトライしますか？</div>`;
            const actions = document.createElement('div');
            actions.style.cssText = 'display:flex; gap:12px;';
            const retry = document.createElement('button');
            retry.className = 'menu-btn'; retry.textContent = 'リトライ';
            const menu = document.createElement('button');
            menu.className = 'menu-btn'; menu.textContent = 'メニューに戻る';
            retry.onclick = () => {
                panel.remove(); window.bossPracticeResultOpen = false; resumeGameFromPause();
                playBossBattle(currentBossIndex, currentBossSpellIndex, false, true);
            };
            menu.onclick = () => {
                panel.remove(); window.bossPracticeResultOpen = false; window.isBossPracticeMode = false; resumeGameFromPause();
                if (typeof endCustomCardTest === 'function') endCustomCardTest(false);
            };
            actions.append(retry, menu); panel.appendChild(actions);
            (document.getElementById('gameContainer') || document.body).appendChild(panel);
        }

        function triggerCustomCardClear() {
            if (customCardDeathEffect || window.customCardClearEffect) return;
            bullets.length = 0; // 弾を全消去
            let particles = [];
            for (let i = 0; i < 80; i++) {
                let angle = Math.random() * Math.PI * 2;
                let speed = 100 + Math.random() * 250;
                particles.push({
                    x: PLAY_WIDTH / 2 + (Math.random() - 0.5) * 100,
                    y: canvas.height / 2 + (Math.random() - 0.5) * 100,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 50,
                    gravity: -50 + Math.random() * 100,
                    life: 1.0 + Math.random() * 1.5,
                    maxLife: 1.0 + Math.random() * 1.5,
                    alpha: 1,
                    r: 4 + Math.random() * 5,
                    hue: Math.random() * 360
                });
            }

            let card = (typeof activeCards !== 'undefined' && activeCards && activeCards[0]) ? activeCards[0] : null;
            let spellName = '';
            if (card && card.name && card.name.trim()) {
                spellName = card.name.trim();
            } else if (typeof currentSharedDanmakuName !== 'undefined' && currentSharedDanmakuName && currentSharedDanmakuName.trim()) {
                spellName = currentSharedDanmakuName.trim();
            } else if (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.spells && currentBoss.spells.length > 0) {
                let sIdx = (typeof currentBossSpellIndex === 'number') ? Math.min(currentBossSpellIndex, currentBoss.spells.length - 1) : (currentBoss.spells.length - 1);
                if (sIdx >= 0 && currentBoss.spells[sIdx]) {
                    let sObj = typeof window.getBossSpell === 'function' ? window.getBossSpell(currentBoss.spells[sIdx]) : currentBoss.spells[sIdx];
                    if (sObj && sObj.name) {
                        spellName = (sObj.name || '').trim();
                    }
                }
            } else if (typeof customCardMaker !== 'undefined' && customCardMaker && customCardMaker.name && customCardMaker.name.trim()) {
                spellName = customCardMaker.name.trim();
            } else if (typeof document !== 'undefined' && document.getElementById('custom-card-name') && document.getElementById('custom-card-name').value.trim()) {
                spellName = document.getElementById('custom-card-name').value.trim();
            }
            if (spellName) {
                spellName = spellName.replace(/^【未コンパイル】/, '').trim();
            }

            const isBossClear = window.isBossMode && !window.isBossPracticeMode && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss';
            let bossName = (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.name) ? currentBoss.name.trim() : '';

            let missCount = typeof window.playerMissCount === 'number' ? window.playerMissCount : 0;
            let bombCount = typeof window.spellBombCount === 'number' ? window.spellBombCount : 0;
            let remBombs = (typeof player !== 'undefined' && typeof player.bombs === 'number') ? player.bombs : 0;
            let maxBombs = (typeof player !== 'undefined' && typeof player.maxBombs === 'number') ? player.maxBombs : 0;
            const shipTypeId = (typeof getPlayerShipType === 'function')
                ? getPlayerShipType()
                : ((typeof player !== 'undefined' && player && player.shipType) ? player.shipType : (window.selectedShipType || 'normal'));
            const shipSpec = (typeof getPlayerShipSpec === 'function')
                ? getPlayerShipSpec(shipTypeId)
                : null;
            const shipName = shipSpec ? shipSpec.name : shipTypeId;
            const shipColor = (shipSpec && shipSpec.color) ? shipSpec.color : '#88ddff';

            window.customCardClearEffect = {
                elapsed: 0,
                tapCount: 0,
                particles,
                spellName,
                bossName,
                isBossClear,
                missCount,
                bombCount,
                remBombs,
                maxBombs,
                shipType: shipTypeId,
                shipName,
                shipColor
            };
            customCardTestEmitterDone = true;

            if (window.isBossMode && typeof currentBoss !== 'undefined' && currentBoss && currentBoss.id && typeof updateBossHighScore === 'function') {
                updateBossHighScore(currentBoss.id, window.totalScore || 0);
            }
        }
        window.triggerCustomCardClear = triggerCustomCardClear;

        function triggerCustomCardBomb() {
            if (!isGameRunning || !isCustomCardTesting) return;
            if (player.bombs <= 0) return;
            if (customCardDeathEffect || window.customCardClearEffect) return;
            if (player.respawnDelay > 0 || player.respawnTimer > 0) return; // リスポーン中
            if (player.bombLockTimer > 0) return; // 復活後1秒間はボム使用不可
            if (window.isBossPracticeMode) {
                return;
            }

            const isBossBattle = (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss');
            if (!isBossBattle && (window.spellBombCount || 0) >= 2) return;

            // 食らいボム判定（可変猶予時間内にボムを押した場合）
            let isDeathBomb = player.deathbombTimer > 0;
            if (isDeathBomb) {
                // 被弾をキャンセル（生存）
                player.pendingDamage = 0;
                player.deathbombTimer = 0;
                player.deathbombWindowFrames = Math.max(6, Math.min(45, (Number(player.deathbombWindowFrames) || 20) - 3));
            } else {
                player.deathbombWindowFrames = Math.min(45, Math.max(6, (Number(player.deathbombWindowFrames) || 20) + 2));
            }

            window.spellBombCount = (window.spellBombCount || 0) + 1;
            window.spellBonusFailed = true;
            window.spellCurrentBonus = 0;
            player.bombs--;
            player.bombLockTimer = 1.0; // ボム使用後1秒間はボム再使用不可
            // ボス戦は3.0秒無敵・半径600px、それ以外は無敵時間・弾消し範囲を大幅縮小
            window.playerInvincibleTimer = isBossBattle ? 3.0 : 1.2;
            window.miniExplosionEffect = null; // 赤い火花演出なし

            if (isBossBattle) {
                // 回転する長持続（2.0秒 = 2倍）の衝撃波（波紋）の生成 (半径 600px)
                window.miniExplosionShockwave = {
                    x: player.x,
                    y: player.y,
                    r: 20,
                    maxR: 600, // 広範囲の弾消し
                    speed: 300, // 2秒で最大600px
                    life: 2.0,
                    maxLife: 2.0,
                    angle: 0
                };
            } else {
                // テストプレイ・みんなの弾幕は弾消し範囲を大幅に縮小 (半径 150px)
                window.miniExplosionShockwave = {
                    x: player.x,
                    y: player.y,
                    r: 20,
                    maxR: 150,
                    speed: 130, // 1秒で最大150px
                    life: 1.0,
                    maxLife: 1.0,
                    angle: 0
                };
            }

            if (window.soundManager && typeof window.soundManager.playSE === 'function') {
                window.soundManager.playSE('bomb');
            }
        }
        window.triggerCustomCardBomb = triggerCustomCardBomb;

        // ==========================================
        // ポーズシステム (Pause Menu & Confirm)
        // ==========================================
        window.isGamePaused = false;

        function openPauseMenu() {
            if (!isGameRunning) return;
            window.isGamePaused = true;
            const modal = document.getElementById('pause-modal');
            if (modal) {
                modal.classList.remove('hidden');
            }
            closePauseConfirm();
            setTimeout(() => {
                const resumeBtn = document.getElementById('pause-btn-resume');
                if (resumeBtn) resumeBtn.focus();
            }, 10);
        }
        window.openPauseMenu = openPauseMenu;

        function resumeGameFromPause() {
            window.isGamePaused = false;
            const modal = document.getElementById('pause-modal');
            if (modal) {
                modal.classList.add('hidden');
            }
            closePauseConfirm();
        }
        window.resumeGameFromPause = resumeGameFromPause;

        function togglePauseMenu() {
            if (window.isGamePaused) {
                resumeGameFromPause();
            } else {
                openPauseMenu();
            }
        }
        window.togglePauseMenu = togglePauseMenu;

        // 開発者専用: 永続無敵モード切り替え（Gキー / ZLボタン）
        window.devInvincibleMode = false;
        window.toggleDevInvincible = function() {
            window.devInvincibleMode = !window.devInvincibleMode;
            if (window.devInvincibleMode) {
                console.log('[DEV] 無敵モード ON 🛡️✨');
            } else {
                console.log('[DEV] 無敵モード OFF');
            }
        };

        // 開発者専用: 超攻撃モード切り替え（Lボタン）
        window.devHyperMode = false;
        window.toggleDevHyper = function() {
            window.devHyperMode = !window.devHyperMode;
            if (window.devHyperMode) {
                console.log('[DEV] 超攻撃モード ON ⚡10x FIRE');
            } else {
                console.log('[DEV] 超攻撃モード OFF');
            }
        };

        function showPauseConfirm(actionType) {
            const confirmModal = document.getElementById('pause-confirm-modal');
            const msgEl = document.getElementById('pause-confirm-message');
            const yesBtn = document.getElementById('pause-confirm-yes');
            if (!confirmModal || !msgEl || !yesBtn) return;

            if (actionType === 'retry') {
                msgEl.textContent = '本当にリトライしますか？';
                yesBtn.onclick = () => {
                    closePauseConfirm();
                    resumeGameFromPause();
                    if (typeof window.retryCurrentCard === 'function') {
                        window.retryCurrentCard();
                    }
                };
            } else if (actionType === 'quit') {
                msgEl.textContent = '本当にホームへ戻りますか？';
                yesBtn.onclick = () => {
                    closePauseConfirm();
                    resumeGameFromPause();
                    if (typeof endCustomCardTest === 'function') {
                        endCustomCardTest(false);
                    }
                };
            }
            confirmModal.classList.remove('hidden');
            setTimeout(() => {
                const noBtn = document.getElementById('pause-confirm-no');
                if (noBtn) noBtn.focus();
            }, 10);
        }
        window.showPauseConfirm = showPauseConfirm;

        function closePauseConfirm() {
            const confirmModal = document.getElementById('pause-confirm-modal');
            if (confirmModal) {
                confirmModal.classList.add('hidden');
            }
            const resumeBtn = document.getElementById('pause-btn-resume');
            if (resumeBtn && window.isGamePaused) {
                setTimeout(() => resumeBtn.focus(), 10);
            }
        }
        window.closePauseConfirm = closePauseConfirm;

        // ==========================================
        // リトライ機能
        // ==========================================
        window.retryCurrentCard = function() {
            resumeGameFromPause();

            if (window.isBossPracticeMode && typeof playBossBattle === 'function') {
                playBossBattle(currentBossIndex, currentBossSpellIndex, false, true);
                return;
            }
            
            // 本物のボス戦（ボスラッシュ）の時のみ playBossBattle を呼ぶ
            if (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss' && typeof playBossBattle === 'function') {
                if (typeof currentBoss !== 'undefined' && currentBoss && currentBoss.id && typeof updateBossHighScore === 'function') {
                    updateBossHighScore(currentBoss.id, window.totalScore || 0);
                }
                // ボス戦のリトライは常に第1フェーズ（最初）から確実に再開！
                let targetBoss = (typeof currentBossIndex === 'number' && currentBossIndex >= 0) ? currentBossIndex : (typeof currentBoss !== 'undefined' ? currentBoss : 0);
                playBossBattle(targetBoss, 0, false);
                return;
            }
            
            if (!isGameRunning && !isCustomCardTesting) return;
            if (typeof activeCards === 'undefined' || activeCards.length === 0) return;
            let tempCustomCard = activeCards[0];
            
            // reset state
            window.currentCardSecond = 0;
            window.currentCardFrame = 0;
            if (typeof resetCardSharedVars === 'function') resetCardSharedVars();
            window.playerMissCount = 0; // 残機・ミス数を確実にリセット
            window.playerInvincibleTimer = 0;
            window.miniExplosionEffect = null;
            window.miniExplosionShockwave = null;
            gameHitParticles.length = 0;
            gameShockwaves.length = 0;
            player.respawnDelay = 0;
            player.respawnTimer = 0;
            player.respawnStartY = 0;
            player.respawnTargetY = 0;

            player.pendingDamage = 0; // 被弾ダメージを完全リセット
            player.pendingHeal = 0;
            player.deathbombTimer = 0;
            player.deathbombWindowFrames = 20;
            player.bombLockTimer = 0;
            player.recentHits = [];
            player.isInvincible = false;
            player.invincibleTimer = 0;
            player.grazeCount = 0;

            window.spellMissCount = 0;
            window.spellBombCount = 0;
            window.spellBonusFailed = false;
            window.spellClearResult = null;
            window.spellTransitionTimer = 0;
            window.lastTimeoutSecond = 11;
            window.spellDeclarationTimer = 2.8;
            window.totalScore = 0; // スコアリセット
            window.isS2Danmaku = (tempCustomCard.season === 2 || tempCustomCard.season === 3) || (typeof window.currentDanmakuSeason !== 'undefined' && (window.currentDanmakuSeason === 2 || window.currentDanmakuSeason === 3));
            window.isDoubleBossMode = (tempCustomCard.bossMode === 'double');
            if (window.soundManager) {
                window.soundManager.stopPreviousCancelableSound();
                if (window.soundManager.ctx && window.soundManager.ctx.state === 'suspended') {
                    window.soundManager.ctx.resume();
                }
            }
            if (window.isBossMode && window.playSound) window.playSound('se_cat00');

            customCardTestEmitterDone = false;
            customCardDeathEffect = null;
            window.customCardClearEffect = null;
            normalShotTimer = 0;
            
            player.x = PLAY_WIDTH / 2;
            player.y = canvas.height * 0.8;
            player.targetX = player.x;
            player.targetY = player.y;
            player.prevX = player.x;
            player.prevY = player.y;
            player.hp = player.maxHp;
            if (window.isBossMode) {
                player.bombs = (typeof window.playerDefaultBombs === 'number') ? window.playerDefaultBombs : 2;
            }
            
            if (typeof resetCustomOwnerPositionLocks === 'function') resetCustomOwnerPositionLocks();
            const _retryHome1 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
            cpu.x = _retryHome1.x;
            cpu.y = _retryHome1.y;
            cpu.targetX = cpu.x;
            cpu.targetY = cpu.y;
            cpu.prevX = cpu.x;
            cpu.hp = cpu.maxHp;
            cpu.defeated = false;
            cpu.pendingDamage = 0;
            cpu.pendingHeal = 0;
            cpu.recentHits = [];

            if (typeof cpu2 !== 'undefined' && cpu2) {
                if (window.isDoubleBossMode) {
                    const _retryHome2 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU2') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
                    const _hp2 = (tempCustomCard.hp2 !== undefined && tempCustomCard.hp2 > 0) ? tempCustomCard.hp2 : (cpu.maxHp || 1000);
                    cpu2.active = true;
                    cpu2.defeated = false;
                    cpu2.x = _retryHome2.x;
                    cpu2.y = _retryHome2.y;
                    cpu2.targetX = cpu2.x;
                    cpu2.targetY = cpu2.y;
                    cpu2.prevX = cpu2.x;
                    cpu2.hp = _hp2;
                    cpu2.maxHp = _hp2;
                    cpu2.pendingDamage = 0;
                    cpu2.pendingHeal = 0;
                    cpu2.grazeCount = 0;
                    cpu2.recentHits = [];
                } else {
                    cpu2.active = false;
                    cpu2.defeated = false;
                    cpu2.hp = 0;
                }
            }
            
            bullets.length = 0;
            magicCircles.length = 0;
            activeReigekis.length = 0;
            
            activeCards[0].emitterState = initEmitterState(tempCustomCard.emitterScript, cpu, player, 0, 0, tempCustomCard.id);
            activeCards[0].emitterState.bulletScript = tempCustomCard.bulletScript || [];
            activeCards[0].emitterState.magicCircleScript = tempCustomCard.magicCircleScript || [];
            if (window.isDoubleBossMode && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) {
                activeCards[0].emitterState2 = initEmitterState(tempCustomCard.emitterScript2 || [], cpu2, player, 0, 0, tempCustomCard.id ? (tempCustomCard.id + '_boss2') : null);
                activeCards[0].emitterState2.bulletScript = tempCustomCard.bulletScript2 || [];
                activeCards[0].emitterState2.magicCircleScript = tempCustomCard.magicCircleScript2 || [];
            } else {
                activeCards[0].emitterState2 = null;
            }
            actionTimer = tempCustomCard.duration;
            
            gameState = 'BATTLE';
        };

        // ==========================================
        // スマートフォン用 タッチ操作・コントロール初期化システム
        // ==========================================
        function initTouchControls() {
            const canvas = document.getElementById('gameCanvas');
            const container = document.getElementById('gameContainer');
            if (!canvas || !container) return;

            // タッチ操作デバイスの自動検出＆クラス付与（スマホUI表示を強制する）
            if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
                document.body.classList.add('mobile-mode');
            }

            // モバイルボムボタンのイベント設定
            const mobileBombBtn = document.getElementById('mobile-bomb-button');
            if (mobileBombBtn) {
                let isMobileBombTouchActive = false;
                let lastMobileBombTouchEnd = -Infinity;
                const triggerMobileBomb = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (window.isBossMode) {
                        triggerCustomCardBomb();
                    } else {
                        mobileBombTriggered = true;
                    }
                };
                mobileBombBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    isMobileBombTouchActive = true;
                }, { passive: false });
                mobileBombBtn.addEventListener('touchend', (e) => {
                    if (!isMobileBombTouchActive) return;
                    isMobileBombTouchActive = false;
                    lastMobileBombTouchEnd = performance.now();
                    const touch = e.changedTouches && e.changedTouches[0];
                    const releasedElement = touch ? document.elementFromPoint(touch.clientX, touch.clientY) : null;
                    if (releasedElement && mobileBombBtn.contains(releasedElement)) {
                        triggerMobileBomb(e);
                    } else {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }, { passive: false });
                mobileBombBtn.addEventListener('touchcancel', () => {
                    isMobileBombTouchActive = false;
                }, { passive: false });
                mobileBombBtn.addEventListener('click', (e) => {
                    if (performance.now() - lastMobileBombTouchEnd < 800) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                    }
                    triggerMobileBomb(e);
                });
            }

            // 【超重要】手札モーダル内でのタッチ操作が背後の自機移動ドラッグに吸い取られないようにイベント伝播を完全遮断！
            const phaseMsg = document.getElementById('phaseMessage');
            if (phaseMsg) {
                const stopTouchPropagation = (e) => {
                    e.stopPropagation(); // 背後の window.touchmove 等へのバブリングを完全防止！
                };
                // パッシブをtrueにしてスクロール動作を最高に軽くスムーズにする
                phaseMsg.addEventListener('touchstart', stopTouchPropagation, { passive: true });
                phaseMsg.addEventListener('touchmove', stopTouchPropagation, { passive: true });
                phaseMsg.addEventListener('touchend', stopTouchPropagation, { passive: true });
            }

            let lastTopTapTime = 0;
            let lastTopTapZone = null;
            let lastBombTapTime = 0;

            const handleQuickTaps = (clientX, clientY) => {
                if (!isGameRunning || gameState !== 'BATTLE') return false;
                
                const rect = container.getBoundingClientRect();
                const x = clientX - rect.left;
                const y = clientY - rect.top;
                
                // テストプレイ(開発環境)かどうか判定 (カードメーカーテストプレイ / 共有弾幕テスト)
                const isDevTestPlay = isCustomCardTesting && (typeof currentTestPlaySource === 'undefined' || currentTestPlaySource !== 'boss');

                // 上部コーナー判定 (上部 130px、左右 130px)
                if (y < 130) {
                    if (x < 130) {
                        // 【左上】
                        if (isDevTestPlay) {
                            // 開発環境・テストプレイ: 1タップで即座にリトライ！
                            if (typeof window.retryCurrentCard === 'function') {
                                window.retryCurrentCard();
                            }
                            return true;
                        } else {
                            // 本番ボス戦: 誤操作防止のためダブルタップでポーズメニュー表示
                            let now = performance.now();
                            if (lastTopTapZone === 'left' && (now - lastTopTapTime < 400)) {
                                lastTopTapTime = 0;
                                lastTopTapZone = null;
                                if (typeof openPauseMenu === 'function') openPauseMenu();
                                return true;
                            } else {
                                lastTopTapTime = now;
                                lastTopTapZone = 'left';
                            }
                        }
                    } else if (x > rect.width - 130) {
                        // 【右上】
                        if (isDevTestPlay) {
                            // 開発環境・テストプレイ: 1タップで即座にホーム（エディタ）に戻る！
                            if (typeof endCustomCardTest === 'function') {
                                endCustomCardTest(false);
                            }
                            return true;
                        } else {
                            // 本番ボス戦: 誤操作防止のためダブルタップでポーズメニュー表示
                            let now = performance.now();
                            if (lastTopTapZone === 'right' && (now - lastTopTapTime < 400)) {
                                lastTopTapTime = 0;
                                lastTopTapZone = null;
                                if (typeof openPauseMenu === 'function') openPauseMenu();
                                return true;
                            } else {
                                lastTopTapTime = now;
                                lastTopTapZone = 'right';
                            }
                        }
                    }
                }

                // モバイルダブルタップボム
                if (window.mobileBombSetting === 'double_tap' && (isCustomCardTesting || window.isBossMode)) {
                    let now = performance.now();
                    if (now - lastBombTapTime < 320) {
                        triggerCustomCardBomb();
                        lastBombTapTime = 0;
                        return true;
                    }
                    lastBombTapTime = now;
                }

                return false;
            };

            // 共通ドラッグ処理関数
            const onDragStart = (clientX, clientY) => {
                if (!isGameRunning || gameState !== 'BATTLE') return;
                // カード選択中（PLANNINGフェーズ）はドラッグ移動を行わない
                if (battlePhase === 'PLANNING') return;

                touchStartX = clientX;
                touchStartY = clientY;
                isDragging = true;
            };

            const onDragMove = (clientX, clientY) => {
                if (!isGameRunning || gameState !== 'BATTLE' || !isDragging) return;
                if (battlePhase === 'PLANNING') return;

                // 指をスライド移動した場合はタップ判定をリセット（誤判定防止）
                lastTopTapTime = 0;
                lastTopTapZone = null;

                const rect = canvas.getBoundingClientRect();
                const scaleX = rect.width > 0 ? (PLAY_WIDTH / rect.width) : 1;
                const scaleY = rect.height > 0 ? (canvas.height / rect.height) : 1;

                // 前フレームからのタッチ位置の移動差分（delta）を即座に自機座標へ直接加算
                const deltaX = (clientX - touchStartX) * scaleX;
                const deltaY = (clientY - touchStartY) * scaleY;

                // 次フレームのためにタッチ位置を更新
                touchStartX = clientX;
                touchStartY = clientY;

                const playBottom = canvas.height - 24;
                player.x = Math.max(player.grazeRadius, Math.min(PLAY_WIDTH - player.grazeRadius, player.x + deltaX));
                player.y = Math.max(player.grazeRadius, Math.min(playBottom - player.grazeRadius, player.y + deltaY));
            };

            const onDragEnd = () => {
                isDragging = false;
            };

            // 1. 自機のドラッグ（スライド）移動操作 (container全体で検知して前面UIとの干渉を完全に防ぐ)
            container.addEventListener('touchstart', (e) => {
                // クリアエフェクト中はタップでカウントアップ
                if (window.customCardClearEffect) {
                    window.customCardClearEffect.tapCount = (window.customCardClearEffect.tapCount || 0) + 1;
                    return;
                }
                // バトル中は即座にスクロール検出の不感帯（ブラウザによる15pxの遅延・ワープ原因）を遮断
                if (isGameRunning && gameState === 'BATTLE' && battlePhase !== 'PLANNING') {
                    e.preventDefault();
                }
                // 開発者ツールなどのエミュレータ対策としてタッチ開始時にも強制付与
                document.body.classList.add('mobile-mode');

                if (e.touches.length > 0) {
                    const clientX = e.touches[0].clientX;
                    const clientY = e.touches[0].clientY;
                    if (handleQuickTaps(clientX, clientY)) return;
                    onDragStart(clientX, clientY);
                }
            }, { passive: false });

            container.addEventListener('touchmove', (e) => {
                if (isGameRunning && gameState === 'BATTLE' && battlePhase !== 'PLANNING' && isDragging) {
                    if (e.touches.length > 0) {
                        e.preventDefault(); // スクロールやスワイプバウンスを防ぐ
                        onDragMove(e.touches[0].clientX, e.touches[0].clientY);
                    }
                }
            }, { passive: false });

            window.addEventListener('touchend', (e) => {
                onDragEnd();
            }, { passive: false });

            // PCマウスでのドラッグ操作にも完全対応！
            container.addEventListener('mousedown', (e) => {
                // クリアエフェクト中はクリックでカウントアップ
                if (window.customCardClearEffect) {
                    window.customCardClearEffect.tapCount = (window.customCardClearEffect.tapCount || 0) + 1;
                    return;
                }
                if (handleQuickTaps(e.clientX, e.clientY)) return;
                onDragStart(e.clientX, e.clientY);
            });

            window.addEventListener('mousemove', (e) => {
                if (isDragging) {
                    onDragMove(e.clientX, e.clientY);
                }
            });

            window.addEventListener('mouseup', (e) => {
                if (isDragging) {
                    onDragEnd();
                }
            });
        }

        // ==========================================
        // 戦闘中以外のピンチズーム・ドラッグ移動システム
        // ==========================================
        let currentScale = 1.0;
        let startScale = 1.0;
        let startDistance = 0;
        let zoomOffsetX = 0;
        let zoomOffsetY = 0;
        let lastTouchX = 0;
        let lastTouchY = 0;
        let isZoomDragging = false;

        function applyZoom() {
            const container = document.getElementById('gameContainer');
            if (!container) return;
            
            let maxOffsetX = 0;
            let maxOffsetY = 0;
            const origWidth = container.clientWidth || 480;
            const origHeight = container.clientHeight || 540;

            if (currentScale > 1.0) {
                // コンテナがはみ出る最大距離をバウンディング上限に設定
                maxOffsetX = (origWidth * (currentScale - 1)) / 2;
                maxOffsetY = (origHeight * (currentScale - 1)) / 2;
            }

            zoomOffsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, zoomOffsetX));
            zoomOffsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, zoomOffsetY));

            container.style.transformOrigin = 'center center';
            container.style.transform = `translate(${zoomOffsetX}px, ${zoomOffsetY}px) scale(${currentScale})`;
        }

        function resetZoom() {
            currentScale = 1.0;
            zoomOffsetX = 0;
            zoomOffsetY = 0;
            applyZoom();
        }

        function initZoomControls() {
            window.addEventListener('touchstart', (e) => {
                if (isGameRunning) {
                    resetZoom();
                    return;
                }

                if (e.touches.length === 2) {
                    isZoomDragging = false;
                    startDistance = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    startScale = currentScale;
                    lastTouchX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                    lastTouchY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                } else if (e.touches.length === 1 && currentScale > 1.0) {
                    isZoomDragging = true;
                    lastTouchX = e.touches[0].clientX;
                    lastTouchY = e.touches[0].clientY;
                }
            }, { passive: false });

            window.addEventListener('touchmove', (e) => {
                if (isGameRunning) return;

                if (e.touches.length === 2) {
                    e.preventDefault(); // デフォルトスクロール防止
                    const dist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    const touchCenterX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                    const touchCenterY = (e.touches[0].clientY + e.touches[1].clientY) / 2;

                    if (startDistance > 0) {
                        const factor = dist / startDistance;
                        const nextScale = Math.min(2.5, Math.max(1.0, startScale * factor));
                        
                        if (nextScale !== currentScale) {
                            const scaleRatio = nextScale / currentScale;
                            // 画面中央（変形基準点 center center）からの相対的なタッチ中心点
                            const relTouchX = touchCenterX - window.innerWidth / 2;
                            const relTouchY = touchCenterY - window.innerHeight / 2;
                            // 画面中央を基準とした数学的に正しいズーム中心追従計算
                            zoomOffsetX = relTouchX - (relTouchX - zoomOffsetX) * scaleRatio;
                            zoomOffsetY = relTouchY - (relTouchY - zoomOffsetY) * scaleRatio;
                            currentScale = nextScale;
                        }

                        // ズームしながらの二本指での並行スライド移動 (パン) も反映
                        zoomOffsetX += (touchCenterX - lastTouchX);
                        zoomOffsetY += (touchCenterY - lastTouchY);
                    }
                    
                    startDistance = dist;
                    startScale = currentScale;
                    lastTouchX = touchCenterX;
                    lastTouchY = touchCenterY;
                    applyZoom();
                } else if (e.touches.length === 1 && isZoomDragging && currentScale > 1.0) {
                    e.preventDefault();
                    const touchX = e.touches[0].clientX;
                    const touchY = e.touches[0].clientY;
                    // 指の移動距離そのものをオフセットに加算することで、ドラッグの追従性を100%一致させる
                    zoomOffsetX += (touchX - lastTouchX);
                    zoomOffsetY += (touchY - lastTouchY);
                    lastTouchX = touchX;
                    lastTouchY = touchY;
                    applyZoom();
                }
            }, { passive: false });

            window.addEventListener('touchend', (e) => {
                if (e.touches.length < 2) {
                    startDistance = 0;
                }
                if (e.touches.length === 0) {
                    isZoomDragging = false;
                }
            });
        }

        // ==========================================
        // 自作カード用ブロックコンパイラ＆インタプリタ
        // ==========================================
        function executeOnceBlock(block, state) {
            if (!state.lifetimeOnce || typeof state.lifetimeOnce.has !== 'function') state.lifetimeOnce = new Set();
            let onceId = block.onceId || 'once_default';
            if (state.lifetimeOnce.has(onceId)) {
                return true;
            }
            state.lifetimeOnce.add(onceId);
            if (block.children && block.children.length > 0) {
                state.stack.push({
                    type: 'once',
                    pc: 0,
                    iterationsLeft: 1,
                    forever: false,
                    blocks: block.children
                });
                return false;
            }
            return true;
        }

        function compileIndentedBlocks(flatBlocks) {
            let root = [];
            let stack = [{ indent: -1, children: root }];
            let onceCounter = 0;
            
            // Clamp indent levels first to prevent gaps
            for (let i = 0; i < flatBlocks.length; i++) {
                if (i === 0) {
                    flatBlocks[i].indent = 0;
                } else {
                    flatBlocks[i].indent = Math.min(flatBlocks[i].indent || 0, flatBlocks[i - 1].indent + 1);
                }
            }

            const keysToCompile = new Set([
                'speed', 'angle', 'duration', 'delay', 'effect', 'count', 'spread', 
                'offsetX', 'offsetY', 'radius', 'hitRadius', 'value', 'cond', 
                'warningTime', 'activeTime', 'laserWidth', 'laserLength', 'hitLength', 'laserOffset', 'hitOffset', 'warningWidth', 'targetX', 'targetY',
                'distance', 'multf', 'multlr', 'hitmultf', 'hitmultlr',
                'growTime', 'keepTime', 'shrinkTime',
                'frames', 'way', 'health', 'hp', 'turnSpeed', 'stepVal', 'x', 'y', 'randX', 'randY'
            ]);

            for (let block of flatBlocks) {
                let b = {
                    type: block.type,
                    params: { ...block.params },
                    children: [],
                    compiledParams: {}
                };
                for (let key in b.params) {
                    if (Object.prototype.hasOwnProperty.call(b.params, key)) {
                        let val = b.params[key];
                        let isNonNumericVal = (key === 'value' || key === 'bulletImage') && (
                            block.type === 'bullet_image_set' ||
                            (block.type === 'set_var' && (block.params.name === 'bulletImage' || block.params.name === 'image' || block.params.name === 'color')) ||
                            (block.type === 'const_var' && (block.params.name === 'bulletImage' || block.params.name === 'image' || block.params.name === 'color')) ||
                            (block.type === 'shared_var' && typeof val === 'string' && (
                                isCssColorLiteral(val) || isBulletImageKey(val) ||
                                /^['"].*['"]$/.test(val.trim()) ||
                                /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(val.trim())
                            ))
                        );
                        if (typeof val === 'string' && val.trim() !== '' && keysToCompile.has(key) && !isNonNumericVal) {
                            if (key === 'cond') {
                                b.compiledParams[key] = compileCondition(val);
                            } else {
                                b.compiledParams[key] = compileNumericExpr(val);
                            }
                        }
                    }
                }
                if (block.type === 'once') {
                    b.onceId = 'once_' + (onceCounter++);
                }
                if (block.type === 'speed_scale') {
                    b.speedScaleId = 'speed_scale_' + (onceCounter++);
                }
                
                // Find parent in stack
                while (stack.length > 1 && stack[stack.length - 1].indent >= block.indent) {
                    stack.pop();
                }
                
                let parent = stack[stack.length - 1];
                parent.children.push(b);
                
                if (block.type === 'repeat' || block.type === 'forever' || block.type === 'while' || block.type === 'if' || block.type === 'once' || block.type === 'func_def') {
                    stack.push({ indent: block.indent, children: b.children });
                }
            }
            return root;
        }
        function extractFunctionDefinitions(compiledBlocks) {
            const map = {};
            const walk = (list) => {
                if (!Array.isArray(list)) return;
                for (let i = 0; i < list.length; i++) {
                    const b = list[i];
                    if (!b) continue;
                    if (b.type === 'func_def' && b.params && b.params.name) {
                        const fnName = String(b.params.name).trim();
                        if (fnName) map[fnName] = b;
                    }
                    if (Array.isArray(b.children) && b.children.length > 0) {
                        walk(b.children);
                    }
                }
            };
            walk(compiledBlocks);
            return map;
        }
        function isParallelRootBlock(block) {
            return block && ['repeat', 'forever', 'while', 'if', 'once'].includes(block.type);
        }

        function createParallelThreadsForState(state) {
            const rootBlocks = (state.blocks || []).filter(b => !b || b.type !== 'func_def');
            if (rootBlocks.filter(isParallelRootBlock).length < 2) return;

            const setupBlocks = [];
            const threadGroups = [];
            let currentGroup = null;

            rootBlocks.forEach(block => {
                if (isParallelRootBlock(block)) {
                    currentGroup = [block];
                    threadGroups.push(currentGroup);
                } else if (currentGroup) {
                    currentGroup.push(block);
                } else {
                    setupBlocks.push(block);
                }
            });

            setupBlocks.forEach(block => {
                if (!block || !block.params) return;
                if (block.type === 'shared_var') {
                    setScriptVariable(state, block.params.name, evalValue(block.params.value, state.variables), !!block.params.isConst, true);
                } else if (block.type === 'const_var' || block.type === 'set_var') {
                    setScriptVariable(state, block.params.name, evalValue(block.params.value, state.variables), block.type === 'const_var');
                } else if (block.type === 'change_var') {
                    const varName = block.params.name;
                    const val = evalExpr(block.params.value, state.variables);
                    const delta = block.params.op === '-' ? -val : val;
                    if (!isScriptVarConst(state, varName)) {
                        const cur = Number(getScriptVariable(state.variables, varName)) || 0;
                        setScriptVariable(state, varName, cur + delta, false);
                    }
                }
            });

            state.parallelThreads = threadGroups.map((group, idx) => ({
                blocks: group,
                compiledFn: Array.isArray(state.compiledFn) ? state.compiledFn[idx] : null,
                pc: 0,
                waitTimer: 0,
                stack: [],
                variables: state.variables,
                finished: false,
                isPlayerSide: state.isPlayerSide,
                isParallelThread: true,
                lifetimeOnce: state.lifetimeOnce,
                constVars: state.constVars,
                speedScaleApplied: state.speedScaleApplied,
                id: state.id,
                functions: state.functions || {},
                bulletScript: state.bulletScript,
                magicCircleScript: state.magicCircleScript
            }));
            state.finished = false;
        }

        function syncParallelThreadState(parent, thread) {
            thread.variables = parent.variables;
            thread.isPlayerSide = parent.isPlayerSide;
            thread.lifetimeOnce = parent.lifetimeOnce;
            thread.constVars = parent.constVars;
            thread.speedScaleApplied = parent.speedScaleApplied;
            thread.functions = parent.functions || thread.functions;
            thread.id = parent.id;
            thread.bulletScript = parent.bulletScript;
            thread.magicCircleScript = parent.magicCircleScript;
        }

        window.ONRYOU_ANIM_INTERVAL = 125; // 8 FPS (125ms per frame)

        function isOnryouBulletKey(key) {
            if (!key) return false;
            let s = String(key).toLowerCase().trim().replace(/^['"]|['"]$/g, '').replace(/\.png$/i, '');
            return s.startsWith('onryou') || s.startsWith('l_onryou') || s.endsWith('怨霊') || s === '怨霊';
        }
        window.isOnryouBulletKey = isOnryouBulletKey;

        function isLightOnryouBulletKey(key) {
            if (!key) return false;
            let s = String(key).toLowerCase().trim().replace(/^['"]|['"]$/g, '').replace(/\.png$/i, '');
            return s.includes('light') || s.startsWith('l_onryou') || s.includes('光式');
        }
        window.isLightOnryouBulletKey = isLightOnryouBulletKey;

        function getBulletHitRadius(b) {
            if (!b) return 0;
            if (b.isStretchedLaser) {
                const wf = (b.laserWidthFactor !== undefined) ? b.laserWidthFactor : 1;
                if (b.isWarningLaser || wf < 0.35) return 0;
                const rawHit = (b.hitRadius !== undefined && b.hitRadius !== '' && b.hitRadius !== null) ? Number(b.hitRadius) : NaN;
                if (!isNaN(rawHit)) return rawHit * wf;
                return getLaserWidth(b) * 0.32 * wf;
            }
            if (b.isLaser) return getLaserWidth(b) / 2;
            let hr = (b.hitRadius !== undefined && b.hitRadius !== '' && b.hitRadius !== null) ? Number(b.hitRadius) : ((b.radius !== undefined) ? b.radius : 8);
            if (isNaN(hr)) hr = 8;
            let img = b.bulletImage || (b.bulletState && b.bulletState.variables ? (b.bulletState.variables.bulletImage || b.bulletState.variables.image) : null);
            if (img && isOnryouBulletKey(img)) {
                let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
                if (vars && vars.coreRadius !== undefined) return Number(vars.coreRadius);
                if (vars && vars.coreR !== undefined) return Number(vars.coreR);
                return hr * 0.6;
            }
            return hr;
        }
        window.getBulletHitRadius = getBulletHitRadius;

        function getOnryouVariant(key, color) {
            let s = String(key).toLowerCase().trim().replace(/^['"]|['"]$/g, '').replace(/\.png$/i, '');
            if (s.includes('blue') || s === 'onryou_b' || s === '青怨霊' || s === 'l_onryou_b') return 'blue';
            if (s.includes('green') || s === 'onryou_g' || s === '緑怨霊' || s === 'l_onryou_g') return 'green';
            if (s.includes('yellow') || s === 'onryou_y' || s === '黄怨霊' || s === 'l_onryou_y') return 'yellow';
            if (s.includes('red') || s === 'onryou_r' || s === '赤怨霊' || s === 'l_onryou_r') return 'red';
            // 単に onryou / 怨霊 の場合は弾の color から推測
            if (color) {
                let [r, g, bVal] = parseColorToRgb(color);
                if (bVal > r + 30 && bVal > g + 30) return 'blue';
                if (g > r + 30 && g > bVal + 30) return 'green';
                if (r > 150 && g > 150 && bVal < 100) return 'yellow';
            }
            return 'red';
        }
        window.getOnryouVariant = getOnryouVariant;

        function getOnryouAnimatedTexture(key, color, animInterval, animOffset = 0) {
            let variant = getOnryouVariant(key, color);
            if (window.onryouFrames && window.onryouFrames[variant] && window.onryouFrames[variant].length > 0) {
                let frames = window.onryouFrames[variant];
                let interval = animInterval || window.ONRYOU_ANIM_INTERVAL || 125;
                let time = performance.now() + (animOffset || 0);
                let frameIdx = Math.floor(time / interval) % frames.length;
                return frames[frameIdx];
            }
            return window.bulletImages ? (window.bulletImages[`onryou_${variant}`] || window.bulletImages['onryou']) : null;
        }
        window.getOnryouAnimatedTexture = getOnryouAnimatedTexture;

        function isBulletImageKey(key) {
            if (!key || typeof key !== 'string') return false;
            let s = key.trim().replace(/^['"]|['"]$/g, '');
            let clean = s.replace(/\.png$/i, '').replace(/^pallets\//i, '');
            if (isOnryouBulletKey(s) || isOnryouBulletKey(clean)) {
                return true;
            }
            if (['none', 'light', 'sword', 'marutama', 'kome', 'ootama', 'ohuda', 'star', 'knife', 'uroko', 'poihuru', 'virus', 'onmyoutama', 'onmyoudama', 'b_marutama', 'b_ohuda', 'b_star', 'b_knife', 'b_poihuru', 'b_uroko', 'tyoudan', 'b_tyoudan', 'butterfly', 'dangan', 'kunai1', 'kunai2', 'grain', 'onryou', 'onryou_red', 'onryou_blue', 'onryou_green', 'onryou_yellow', 'onryou_light_red', 'onryou_light_blue', 'onryou_light_green', 'onryou_light_yellow', 'onryou_light', 'mahoujin', 'mahoujin64', 'mahoujin128', 'mahoujin_64', 'mahoujin_128', '魔法陣', '魔法陣64', '魔法陣128'].includes(s) ||
                ['none', 'light', 'sword', 'marutama', 'kome', 'ootama', 'ohuda', 'star', 'knife', 'uroko', 'poihuru', 'virus', 'onmyoutama', 'onmyoudama', 'b_marutama', 'b_ohuda', 'b_star', 'b_knife', 'b_poihuru', 'b_uroko', 'tyoudan', 'b_tyoudan', 'butterfly', 'dangan', 'kunai1', 'kunai2', 'grain', 'onryou', 'onryou_red', 'onryou_blue', 'onryou_green', 'onryou_yellow', 'onryou_light_red', 'onryou_light_blue', 'onryou_light_green', 'onryou_light_yellow', 'onryou_light', 'mahoujin', 'mahoujin64', 'mahoujin128', 'mahoujin_64', 'mahoujin_128', '魔法陣', '魔法陣64', '魔法陣128'].includes(clean)) {
                return true;
            }
            if (PLAYER_SHOT_BULLET_IMAGE_KEYS.has(s) || PLAYER_SHOT_BULLET_IMAGE_KEYS.has(clean)) {
                return true;
            }
            if (window.paletteBulletSet && (window.paletteBulletSet.has(s) || window.paletteBulletSet.has(clean) || window.paletteBulletSet.has('pallets/' + clean))) {
                return true;
            }
            if (window.bulletImages && (window.bulletImages[s] || window.bulletImages[clean] || window.bulletImages['pallets/' + clean])) {
                return true;
            }
            return false;
        }

        // ==========================================
        // カード内 共通変数 (ボス1 / ボス2 / 弾 / 子弾 でリアルタイム共有)
        // ==========================================
        window.cardSharedVars = window.cardSharedVars || {};
        window.cardSharedConstVars = window.cardSharedConstVars || new Set();
        const BUILTIN_LOCAL_VARS = new Set([
            'speed', 'angle', 'spriteAngle', 'timer', 'second', 'frame', 'cardSecond', 'cardFrame',
            'x', 'y', 'tx', 'ty', 'dist', 'ex', 'ey', 'exy', 'txy', 'emitter_x', 'emitter_y',
            'x_offset', 'y_offset', 'isBounced', 'isTouchWall', 'touchingWall',
            'isTouchBullet', 'touchingBullet', 'touchColor', 'touchX', 'touchY',
            'warningTime', 'activeTime', 'laserStartTime', 'laserWidth', 'laserLength', 'hitLength', 'laserHitLength', 'laserOffset', 'hitOffset', 'warningWidth', 'warningImage', 'originOrb', 'color', 'bulletType',
            'bulletImage', 'image', 'blend', 'additive', 'radius', 'hitRadius',
            'multf', 'multlr', 'hitmultf', 'hitmultlr', 'asba', 'aslr',
            'enemyHp', 'enemyMaxHp', 'boss1Hp', 'boss1MaxHp', 'boss2Hp', 'boss2MaxHp',
            'partnerHp', 'partnerAlive', 'ex1', 'ey1', 'exy1', 'ex2', 'ey2', 'exy2',
            'boss1_x', 'boss1_y', 'boss2_x', 'boss2_y', 'partner_x', 'partner_y', 'partner_xy',
            'player_x', 'player_y', 'shottype', 'shotType', 'shipType', 'shottypeName',
            'health', 'destroyResist', 'isDestroyed', 'i'
        ]);

        function resetCardSharedVars() {
            if (!window.cardSharedVars || typeof window.cardSharedVars !== 'object') {
                window.cardSharedVars = {};
            } else {
                const keys = Object.keys(window.cardSharedVars);
                for (let i = 0; i < keys.length; i++) delete window.cardSharedVars[keys[i]];
            }
            if (!window.cardSharedConstVars || typeof window.cardSharedConstVars.clear !== 'function') {
                window.cardSharedConstVars = new Set();
            } else {
                window.cardSharedConstVars.clear();
            }
            window.currentTimeScale = 1;
        }
        window.resetCardSharedVars = resetCardSharedVars;

        function parseSharedVarName(rawName) {
            const s = String(rawName || '').trim();
            if (!s) return { isExplicitShared: false, name: '' };
            const mDot = s.match(/^(?:global|shared)\.([a-zA-Z_][a-zA-Z0-9_]*)$/);
            if (mDot) return { isExplicitShared: true, name: mDot[1] };
            const mDollar = s.match(/^\$([a-zA-Z_][a-zA-Z0-9_]*)$/);
            if (mDollar) return { isExplicitShared: true, name: mDollar[1] };
            return { isExplicitShared: false, name: s };
        }
        window.parseSharedVarName = parseSharedVarName;

        function getScriptVariable(variables, rawName) {
            const parsed = parseSharedVarName(rawName);
            if (!parsed.name) return undefined;
            const g = window.cardSharedVars;
            if (parsed.isExplicitShared) {
                return (g && Object.prototype.hasOwnProperty.call(g, parsed.name)) ? g[parsed.name] : undefined;
            }
            if (variables && Object.prototype.hasOwnProperty.call(variables, parsed.name) && variables[parsed.name] !== undefined) {
                return variables[parsed.name];
            }
            if (g && Object.prototype.hasOwnProperty.call(g, parsed.name) && g[parsed.name] !== undefined) {
                return g[parsed.name];
            }
            return undefined;
        }
        window.getScriptVariable = getScriptVariable;

        function isScriptVarConst(state, rawName) {
            const parsed = parseSharedVarName(rawName);
            if (!parsed.name) return false;
            const g = window.cardSharedVars;
            const gConst = window.cardSharedConstVars;
            const hasLocal = state && state.variables && Object.prototype.hasOwnProperty.call(state.variables, parsed.name);
            const hasShared = g && Object.prototype.hasOwnProperty.call(g, parsed.name);
            if (parsed.isExplicitShared || (!hasLocal && hasShared)) {
                return !!(gConst && typeof gConst.has === 'function' && gConst.has(parsed.name));
            }
            return !!(state && state.constVars && typeof state.constVars.has === 'function' && state.constVars.has(parsed.name));
        }
        window.isScriptVarConst = isScriptVarConst;

        function resolveBulletImageParam(imgParam, variables) {
            if (imgParam === undefined || imgParam === null) return 'none';
            let s = String(imgParam).trim();
            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
                s = s.substring(1, s.length - 1).trim();
            }
            const resolvedVar = getScriptVariable(variables, s);
            if (resolvedVar !== undefined) {
                if (typeof resolvedVar === 'string') return resolvedVar.trim().replace(/^['"]|['"]$/g, '');
                return String(resolvedVar);
            }
            return s;
        }

        function evalValue(expr, variables, block, key) {
            if (typeof expr === 'number') return expr;
            let s = String(expr).trim();
            if (s === '') return 0;
            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.substring(1, s.length - 1);
            const resolvedVar = getScriptVariable(variables, s);
            if (resolvedVar !== undefined) return resolvedVar;
            if (isCssColorLiteral(s)) return s;
            if (isBulletImageKey(s)) return s;
            // "12,522" のようなコンマ区切り座標リテラルは数式評価せずそのまま文字列として返す
            if (/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(s)) return s;
            return evalExpr(expr, variables || {}, block, key);
        }

        function resolveTextParam(textParam, variables) {
            let raw = String(textParam || '').trim();
            if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
                raw = raw.substring(1, raw.length - 1);
            }
            const resolvedDirect = getScriptVariable(variables, raw);
            if (resolvedDirect !== undefined) return String(resolvedDirect);
            if (isBulletImageKey(raw)) return raw;
            // カンマ区切りの座標指定（例: x0,y0 など）の各大要素を個別に evalExpr する
            if (raw.includes(',')) {
                let parts = raw.split(',').map(part => {
                    let trimmed = part.trim();
                    const resolvedPart = getScriptVariable(variables, trimmed);
                    if (resolvedPart !== undefined) return resolvedPart;
                    let val = evalExpr(trimmed, variables);
                    return val !== null && val !== undefined ? val : trimmed;
                });
                return parts.join(',');
            }
            return raw;
        }

        function isCssColorLiteral(value) {
            let s = String(value || '').trim();
            return /^#([0-9a-f]{3,8})$/i.test(s) ||
                /^rgba?\(/i.test(s) ||
                /^hsla?\(/i.test(s) ||
                /^(red|blue|green|yellow|white|black|cyan|magenta|purple|orange|pink|lime|gray|grey)$/i.test(s);
        }

        function resolveColorParam(colorParam, variables) {
            let raw = String(colorParam || '#ff3333').trim();
            const resolvedDirect = getScriptVariable(variables, raw);
            if (resolvedDirect !== undefined) return String(resolvedDirect);
            if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
                raw = raw.substring(1, raw.length - 1);
            }
            if (isCssColorLiteral(raw)) return raw;
            let resolved = evalValue(raw, variables || {});
            if (isCssColorLiteral(resolved)) return String(resolved);
            if (resolved === 0 || resolved === undefined || resolved === null || resolved === '') return '#ff3333';
            return String(resolved);
        }
        function normalizeConditionOperators(cond) {
            return String(cond || '').replace(/(^|[^!<>=])=([^=]|$)/g, '$1==$2');
        }
        function replaceRangeConditions(s) {
            return String(s || '').replace(/(.+?)\s*(==|!=)\s*([^=!<>\s]+?)\.\.([^=!<>\s]+)/g, function(match, left, op, min, max) {
                if (op === '==') {
                    return '((' + left + ') >= (' + min + ') && (' + left + ') <= (' + max + '))';
                } else {
                    return '((' + left + ') < (' + min + ') || (' + left + ') > (' + max + '))';
                }
            });
        }

        function readConditionValue(raw, variables) {
            let s = String(raw || '').trim();
            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
                return s.substring(1, s.length - 1);
            }
            const resolved = getScriptVariable(variables, s);
            if (resolved !== undefined) return resolved;
            return s;
        }

        function evalStringCondition(cond, variables) {
            let m = String(cond || '').match(/^(.+?)\s*(==|!=)\s*(.+)$/);
            if (!m) return null;

            let left = readConditionValue(m[1], variables);
            let right = readConditionValue(m[3], variables);
            let hasQuotedSide = /^['"]/.test(m[1].trim()) || /^['"]/.test(m[3].trim());
            let hasColorSide = isCssColorLiteral(left) || isCssColorLiteral(right) || /#(?:[0-9a-f]{3,8})\b/i.test(m[1] + m[3]);
            let hasStringVar = (typeof left === 'string' && isNaN(Number(left))) || (typeof right === 'string' && isNaN(Number(right)));
            if (!hasQuotedSide && !hasColorSide && !hasStringVar) return null;

            left = String(left).trim().toLowerCase();
            right = String(right).trim().toLowerCase();
            return m[2] === '==' ? left === right : left !== right;
        }

        const conditionCache = new Map();

        function compileCondition(cond) {
            if (conditionCache.has(cond)) return conditionCache.get(cond);
            if (conditionCache.size > 2000) conditionCache.clear();

            let s = String(cond || '').trim();
            let normalized = s.replace(/\s+/g, '').toLowerCase();
            if (normalized === 'bounced') s = 'isBounced';
            else if (normalized === 'isdestroyed' || normalized === 'destroyed' || normalized === 'is_destroyed') s = 'isDestroyed';
            else if (normalized === 'wall' || normalized === 'touchwall') s = 'isTouchWall';
            else if (normalized === 'touchingwall') s = 'touchingWall';
            else if (normalized === 'bullet' || normalized === 'touchbullet') s = 'isTouchBullet';
            else if (normalized === 'touchingbullet') s = 'touchingBullet';
            else {
                let mAfter = s.match(/^after\((.*?)\)$/i);
                let mBefore = s.match(/^before\((.*?)\)$/i);
                let mNear = s.match(/^near\((.*?)\)$/i);
                if (mAfter) s = 'timer >= (' + mAfter[1] + ')';
                if (mBefore) s = 'timer <= (' + mBefore[1] + ')';
                if (mNear) s = 'dist <= (' + mNear[1] + ')';
            }
            let normalizedCond = normalizeConditionOperators(s);
            normalizedCond = replaceRangeConditions(normalizedCond);

            // 文字列比較の最適化コンパイル
            let stringResultFn = null;
            let m = normalizedCond.match(/^(.+?)\s*(==|!=)\s*(.+)$/);
            if (m) {
                let leftRaw = m[1].trim();
                let rightRaw = m[3].trim();
                let hasQuotedSide = /^['"]/.test(leftRaw) || /^['"]/.test(rightRaw);
                let hasColorSide = /#(?:[0-9a-f]{3,8})\b/i.test(leftRaw + rightRaw);
                if (hasQuotedSide || hasColorSide) {
                    const toStringOperandExpr = (raw) => {
                        if (raw.startsWith('"') || raw.startsWith("'")) return raw;
                        const mShared = raw.match(/^(?:(?:global|shared)\.|\$)([a-zA-Z_][a-zA-Z0-9_]*)$/);
                        if (mShared) return '(__g.' + mShared[1] + ' !== undefined ? __g.' + mShared[1] + ' : "")';
                        if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(raw)) {
                            return '(__v.' + raw + ' !== undefined ? __v.' + raw + ' : (__g.' + raw + ' !== undefined ? __g.' + raw + ' : ""))';
                        }
                        return JSON.stringify(raw);
                    };
                    let leftExpr = toStringOperandExpr(leftRaw);
                    let rightExpr = toStringOperandExpr(rightRaw);

                    if (leftRaw === 'touchColor' || rightRaw === 'touchColor') {
                        // 触れている弾が複数ある場合は、いずれかの色が一致すればtrue
                        const otherExpr = (leftRaw === 'touchColor') ? rightExpr : leftExpr;
                        const eqOp = (m[2] === '==');
                        const touchBody =
                            'let other = String(' + otherExpr + ').trim().toLowerCase();' +
                            'let list = (Array.isArray(__v.touchColors) && __v.touchColors.length) ? __v.touchColors : [String(__v.touchColor || "").trim().toLowerCase()];' +
                            'let any = list.indexOf(other) !== -1;' +
                            'return ' + (eqOp ? 'any' : '!any') + ';';
                        stringResultFn = new Function('__v',
                            'const __g = (typeof window !== "undefined" && window.cardSharedVars) ? window.cardSharedVars : {};' +
                            touchBody
                        );
                        stringResultFn.__sourceCode = '((function(){' + touchBody + '})())';
                    } else {
                        stringResultFn = new Function('__v',
                            'const __g = (typeof window !== "undefined" && window.cardSharedVars) ? window.cardSharedVars : {};' +
                            'let left = ' + leftExpr + ';' +
                            'let right = ' + rightExpr + ';' +
                            'return ' + (m[2] === '==' ? 'String(left).trim().toLowerCase() === String(right).trim().toLowerCase()' : 'String(left).trim().toLowerCase() !== String(right).trim().toLowerCase()') + ';'
                        );
                        stringResultFn.__sourceCode = `(String(${leftExpr}).trim().toLowerCase() ${m[2] === '==' ? '===' : '!=='} String(${rightExpr}).trim().toLowerCase())`;
                    }
                }
            }

            if (stringResultFn) {
                conditionCache.set(cond, stringResultFn);
                return stringResultFn;
            }

            const exprFn = compileNumericExpr(normalizedCond);
            if (exprFn) {
                const condFn = function(variables) {
                    return !!exprFn(variables, Math.random);
                };
                condFn.__sourceCode = exprFn.__sourceCode ? `!!(${exprFn.__sourceCode})` : undefined;
                conditionCache.set(cond, condFn);
                return condFn;
            }

            const fallbackFn = function(variables) {
                return !!evalExpr(normalizedCond, variables);
            };
            conditionCache.set(cond, fallbackFn);
            return fallbackFn;
        }

        function evalCondition(cond, variables, block, key) {
            if (block && block.compiledParams && block.compiledParams[key]) {
                return !!block.compiledParams[key](variables || EMPTY_OBJECT);
            }
            const fn = compileCondition(cond);
            return fn(variables || EMPTY_OBJECT);
        }
        function setScriptVariable(state, name, value, isConst, forceShared) {
            if (!name) return;
            const parsed = parseSharedVarName(name);
            const bareName = parsed.name;
            if (!bareName) return;
            const g = window.cardSharedVars || (window.cardSharedVars = {});
            const gConst = window.cardSharedConstVars || (window.cardSharedConstVars = new Set());
            const hasLocal = !!(state && state.variables && Object.prototype.hasOwnProperty.call(state.variables, bareName));
            const hasShared = Object.prototype.hasOwnProperty.call(g, bareName);
            const writeToShared = !!(forceShared || parsed.isExplicitShared || (!hasLocal && hasShared));

            if (writeToShared) {
                if (gConst.has(bareName) && !isConst) return;
                g[bareName] = value;
                if (isConst) gConst.add(bareName);
                if (forceShared && state && state.variables && !BUILTIN_LOCAL_VARS.has(bareName) && Object.prototype.hasOwnProperty.call(state.variables, bareName)) {
                    delete state.variables[bareName];
                }
                if (typeof value === 'string' && value.includes(',')) {
                    let parts = value.split(',').map(p => parseFloat(p.trim()));
                    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                        g[bareName + '_x'] = parts[0];
                        g[bareName + '_y'] = parts[1];
                        g[bareName + '.x'] = parts[0];
                        g[bareName + '.y'] = parts[1];
                    }
                }
                return;
            }

            if (!state.constVars || typeof state.constVars.has !== 'function') state.constVars = new Set();
            if (state.constVars.has(bareName) && !isConst) return;
            state.variables[bareName] = value;
            if (isConst) state.constVars.add(bareName);
            
            // 敵ボスのHP直接操作（enemyHp, bossHp, boss1Hp, boss2Hp 等）
            if (bareName === 'enemyHp' || bareName === 'enemy_hp' || bareName === 'bossHp' || bareName === 'boss_hp' || bareName === 'boss1Hp' || bareName === 'boss2Hp') {
                const targetBoss = (bareName === 'boss2Hp' || (bareName !== 'boss1Hp' && state && state.bossOwner === 'CPU2'))
                    ? (typeof cpu2 !== 'undefined' ? cpu2 : null)
                    : (typeof cpu !== 'undefined' ? cpu : null);
                if (targetBoss) {
                    let hpNum = parseFloat(value);
                    if (!isNaN(hpNum)) {
                        targetBoss.hp = Math.max(0, hpNum);
                        state.variables[bareName] = targetBoss.hp;
                        if (bareName !== 'boss1Hp' && bareName !== 'boss2Hp') state.variables.enemyHp = targetBoss.hp;
                        if (targetBoss.hp <= 0) {
                            if (typeof handleSingleBossUnitDefeated === 'function') handleSingleBossUnitDefeated(targetBoss, false);
                            else if (typeof handleBossDefeat === 'function') handleBossDefeat(false);
                        }
                    }
                }
            }
            
            // 座標ペア（コンマ区切り）の自動パース機能
            if (typeof value === 'string' && value.includes(',')) {
                let parts = value.split(',').map(p => parseFloat(p.trim()));
                if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                    state.variables[bareName + '_x'] = parts[0];
                    state.variables[bareName + '_y'] = parts[1];
                    state.variables[bareName + '.x'] = parts[0];
                    state.variables[bareName + '.y'] = parts[1];
                    if (bareName === 'exy') {
                        state.variables.ex = parts[0];
                        state.variables.ey = parts[1];
                    }
                }
            }
        }
        function applySpeedScaleBlock(block, state) {
            if (!state.speedScaleApplied || typeof state.speedScaleApplied.has !== 'function') state.speedScaleApplied = new Set();
            const id = block.speedScaleId || ((block.params.mode || 'scale') + ':' + (block.params.delay || '0') + ':' + (block.params.effect || '1'));
            if (state.speedScaleApplied.has(id)) return true;
            const delay = evalExpr(block.params.delay || '0', state.variables);
            if ((state.variables.timer || 0) < delay) return false;
            const effect = evalExpr(block.params.effect || '1', state.variables);
            state.variables.speed = (Number(state.variables.speed) || 0) * effect;
            state.speedScaleApplied.add(id);
            return true;
        }

        function inheritEmitterVariablesToBullet(emitterState, bulletState) {
            if (!emitterState || !bulletState || !emitterState.variables || !bulletState.variables) return;
            const reserved = new Set([
                'speed', 'angle', 'spriteAngle', 'timer', 'second', 'frame', 'cardSecond', 'cardFrame', 'x', 'y', 'tx', 'ty', 'dist',
                'ex', 'ey', 'emitter_x', 'emitter_y',
                'x_offset', 'y_offset', 'isBounced', 'isTouchWall', 'touchingWall',
                'isTouchBullet', 'touchingBullet', 'touchColor', 'touchX', 'touchY',
                'warningTime', 'activeTime', 'laserStartTime', 'laserWidth', 'laserLength', 'hitLength', 'laserHitLength', 'laserOffset', 'hitOffset', 'warningWidth', 'warningImage', 'originOrb', 'color', 'bulletType',
                'multf', 'multlr', 'hitmultf', 'hitmultlr', 'asba', 'aslr',
                'shottype', 'shotType', 'shipType', 'shottypeName'
            ]);
            let copiedCount = 0;
            Object.keys(emitterState.variables).forEach(name => {
                if (reserved.has(name)) return;
                bulletState.variables[name] = emitterState.variables[name];
                copiedCount++;
            });
            if (window.showDebugProfiler) {
                console.log(`[DEBUG] inheritEmitterVariablesToBullet: copied ${copiedCount} custom variables`);
            }
        }

        // アスペクト比倍率(multf, multlr)および当たり判定専用倍率(hitmultf, hitmultlr)を考慮した当たり判定データ取得（楕円モデル）
        function getAspectBulletHitData(b, bHitR) {
            let vars = (b.bulletState && b.bulletState.variables) ? b.bulletState.variables : null;
            let multf = (b.multf !== undefined) ? b.multf : ((b.asba !== undefined) ? b.asba : (vars ? (vars.multf !== undefined ? Number(vars.multf) : (vars.asba !== undefined ? Number(vars.asba) : 1)) : 1));
            if (isNaN(multf) || multf < 0) multf = 1;
            let multlr = (b.multlr !== undefined) ? b.multlr : ((b.aslr !== undefined) ? b.aslr : (vars ? (vars.multlr !== undefined ? Number(vars.multlr) : (vars.aslr !== undefined ? Number(vars.aslr) : 1)) : 1));
            if (isNaN(multlr) || multlr < 0) multlr = 1;

            let hitmultf = (b.hitmultf !== undefined && b.hitmultf !== null && !isNaN(Number(b.hitmultf))) ? Number(b.hitmultf) : (vars && vars.hitmultf !== undefined && vars.hitmultf !== null && vars.hitmultf !== '' && !isNaN(Number(vars.hitmultf)) ? Number(vars.hitmultf) : multf);
            if (isNaN(hitmultf) || hitmultf < 0) hitmultf = multf;

            let hitmultlr = (b.hitmultlr !== undefined && b.hitmultlr !== null && !isNaN(Number(b.hitmultlr))) ? Number(b.hitmultlr) : (vars && vars.hitmultlr !== undefined && vars.hitmultlr !== null && vars.hitmultlr !== '' && !isNaN(Number(vars.hitmultlr)) ? Number(vars.hitmultlr) : multlr);
            if (isNaN(hitmultlr) || hitmultlr < 0) hitmultlr = multlr;

            if (multf === 1 && multlr === 1 && hitmultf === 1 && hitmultlr === 1) {
                return { isAspect: false, x: b.x, y: b.y, hitR: bHitR };
            }

            let rad;
            if (vars && vars.spriteAngle !== undefined && vars.spriteAngle !== null) {
                let spriteAngle = Number(vars.spriteAngle) || 0;
                if (b.bulletState.isPlayerSide) spriteAngle = -spriteAngle;
                rad = spriteAngle * Math.PI / 180;
            } else {
                rad = Math.atan2(b.vy, b.vx);
            }
            let dirX = Math.cos(rad);
            let dirY = Math.sin(rad);

            let drawRadius = (b.bulletImage === 'light') ? (b.radius * 1.2) : (b.radius * 1.5);
            let centerOffset = drawRadius * (multf - 1);
            let centerX = b.x + dirX * centerOffset;
            let centerY = b.y + dirY * centerOffset;

            let rx = bHitR * hitmultlr;
            let ry = bHitR * hitmultf;

            return {
                isAspect: true,
                isEllipse: true,
                centerX,
                centerY,
                rx,
                ry,
                dirX,
                dirY,
                rad,
                multf,
                multlr,
                hitmultf,
                hitmultlr
            };
        }

        function isPointInAspectEllipse(px, py, targetRadius, aspectData) {
            let dx = px - aspectData.centerX;
            let dy = py - aspectData.centerY;
            let ly = dx * aspectData.dirX + dy * aspectData.dirY;
            let lx = -dx * aspectData.dirY + dy * aspectData.dirX;
            let effRx = aspectData.rx + targetRadius;
            let effRy = aspectData.ry + targetRadius;
            return (lx * lx) / (effRx * effRx) + (ly * ly) / (effRy * effRy) <= 1;
        }

        function computePointToSegmentDistSq(px, py, x1, y1, x2, y2) {
            let dx = x2 - x1;
            let dy = y2 - y1;
            let lenSq = dx * dx + dy * dy;
            if (lenSq === 0) {
                return (px - x1) ** 2 + (py - y1) ** 2;
            }
            let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
            if (t < 0) t = 0;
            else if (t > 1) t = 1;
            let cx = x1 + t * dx;
            let cy = y1 + t * dy;
            return (px - cx) ** 2 + (py - cy) ** 2;
        }

        const numericExprCache = new Map();
        const EMPTY_OBJECT = Object.freeze({});
        const RESERVED_WORDS = new Set([
            'true', 'false', 'null', 'undefined', 'NaN', 'Infinity',
            'sin', 'cos', 'tan', 'sqrt', 'abs', 'min', 'max', 'PI', 'PI2',
            'atan2', 'pow', 'log', 'exp', 'floor', 'trunc', 'int', 'round', 'ceil', 'random', 'rand',
            'Math', 'const', 'let', 'var', 'function', 'return', 'n',
            '__fuzzyEqual', '__fuzzyNotEqual', '__v', '__g', '__seedrandom'
        ]);

        function compileNumericExpr(expr) {
            if (numericExprCache.has(expr)) return numericExprCache.get(expr);
            if (numericExprCache.size > 2000) numericExprCache.clear();
            if (expr.length > 500) {
                numericExprCache.set(expr, null);
                return null;
            }

            try {
                // 1. レンジ条件 (x..y) をキャッシュ作成時に1回だけ置換
                let s = replaceRangeConditions(expr);

                // 2. 文字列リテラル（"..." や '...'）を一時的に退避して保護する
                const literals = [];
                s = s.replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, function(match) {
                    literals.push(match);
                    return '___LITERAL_' + (literals.length - 1) + '___';
                });

                // 3. 厳密等価演算子（=== と !==）を退避して保護する
                let strictEquals = [];
                s = s.replace(/===/g, function() {
                    strictEquals.push('===');
                    return '___STRICT_EQ_' + (strictEquals.length - 1) + '___';
                });
                s = s.replace(/!==/g, function() {
                    strictEquals.push('!==');
                    return '___STRICT_EQ_' + (strictEquals.length - 1) + '___';
                });



                // seedrandom[seed](a,b) のパース
                s = s.replace(/seedrandom\[(.*?)\]\((.*?)\)/g, function(match, seedExpr, argsStr) {
                    if (!argsStr.trim()) {
                        return '__seedrandom(' + seedExpr + ', undefined, undefined, __v)';
                    }
                    let args = argsStr.split(',');
                    if (args.length === 1) {
                        return '__seedrandom(' + seedExpr + ', ' + args[0] + ', undefined, __v)';
                    }
                    return '__seedrandom(' + seedExpr + ', ' + args[0] + ', ' + args[1] + ', __v)';
                });

                // 5. a == b / a != b を誤差許容関数呼び出しに置換
                s = s.replace(/([^&|?,:=()]+)\s*==\s*([^&|?,:=()]+)/g, '__fuzzyEqual($1,$2)');
                s = s.replace(/([^&|?,:=()]+)\s*!=\s*([^&|?,:=()]+)/g, '__fuzzyNotEqual($1,$2)');

                // 6. 退避した厳密比較演算子を復元
                s = s.replace(/___STRICT_EQ_(\d+)___/g, function(match, index) {
                    return strictEquals[parseInt(index, 10)];
                });

                // 7. 変数部分を __v.変数名 / __g.変数名 にトランスパイル (最後のフェーズで実行して構文破壊を完璧に防ぐ)
                s = s.replace(/\b(?:global|shared)\.([a-zA-Z_][a-zA-Z0-9_]*)|\$([a-zA-Z_][a-zA-Z0-9_]*)|\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g, function(match, dotShared, dollarShared, ident) {
                    if (dotShared) {
                        return '(__g.' + dotShared + ' !== undefined ? __g.' + dotShared + ' : 0)';
                    }
                    if (dollarShared) {
                        return '(__g.' + dollarShared + ' !== undefined ? __g.' + dollarShared + ' : 0)';
                    }
                    if (RESERVED_WORDS.has(ident)) {
                        if (ident === 'random' || ident === 'rand') {
                            return '__rand';
                        }
                        return ident;
                    }
                    if (ident.startsWith('___LITERAL_')) return ident; // 退避した文字列リテラルはスキップ
                    return '(__v.' + ident + ' !== undefined ? __v.' + ident + ' : (__g.' + ident + ' !== undefined ? __g.' + ident + ' : 0))';
                });

                // 8. 退避していた文字列リテラルを元に戻す
                s = s.replace(/___LITERAL_(\d+)___/g, function(match, index) {
                    return literals[parseInt(index, 10)];
                });

                // cardSecond == 5 * n や cardFrame == 60 * n などの等式を O(1) にトランスパイル
                let optimized = false;
                let optMatch = expr.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(===|==)\s*([\d.]+)\s*\*\s*n$/);
                if (!optMatch) {
                    optMatch = expr.trim().match(/^([\d.]+)\s*\*\s*n\s*(===|==)\s*([a-zA-Z_][a-zA-Z0-9_]*)$/);
                }
                if (optMatch) {
                    let varName = optMatch[1];
                    let coeff = parseFloat(optMatch[3]);
                    if (isNaN(coeff)) {
                        varName = optMatch[3];
                        coeff = parseFloat(optMatch[1]);
                    }
                    const vRef = `(__v.${varName} !== undefined ? __v.${varName} : (__g.${varName} !== undefined ? __g.${varName} : 0))`;
                    s = `(__v.n !== undefined ? (${vRef} === ${coeff} * __v.n) : (Math.round(${vRef} / ${coeff}) >= 1 && Math.abs(${vRef} - ${coeff} * Math.round(${vRef} / ${coeff})) < 0.017))`;
                    optimized = true;
                }

                // 4.8. 特殊変数 n が数式に含まれているか確認
                const hasN = !optimized && /\bn\b/.test(expr);

                let functionBody = 
                    'const __g = (typeof window !== "undefined" && window.cardSharedVars) ? window.cardSharedVars : {};' +
                    'const __rand = (a, b) => {' +
                    '  if (b !== undefined) return Number(a || 0) + __random() * (Number(b || 0) - Number(a || 0));' +
                    '  if (a !== undefined) return __random() * Number(a || 0);' +
                    '  return __random();' +
                    '};' +
                    'const __seedrandom = (baseSeed, a, b, vars) => {' +
                    '  let s = (Math.floor(Number(baseSeed)) >>> 0) + 0x6D2B79F5;' +
                    '  s = Math.imul(s ^ (s >>> 15), s | 1);' +
                    '  s ^= s + Math.imul(s ^ (s >>> 7), s | 61);' +
                    '  let r = ((s ^ (s >>> 14)) >>> 0) / 4294967296;' +
                    '  if (b !== undefined) return Number(a || 0) + r * (Number(b || 0) - Number(a || 0));' +
                    '  if (a !== undefined) return r * Number(a || 0);' +
                    '  return r;' +
                    '};' +
                    'const __checkInterval = (currentVal, interval, stateKey, variables) => {' +
                    '  if (!interval || interval <= 0) return false;' +
                    '  let prevVal = variables[stateKey];' +
                    '  variables[stateKey] = currentVal;' +
                    '  if (prevVal === undefined) {' +
                    '    prevVal = 0;' +
                    '  }' +
                    '  return Math.floor(prevVal / interval) !== Math.floor(currentVal / interval);' +
                    '};' +
                    'const __fuzzyEqual = (a, b) => (typeof a === "number" && typeof b === "number") ? Math.abs(a - b) < (window.currentDt || 0.017) : a == b;' +
                    'const __fuzzyNotEqual = (a, b) => (typeof a === "number" && typeof b === "number") ? Math.abs(a - b) >= (window.currentDt || 0.017) : a != b;';

                if (hasN) {
                    functionBody += 
                        'if (__v.n !== undefined) {' +
                        '  const n = __v.n;' +
                        '  return (' + s + ');' +
                        '} else {' +
                        '  for (let n = 1; n <= 100000; n++) {' +
                        '    if (' + s + ') return true;' +
                        '  }' +
                        '  return false;' +
                        '}';
                } else {
                    functionBody += 
                        'return (' + s + ');';
                }

                const fn = new Function('__v', '__random', functionBody);
                numericExprCache.set(expr, fn);
                if (hasN && !optimized) {
                    fn.__sourceCode = `((function(){ if (__v.n !== undefined) { const n = __v.n; return (${s}); } else { for (let n = 1; n <= 100000; n++) { if (${s}) return true; } return false; } })())`;
                } else {
                    fn.__sourceCode = s;
                }
                return fn;
            } catch(e) {
                if (window.showDebugProfiler) {
                    console.warn('Failed to compile expression:', expr, e);
                }
                numericExprCache.set(expr, null);
                return null;
            }
        }
        window.compileNumericExpr = compileNumericExpr;
        window.compileCondition = compileCondition;
        window.setScriptVariable = setScriptVariable;

        function evalNumericExprFast(expr, variables) {
            const fn = compileNumericExpr(expr);
            if (!fn) return null;
            try {
                const value = fn(variables || EMPTY_OBJECT, Math.random);
                return Number.isNaN(value) ? 0 : value;
            } catch(e) {
                console.error(`[DANMAKU EVAL ERROR] 式 "${expr}" の実行中にエラーが発生しました:`, e);
                return null;
            }
        }

        function parseColorToRgb(colorStr) {
            let r = 255, g = 51, bVal = 51;
            let c = String(colorStr || '#ff3333').trim();
            if (c.startsWith('#')) {
                let hex = c.substring(1);
                if (hex.length === 3) {
                    r = parseInt(hex[0] + hex[0], 16);
                    g = parseInt(hex[1] + hex[1], 16);
                    bVal = parseInt(hex[2] + hex[2], 16);
                } else if (hex.length === 6) {
                    r = parseInt(hex.substring(0, 2), 16);
                    g = parseInt(hex.substring(2, 4), 16);
                    bVal = parseInt(hex.substring(4, 6), 16);
                }
            } else if (c.startsWith('rgb')) {
                let m = c.match(/\d+/g);
                if (m && m.length >= 3) {
                    r = parseInt(m[0]);
                    g = parseInt(m[1]);
                    bVal = parseInt(m[2]);
                }
            } else {
                const names = {
                    red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255],
                    yellow: [255, 255, 0], purple: [128, 0, 128], cyan: [0, 255, 255],
                    magenta: [255, 0, 255], orange: [255, 165, 0],
                    white: [255, 255, 255], black: [0, 0, 0],
                    gray: [128, 128, 128], grey: [128, 128, 128],
                    silver: [192, 192, 192], darkgray: [169, 169, 169]
                };
                let norm = c.toLowerCase();
                if (names[norm]) [r, g, bVal] = names[norm];
            }
            return [r, g, bVal];
        }

        window.getLightBulletTexture = function(color, radius) {
            if (!window.lightBulletTextureCache) window.lightBulletTextureCache = {};
            
            const cKey = color || '#ff3333';
            let cached = window.lightBulletTextureCache[cKey];
            if (cached) return cached;

            // 固定サイズ 128x128 で色ごとに1度だけ作成（可変radiusや小数radiusでのキャッシュ爆発＆GCを完全防止）
            const size = 128;
            const center = 64;
            const baseAuraRadius = 64; // キャンバス端まで目一杯使って透明余白ピクセルの無駄描画を完全排除
            const coreRadius = 64 * (1.2 / 3.5); // 約 21.94

            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            let grad = ctx.createRadialGradient(center, center, coreRadius * 0.5, center, center, baseAuraRadius);
            let [r, g, bVal] = parseColorToRgb(cKey);

            grad.addColorStop(0, `rgba(${r}, ${g}, ${bVal}, 1.0)`);
            grad.addColorStop(0.2, `rgba(${r}, ${g}, ${bVal}, 0.9)`);
            grad.addColorStop(0.55, `rgba(${r}, ${g}, ${bVal}, 0.35)`);
            grad.addColorStop(1.0, `rgba(${r}, ${g}, ${bVal}, 0.0)`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(center, center, baseAuraRadius, 0, Math.PI * 2);
            ctx.fill();

            cached = {
                canvas: canvas,
                size: size,
                center: center,
                baseAuraRadius: baseAuraRadius
            };
            window.lightBulletTextureCache[cKey] = cached;
            return cached;
        };

        function evalExpr(expr, variables, block, key) {
            if (typeof expr === 'number') return expr;
            if (block && block.compiledParams && block.compiledParams[key]) {
                const val = block.compiledParams[key](variables || EMPTY_OBJECT, Math.random);
                return Number.isNaN(val) ? 0 : val;
            }
            const vars = variables || EMPTY_OBJECT;
            let s = String(expr).trim();
            if (s === '') return 0;
            
            const resolvedDirect = getScriptVariable(vars, s);
            if (resolvedDirect !== undefined) return resolvedDirect;

            // 高速なJITコンパイル評価
            const fastValue = evalNumericExprFast(s, vars);
            if (fastValue !== null) return fastValue;

            // コンパイルできなかった場合（文字列リテラルや色コードなどの定数）は
            // 重い動的RegExpのループは一切走らせず、クォーテーションを剥いでそのまま返す
            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
                return s.substring(1, s.length - 1);
            }
            let num = parseFloat(s);
            return isNaN(num) ? s : num; // 数値化できれば数値、できなければ文字列としてそのまま返す
        }

        function initEmitterState(script, attacker, target, initXOffset = 0, initYOffset = 0, patternId = null) {
            const isBoss2Attacker = (typeof cpu2 !== 'undefined' && attacker === cpu2) || (attacker && attacker.bossOwner === 'CPU2') || (attacker && attacker.bossKey === 'CPU2');
            const selfBoss = isBoss2Attacker ? (typeof cpu2 !== 'undefined' ? cpu2 : null) : (typeof cpu !== 'undefined' ? cpu : null);
            const partnerBoss = isBoss2Attacker ? (typeof cpu !== 'undefined' ? cpu : null) : (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active ? cpu2 : null);
            const _initShipName = (typeof getPlayerShipType === 'function')
                ? getPlayerShipType()
                : ((typeof player !== 'undefined' && player && player.shipType) ? player.shipType : (window.selectedShipType || 'normal'));
            const _initShotType = (typeof getPlayerShotTypeId === 'function')
                ? getPlayerShotTypeId(_initShipName)
                : 1;
            let variables = {
                angle: 0,
                speed: 200,
                x_offset: initXOffset,
                y_offset: initYOffset,
                second: 0,
                frame: 0,
                cardSecond: 0,
                cardFrame: 0,
                shottype: _initShotType,
                shotType: _initShotType,
                shipType: _initShipName,
                shottypeName: _initShipName,
                enemyHp: selfBoss ? selfBoss.hp : 0,
                enemyMaxHp: selfBoss ? selfBoss.maxHp : 0,
                boss1Hp: (typeof cpu !== 'undefined' && cpu) ? cpu.hp : 0,
                boss1MaxHp: (typeof cpu !== 'undefined' && cpu) ? cpu.maxHp : 0,
                boss2Hp: (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.hp : 0,
                boss2MaxHp: (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.maxHp : 0,
                partnerHp: partnerBoss ? partnerBoss.hp : 0,
                partnerAlive: (partnerBoss && partnerBoss.hp > 0) ? 1 : 0
            };
            let isPlayerSide = (attacker === player);
            const _cH = (typeof canvas !== 'undefined' && canvas) ? canvas.height : 896;
            const _ib1x = (typeof cpu !== 'undefined' && cpu) ? cpu.x : attacker.x;
            const _ib1y = (typeof cpu !== 'undefined' && cpu) ? (isPlayerSide ? (_cH - cpu.y) : cpu.y) : (isPlayerSide ? (_cH - attacker.y) : attacker.y);
            const _hasIB2 = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active);
            const _ib2x = _hasIB2 ? cpu2.x : _ib1x;
            const _ib2y = _hasIB2 ? (isPlayerSide ? (_cH - cpu2.y) : cpu2.y) : _ib1y;
            variables.ex1 = _ib1x;
            variables.ey1 = _ib1y;
            variables.boss1_x = _ib1x;
            variables.boss1_y = _ib1y;
            variables.exy1 = `${_ib1x},${_ib1y}`;
            variables.ex2 = _ib2x;
            variables.ey2 = _ib2y;
            variables.boss2_x = _ib2x;
            variables.boss2_y = _ib2y;
            variables.exy2 = `${_ib2x},${_ib2y}`;
            variables.partner_x = isBoss2Attacker ? _ib1x : _ib2x;
            variables.partner_y = isBoss2Attacker ? _ib1y : _ib2y;
            variables.partner_xy = `${variables.partner_x},${variables.partner_y}`;
            let dx = target.x - attacker.x;
            let dy = target.y - attacker.y;
            if (isPlayerSide) {
                dy = -dy;
            }
            variables.angle = Math.atan2(dy, dx) * 180 / Math.PI;

            let compiledBlocks = compileIndentedBlocks(JSON.parse(JSON.stringify(script || [])));
            let functions = extractFunctionDefinitions(compiledBlocks);

            let compiledFn = null;
            if (patternId) {
                if (window.compiledBossDanmaku && window.compiledBossDanmaku[patternId]) {
                    compiledFn = window.compiledBossDanmaku[patternId];
                } else if (window.compiledDanmaku && window.compiledDanmaku[patternId]) {
                    compiledFn = window.compiledDanmaku[patternId];
                }
            }

            let state = {
                id: patternId,
                blocks: compiledBlocks,
                functions: functions,
                compiledFn: compiledFn,
                pc: 0,
                waitTimer: 0,
                stack: [],
                variables: variables,
                finished: false,
                isPlayerSide: isPlayerSide,
                bossOwner: isPlayerSide ? 'PLAYER' : (isBoss2Attacker ? 'CPU2' : 'CPU'),
                lifetimeOnce: new Set(),
                constVars: new Set(),
                speedScaleApplied: new Set()
            };
            createParallelThreadsForState(state);
            return state;
        }
