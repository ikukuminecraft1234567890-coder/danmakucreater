function applyEasing(t, easing) {
    if (easing === 'easeIn') {
        return t * t;
    } else if (easing === 'easeOut') {
        return t * (2 - t);
    } else if (easing === 'easeInOut') {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }
    return t; // linear
}

// ==========================================
// 図形弾幕ジェネレータ (shape / spawnShape)
// ==========================================
window.DanmakuShapes = (function() {
    const SHAPE_ALIASES = {
        'circle': 'circle', '円': 'circle', 'ring': 'circle',
        'ellipse': 'ellipse', '楕円': 'ellipse', 'oval': 'ellipse',
        'triangle': 'triangle', '三角': 'triangle', '三角形': 'triangle', 'tri': 'triangle',
        'square': 'square', '四角': 'square', '四角形': 'square', '正方形': 'square', 'rect': 'square', 'rectangle': 'square',
        'diamond': 'diamond', 'ひし形': 'diamond', '菱形': 'diamond', 'rhombus': 'diamond',
        'pentagon': 'pentagon', '五角形': 'pentagon',
        'hexagon': 'hexagon', '六角形': 'hexagon', 'hex': 'hexagon',
        'octagon': 'octagon', '八角形': 'octagon',
        'polygon': 'polygon', '多角形': 'polygon', 'ngon': 'polygon', 'poly': 'polygon',
        'star': 'star', '星': 'star', 'star5': 'star',
        'star4': 'star4', '四芒星': 'star4', '十字星': 'star4', 'sparkle': 'star4',
        'pentagram': 'pentagram', '五芒星': 'pentagram', '魔法星': 'pentagram', '一筆星': 'pentagram',
        'hexagram': 'hexagram', '六芒星': 'hexagram', 'star6': 'hexagram', 'ダビデの星': 'hexagram',
        'heart': 'heart', 'ハート': 'heart',
        'cross': 'cross', '十字': 'cross', 'クロス': 'cross', 'plus': 'cross',
        'x': 'x', 'バツ': 'x', '斜め十字': 'x', 'xmark': 'x',
        'flower': 'flower', '花': 'flower', 'バラ': 'flower', 'rose': 'flower', 'petal': 'flower',
        'butterfly': 'butterfly', '蝶': 'butterfly', 'バタフライ': 'butterfly',
        'crescent': 'crescent', '三日月': 'crescent', '月': 'crescent', 'moon': 'crescent',
        'infinity': 'infinity', '無限': 'infinity', 'リボン': 'infinity', 'lemniscate': 'infinity', '8': 'infinity',
        'spiral': 'spiral', '渦巻き': 'spiral', '螺旋': 'spiral',
        'wave': 'wave', '波': 'wave', 'サイン波': 'wave', 'sine': 'wave',
        'arrow': 'arrow', '矢印': 'arrow',
        'line': 'line', '直線': 'line', '線': 'line',
        'arc': 'arc', '弧': 'arc', '円弧': 'arc',
        'grid': 'grid', '格子': 'grid', 'グリッド': 'grid'
    };

    const MODE_ALIASES = {
        'expand': 'expand', 'spread': 'expand', '拡大': 'expand', '放射': 'expand', 'bloom': 'expand',
        'move': 'move', 'shift': 'move', 'fly': 'move', 'launch': 'move', '平行移動': 'move', '塊移動': 'move',
        'place': 'place', 'static': 'place', 'fixed': 'place', 'stay': 'place', '配置': 'place', '設置': 'place',
        'outward': 'outward', 'burst': 'outward', '外向き': 'outward', '等速拡散': 'outward',
        'inward': 'inward', 'implode': 'inward', '収束': 'inward', '内向き': 'inward',
        'normal': 'normal', '法線': 'normal', '垂直': 'normal',
        'tangent': 'tangent', 'swirl': 'tangent', 'spin': 'tangent', '接線': 'tangent', '回転': 'tangent',
        'draw': 'draw', 'trace': 'draw', 'sequential': 'draw', '一筆書き': 'draw', '順番': 'draw', '順番描画': 'draw'
    };

    const DIR_KEYWORDS = {
        'right': 0, '右': 0,
        'down': 90, '下': 90, 'bottom': 90,
        'left': 180, '左': 180,
        'up': -90, '上': -90, 'top': -90,
        'player': 'target', 'target': 'target', 'aim': 'target', '自機': 'target', '自機狙い': 'target'
    };

    const BULLET_DIR_ALIASES = {
        'auto': 'auto', '自動': 'auto',
        'outward': 'outward', 'out': 'outward', '外向き': 'outward',
        'inward': 'inward', 'in': 'inward', '内向き': 'inward',
        'tangent': 'tangent', '接線': 'tangent',
        'normal': 'normal', '法線': 'normal',
        'shape': 'shape', 'same': 'shape', '図形向き': 'shape', '進行方向': 'move', 'move': 'move',
        'target': 'target', 'player': 'target', 'aim': 'target', '自機': 'target'
    };

    const SHAPE_NON_CUSTOM_KEYS = new Set([
        'shape', 'form', 'kind', 'figure',
        'mode', 'emitMode', 'emitmode', 'pattern', 'spawnMode', 'spawnmode',
        'count', 'way', 'size', 'scale', 'shapeRadius', 'shaperadius', 'shapeSize', 'shapesize',
        'angle', 'shapeAngle', 'shapeangle', 'rotation', 'rot', 'facing', 'dir',
        'moveAngle', 'moveangle', 'flyAngle', 'flyangle', 'velocityAngle', 'velocityangle',
        'twist', 'angleOffset', 'angleoffset', 'spinAngle', 'spinangle',
        'bulletDir', 'bulletdir', 'spriteDir', 'spritedir', 'bulletAngleMode', 'bulletanglemode',
        'sides', 'corners', 'points', 'petals', 'n', 'step', 'jump',
        'innerRatio', 'innerratio', 'inner', 'turns', 'cycles', 'arcAngle', 'arcangle', 'spread', 'distance',
        'aspect', 'scaleX', 'scalex', 'scaleY', 'scaley', 'flipX', 'flipx', 'flipY', 'flipy',
        'rows', 'cols', 'layers', 'fill', 'reverse', 'ccw', 'cw',
        'interval', 'drawInterval', 'drawinterval', 'drawStep', 'drawstep',
        'drawMode', 'drawmode', 'wait', 'follow', 'hold', 'holdFrames', 'holdframes', 'waitLaunch', 'waitlaunch', 'holdUntilDone', 'freezeUntilDone',
        'type', 'bulletType', 'image', 'bulletImage', 'speed', 'radius', 'hitRadius',
        'coordMode', 'isAbsolute', 'x', 'offsetX', 'y', 'offsetY', 'color', 'health', 'hp', 'life',
        'destroyResist', 'resist', 'growTime', 'growtime', 'keepTime', 'keeptime', 'shrinkTime', 'shrinktime', 'round',
        'laserWidth', 'laserwidth', 'width', 'laserLength', 'laserlength', 'length',
        'hitLength', 'hitlength', 'laserHitLength', 'laserhitlength',
        'laserOffset', 'laseroffset', 'forwardOffset', 'forwardoffset',
        'hitOffset', 'hitoffset', 'laserHitOffset', 'laserhitoffset', 'hitForwardOffset',
        'warningTime', 'warningtime', 'warnTime', 'activeTime', 'activetime',
        'warningWidth', 'warningwidth', 'warnWidth', 'warningImage', 'warningimage', 'warnImage',
        'originOrb', 'originorb', 'muzzleOrb',
        'transparency', 'alpha', 'opacity', 'blend', 'blendMode', 'blendmode', 'additive', 'isAdditive',
        'customVars', 'id', 'children', 'compiledFn', 'params', 'indent'
    ]);

    function stripQuotes(val) {
        let s = String(val === undefined || val === null ? '' : val).trim();
        if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")) || (s.startsWith('`') && s.endsWith('`'))) {
            return s.substring(1, s.length - 1);
        }
        return s;
    }

    function resolveKeywordOrVar(rawVal, aliasMap, vars, fallback) {
        if (rawVal === undefined || rawVal === null || rawVal === '') return fallback;
        let s = stripQuotes(rawVal);
        let low = s.toLowerCase();
        if (aliasMap[s] !== undefined) return aliasMap[s];
        if (aliasMap[low] !== undefined) return aliasMap[low];
        if (vars && Object.prototype.hasOwnProperty.call(vars, s) && vars[s] !== undefined) {
            let vStr = stripQuotes(vars[s]);
            let vLow = vStr.toLowerCase();
            if (aliasMap[vStr] !== undefined) return aliasMap[vStr];
            if (aliasMap[vLow] !== undefined) return aliasMap[vLow];
            return vLow || fallback;
        }
        return low || fallback;
    }

    function resolveBool(val, vars, defaultVal) {
        if (val === undefined || val === null || val === '') return defaultVal;
        if (typeof val === 'boolean') return val;
        let s = stripQuotes(val).toLowerCase();
        if (s === 'true' || s === '1' || s === 'yes') return true;
        if (s === 'false' || s === '0' || s === 'no') return false;
        let n = evalExpr(val, vars);
        if (typeof n === 'boolean') return n;
        if (typeof n === 'number' && Number.isFinite(n)) return n !== 0;
        return defaultVal;
    }

    function resolveAngleValue(rawVal, fallbackAngle, centerX, centerY, target, isPlayerSide, canvas, vars) {
        if (rawVal === undefined || rawVal === null || rawVal === '') return fallbackAngle;
        let s = stripQuotes(rawVal);
        let low = s.toLowerCase();
        let kw = DIR_KEYWORDS[s] !== undefined ? DIR_KEYWORDS[s] : DIR_KEYWORDS[low];
        if (kw === undefined && vars && Object.prototype.hasOwnProperty.call(vars, s) && typeof vars[s] === 'string') {
            let vs = stripQuotes(vars[s]);
            let vLow = vs.toLowerCase();
            kw = DIR_KEYWORDS[vs] !== undefined ? DIR_KEYWORDS[vs] : DIR_KEYWORDS[vLow];
        }
        if (kw === 'target') {
            let tgt = target || (typeof player !== 'undefined' ? player : { x: centerX, y: centerY + 100 });
            let dx = tgt.x - centerX;
            let dy = isPlayerSide ? (centerY - tgt.y) : (tgt.y - centerY);
            return Math.atan2(dy, dx) * 180 / Math.PI;
        }
        if (typeof kw === 'number') return kw;
        let num = Number(evalExpr(rawVal, vars));
        return Number.isFinite(num) ? num : fallbackAngle;
    }

    function normalizePolyPoints(pts, centerBox) {
        if (!pts || pts.length === 0) return pts;
        let cx = 0, cy = 0;
        if (centerBox) {
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (let i = 0; i < pts.length; i++) {
                if (pts[i][0] < minX) minX = pts[i][0];
                if (pts[i][0] > maxX) maxX = pts[i][0];
                if (pts[i][1] < minY) minY = pts[i][1];
                if (pts[i][1] > maxY) maxY = pts[i][1];
            }
            cx = (minX + maxX) * 0.5;
            cy = (minY + maxY) * 0.5;
        }
        let maxR = 0;
        for (let i = 0; i < pts.length; i++) {
            let x = pts[i][0] - cx;
            let y = pts[i][1] - cy;
            let r = Math.hypot(x, y);
            if (r > maxR) maxR = r;
        }
        if (maxR < 1e-6) maxR = 1;
        return pts.map(p => [(p[0] - cx) / maxR, (p[1] - cy) / maxR]);
    }

    function computeSignedArea(verts) {
        let a = 0;
        for (let i = 0; i < verts.length; i++) {
            let p0 = verts[i];
            let p1 = verts[(i + 1) % verts.length];
            a += p0[0] * p1[1] - p1[0] * p0[1];
        }
        return a * 0.5;
    }

    function samplePolyline(verts, count, closed, edgeOffset) {
        const out = [];
        if (!verts || verts.length === 0 || count <= 0) return out;
        if (verts.length === 1) {
            for (let i = 0; i < count; i++) {
                out.push({ x: verts[0][0], y: verts[0][1], tx: 1, ty: 0, nx: 1, ny: 0, edge: edgeOffset || 0 });
            }
            return out;
        }
        const segs = [];
        const segCount = closed ? verts.length : verts.length - 1;
        const area = closed ? computeSignedArea(verts) : 0;
        const normalSign = (closed && area < 0) ? -1 : 1;
        let totalLen = 0;
        for (let i = 0; i < segCount; i++) {
            let p0 = verts[i];
            let p1 = verts[(i + 1) % verts.length];
            let dx = p1[0] - p0[0];
            let dy = p1[1] - p0[1];
            let len = Math.hypot(dx, dy);
            if (len < 1e-8) continue;
            let tx = dx / len;
            let ty = dy / len;
            let nx = ty * normalSign;
            let ny = -tx * normalSign;
            segs.push({ x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1], len, cumStart: totalLen, tx, ty, nx, ny, edge: (edgeOffset || 0) + i });
            totalLen += len;
        }
        if (segs.length === 0 || totalLen < 1e-8) {
            out.push({ x: verts[0][0], y: verts[0][1], tx: 1, ty: 0, nx: 1, ny: 0, edge: edgeOffset || 0 });
            return out;
        }
        let sIdx = 0;
        for (let i = 0; i < count; i++) {
            let dist = closed
                ? (i / count) * totalLen
                : (count === 1 ? totalLen * 0.5 : (i / (count - 1)) * totalLen);
            while (sIdx < segs.length - 1 && dist > segs[sIdx].cumStart + segs[sIdx].len) {
                sIdx++;
            }
            let seg = segs[sIdx];
            let localT = Math.max(0, Math.min(1, (dist - seg.cumStart) / seg.len));
            let px = seg.x0 + (seg.x1 - seg.x0) * localT;
            let py = seg.y0 + (seg.y1 - seg.y0) * localT;
            let nx = seg.nx, ny = seg.ny;
            if (!closed && Math.hypot(px, py) > 1e-4) {
                if (px * nx + py * ny < 0) {
                    nx = -nx;
                    ny = -ny;
                }
            }
            out.push({ x: px, y: py, tx: seg.tx, ty: seg.ty, nx, ny, edge: seg.edge });
        }
        return out;
    }

    function sampleComponents(components, totalCount) {
        if (!components || components.length === 0 || totalCount <= 0) return [];
        const lengths = components.map(comp => {
            let v = comp.verts;
            let n = comp.closed ? v.length : v.length - 1;
            let len = 0;
            for (let i = 0; i < n; i++) {
                let a = v[i], b = v[(i + 1) % v.length];
                len += Math.hypot(b[0] - a[0], b[1] - a[1]);
            }
            return Math.max(len, 1e-6);
        });
        const sumLen = lengths.reduce((a, b) => a + b, 0);
        const raw = lengths.map(l => (l / sumLen) * totalCount);
        const counts = raw.map(r => Math.floor(r));
        let assigned = counts.reduce((a, b) => a + b, 0);
        const order = raw.map((r, i) => ({ i, rem: r - counts[i] })).sort((a, b) => b.rem - a.rem);
        for (let k = 0; k < totalCount - assigned; k++) {
            counts[order[k % order.length].i]++;
        }
        const result = [];
        let edgeOffset = 0;
        for (let i = 0; i < components.length; i++) {
            if (counts[i] > 0) {
                let pts = samplePolyline(components[i].verts, counts[i], components[i].closed, edgeOffset);
                for (let j = 0; j < pts.length; j++) result.push(pts[j]);
            }
            edgeOffset += components[i].closed ? components[i].verts.length : Math.max(1, components[i].verts.length - 1);
        }
        return result;
    }

    function buildRegularPolygon(sides, startAngleRad) {
        const verts = [];
        const n = Math.max(3, Math.round(sides));
        const base = startAngleRad || 0;
        for (let i = 0; i < n; i++) {
            let a = base + (i / n) * Math.PI * 2;
            verts.push([Math.cos(a), Math.sin(a)]);
        }
        return verts;
    }

    function generateBasePoints(shapeKey, count, opts) {
        const sides = opts.sides;
        const innerRatio = opts.innerRatio;
        const turns = opts.turns;
        const arcAngle = opts.arcAngle;
        const aspect = opts.aspect;

        switch (shapeKey) {
            case 'circle': {
                const pts = [];
                for (let i = 0; i < count; i++) {
                    let a = (i / count) * Math.PI * 2;
                    let c = Math.cos(a), s = Math.sin(a);
                    pts.push({ x: c, y: s, tx: -s, ty: c, nx: c, ny: s, edge: 0 });
                }
                return pts;
            }
            case 'ellipse': {
                const ry = Number.isFinite(aspect) && aspect > 0 ? aspect : 0.6;
                const dense = [];
                const M = 256;
                for (let i = 0; i < M; i++) {
                    let a = (i / M) * Math.PI * 2;
                    dense.push([Math.cos(a), Math.sin(a) * ry]);
                }
                return samplePolyline(dense, count, true, 0);
            }
            case 'triangle':
                return samplePolyline(buildRegularPolygon(3, 0), count, true, 0);
            case 'square': {
                const ry = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
                const d = Math.SQRT1_2;
                const verts = [[d, -d * ry], [d, d * ry], [-d, d * ry], [-d, -d * ry]];
                return samplePolyline(normalizePolyPoints(verts, false), count, true, 0);
            }
            case 'diamond': {
                const ry = Number.isFinite(aspect) && aspect > 0 ? aspect : 0.62;
                const verts = [[1, 0], [0, ry], [-1, 0], [0, -ry]];
                return samplePolyline(verts, count, true, 0);
            }
            case 'pentagon':
                return samplePolyline(buildRegularPolygon(5, 0), count, true, 0);
            case 'hexagon':
                return samplePolyline(buildRegularPolygon(6, 0), count, true, 0);
            case 'octagon':
                return samplePolyline(buildRegularPolygon(8, 0), count, true, 0);
            case 'polygon': {
                const n = Number.isFinite(sides) && sides >= 3 ? Math.min(32, Math.round(sides)) : 5;
                return samplePolyline(buildRegularPolygon(n, 0), count, true, 0);
            }
            case 'star':
            case 'star4': {
                const defaultN = (shapeKey === 'star4') ? 4 : 5;
                const n = Number.isFinite(sides) && sides >= 3 ? Math.min(24, Math.round(sides)) : defaultN;
                const defaultInner = (shapeKey === 'star4') ? 0.3 : 0.42;
                const ir = Number.isFinite(innerRatio) ? Math.max(0.08, Math.min(0.95, innerRatio)) : defaultInner;
                const verts = [];
                for (let i = 0; i < n * 2; i++) {
                    let a = (i / (n * 2)) * Math.PI * 2;
                    let r = (i % 2 === 0) ? 1.0 : ir;
                    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
                }
                return samplePolyline(verts, count, true, 0);
            }
            case 'pentagram': {
                const n = Number.isFinite(sides) && sides >= 5 ? Math.min(24, Math.round(sides)) : 5;
                let step = Number.isFinite(opts.jump) && opts.jump >= 2 ? Math.round(opts.jump) : Math.floor((n - 1) / 2);
                if (step >= n) step = 2;
                const visited = new Array(n).fill(false);
                const comps = [];
                for (let start = 0; start < n; start++) {
                    if (visited[start]) continue;
                    const cycle = [];
                    let cur = start;
                    while (!visited[cur]) {
                        visited[cur] = true;
                        let a = (cur / n) * Math.PI * 2;
                        cycle.push([Math.cos(a), Math.sin(a)]);
                        cur = (cur + step) % n;
                    }
                    if (cycle.length >= 2) comps.push({ verts: cycle, closed: true });
                }
                return sampleComponents(comps, count);
            }
            case 'hexagram': {
                const comps = [
                    { verts: buildRegularPolygon(3, 0), closed: true },
                    { verts: buildRegularPolygon(3, Math.PI / 3), closed: true }
                ];
                return sampleComponents(comps, count);
            }
            case 'heart': {
                const M = 360;
                const dense = [];
                for (let i = 0; i < M; i++) {
                    let t = (i / M) * Math.PI * 2;
                    let hx = 16 * Math.pow(Math.sin(t), 3);
                    let hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    // 90度回転で正立・下向き先端になるよう、ローカル基準は先端を +X (0度) に配置
                    dense.push([hy, -hx]);
                }
                return samplePolyline(normalizePolyPoints(dense, true), count, true, 0);
            }
            case 'cross':
            case 'x': {
                const rot = (shapeKey === 'x') ? Math.PI / 4 : 0;
                const cosR = Math.cos(rot), sinR = Math.sin(rot);
                const pts = [];
                const hasCenter = (count % 2 === 1);
                const rem = hasCenter ? count - 1 : count;
                if (hasCenter) {
                    pts.push({ x: 0, y: 0, tx: cosR, ty: sinR, nx: -sinR, ny: cosR, edge: 0 });
                }
                const arms = [
                    [cosR, sinR],
                    [-sinR, cosR],
                    [-cosR, -sinR],
                    [sinR, -cosR]
                ];
                const basePerArm = Math.floor(rem / 4);
                const extra = rem % 4;
                for (let a = 0; a < 4; a++) {
                    const nArm = basePerArm + (a < extra ? 1 : 0);
                    const ax = arms[a][0], ay = arms[a][1];
                    for (let k = 1; k <= nArm; k++) {
                        let r = hasCenter ? (k / nArm) : ((k - 0.5) / nArm);
                        pts.push({ x: ax * r, y: ay * r, tx: ax, ty: ay, nx: -ay, ny: ax, edge: a });
                    }
                }
                return pts;
            }
            case 'flower': {
                const petals = Number.isFinite(sides) && sides >= 2 ? Math.min(20, Math.round(sides)) : 5;
                const ir = Number.isFinite(innerRatio) ? Math.max(0.05, Math.min(0.9, innerRatio)) : 0.28;
                const M = 360;
                const dense = [];
                for (let i = 0; i < M; i++) {
                    let t = (i / M) * Math.PI * 2;
                    let r = ir + (1 - ir) * Math.pow(0.5 + 0.5 * Math.cos(petals * t), 0.75);
                    dense.push([Math.cos(t) * r, Math.sin(t) * r]);
                }
                return samplePolyline(dense, count, true, 0);
            }
            case 'butterfly': {
                const M = 420;
                const dense = [];
                for (let i = 0; i < M; i++) {
                    let t = (i / M) * Math.PI * 2;
                    let r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t);
                    dense.push([Math.cos(t) * r, Math.sin(t) * r]);
                }
                return samplePolyline(normalizePolyPoints(dense, true), count, true, 0);
            }
            case 'crescent': {
                const tipAngle = 122 * Math.PI / 180;
                const thickness = Number.isFinite(innerRatio) ? Math.max(0.15, Math.min(0.85, 1 - innerRatio)) : 0.58;
                const innerApexX = 1 - thickness;
                const ax = Math.cos(tipAngle), ay = Math.sin(tipAngle);
                // 内側円弧: (cx, 0) を中心とし (ax, ay) と (innerApexX, 0) を通る円
                const denom = 2 * (innerApexX - ax);
                const cx = Math.abs(denom) > 1e-5 ? (innerApexX * innerApexX - ax * ax - ay * ay) / denom : -0.4;
                const rIn = Math.abs(innerApexX - cx);
                const innerTipAng = Math.atan2(ay, ax - cx);
                const dense = [];
                const M1 = 140, M2 = 140;
                for (let i = 0; i <= M1; i++) {
                    let a = -tipAngle + (2 * tipAngle) * (i / M1);
                    dense.push([Math.cos(a), Math.sin(a)]);
                }
                for (let i = 1; i < M2; i++) {
                    let a = innerTipAng - (2 * innerTipAng) * (i / M2);
                    dense.push([cx + Math.cos(a) * rIn, Math.sin(a) * rIn]);
                }
                return samplePolyline(normalizePolyPoints(dense, false), count, true, 0);
            }
            case 'infinity': {
                const yBoost = Number.isFinite(aspect) && aspect > 0 ? aspect * 2 : 1.3;
                const M = 360;
                const dense = [];
                for (let i = 0; i < M; i++) {
                    let t = (i / M) * Math.PI * 2;
                    let s = Math.sin(t), c = Math.cos(t);
                    let denom = 1 + s * s;
                    dense.push([c / denom, (s * c / denom) * yBoost]);
                }
                return samplePolyline(normalizePolyPoints(dense, false), count, true, 0);
            }
            case 'spiral': {
                const tCount = Number.isFinite(turns) && turns > 0 ? Math.min(10, turns) : 2;
                const M = 360;
                const dense = [];
                for (let i = 0; i <= M; i++) {
                    let u = i / M;
                    let theta = u * tCount * Math.PI * 2;
                    let r = 0.12 + 0.88 * u;
                    dense.push([Math.cos(theta) * r, Math.sin(theta) * r]);
                }
                return samplePolyline(dense, count, false, 0);
            }
            case 'wave': {
                const cycles = Number.isFinite(turns) && turns > 0 ? Math.min(12, turns) : 2;
                const amp = Number.isFinite(aspect) && aspect > 0 ? aspect : 0.35;
                const M = 260;
                const dense = [];
                for (let i = 0; i <= M; i++) {
                    let u = -1 + 2 * (i / M);
                    dense.push([u, Math.sin((i / M) * cycles * Math.PI * 2) * amp]);
                }
                return samplePolyline(dense, count, false, 0);
            }
            case 'arrow': {
                const verts = [
                    [1.0, 0.0],
                    [0.12, 0.68],
                    [0.12, 0.27],
                    [-0.95, 0.27],
                    [-0.95, -0.27],
                    [0.12, -0.27],
                    [0.12, -0.68]
                ];
                return samplePolyline(normalizePolyPoints(verts, false), count, true, 0);
            }
            case 'line': {
                return samplePolyline([[-1, 0], [1, 0]], count, false, 0);
            }
            case 'arc': {
                const deg = Number.isFinite(arcAngle) && arcAngle > 0 ? Math.min(360, arcAngle) : 180;
                const half = (deg * Math.PI / 180) * 0.5;
                const pts = [];
                for (let i = 0; i < count; i++) {
                    let t = (count === 1) ? 0.5 : (i / (count - 1));
                    let a = -half + (2 * half) * t;
                    let c = Math.cos(a), s = Math.sin(a);
                    pts.push({ x: c, y: s, tx: -s, ty: c, nx: c, ny: s, edge: 0 });
                }
                return pts;
            }
            case 'grid': {
                let cols = Number.isFinite(opts.cols) && opts.cols >= 1 ? Math.round(opts.cols) : Math.ceil(Math.sqrt(count));
                let rows = Number.isFinite(opts.rows) && opts.rows >= 1 ? Math.round(opts.rows) : Math.ceil(count / cols);
                const pts = [];
                const ry = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
                const maxScale = Math.SQRT1_2;
                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        if (pts.length >= count) break;
                        let gx = (cols === 1) ? 0 : (-1 + 2 * (c / (cols - 1))) * maxScale;
                        let gy = (rows === 1) ? 0 : (-1 + 2 * (r / (rows - 1))) * maxScale * ry;
                        let len = Math.hypot(gx, gy);
                        let nx = len > 1e-5 ? gx / len : 1;
                        let ny = len > 1e-5 ? gy / len : 0;
                        pts.push({ x: gx, y: gy, tx: -ny, ty: nx, nx, ny, edge: r });
                    }
                }
                return pts;
            }
            default: {
                // 未知の図形名は正五芒星にフォールバック
                const verts = [];
                for (let i = 0; i < 10; i++) {
                    let a = (i / 10) * Math.PI * 2;
                    let r = (i % 2 === 0) ? 1.0 : 0.42;
                    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
                }
                return samplePolyline(verts, count, true, 0);
            }
        }
    }

    function generateShapePoints(shapeKey, count, opts) {
        const layers = Math.max(1, Math.min(12, Math.round(opts.layers || 1)));
        const maxTotal = 500;
        let all = [];
        if (layers === 1) {
            all = generateBasePoints(shapeKey, Math.max(1, Math.min(maxTotal, count)), opts);
        } else {
            for (let l = layers; l >= 1; l--) {
                let s = l / layers;
                let layerCount = Math.max(3, Math.round(count * s));
                if (all.length + layerCount > maxTotal) layerCount = Math.max(0, maxTotal - all.length);
                if (layerCount <= 0) break;
                let layerPts = generateBasePoints(shapeKey, layerCount, opts);
                for (let i = 0; i < layerPts.length; i++) {
                    let pt = layerPts[i];
                    all.push({ x: pt.x * s, y: pt.y * s, tx: pt.tx, ty: pt.ty, nx: pt.nx, ny: pt.ny, edge: pt.edge, layer: l - 1 });
                }
            }
        }

        // scaleX / scaleY / flipX / flipY / rotation / reverse 適用
        const sx = (opts.scaleX || 1) * (opts.flipX ? -1 : 1);
        const sy = (opts.scaleY || 1) * (opts.flipY ? -1 : 1);
        const rotRad = (opts.shapeAngle || 0) * Math.PI / 180;
        const cosR = Math.cos(rotRad), sinR = Math.sin(rotRad);
        const flipSign = (sx * sy < 0) ? -1 : 1;

        const transformed = all.map(pt => {
            let x1 = pt.x * sx, y1 = pt.y * sy;
            let rx = x1 * cosR - y1 * sinR;
            let ry = x1 * sinR + y1 * cosR;

            let tx1 = pt.tx * sx, ty1 = pt.ty * sy;
            let tLen = Math.hypot(tx1, ty1) || 1;
            let rtx = (tx1 / tLen) * cosR - (ty1 / tLen) * sinR;
            let rty = (tx1 / tLen) * sinR + (ty1 / tLen) * cosR;

            let nx1 = pt.nx * (sy === 0 ? 1 : (1 / sx)), ny1 = pt.ny * (sx === 0 ? 1 : (1 / sy));
            if (!Number.isFinite(nx1) || !Number.isFinite(ny1)) { nx1 = pt.nx; ny1 = pt.ny; }
            let nLen = Math.hypot(nx1, ny1) || 1;
            let rnx = ((nx1 / nLen) * cosR - (ny1 / nLen) * sinR) * flipSign;
            let rny = ((nx1 / nLen) * sinR + (ny1 / nLen) * cosR) * flipSign;

            if (opts.reverse) {
                rtx = -rtx;
                rty = -rty;
            }
            return { x: rx, y: ry, tx: rtx, ty: rty, nx: rnx, ny: rny, edge: pt.edge || 0, layer: pt.layer || 0 };
        });

        if (opts.reverse) {
            transformed.reverse();
        }
        return transformed;
    }

    function computeBulletKinematics(pt, idx, total, cfg) {
        const effMode = cfg.effectiveMode;
        const size = cfg.size;
        const speed = cfg.speed;
        const twistRad = (cfg.twist || 0) * Math.PI / 180;
        const cosT = Math.cos(twistRad), sinT = Math.sin(twistRad);

        const lx = pt.x * size;
        const ly = pt.y * size;
        const outLen = Math.hypot(pt.x, pt.y);
        const outX = outLen > 1e-5 ? pt.x / outLen : Math.cos(cfg.shapeAngle * Math.PI / 180);
        const outY = outLen > 1e-5 ? pt.y / outLen : Math.sin(cfg.shapeAngle * Math.PI / 180);
        const outAngleDeg = Math.atan2(outY, outX) * 180 / Math.PI;

        let lvx = 0, lvy = 0;
        let logicalAngle = outAngleDeg;
        let logicalSpeed = speed;

        if (effMode === 'expand') {
            // 形状維持の拡大展開: 速度ベクトルが正規化図形座標に比例
            let vx0 = pt.x * speed;
            let vy0 = pt.y * speed;
            lvx = vx0 * cosT - vy0 * sinT;
            lvy = vx0 * sinT + vy0 * cosT;
            logicalSpeed = Math.hypot(lvx, lvy);
            logicalAngle = logicalSpeed > 1e-5 ? (Math.atan2(lvy, lvx) * 180 / Math.PI) : (outAngleDeg + cfg.twist);
        } else if (effMode === 'move') {
            let mAng = cfg.moveAngle + cfg.twist;
            let mRad = mAng * Math.PI / 180;
            lvx = Math.cos(mRad) * speed;
            lvy = Math.sin(mRad) * speed;
            logicalAngle = mAng;
            logicalSpeed = Math.abs(speed);
            if (speed < 0) logicalAngle = mAng + 180;
        } else if (effMode === 'place') {
            lvx = 0;
            lvy = 0;
            logicalSpeed = 0;
            logicalAngle = resolvePointDir(cfg.bulletDir === 'auto' ? 'outward' : cfg.bulletDir, pt, outAngleDeg, lx, ly, cfg);
        } else if (effMode === 'outward') {
            let ang = outAngleDeg + cfg.twist;
            let rad = ang * Math.PI / 180;
            lvx = Math.cos(rad) * speed;
            lvy = Math.sin(rad) * speed;
            logicalAngle = speed < 0 ? ang + 180 : ang;
            logicalSpeed = Math.abs(speed);
        } else if (effMode === 'inward') {
            let ang = outAngleDeg + 180 + cfg.twist;
            let rad = ang * Math.PI / 180;
            lvx = Math.cos(rad) * speed;
            lvy = Math.sin(rad) * speed;
            logicalAngle = speed < 0 ? ang + 180 : ang;
            logicalSpeed = Math.abs(speed);
        } else if (effMode === 'normal') {
            let nAng = Math.atan2(pt.ny, pt.nx) * 180 / Math.PI + cfg.twist;
            let rad = nAng * Math.PI / 180;
            lvx = Math.cos(rad) * speed;
            lvy = Math.sin(rad) * speed;
            logicalAngle = speed < 0 ? nAng + 180 : nAng;
            logicalSpeed = Math.abs(speed);
        } else if (effMode === 'tangent') {
            let tAng = Math.atan2(pt.ty, pt.tx) * 180 / Math.PI + cfg.twist;
            let rad = tAng * Math.PI / 180;
            lvx = Math.cos(rad) * speed;
            lvy = Math.sin(rad) * speed;
            logicalAngle = speed < 0 ? tAng + 180 : tAng;
            logicalSpeed = Math.abs(speed);
        } else {
            let rad = (outAngleDeg + cfg.twist) * Math.PI / 180;
            lvx = Math.cos(rad) * speed;
            lvy = Math.sin(rad) * speed;
            logicalAngle = outAngleDeg + cfg.twist;
            logicalSpeed = Math.abs(speed);
        }

        let spriteAngle = logicalAngle;
        if (cfg.bulletDir && cfg.bulletDir !== 'auto') {
            spriteAngle = resolvePointDir(cfg.bulletDir, pt, outAngleDeg, lx, ly, cfg);
        }

        return {
            lx, ly, lvx, lvy,
            logicalAngle,
            logicalSpeed,
            spriteAngle,
            outAngleDeg
        };
    }

    function resolvePointDir(dirSpec, pt, outAngleDeg, lx, ly, cfg) {
        if (typeof dirSpec === 'number' && Number.isFinite(dirSpec)) return dirSpec;
        switch (dirSpec) {
            case 'outward': return outAngleDeg + (cfg.twist || 0);
            case 'inward': return outAngleDeg + 180 + (cfg.twist || 0);
            case 'tangent': return Math.atan2(pt.ty, pt.tx) * 180 / Math.PI + (cfg.twist || 0);
            case 'normal': return Math.atan2(pt.ny, pt.nx) * 180 / Math.PI + (cfg.twist || 0);
            case 'shape': return cfg.shapeAngle;
            case 'move': return cfg.moveAngle;
            case 'target': {
                let sx = cfg.centerX + lx;
                let sy = cfg.centerY + (cfg.isPlayerSide ? -ly : ly);
                let tgt = cfg.target || (typeof player !== 'undefined' ? player : { x: sx, y: sy + 100 });
                let dx = tgt.x - sx;
                let dy = cfg.isPlayerSide ? (sy - tgt.y) : (tgt.y - sy);
                return Math.atan2(dy, dx) * 180 / Math.PI;
            }
            default: {
                let num = Number(dirSpec);
                return Number.isFinite(num) ? num : outAngleDeg;
            }
        }
    }

    function spawnSingleShapeBullet(pt, idx, total, job, holdFreeze) {
        const cfg = job.cfg;
        let cx = cfg.centerX;
        let cy = cfg.centerY;
        if (job.follow) {
            if (job.b && !job.b.isDestroyed) {
                cx = job.b.x;
                cy = job.b.y;
            } else if (job.attacker) {
                cx = job.attacker.x + (job.state && job.state.variables ? (job.state.variables.x_offset || 0) : 0);
                cy = job.attacker.y + (job.state && job.state.variables ? (job.state.variables.y_offset || 0) : 0);
            }
        }
        const kin = computeBulletKinematics(pt, idx, total, { ...cfg, centerX: cx, centerY: cy });
        const spawnX = cx + kin.lx;
        const spawnY = cy + (cfg.isPlayerSide ? -kin.ly : kin.ly);
        const targetVx = kin.lvx;
        const targetVy = cfg.isPlayerSide ? -kin.lvy : kin.lvy;
        const vx = holdFreeze ? 0 : targetVx;
        const vy = holdFreeze ? 0 : targetVy;
        const initialSpeed = holdFreeze ? 0 : kin.logicalSpeed;

        const newBullet = {
            x: spawnX,
            y: spawnY,
            startX: spawnX,
            startY: spawnY,
            vx,
            vy,
            radius: cfg.bRadius,
            hitRadius: cfg.bHitRadius !== undefined ? cfg.bHitRadius : ((cfg.isTrail || cfg.isLaser) ? undefined : cfg.bRadius),
            bulletImage: cfg.bImg,
            team: job.attacker ? job.attacker.team : 'enemy',
            color: cfg.bColor,
            bulletType: cfg.bulletType,
            customDmg: 20,
            isCustom: true,
            blend: cfg.blend,
            transparency: cfg.transparency,
            update: null
        };

        if (cfg.isLaser) {
            newBullet.isStretchedLaser = true;
            newBullet.laserWidth = cfg.lWidth;
            newBullet.laserLength = cfg.lLength;
            newBullet.hitLength = cfg.lHitLength;
            newBullet.laserOffset = cfg.lOffset;
            newBullet.hitOffset = cfg.lHitOffset;
            newBullet.laserAngle = kin.spriteAngle;
            newBullet.warningTime = cfg.lWarnT;
            newBullet.growTime = cfg.lGrowT;
            newBullet.activeTime = cfg.lActT;
            newBullet.shrinkTime = cfg.lShrinkT;
            newBullet.warningWidth = cfg.lWarnW;
            newBullet.warningImage = cfg.lWarnImg;
            newBullet.originOrb = cfg.originOrb;
            newBullet.laserElapsed = 0;
            newBullet.laserWarningProgress = 0;
            newBullet.laserWidthFactor = (cfg.lWarnT > 0) ? 0 : (cfg.lGrowT > 0 ? 0 : 1);
            newBullet.isWarningLaser = (cfg.lWarnT > 0);
            newBullet.isLaser = !(cfg.lWarnT > 0);
        }
        if (cfg.isTrail) {
            newBullet.isTrail = true;
            newBullet.growTime = cfg.tGrowT;
            newBullet.keepTime = cfg.tKeepT;
            newBullet.shrinkTime = cfg.tShrinkT;
            newBullet.round = cfg.tRound;
            newBullet.trailHistory = [];
        }
        if (cfg.isLife) {
            newBullet.isLifeBullet = true;
            newBullet.health = cfg.hpVal;
            newBullet.maxHealth = cfg.hpVal;
            newBullet.flashTimer = 0;
        }
        if (cfg.destroyResist) {
            newBullet.destroyResist = true;
        }
        if (newBullet.blend === 'lighter') {
            newBullet.additive = true;
        }

        const tgt = job.target || { x: spawnX, y: spawnY + 100 };
        newBullet.threatWeight = job.computeThreat(spawnX, spawnY, vx, vy, tgt.x, tgt.y);

        newBullet.bulletState = job.initBullet(job.cScript, initialSpeed, kin.logicalAngle, job.attacker, job.target, job.cFn);
        newBullet.bulletState.id = job.state.id || null;
        newBullet.bulletState.magicCircleScript = job.state.magicCircleScript || [];
        newBullet.bulletState.bulletScript = job.cScript;
        newBullet.bulletState.isPlayerSide = cfg.isPlayerSide;
        if (typeof inheritEmitterVariablesToBullet === 'function') {
            inheritEmitterVariablesToBullet(job.state, newBullet.bulletState);
        }
        const bVars = newBullet.bulletState.variables;
        bVars.bulletType = cfg.bulletType;
        if (cfg.isTrail) {
            bVars.growTime = cfg.tGrowT;
            bVars.keepTime = cfg.tKeepT;
            bVars.shrinkTime = cfg.tShrinkT;
            bVars.round = String(cfg.tRound);
        }
        if (cfg.isLaser) {
            bVars.laserWidth = cfg.lWidth;
            bVars.laserLength = cfg.lLength;
            bVars.hitLength = cfg.lHitLength !== undefined ? cfg.lHitLength : '';
            bVars.laserOffset = cfg.lOffset;
            bVars.hitOffset = cfg.lHitOffset;
            bVars.warningTime = cfg.lWarnT;
            bVars.growTime = cfg.lGrowT;
            bVars.activeTime = cfg.lActT;
            bVars.shrinkTime = cfg.lShrinkT;
            bVars.warningWidth = cfg.lWarnW;
            bVars.warningImage = cfg.lWarnImg;
            bVars.originOrb = cfg.originOrb;
        }
        bVars.color = cfg.bColor;
        bVars.radius = cfg.bRadius;
        bVars.hitRadius = cfg.bHitRadius !== undefined ? cfg.bHitRadius : ((cfg.isTrail || cfg.isLaser) ? '' : cfg.bRadius);
        bVars.bulletImage = cfg.bImg;
        bVars.speed = initialSpeed;
        bVars.angle = kin.logicalAngle;
        bVars.spriteAngle = kin.spriteAngle;
        bVars.transparency = cfg.transparency;
        bVars.alpha = cfg.transparency;
        bVars.blend = cfg.blend;
        bVars.additive = (cfg.blend === 'lighter');
        if (cfg.isLife) {
            bVars.health = cfg.hpVal;
            bVars.maxHealth = cfg.hpVal;
            bVars.hp = cfg.hpVal;
        }
        // 図形固有のメタ変数（bulletScriptから参照可能）
        bVars.shapeIndex = idx;
        bVars.shapeCount = total;
        bVars.shapeProgress = total > 1 ? (idx / (total - 1)) : 0;
        bVars.shapeEdge = pt.edge || 0;
        bVars.shapeAngle = kin.outAngleDeg;
        bVars.shapeX = pt.x;
        bVars.shapeY = pt.y;
        const isDrawDone = !job.drawGroup || !!job.drawGroup.done;
        bVars.drawFrame = isDrawDone ? 0 : -1;
        bVars.shapeFrame = isDrawDone ? 0 : -1;
        bVars.drawSecond = isDrawDone ? 0 : -1;
        bVars.drawDone = isDrawDone ? 1 : 0;
        if (job.drawGroup) {
            newBullet._shapeDrawGroup = job.drawGroup;
        }

        if (job.evaluatedCustomVars) {
            const expandRatio = (cfg.effectiveMode === 'expand') ? Math.hypot(pt.x, pt.y) : 1;
            for (let cvKey in job.evaluatedCustomVars) {
                let cvVal = job.evaluatedCustomVars[cvKey];
                if ((cvKey === 'accel' || cvKey === 'acceleration') && cfg.effectiveMode === 'expand') {
                    let aNum = Number(cvVal);
                    if (Number.isFinite(aNum)) cvVal = aNum * expandRatio;
                }
                if (holdFreeze && (cvKey === 'accel' || cvKey === 'acceleration')) {
                    bVars[cvKey] = 0;
                    newBullet[cvKey] = 0;
                } else {
                    bVars[cvKey] = cvVal;
                    newBullet[cvKey] = cvVal;
                }
            }
        }
        newBullet.sharedEmitterState = job.state.sharedEmitterState || job.state;
        if (job.hasScript) {
            newBullet.update = (childB, childBDT) => {
                job.runBullet(childB, childBDT, job.attacker, job.target);
            };
        } else {
            newBullet.update = null;
        }
        if (typeof bullets !== 'undefined' && Array.isArray(bullets)) {
            bullets.push(newBullet);
        }
        if (holdFreeze) {
            const expandRatio = (cfg.effectiveMode === 'expand') ? Math.hypot(pt.x, pt.y) : 1;
            let heldAccel = undefined;
            let heldAcceleration = undefined;
            if (job.evaluatedCustomVars) {
                if (job.evaluatedCustomVars.accel !== undefined) {
                    let aNum = Number(job.evaluatedCustomVars.accel);
                    heldAccel = (cfg.effectiveMode === 'expand' && Number.isFinite(aNum)) ? (aNum * expandRatio) : job.evaluatedCustomVars.accel;
                }
                if (job.evaluatedCustomVars.acceleration !== undefined) {
                    let aNum = Number(job.evaluatedCustomVars.acceleration);
                    heldAcceleration = (cfg.effectiveMode === 'expand' && Number.isFinite(aNum)) ? (aNum * expandRatio) : job.evaluatedCustomVars.acceleration;
                }
            }
            if (!job.heldBullets) job.heldBullets = [];
            job.heldBullets.push({
                bullet: newBullet,
                vx: targetVx,
                vy: targetVy,
                speed: kin.logicalSpeed,
                angle: kin.logicalAngle,
                spriteAngle: kin.spriteAngle,
                accel: heldAccel,
                acceleration: heldAcceleration
            });
        }
    }

    function releaseHeldBullets(job) {
        if (!job || !job.heldBullets || job.heldBullets.length === 0) return;
        const tgt = job.target || { x: job.cfg.centerX, y: job.cfg.centerY + 100 };
        for (let i = 0; i < job.heldBullets.length; i++) {
            const item = job.heldBullets[i];
            const b = item.bullet;
            if (!b || b.isDestroyed || b._expired) continue;
            b.vx = item.vx;
            b.vy = item.vy;
            b.threatWeight = job.computeThreat(b.x, b.y, b.vx, b.vy, tgt.x, tgt.y);
            if (item.accel !== undefined) b.accel = item.accel;
            if (item.acceleration !== undefined) b.acceleration = item.acceleration;
            if (b.bulletState && b.bulletState.variables) {
                b.bulletState.variables.speed = item.speed;
                b.bulletState.variables.angle = item.angle;
                b.bulletState.variables.spriteAngle = item.spriteAngle;
                if (item.accel !== undefined) b.bulletState.variables.accel = item.accel;
                if (item.acceleration !== undefined) b.bulletState.variables.acceleration = item.acceleration;
            }
        }
        job.heldBullets.length = 0;
    }

    function tickDraws(state, frameStep) {
        if (!state || !state.shapeDraws || state.shapeDraws.length === 0) return;
        const stepF = Number.isFinite(frameStep) && frameStep > 0 ? frameStep : 1;
        let writeIdx = 0;
        for (let i = 0; i < state.shapeDraws.length; i++) {
            const job = state.shapeDraws[i];
            if (job.b && job.b.isDestroyed) {
                if (job.drawGroup) job.drawGroup.done = true;
                if (job.holdEnabled) releaseHeldBullets(job);
                continue;
            }
            if (job.cursor < job.points.length) {
                job.timer += stepF;
                while (job.cursor < job.points.length && job.timer >= job.interval - 1e-6) {
                    job.timer -= job.interval;
                    for (let s = 0; s < job.step && job.cursor < job.points.length; s++) {
                        spawnSingleShapeBullet(job.points[job.cursor], job.cursor, job.points.length, job, job.holdEnabled);
                        job.cursor++;
                    }
                }
                if (job.cursor >= job.points.length) {
                    if (job.drawGroup) job.drawGroup.done = true;
                    if (job.holdEnabled && job.holdRemaining <= 0) {
                        releaseHeldBullets(job);
                        continue;
                    }
                    if (job.holdEnabled && job.holdRemaining > 0) {
                        state.shapeDraws[writeIdx++] = job;
                    }
                } else {
                    state.shapeDraws[writeIdx++] = job;
                }
            } else if (job.holdEnabled) {
                job.holdRemaining -= stepF;
                if (job.holdRemaining <= 1e-6) {
                    releaseHeldBullets(job);
                } else {
                    state.shapeDraws[writeIdx++] = job;
                }
            }
        }
        state.shapeDraws.length = writeIdx;
    }

    function executeShapeBlock(ctx) {
        const bp = ctx.bp || {};
        const state = ctx.state;
        const vars = state.variables;
        const isPlayerSide = !!ctx.isPlayerSide;
        const canvas = ctx.canvas || { width: 768, height: 896 };

        const shapeKey = resolveKeywordOrVar(bp.shape !== undefined ? bp.shape : (bp.form !== undefined ? bp.form : (bp.kind !== undefined ? bp.kind : bp.figure)), SHAPE_ALIASES, vars, 'star');
        const mode = resolveKeywordOrVar(bp.mode !== undefined ? bp.mode : (bp.emitMode !== undefined ? bp.emitMode : (bp.pattern !== undefined ? bp.pattern : bp.spawnMode)), MODE_ALIASES, vars, 'expand');

        const bulletType = resolveKeywordOrVar(bp.bulletType || bp.type || 'normal', { 'normal': 'normal', 'trail': 'trail', 'laser': 'laser', 'life': 'life' }, vars, 'normal');
        const isTrail = (bulletType === 'trail');
        const isLaser = (bulletType === 'laser');
        const isLife = (bulletType === 'life');

        // 中心座標の計算
        const ox = Number(evalExpr(bp.offsetX !== undefined ? bp.offsetX : (bp.x !== undefined ? bp.x : '0'), vars)) || 0;
        const oy = Number(evalExpr(bp.offsetY !== undefined ? bp.offsetY : (bp.y !== undefined ? bp.y : '0'), vars)) || 0;
        const coordMode = bp.coordMode || ((bp.isAbsolute === 'true' || bp.isAbsolute === true) ? 'absolute' : 'relative');
        let centerX, centerY;
        if (coordMode === 'absolute') {
            centerX = ox;
            centerY = isPlayerSide ? (canvas.height - oy) : oy;
        } else {
            let baseX = vars.x !== undefined ? Number(vars.x) : ctx.baseAttX;
            let baseY = vars.y !== undefined ? (isPlayerSide ? canvas.height - Number(vars.y) : Number(vars.y)) : ctx.baseAttY;
            centerX = baseX + (vars.x_offset || 0) + ox;
            centerY = baseY + (vars.y_offset || 0) + (isPlayerSide ? -oy : oy);
        }

        // 図形の向き・移動方向
        const defaultAngle = (vars.angle !== undefined && Number.isFinite(Number(vars.angle))) ? Number(vars.angle) : 90;
        const rawAngle = bp.angle !== undefined ? bp.angle : (bp.shapeAngle !== undefined ? bp.shapeAngle : (bp.rotation !== undefined ? bp.rotation : (bp.rot !== undefined ? bp.rot : (bp.facing !== undefined ? bp.facing : bp.dir))));
        const shapeAngle = resolveAngleValue(rawAngle, defaultAngle, centerX, centerY, ctx.target, isPlayerSide, canvas, vars);

        const rawMoveAngle = bp.moveAngle !== undefined ? bp.moveAngle : (bp.flyAngle !== undefined ? bp.flyAngle : bp.velocityAngle);
        const moveAngle = resolveAngleValue(rawMoveAngle, shapeAngle, centerX, centerY, ctx.target, isPlayerSide, canvas, vars);

        const rawTwist = bp.twist !== undefined ? bp.twist : (bp.angleOffset !== undefined ? bp.angleOffset : bp.spinAngle);
        const twist = (rawTwist !== undefined && rawTwist !== '') ? (Number(evalExpr(rawTwist, vars)) || 0) : 0;

        // 速度とサイズ
        const rawSpeed = bp.speed;
        const defaultSpeed = (mode === 'place' || isLaser) ? 0 : 180;
        const speed = (rawSpeed !== undefined && rawSpeed !== '') ? Number(evalExpr(rawSpeed, vars)) : defaultSpeed;

        const rawSize = bp.size !== undefined ? bp.size : (bp.scale !== undefined ? bp.scale : (bp.shapeRadius !== undefined ? bp.shapeRadius : bp.shapeSize));
        const defaultSize = (mode === 'expand') ? 0 : 100;
        const size = (rawSize !== undefined && rawSize !== '') ? Number(evalExpr(rawSize, vars)) : defaultSize;

        // 弾数・詳細パラメータ
        const rawCount = bp.count !== undefined && bp.count !== '' ? bp.count : bp.way;
        const defaultCount = (shapeKey === 'star' || shapeKey === 'pentagram' || shapeKey === 'hexagram') ? 30 : ((shapeKey === 'heart' || shapeKey === 'butterfly' || shapeKey === 'flower') ? 32 : 24);
        const count = Math.max(1, Math.min(500, Math.round(rawCount !== undefined && rawCount !== '' ? Number(evalExpr(rawCount, vars)) : defaultCount) || defaultCount));

        const rawSides = bp.sides !== undefined ? bp.sides : (bp.corners !== undefined ? bp.corners : (bp.points !== undefined ? bp.points : (bp.petals !== undefined ? bp.petals : bp.n)));
        const sides = (rawSides !== undefined && rawSides !== '') ? Number(evalExpr(rawSides, vars)) : NaN;
        const rawInner = bp.innerRatio !== undefined ? bp.innerRatio : bp.inner;
        const innerRatio = (rawInner !== undefined && rawInner !== '') ? Number(evalExpr(rawInner, vars)) : NaN;
        const rawTurns = bp.turns !== undefined ? bp.turns : bp.cycles;
        const turns = (rawTurns !== undefined && rawTurns !== '') ? Number(evalExpr(rawTurns, vars)) : NaN;
        const rawArc = bp.arcAngle !== undefined ? bp.arcAngle : (bp.spread !== undefined ? bp.spread : bp.distance);
        const arcAngle = (rawArc !== undefined && rawArc !== '') ? Number(evalExpr(rawArc, vars)) : NaN;
        const rawAspect = bp.aspect;
        const aspect = (rawAspect !== undefined && rawAspect !== '') ? Number(evalExpr(rawAspect, vars)) : NaN;
        const rawScaleX = bp.scaleX;
        const scaleX = (rawScaleX !== undefined && rawScaleX !== '') ? (Number(evalExpr(rawScaleX, vars)) || 1) : 1;
        const rawScaleY = bp.scaleY;
        const scaleY = (rawScaleY !== undefined && rawScaleY !== '') ? (Number(evalExpr(rawScaleY, vars)) || 1) : 1;
        const flipX = resolveBool(bp.flipX, vars, false);
        const flipY = resolveBool(bp.flipY, vars, false);
        const reverse = resolveBool(bp.reverse !== undefined ? bp.reverse : bp.ccw, vars, false);
        const fill = resolveBool(bp.fill, vars, false);
        const rawLayers = bp.layers;
        const layers = (rawLayers !== undefined && rawLayers !== '') ? Math.max(1, Math.round(Number(evalExpr(rawLayers, vars)) || 1)) : (fill ? 3 : 1);
        const cols = (bp.cols !== undefined && bp.cols !== '') ? Number(evalExpr(bp.cols, vars)) : NaN;
        const rows = (bp.rows !== undefined && bp.rows !== '') ? Number(evalExpr(bp.rows, vars)) : NaN;
        const jump = (bp.jump !== undefined && bp.jump !== '') ? Number(evalExpr(bp.jump, vars)) : NaN;

        // 弾の向き (bulletDir / spriteDir)
        let rawBulletDir = bp.bulletDir !== undefined ? bp.bulletDir : (bp.spriteDir !== undefined ? bp.spriteDir : bp.bulletAngleMode);
        let bulletDir = 'auto';
        if (rawBulletDir !== undefined && rawBulletDir !== '') {
            let sDir = stripQuotes(rawBulletDir);
            let lowDir = sDir.toLowerCase();
            if (BULLET_DIR_ALIASES[sDir] !== undefined) bulletDir = BULLET_DIR_ALIASES[sDir];
            else if (BULLET_DIR_ALIASES[lowDir] !== undefined) bulletDir = BULLET_DIR_ALIASES[lowDir];
            else {
                let dNum = Number(evalExpr(rawBulletDir, vars));
                bulletDir = Number.isFinite(dNum) ? dNum : 'auto';
            }
        }

        // drawモード時の各弾の挙動
        let effectiveMode = mode;
        if (mode === 'draw') {
            const rawDrawMode = bp.drawMode;
            if (rawDrawMode !== undefined && rawDrawMode !== '' && stripQuotes(rawDrawMode).toLowerCase() !== 'auto') {
                effectiveMode = resolveKeywordOrVar(rawDrawMode, MODE_ALIASES, vars, 'place');
                if (effectiveMode === 'draw') effectiveMode = (speed === 0 ? 'place' : 'move');
            } else {
                effectiveMode = (speed === 0) ? 'place' : 'move';
            }
        }

        // 見た目・判定パラメータ
        const bColor = ctx.resolveColor(bp.color || '#ff3366', vars) || '#ff3366';
        const bRadius = Number(evalExpr(bp.radius || (isTrail ? '8' : '6'), vars)) || 6;
        let bHitRadius = bp.hitRadius !== undefined && bp.hitRadius !== '' ? Number(evalExpr(bp.hitRadius, vars)) : undefined;
        if (bHitRadius !== undefined && Number.isFinite(bHitRadius) && bHitRadius < 0.1) bHitRadius = 0;
        const bImg = (typeof resolveBulletImageParam === 'function')
            ? resolveBulletImageParam(bp.bulletImage || bp.image || 'none', vars)
            : (bp.bulletImage || bp.image || 'none');
        const blend = (bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true || bp.blendMode === 'lighter' || (vars && (vars.blend === 'lighter' || vars.additive === true || vars.additive === 'true'))) ? 'lighter' : 'source-over';
        const transparency = Number(evalExpr(bp.transparency !== undefined ? bp.transparency : (bp.alpha !== undefined ? bp.alpha : (bp.opacity !== undefined ? bp.opacity : '0')), vars)) || 0;
        const destroyResist = (bp.destroyResist === 'true' || bp.destroyResist === true || bp.resist === 'true' || bp.resist === true);

        // レーザー・トレイル・耐久弾
        let lWidth = 20, lLength = 1200, lHitLength = undefined, lOffset = 0, lHitOffset = 0;
        let lWarnT = 1.0, lGrowT = 0.15, lActT = 1.5, lShrinkT = 0.2, lWarnW = 4, lWarnImg = 'whitesimple', originOrb = true;
        if (isLaser) {
            let rawLW = bp.laserWidth !== undefined ? bp.laserWidth : bp.width;
            lWidth = (rawLW !== undefined && rawLW !== '') ? Number(evalExpr(rawLW, vars)) : (bp.radius ? bRadius * 2 : 20);
            if (!Number.isFinite(lWidth) || lWidth <= 0) lWidth = 20;
            let rawLL = bp.laserLength !== undefined ? bp.laserLength : bp.length;
            lLength = (rawLL !== undefined && rawLL !== '') ? Number(evalExpr(rawLL, vars)) : 1200;
            if (!Number.isFinite(lLength) || lLength < 0) lLength = 1200;
            if (bp.hitLength !== undefined && bp.hitLength !== '') {
                let hl = Number(evalExpr(bp.hitLength, vars));
                if (Number.isFinite(hl)) lHitLength = hl < 0.1 ? 0 : hl;
            }
            if (bp.laserOffset !== undefined && bp.laserOffset !== '') lOffset = Number(evalExpr(bp.laserOffset, vars)) || 0;
            if (bp.hitOffset !== undefined && bp.hitOffset !== '') lHitOffset = Number(evalExpr(bp.hitOffset, vars)) || 0;
            lWarnT = (bp.warningTime !== undefined && bp.warningTime !== '') ? Math.max(0, Number(evalExpr(bp.warningTime, vars)) || 0) : 1.0;
            lGrowT = (bp.growTime !== undefined && bp.growTime !== '') ? Math.max(0, Number(evalExpr(bp.growTime, vars)) || 0) : 0.15;
            lActT = (bp.activeTime !== undefined && bp.activeTime !== '') ? Math.max(0, Number(evalExpr(bp.activeTime, vars)) || 0) : 1.5;
            lShrinkT = (bp.shrinkTime !== undefined && bp.shrinkTime !== '') ? Math.max(0, Number(evalExpr(bp.shrinkTime, vars)) || 0) : 0.2;
            lWarnW = (bp.warningWidth !== undefined && bp.warningWidth !== '') ? Math.max(1, Number(evalExpr(bp.warningWidth, vars)) || 4) : 4;
            if (bp.warningImage !== undefined && bp.warningImage !== '') {
                lWarnImg = (typeof resolveBulletImageParam === 'function') ? resolveBulletImageParam(bp.warningImage, vars) : bp.warningImage;
            }
            originOrb = (bp.originOrb !== 'false' && bp.originOrb !== false);
        }
        const tGrowT = (bp.growTime !== undefined && bp.growTime !== '') ? Number(evalExpr(bp.growTime, vars)) : 0.2;
        const tKeepT = (bp.keepTime !== undefined && bp.keepTime !== '') ? Number(evalExpr(bp.keepTime, vars)) : 0.3;
        const tShrinkT = (bp.shrinkTime !== undefined && bp.shrinkTime !== '') ? Number(evalExpr(bp.shrinkTime, vars)) : 0.5;
        const tRound = (bp.round !== undefined) ? (bp.round === 'true' || bp.round === true) : true;
        const hpVal = isLife ? (Number(evalExpr(bp.health !== undefined ? bp.health : (bp.hp !== undefined ? bp.hp : '200'), vars)) || 200) : 200;

        // 自作変数を事前評価
        let evaluatedCustomVars = null;
        let cVarsSrc = (bp.customVars && typeof bp.customVars === 'object') ? bp.customVars : bp;
        if (cVarsSrc && typeof cVarsSrc === 'object') {
            for (let cvKey in cVarsSrc) {
                if (SHAPE_NON_CUSTOM_KEYS.has(cvKey)) continue;
                let cvRaw = cVarsSrc[cvKey];
                if (cvRaw === undefined || cvRaw === null || typeof cvRaw === 'object') continue;
                if (!evaluatedCustomVars) evaluatedCustomVars = {};
                evaluatedCustomVars[cvKey] = evalExpr(cvRaw, vars);
            }
        }

        // 子弾スクリプトの解決
        const isFromBullet = !!ctx.b;
        const defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
        const defaultFn = isFromBullet
            ? ((window.compiledDanmaku && state.id) ? (window.compiledDanmaku[state.id + '_magic'] || null) : null)
            : ((window.compiledDanmaku && state.id) ? (window.compiledDanmaku[state.id + '_bullet'] || null) : null);
        const cScript = (ctx.children && ctx.children.length > 0) ? ctx.children : defaultScript;
        const cFn = (ctx.children && ctx.children.length > 0) ? (ctx.compiledFn || null) : defaultFn;
        const hasScript = (cScript && cScript.length > 0) || !!cFn;

        const points = generateShapePoints(shapeKey, count, {
            sides, innerRatio, turns, arcAngle, aspect,
            scaleX, scaleY, flipX, flipY,
            shapeAngle, reverse, layers, cols, rows, jump
        });

        const rawHold = bp.hold !== undefined ? bp.hold : (bp.holdFrames !== undefined ? bp.holdFrames : (bp.waitLaunch !== undefined ? bp.waitLaunch : (bp.holdUntilDone !== undefined ? bp.holdUntilDone : bp.freezeUntilDone)));
        let holdEnabled = false;
        let holdRemaining = 0;
        if (rawHold !== undefined && rawHold !== null && rawHold !== '') {
            let sHold = stripQuotes(rawHold).toLowerCase();
            if (sHold === 'true' || rawHold === true || sHold === 'yes') {
                holdEnabled = true;
                holdRemaining = 0;
            } else if (sHold === 'false' || rawHold === false || sHold === 'no') {
                holdEnabled = false;
                holdRemaining = 0;
            } else {
                let hNum = Number(evalExpr(rawHold, vars));
                if (Number.isFinite(hNum) && hNum > 0) {
                    holdEnabled = true;
                    holdRemaining = hNum;
                }
            }
        }

        const drawGroup = { done: (mode !== 'draw') };

        const job = {
            points,
            cursor: 0,
            timer: 0,
            interval: Math.max(1, Number(evalExpr(bp.interval !== undefined ? bp.interval : (bp.drawInterval !== undefined ? bp.drawInterval : '1'), vars)) || 1),
            step: Math.max(1, Math.round(Number(evalExpr(bp.step !== undefined ? bp.step : (bp.drawStep !== undefined ? bp.drawStep : '1'), vars)) || 1)),
            follow: resolveBool(bp.follow, vars, false),
            holdEnabled,
            holdRemaining,
            heldBullets: [],
            drawGroup,
            state,
            b: ctx.b,
            attacker: ctx.attacker,
            target: ctx.target,
            cScript,
            cFn,
            hasScript,
            evaluatedCustomVars,
            initBullet: ctx.initBullet,
            runBullet: ctx.runBullet,
            computeThreat: ctx.computeThreat,
            cfg: {
                effectiveMode,
                size,
                speed,
                shapeAngle,
                moveAngle,
                twist,
                bulletDir,
                centerX,
                centerY,
                isPlayerSide,
                target: ctx.target,
                bulletType,
                isTrail,
                isLaser,
                isLife,
                bColor,
                bRadius,
                bHitRadius,
                bImg,
                blend,
                transparency,
                destroyResist,
                lWidth, lLength, lHitLength, lOffset, lHitOffset,
                lWarnT, lGrowT, lActT, lShrinkT, lWarnW, lWarnImg, originOrb,
                tGrowT, tKeepT, tShrinkT, tRound, hpVal
            }
        };

        if (mode === 'draw' && points.length > 0) {
            const shouldFreeze = job.holdEnabled && (job.points.length > job.step || job.holdRemaining > 0);
            // 最初の1ステップ分は即座に出し、残りを毎フレーム描画キューへ積む
            for (let s = 0; s < job.step && job.cursor < job.points.length; s++) {
                spawnSingleShapeBullet(job.points[job.cursor], job.cursor, job.points.length, job, shouldFreeze);
                job.cursor++;
            }
            if (job.cursor >= job.points.length) {
                job.drawGroup.done = true;
            }
            if (job.cursor < job.points.length || (shouldFreeze && job.holdRemaining > 0)) {
                if (!state.shapeDraws) state.shapeDraws = [];
                state.shapeDraws.push(job);
                const shouldWait = resolveBool(bp.wait, vars, false);
                if (shouldWait) {
                    const remainingTicks = Math.ceil((job.points.length - job.cursor) / job.step);
                    const totalWaitFrames = remainingTicks * job.interval + (job.holdEnabled ? job.holdRemaining : 0);
                    state.waitTimer = Math.max(1 / 60, totalWaitFrames / 60);
                    return { brokeToWait: true };
                }
            }
            return { brokeToWait: false };
        }

        // 一括発射
        for (let i = 0; i < points.length; i++) {
            spawnSingleShapeBullet(points[i], i, points.length, job);
        }
        return { brokeToWait: false };
    }

    return {
        SHAPE_ALIASES,
        MODE_ALIASES,
        DIR_KEYWORDS,
        BULLET_DIR_ALIASES,
        generateShapePoints,
        executeShapeBlock,
        tickDraws
    };
})();


function splitFuncCallArgsStr(str) {
    const s = String(str || '').trim();
    if (!s) return [];
    const args = [];
    let current = '';
    let depth = 0;
    let quote = null;
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (quote) {
            if (ch === quote && s[i - 1] !== '\\') quote = null;
            current += ch;
        } else if (ch === '"' || ch === "'" || ch === '`') {
            quote = ch;
            current += ch;
        } else if (ch === '(' || ch === '[' || ch === '{') {
            depth++;
            current += ch;
        } else if (ch === ')' || ch === ']' || ch === '}') {
            depth--;
            current += ch;
        } else if (ch === ',' && depth === 0) {
            args.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    if (current.trim() !== '') args.push(current.trim());
    return args;
}

function restoreFuncFrameParams(state, funcFrame, returnValue) {
    if (!state || !state.variables || !funcFrame) return;
    if (Array.isArray(funcFrame.savedParams)) {
        for (let i = 0; i < funcFrame.savedParams.length; i++) {
            const sp = funcFrame.savedParams[i];
            if (sp.hadProp) state.variables[sp.name] = sp.prevVal;
            else delete state.variables[sp.name];
        }
    }
    if (funcFrame.assignTo) {
        const val = returnValue !== undefined ? returnValue : (funcFrame.returnValue !== undefined ? funcFrame.returnValue : 0);
        if (typeof setScriptVariable === 'function') {
            setScriptVariable(state, funcFrame.assignTo, val, false);
        } else {
            state.variables[funcFrame.assignTo] = val;
        }
    }
}

function enterFuncCallBlock(state, block) {
    const fnName = (block.params && block.params.name) ? String(block.params.name).trim() : '';
    const fnDef = (state.functions && fnName) ? state.functions[fnName] : null;
    if (!fnDef) return true; // advancePC = true if undefined

    const paramNames = (fnDef.params && fnDef.params.args)
        ? String(fnDef.params.args).split(',').map(s => s.trim()).filter(Boolean)
        : [];
    const argExprs = (block.params && block.params.args)
        ? splitFuncCallArgsStr(block.params.args)
        : [];
    const argValues = argExprs.map(expr => (typeof evalValue === 'function') ? evalValue(expr, state.variables) : evalExpr(expr, state.variables));
    const savedParams = paramNames.map(pName => ({
        name: pName,
        hadProp: Object.prototype.hasOwnProperty.call(state.variables, pName),
        prevVal: state.variables[pName]
    }));
    for (let i = 0; i < paramNames.length; i++) {
        state.variables[paramNames[i]] = (i < argValues.length && argValues[i] !== undefined) ? argValues[i] : 0;
    }
    state.stack.push({
        type: 'func_call',
        pc: 0,
        blocks: fnDef.children || [],
        savedParams,
        assignTo: (block.params && block.params.assignTo) ? String(block.params.assignTo).trim() : '',
        returnValue: 0
    });
    return false; // advancePC = false
}

function executeFuncReturnBlock(state, block) {
    const hasVal = block.params && block.params.value !== undefined && String(block.params.value).trim() !== '';
    const retVal = hasVal
        ? ((typeof evalValue === 'function') ? evalValue(block.params.value, state.variables, block, 'value') : evalExpr(block.params.value, state.variables, block, 'value'))
        : 0;
    while (state.stack.length > 0) {
        const frame = state.stack.pop();
        if (frame.type === 'func_call') {
            restoreFuncFrameParams(state, frame, retVal);
            if (state.stack.length > 0) state.stack[state.stack.length - 1].pc++;
            else state.pc++;
            return false; // advancePC = false (caller PC already advanced)
        }
    }
    state.finished = true;
    return false;
}

function hasDirectWaitInBlocks(blocks, funcMap, visited) {
    if (!blocks) return false;
    for (let b of blocks) {
        if (!b) continue;
        if (b.type === 'wait' || b.type === 'wait_frame' || b.type === 'wf' || b.type === 'tween_var_wait') return true;
        if (b.type === 'func_call' && funcMap && b.params && b.params.name) {
            const fnName = String(b.params.name).trim();
            const fnDef = funcMap[fnName];
            const vis = visited || new Set();
            if (fnDef && !vis.has(fnName)) {
                vis.add(fnName);
                if (hasDirectWaitInBlocks(fnDef.children, funcMap, vis)) return true;
            }
        }
    }
    return false;
}

function syncAttackerFromEmitterVariables(state, attacker) {
    if (!state || !state.variables || !attacker) return;
    let isPlayerSide = state.isPlayerSide;
    let canvasHeight = window.canvas ? window.canvas.height : 896;

    const isActualUnit = (typeof player !== 'undefined' && attacker === player)
        || (typeof cpu !== 'undefined' && attacker === cpu)
        || (typeof cpu2 !== 'undefined' && attacker === cpu2);
    if (isActualUnit && typeof customOwnerPositionLocks !== 'undefined') {
        const isBoss2 = !isPlayerSide && ((state.bossOwner === 'CPU2') || (typeof cpu2 !== 'undefined' && attacker === cpu2) || (attacker && attacker.bossOwner === 'CPU2') || (attacker && attacker.bossKey === 'CPU2'));
        const ownerKey = isPlayerSide ? 'PLAYER' : (isBoss2 ? 'CPU2' : 'CPU');
        const slideLock = customOwnerPositionLocks[ownerKey];
        if (slideLock && slideLock.elapsed < slideLock.duration) {
            state.variables.ex = attacker.x;
            state.variables.ey = isPlayerSide ? (canvasHeight - attacker.y) : attacker.y;
            state.variables.exy = `${attacker.x},${state.variables.ey}`;
            state.variables.x = attacker.x;
            state.variables.y = state.variables.ey;
            return;
        }
    }

    let targetX = null;
    let targetY = null;

    if (state.variables.ex !== undefined && !isNaN(Number(state.variables.ex))) {
        targetX = Number(state.variables.ex);
    } else if (state.variables.emitter_x !== undefined && !isNaN(Number(state.variables.emitter_x))) {
        targetX = Number(state.variables.emitter_x);
    }

    if (state.variables.ey !== undefined && !isNaN(Number(state.variables.ey))) {
        targetY = Number(state.variables.ey);
    } else if (state.variables.emitter_y !== undefined && !isNaN(Number(state.variables.emitter_y))) {
        targetY = Number(state.variables.emitter_y);
    }

    if (targetX !== null) {
        attacker.x = targetX;
        state.variables.x = targetX;
    }
    if (targetY !== null) {
        attacker.y = isPlayerSide ? (canvasHeight - targetY) : targetY;
        state.variables.y = targetY;
    }

    if (targetX !== null || targetY !== null) {
        let curX = targetX !== null ? targetX : attacker.x;
        let curY = targetY !== null ? targetY : (isPlayerSide ? (canvasHeight - attacker.y) : attacker.y);
        state.variables.exy = `${curX},${curY}`;
        state.variables['exy_x'] = curX;
        state.variables['exy_y'] = curY;
        state.variables['exy.x'] = curX;
        state.variables['exy.y'] = curY;
    }
}

function stepEmitter(c, state, attacker, target, dt) {
            if (!state) return;
            
            let isPlayerSide = state.isPlayerSide;
            const _frameStep = (Math.abs(dt * 60 - 1) < 1e-6) ? 1 : (dt * 60);

            // --- tween処理（スムーズ移行）を毎フレーム先に適用 ---
            if (state.tweens && state.tweens.length > 0) {
                state.tweens = state.tweens.filter(tw => {
                    if (tw.isCoordPair) {
                        let nextX, nextY;
                        let isDone = false;
                        
                        if (tw.isStep) {
                            let curX, curY;
                            if (tw.name.includes(',')) {
                                let varNames = tw.name.split(',').map(n => n.trim());
                                curX = Number(getScriptVariable(state.variables, varNames[0])) || tw.fromX;
                                curY = Number(getScriptVariable(state.variables, varNames[1])) || tw.fromY;
                            } else {
                                curX = Number(getScriptVariable(state.variables, tw.name + '_x')) || tw.fromX;
                                curY = Number(getScriptVariable(state.variables, tw.name + '_y')) || tw.fromY;
                            }
                            
                            if (tw.isVecStep) {
                                // 新規：ベクトルベースの等速直線移動（vecstep）
                                let dx = tw.toX - curX;
                                let dy = tw.toY - curY;
                                let dist = Math.sqrt(dx * dx + dy * dy);
                                
                                if (dist <= tw.stepVal || dist === 0) {
                                    nextX = tw.toX;
                                    nextY = tw.toY;
                                    isDone = true;
                                } else {
                                    nextX = curX + (dx / dist) * tw.stepVal;
                                    nextY = curY + (dy / dist) * tw.stepVal;
                                    isDone = false;
                                }
                            } else {
                                // 復元：従来の個別軸加算（step）
                                nextX = curX + tw.stepX;
                                nextY = curY + tw.stepY;
                                
                                let xDone = false;
                                if ((tw.stepX > 0 && nextX >= tw.toX) || (tw.stepX < 0 && nextX <= tw.toX) || tw.stepX === 0) {
                                    nextX = tw.toX;
                                    xDone = true;
                                }
                                let yDone = false;
                                if ((tw.stepY > 0 && nextY >= tw.toY) || (tw.stepY < 0 && nextY <= tw.toY) || tw.stepY === 0) {
                                    nextY = tw.toY;
                                    yDone = true;
                                }
                                isDone = xDone && yDone;
                            }
                        } else {
                            tw.elapsed += (tw.mode === 'seconds') ? dt : _frameStep;
                            let t = Math.min(1, tw.elapsed / tw.total);
                            let easedT = applyEasing(t, tw.easing);
                            nextX = tw.fromX + (tw.toX - tw.fromX) * easedT;
                            nextY = tw.fromY + (tw.toY - tw.fromY) * easedT;
                            isDone = (t >= 1);
                        }
                        
                        // 変数へ書き戻し
                        if (tw.name.includes(',')) {
                            let varNames = tw.name.split(',').map(n => n.trim());
                            setScriptVariable(state, varNames[0], nextX, false);
                            setScriptVariable(state, varNames[1], nextY, false);
                        } else {
                            setScriptVariable(state, tw.name, `${nextX},${nextY}`, false);
                        }
                        return !isDone;
                    }
                    if (tw.mode === 'step') {
                        // 毎フレーム固定量加算
                        let cur = Number(getScriptVariable(state.variables, tw.name)) || 0;
                        let step = tw.stepVal;
                        let next = cur + step;
                        if ((step > 0 && next >= tw.to) || (step < 0 && next <= tw.to)) {
                            setScriptVariable(state, tw.name, tw.to, false);
                            return false; // done
                        }
                        setScriptVariable(state, tw.name, next, false);
                        return true;
                    } else if (tw.mode === 'addOverTime') {
                        tw.elapsed += (tw.timeMode === 'seconds') ? dt : _frameStep;
                        let varVal = Number(getScriptVariable(state.variables, tw.name)) || 0;
                        setScriptVariable(state, tw.name, varVal + tw.stepVal, false);
                        return tw.elapsed < tw.total;
                    } else {
                        // 時間 / フレーム制御の線形補間
                        tw.elapsed += (tw.mode === 'seconds') ? dt : _frameStep;
                        let t = Math.min(1, tw.elapsed / tw.total);
                        let easedT = applyEasing(t, tw.easing);
                        
                        if (tw.isAngleTween) {
                            if (tw.rotMode === 'direct') {
                                setScriptVariable(state, tw.name, tw.from + (tw.to - tw.from) * easedT, false);
                            } else {
                                let diff = ((tw.to - tw.from + 180) % 360 + 360) % 360 - 180;
                                let newAngle = tw.from + diff * easedT;
                                setScriptVariable(state, tw.name, ((newAngle % 360) + 360) % 360, false);
                            }
                        } else {
                            setScriptVariable(state, tw.name, tw.from + (tw.to - tw.from) * easedT, false);
                        }
                        
                        return t < 1; // done if t==1
                    }
                });
            }

            // --- 図形の一筆書き/順番描画キュー（drawモード）を毎フレーム進行 ---
            if (state.shapeDraws && state.shapeDraws.length > 0 && window.DanmakuShapes) {
                window.DanmakuShapes.tickDraws(state, _frameStep);
            }


            
            // コアの現在位置、ターゲットの現在位置、および距離情報を毎フレーム同期
            state.variables.tx = target.x;
            state.variables.ty = isPlayerSide ? (canvas.height - target.y) : target.y;

            // 環境変数 exy, txy (座標ペア) の初期定義
            if (state.variables.ex === undefined) {
                state.variables.ex = attacker.x;
            }
            if (state.variables.ey === undefined) {
                state.variables.ey = isPlayerSide ? (canvas.height - attacker.y) : attacker.y;
            }
            if (state.variables.x === undefined) {
                state.variables.x = state.variables.ex;
            }
            if (state.variables.y === undefined) {
                state.variables.y = state.variables.ey;
            }
            if (state.variables.exy === undefined) {
                state.variables.exy = `${state.variables.ex},${state.variables.ey}`;
            }

            // 現在スライド移動中かどうか判定
            const isBoss2 = !isPlayerSide && ((state.bossOwner === 'CPU2') || (typeof cpu2 !== 'undefined' && attacker === cpu2) || (attacker && attacker.bossOwner === 'CPU2') || (attacker && attacker.bossKey === 'CPU2'));
            const ownerKey = isPlayerSide ? 'PLAYER' : (isBoss2 ? 'CPU2' : 'CPU');
            if (!state.bossOwner) state.bossOwner = ownerKey;
            const slideLock = (typeof customOwnerPositionLocks !== 'undefined') ? customOwnerPositionLocks[ownerKey] : null;
            const isSliding = slideLock && slideLock.elapsed < slideLock.duration;

            if (isSliding) {
                // スライド中なら、ex / ey / exy をスライド中の現在座標にリアルタイム同期する
                state.variables.ex = attacker.x;
                state.variables.ey = isPlayerSide ? (canvas.height - attacker.y) : attacker.y;
                state.variables.exy = `${attacker.x},${state.variables.ey}`;
                state.variables.x = attacker.x;
                state.variables.y = state.variables.ey;
            } else {
                if (slideLock && slideLock.duration > 0 && !slideLock.endSynced) {
                    slideLock.endSynced = true;
                    state.variables.ex = slideLock.targetX;
                    state.variables.ey = isPlayerSide ? (canvas.height - slideLock.targetY) : slideLock.targetY;
                    state.variables.exy = `${slideLock.targetX},${state.variables.ey}`;
                    state.variables.x = slideLock.targetX;
                    state.variables.y = state.variables.ey;
                }
                syncAttackerFromEmitterVariables(state, attacker);
            }
            state.variables.txy = `${state.variables.tx},${state.variables.ty}`;
            state.variables['txy_x'] = state.variables.tx;
            state.variables['txy_y'] = state.variables.ty;
            state.variables['txy.x'] = state.variables.tx;
            state.variables['txy.y'] = state.variables.ty;
            // プレイヤーの絶対座標（常にプレイヤー側、Y軸は画面下が0の論理座標）
            state.variables.player_x = player.x;
            state.variables.player_y = canvas.height - player.y;
            const _curShipName = (typeof getPlayerShipType === 'function')
                ? getPlayerShipType()
                : ((typeof player !== 'undefined' && player && player.shipType) ? player.shipType : (window.selectedShipType || 'normal'));
            const _curShotType = (typeof getPlayerShotTypeId === 'function')
                ? getPlayerShotTypeId(_curShipName)
                : 1;
            state.variables.shottype = _curShotType;
            state.variables.shotType = _curShotType;
            state.variables.shipType = _curShipName;
            state.variables.shottypeName = _curShipName;
            const selfBossUnit = isBoss2 ? (typeof cpu2 !== 'undefined' ? cpu2 : null) : (typeof cpu !== 'undefined' ? cpu : null);
            const partnerBossUnit = isBoss2 ? (typeof cpu !== 'undefined' ? cpu : null) : (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active ? cpu2 : null);
            state.variables.enemyHp = selfBossUnit ? selfBossUnit.hp : 0;
            state.variables.enemyMaxHp = selfBossUnit ? selfBossUnit.maxHp : 0;
            state.variables.boss1Hp = (typeof cpu !== 'undefined' && cpu) ? cpu.hp : 0;
            state.variables.boss1MaxHp = (typeof cpu !== 'undefined' && cpu) ? cpu.maxHp : 0;
            state.variables.boss2Hp = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.hp : 0;
            state.variables.boss2MaxHp = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.maxHp : 0;
            state.variables.partnerHp = partnerBossUnit ? partnerBossUnit.hp : 0;
            state.variables.partnerAlive = state.variables.partnerHp > 0 ? 1 : 0;
            const _b1x = (typeof cpu !== 'undefined' && cpu) ? cpu.x : 0;
            const _b1y = (typeof cpu !== 'undefined' && cpu) ? (isPlayerSide ? (canvas.height - cpu.y) : cpu.y) : 0;
            const _hasB2 = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active);
            const _b2x = _hasB2 ? cpu2.x : _b1x;
            const _b2y = _hasB2 ? (isPlayerSide ? (canvas.height - cpu2.y) : cpu2.y) : _b1y;
            state.variables.ex1 = _b1x;
            state.variables.ey1 = _b1y;
            state.variables.boss1_x = _b1x;
            state.variables.boss1_y = _b1y;
            state.variables.exy1 = `${_b1x},${_b1y}`;
            state.variables.ex2 = _b2x;
            state.variables.ey2 = _b2y;
            state.variables.boss2_x = _b2x;
            state.variables.boss2_y = _b2y;
            state.variables.exy2 = `${_b2x},${_b2y}`;
            state.variables.partner_x = isBoss2 ? _b1x : _b2x;
            state.variables.partner_y = isBoss2 ? _b1y : _b2y;
            state.variables.partner_xy = `${state.variables.partner_x},${state.variables.partner_y}`;
            if (!state.isParallelThread) {
                state.variables.second = (Number(state.variables.second) || 0) + dt;
                state.variables.frame = (Number(state.variables.frame) || 0) + _frameStep;
                state.variables.cardSecond = state.variables.second;
                state.variables.cardFrame = state.variables.frame;
            }
            
            let dx = target.x - attacker.x;
            let dy = isPlayerSide ? (attacker.y - target.y) : (target.y - attacker.y);
            state.variables.dist = Math.sqrt(dx * dx + dy * dy);

            if (state.parallelThreads) {
                let allFinished = true;
                for (let thread of state.parallelThreads) {
                    syncParallelThreadState(state, thread);
                    stepEmitter(c, thread, attacker, target, dt);
                    if (!thread.finished || (thread.shapeDraws && thread.shapeDraws.length > 0)) allFinished = false;
                }
                state.finished = allFinished;
                return;
            }

            // AOTコンパイルされたジェネレータがある場合は、ASTインタプリタをバイパスしてそちらを実行
            if (state.compiledFn && typeof state.compiledFn === 'function') {
                if (window.DanmakuCompilerRuntime) window.DanmakuCompilerRuntime.currentDt = dt;
                state.dt = dt;
                if (!state.compiledGenerator) {
                    window.DanmakuCompilerRuntime._initBulletState = initBulletState;
                    window.DanmakuCompilerRuntime._runCustomBulletScript = runCustomBulletScript;
                    window.DanmakuCompilerRuntime._computeBulletThreatWeight = computeBulletThreatWeight;
                    state.compiledGenerator = state.compiledFn(state, null, attacker, target, window.DanmakuCompilerRuntime);
                }
                if (state.waitTimer > 0) {
                    if (dt >= state.waitTimer - 0.0001) {
                        state.waitTimer = 0;
                    } else {
                        state.waitTimer -= dt;
                        syncAttackerFromEmitterVariables(state, attacker);
                        return;
                    }
                }
                if (state.waitingTweenName) {
                    if (state.tweens && state.tweens.some(t => t.name === state.waitingTweenName)) {
                        syncAttackerFromEmitterVariables(state, attacker);
                        return;
                    }
                    state.waitingTweenName = null;
                }
                
                let safetyCounter = 0;
                while (!state.finished && safetyCounter < 1000) {
                    safetyCounter++;
                    const result = state.compiledGenerator.next();
                    syncAttackerFromEmitterVariables(state, attacker);
                    if (result.done) { 
                        state.finished = true;
                        break;
                    }
                    if (state.waitTimer > 0 || state.waitingTweenName) {
                        break;
                    }
                }
                syncAttackerFromEmitterVariables(state, attacker);
                return;
            }

            // インラインのparallel{}ブロックのスレッドを毎フレーム実行
            if (state.inlineThreads && state.inlineThreads.length > 0) {
                for (const group of state.inlineThreads) {
                    if (group.done) continue;
                    let allDone = true;
                    for (const thread of group.threads) {
                        if (thread.finished) continue;
                        thread.variables = state.variables;
                        thread.isPlayerSide = state.isPlayerSide;
                        thread.constVars = state.constVars;
                        thread.lifetimeOnce = state.lifetimeOnce;
                        thread.speedScaleApplied = state.speedScaleApplied;
                        thread.functions = state.functions;
                        stepEmitter(c, thread, attacker, target, dt);
                        if (!thread.finished) allDone = false;
                    }
                    if (allDone) group.done = true;
                }
                state.inlineThreads = state.inlineThreads.filter(g => !g.done);
            }
            
            if (state.finished) return;
            
            if (state.waitTimer > 0) {
                if (dt >= state.waitTimer - 0.0001) {
                    state.waitTimer = 0;
                } else {
                    state.waitTimer -= dt;
                    return;
                }
            }
            if (state.waitingTweenName) {
                if (state.tweens && state.tweens.some(t => t.name === state.waitingTweenName)) {
                    return;
                }
                state.waitingTweenName = null;
            }
            
            let safetyCounter = 0;
            let brokeToWait = false;
            while (safetyCounter < 1000 && !brokeToWait && !state.finished) {
                safetyCounter++;
                
                let currentBlocks = state.stack.length > 0 ? state.stack[state.stack.length - 1].blocks : state.blocks;
                let currentPC = state.stack.length > 0 ? state.stack[state.stack.length - 1].pc : state.pc;
                
                if (currentPC >= currentBlocks.length) {
                    if (state.stack.length > 0) {
                        let loopState = state.stack[state.stack.length - 1];
                        if (loopState.forever) {
                            loopState.pc = 0;
                            if (!hasDirectWaitInBlocks(loopState.blocks, state.functions)) {
                                state.waitTimer = Math.max(state.waitTimer || 0, dt || (1/60));
                                break;
                            }
                            continue;
                        } else if (loopState.type === 'while') {
                            if (evalCondition(loopState.cond || 'false', state.variables)) {
                                loopState.pc = 0;
                                if (!hasDirectWaitInBlocks(loopState.blocks, state.functions)) {
                                    state.waitTimer = Math.max(state.waitTimer || 0, dt || (1/60));
                                    break;
                                }
                                continue;
                            }
                            state.stack.pop();
                            if (state.stack.length > 0) {
                                state.stack[state.stack.length - 1].pc++;
                            } else {
                                state.pc++;
                            }
                            continue;
                        } else if (loopState.type === 'func_call') {
                            state.stack.pop();
                            restoreFuncFrameParams(state, loopState);
                            if (state.stack.length > 0) {
                                state.stack[state.stack.length - 1].pc++;
                            } else {
                                state.pc++;
                            }
                            continue;
                        } else {
                            loopState.iterationsLeft--;
                            if (loopState.iterationsLeft > 0) {
                                if (loopState.indexVar) {
                                    loopState.index++;
                                    state.variables[loopState.indexVar] = loopState.index;
                                }
                                loopState.pc = 0;
                                continue;
                            } else {
                                state.stack.pop();
                                if (state.stack.length > 0) {
                                    state.stack[state.stack.length - 1].pc++;
                                } else {
                                    state.pc++;
                                }
                                continue;
                            }
                        }
                    } else {
                        state.finished = true;
                        break;
                    }
                }
                
                let block = currentBlocks[currentPC];
                if (!block) {
                    state.finished = true;
                    break;
                }
                
                let advancePC = true;
                
                switch (block.type) {
                    case 'play_sound': {
                        let name = block.params.soundName || 'shot';
                        if (typeof playSound === 'function') {
                            playSound(name, true);
                        }
                        break;
                    }
                    case 'wait': {
                        let dur = evalExpr(block.params.duration, state.variables, block, 'duration');
                        state.waitTimer = Math.max(1 / 60, dur);
                        brokeToWait = true;
                        break;
                    }
                    case 'wait_frame':
                    case 'wf': {
                        let framesVal = evalExpr(block.params.frames !== undefined ? block.params.frames : (block.params.duration !== undefined ? block.params.duration : '1'), state.variables, block, 'frames');
                        let fNum = Math.max(1, Number(framesVal) || 1);
                        state.waitTimer = fNum / 60;
                        brokeToWait = true;
                        break;
                    }
                    case 'repeat': {
                        let count = Math.round(evalExpr(block.params.count, state.variables, block, 'count'));
                        let loopCount = Math.max(1, count);
                        if (block.params.indexVar) state.variables[block.params.indexVar] = 0;
                        state.stack.push({
                            type: 'repeat',
                            pc: 0,
                            iterationsLeft: loopCount,
                            totalIterations: loopCount,
                            index: 0,
                            indexVar: block.params.indexVar || null,
                            forever: false,
                            blocks: block.children || []
                        });
                        advancePC = false;
                        break;
                    }
                    case 'forever': {
                        state.stack.push({
                            type: 'forever',
                            pc: 0,
                            iterationsLeft: 999999,
                            forever: true,
                            blocks: block.children || []
                        });
                        advancePC = false;
                        break;
                    }
                    case 'while': {
                        let condStr = block.params.cond || 'false';
                        if (evalCondition(condStr, state.variables, block, 'cond') && block.children && block.children.length > 0) {
                            state.stack.push({
                                type: 'while',
                                pc: 0,
                                iterationsLeft: 999999,
                                forever: false,
                                cond: condStr,
                                blocks: block.children || []
                            });
                            advancePC = false;
                        }
                        break;
                    }
                    case 'if': {
                        let condStr = block.params.cond || 'x < 10';
                        let isTrue = evalCondition(condStr, state.variables, block, 'cond');
                        if (isTrue && block.children && block.children.length > 0) {
                            state.stack.push({
                                type: 'if',
                                pc: 0,
                                iterationsLeft: 1,
                                forever: false,
                                blocks: block.children
                            });
                            advancePC = false;
                        }
                        break;
                    }
                    case 'once': {
                        advancePC = executeOnceBlock(block, state);
                        break;
                    }
                    case 'func_def': {
                        if (block.params && block.params.name) {
                            state.functions = state.functions || {};
                            state.functions[String(block.params.name).trim()] = block;
                        }
                        break;
                    }
                    case 'func_call': {
                        advancePC = enterFuncCallBlock(state, block);
                        break;
                    }
                    case 'func_return': {
                        advancePC = executeFuncReturnBlock(state, block);
                        break;
                    }

                    case 'shared_var': {
                        let varName = block.params.name;
                        let val = evalValue(block.params.value, state.variables);
                        setScriptVariable(state, varName, val, !!block.params.isConst, true);
                        syncAttackerFromEmitterVariables(state, attacker);
                        break;
                    }
                    case 'const_var':
                    case 'set_var': {
                        let varName = block.params.name;
                        let val = evalValue(block.params.value, state.variables);
                        setScriptVariable(state, varName, val, block.type === 'const_var');
                        syncAttackerFromEmitterVariables(state, attacker);
                        break;
                    }
                    case 'change_var': {
                        let varName = block.params.name;
                        let val = evalExpr(block.params.value, state.variables);
                        let delta = block.params.op === '-' ? -val : val;
                        if (!isScriptVarConst(state, varName)) {
                            let curVal = Number(getScriptVariable(state.variables, varName)) || 0;
                            let newVal = curVal + delta;
                            setScriptVariable(state, varName, newVal, false);
                        }
                        syncAttackerFromEmitterVariables(state, attacker);
                        break;
                    }
                    case 'floor_var': {
                        let varName = block.params.name || block.params.var || 'speed';
                        if (!isScriptVarConst(state, varName)) {
                            let curVal = Number(getScriptVariable(state.variables, varName)) || 0;
                            setScriptVariable(state, varName, Math.floor(curVal), false);
                        }
                        syncAttackerFromEmitterVariables(state, attacker);
                        break;
                    }
                                        case 'blend_set': {
                        let mode = block.params.blend || 'lighter';
                        state.variables.blend = mode;
                        state.variables.additive = (mode === 'lighter');
                        if (typeof b !== 'undefined' && b) {
                            b.blend = mode;
                            b.additive = (mode === 'lighter');
                        }
                        break;
                    }
                    case 'bullet_image_set': {
                        let img = block.params.bulletImage || block.params.value || 'none';
                        if (typeof resolveBulletImageParam === 'function') {
                            img = resolveBulletImageParam(img, state.variables);
                        } else {
                            img = String(img).trim().replace(/^['"]|['"]$/g, '');
                            if (state.variables && state.variables[img] !== undefined) img = state.variables[img];
                        }
                        img = String(img).trim().replace(/^['"]|['"]$/g, '');
                        state.variables.bulletImage = img;
                        state.variables.image = img;
                        break;
                    }
                    case 'aim_from_enemy': {
                        let ox = (state && state.variables && state.variables.x_offset) ? (Number(state.variables.x_offset) || 0) : 0;
                        let oy = (state && state.variables && state.variables.y_offset) ? (Number(state.variables.y_offset) || 0) : 0;
                        let enemyX = ((attacker && attacker['x'] !== undefined) ? attacker['x'] : ((typeof cpu !== 'undefined' && cpu) ? cpu['x'] : (Number(state.variables.ex) || 0))) + ox;
                        let enemyY = ((attacker && attacker['y'] !== undefined) ? attacker['y'] : ((typeof cpu !== 'undefined' && cpu) ? cpu['y'] : (Number(state.variables.ey) || 0))) + oy;
                        let targetObj = target || (typeof player !== 'undefined' ? player : { x: 0, y: 0 });
                        let targetX = targetObj.x;
                        let targetY = targetObj.y;
                        let dx = targetX - enemyX;
                        let dy = isPlayerSide ? (enemyY - targetY) : (targetY - enemyY);
                        state.variables.angle = Math.atan2(dy, dx) * 180 / Math.PI;
                        break;
                    }
                    case 'aim_at_target': {
                        let dx = target.x - (attacker.x + (state.variables.x_offset || 0));
                        let dy = target.y - (attacker.y + (state.variables.y_offset || 0));
                        if (isPlayerSide) {
                            let targetVirtualY = canvas.height - target.y;
                            let spawnVirtualY = (canvas.height - attacker.y) + (state.variables.y_offset || 0);
                            dy = targetVirtualY - spawnVirtualY;
                        }
                        state.variables.angle = Math.atan2(dy, dx) * 180 / Math.PI;
                        break;
                    }
                    case 'aim_at_coord': {
                        let txRaw = evalExpr(block.params.targetX || '0', state.variables);
                        let tyRaw = evalExpr(block.params.targetY || '0', state.variables);
                        let txAbs = Number(txRaw) || 0;
                        let tyAbs = isPlayerSide ? (canvas.height - (Number(tyRaw) || 0)) : (Number(tyRaw) || 0);

                        let curX, curY;
                        if (typeof b !== 'undefined' && b) {
                            curX = state.variables.x !== undefined ? state.variables.x : b.x;
                            curY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : b.y;
                        } else {
                            let baseX = state.variables.x !== undefined ? state.variables.x : attacker.x;
                            let baseY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : attacker.y;
                            curX = baseX + (state.variables.x_offset || 0);
                            curY = baseY + (state.variables.y_offset || 0);
                        }

                        let dxC = txAbs - curX;
                        let dyC = isPlayerSide ? (curY - tyAbs) : (tyAbs - curY);
                        state.variables.angle = Math.atan2(dyC, dxC) * 180 / Math.PI;
                        break;
                    }
                    case 'move_owner': {
                        const owner = attacker === player ? 'PLAYER' : ((state.bossOwner === 'CPU2' || (typeof cpu2 !== 'undefined' && attacker === cpu2) || (attacker && attacker.bossOwner === 'CPU2')) ? 'CPU2' : 'CPU');
                        const preset = resolveTextParam(block.params.preset || 'center', state.variables);
                        const duration = evalExpr(block.params.duration || '0', state.variables);
                        setCustomOwnerPosition(owner, preset, duration);
                        applyCustomOwnerPositionLock(owner, 0);
                        
                        // 即時移動時は移動先座標を ex, ey, exy に即座に反映させる（スライド時は完了時に同期）
                        if ((Number(duration) || 0) <= 0 && typeof getCustomOwnerPosition !== 'undefined') {
                            const targetPos = getCustomOwnerPosition(owner, preset);
                            if (targetPos) {
                                state.variables.ex = targetPos.x;
                                state.variables.ey = isPlayerSide ? (canvas.height - targetPos.y) : targetPos.y;
                                state.variables.exy = `${targetPos.x},${state.variables.ey}`;
                                state.variables.x = targetPos.x;
                                state.variables.y = state.variables.ey;
                            }
                        }
                        break;
                    }
                    case 'moving': {
                        const owner = attacker === player ? 'PLAYER' : ((state.bossOwner === 'CPU2' || (typeof cpu2 !== 'undefined' && attacker === cpu2) || (attacker && attacker.bossOwner === 'CPU2')) ? 'CPU2' : 'CPU');
                        const rawX = Number(evalExpr(block.params.x !== undefined ? block.params.x : '384', state.variables, block, 'x'));
                        const rawY = Number(evalExpr(block.params.y !== undefined ? block.params.y : '180', state.variables, block, 'y'));
                        const framesVal = Number(evalExpr(block.params.frames !== undefined ? block.params.frames : '60', state.variables, block, 'frames'));
                        const randXVal = Number(evalExpr(block.params.randX !== undefined ? block.params.randX : '0', state.variables, block, 'randX'));
                        const randYVal = Number(evalExpr(block.params.randY !== undefined ? block.params.randY : '0', state.variables, block, 'randY'));

                        const baseX = isNaN(rawX) ? (PLAY_WIDTH / 2) : rawX;
                        const baseY = isNaN(rawY) ? (canvas.height * 0.2) : rawY;
                        const rx = isNaN(randXVal) ? 0 : Math.abs(randXVal);
                        const ry = isNaN(randYVal) ? 0 : Math.abs(randYVal);
                        const framesNum = isNaN(framesVal) ? 60 : Math.max(0, framesVal);
                        const duration = framesNum <= 0 ? 0 : (framesNum / 60);

                        const finalX = baseX + (rx > 0 ? (Math.random() * 2 - 1) * rx : 0);
                        const logicalY = baseY + (ry > 0 ? (Math.random() * 2 - 1) * ry : 0);
                        const finalY = isPlayerSide ? (canvas.height - logicalY) : logicalY;
                        const preset = `${finalX},${finalY}`;

                        setCustomOwnerPosition(owner, preset, duration);
                        applyCustomOwnerPositionLock(owner, 0);

                        if (duration <= 0 && typeof getCustomOwnerPosition !== 'undefined') {
                            const targetPos = getCustomOwnerPosition(owner, preset);
                            if (targetPos) {
                                state.variables.ex = targetPos.x;
                                state.variables.ey = isPlayerSide ? (canvas.height - targetPos.y) : targetPos.y;
                                state.variables.exy = `${targetPos.x},${state.variables.ey}`;
                                state.variables.x = targetPos.x;
                                state.variables.y = state.variables.ey;
                            }
                        }
                        break;
                    }
                    case 'bullet': {
                        let bp = (typeof p !== 'undefined' ? (p.params || p) : (block.params || block));
                        let type = bp.bulletType || 'normal';
                        let isTrail = (type === 'trail');
                        let isLaser = (type === 'laser');
                        let isLife = (type === 'life');
                        let speed = evalExpr(bp.speed !== undefined ? bp.speed : (isLaser ? '0' : '200'), state.variables);
                        let centerAngle = evalExpr(bp.angle !== undefined ? bp.angle : (state.variables.angle !== undefined ? state.variables.angle : '0'), state.variables);
                        let bColor = resolveColorParam(bp.color || '#ff3333', state.variables);
                        
                        let ox = evalExpr(bp.offsetX !== undefined ? bp.offsetX : (bp.x !== undefined ? bp.x : '0'), state.variables);
                        let oy = evalExpr(bp.offsetY !== undefined ? bp.offsetY : (bp.y !== undefined ? bp.y : '0'), state.variables);

                        let coordMode = bp.coordMode || ((bp.isAbsolute === 'true' || bp.isAbsolute === true) ? 'absolute' : 'relative');
                        let spawnX, spawnY;
                        if (coordMode === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            let baseX = state.variables.x !== undefined ? state.variables.x : attacker.x;
                            let baseY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : attacker.y;
                            spawnX = baseX + (state.variables.x_offset || 0) + ox;
                            spawnY = baseY + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        
                        let bRadius = evalExpr(bp.radius || (isTrail ? '8' : '6'), state.variables);
                        let bHitRadius = bp.hitRadius ? evalExpr(bp.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(bp.bulletImage || bp.image || 'none', state.variables) : (bp.bulletImage || bp.image || 'none'));

                        let lWidth = 20, lLength = 1200, lHitLength = undefined, lOffset = 0, lHitOffset = 0, lWarnT = 1.0, lGrowT = 0.15, lActT = 1.5, lShrinkT = 0.2, lWarnW = 4, lWarnImg = 'whitesimple';
                        if (isLaser) {
                            let rawLW = bp.laserWidth !== undefined ? bp.laserWidth : (bp.laserwidth !== undefined ? bp.laserwidth : bp.width);
                            if (rawLW !== undefined && rawLW !== '') {
                                lWidth = Number(evalExpr(rawLW, state.variables));
                            } else if (bp.radius !== undefined && bp.radius !== '') {
                                lWidth = Number(bRadius) * 2;
                            }
                            if (!Number.isFinite(lWidth) || lWidth <= 0) lWidth = 20;

                            let rawLL = bp.laserLength !== undefined ? bp.laserLength : (bp.laserlength !== undefined ? bp.laserlength : bp.length);
                            lLength = (rawLL !== undefined && rawLL !== '') ? Number(evalExpr(rawLL, state.variables)) : 1200;
                            if (!Number.isFinite(lLength) || lLength < 0) lLength = 1200;

                            let rawHL = bp.hitLength !== undefined ? bp.hitLength : (bp.hitlength !== undefined ? bp.hitlength : (bp.laserHitLength !== undefined ? bp.laserHitLength : bp.laserhitlength));
                            if (rawHL !== undefined && rawHL !== '') {
                                let hlNum = Number(evalExpr(rawHL, state.variables));
                                if (Number.isFinite(hlNum)) lHitLength = hlNum < 0.1 ? 0 : hlNum;
                            }

                            let rawLO = bp.laserOffset !== undefined ? bp.laserOffset : (bp.laseroffset !== undefined ? bp.laseroffset : (bp.forwardOffset !== undefined ? bp.forwardOffset : bp.forwardoffset));
                            if (rawLO !== undefined && rawLO !== '') {
                                let loNum = Number(evalExpr(rawLO, state.variables));
                                if (Number.isFinite(loNum)) lOffset = loNum;
                            }

                            let rawHO = bp.hitOffset !== undefined ? bp.hitOffset : (bp.hitoffset !== undefined ? bp.hitoffset : (bp.laserHitOffset !== undefined ? bp.laserHitOffset : (bp.laserhitoffset !== undefined ? bp.laserhitoffset : bp.hitForwardOffset)));
                            if (rawHO !== undefined && rawHO !== '') {
                                let hoNum = Number(evalExpr(rawHO, state.variables));
                                if (Number.isFinite(hoNum)) lHitOffset = hoNum;
                            }

                            let rawWT = bp.warningTime !== undefined ? bp.warningTime : (bp.warningtime !== undefined ? bp.warningtime : bp.warnTime);
                            lWarnT = (rawWT !== undefined && rawWT !== '') ? Number(evalExpr(rawWT, state.variables)) : 1.0;
                            if (!Number.isFinite(lWarnT) || lWarnT < 0) lWarnT = 0;

                            let rawGT = bp.growTime !== undefined ? bp.growTime : bp.growtime;
                            lGrowT = (rawGT !== undefined && rawGT !== '') ? Number(evalExpr(rawGT, state.variables)) : 0.15;
                            if (!Number.isFinite(lGrowT) || lGrowT < 0) lGrowT = 0;

                            let rawAT = bp.activeTime !== undefined ? bp.activeTime : (bp.activetime !== undefined ? bp.activetime : bp.keepTime);
                            lActT = (rawAT !== undefined && rawAT !== '') ? Number(evalExpr(rawAT, state.variables)) : 1.5;
                            if (!Number.isFinite(lActT) || lActT < 0) lActT = 0;

                            let rawST = bp.shrinkTime !== undefined ? bp.shrinkTime : bp.shrinktime;
                            lShrinkT = (rawST !== undefined && rawST !== '') ? Number(evalExpr(rawST, state.variables)) : 0.2;
                            if (!Number.isFinite(lShrinkT) || lShrinkT < 0) lShrinkT = 0;

                            let rawWW = bp.warningWidth !== undefined ? bp.warningWidth : (bp.warningwidth !== undefined ? bp.warningwidth : bp.warnWidth);
                            lWarnW = (rawWW !== undefined && rawWW !== '') ? Number(evalExpr(rawWW, state.variables)) : 4;
                            if (!Number.isFinite(lWarnW) || lWarnW <= 0) lWarnW = 4;

                            let rawWI = bp.warningImage !== undefined ? bp.warningImage : (bp.warningimage !== undefined ? bp.warningimage : bp.warnImage);
                            if (rawWI !== undefined && rawWI !== '') {
                                lWarnImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(rawWI, state.variables) : rawWI);
                            } else {
                                lWarnImg = 'whitesimple';
                            }
                        }

                        let countVal = 1;
                        if (bp.way !== undefined && bp.way !== '') {
                            countVal = Math.max(1, parseInt(evalExpr(bp.way, state.variables)) || 1);
                        } else if (bp.count !== undefined && bp.count !== '') {
                            countVal = Math.max(1, parseInt(evalExpr(bp.count, state.variables)) || 1);
                        }

                        let hasDistance = (bp.distance !== undefined && bp.distance !== '') || (bp.spread !== undefined && bp.spread !== '');
                        let spreadVal = hasDistance ? Number(evalExpr(bp.distance !== undefined ? bp.distance : bp.spread, state.variables)) : null;
                        let dType = String(bp.distanceType !== undefined ? bp.distanceType : (bp.distancetype !== undefined ? bp.distancetype : (bp.distance_type !== undefined ? bp.distance_type : 'total'))).toLowerCase();

                        for (let k = 0; k < countVal; k++) {
                            let curAngle = centerAngle;
                            if (countVal > 1) {
                                if (spreadVal === null || isNaN(spreadVal)) {
                                    // 全方位 (Ring): 360度等間隔
                                    curAngle = centerAngle + (360 / countVal) * k;
                                } else if (dType === 'step' || dType === 'each' || dType === 'interval' || dType === 'between') {
                                    // 弾同士の間隔 (step): spreadVal度刻み
                                    curAngle = centerAngle + (k - (countVal - 1) / 2) * spreadVal;
                                } else {
                                    // 全体の間隔 (total / spread): spreadVal度幅に扇状
                                    curAngle = (countVal === 1) ? centerAngle : (centerAngle - spreadVal / 2 + (spreadVal / (countVal - 1)) * k);
                                }
                            }

                            let angleRad = curAngle * Math.PI / 180;
                            if (isPlayerSide) {
                                angleRad = -angleRad;
                            }

                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX,
                                startY: spawnY,
                                vx: Math.cos(angleRad) * speed,
                                vy: Math.sin(angleRad) * speed,
                                radius: bRadius,
                                hitRadius: bHitRadius !== undefined ? bHitRadius : ((isTrail || isLaser) ? undefined : bRadius),
                                bulletImage: bImg,
                                team: attacker.team,
                                color: bColor,
                                bulletType: type,
                                customDmg: 20,
                                isCustom: true,
                                blend: (bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true || bp.blendMode === 'lighter' || (state && state.variables && (state.variables.blend === 'lighter' || state.variables.additive === true || state.variables.additive === 'true'))) ? 'lighter' : 'source-over',
                                transparency: Number(evalExpr(bp.transparency !== undefined ? bp.transparency : (bp.alpha !== undefined ? bp.alpha : (bp.opacity !== undefined ? bp.opacity : '0')), state.variables)) || 0,
                                update: null
                            };
                            
                            if (isLaser) {
                                newBullet.isStretchedLaser = true;
                                newBullet.laserWidth = lWidth;
                                newBullet.laserLength = lLength;
                                newBullet.hitLength = lHitLength;
                                newBullet.laserOffset = lOffset;
                                newBullet.hitOffset = lHitOffset;
                                newBullet.laserAngle = curAngle;
                                newBullet.warningTime = lWarnT;
                                newBullet.growTime = lGrowT;
                                newBullet.activeTime = lActT;
                                newBullet.shrinkTime = lShrinkT;
                                newBullet.warningWidth = lWarnW;
                                newBullet.warningImage = lWarnImg;
                                newBullet.originOrb = (bp.originOrb !== 'false' && bp.originOrb !== false && bp.originorb !== 'false' && bp.originorb !== false);
                                newBullet.laserElapsed = 0;
                                newBullet.laserWarningProgress = 0;
                                newBullet.laserWidthFactor = (lWarnT > 0) ? 0 : (lGrowT > 0 ? 0 : 1);
                                newBullet.isWarningLaser = (lWarnT > 0);
                                newBullet.isLaser = !(lWarnT > 0);
                            }
                            if (isTrail) {
                                newBullet.isTrail = true;
                                newBullet.growTime = (bp.growTime !== undefined && bp.growTime !== '') ? Number(evalExpr(bp.growTime, state.variables)) : 0.2;
                                newBullet.keepTime = (bp.keepTime !== undefined && bp.keepTime !== '') ? Number(evalExpr(bp.keepTime, state.variables)) : 0.3;
                                newBullet.shrinkTime = (bp.shrinkTime !== undefined && bp.shrinkTime !== '') ? Number(evalExpr(bp.shrinkTime, state.variables)) : 0.5;
                                newBullet.round = (bp.round !== undefined) ? (bp.round === 'true' || bp.round === true) : true;
                                newBullet.trailHistory = [];
                            }
                            if (isLife) {
                                newBullet.isLifeBullet = true;
                                let hpVal = Number(evalExpr(bp.health !== undefined ? bp.health : (bp.hp !== undefined ? bp.hp : '200'), state.variables));
                                newBullet.health = !isNaN(hpVal) ? hpVal : 200;
                                newBullet.maxHealth = newBullet.health;
                                newBullet.flashTimer = 0;
                            }
                            if (bp.destroyResist === 'true' || bp.destroyResist === true || bp.resist === 'true' || bp.resist === true) {
                                newBullet.destroyResist = true;
                            }
                            if (newBullet.blend === 'lighter') {
                                newBullet.additive = true;
                            }

                            newBullet.threatWeight = computeBulletThreatWeight(
                                spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                            );

                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, speed, curAngle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.bulletType = type;
                            if (isTrail) {
                                newBullet.bulletState.variables.growTime = bp.growTime || '0.2';
                                newBullet.bulletState.variables.keepTime = bp.keepTime || '0.3';
                                newBullet.bulletState.variables.shrinkTime = bp.shrinkTime || '0.5';
                                newBullet.bulletState.variables.round = (bp.round !== undefined) ? String(bp.round) : 'true';
                            }
                            if (isLaser) {
                                newBullet.bulletState.variables.laserWidth = lWidth;
                                newBullet.bulletState.variables.laserLength = lLength;
                                newBullet.bulletState.variables.hitLength = lHitLength !== undefined ? lHitLength : '';
                                newBullet.bulletState.variables.laserOffset = lOffset;
                                newBullet.bulletState.variables.hitOffset = lHitOffset;
                                newBullet.bulletState.variables.warningTime = lWarnT;
                                newBullet.bulletState.variables.growTime = lGrowT;
                                newBullet.bulletState.variables.activeTime = lActT;
                                newBullet.bulletState.variables.shrinkTime = lShrinkT;
                                newBullet.bulletState.variables.warningWidth = lWarnW;
                                newBullet.bulletState.variables.warningImage = lWarnImg;
                                newBullet.bulletState.variables.originOrb = newBullet.originOrb;
                            }
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = bRadius;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : ((isTrail || isLaser) ? '' : bRadius);
                            newBullet.bulletState.variables.bulletImage = bImg;
                            newBullet.bulletState.variables.speed = speed;
                            newBullet.bulletState.variables.angle = curAngle;
                            newBullet.bulletState.variables.transparency = newBullet.transparency;
                            newBullet.bulletState.variables.alpha = newBullet.transparency;
                            newBullet.bulletState.variables.blend = newBullet.blend;
                            newBullet.bulletState.variables.additive = (newBullet.blend === 'lighter');
                            if (isLife) {
                                newBullet.bulletState.variables.health = newBullet.health;
                                newBullet.bulletState.variables.maxHealth = newBullet.maxHealth;
                                newBullet.bulletState.variables.hp = newBullet.health;
                            }
                            let cVars = (bp.customVars && typeof bp.customVars === 'object') ? bp.customVars : bp;
                            if (cVars && typeof cVars === 'object') {
                                for (let cvKey in cVars) {
                                    if (['type', 'bulletType', 'image', 'bulletImage', 'speed', 'angle', 'radius', 'hitRadius', 'coordMode', 'isAbsolute', 'x', 'offsetX', 'y', 'offsetY', 'color', 'health', 'hp', 'life', 'way', 'count', 'distance', 'spread', 'distanceType', 'distancetype', 'distance_type', 'growTime', 'growtime', 'keepTime', 'keeptime', 'shrinkTime', 'shrinktime', 'round', 'laserWidth', 'laserwidth', 'width', 'laserLength', 'laserlength', 'length', 'hitLength', 'hitlength', 'laserHitLength', 'laserhitlength', 'laserOffset', 'laseroffset', 'forwardOffset', 'forwardoffset', 'hitOffset', 'hitoffset', 'laserHitOffset', 'laserhitoffset', 'hitForwardOffset', 'warningTime', 'warningtime', 'warnTime', 'activeTime', 'activetime', 'warningWidth', 'warningwidth', 'warnWidth', 'warningImage', 'warningimage', 'warnImage', 'originOrb', 'originorb', 'muzzleOrb', 'transparency', 'alpha', 'opacity', 'blend', 'blendMode', 'blendmode', 'additive', 'isAdditive', 'customVars', 'id', 'children', 'compiledFn', 'params', 'indent'].includes(cvKey)) continue;
                                    let cvRaw = cVars[cvKey];
                                    if (cvRaw === undefined || cvRaw === null || typeof cvRaw === 'object') continue;
                                    let cvVal = evalExpr(cvRaw, state.variables);
                                    newBullet.bulletState.variables[cvKey] = cvVal;
                                    newBullet[cvKey] = cvVal;
                                }
                            }
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            
                            bullets.push(newBullet);
                        }
                        break;
                    }
                    case 'shape': {
                        let bp = (typeof p !== 'undefined' ? (p.params || p) : (block.params || block));
                        let _isFromBullet = (typeof b !== 'undefined' && b !== null);
                        let _shapeRes = window.DanmakuShapes.executeShapeBlock({
                            bp,
                            children: block.children,
                            compiledFn: block.compiledFn,
                            state,
                            b: _isFromBullet ? b : null,
                            attacker,
                            target,
                            baseAttX: attacker.x,
                            baseAttY: attacker.y,
                            isPlayerSide,
                            canvas,
                            resolveColor: (v, vs) => resolveColorParam(v, vs),
                            initBullet: (s, spd, ang, att, tgt, fn) => initBulletState(s, spd, ang, att, tgt, fn),
                            runBullet: (cb, cdt, att, tgt) => runCustomBulletScript(cb, cdt, att, tgt),
                            computeThreat: (sx, sy, vx, vy, tx, ty) => computeBulletThreatWeight(sx, sy, vx, vy, tx, ty)
                        });
                        if (_shapeRes && _shapeRes.brokeToWait) {
                            brokeToWait = true;
                        }
                        break;
                    }
                    case 'spawn_bullet':
                    case 'spawn_bullet_resist':
                    case 'spawn_trail':
                    case 'spawn_trail_resist': {
                        let isTrail = block.type === 'spawn_trail' || block.type === 'spawn_trail_resist';
                        let speed = evalExpr(block.params.speed, state.variables);
                        let angle = evalExpr(block.params.angle, state.variables);
                        let bColor = resolveColorParam(block.params.color, state.variables);
                        
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);

                        let coordMode = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (coordMode === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            let baseX = state.variables.x !== undefined ? state.variables.x : attacker.x;
                            let baseY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : attacker.y;
                            spawnX = baseX + (state.variables.x_offset || 0) + ox;
                            spawnY = baseY + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }

                        let angleRad = angle * Math.PI / 180;
                        if (isPlayerSide) {
                            angleRad = -angleRad;
                        }
                        
                        let bRadius = evalExpr(block.params.radius || (isTrail ? '8' : '6'), state.variables);
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));

                        let newBullet = {
                            x: spawnX,
                            y: spawnY,
                            startX: spawnX, // 初期位置保存
                            startY: spawnY,
                            vx: Math.cos(angleRad) * speed,
                            vy: Math.sin(angleRad) * speed,
                            radius: bRadius,
                            hitRadius: bHitRadius,
                            bulletImage: bImg,
                            team: attacker.team,
                            color: bColor,
                            bulletType: isTrail ? 'trail' : (block.params.bulletType || 'normal'),
                            customDmg: 20, // custom card damage balanced to 20
                            isCustom: true,
                            update: null
                        };
                        
                        if (block.params.bulletType === 'laser') {
                            newBullet.isLaser = true;
                        }
                        if (block.params.bulletType === 'trail') {
                            isTrail = true;
                        }
                        if (isTrail) {
                            newBullet.isTrail = true;
                            newBullet.growTime = (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables)) : 0.2;
                            newBullet.keepTime = (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables)) : 0.3;
                            newBullet.shrinkTime = (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables)) : 0.5;
                            newBullet.round = (block.params.round !== undefined) ? (block.params.round === 'true' || block.params.round === true) : true;
                            newBullet.trailHistory = [];
                        }
                        if (block.type === 'spawn_bullet_resist' || block.type === 'spawn_trail_resist') {
                            newBullet.destroyResist = true;
                        }

                        newBullet.threatWeight = computeBulletThreatWeight(
                            spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                        );

                        let isFromBullet = typeof b !== 'undefined' && b !== null;
                        let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                        let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                        let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                        let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                        let hasScript = (cScript && cScript.length > 0) || !!cFn;
                        newBullet.bulletState = initBulletState(cScript, speed, angle, attacker, target, cFn);
                        newBullet.bulletState.id = state.id || null;
                        newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                        newBullet.bulletState.bulletScript = cScript;
                        newBullet.bulletState.isPlayerSide = isPlayerSide;
                        inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                        newBullet.bulletState.variables.bulletType = isTrail ? 'trail' : (block.params.bulletType || 'normal');
                        if (isTrail) {
                            newBullet.bulletState.variables.growTime = block.params.growTime || '0.2';
                            newBullet.bulletState.variables.keepTime = block.params.keepTime || '0.3';
                            newBullet.bulletState.variables.shrinkTime = block.params.shrinkTime || '0.5';
                            newBullet.bulletState.variables.round = (block.params.round !== undefined) ? String(block.params.round) : 'true';
                        }
                        newBullet.bulletState.variables.color = bColor;
                        newBullet.bulletState.variables.radius = bRadius;
                        newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                        newBullet.bulletState.variables.bulletImage = bImg;
                        newBullet.sharedEmitterState = state;
                        if (hasScript) {
                            newBullet.update = (b, bdt) => {
                                runCustomBulletScript(b, bdt, attacker, target);
                            };
                        } else {
                            newBullet.update = null;
                        }
                        
                        if (window.showDebugProfiler) {
                            console.log(`[DEBUG] spawn_bullet: x=${spawnX.toFixed(1)}, y=${spawnY.toFixed(1)}, color=${bColor}, speed=${speed}, angle=${angle}`);
                        }
                        bullets.push(newBullet);
                        break;
                    }
                    case 'spawn_ring':
                    case 'spawn_ring_resist': {
                        let speed = evalExpr(block.params.speed, state.variables);
                        let bColor = resolveColorParam(block.params.color, state.variables);
                        let count = Math.max(3, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables))));
                        
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);

                        let coordMode = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (coordMode === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        
                        let bRadius = evalExpr(block.params.radius || '6', state.variables);
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = block.params.bulletImage || 'none';
                        let centerAngle = evalExpr(block.params.angle || '0', state.variables);

                        for (let k = 0; k < count; k++) {
                            let angle = centerAngle + (360 / count) * k;
                            let angleRad = angle * Math.PI / 180;
                            if (isPlayerSide) {
                                angleRad = -angleRad;
                            }
                            
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX, // 初期位置保存
                                startY: spawnY,
                                vx: Math.cos(angleRad) * speed,
                                vy: Math.sin(angleRad) * speed,
                                radius: bRadius,
                                hitRadius: bHitRadius,
                                bulletImage: bImg,
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                update: null
                            };
                            
                            if (block.params.bulletType === 'laser') {
                                newBullet.isLaser = true;
                            }
                            if (block.type === 'spawn_ring_resist') {
                                newBullet.destroyResist = true;
                            }
                            
                            newBullet.threatWeight = computeBulletThreatWeight(
                                spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                            );

                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, speed, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = bRadius;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.bulletState.variables.bulletImage = bImg;
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            
                            bullets.push(newBullet);
                        }
                        if (window.showDebugProfiler) {
                            console.log(`[DEBUG] spawn_ring: x=${spawnX.toFixed(1)}, y=${spawnY.toFixed(1)}, color=${bColor}, speed=${speed}, count=${count}, angle=${centerAngle}`);
                        }
                        break;
                    }
                    case 'spawn_way':
                    case 'spawn_way_resist': {
                        let speed = evalExpr(block.params.speed, state.variables);
                        let centerAngle = evalExpr(block.params.angle || 'angle', state.variables);
                        let bColor = resolveColorParam(block.params.color, state.variables);
                        let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables))));
                        let spread = evalExpr(block.params.spread || '15', state.variables);
                        
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);

                        let coordMode = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (coordMode === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        
                        let bRadius = evalExpr(block.params.radius || '6', state.variables);
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = block.params.bulletImage || 'none';

                        let startAngle = centerAngle - (spread * (count - 1)) / 2;
                        
                        for (let k = 0; k < count; k++) {
                            let angle = startAngle + spread * k;
                            let angleRad = angle * Math.PI / 180;
                            if (isPlayerSide) {
                                angleRad = -angleRad;
                            }
                            
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX, // 初期位置保存
                                startY: spawnY,
                                vx: Math.cos(angleRad) * speed,
                                vy: Math.sin(angleRad) * speed,
                                radius: bRadius,
                                hitRadius: bHitRadius,
                                bulletImage: bImg,
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                update: null
                            };
                            
                            if (block.params.bulletType === 'laser') {
                                newBullet.isLaser = true;
                            }
                            if (block.type === 'spawn_way_resist') {
                                newBullet.destroyResist = true;
                            }
                            
                            newBullet.threatWeight = computeBulletThreatWeight(
                                spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                            );

                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, speed, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = bRadius;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.bulletState.variables.bulletImage = bImg;
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            
                            bullets.push(newBullet);
                        }
                        if (window.showDebugProfiler) {
                            console.log(`[DEBUG] spawn_way: x=${spawnX.toFixed(1)}, y=${spawnY.toFixed(1)}, color=${bColor}, speed=${speed}, count=${count}, spread=${spread}, centerAngle=${centerAngle}`);
                        }
                        break;
                    }
                    case 'spawn_beam':
                    case 'spawn_beam_resist': {
                        let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables));
                        let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables));
                        let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables));
                        let angle = evalExpr(block.params.angle || 'angle', state.variables);
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);
                        let cm = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (cm === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bColor = resolveColorParam('#ff3333', state.variables);

                        let angleRad = angle * Math.PI / 180;
                        if (isPlayerSide) angleRad = -angleRad;

                        let newBullet = {
                            x: spawnX,
                            y: spawnY,
                            startX: spawnX,
                            startY: spawnY,
                            vx: 0,
                            vy: 0,
                            radius: 8,
                            hitRadius: bHitRadius,
                            bulletImage: 'none',
                            team: attacker.team,
                            color: bColor,
                            customDmg: 20,
                            isCustom: true,
                            isWarningLaser: true,
                            isLaser: false,
                            isCustomBeam: false,
                            laserStartX: spawnX,
                            laserStartY: spawnY,
                            update: null
                        };
                        if (block.type === 'spawn_beam_resist') {
                            newBullet.destroyResist = true;
                        }
                        newBullet.threatWeight = 100;
                        let isFromBullet = typeof b !== 'undefined' && b !== null;
                        let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                        let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                        let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                        let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                        let hasScript = (cScript && cScript.length > 0) || !!cFn;
                        newBullet.bulletState = initBulletState(cScript, 0, angle, attacker, target, cFn);
                        newBullet.bulletState.id = state.id || null;
                        newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                        newBullet.bulletState.bulletScript = cScript;
                        newBullet.bulletState.isPlayerSide = isPlayerSide;
                        inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                        newBullet.bulletState.variables.bulletType = 'laser';
                        newBullet.bulletState.variables.warningTime = String(wt);
                        newBullet.bulletState.variables.activeTime = String(at);
                        newBullet.bulletState.variables.laserWidth = String(lw);
                        newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                        newBullet.bulletState.variables.timer = 0;
                        newBullet.bulletState.variables.color = bColor;
                        newBullet.bulletState.variables.radius = 8;
                        newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                        newBullet.sharedEmitterState = state;
                        if (hasScript) {
                            newBullet.update = (b, bdt) => {
                                runCustomBulletScript(b, bdt, attacker, target);
                            };
                        } else {
                            newBullet.update = null;
                        }
                        bullets.push(newBullet);
                        break;
                    }
                    case 'spawn_laser_way':
                    case 'spawn_laser_way_resist': {
                        let speed = evalExpr(block.params.speed || '200', state.variables);
                        let centerAngle = evalExpr(block.params.angle || 'angle', state.variables);
                        let bColor = resolveColorParam(block.params.color || '#ff3333', state.variables);
                        let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables))));
                        let spread = evalExpr(block.params.spread || '45', state.variables);
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);
                        let cm = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (cm === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        let bRadius = evalExpr(block.params.radius || '6', state.variables);
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));
                        let startAngle = centerAngle - (spread * (count - 1)) / 2;
                        for (let k = 0; k < count; k++) {
                            let angle = startAngle + spread * k;
                            let angleRad = angle * Math.PI / 180;
                            if (isPlayerSide) angleRad = -angleRad;
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX,
                                startY: spawnY,
                                vx: Math.cos(angleRad) * speed,
                                vy: Math.sin(angleRad) * speed,
                                radius: bRadius,
                                hitRadius: bHitRadius,
                                bulletImage: bImg,
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                isTrail: true,
                                trailHistory: [],
                                growTime: (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables)) : 0.2,
                                keepTime: (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables)) : 0.3,
                                shrinkTime: (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables)) : 0.5,
                                round: block.params.round !== 'false' && block.params.round !== false,
                                update: null
                            };
                            if (block.type === 'spawn_laser_way_resist') {
                                newBullet.destroyResist = true;
                            }
                            newBullet.threatWeight = computeBulletThreatWeight(spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y);
                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, speed, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = bRadius;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.bulletState.variables.growTime = newBullet.growTime;
                            newBullet.bulletState.variables.keepTime = newBullet.keepTime;
                            newBullet.bulletState.variables.shrinkTime = newBullet.shrinkTime;
                            newBullet.bulletState.variables.bulletImage = bImg;
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            bullets.push(newBullet);
                        }
                        break;
                    }
                    case 'spawn_laser_ring':
                    case 'spawn_laser_ring_resist': {
                        let speed = evalExpr(block.params.speed || '200', state.variables);
                        let centerAngle = evalExpr(block.params.angle || 'angle', state.variables);
                        let bColor = resolveColorParam(block.params.color || '#ff3333', state.variables);
                        let count = Math.max(3, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables))));
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);
                        let cm = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (cm === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        let bRadius = evalExpr(block.params.radius || '6', state.variables);
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));
                        for (let k = 0; k < count; k++) {
                            let angle = centerAngle + (360 / count) * k;
                            let angleRad = angle * Math.PI / 180;
                            if (isPlayerSide) angleRad = -angleRad;
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX,
                                startY: spawnY,
                                vx: Math.cos(angleRad) * speed,
                                vy: Math.sin(angleRad) * speed,
                                radius: bRadius,
                                hitRadius: bHitRadius,
                                bulletImage: bImg,
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                isTrail: true,
                                trailHistory: [],
                                growTime: (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables)) : 0.2,
                                keepTime: (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables)) : 0.3,
                                shrinkTime: (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables)) : 0.5,
                                round: block.params.round !== 'false' && block.params.round !== false,
                                update: null
                            };
                            if (block.type === 'spawn_laser_ring_resist') {
                                newBullet.destroyResist = true;
                            }
                            newBullet.threatWeight = computeBulletThreatWeight(spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y);
                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, speed, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = bRadius;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.bulletState.variables.growTime = newBullet.growTime;
                            newBullet.bulletState.variables.keepTime = newBullet.keepTime;
                            newBullet.bulletState.variables.shrinkTime = newBullet.shrinkTime;
                            newBullet.bulletState.variables.bulletImage = bImg;
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            bullets.push(newBullet);
                        }
                        break;
                    }
                    case 'spawn_beam_way':
                    case 'spawn_beam_way_resist': {
                        let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables));
                        let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables));
                        let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables));
                        let centerAngle = evalExpr(block.params.angle || 'angle', state.variables);
                        let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables))));
                        let spread = evalExpr(block.params.spread || '45', state.variables);
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);
                        let cm = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (cm === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bColor = resolveColorParam('#ff3333', state.variables);
                        let startAngle = centerAngle - (spread * (count - 1)) / 2;
                        for (let k = 0; k < count; k++) {
                            let angle = startAngle + spread * k;
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX,
                                startY: spawnY,
                                vx: 0,
                                vy: 0,
                                radius: 8,
                                hitRadius: bHitRadius,
                                bulletImage: 'none',
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                isWarningLaser: true,
                                isLaser: false,
                                isCustomBeam: false,
                                laserStartX: spawnX,
                                laserStartY: spawnY,
                                update: null
                            };
                            if (block.type === 'spawn_beam_way_resist') {
                                newBullet.destroyResist = true;
                            }
                            newBullet.threatWeight = 100;
                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, 0, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.bulletType = 'laser';
                            newBullet.bulletState.variables.warningTime = String(wt);
                            newBullet.bulletState.variables.activeTime = String(at);
                            newBullet.bulletState.variables.laserWidth = String(lw);
                            newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                            newBullet.bulletState.variables.timer = 0;
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = 8;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            bullets.push(newBullet);
                        }
                        break;
                    }
                    case 'spawn_beam_ring':
                    case 'spawn_beam_ring_resist': {
                        let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables));
                        let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables));
                        let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables));
                        let centerAngle = evalExpr(block.params.angle || 'angle', state.variables);
                        let count = Math.max(3, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables))));
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);
                        let cm = block.params.coordMode || 'relative';
                        let spawnX, spawnY;
                        if (cm === 'absolute') {
                            spawnX = ox;
                            spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                        } else {
                            spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                            spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                        }
                        let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables) : undefined;
                        if (bHitRadius !== undefined) {
                            let hrNum = Number(bHitRadius);
                            if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                        }
                        let bColor = resolveColorParam('#ff3333', state.variables);
                        for (let k = 0; k < count; k++) {
                            let angle = centerAngle + (360 / count) * k;
                            let newBullet = {
                                x: spawnX,
                                y: spawnY,
                                startX: spawnX,
                                startY: spawnY,
                                vx: 0,
                                vy: 0,
                                radius: 8,
                                hitRadius: bHitRadius,
                                bulletImage: 'none',
                                team: attacker.team,
                                color: bColor,
                                customDmg: 20,
                                isCustom: true,
                                isWarningLaser: true,
                                isLaser: false,
                                isCustomBeam: false,
                                laserStartX: spawnX,
                                laserStartY: spawnY,
                                update: null
                            };
                            if (block.type === 'spawn_beam_ring_resist') {
                                newBullet.destroyResist = true;
                            }
                            newBullet.threatWeight = 100;
                            let isFromBullet = typeof b !== 'undefined' && b !== null;
                            let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                            let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                            let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                            let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                            let hasScript = (cScript && cScript.length > 0) || !!cFn;
                            newBullet.bulletState = initBulletState(cScript, 0, angle, attacker, target, cFn);
                            newBullet.bulletState.id = state.id || null;
                            newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                            newBullet.bulletState.bulletScript = cScript;
                            newBullet.bulletState.isPlayerSide = isPlayerSide;
                            inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                            newBullet.bulletState.variables.bulletType = 'laser';
                            newBullet.bulletState.variables.warningTime = String(wt);
                            newBullet.bulletState.variables.activeTime = String(at);
                            newBullet.bulletState.variables.laserWidth = String(lw);
                            newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                            newBullet.bulletState.variables.timer = 0;
                            newBullet.bulletState.variables.color = bColor;
                            newBullet.bulletState.variables.radius = 8;
                            newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                            newBullet.sharedEmitterState = state;
                            if (hasScript) {
                                newBullet.update = (b, bdt) => {
                                    runCustomBulletScript(b, bdt, attacker, target);
                                };
                            } else {
                                newBullet.update = null;
                            }
                            bullets.push(newBullet);
                        }
                        break;
                    }
                    case 'spawn_magic_circle': {
                        let bColor = resolveColorParam(block.params.color, state.variables);
                        let ox = evalExpr(block.params.offsetX || '0', state.variables);
                        let oy = evalExpr(block.params.offsetY || '0', state.variables);

                        let spawnX = attacker.x + (state.variables.x_offset || 0) + ox;
                        let spawnY = attacker.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);

                        let mcId = 'MC_' + Date.now() + '_' + Math.floor(Math.random() * 1000);

                        const mcBossOwner = state.bossOwner || ((typeof cpu2 !== 'undefined' && attacker === cpu2) ? 'CPU2' : (attacker === player ? 'PLAYER' : 'CPU'));
                        let newMagicCircle = {
                            id: mcId,
                            x: spawnX,
                            y: spawnY,
                            radius: 18,
                            color: bColor,
                            team: attacker.team,
                            bossOwner: mcBossOwner,
                            isCustom: true,
                            emitterState: initEmitterState(state.magicCircleScript || [], { x: spawnX, y: spawnY, bossOwner: mcBossOwner }, target, 0, 0, state.id ? state.id + '_magic' : null),
                            bulletScript: state.magicCircleScript || []
                        };
                        newMagicCircle.emitterState.bossOwner = mcBossOwner;
                        newMagicCircle.emitterState.magicCircleScript = state.magicCircleScript || [];

                        magicCircles.push(newMagicCircle);
                        break;
                    }
                    case 'tween_angle':
                    case 'tween_angle_wait': {
                        let varName = 'angle';
                        let fromVal = evalExpr(block.params.from || '0', state.variables);
                        let toVal = evalExpr(block.params.to || '360', state.variables);
                        let duration = evalExpr(block.params.duration || '1', state.variables);
                        let mode = block.params.mode || 'seconds';
                        if (mode === 'frames') duration = Math.max(1, duration);
                        else duration = Math.max(0.001, duration);
                        
                        if (!state.tweens) state.tweens = [];
                        state.tweens = state.tweens.filter(t => t.name !== varName);
                        
                        state.tweens.push({
                            name: varName,
                            mode: mode,
                            from: fromVal,
                            to: toVal,
                            total: duration,
                            elapsed: 0,
                            easing: block.params.easing || 'linear',
                            isAngleTween: true,
                            rotMode: block.params.rotMode || 'shortest'
                        });
                        
                        if (block.type === 'tween_angle_wait') {
                            state.waitingTweenName = varName;
                        }
                        break;
                    }

                    case 'tween_var':
                    case 'tween_var_wait': {
                        let varName = block.params.name || 'angle';
                        let isMultiVar = varName.includes(',');
                        
                        let fromVal, toVal;
                        if (isMultiVar) {
                            let fromParts = (block.params.from || '').split(',').map(p => evalExpr(p.trim(), state.variables));
                            let toParts = (block.params.to || '').split(',').map(p => evalExpr(p.trim(), state.variables));
                            fromVal = `${fromParts[0] || 0},${fromParts[1] || 0}`;
                            toVal = `${toParts[0] || 0},${toParts[1] || 0}`;
                        } else {
                            fromVal = evalExpr(block.params.from, state.variables);
                            toVal   = evalExpr(block.params.to,   state.variables);
                        }

                        let mode    = block.params.mode || 'seconds'; // 'seconds' | 'frames' | 'step'
                        if (!state.tweens) state.tweens = [];
                        // 同じ変数の既存tweenを上書き
                        state.tweens = state.tweens.filter(t => t.name !== varName);

                        // 座標ペア（コンマ区切り文字列）の tween 補間の処理
                        if (typeof toVal === 'string' && toVal.includes(',')) {
                            let toParts = toVal.split(',').map(p => parseFloat(p.trim()));
                            let fromParts = String(fromVal).split(',').map(p => parseFloat(p.trim()));
                            if (toParts.length === 2 && fromParts.length === 2 && !isNaN(toParts[0]) && !isNaN(toParts[1]) && !isNaN(fromParts[0]) && !isNaN(fromParts[1])) {
                                setScriptVariable(state, varName, fromVal, false);
                                if (mode === 'step' || mode === 'vecstep') {
                                    let stepVal = evalExpr(block.params.stepVal || block.params.value || '5', state.variables);
                                    if (mode === 'vecstep') {
                                        state.tweens.push({
                                            name: varName,
                                            isCoordPair: true,
                                            isStep: true,
                                            isVecStep: true,
                                            fromX: fromParts[0],
                                            toX: toParts[0],
                                            fromY: fromParts[1],
                                            toY: toParts[1],
                                            stepVal: stepVal,
                                            mode,
                                            total: 1,
                                            elapsed: 0
                                        });
                                    } else {
                                        // 従来の step モードの復元（各軸独立して加算）
                                        let stepX = stepVal;
                                        let stepY = stepVal;
                                        if (fromParts[0] > toParts[0] && stepX > 0) stepX = -stepX;
                                        if (fromParts[1] > toParts[1] && stepY > 0) stepY = -stepY;
                                        if (fromParts[0] === toParts[0]) stepX = 0;
                                        if (fromParts[1] === toParts[1]) stepY = 0;

                                        state.tweens.push({
                                            name: varName,
                                            isCoordPair: true,
                                            isStep: true,
                                            isVecStep: false,
                                            fromX: fromParts[0],
                                            toX: toParts[0],
                                            fromY: fromParts[1],
                                            toY: toParts[1],
                                            stepX: stepX,
                                            stepY: stepY,
                                            mode,
                                            total: 1,
                                            elapsed: 0
                                        });
                                    }
                                } else {
                                    // 通常の時間ベースの補間
                                    let total = evalExpr(block.params.duration || '1', state.variables);
                                    if (mode === 'frames') total = Math.max(1, total);
                                    else total = Math.max(0.001, total);
                                    state.tweens.push({
                                        name: varName,
                                        isCoordPair: true,
                                        isStep: false,
                                        fromX: fromParts[0],
                                        toX: toParts[0],
                                        fromY: fromParts[1],
                                        toY: toParts[1],
                                        mode,
                                        total,
                                        elapsed: 0,
                                        easing: block.params.easing || 'linear'
                                    });
                                }
                                // 子変数を即座に初期化
                                setScriptVariable(state, varName, fromVal, false);
                                if (block.type === 'tween_var_wait') {
                                    state.waitingTweenName = varName;
                                }
                                break;
                            }
                        }

                        if (mode === 'step') {
                            let stepVal = evalExpr(block.params.stepVal || '5', state.variables);
                            if (fromVal > toVal && stepVal > 0) stepVal = -stepVal;
                            setScriptVariable(state, varName, fromVal, false);
                            state.tweens.push({ name: varName, to: toVal, mode: 'step', stepVal });
                        } else {
                            let total = evalExpr(block.params.duration || '1', state.variables);
                            if (mode === 'frames') total = Math.max(1, total);
                            else total = Math.max(0.001, total);
                            let fNum = Number(fromVal);
                            if (isNaN(fNum)) fNum = 0;
                            let tNum = Number(toVal);
                            if (isNaN(tNum)) tNum = 0;
                            setScriptVariable(state, varName, fNum, false);
                            state.tweens.push({ name: varName, from: fNum, to: tNum, mode, total, elapsed: 0, easing: block.params.easing || 'linear' });
                        }
                        if (block.type === 'tween_var_wait') {
                            state.waitingTweenName = varName;
                        }
                        break;
                    }
                }
                
                if (advancePC) {
                    if (state.stack.length > 0) {
                        state.stack[state.stack.length - 1].pc++;
                    } else {
                        state.pc++;
                    }
                }
                
                if (state.waitTimer > 0 || state.waitingTweenName) {
                    break;
                }
            }
        }

        function initBulletState(script, initialSpeed, initialAngle, attacker, target, compiledFn) {
            const _initBulletShipName = (typeof getPlayerShipType === 'function')
                ? getPlayerShipType()
                : ((typeof player !== 'undefined' && player && player.shipType) ? player.shipType : (window.selectedShipType || 'normal'));
            const _initBulletShotType = (typeof getPlayerShotTypeId === 'function')
                ? getPlayerShotTypeId(_initBulletShipName)
                : 1;

            let variables = {
                speed: initialSpeed,
                angle: initialAngle,
                spriteAngle: initialAngle,
                timer: 0,
                second: 0,
                frame: 0,
                cardSecond: 0,
                cardFrame: 0,
                shottype: _initBulletShotType,
                shotType: _initBulletShotType,
                shipType: _initBulletShipName,
                shottypeName: _initBulletShipName,
                isBounced: 0,
                isTouchWall: 0,
                touchingWall: 0,
                isTouchBullet: 0,
                touchingBullet: 0,
                touchColor: '',
                touchX: 0,
                touchY: 0,
                warningTime: 0,
                activeTime: 0,
                laserWidth: 12,
                laserLength: 1200,
                warningWidth: 4,
                warningImage: 'whitesimple',
                laserStartTime: null,
                multf: 1,
                multlr: 1,
                hitmultf: null,
                hitmultlr: null,
                asba: 1,
                aslr: 1
            };
            let compiledBlocks = (!script || script.length === 0) ? [] : compileIndentedBlocks(JSON.parse(JSON.stringify(script)));
            const bossOwner = (attacker && attacker.bossOwner) ? attacker.bossOwner
                : (typeof cpu2 !== 'undefined' && attacker === cpu2) ? 'CPU2'
                : (typeof player !== 'undefined' && attacker === player) ? 'PLAYER'
                : (attacker && attacker.bossKey) ? attacker.bossKey
                : 'CPU';

            return {
                blocks: compiledBlocks,
                functions: (typeof extractFunctionDefinitions === 'function') ? extractFunctionDefinitions(compiledBlocks) : {},
                pc: 0,
                waitTimer: 0,
                stack: [],
                variables: variables,
                lifetimeOnce: new Set(),
                constVars: new Set(),
                speedScaleApplied: new Set(),
                finished: false,
                bossOwner: bossOwner,
                compiledFn: compiledFn || null
            };
        }

        function isBulletExpired(b) {
            if (!b) return true;
            if (b._expired) return true;
            if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) return true;
            if (b.isStretchedLaser) {
                return false;
            }
            if (b.bulletState) {
                const vars = b.bulletState.variables;
                const rawActT = vars.activeTime;
                const actT = typeof rawActT === 'number' ? rawActT : (rawActT ? parseFloat(rawActT) : 0);
                if (actT > 0 && vars.warningTime !== undefined) {
                    let laserStart = vars.laserStartTime;
                    if (laserStart === null || laserStart === undefined) return false;
                    const rawWarnT = vars.warningTime;
                    let warnT = typeof rawWarnT === 'number' ? rawWarnT : (parseFloat(rawWarnT) || 0);
                    if (warnT < 0) warnT = 0;
                    let laserElapsed = (vars.timer || 0) - laserStart;
                    if (laserElapsed >= warnT + actT) {
                        return true;
                    }
                }
            }
            // 速度ゼロの移動レーザーは線が描画されず配列に残留する
            if (b.isLaser && !b.isWarningLaser && !b.isCustomBeam && !b.isStretchedLaser) {
                if (Math.hypot(b.vx || 0, b.vy || 0) < 1) {
                    return true;
                }
            }
            return false;
        }

        function canTouchOtherBullet(b) {
            return !!(
                b && b.bulletState && !b._expired &&
                !b.isLaser && !b.isWarningLaser && !b.isBombPiece &&
                // 当たり判定0でも見た目(radius)で接触判定する。従来動作に戻すには window.touchExcludeZeroHitRadius = true
                !(window.touchExcludeZeroHitRadius && b.hitRadius === 0) &&
                Number.isFinite(b.x) && Number.isFinite(b.y)
            );
        }

        function getBulletTouchRadius(b) {
            // 見た目(radius)と当たり判定(hitRadius)の大きい方で判定。tweenで見た目だけ拡大した弾も触れる
            const hr = Number(b && b.hitRadius);
            const vr = Number(b && b.radius);
            let radius = Math.max(Number.isFinite(hr) ? hr : 0, Number.isFinite(vr) ? vr : 0);
            if (b && b.hitRadius === undefined && radius <= 0) radius = 4;
            return radius > 0 ? radius : -1;
        }

        window.needsBulletTouchDetection = false;
        window.needsWallTouchDetection = false;
        window.needsEmitterSync = false;
        window.needsDistanceCalc = false;
        window.needsXyCoord = false;

        function checkBulletTouchRequirement() {
            try {
                let allScripts = [];
                if (typeof activeCards !== 'undefined' && Array.isArray(activeCards)) {
                    const scriptKeys = [
                        'emitterScript', 'bulletScript', 'magicCircleScript',
                        'emitterScript2', 'bulletScript2', 'magicCircleScript2'
                    ];
                    activeCards.forEach(c => {
                        if (!c) return;
                        for (let i = 0; i < scriptKeys.length; i++) {
                            const scriptVal = c[scriptKeys[i]];
                            if (!scriptVal) continue;
                            allScripts.push(typeof scriptVal === 'string' ? scriptVal : JSON.stringify(scriptVal));
                        }
                    });
                }
                const codeStr = allScripts.join(' ');
                window.needsBulletTouchDetection = (
                    codeStr.includes('isTouchBullet') ||
                    codeStr.includes('touchingBullet') ||
                    codeStr.includes('touchColor') ||
                    codeStr.includes('touchX') ||
                    codeStr.includes('touchY')
                );
                window.needsWallTouchDetection = (
                    codeStr.includes('isBounced') ||
                    codeStr.includes('bounce') ||
                    codeStr.includes('bounceAll') ||
                    codeStr.includes('bounce_all') ||
                    codeStr.includes('isTouchWall') ||
                    codeStr.includes('touchingWall') ||
                    codeStr.includes('leftWall') ||
                    codeStr.includes('rightWall') ||
                    codeStr.includes('topWall') ||
                    codeStr.includes('bottomWall') ||
                    codeStr.includes('Edge') ||
                    codeStr.includes('反射')
                );
                window.needsEmitterSync = (
                    /\be_[a-zA-Z0-9_]+/i.test(codeStr) ||
                    /\bemitter_[a-zA-Z0-9_]+/i.test(codeStr)
                );
                window.needsDistanceCalc = (
                    codeStr.includes('dist') ||
                    codeStr.includes('aim') ||
                    codeStr.includes('homing')
                );
                window.needsXyCoord = (
                    codeStr.includes('xy')
                );
            } catch (e) {
                console.error("Error in checkBulletTouchRequirement:", e);
                window.needsBulletTouchDetection = true;
                window.needsWallTouchDetection = true;
                window.needsEmitterSync = true;
                window.needsDistanceCalc = true;
                window.needsXyCoord = true;
            }
        }

        let lastActiveCardsRef = null;

        function updateBulletTouchStates() {
            if (!Array.isArray(bullets)) return;

            // 新しくアクティブなカードがセットされた、またはカード切り替え時に即座に要件スキャンを実行する
            let currentCardsRef = (typeof activeCards !== 'undefined') ? activeCards : null;
            if (currentCardsRef !== lastActiveCardsRef) {
                lastActiveCardsRef = currentCardsRef;
                checkBulletTouchRequirement();
            }

            // 定期的に弾の接触判定が必要かをチェック (不要なら即時 return)
            if (Math.random() < 0.02) {
                checkBulletTouchRequirement();
            }
            if (!window.needsBulletTouchDetection) {
                return;
            }

            const candidates = [];
            for (let i = 0; i < bullets.length; i++) {
                const b = bullets[i];
                if (!b) continue;
                b.pendingTouchBullet = null;
                b.pendingTouchColors = null;
                if (canTouchOtherBullet(b)) {
                    b._cachedRadius = getBulletTouchRadius(b);
                    if (b._cachedRadius > 0) candidates.push(b);
                }
            }

            const len = candidates.length;
            if (len === 0) return;

            // 簡易空間分割法 (Grid Spatial Partitioning) の導入
            const cellSize = 64;
            const grid = new Map();

            // 弾をセルに登録
            for (let i = 0; i < len; i++) {
                const b = candidates[i];
                b._candidateId = i;
                const col = Math.floor(b.x / cellSize);
                const row = Math.floor(b.y / cellSize);
                const key = `${col}_${row}`;
                let list = grid.get(key);
                if (!list) {
                    list = [];
                    grid.set(key, list);
                }
                list.push(b);
            }

            // 近傍セルの弾同士のみで当たり判定
            for (let i = 0; i < len; i++) {
                const a = candidates[i];
                const ax = a.x;
                const ay = a.y;
                const ar = a._cachedRadius;
                const aTeam = a.team;
                const aId = a._candidateId;
                if (ar > 32) continue; // 大きい弾は別処理

                const col = Math.floor(ax / cellSize);
                const row = Math.floor(ay / cellSize);

                // 自身と周囲8セルの計9セルを調べる
                for (let dCol = -1; dCol <= 1; dCol++) {
                    for (let dRow = -1; dRow <= 1; dRow++) {
                        const targetKey = `${col + dCol}_${row + dRow}`;
                        const cellBullets = grid.get(targetKey);
                        if (!cellBullets) continue;

                        const cellLen = cellBullets.length;
                        for (let j = 0; j < cellLen; j++) {
                            const b = cellBullets[j];
                            // aId < b._candidateId で重複判定を完全に防ぐ
                            if (aId >= b._candidateId || aTeam !== b.team) continue;
                            if (b._cachedRadius > 32) continue; // 大きい弾は別処理

                            const rr = ar + b._cachedRadius;
                            const dx = ax - b.x;
                            const dy = ay - b.y;
                            if (dx * dx + dy * dy <= rr * rr) {
                                if (!a.pendingTouchBullet) a.pendingTouchBullet = b;
                                if (!b.pendingTouchBullet) b.pendingTouchBullet = a;
                                (a.pendingTouchColors || (a.pendingTouchColors = [])).push(String(b.color || '').trim().toLowerCase());
                                (b.pendingTouchColors || (b.pendingTouchColors = [])).push(String(a.color || '').trim().toLowerCase());
                            }
                        }
                    }
                }
            }

            // 半径が大きい弾(拡大tween等)はグリッド範囲外にも届くため全候補と総当たり
            for (let i = 0; i < len; i++) {
                const a = candidates[i];
                const ar = a._cachedRadius;
                if (ar <= 32) continue;
                for (let j = 0; j < len; j++) {
                    const b = candidates[j];
                    if (b === a || a.team !== b.team) continue;
                    if (b._cachedRadius > 32 && j < i) continue;
                    const rr = ar + b._cachedRadius;
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    if (dx * dx + dy * dy <= rr * rr) {
                        if (!a.pendingTouchBullet) a.pendingTouchBullet = b;
                        if (!b.pendingTouchBullet) b.pendingTouchBullet = a;
                        (a.pendingTouchColors || (a.pendingTouchColors = [])).push(String(b.color || '').trim().toLowerCase());
                        (b.pendingTouchColors || (b.pendingTouchColors = [])).push(String(a.color || '').trim().toLowerCase());
                    }
                }
            }
        }

        function getLaserWidth(b) {
            let lw = b && b.bulletState ? b.bulletState.variables.laserWidth : undefined;
            let width = typeof lw === 'number' ? lw : parseFloat(lw);
            if (!Number.isFinite(width) || width <= 0) {
                let blw = b ? b.laserWidth : undefined;
                width = typeof blw === 'number' ? blw : parseFloat(blw);
            }
            if (!Number.isFinite(width) || width <= 0) width = 12;
            return width;
        }

        function runCustomBulletScript(b, dt, attacker, target) {
            let state = b.bulletState;
            if (!state) return;
            if (!b._origUpdate && b.update) b._origUpdate = b.update;
            if (!b.isDestroyed && state.finished && (!state.tweens || state.tweens.length === 0) && (!state.shapeDraws || state.shapeDraws.length === 0)) {
                if (!b.health || b.health <= 0) {
                    b.update = null;
                }
                return;
            }
            if (window.showDebugProfiler && state.variables.timer === 0) {
                console.log(`[DEBUG AOT] runCustomBulletScript started for bullet at (${b.x.toFixed(1)}, ${b.y.toFixed(1)})`);
            }

            // ── 超軽量化処理：完了済みの弾は b.update を削除して二度と処理しない ──
            // (Reverted to ensure 100% original behavior)
            const _t0 = performance.now();
            const _frameStep = (Math.abs(dt * 60 - 1) < 1e-6) ? 1 : (dt * 60);

            let hasXTween = false;
            let hasYTween = false;
            // --- tween処理（スムーズ移行）を毎フレーム先に適用（インプレース更新で配列アロケーションを回避） ---
            if (state.tweens && state.tweens.length > 0) {
                const tweens = state.tweens;
                let writeIdx = 0;
                for (let ti = 0, tLen = tweens.length; ti < tLen; ti++) {
                    const tw = tweens[ti];
                    let keep = false;
                    if (tw.isCoordPair) {
                        let nextX, nextY;
                        let isDone = false;
                        
                        if (tw.isStep) {
                            let curX, curY;
                            if (tw.name.includes(',')) {
                                let varNames = tw.name.split(',').map(n => n.trim());
                                curX = Number(getScriptVariable(state.variables, varNames[0])) || tw.fromX;
                                curY = Number(getScriptVariable(state.variables, varNames[1])) || tw.fromY;
                            } else {
                                curX = Number(getScriptVariable(state.variables, tw.name + '_x')) || tw.fromX;
                                curY = Number(getScriptVariable(state.variables, tw.name + '_y')) || tw.fromY;
                            }
                            
                            if (tw.isVecStep) {
                                let dx = tw.toX - curX;
                                let dy = tw.toY - curY;
                                let dist = Math.sqrt(dx * dx + dy * dy);
                                
                                if (dist <= tw.stepVal || dist === 0) {
                                    nextX = tw.toX;
                                    nextY = tw.toY;
                                    isDone = true;
                                } else {
                                    nextX = curX + (dx / dist) * tw.stepVal;
                                    nextY = curY + (dy / dist) * tw.stepVal;
                                    isDone = false;
                                }
                            } else {
                                nextX = curX + tw.stepX;
                                nextY = curY + tw.stepY;
                                
                                let xDone = false;
                                if ((tw.stepX > 0 && nextX >= tw.toX) || (tw.stepX < 0 && nextX <= tw.toX) || tw.stepX === 0) {
                                    nextX = tw.toX;
                                    xDone = true;
                                }
                                let yDone = false;
                                if ((tw.stepY > 0 && nextY >= tw.toY) || (tw.stepY < 0 && nextY <= tw.toY) || tw.stepY === 0) {
                                    nextY = tw.toY;
                                    yDone = true;
                                }
                                isDone = xDone && yDone;
                            }
                        } else {
                            tw.elapsed += (tw.mode === 'seconds') ? dt : _frameStep;
                            let t = Math.min(1, tw.elapsed / tw.total);
                            let easedT = applyEasing(t, tw.easing);
                            nextX = tw.fromX + (tw.toX - tw.fromX) * easedT;
                            nextY = tw.fromY + (tw.toY - tw.fromY) * easedT;
                            isDone = (t >= 1);
                        }
                        
                        // 変数へ書き戻し
                        if (tw.name.includes(',')) {
                            let varNames = tw.name.split(',').map(n => n.trim());
                            setScriptVariable(state, varNames[0], nextX, false);
                            setScriptVariable(state, varNames[1], nextY, false);
                        } else {
                            setScriptVariable(state, tw.name, `${nextX},${nextY}`, false);
                            if (tw.name === 'xy') {
                                state.variables.x = nextX;
                                state.variables.y = nextY;
                            }
                        }
                        keep = !isDone;
                    } else if (tw.mode === 'step') {
                        let cur = Number(getScriptVariable(state.variables, tw.name)) || 0;
                        let step = tw.stepVal;
                        let next = cur + step;
                        if ((step > 0 && next >= tw.to) || (step < 0 && next <= tw.to)) {
                            setScriptVariable(state, tw.name, tw.to, false);
                            keep = false; // done
                        } else {
                            setScriptVariable(state, tw.name, next, false);
                            keep = true;
                        }
                    } else if (tw.mode === 'addOverTime') {
                        tw.elapsed += (tw.timeMode === 'seconds') ? dt : _frameStep;
                        let varVal = Number(getScriptVariable(state.variables, tw.name)) || 0;
                        setScriptVariable(state, tw.name, varVal + tw.stepVal, false);
                        keep = tw.elapsed < tw.total;
                    } else {
                        tw.elapsed += (tw.mode === 'seconds') ? dt : _frameStep;
                        let t = Math.min(1, tw.elapsed / tw.total);
                        let easedT = applyEasing(t, tw.easing);
                        
                        if (tw.isAngleTween) {
                            let fVal = Number(tw.from) || 0;
                            let tVal = Number(tw.to) || 0;
                            if (tw.rotMode === 'direct') {
                                setScriptVariable(state, tw.name, fVal + (tVal - fVal) * easedT, false);
                            } else {
                                let diff = ((tVal - fVal + 180) % 360 + 360) % 360 - 180;
                                let newAngle = fVal + diff * easedT;
                                setScriptVariable(state, tw.name, ((newAngle % 360) + 360) % 360, false);
                            }
                        } else {
                            let fVal = Number(tw.from) || 0;
                            let tVal = Number(tw.to) || 0;
                            setScriptVariable(state, tw.name, fVal + (tVal - fVal) * easedT, false);
                        }
                        
                        keep = t < 1; // done if t==1
                    }
                    if (keep) {
                        tweens[writeIdx++] = tw;
                        if (tw.name === 'x' || tw.name === 'xy' || (tw.isCoordPair && (tw.fromX !== undefined || tw.name.includes('x')))) hasXTween = true;
                        if (tw.name === 'y' || tw.name === 'xy' || (tw.isCoordPair && (tw.fromY !== undefined || tw.name.includes('y')))) hasYTween = true;
                    }
                }
                tweens.length = writeIdx;
            }
            if (state.shapeDraws && state.shapeDraws.length > 0 && window.DanmakuShapes) {
                window.DanmakuShapes.tickDraws(state, _frameStep);
            }
            const _t1 = performance.now(); // tween完了
            if (window.bulletDebugCount === undefined) window.bulletDebugCount = 0;
            if (b.bulletDebugId === undefined) {
                b.bulletDebugId = window.bulletDebugCount++;
            }
            let shouldLog = window.showDebugProfiler && b.bulletDebugId < 15; // デバッグモード時のみ最初の15発のみログ対象
            
            let isPlayerSide = state.isPlayerSide;
            
            // 開始時の座標と角度、速度を記録
            let initX = b.x;
            let initY = isPlayerSide ? (canvas.height - b.y) : b.y;
            let initAngle = Number(state.variables.angle) || 0;
            let initSpeed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
            
            // 毎フレーム壁および画面端との接触を判定（スクリプトで使用する場合のみ実行）
            if (window.needsWallTouchDetection) {
                let currentlyTouching;
                let hitLeftWall = b.x < 10;
                let hitRightWall = b.x > PLAY_WIDTH - 10;
                let hitTopWall = b.y < 10;
                let hitBottomWall = b.y > canvas.height - 10;
                if (isPlayerSide) { currentlyTouching = (hitLeftWall || hitRightWall || hitBottomWall); }
                else { currentlyTouching = (hitLeftWall || hitRightWall || hitTopWall); }
                let wallTouchTrigger = (currentlyTouching && !b.wasTouchingWall) ? 1 : 0;
                state.variables.isBounced = wallTouchTrigger;
                state.variables.isTouchWall = wallTouchTrigger;
                state.variables.touchingWall = currentlyTouching ? 1 : 0;
                state.variables.leftWall = hitLeftWall ? 1 : 0;
                state.variables.rightWall = hitRightWall ? 1 : 0;
                state.variables.topWall = hitTopWall ? 1 : 0;
                state.variables.bottomWall = hitBottomWall ? 1 : 0;
                b.wasTouchingWall = currentlyTouching;

                // 新規：画面端（Edge）の判定 (x <= 0 や y <= 0 など、完全に画面外・境界線に達したか)
                let hitLeftEdge = b.x <= 0;
                let hitRightEdge = b.x >= PLAY_WIDTH;
                let hitTopEdge = b.y <= 0;
                let hitBottomEdge = b.y >= canvas.height;
                let currentlyTouchingEdge = (hitLeftEdge || hitRightEdge || hitTopEdge || hitBottomEdge);
                let edgeTouchTrigger = (currentlyTouchingEdge && !b.wasTouchingEdge) ? 1 : 0;
                state.variables.isTouchEdge = edgeTouchTrigger;
                state.variables.touchingEdge = currentlyTouchingEdge ? 1 : 0;
                state.variables.leftEdge = hitLeftEdge ? 1 : 0;
                state.variables.rightEdge = hitRightEdge ? 1 : 0;
                state.variables.topEdge = hitTopEdge ? 1 : 0;
                state.variables.bottomEdge = hitBottomEdge ? 1 : 0;
                b.wasTouchingEdge = currentlyTouchingEdge;
            } else {
                state.variables.isBounced = 0;
                state.variables.isTouchWall = 0;
                state.variables.touchingWall = 0;
                state.variables.isTouchEdge = 0;
                state.variables.touchingEdge = 0;
                state.variables.leftEdge = 0;
                state.variables.rightEdge = 0;
                state.variables.topEdge = 0;
                state.variables.bottomEdge = 0;
            }

            // 弾同士の接触判定（スクリプトで使用する場合のみ実行）
            if (window.needsBulletTouchDetection) {
                let touchingBullet = b.pendingTouchBullet || null;
                let bulletTouching = !!touchingBullet;
                let bulletTouchTrigger = (bulletTouching && !b.wasTouchingBullet) ? 1 : 0;
                state.variables.isTouchBullet = bulletTouchTrigger;
                state.variables.touchingBullet = bulletTouching ? 1 : 0;
                state.variables.touchColor = touchingBullet ? (touchingBullet.color || '') : '';
                state.variables.touchColors = b.pendingTouchColors || null;
                state.variables.touchX = touchingBullet ? touchingBullet.x : 0;
                state.variables.touchY = touchingBullet ? (isPlayerSide ? (canvas.height - touchingBullet.y) : touchingBullet.y) : 0;
                b.wasTouchingBullet = bulletTouching;
            } else {
                state.variables.isTouchBullet = 0;
                state.variables.touchingBullet = 0;
            }
            
            // 初回フレームのみの初期化処理
            if (state.variables.timer === 0) {
                if (b.isLaser && !b.isStretchedLaser && (state.variables.warningTime === undefined || state.variables.warningTime === null)) {
                    state.variables.warningTime = 1.0;
                    state.variables.activeTime = 1.5;
                }
            }
            
            state.variables.timer += dt;
            state.variables.second = (Number(state.variables.second) || 0) + dt;
            state.variables.frame = (Number(state.variables.frame) || 0) + _frameStep;
            if (b._shapeDrawGroup) {
                if (b._shapeDrawGroup.done) {
                    const prevDF = Number(state.variables.drawFrame);
                    const nextDF = (prevDF < 0 || isNaN(prevDF)) ? _frameStep : (prevDF + _frameStep);
                    const prevDS = Number(state.variables.drawSecond);
                    const nextDS = (prevDS < 0 || isNaN(prevDS)) ? dt : (prevDS + dt);
                    state.variables.drawFrame = nextDF;
                    state.variables.shapeFrame = nextDF;
                    state.variables.drawSecond = nextDS;
                    state.variables.drawDone = 1;
                } else {
                    state.variables.drawFrame = -1;
                    state.variables.shapeFrame = -1;
                    state.variables.drawSecond = -1;
                    state.variables.drawDone = 0;
                }
            }
            if (window.currentCardSecond !== undefined) {
                state.variables.cardSecond = window.currentCardSecond;
                state.variables.cardFrame = window.currentCardFrame || 0;
                
                // コア（エミッター）の変数同期（スクリプトで使用する場合のみ実行）
                if (window.needsEmitterSync && b.sharedEmitterState && b.sharedEmitterState.variables) {
                    const vars = b.sharedEmitterState.variables;
                    for (let key in vars) {
                        if (Object.prototype.hasOwnProperty.call(vars, key)) {
                            state.variables['e_' + key] = vars[key];
                            state.variables['emitter_' + key] = vars[key];
                        }
                    }
                }
            } else if (b.sharedEmitterState && b.sharedEmitterState.variables) {
                state.variables.cardSecond = Number(b.sharedEmitterState.variables.cardSecond || b.sharedEmitterState.variables.second || 0);
                state.variables.cardFrame = Number(b.sharedEmitterState.variables.cardFrame || b.sharedEmitterState.variables.frame || 0);
                
                // コア（エミッター）の変数同期（スクリプトで使用する場合のみ実行）
                if (window.needsEmitterSync) {
                    const vars = b.sharedEmitterState.variables;
                    for (let key in vars) {
                        if (Object.prototype.hasOwnProperty.call(vars, key)) {
                            state.variables['e_' + key] = vars[key];
                            state.variables['emitter_' + key] = vars[key];
                        }
                    }
                }
            } else {
                state.variables.cardSecond = state.variables.second;
                state.variables.cardFrame = state.variables.frame;
            }

            if (!hasXTween) {
                state.variables.x = b.x;
            }
            if (!hasYTween) {
                state.variables.y = isPlayerSide ? (canvas.height - b.y) : b.y;
            }
            let initXY = undefined;
            if (window.needsXyCoord) {
                if (!hasXTween && !hasYTween) {
                    state.variables.xy = `${state.variables.x},${state.variables.y}`;
                    initXY = state.variables.xy;
                    state.variables['xy_x'] = state.variables.x;
                    state.variables['xy_y'] = state.variables.y;
                    state.variables['xy.x'] = state.variables.x;
                    state.variables['xy.y'] = state.variables.y;
                } else {
                    initXY = state.variables.xy;
                }
            }
            state.variables.tx = target.x;
            state.variables.ty = isPlayerSide ? (canvas.height - target.y) : target.y;
            const _curBulletShipName = (typeof getPlayerShipType === 'function')
                ? getPlayerShipType()
                : ((typeof player !== 'undefined' && player && player.shipType) ? player.shipType : (window.selectedShipType || 'normal'));
            const _curBulletShotType = (typeof getPlayerShotTypeId === 'function')
                ? getPlayerShotTypeId(_curBulletShipName)
                : 1;
            state.variables.shottype = _curBulletShotType;
            state.variables.shotType = _curBulletShotType;
            state.variables.shipType = _curBulletShipName;
            state.variables.shottypeName = _curBulletShipName;
            const isBulletBoss2 = !isPlayerSide && ((state.bossOwner === 'CPU2') || (typeof cpu2 !== 'undefined' && attacker === cpu2) || (b.sharedEmitterState && b.sharedEmitterState.bossOwner === 'CPU2'));
            const selfBulletBoss = isBulletBoss2 ? (typeof cpu2 !== 'undefined' ? cpu2 : null) : (typeof cpu !== 'undefined' ? cpu : null);
            const partnerBulletBoss = isBulletBoss2 ? (typeof cpu !== 'undefined' ? cpu : null) : (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active ? cpu2 : null);
            if (selfBulletBoss) {
                state.variables.enemyHp = selfBulletBoss.hp;
                state.variables.enemyMaxHp = selfBulletBoss.maxHp;
            } else {
                state.variables.enemyHp = 0;
                state.variables.enemyMaxHp = 0;
            }
            state.variables.boss1Hp = (typeof cpu !== 'undefined' && cpu) ? cpu.hp : 0;
            state.variables.boss1MaxHp = (typeof cpu !== 'undefined' && cpu) ? cpu.maxHp : 0;
            state.variables.boss2Hp = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.hp : 0;
            state.variables.boss2MaxHp = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) ? cpu2.maxHp : 0;
            state.variables.partnerHp = partnerBulletBoss ? partnerBulletBoss.hp : 0;
            state.variables.partnerAlive = state.variables.partnerHp > 0 ? 1 : 0;
            const _bb1x = (typeof cpu !== 'undefined' && cpu) ? cpu.x : 0;
            const _bb1y = (typeof cpu !== 'undefined' && cpu) ? (isPlayerSide ? (canvas.height - cpu.y) : cpu.y) : 0;
            const _hasBB2 = (typeof cpu2 !== 'undefined' && cpu2 && cpu2.active);
            const _bb2x = _hasBB2 ? cpu2.x : _bb1x;
            const _bb2y = _hasBB2 ? (isPlayerSide ? (canvas.height - cpu2.y) : cpu2.y) : _bb1y;
            state.variables.ex1 = _bb1x;
            state.variables.ey1 = _bb1y;
            state.variables.boss1_x = _bb1x;
            state.variables.boss1_y = _bb1y;
            state.variables.exy1 = `${_bb1x},${_bb1y}`;
            state.variables.ex2 = _bb2x;
            state.variables.ey2 = _bb2y;
            state.variables.boss2_x = _bb2x;
            state.variables.boss2_y = _bb2y;
            state.variables.exy2 = `${_bb2x},${_bb2y}`;
            state.variables.partner_x = isBulletBoss2 ? _bb1x : _bb2x;
            state.variables.partner_y = isBulletBoss2 ? _bb1y : _bb2y;
            state.variables.partner_xy = `${state.variables.partner_x},${state.variables.partner_y}`;

            // 送信機（エミッター）の現在位置（差分追従方式で上書きを防ぐ）
            let emitterDx = attacker.x - (b.prevEmitterX !== undefined ? b.prevEmitterX : attacker.x);
            let emitterDy = attacker.y - (b.prevEmitterY !== undefined ? b.prevEmitterY : attacker.y);
            
            if (state.variables.ex === undefined || state.variables.ex === null) {
                state.variables.ex = attacker.x;
                state.variables.ey = isPlayerSide ? (canvas.height - attacker.y) : attacker.y;
            } else {
                state.variables.ex += emitterDx;
                state.variables.ey += isPlayerSide ? -emitterDy : emitterDy;
            }
            state.variables.emitter_x = state.variables.ex;
            state.variables.emitter_y = state.variables.ey;
            
            b.prevEmitterX = attacker.x;
            b.prevEmitterY = attacker.y;

            // スクリプトで使用する場合のみ、Math.sqrt (平方根) 計算を実行して高速化
            if (window.needsDistanceCalc) {
                let dx = target.x - b.x;
                let dy = isPlayerSide ? (b.y - target.y) : (target.y - b.y);
                state.variables.dist = Math.sqrt(dx * dx + dy * dy);
            } else {
                state.variables.dist = 0;
            }
            if (state.variables.speed === undefined || state.variables.speed === null) {
                state.variables.speed = initSpeed;
            }

            if (b.isDestroyed) {
                state.variables.isDestroyed = true;
                state.variables.destroyed = true;
                state.variables.is_destroyed = true;
                state.finished = false;
                state.compiledGenerator = null;
                state.waitTimer = 0;
                state.waitingTweenName = null;
                state.pc = 0;
                state.stack = [];
            }

            const _t2 = performance.now(); // セットアップ完了

            if (!state.finished) {
                // --- AOT コンパイル済みジェネレータパス ---
                if (state.compiledFn) {
                    if (window.DanmakuCompilerRuntime) window.DanmakuCompilerRuntime.currentDt = dt;
                    state.dt = dt;
                    if (!state.compiledGenerator) {
                        window.DanmakuCompilerRuntime._initBulletState = initBulletState;
                        window.DanmakuCompilerRuntime._runCustomBulletScript = runCustomBulletScript;
                        window.DanmakuCompilerRuntime._computeBulletThreatWeight = computeBulletThreatWeight;
                        state.compiledGenerator = state.compiledFn(state, b, attacker, target, window.DanmakuCompilerRuntime);
                    }
                    let effectiveDt = b.isDestroyed ? Math.max(dt, 0.016) : dt;
                    let isWaiting = false;
                    if (state.waitTimer > 0) {
                        if (effectiveDt >= state.waitTimer - 0.0001) {
                            state.waitTimer = 0;
                        } else {
                            state.waitTimer -= effectiveDt;
                            isWaiting = true;
                        }
                    }
                    if (!isWaiting && state.waitingTweenName) {
                        if (state.tweens && state.tweens.some(t => t.name === state.waitingTweenName)) {
                            isWaiting = true;
                        } else {
                            state.waitingTweenName = null;
                        }
                    }
                    
                    if (!isWaiting) {
                        let safetyCounter = 0;
                        while (!state.finished && safetyCounter < 1000) {
                            safetyCounter++;
                            const result = state.compiledGenerator.next();
                            if (result.done) { 
                                state.finished = true;
                                if (!b.isDestroyed && (!b.health || b.health <= 0) && (!state.tweens || state.tweens.length === 0)) {
                                    b.update = null;
                                }
                                break;
                            }
                            if (state.waitTimer > 0 || state.waitingTweenName) {
                                break;
                            }
                        }
                    }
                } else {
                    let effectiveDt = b.isDestroyed ? Math.max(dt, 0.016) : dt;
                    let isWaiting = false;
                    if (state.waitTimer > 0) {
                        if (effectiveDt >= state.waitTimer - 0.0001) {
                            state.waitTimer = 0;
                        } else {
                            state.waitTimer -= effectiveDt;
                            isWaiting = true;
                        }
                    }
                    if (!isWaiting && state.waitingTweenName) {
                        if (state.tweens && state.tweens.some(t => t.name === state.waitingTweenName)) {
                            isWaiting = true;
                        } else {
                            state.waitingTweenName = null;
                        }
                    }
                    
                    if (!isWaiting) {
                        let safetyCounter = 0;
                        let brokeToWait = false;
                        const stack = state.stack;
                        const vars = state.variables;
                        while (safetyCounter < 1000 && !brokeToWait && !state.finished) {
                    safetyCounter++;
                        const stackLen = stack.length;
                        const currentBlocks = stackLen > 0 ? stack[stackLen - 1].blocks : state.blocks;
                        const currentPC = stackLen > 0 ? stack[stackLen - 1].pc : state.pc;
                        
                        if (currentPC >= currentBlocks.length) {
                            if (stackLen > 0) {
                                let loopState = stack[stackLen - 1];
                                if (loopState.forever) {
                                    loopState.pc = 0;
                                    if (!hasDirectWaitInBlocks(loopState.blocks, state.functions)) {
                                        state.waitTimer = Math.max(state.waitTimer || 0, dt || (1/60));
                                        break;
                                    }
                                    continue;
                                } else if (loopState.type === 'while') {
                                    if (evalCondition(loopState.cond || 'false', vars)) {
                                        loopState.pc = 0;
                                        if (!hasDirectWaitInBlocks(loopState.blocks, state.functions)) {
                                            state.waitTimer = Math.max(state.waitTimer || 0, dt || (1/60));
                                            break;
                                        }
                                        continue;
                                    }
                                    stack.pop();
                                    if (stack.length > 0) {
                                        stack[stack.length - 1].pc++;
                                    } else {
                                        state.pc++;
                                    }
                                    continue;
                                } else if (loopState.type === 'func_call') {
                                    state.stack.pop();
                                    restoreFuncFrameParams(state, loopState);
                                    if (state.stack.length > 0) {
                                        state.stack[state.stack.length - 1].pc++;
                                    } else {
                                        state.pc++;
                                    }
                                    continue;
                                } else {
                                    loopState.iterationsLeft--;
                                    if (loopState.iterationsLeft > 0) {
                                        if (loopState.indexVar) {
                                            loopState.index++;
                                            state.variables[loopState.indexVar] = loopState.index;
                                        }
                                        loopState.pc = 0;
                                        continue;
                                    } else {
                                        state.stack.pop();
                                        if (state.stack.length > 0) {
                                            state.stack[state.stack.length - 1].pc++;
                                        } else {
                                            state.pc++;
                                        }
                                        continue;
                                    }
                                }
                            } else {
                                if (b && b.isDestroyed) {
                                    state.finished = true;
                                    break;
                                }
                                // 弾の挙動は、最後まで実行し終えたら自動的に最初からループ実行する
                                // once は弾生（この弾が存在する間）で一度きり — ループしてもリセットしない
                                state.pc = 0;
                                state.waitTimer = Math.max(state.waitTimer || 0, dt || 0.0167); // 1フレーム待機
                                brokeToWait = true;
                                break;
                            }
                        }
                        
                        let block = currentBlocks[currentPC];
                        if (!block) {
                            if (b && b.isDestroyed) {
                                state.finished = true;
                                break;
                            }
                            state.pc = 0;
                            state.waitTimer = Math.max(state.waitTimer || 0, dt || 0.0167);
                            brokeToWait = true;
                            break;
                        }
                        
                        let advancePC = true;
                        switch (block.type) {
                            case 'play_sound': {
                                let name = block.params.soundName || 'shot';
                                if (typeof playSound === 'function') {
                                    playSound(name, true);
                                }
                                break;
                            }
                            case 'wait': {
                                if (b && b.isDestroyed) break;
                                let dur = evalExpr(block.params.duration, state.variables, block, 'duration');
                                state.waitTimer = Math.max(1 / 60, dur);
                                brokeToWait = true;
                                break;
                            }
                            case 'wait_frame':
                            case 'wf': {
                                if (b && b.isDestroyed) break;
                                let framesVal = evalExpr(block.params.frames !== undefined ? block.params.frames : (block.params.duration !== undefined ? block.params.duration : '1'), state.variables, block, 'frames');
                                let fNum = Math.max(1, Number(framesVal) || 1);
                                state.waitTimer = fNum / 60;
                                brokeToWait = true;
                                break;
                            }
                            case 'repeat': {
                                let count = Math.round(evalExpr(block.params.count, state.variables, block, 'count'));
                                let loopCount = Math.max(1, count);
                                if (block.params.indexVar) state.variables[block.params.indexVar] = 0;
                                state.stack.push({
                                    type: 'repeat',
                                    pc: 0,
                                    iterationsLeft: loopCount,
                                    totalIterations: loopCount,
                                    index: 0,
                                    indexVar: block.params.indexVar || null,
                                    forever: false,
                                    blocks: block.children || []
                                });
                                advancePC = false;
                                break;
                            }
                            case 'forever': {
                                if (b && b.isDestroyed) break;
                                state.stack.push({
                                    type: 'forever',
                                    pc: 0,
                                    iterationsLeft: 999999,
                                    forever: true,
                                    blocks: block.children || []
                                });
                                advancePC = false;
                                break;
                            }
                            case 'while': {
                                if (b && b.isDestroyed) break;
                                let condStr = block.params.cond || 'false';
                                if (evalCondition(condStr, state.variables, block, 'cond') && block.children && block.children.length > 0) {
                                    state.stack.push({
                                        type: 'while',
                                        pc: 0,
                                        iterationsLeft: 999999,
                                        forever: false,
                                        cond: condStr,
                                        blocks: block.children || []
                                    });
                                    advancePC = false;
                                }
                                break;
                            }
                            case 'if': {
                                let condStr = block.params.cond || 'x < 10';
                                let isTrue = evalCondition(condStr, state.variables, block, 'cond');
                                
                                if (isTrue && block.children && block.children.length > 0) {
                                    state.stack.push({
                                        type: 'if',
                                        pc: 0,
                                        iterationsLeft: 1,
                                        forever: false,
                                        blocks: block.children
                                    });
                                    advancePC = false;
                                }
                                break;
                            }
                            case 'once': {
                                advancePC = executeOnceBlock(block, state);
                                break;
                            }
                            case 'func_def': {
                                if (block.params && block.params.name) {
                                    state.functions = state.functions || {};
                                    state.functions[String(block.params.name).trim()] = block;
                                }
                                break;
                            }
                            case 'func_call': {
                                advancePC = enterFuncCallBlock(state, block);
                                break;
                            }
                            case 'func_return': {
                                advancePC = executeFuncReturnBlock(state, block);
                                break;
                            }
                            case 'set_laser': {
                                state.variables.warningTime = evalExpr(block.params.warningTime || '1.0', state.variables, block, 'warningTime');
                                state.variables.activeTime = evalExpr(block.params.activeTime || '1.5', state.variables, block, 'activeTime');
                                state.variables.laserWidth = evalExpr(block.params.laserWidth || '12', state.variables, block, 'laserWidth');
                                if (state.variables.laserStartTime === null || state.variables.laserStartTime === undefined) {
                                    state.variables.laserStartTime = state.variables.timer;
                                    b.laserStartX = b.x;
                                    b.laserStartY = b.y;
                                }
                                break;
                            }
                            case 'blend_set': {
                                let mode = block.params.blend || 'lighter';
                                state.variables.blend = mode;
                                state.variables.additive = (mode === 'lighter');
                                if (b) {
                                    b.blend = mode;
                                    b.additive = (mode === 'lighter');
                                }
                                break;
                            }
                            case 'bullet_image_set': {
                                let img = block.params.bulletImage || block.params.value || 'none';
                                if (typeof resolveBulletImageParam === 'function') {
                                    img = resolveBulletImageParam(img, state.variables);
                                } else {
                                    img = String(img).trim().replace(/^['"]|['"]$/g, '');
                                    if (state.variables && state.variables[img] !== undefined) img = state.variables[img];
                                }
                                img = String(img).trim().replace(/^['"]|['"]$/g, '');
                                state.variables.bulletImage = img;
                                state.variables.image = img;
                                if (b) {
                                    b.bulletImage = img;
                                    if (!b.isTrail && typeof isBulletImageKey === 'function' && window.paletteBulletSet && window.paletteBulletSet.has(img)) {
                                        b.bulletType = 'palette';
                                    }
                                }
                                break;
                            }
                            case 'bullet': {
                                let bp = (typeof p !== 'undefined' ? (p.params || p) : (block.params || block));
                                let type = bp.bulletType || 'normal';
                                let isTrail = (type === 'trail');
                                let isLaser = (type === 'laser');
                                let isLife = (type === 'life');
                                let speed = evalExpr(bp.speed !== undefined ? bp.speed : (isLaser ? '0' : '200'), state.variables, block, 'speed');
                                let centerAngle = evalExpr(bp.angle !== undefined ? bp.angle : (state.variables.angle !== undefined ? state.variables.angle : '0'), state.variables, block, 'angle');
                                let bColor = resolveColorParam(bp.color || '#ff3333', state.variables);
                                
                                let ox = evalExpr(bp.offsetX !== undefined ? bp.offsetX : (bp.x !== undefined ? bp.x : '0'), state.variables, block, 'offsetX');
                                let oy = evalExpr(bp.offsetY !== undefined ? bp.offsetY : (bp.y !== undefined ? bp.y : '0'), state.variables, block, 'offsetY');

                                let coordMode = bp.coordMode || ((bp.isAbsolute === 'true' || bp.isAbsolute === true) ? 'absolute' : 'relative');
                                let spawnX, spawnY;
                                if (coordMode === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    let baseX = state.variables.x !== undefined ? state.variables.x : (b ? b.x : attacker.x);
                                    let baseY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : (b ? b.y : attacker.y);
                                    spawnX = baseX + (state.variables.x_offset || 0) + ox;
                                    spawnY = baseY + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                
                                let bRadius = evalExpr(bp.radius || (isTrail ? '8' : '6'), state.variables, block, 'radius');
                                let bHitRadius = bp.hitRadius ? evalExpr(bp.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(bp.bulletImage || bp.image || 'none', state.variables) : (bp.bulletImage || bp.image || 'none'));

                                let lWidth = 20, lLength = 1200, lHitLength = undefined, lOffset = 0, lHitOffset = 0, lWarnT = 1.0, lGrowT = 0.15, lActT = 1.5, lShrinkT = 0.2, lWarnW = 4, lWarnImg = 'whitesimple';
                                if (isLaser) {
                                    let rawLW = bp.laserWidth !== undefined ? bp.laserWidth : (bp.laserwidth !== undefined ? bp.laserwidth : bp.width);
                                    if (rawLW !== undefined && rawLW !== '') {
                                        lWidth = Number(evalExpr(rawLW, state.variables, block, 'laserWidth'));
                                    } else if (bp.radius !== undefined && bp.radius !== '') {
                                        lWidth = Number(bRadius) * 2;
                                    }
                                    if (!Number.isFinite(lWidth) || lWidth <= 0) lWidth = 20;

                                    let rawLL = bp.laserLength !== undefined ? bp.laserLength : (bp.laserlength !== undefined ? bp.laserlength : bp.length);
                                    lLength = (rawLL !== undefined && rawLL !== '') ? Number(evalExpr(rawLL, state.variables, block, 'laserLength')) : 1200;
                                    if (!Number.isFinite(lLength) || lLength < 0) lLength = 1200;

                                    let rawHL = bp.hitLength !== undefined ? bp.hitLength : (bp.hitlength !== undefined ? bp.hitlength : (bp.laserHitLength !== undefined ? bp.laserHitLength : bp.laserhitlength));
                                    if (rawHL !== undefined && rawHL !== '') {
                                        let hlNum = Number(evalExpr(rawHL, state.variables, block, 'hitLength'));
                                        if (Number.isFinite(hlNum)) lHitLength = hlNum < 0.1 ? 0 : hlNum;
                                    }

                                    let rawLO = bp.laserOffset !== undefined ? bp.laserOffset : (bp.laseroffset !== undefined ? bp.laseroffset : (bp.forwardOffset !== undefined ? bp.forwardOffset : bp.forwardoffset));
                                    if (rawLO !== undefined && rawLO !== '') {
                                        let loNum = Number(evalExpr(rawLO, state.variables, block, 'laserOffset'));
                                        if (Number.isFinite(loNum)) lOffset = loNum;
                                    }

                                    let rawHO = bp.hitOffset !== undefined ? bp.hitOffset : (bp.hitoffset !== undefined ? bp.hitoffset : (bp.laserHitOffset !== undefined ? bp.laserHitOffset : (bp.laserhitoffset !== undefined ? bp.laserhitoffset : bp.hitForwardOffset)));
                                    if (rawHO !== undefined && rawHO !== '') {
                                        let hoNum = Number(evalExpr(rawHO, state.variables, block, 'hitOffset'));
                                        if (Number.isFinite(hoNum)) lHitOffset = hoNum;
                                    }

                                    let rawWT = bp.warningTime !== undefined ? bp.warningTime : (bp.warningtime !== undefined ? bp.warningtime : bp.warnTime);
                                    lWarnT = (rawWT !== undefined && rawWT !== '') ? Number(evalExpr(rawWT, state.variables, block, 'warningTime')) : 1.0;
                                    if (!Number.isFinite(lWarnT) || lWarnT < 0) lWarnT = 0;

                                    let rawGT = bp.growTime !== undefined ? bp.growTime : bp.growtime;
                                    lGrowT = (rawGT !== undefined && rawGT !== '') ? Number(evalExpr(rawGT, state.variables, block, 'growTime')) : 0.15;
                                    if (!Number.isFinite(lGrowT) || lGrowT < 0) lGrowT = 0;

                                    let rawAT = bp.activeTime !== undefined ? bp.activeTime : (bp.activetime !== undefined ? bp.activetime : bp.keepTime);
                                    lActT = (rawAT !== undefined && rawAT !== '') ? Number(evalExpr(rawAT, state.variables, block, 'activeTime')) : 1.5;
                                    if (!Number.isFinite(lActT) || lActT < 0) lActT = 0;

                                    let rawST = bp.shrinkTime !== undefined ? bp.shrinkTime : bp.shrinktime;
                                    lShrinkT = (rawST !== undefined && rawST !== '') ? Number(evalExpr(rawST, state.variables, block, 'shrinkTime')) : 0.2;
                                    if (!Number.isFinite(lShrinkT) || lShrinkT < 0) lShrinkT = 0;

                                    let rawWW = bp.warningWidth !== undefined ? bp.warningWidth : (bp.warningwidth !== undefined ? bp.warningwidth : bp.warnWidth);
                                    lWarnW = (rawWW !== undefined && rawWW !== '') ? Number(evalExpr(rawWW, state.variables, block, 'warningWidth')) : 4;
                                    if (!Number.isFinite(lWarnW) || lWarnW <= 0) lWarnW = 4;

                                    let rawWI = bp.warningImage !== undefined ? bp.warningImage : (bp.warningimage !== undefined ? bp.warningimage : bp.warnImage);
                                    if (rawWI !== undefined && rawWI !== '') {
                                        lWarnImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(rawWI, state.variables) : rawWI);
                                    } else {
                                        lWarnImg = 'whitesimple';
                                    }
                                }

                                let countVal = 1;
                                if (bp.way !== undefined && bp.way !== '') {
                                    countVal = Math.max(1, parseInt(evalExpr(bp.way, state.variables, block, 'way')) || 1);
                                } else if (bp.count !== undefined && bp.count !== '') {
                                    countVal = Math.max(1, parseInt(evalExpr(bp.count, state.variables, block, 'count')) || 1);
                                }

                                let hasDistance = (bp.distance !== undefined && bp.distance !== '') || (bp.spread !== undefined && bp.spread !== '');
                                let spreadVal = hasDistance ? Number(evalExpr(bp.distance !== undefined ? bp.distance : bp.spread, state.variables, block, 'distance')) : null;
                                let dType = String(bp.distanceType !== undefined ? bp.distanceType : (bp.distancetype !== undefined ? bp.distancetype : (bp.distance_type !== undefined ? bp.distance_type : 'total'))).toLowerCase();

                                for (let k = 0; k < countVal; k++) {
                                    let curAngle = centerAngle;
                                    if (countVal > 1) {
                                        if (spreadVal === null || isNaN(spreadVal)) {
                                            curAngle = centerAngle + (360 / countVal) * k;
                                        } else if (dType === 'step' || dType === 'each' || dType === 'interval' || dType === 'between') {
                                            curAngle = centerAngle + (k - (countVal - 1) / 2) * spreadVal;
                                        } else {
                                            curAngle = (countVal === 1) ? centerAngle : (centerAngle - spreadVal / 2 + (spreadVal / (countVal - 1)) * k);
                                        }
                                    }

                                    let angleRad = curAngle * Math.PI / 180;
                                    if (isPlayerSide) {
                                        angleRad = -angleRad;
                                    }

                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: Math.cos(angleRad) * speed,
                                        vy: Math.sin(angleRad) * speed,
                                        radius: bRadius,
                                        hitRadius: bHitRadius !== undefined ? bHitRadius : ((isTrail || isLaser) ? undefined : bRadius),
                                        bulletImage: bImg,
                                        team: attacker.team,
                                        color: bColor,
                                        bulletType: type,
                                        customDmg: 20,
                                        isCustom: true,
                                        blend: (bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true || bp.blendMode === 'lighter' || (state && state.variables && (state.variables.blend === 'lighter' || state.variables.additive === true || state.variables.additive === 'true'))) ? 'lighter' : 'source-over',
                                        transparency: Number(evalExpr(bp.transparency !== undefined ? bp.transparency : (bp.alpha !== undefined ? bp.alpha : (bp.opacity !== undefined ? bp.opacity : '0')), state.variables, block, 'transparency')) || 0,
                                        update: null
                                    };
                                    
                                    if (isLaser) {
                                        newBullet.isStretchedLaser = true;
                                        newBullet.laserWidth = lWidth;
                                        newBullet.laserLength = lLength;
                                        newBullet.hitLength = lHitLength;
                                        newBullet.laserOffset = lOffset;
                                        newBullet.hitOffset = lHitOffset;
                                        newBullet.laserAngle = curAngle;
                                        newBullet.warningTime = lWarnT;
                                        newBullet.growTime = lGrowT;
                                        newBullet.activeTime = lActT;
                                        newBullet.shrinkTime = lShrinkT;
                                        newBullet.warningWidth = lWarnW;
                                        newBullet.warningImage = lWarnImg;
                                        newBullet.originOrb = (bp.originOrb !== 'false' && bp.originOrb !== false && bp.originorb !== 'false' && bp.originorb !== false);
                                        newBullet.laserElapsed = 0;
                                        newBullet.laserWarningProgress = 0;
                                        newBullet.laserWidthFactor = (lWarnT > 0) ? 0 : (lGrowT > 0 ? 0 : 1);
                                        newBullet.isWarningLaser = (lWarnT > 0);
                                        newBullet.isLaser = !(lWarnT > 0);
                                    }
                                    if (isTrail) {
                                        newBullet.isTrail = true;
                                        newBullet.growTime = (bp.growTime !== undefined && bp.growTime !== '') ? Number(evalExpr(bp.growTime, state.variables, block, 'growTime')) : 0.2;
                                        newBullet.keepTime = (bp.keepTime !== undefined && bp.keepTime !== '') ? Number(evalExpr(bp.keepTime, state.variables, block, 'keepTime')) : 0.3;
                                        newBullet.shrinkTime = (bp.shrinkTime !== undefined && bp.shrinkTime !== '') ? Number(evalExpr(bp.shrinkTime, state.variables, block, 'shrinkTime')) : 0.5;
                                        newBullet.round = (bp.round !== undefined) ? (bp.round === 'true' || bp.round === true) : true;
                                        newBullet.trailHistory = [];
                                    }
                                    if (isLife) {
                                        newBullet.isLifeBullet = true;
                                        let hpVal = Number(evalExpr(bp.health !== undefined ? bp.health : (bp.hp !== undefined ? bp.hp : '200'), state.variables, block, 'health'));
                                        newBullet.health = !isNaN(hpVal) ? hpVal : 200;
                                        newBullet.maxHealth = newBullet.health;
                                        newBullet.flashTimer = 0;
                                    }
                                    if (bp.destroyResist === 'true' || bp.destroyResist === true || bp.resist === 'true' || bp.resist === true) {
                                        newBullet.destroyResist = true;
                                    }

                                    newBullet.threatWeight = computeBulletThreatWeight(
                                        spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                                    );

                                    let defaultScript = (state.magicCircleScript || []);
                                    let defaultFn = ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null);
                                    let cScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                    let cFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                    let hasScript = (cScript && cScript.length > 0) || !!cFn;
                                    newBullet.bulletState = initBulletState(cScript, speed, curAngle, attacker, target, cFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.bulletScript = cScript;
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.bulletType = type;
                                    if (isTrail) {
                                        newBullet.bulletState.variables.growTime = bp.growTime || '0.2';
                                        newBullet.bulletState.variables.keepTime = bp.keepTime || '0.3';
                                        newBullet.bulletState.variables.shrinkTime = bp.shrinkTime || '0.5';
                                        newBullet.bulletState.variables.round = (bp.round !== undefined) ? String(bp.round) : 'true';
                                    }
                                    if (isLaser) {
                                        newBullet.bulletState.variables.laserWidth = lWidth;
                                        newBullet.bulletState.variables.laserLength = lLength;
                                        newBullet.bulletState.variables.hitLength = lHitLength !== undefined ? lHitLength : '';
                                        newBullet.bulletState.variables.laserOffset = lOffset;
                                        newBullet.bulletState.variables.hitOffset = lHitOffset;
                                        newBullet.bulletState.variables.warningTime = lWarnT;
                                        newBullet.bulletState.variables.growTime = lGrowT;
                                        newBullet.bulletState.variables.activeTime = lActT;
                                        newBullet.bulletState.variables.shrinkTime = lShrinkT;
                                        newBullet.bulletState.variables.warningWidth = lWarnW;
                                        newBullet.bulletState.variables.warningImage = lWarnImg;
                                        newBullet.bulletState.variables.originOrb = newBullet.originOrb;
                                    }
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = bRadius;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : ((isTrail || isLaser) ? '' : bRadius);
                                    newBullet.bulletState.variables.bulletImage = bImg;
                                    newBullet.bulletState.variables.speed = speed;
                                    newBullet.bulletState.variables.angle = curAngle;
                                    newBullet.bulletState.variables.transparency = newBullet.transparency;
                                    newBullet.bulletState.variables.alpha = newBullet.transparency;
                                    if (isLife) {
                                        newBullet.bulletState.variables.health = newBullet.health;
                                        newBullet.bulletState.variables.maxHealth = newBullet.maxHealth;
                                        newBullet.bulletState.variables.hp = newBullet.health;
                                    }
                                    let cVars = (bp.customVars && typeof bp.customVars === 'object') ? bp.customVars : bp;
                                    if (cVars && typeof cVars === 'object') {
                                        for (let cvKey in cVars) {
                                            if (['type', 'bulletType', 'image', 'bulletImage', 'speed', 'angle', 'radius', 'hitRadius', 'coordMode', 'isAbsolute', 'x', 'offsetX', 'y', 'offsetY', 'color', 'health', 'hp', 'life', 'way', 'count', 'distance', 'spread', 'distanceType', 'distancetype', 'distance_type', 'growTime', 'growtime', 'keepTime', 'keeptime', 'shrinkTime', 'shrinktime', 'round', 'laserWidth', 'laserwidth', 'width', 'laserLength', 'laserlength', 'length', 'hitLength', 'hitlength', 'laserHitLength', 'laserhitlength', 'laserOffset', 'laseroffset', 'forwardOffset', 'forwardoffset', 'hitOffset', 'hitoffset', 'laserHitOffset', 'laserhitoffset', 'hitForwardOffset', 'warningTime', 'warningtime', 'warnTime', 'activeTime', 'activetime', 'warningWidth', 'warningwidth', 'warnWidth', 'warningImage', 'warningimage', 'warnImage', 'originOrb', 'originorb', 'muzzleOrb', 'transparency', 'alpha', 'opacity', 'blend', 'blendMode', 'blendmode', 'additive', 'isAdditive', 'customVars', 'id', 'children', 'compiledFn', 'params', 'indent'].includes(cvKey)) continue;
                                            let cvRaw = cVars[cvKey];
                                            if (cvRaw === undefined || cvRaw === null || typeof cvRaw === 'object') continue;
                                            let cvVal = evalExpr(cvRaw, state.variables, block, cvKey);
                                            newBullet.bulletState.variables[cvKey] = cvVal;
                                            newBullet[cvKey] = cvVal;
                                        }
                                    }
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'shape': {
                                let bp = (typeof p !== 'undefined' ? (p.params || p) : (block.params || block));
                                let _shapeRes = window.DanmakuShapes.executeShapeBlock({
                                    bp,
                                    children: block.children,
                                    compiledFn: block.compiledFn,
                                    state,
                                    b,
                                    attacker,
                                    target,
                                    baseAttX: (b ? b.x : attacker.x),
                                    baseAttY: (b ? b.y : attacker.y),
                                    isPlayerSide,
                                    canvas,
                                    resolveColor: (v, vs) => resolveColorParam(v, vs),
                                    initBullet: (s, spd, ang, att, tgt, fn) => initBulletState(s, spd, ang, att, tgt, fn),
                                    runBullet: (cb, cdt, att, tgt) => runCustomBulletScript(cb, cdt, att, tgt),
                                    computeThreat: (sx, sy, vx, vy, tx, ty) => computeBulletThreatWeight(sx, sy, vx, vy, tx, ty)
                                });
                                if (_shapeRes && _shapeRes.brokeToWait) {
                                    brokeToWait = true;
                                }
                                break;
                            }
                            case 'spawn_bullet':
                            case 'spawn_trail':
                            case 'spawn_trail_resist': {
                                let isTrail = block.type === 'spawn_trail' || block.type === 'spawn_trail_resist';
                                let speed = evalExpr(block.params.speed, state.variables, block, 'speed');
                                let angle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let bColor = resolveColorParam(block.params.color, state.variables);
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');

                                let coordMode = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (coordMode === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    let baseX = state.variables.x !== undefined ? state.variables.x : b.x;
                                    let baseY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : b.y;
                                    spawnX = baseX + (state.variables.x_offset || 0) + ox;
                                    spawnY = baseY + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                
                                let bRadius = evalExpr(block.params.radius || (isTrail ? '8' : '6'), state.variables, block, 'radius');
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));

                                let angleRad = angle * Math.PI / 180;
                                if (isPlayerSide) {
                                    angleRad = -angleRad;
                                }

                                let newBullet = {
                                    x: spawnX,
                                    y: spawnY,
                                    startX: spawnX,
                                    startY: spawnY,
                                    vx: Math.cos(angleRad) * speed,
                                    vy: Math.sin(angleRad) * speed,
                                    radius: bRadius,
                                    hitRadius: bHitRadius,
                                    bulletImage: bImg,
                                    team: attacker.team,
                                    color: bColor,
                                    customDmg: 20,
                                    isCustom: true,
                                    update: null
                                };

                                if (block.params.bulletType === 'laser') {
                                    newBullet.isLaser = true;
                                }
                                if (block.params.bulletType === 'trail') {
                                    isTrail = true;
                                }
                                if (isTrail) {
                                    newBullet.isTrail = true;
                                    newBullet.growTime = (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables, block, 'growTime')) : 0.2;
                                    newBullet.keepTime = (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables, block, 'keepTime')) : 0.3;
                                    newBullet.shrinkTime = (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables, block, 'shrinkTime')) : 0.5;
                                    newBullet.round = (block.params.round !== undefined) ? (block.params.round === 'true' || block.params.round === true) : true;
                                    newBullet.trailHistory = [];
                                }
                                if (block.type === 'spawn_trail_resist') {
                                    newBullet.destroyResist = true;
                                }

                                newBullet.threatWeight = computeBulletThreatWeight(
                                    spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                                );

                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                newBullet.bulletState = initBulletState(childScript, speed, angle, attacker, target, childFn);
                                newBullet.bulletState.id = state.id || null;
                                newBullet.bulletState.bulletScript = childScript;
                                newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                newBullet.bulletState.isPlayerSide = isPlayerSide;
                                inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                newBullet.bulletState.variables.bulletType = isTrail ? 'trail' : (block.params.bulletType || 'normal');
                                if (isTrail) {
                                    newBullet.bulletState.variables.growTime = block.params.growTime || '0.2';
                                    newBullet.bulletState.variables.keepTime = block.params.keepTime || '0.3';
                                    newBullet.bulletState.variables.shrinkTime = block.params.shrinkTime || '0.5';
                                    newBullet.bulletState.variables.round = (block.params.round !== undefined) ? String(block.params.round) : 'true';
                                }
                                newBullet.bulletState.variables.color = bColor;
                                newBullet.bulletState.variables.radius = bRadius;
                                newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                newBullet.bulletState.variables.bulletImage = bImg;
                                newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                if (hasScript) {
                                    newBullet.update = (childB, childBDT) => {
                                        runCustomBulletScript(childB, childBDT, attacker, target);
                                    };
                                } else {
                                    newBullet.update = null;
                                }

                                bullets.push(newBullet);
                                break;
                            }
                            case 'spawn_ring': {
                                let speed = evalExpr(block.params.speed, state.variables, block, 'speed');
                                let bColor = resolveColorParam(block.params.color, state.variables);
                                let count = Math.max(1, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables, block, 'count'))));
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');

                                let coordMode = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (coordMode === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                
                                let bRadius = evalExpr(block.params.radius || '6', state.variables, block, 'radius');
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = block.params.bulletImage || 'none';
                                let centerAngle = evalExpr(block.params.angle || '0', state.variables, block, 'angle');

                                for (let k = 0; k < count; k++) {
                                    let angle = centerAngle + (360 / count) * k;
                                    let angleRad = angle * Math.PI / 180;
                                    if (isPlayerSide) {
                                        angleRad = -angleRad;
                                    }
                                    
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: Math.cos(angleRad) * speed,
                                        vy: Math.sin(angleRad) * speed,
                                        radius: bRadius,
                                        hitRadius: bHitRadius,
                                        bulletImage: bImg,
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        update: null
                                    };
                                    
                                    if (block.params.bulletType === 'laser') {
                                        newBullet.isLaser = true;
                                    }
                                    
                                    newBullet.threatWeight = computeBulletThreatWeight(
                                        spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                                    );

                                    let isFromBullet = typeof b !== 'undefined' && b !== null;
                                    let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                    let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                    let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                    let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                    let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                    newBullet.bulletState = initBulletState(childScript, speed, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = bRadius;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.bulletState.variables.bulletImage = bImg;
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'spawn_way': {
                                let speed = evalExpr(block.params.speed, state.variables, block, 'speed');
                                let centerAngle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let bColor = resolveColorParam(block.params.color, state.variables);
                                let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables, block, 'count'))));
                                let spread = evalExpr(block.params.spread || '15', state.variables, block, 'spread');
                                
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');

                                let coordMode = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (coordMode === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                
                                let bRadius = evalExpr(block.params.radius || '6', state.variables, block, 'radius');
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = block.params.bulletImage || 'none';

                                let startAngle = centerAngle - (spread * (count - 1)) / 2;
                                
                                for (let k = 0; k < count; k++) {
                                    let angle = startAngle + spread * k;
                                    let angleRad = angle * Math.PI / 180;
                                    if (isPlayerSide) {
                                        angleRad = -angleRad;
                                    }
                                    
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: Math.cos(angleRad) * speed,
                                        vy: Math.sin(angleRad) * speed,
                                        radius: bRadius,
                                        hitRadius: bHitRadius,
                                        bulletImage: bImg,
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        update: null
                                    };
                                    
                                    if (block.params.bulletType === 'laser') {
                                        newBullet.isLaser = true;
                                    }
                                    
                                    newBullet.threatWeight = computeBulletThreatWeight(
                                        spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y
                                    );

                                    let isFromBullet = typeof b !== 'undefined' && b !== null;
                                    let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                    let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                    let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                    let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                    let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                    newBullet.bulletState = initBulletState(childScript, speed, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = bRadius;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.bulletState.variables.bulletImage = bImg;
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'spawn_beam':
                            case 'spawn_beam_resist': {
                                let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables, block, 'warningTime'));
                                let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables, block, 'activeTime'));
                                let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables, block, 'laserWidth'));
                                let angle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');
                                let cm = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (cm === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bColor = resolveColorParam('#ff3333', state.variables);

                                let angleRad = angle * Math.PI / 180;
                                if (isPlayerSide) angleRad = -angleRad;

                                let newBullet = {
                                    x: spawnX,
                                    y: spawnY,
                                    startX: spawnX,
                                    startY: spawnY,
                                    vx: 0,
                                    vy: 0,
                                    radius: 8,
                                    hitRadius: bHitRadius,
                                    bulletImage: 'none',
                                    team: attacker.team,
                                    color: bColor,
                                    customDmg: 20,
                                    isCustom: true,
                                    isWarningLaser: true,
                                    isLaser: false,
                                    isCustomBeam: false,
                                    laserStartX: spawnX,
                                    laserStartY: spawnY,
                                    update: null
                                };
                                if (block.type === 'spawn_beam_resist') {
                                    newBullet.destroyResist = true;
                                }
                                newBullet.threatWeight = 100;
                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                newBullet.bulletState = initBulletState(childScript, 0, angle, attacker, target, childFn);
                                newBullet.bulletState.id = state.id || null;
                                newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                newBullet.bulletState.bulletScript = childScript;
                                newBullet.bulletState.isPlayerSide = isPlayerSide;
                                inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                newBullet.bulletState.variables.bulletType = 'laser';
                                newBullet.bulletState.variables.warningTime = String(wt);
                                newBullet.bulletState.variables.activeTime = String(at);
                                newBullet.bulletState.variables.laserWidth = String(lw);
                                newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                                newBullet.bulletState.variables.timer = 0;
                                newBullet.bulletState.variables.color = bColor;
                                newBullet.bulletState.variables.radius = 8;
                                newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                if (hasScript) {
                                    newBullet.update = (childB, childBDT) => {
                                        runCustomBulletScript(childB, childBDT, attacker, target);
                                    };
                                } else {
                                    newBullet.update = null;
                                }
                                bullets.push(newBullet);
                                break;
                            }
                            case 'spawn_laser_way':
                            case 'spawn_laser_way_resist': {
                                let speed = evalExpr(block.params.speed || '200', state.variables, block, 'speed');
                                let centerAngle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let bColor = resolveColorParam(block.params.color || '#ff3333', state.variables);
                                let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables, block, 'count'))));
                                let spread = evalExpr(block.params.spread || '45', state.variables, block, 'spread');
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');
                                let cm = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (cm === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                let bRadius = evalExpr(block.params.radius || '6', state.variables, block, 'radius');
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));
                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                for (let k = 0; k < count; k++) {
                                    let angle = startAngle + spread * k;
                                    let angleRad = angle * Math.PI / 180;
                                    if (isPlayerSide) angleRad = -angleRad;
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: Math.cos(angleRad) * speed,
                                        vy: Math.sin(angleRad) * speed,
                                        radius: bRadius,
                                        hitRadius: bHitRadius,
                                        bulletImage: bImg,
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        isTrail: true,
                                        trailHistory: [],
                                        growTime: (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables, block, 'growTime')) : 0.2,
                                        keepTime: (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables, block, 'keepTime')) : 0.3,
                                        shrinkTime: (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables, block, 'shrinkTime')) : 0.5,
                                        round: block.params.round !== 'false' && block.params.round !== false,
                                        update: null
                                    };
                                    if (block.type === 'spawn_laser_way_resist') {
                                        newBullet.destroyResist = true;
                                    }
                                    newBullet.threatWeight = computeBulletThreatWeight(spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y);
                                    newBullet.bulletState = initBulletState(childScript, speed, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = bRadius;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.bulletState.variables.growTime = newBullet.growTime;
                                    newBullet.bulletState.variables.keepTime = newBullet.keepTime;
                                    newBullet.bulletState.variables.shrinkTime = newBullet.shrinkTime;
                                    newBullet.bulletState.variables.bulletImage = bImg;
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'spawn_laser_ring':
                            case 'spawn_laser_ring_resist': {
                                let speed = evalExpr(block.params.speed || '200', state.variables, block, 'speed');
                                let centerAngle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let bColor = resolveColorParam(block.params.color || '#ff3333', state.variables);
                                let count = Math.max(3, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables, block, 'count'))));
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');
                                let cm = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (cm === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                let bRadius = evalExpr(block.params.radius || '6', state.variables, block, 'radius');
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bImg = (typeof resolveBulletImageParam === 'function' ? resolveBulletImageParam(block.params.bulletImage || block.params.image || 'none', state.variables) : (block.params.bulletImage || block.params.image || 'none'));
                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                for (let k = 0; k < count; k++) {
                                    let angle = centerAngle + (360 / count) * k;
                                    let angleRad = angle * Math.PI / 180;
                                    if (isPlayerSide) angleRad = -angleRad;
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: Math.cos(angleRad) * speed,
                                        vy: Math.sin(angleRad) * speed,
                                        radius: bRadius,
                                        hitRadius: bHitRadius,
                                        bulletImage: bImg,
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        isTrail: true,
                                        trailHistory: [],
                                        growTime: (block.params.growTime !== undefined && block.params.growTime !== '') ? Number(evalExpr(block.params.growTime, state.variables, block, 'growTime')) : 0.2,
                                        keepTime: (block.params.keepTime !== undefined && block.params.keepTime !== '') ? Number(evalExpr(block.params.keepTime, state.variables, block, 'keepTime')) : 0.3,
                                        shrinkTime: (block.params.shrinkTime !== undefined && block.params.shrinkTime !== '') ? Number(evalExpr(block.params.shrinkTime, state.variables, block, 'shrinkTime')) : 0.5,
                                        round: block.params.round !== 'false' && block.params.round !== false,
                                        update: null
                                    };
                                    if (block.type === 'spawn_laser_ring_resist') {
                                        newBullet.destroyResist = true;
                                    }
                                    newBullet.threatWeight = computeBulletThreatWeight(spawnX, spawnY, newBullet.vx, newBullet.vy, target.x, target.y);
                                    newBullet.bulletState = initBulletState(childScript, speed, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = bRadius;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.bulletState.variables.growTime = newBullet.growTime;
                                    newBullet.bulletState.variables.keepTime = newBullet.keepTime;
                                    newBullet.bulletState.variables.shrinkTime = newBullet.shrinkTime;
                                    newBullet.bulletState.variables.bulletImage = bImg;
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'spawn_beam_way':
                            case 'spawn_beam_way_resist': {
                                let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables, block, 'warningTime'));
                                let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables, block, 'activeTime'));
                                let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables, block, 'laserWidth'));
                                let centerAngle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let count = Math.max(1, Math.min(CUSTOM_SPAWN_WAY_MAX_COUNT, parseInt(evalExpr(block.params.count || '3', state.variables, block, 'count'))));
                                let spread = evalExpr(block.params.spread || '45', state.variables, block, 'spread');
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');
                                let cm = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (cm === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bColor = resolveColorParam('#ff3333', state.variables);
                                let startAngle = centerAngle - (spread * (count - 1)) / 2;
                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                for (let k = 0; k < count; k++) {
                                    let angle = startAngle + spread * k;
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: 0,
                                        vy: 0,
                                        radius: 8,
                                        hitRadius: bHitRadius,
                                        bulletImage: 'none',
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        isWarningLaser: true,
                                        isLaser: false,
                                        isCustomBeam: false,
                                        laserStartX: spawnX,
                                        laserStartY: spawnY,
                                        update: null
                                    };
                                    if (block.type === 'spawn_beam_way_resist') {
                                        newBullet.destroyResist = true;
                                    }
                                    newBullet.threatWeight = 100;
                                    newBullet.bulletState = initBulletState(childScript, 0, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.bulletType = 'laser';
                                    newBullet.bulletState.variables.warningTime = String(wt);
                                    newBullet.bulletState.variables.activeTime = String(at);
                                    newBullet.bulletState.variables.laserWidth = String(lw);
                                    newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                                    newBullet.bulletState.variables.timer = 0;
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = 8;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'spawn_beam_ring':
                            case 'spawn_beam_ring_resist': {
                                let wt = Number(evalExpr(block.params.warningTime || '1.0', state.variables, block, 'warningTime'));
                                let at = Number(evalExpr(block.params.activeTime || '1.5', state.variables, block, 'activeTime'));
                                let lw = Number(evalExpr(block.params.laserWidth || '12', state.variables, block, 'laserWidth'));
                                let centerAngle = evalExpr(block.params.angle || 'angle', state.variables, block, 'angle');
                                let count = Math.max(3, Math.min(CUSTOM_SPAWN_RING_MAX_COUNT, parseInt(evalExpr(block.params.count || '12', state.variables, block, 'count'))));
                                let ox = evalExpr(block.params.offsetX || '0', state.variables, block, 'offsetX');
                                let oy = evalExpr(block.params.offsetY || '0', state.variables, block, 'offsetY');
                                let cm = block.params.coordMode || 'relative';
                                let spawnX, spawnY;
                                if (cm === 'absolute') {
                                    spawnX = ox;
                                    spawnY = isPlayerSide ? (canvas.height - oy) : oy;
                                } else {
                                    spawnX = b.x + (state.variables.x_offset || 0) + ox;
                                    spawnY = b.y + (state.variables.y_offset || 0) + (isPlayerSide ? -oy : oy);
                                }
                                let bHitRadius = block.params.hitRadius ? evalExpr(block.params.hitRadius, state.variables, block, 'hitRadius') : undefined;
                                if (bHitRadius !== undefined) {
                                    let hrNum = Number(bHitRadius);
                                    if (!isNaN(hrNum) && hrNum < 0.1) bHitRadius = 0;
                                }
                                let bColor = resolveColorParam('#ff3333', state.variables);
                                let isFromBullet = typeof b !== 'undefined' && b !== null;
                                let defaultScript = isFromBullet ? (state.magicCircleScript || []) : (state.bulletScript || []);
                                let defaultFn = isFromBullet ? ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_magic'] : null) : ((window.compiledDanmaku && state.id) ? window.compiledDanmaku[state.id + '_bullet'] : (state.compiledFn || null));
                                let childScript = (block.children && block.children.length > 0) ? block.children : defaultScript;
                                let childFn = (block.children && block.children.length > 0) ? (block.compiledFn || null) : defaultFn;
                                let hasScript = (childScript && childScript.length > 0) || !!childFn;
                                for (let k = 0; k < count; k++) {
                                    let angle = centerAngle + (360 / count) * k;
                                    let newBullet = {
                                        x: spawnX,
                                        y: spawnY,
                                        startX: spawnX,
                                        startY: spawnY,
                                        vx: 0,
                                        vy: 0,
                                        radius: 8,
                                        hitRadius: bHitRadius,
                                        bulletImage: 'none',
                                        team: attacker.team,
                                        color: bColor,
                                        customDmg: 20,
                                        isCustom: true,
                                        isWarningLaser: true,
                                        isLaser: false,
                                        isCustomBeam: false,
                                        laserStartX: spawnX,
                                        laserStartY: spawnY,
                                        update: null
                                    };
                                    if (block.type === 'spawn_beam_ring_resist') {
                                        newBullet.destroyResist = true;
                                    }
                                    newBullet.threatWeight = 100;
                                    newBullet.bulletState = initBulletState(childScript, 0, angle, attacker, target, childFn);
                                    newBullet.bulletState.id = state.id || null;
                                    newBullet.bulletState.magicCircleScript = state.magicCircleScript || [];
                                    newBullet.bulletState.bulletScript = childScript;
                                    newBullet.bulletState.isPlayerSide = isPlayerSide;
                                    inheritEmitterVariablesToBullet(state, newBullet.bulletState);
                                    newBullet.bulletState.variables.bulletType = 'laser';
                                    newBullet.bulletState.variables.warningTime = String(wt);
                                    newBullet.bulletState.variables.activeTime = String(at);
                                    newBullet.bulletState.variables.laserWidth = String(lw);
                                    newBullet.bulletState.variables.laserStartTime = state.variables.timer;
                                    newBullet.bulletState.variables.timer = 0;
                                    newBullet.bulletState.variables.color = bColor;
                                    newBullet.bulletState.variables.radius = 8;
                                    newBullet.bulletState.variables.hitRadius = bHitRadius !== undefined ? bHitRadius : '';
                                    newBullet.sharedEmitterState = state.sharedEmitterState || state;
                                    if (hasScript) {
                                        newBullet.update = (childB, childBDT) => {
                                            runCustomBulletScript(childB, childBDT, attacker, target);
                                        };
                                    } else {
                                        newBullet.update = null;
                                    }
                                    bullets.push(newBullet);
                                }
                                break;
                            }
                            case 'shared_var': {
                                let varName = block.params.name;
                                let val = evalValue(block.params.value, state.variables, block, 'value');
                                setScriptVariable(state, varName, val, !!block.params.isConst, true);
                                break;
                            }
                            case 'const_var':
                            case 'set_var': {
                                let varName = block.params.name;
                                let val = evalValue(block.params.value, state.variables, block, 'value');
                                setScriptVariable(state, varName, val, block.type === 'const_var');
                                if (b && (varName === 'image' || varName === 'bulletImage')) {
                                    let cleanVal = String(val).trim().replace(/^['"]|['"]$/g, '');
                                    b.bulletImage = cleanVal;
                                    if (!b.isTrail && typeof isBulletImageKey === 'function' && window.paletteBulletSet && window.paletteBulletSet.has(cleanVal)) {
                                        b.bulletType = 'palette';
                                    }
                                }
                                break;
                            }
                            case 'change_var': {
                                let varName = block.params.name;
                                let val = evalExpr(block.params.value, state.variables, block, 'value');
                                let delta = block.params.op === '-' ? -val : val;
                                let before = getScriptVariable(state.variables, varName);
                                if (!isScriptVarConst(state, varName)) {
                                    const hpBoss = (state.bossOwner === 'CPU2' && typeof cpu2 !== 'undefined' && cpu2) ? cpu2 : ((typeof cpu !== 'undefined' && cpu) ? cpu : null);
                                    let curHp = (varName === 'enemyHp' || varName === 'enemy_hp' || varName === 'bossHp' || varName === 'boss_hp') && hpBoss ? hpBoss.hp : (Number(getScriptVariable(state.variables, varName)) || 0);
                                    let newVal = curHp + delta;
                                    setScriptVariable(state, varName, newVal, false);
                                }
                                if (shouldLog) console.log(`[DEBUG] Bullet #${b.bulletDebugId} change_var: ${varName} ${block.params.op === '-' ? '-=' : '+='} ${val} (before: ${before}, after: ${getScriptVariable(state.variables, varName)})`);
                                break;
                            }
                            case 'floor_var': {
                                let varName = block.params.name || block.params.var || 'speed';
                                if (!isScriptVarConst(state, varName)) {
                                    const hpBoss = (state.bossOwner === 'CPU2' && typeof cpu2 !== 'undefined' && cpu2) ? cpu2 : ((typeof cpu !== 'undefined' && cpu) ? cpu : null);
                                    let curHp = (varName === 'enemyHp' || varName === 'enemy_hp' || varName === 'bossHp' || varName === 'boss_hp') && hpBoss ? hpBoss.hp : (Number(getScriptVariable(state.variables, varName)) || 0);
                                    let newVal = Math.floor(curHp);
                                    setScriptVariable(state, varName, newVal, false);
                                }
                                break;
                            }
                            case 'aim_from_enemy': {
                                let ox = (state && state.variables && state.variables.x_offset) ? (Number(state.variables.x_offset) || 0) : 0;
                                let oy = (state && state.variables && state.variables.y_offset) ? (Number(state.variables.y_offset) || 0) : 0;
                                let enemyX = ((attacker && attacker['x'] !== undefined) ? attacker['x'] : ((typeof cpu !== 'undefined' && cpu) ? cpu['x'] : (Number(state.variables.ex) || 0))) + ox;
                                let enemyY = ((attacker && attacker['y'] !== undefined) ? attacker['y'] : ((typeof cpu !== 'undefined' && cpu) ? cpu['y'] : (Number(state.variables.ey) || 0))) + oy;
                                let targetObj = target || (typeof player !== 'undefined' ? player : { x: 0, y: 0 });
                                let targetX = targetObj.x;
                                let targetY = targetObj.y;
                                let dx = targetX - enemyX;
                                let dy = isPlayerSide ? (enemyY - targetY) : (targetY - enemyY);
                                state.variables.angle = Math.atan2(dy, dx) * 180 / Math.PI;
                                break;
                            }
                            case 'aim_at_target': {
                                let dx = target.x - b.x;
                                let dy = isPlayerSide ? (b.y - target.y) : (target.y - b.y);
                                state.variables.angle = Math.atan2(dy, dx) * 180 / Math.PI;
                                break;
                            }
                            case 'aim_at_coord': {
                                let txRawB = evalExpr(block.params.targetX || '0', state.variables, block, 'targetX');
                                let tyRawB = evalExpr(block.params.targetY || '0', state.variables, block, 'targetY');
                                let txAbsB = Number(txRawB) || 0;
                                let tyAbsB = isPlayerSide ? (canvas.height - (Number(tyRawB) || 0)) : (Number(tyRawB) || 0);
                                let curX = state.variables.x !== undefined ? state.variables.x : b.x;
                                let curY = state.variables.y !== undefined ? (isPlayerSide ? canvas.height - state.variables.y : state.variables.y) : b.y;
                                let dxB = txAbsB - curX;
                                let dyB = isPlayerSide ? (curY - tyAbsB) : (tyAbsB - curY);
                                state.variables.angle = Math.atan2(dyB, dxB) * 180 / Math.PI;
                                break;
                            }
                            case 'speed_scale': {
                                advancePC = applySpeedScaleBlock(block, state);
                                break;
                            }
                            case 'homing': {
                                let turnSpeed = evalExpr(block.params.turnSpeed || '90', state.variables, block, 'turnSpeed');
                                let dx = target.x - b.x;
                                let dy = isPlayerSide ? (b.y - target.y) : (target.y - b.y);
                                let targetAngle = Math.atan2(dy, dx) * 180 / Math.PI;
                                
                                let diff = targetAngle - state.variables.angle;
                                diff = ((diff + 180) % 360 + 360) % 360 - 180;
                                
                                let step = turnSpeed * dt;
                                if (Math.abs(diff) < step) {
                                    state.variables.angle = targetAngle;
                                } else {
                                    state.variables.angle += Math.sign(diff) * step;
                                }
                                break;
                            }
                            case 'bounce': {
                                let x = state.variables.x !== undefined ? state.variables.x : (b ? b.x : 0);
                                let y = state.variables.y !== undefined ? state.variables.y : (b ? b.y : 0);
                                let angle = Number(state.variables.angle) || 0;
                                let bounced = false;
                                if (x < 10 && Math.cos(angle * Math.PI / 180) < 0) {
                                    angle = 180 - angle;
                                    x = 10;
                                    if (b) b.x = 10;
                                    bounced = true;
                                }
                                if (x > PLAY_WIDTH - 10 && Math.cos(angle * Math.PI / 180) > 0) {
                                    angle = 180 - angle;
                                    x = PLAY_WIDTH - 10;
                                    if (b) b.x = PLAY_WIDTH - 10;
                                    bounced = true;
                                }
                                if (y < 10 && Math.sin(angle * Math.PI / 180) < 0) {
                                    angle = -angle;
                                    y = 10;
                                    if (b) b.y = 10;
                                    bounced = true;
                                }
                                state.variables.x = x;
                                state.variables.y = y;
                                state.variables.angle = ((angle % 360) + 360) % 360;
                                if (bounced) {
                                    state.variables.isBounced = 1;
                                    if (b) {
                                        let finalRad = state.variables.angle * Math.PI / 180;
                                        if (state.isPlayerSide) finalRad = -finalRad;
                                        let spd = Number(state.variables.speed) || Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                        b.vx = Math.cos(finalRad) * spd;
                                        b.vy = Math.sin(finalRad) * spd;
                                    }
                                }
                                break;
                            }
                            case 'bounce_all': {
                                let x = state.variables.x !== undefined ? state.variables.x : (b ? b.x : 0);
                                let y = state.variables.y !== undefined ? state.variables.y : (b ? b.y : 0);
                                let angle = Number(state.variables.angle) || 0;
                                let bounced = false;
                                if (x < 10 && Math.cos(angle * Math.PI / 180) < 0) {
                                    angle = 180 - angle;
                                    x = 10;
                                    if (b) b.x = 10;
                                    bounced = true;
                                }
                                if (x > PLAY_WIDTH - 10 && Math.cos(angle * Math.PI / 180) > 0) {
                                    angle = 180 - angle;
                                    x = PLAY_WIDTH - 10;
                                    if (b) b.x = PLAY_WIDTH - 10;
                                    bounced = true;
                                }
                                if (y < 10 && Math.sin(angle * Math.PI / 180) < 0) {
                                    angle = -angle;
                                    y = 10;
                                    if (b) b.y = 10;
                                    bounced = true;
                                }
                                let bottomLimit = (typeof canvas !== 'undefined' && canvas) ? canvas.height - 10 : 886;
                                if (y > bottomLimit && Math.sin(angle * Math.PI / 180) > 0) {
                                    angle = -angle;
                                    y = bottomLimit;
                                    if (b) b.y = bottomLimit;
                                    bounced = true;
                                }
                                state.variables.x = x;
                                state.variables.y = y;
                                state.variables.angle = ((angle % 360) + 360) % 360;
                                if (bounced) {
                                    state.variables.isBounced = 1;
                                    if (b) {
                                        let finalRad = state.variables.angle * Math.PI / 180;
                                        if (state.isPlayerSide) finalRad = -finalRad;
                                        let spd = Number(state.variables.speed) || Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                                        b.vx = Math.cos(finalRad) * spd;
                                        b.vy = Math.sin(finalRad) * spd;
                                    }
                                }
                                break;
                            }
                            case 'to_front': {
                                if (b && window.requestBulletLayerChange) {
                                    window.requestBulletLayerChange(b, 'front');
                                }
                                break;
                            }
                            case 'to_back': {
                                if (b && window.requestBulletLayerChange) {
                                    window.requestBulletLayerChange(b, 'back');
                                }
                                break;
                            }
                            case 'advance': {
                                let dist = evalExpr(block.params.distance || '50', state.variables, block, 'distance');
                                let rad = (Number(state.variables.angle) || 0) * Math.PI / 180;
                                state.variables.x = (Number(state.variables.x) || 0) + Math.cos(rad) * dist;
                                state.variables.y = (Number(state.variables.y) || 0) + Math.sin(rad) * dist;
                                break;
                            }
                            case 'tween_angle':
                            case 'tween_angle_wait': {
                                let varName = 'angle';
                                let fromVal = evalExpr(block.params.from || '0', state.variables);
                                let toVal = evalExpr(block.params.to || '360', state.variables);
                                let duration = evalExpr(block.params.duration || '1', state.variables);
                                let mode = block.params.mode || 'seconds';
                                if (mode === 'frames') duration = Math.max(1, duration);
                                else duration = Math.max(0.001, duration);
                                
                                if (!state.tweens) state.tweens = [];
                                state.tweens = state.tweens.filter(t => t.name !== varName);
                                
                                state.tweens.push({
                                    name: varName,
                                    mode: mode,
                                    from: fromVal,
                                    to: toVal,
                                    total: duration,
                                    elapsed: 0,
                                    easing: block.params.easing || 'linear',
                                    isAngleTween: true,
                                    rotMode: block.params.rotMode || 'shortest'
                                });
                                
                                if (block.type === 'tween_angle_wait') {
                                    state.waitingTweenName = varName;
                                }
                                break;
                            }
                            case 'tween_var':
                            case 'tween_var_wait': {
                                let varName = block.params.name || 'angle';
                                let isMultiVar = varName.includes(',');
                                
                                let fromVal, toVal;
                                if (isMultiVar) {
                                    let fromParts = (block.params.from || '').split(',').map(p => evalExpr(p.trim(), state.variables, block, 'from'));
                                    let toParts = (block.params.to || '').split(',').map(p => evalExpr(p.trim(), state.variables, block, 'to'));
                                    fromVal = `${fromParts[0] || 0},${fromParts[1] || 0}`;
                                    toVal = `${toParts[0] || 0},${toParts[1] || 0}`;
                                } else {
                                    fromVal = evalExpr(block.params.from, state.variables, block, 'from');
                                    toVal   = evalExpr(block.params.to,   state.variables, block, 'to');
                                }

                                let mode    = block.params.mode || 'seconds';
                                if (!state.tweens) state.tweens = [];
                                state.tweens = state.tweens.filter(t => t.name !== varName);

                                if (typeof toVal === 'string' && toVal.includes(',')) {
                                    let toParts = toVal.split(',').map(p => parseFloat(p.trim()));
                                    let fromParts = String(fromVal).split(',').map(p => parseFloat(p.trim()));
                                    if (toParts.length === 2 && fromParts.length === 2 && !isNaN(toParts[0]) && !isNaN(toParts[1]) && !isNaN(fromParts[0]) && !isNaN(fromParts[1])) {
                                        setScriptVariable(state, varName, fromVal, false);
                                        if (mode === 'step' || mode === 'vecstep') {
                                            let stepVal = evalExpr(block.params.stepVal || block.params.value || '5', state.variables, block, 'stepVal');
                                            if (mode === 'vecstep') {
                                                state.tweens.push({
                                                    name: varName,
                                                    isCoordPair: true,
                                                    isStep: true,
                                                    isVecStep: true,
                                                    fromX: fromParts[0],
                                                    toX: toParts[0],
                                                    fromY: fromParts[1],
                                                    toY: toParts[1],
                                                    stepVal: stepVal,
                                                    mode,
                                                    total: 1,
                                                    elapsed: 0
                                                });
                                            } else {
                                                let stepX = stepVal;
                                                let stepY = stepVal;
                                                if (fromParts[0] > toParts[0] && stepX > 0) stepX = -stepX;
                                                if (fromParts[1] > toParts[1] && stepY > 0) stepY = -stepY;
                                                if (fromParts[0] === toParts[0]) stepX = 0;
                                                if (fromParts[1] === toParts[1]) stepY = 0;

                                                state.tweens.push({
                                                    name: varName,
                                                    isCoordPair: true,
                                                    isStep: true,
                                                    isVecStep: false,
                                                    fromX: fromParts[0],
                                                    toX: toParts[0],
                                                    fromY: fromParts[1],
                                                    toY: toParts[1],
                                                    stepX: stepX,
                                                    stepY: stepY,
                                                    mode,
                                                    total: 1,
                                                    elapsed: 0
                                                });
                                            }
                                        } else {
                                            let total = evalExpr(block.params.duration || '1', state.variables, block, 'duration');
                                            if (mode === 'frames') total = Math.max(1, total);
                                            else total = Math.max(0.001, total);
                                            state.tweens.push({
                                                name: varName,
                                                isCoordPair: true,
                                                isStep: false,
                                                fromX: fromParts[0],
                                                toX: toParts[0],
                                                fromY: fromParts[1],
                                                toY: toParts[1],
                                                mode,
                                                total,
                                                elapsed: 0,
                                                easing: block.params.easing || 'linear'
                                            });
                                        }
                                        setScriptVariable(state, varName, fromVal, false);
                                        if (block.type === 'tween_var_wait') {
                                            state.waitingTweenName = varName;
                                        }
                                    }
                                } else {
                                    if (mode === 'step') {
                                        let stepVal = evalExpr(block.params.stepVal || '5', state.variables, block, 'stepVal');
                                        if (fromVal > toVal && stepVal > 0) stepVal = -stepVal;
                                        setScriptVariable(state, varName, fromVal, false);
                                        state.tweens.push({ name: varName, to: toVal, mode: 'step', stepVal });
                                    } else {
                                        let total = evalExpr(block.params.duration || '1', state.variables, block, 'duration');
                                        if (mode === 'frames') total = Math.max(1, total);
                                        else total = Math.max(0.001, total);
                                        let fNum = Number(fromVal);
                                        if (isNaN(fNum)) fNum = 0;
                                        let tNum = Number(toVal);
                                        if (isNaN(tNum)) tNum = 0;
                                        setScriptVariable(state, varName, fNum, false);
                                        state.tweens.push({ name: varName, from: fNum, to: tNum, mode, total, elapsed: 0, easing: block.params.easing || 'linear' });
                                    }
                                    if (block.type === 'tween_var_wait') {
                                        state.waitingTweenName = varName;
                                    }
                                }
                                break;
                            }
                        }
                        
                        if (advancePC) {
                            if (state.stack.length > 0) {
                                state.stack[state.stack.length - 1].pc++;
                            } else {
                                state.pc++;
                            }
                        }
                        
                        if (state.waitTimer > 0 || state.waitingTweenName) {
                            break;
                        }
                    } // ループ終了
                    
                    if (b && b.isDestroyed) {
                        state.finished = true;
                    }
                    }
                } // else (インタプリタフォールバック)
            }
            
            const _t3 = performance.now(); // スクリプト実行完了

            // Physics update
            let finalAngleRad = state.variables.angle * Math.PI / 180;
            if (isPlayerSide) {
                finalAngleRad = -finalAngleRad;
            }
            b.vx = Math.cos(finalAngleRad) * state.variables.speed;
            b.vy = Math.sin(finalAngleRad) * state.variables.speed;
            if (hasXTween) {
                b.vx = 0;
            }
            if (hasYTween) {
                b.vy = 0;
            }
            
            // Sync mutated coordinates
            // xy の変更を x, y に同期 (開始時の initXY から明示的に変化した時のみ同期することで、x や y 単体を個別に変更した際に古い xy でリセットされるのを防ぐ)
            if (state.variables.xy !== initXY) {
                let xyParts = String(state.variables.xy).split(',').map(p => parseFloat(p.trim()));
                if (xyParts.length === 2 && !isNaN(xyParts[0]) && !isNaN(xyParts[1])) {
                    state.variables.x = xyParts[0];
                    state.variables.y = xyParts[1];
                    state.variables['xy_x'] = xyParts[0];
                    state.variables['xy_y'] = xyParts[1];
                    state.variables['xy.x'] = xyParts[0];
                    state.variables['xy.y'] = xyParts[1];
                }
            }

            let xChanged = false;
            let yChanged = false;
            let speedChanged = false;
            let angleChanged = false;

            if (state.variables.x !== undefined) {
                if (Math.abs(state.variables.x - initX) > 0.001 || hasXTween) {
                    b.x = state.variables.x;
                    xChanged = true;
                }
            }
            if (state.variables.y !== undefined) {
                let targetY = isPlayerSide ? (canvas.height - state.variables.y) : state.variables.y;
                let originalY = isPlayerSide ? (canvas.height - initY) : initY;
                if (Math.abs(targetY - originalY) > 0.001 || hasYTween) {
                    b.y = targetY;
                    yChanged = true;
                }
            }
            let currentSpeed = Number(state.variables.speed) || 0;
            if (Math.abs(currentSpeed - initSpeed) > 0.001) {
                speedChanged = true;
            }
            let currentAngle = Number(state.variables.angle) || 0;
            if (Math.abs(currentAngle - initAngle) > 0.001) {
                angleChanged = true;
            }
            if (state.variables.isBounced) {
                angleChanged = true;
            }

            if (shouldLog) {
                console.log(`[DEBUG] Bullet #${b.bulletDebugId} FrameSyncEnd - color: ${state.variables.color}, speed (start: ${initSpeed}, current: ${state.variables.speed}), angle (start: ${initAngle}, current: ${state.variables.angle}), vx: ${b.vx}, vy: ${b.vy}`);
            }

            if (xChanged || yChanged || speedChanged || angleChanged || b.laserMoved) {
                b.laserMoved = true;
            }
            
            // Sync custom variables to bullet physics properties（O(1)直接参照＆型判定による高速化）
            const vars = state.variables;
            let vGrowTime = vars.growTime !== undefined ? vars.growTime : vars.growtime;
            if (vGrowTime !== undefined) {
                b.growTime = (typeof vGrowTime === 'number' ? vGrowTime : parseFloat(vGrowTime)) || 0.2;
            }
            let vKeepTime = vars.keepTime !== undefined ? vars.keepTime : vars.keeptime;
            if (vKeepTime !== undefined) {
                b.keepTime = (typeof vKeepTime === 'number' ? vKeepTime : parseFloat(vKeepTime)) || 0.3;
            }
            let vShrinkTime = vars.shrinkTime !== undefined ? vars.shrinkTime : vars.shrinktime;
            if (vShrinkTime !== undefined) {
                b.shrinkTime = (typeof vShrinkTime === 'number' ? vShrinkTime : parseFloat(vShrinkTime)) || 0.5;
            }
            let vRound = vars.round;
            if (vRound !== undefined) {
                b.round = (vRound === 'true' || vRound === true);
            }
            let vBulletType = vars.bulletType !== undefined ? vars.bulletType : vars.bullettype;
            if (vBulletType !== undefined) {
                b.bulletType = vBulletType;
                if (vBulletType === 'laser') {
                    if (!b.isStretchedLaser) {
                        b.isLaser = true;
                    }
                    b.isTrail = false;
                } else if (vBulletType === 'trail') {
                    b.isTrail = true;
                    b.isLaser = false;
                    b.isStretchedLaser = false;
                    if (!b.trailHistory) b.trailHistory = [];
                } else {
                    b.isLaser = false;
                    b.isStretchedLaser = false;
                    b.isTrail = false;
                }
            }
            let vBulletImage = vars.bulletImage !== undefined ? vars.bulletImage : (vars.image !== undefined ? vars.image : vars.bulletimage);
            if (vBulletImage !== undefined) {
                if (vBulletImage !== state._lastRawImg) {
                    state._lastRawImg = vBulletImage;
                    state._cleanImg = String(vBulletImage).trim().replace(/^['"]|['"]$/g, '');
                }
                b.bulletImage = state._cleanImg;
            }
            let vColor = vars.color;
            if (vColor !== undefined) {
                b.color = vColor;
            }
            let vBlend = vars.blend !== undefined ? vars.blend : (vars.blendMode !== undefined ? vars.blendMode : vars.blendmode);
            if (vBlend !== undefined) {
                if (vBlend !== state._lastRawBlend) {
                    state._lastRawBlend = vBlend;
                    state._cleanBlend = String(vBlend).trim().replace(/^['"]|['"]$/g, '');
                }
                b.blend = state._cleanBlend;
            }
            let vAdditive = vars.additive !== undefined ? vars.additive : (vars.isAdditive !== undefined ? vars.isAdditive : vars.isadditive);
            if (vAdditive !== undefined) {
                let isAdd = (vAdditive === true || vAdditive === 'true' || vAdditive === 1 || vAdditive === '1');
                b.blend = isAdd ? 'lighter' : 'source-over';
                b.additive = isAdd;
            }
            let vRadius = vars.radius;
            if (vRadius !== undefined) {
                let rNum = typeof vRadius === 'number' ? vRadius : parseFloat(evalExpr(vRadius, vars));
                if (!isNaN(rNum)) {
                    b.radius = rNum;
                }
            }
            let vHitRadius = vars.hitRadius !== undefined ? vars.hitRadius : vars.hitradius;
            if (vHitRadius !== undefined) {
                if (vHitRadius === '' || vHitRadius === 'none' || vHitRadius === '""' || vHitRadius === "''" || vHitRadius === null) {
                    b.hitRadius = undefined;
                } else {
                    let hrNum = typeof vHitRadius === 'number' ? vHitRadius : parseFloat(evalExpr(vHitRadius, vars));
                    if (!isNaN(hrNum)) {
                        if (hrNum < 0.1) hrNum = 0;
                        b.hitRadius = hrNum;
                        vars.hitRadius = hrNum;
                    }
                }
            }
            b.laserWidth = getLaserWidth(b);
            if (b.isStretchedLaser) {
                let vLL = vars.laserLength !== undefined ? vars.laserLength : vars.length;
                if (vLL !== undefined) {
                    let llNum = typeof vLL === 'number' ? vLL : parseFloat(evalExpr(vLL, vars));
                    if (!isNaN(llNum) && llNum >= 0) b.laserLength = llNum;
                }
                let vHL = vars.hitLength !== undefined ? vars.hitLength : vars.laserHitLength;
                if (vHL !== undefined) {
                    if (vHL === '' || vHL === null || vHL === 'none') {
                        b.hitLength = undefined;
                    } else {
                        let hlNum = typeof vHL === 'number' ? vHL : parseFloat(evalExpr(vHL, vars));
                        if (!isNaN(hlNum)) b.hitLength = hlNum < 0.1 ? 0 : hlNum;
                    }
                }
                let vLO = vars.laserOffset !== undefined ? vars.laserOffset : vars.forwardOffset;
                if (vLO !== undefined) {
                    let loNum = typeof vLO === 'number' ? vLO : parseFloat(evalExpr(vLO, vars));
                    if (!isNaN(loNum)) b.laserOffset = loNum;
                }
                let vHO = vars.hitOffset !== undefined ? vars.hitOffset : (vars.laserHitOffset !== undefined ? vars.laserHitOffset : vars.hitForwardOffset);
                if (vHO !== undefined) {
                    let hoNum = typeof vHO === 'number' ? vHO : parseFloat(evalExpr(vHO, vars));
                    if (!isNaN(hoNum)) b.hitOffset = hoNum;
                }
                let vWW = vars.warningWidth !== undefined ? vars.warningWidth : vars.warnWidth;
                if (vWW !== undefined) {
                    let wwNum = typeof vWW === 'number' ? vWW : parseFloat(evalExpr(vWW, vars));
                    if (!isNaN(wwNum) && wwNum > 0) b.warningWidth = wwNum;
                }
                let vWI = vars.warningImage !== undefined ? vars.warningImage : vars.warnImage;
                if (vWI !== undefined) {
                    b.warningImage = String(vWI).trim().replace(/^['"]|['"]$/g, '');
                }
                let vOO = vars.originOrb !== undefined ? vars.originOrb : vars.originorb;
                if (vOO !== undefined) {
                    b.originOrb = !(vOO === false || vOO === 'false' || vOO === 0 || vOO === '0');
                }
            }
            // 前後・左右アスペクト比倍率 (multf / multlr) および 当たり判定専用倍率 (hitmultf / hitmultlr)
            let vMultf = (vars.asba !== undefined && vars.asba !== 1 && vars.multf === 1) ? vars.asba : (vars.multf !== undefined ? vars.multf : vars.asba);
            if (vMultf !== undefined) {
                let multfNum = typeof vMultf === 'number' ? vMultf : parseFloat(evalExpr(vMultf, vars));
                if (!isNaN(multfNum)) {
                    b.multf = multfNum;
                    b.asba = multfNum;
                    vars.multf = multfNum;
                    vars.asba = multfNum;
                }
            }
            let vMultlr = (vars.aslr !== undefined && vars.aslr !== 1 && vars.multlr === 1) ? vars.aslr : (vars.multlr !== undefined ? vars.multlr : vars.aslr);
            if (vMultlr !== undefined) {
                let multlrNum = typeof vMultlr === 'number' ? vMultlr : parseFloat(evalExpr(vMultlr, vars));
                if (!isNaN(multlrNum)) {
                    b.multlr = multlrNum;
                    b.aslr = multlrNum;
                    vars.multlr = multlrNum;
                    vars.aslr = multlrNum;
                }
            }
            let vHitmultf = vars.hitmultf;
            if (vHitmultf !== undefined && vHitmultf !== '' && vHitmultf !== null && vHitmultf !== 'none') {
                let hmfNum = typeof vHitmultf === 'number' ? vHitmultf : parseFloat(evalExpr(vHitmultf, vars));
                if (!isNaN(hmfNum)) {
                    b.hitmultf = hmfNum;
                    vars.hitmultf = hmfNum;
                }
            } else if (vHitmultf === '' || vHitmultf === null || vHitmultf === 'none') {
                b.hitmultf = undefined;
            }
            let vHitmultlr = vars.hitmultlr;
            if (vHitmultlr !== undefined && vHitmultlr !== '' && vHitmultlr !== null && vHitmultlr !== 'none') {
                let hmlrNum = typeof vHitmultlr === 'number' ? vHitmultlr : parseFloat(evalExpr(vHitmultlr, vars));
                if (!isNaN(hmlrNum)) {
                    b.hitmultlr = hmlrNum;
                    vars.hitmultlr = hmlrNum;
                }
            } else if (vHitmultlr === '' || vHitmultlr === null || vHitmultlr === 'none') {
                b.hitmultlr = undefined;
            }

            let vTransparency = vars.transparency !== undefined ? vars.transparency : vars.alpha;
            if (vTransparency !== undefined) {
                let transNum = typeof vTransparency === 'number' ? vTransparency : parseFloat(evalExpr(vTransparency, vars));
                if (!isNaN(transNum)) {
                    transNum = Math.max(0, Math.min(100, transNum));
                    b.transparency = transNum;
                    vars.transparency = transNum;
                    vars.alpha = transNum;
                }
            }
            
            // 設置レーザー（警告線付きビーム）の制御
            let rawActT = vars.activeTime;
            let actT = typeof rawActT === 'number' ? rawActT : (rawActT ? parseFloat(rawActT) : 0);
            if (!b.isStretchedLaser && actT > 0 && vars.warningTime !== undefined) {
                let rawWarnT = vars.warningTime;
                let warnT = typeof rawWarnT === 'number' ? rawWarnT : (parseFloat(rawWarnT) || 0);
                if (warnT < 0) warnT = 0;
                state.variables.warningTime = warnT; // スクリプト側にも反映
                if (state.variables.laserStartTime === null || state.variables.laserStartTime === undefined) {
                    state.variables.laserStartTime = state.variables.timer;
                }
                if (b.laserStartX === undefined) {
                    b.laserStartX = b.x;
                    b.laserStartY = b.y;
                }
                
                if (b.laserMoved) {
                    // 通常の物理演算に基づく移動量を laserStartX / Y に加算
                    b.laserStartX += b.vx * dt;
                    b.laserStartY += b.vy * dt;
                    
                    if (xChanged) b.laserStartX = b.x;
                    if (yChanged) b.laserStartY = b.y;
                    
                    b.x = b.laserStartX;
                    b.y = b.laserStartY;
                    state.variables.x = b.x;
                    state.variables.y = isPlayerSide ? (canvas.height - b.y) : b.y;
                    
                    // 二重移動を防ぐために vx, vy はリセットするが、次回のために speed や angle は維持
                    b.vx = 0;
                    b.vy = 0;
                } else {
                    b.x = b.laserStartX;
                    b.y = b.laserStartY;
                    state.variables.x = b.x;
                    state.variables.y = isPlayerSide ? (canvas.height - b.y) : b.y;
                    b.vx = 0;
                    b.vy = 0;
                    state.variables.speed = 0;
                }
                
                let elapsed = state.variables.timer - state.variables.laserStartTime;
                if (elapsed < warnT) {
                    b.isWarningLaser = true;
                    b.isLaser = false;
                    b.isCustomBeam = false;
                } else if (elapsed < warnT + actT) {
                    b.isWarningLaser = false;
                    b.isLaser = true;
                    b.isCustomBeam = true; // 設置ビームフラグ
                } else {
                    b._expired = true;
                    b.isWarningLaser = false;
                    b.isLaser = false;
                    b.isCustomBeam = false;
                }
            }
            const _t4 = performance.now(); // 物理書き戻し完了
            // フェーズ別計測を累積
            window._bsT = window._bsT || { tw:0, su:0, sc:0, po:0, n:0 };
            window._bsT.tw += _t1 - _t0;
            window._bsT.su += _t2 - _t1;
            window._bsT.sc += _t3 - _t2;
            window._bsT.po += _t4 - _t3;
            window._bsT.n++;
        }

        // ==========================================
        // 自作カード作成画面 (管理・ブロックエディタ)
        // ==========================================
        function getBlockCost(block) {
            switch (block.type) {
                case 'repeat':
                case 'forever':
                case 'while':
                case 'wait':
                case 'set_var':
                case 'change_var':
                case 'if':
                case 'const_var':
                case 'shared_var':
                case 'aim_at_target':
                case 'aim_from_enemy':
                case 'aim_at_coord':
                case 'move_owner':
                case 'moving':
                case 'func_def':
                case 'func_call':
                case 'func_return':
                case 'to_front':
                case 'to_back':
                case 'floor_var':
                    return 0;
                case 'spawn_bullet':
                case 'spawn_bullet_resist':
                case 'spawn_trail':
                case 'spawn_trail_resist':
                case 'spawn_beam':
                case 'spawn_beam_resist':
                case 'bounce':
                case 'bounce_all':
                case 'advance':
                    return 1;
                case 'speed_scale':
                    return 1;
                case 'homing':
                    return 2;
                case 'spawn_ring':
                case 'spawn_way':
                case 'spawn_laser_way':
                case 'spawn_laser_way_resist':
                case 'spawn_laser_ring':
                case 'spawn_laser_ring_resist':
                case 'spawn_beam_way':
                case 'spawn_beam_way_resist':
                case 'spawn_beam_ring':
                case 'spawn_beam_ring_resist':
                case 'tween_var_wait':
                case 'spawn_magic_circle':
                case 'shape':
                    return 2;
                default:
                    return 0;
            }
        }

        function getStaticComplexityCost(rawBlockCost) {
            // Static syntax is only a small complexity modifier. Real density/danger is measured by simulation.
            let raw = Math.max(0, Number(rawBlockCost) || 0);
            return Math.min(4, Math.sqrt(raw) * 0.55);
        }

        let customCardCostCalcTimer = null;
        let customCardCostCalcSeq = 0;

        function estimateCustomCardEditCost(emitterScript, bulletScript) {
            let baseBlockCost = 0;
            (emitterScript || []).forEach(b => baseBlockCost += getBlockCost(b));
            (bulletScript || []).forEach(b => baseBlockCost += getBlockCost(b));
            return Math.max(1, Math.round(getStaticComplexityCost(baseBlockCost)));
        }

        function setCustomCardCostIndicator(cost, pending = false) {
            let costIndicator = document.getElementById('custom-card-cost-indicator');
            let costVal = document.getElementById('custom-card-cost');
            let testBtn = document.getElementById('custom-card-test-btn');
            let saveBtn = document.getElementById('custom-card-save-btn');
            if (!costVal || !costIndicator) return;

            costVal.textContent = pending ? (cost + '...') : cost;
            let isCostValid = cost <= CUSTOM_CARD_COST_LIMIT;
            if (isCostValid) {
                costIndicator.style.borderColor = pending ? '#ffcc66' : '#00ffcc';
                costIndicator.style.color = pending ? '#ffcc66' : '#00ffcc';
                costIndicator.style.background = pending ? 'rgba(255,204,102,0.1)' : 'rgba(0,255,200,0.1)';
                if (testBtn) {
                    testBtn.disabled = false;
                    testBtn.style.opacity = '1';
                }
                if (saveBtn) saveBtn.disabled = false;
            } else {
                costIndicator.style.borderColor = '#ff3366';
                costIndicator.style.color = '#ff3366';
                costIndicator.style.background = 'rgba(255,50,100,0.1)';
                if (testBtn) {
                    testBtn.disabled = true;
                    testBtn.style.opacity = '0.4';
                }
                if (saveBtn) saveBtn.disabled = false;
            }
        }

        function scheduleCustomCardCostCalculation() {
            let estimate = estimateCustomCardEditCost(customCardMaker.emitterScript, customCardMaker.bulletScript);
            setCustomCardCostIndicator(estimate, true);

            if (customCardCostCalcTimer) clearTimeout(customCardCostCalcTimer);
            let seq = ++customCardCostCalcSeq;
            customCardCostCalcTimer = setTimeout(() => {
                customCardCostCalcTimer = null;
                if (seq !== customCardCostCalcSeq) return;
                setCustomCardCostIndicator(estimate, false);
            }, 250);
        }

        // 弾の進行方向と自機方向の一致度から脅威度(0.15〜1.0)を算出
        function computeBulletThreatWeight(spawnX, spawnY, vx, vy, targetX, targetY) {
            let speed = Math.hypot(vx, vy);
            if (speed < 1) return 0.4;

            let bdx = vx / speed;
            let bdy = vy / speed;
            let tx = targetX - spawnX;
            let ty = targetY - spawnY;
            let tDist = Math.hypot(tx, ty);
            if (tDist < 1) return 1.0;

            tx /= tDist;
            ty /= tDist;
            let alignment = Math.max(-1, Math.min(1, bdx * tx + bdy * ty));

            if (alignment >= 0.75) return 0.75 + 0.25 * ((alignment - 0.75) / 0.25);
            if (alignment >= 0) return 0.35 + 0.4 * (alignment / 0.75);
            return 0.15;
        }

        function calculateCustomCardCost(emitterScript, bulletScript) {
            // 1. 各ブロックの最低基本コストを算出（静的な評価）
            let baseBlockCost = 0;
            (emitterScript || []).forEach(b => baseBlockCost += getBlockCost(b));
            (bulletScript || []).forEach(b => baseBlockCost += getBlockCost(b));

            // 点からレイ（半直線）への最短距離を計算するヘルパー（レーザーの脅威度計算用）
            function getDistanceToRay(px, py, sx, sy, angleDeg) {
                let angleRad = angleDeg * Math.PI / 180;
                let dx = Math.cos(angleRad);
                let dy = Math.sin(angleRad);
                
                let vx = px - sx;
                let vy = py - sy;
                
                let t = vx * dx + vy * dy;
                if (t < 0) {
                    return Math.sqrt(vx * vx + vy * vy);
                } else {
                    let perpX = vx - t * dx;
                    let perpY = vy - t * dy;
                    return Math.sqrt(perpX * perpX + perpY * perpY);
                }
            }

            // 2. シミュレーションによる動的コスト計算
            let simDuration = 15; // スペルカード全体の時間（15秒）
            let fps = 30; // 30FPSで十分高精度かつ高速
            let dt = 1 / fps;
            let totalFrames = simDuration * fps;

            let attacker = { x: PLAY_WIDTH / 2, y: 150, team: 'ENEMY' };
            let target = { x: PLAY_WIDTH / 2, y: (canvas ? canvas.height : 896) * 0.8 };

            let emitterState = initEmitterState(emitterScript, attacker, target);
            let simBullets = [];

            // 実行中のゲームに影響を与えないようにグローバル bullets, magicCircles 配列を退避
            let originalBullets = bullets;
            let originalMagicCircles = magicCircles;
            bullets = [];
            magicCircles = [];

            const MAX_BULLETS_PER_SECOND = 60;
            const MAX_THREAT_PER_SECOND = 60;
            let totalFired = 0;
            let totalWeightedThreat = 0;
            let closeToPlayerScore = 0;
            let activeBulletLoadScore = 0;
            let spawnsThisSecond = 0;
            let lastSimSecond = -1;

            for (let frame = 0; frame < totalFrames; frame++) {
                let currentSecond = Math.floor(frame / fps);
                if (currentSecond !== lastSimSecond) {
                    lastSimSecond = currentSecond;
                    spawnsThisSecond = 0;
                }

                // Emitterの状態更新
                if (!emitterState.finished) {
                    emitterState.variables.x = attacker.x;
                    emitterState.variables.y = attacker.y;
                    emitterState.variables.tx = target.x;
                    emitterState.variables.ty = target.y;
                    let dx = target.x - attacker.x;
                    let dy = target.y - attacker.y;
                    emitterState.variables.dist = Math.sqrt(dx * dx + dy * dy);

                    stepEmitter({ bulletScript: bulletScript }, emitterState, attacker, target, dt);
                }

                // 生成された弾を検知してシミュレーション用配列へ移す（秒間60発まで）
                if (bullets.length > 0) {
                    let spawnedThisFrame = bullets;
                    bullets = [];
                    spawnedThisFrame.forEach(b => {
                        if (spawnsThisSecond >= MAX_BULLETS_PER_SECOND) return;

                        spawnsThisSecond++;
                        let vx = b.vx || 0;
                        let vy = b.vy || 0;
                        let speed = Math.sqrt(vx * vx + vy * vy);
                        let threatWeight = b.threatWeight !== undefined
                            ? b.threatWeight
                            : computeBulletThreatWeight(b.x, b.y, vx, vy, target.x, target.y);
                        totalFired++;
                        totalWeightedThreat += threatWeight;

                        // 異常な無限ループ等でメモリが溢れるのを防ぐため、シミュレート対象は500発に制限
                        if (simBullets.length < 500) {
                            simBullets.push({
                                x: b.x,
                                y: b.y,
                                startX: b.startX,
                                startY: b.startY,
                                vx: vx,
                                vy: vy,
                                radius: b.radius || 6,
                                isLaser: b.isLaser || false,
                                isWarningLaser: b.isWarningLaser || false,
                                isStretchedLaser: b.isStretchedLaser || false,
                                laserWidth: b.laserWidth,
                                laserLength: b.laserLength,
                                laserAngle: b.laserAngle,
                                warningTime: b.warningTime,
                                growTime: b.growTime,
                                activeTime: b.activeTime,
                                shrinkTime: b.shrinkTime,
                                laserElapsed: b.laserElapsed || 0,
                                threatWeight: threatWeight,
                                bulletState: b.bulletState ? JSON.parse(JSON.stringify(b.bulletState)) : null,
                                sharedEmitterState: b.sharedEmitterState || emitterState,
                                gotClose: false,
                                offScreen: false
                            });
                        }
                    });
                }

                // シミュレーション中の弾の移動 ＆ 近接判定
                for (let i = 0; i < simBullets.length; i++) {
                    let b = simBullets[i];
                    if (b.offScreen) continue;

                    if (b.bulletState) {
                        runCustomBulletScript(b, dt, attacker, target);
                    } else {
                        b.x += b.vx * dt;
                        b.y += b.vy * dt;
                    }
                    if (b.isStretchedLaser && typeof updateStretchedLaserState === 'function') {
                        updateStretchedLaserState(b, dt);
                        if (b._expired) {
                            b.offScreen = true;
                            continue;
                        }
                    }

                    // プレイヤーとの距離計算
                    let distToPlayer;
                    if (b.isLaser) {
                        let angle = (b.bulletState && b.bulletState.variables.angle !== undefined) ? b.bulletState.variables.angle : 0;
                        distToPlayer = getDistanceToRay(target.x, target.y, b.x, b.y, angle);
                    } else {
                        let pdx = b.x - target.x;
                        let pdy = b.y - target.y;
                        distToPlayer = Math.sqrt(pdx * pdx + pdy * pdy);
                    }

                    // 近接加点は弾ごとの脅威度で重み付け（自機狙いは高く、全方位の外れ弾は低く）
                    let warnT = b.bulletState ? (parseFloat(b.bulletState.variables.warningTime) || 0) : 0;
                    let actT = b.bulletState ? (parseFloat(b.bulletState.variables.activeTime) || 0) : 0;
                    let isBeamThreat = b.isLaser || (warnT > 0 && actT > 0);
                    let threatW = b.threatWeight !== undefined ? b.threatWeight : 0.5;
                    let currentSpeed = Math.hypot(b.vx || 0, b.vy || 0);
                    activeBulletLoadScore += threatW * Math.min(2.5, 0.35 + currentSpeed / 220);
                    if (!b.gotClose && distToPlayer < 150) {
                        b.gotClose = true;
                        closeToPlayerScore += isBeamThreat ? (1.5 * threatW) : threatW;
                    }

                    // 画面外判定
                    let currentHeight = canvas ? canvas.height : 896;
                    let isOff = (b.x < 0 || b.x > PLAY_WIDTH || b.y < 0 || b.y > currentHeight);
                    if (isOff) {
                        b.offscreenTime = (b.offscreenTime || 0) + dt;
                    } else {
                        b.offscreenTime = 0;
                    }
                    if (b.x < -PLAY_WIDTH || b.x > PLAY_WIDTH * 2 || b.y < -currentHeight || b.y > currentHeight * 2 || b.offscreenTime >= 10.0) {
                        b.offScreen = true;
                    }
                }

                // すべて処理し終えたら早期ブレイク
                if (emitterState.finished && simBullets.every(b => b.offScreen)) {
                    break;
                }
            }

            // グローバル bullets, magicCircles 配列を復元
            bullets = originalBullets;
            magicCircles = originalMagicCircles;

            // 指標の計算（物理弾数は60発/秒、脅威度は60/秒で上限）
            let threatPerSecond = Math.min(MAX_THREAT_PER_SECOND, totalWeightedThreat / simDuration);
            let closeScorePerSecond = closeToPlayerScore / simDuration;
            let fireRatePerSecond = totalFired / simDuration;
            let activeLoadPerFrame = activeBulletLoadScore / Math.max(1, totalFrames);

            // コスト計算式（脅威度＋近接脅威＋弾速）
            let simCost = Math.sqrt(Math.max(0, threatPerSecond)) * 0.95
                        + Math.sqrt(Math.max(0, closeScorePerSecond)) * 0.75
                        + Math.sqrt(Math.max(0, fireRatePerSecond)) * 0.35
                        + Math.sqrt(Math.max(0, activeLoadPerFrame)) * 0.45;
            let totalCost = simCost + getStaticComplexityCost(baseBlockCost);

            // コストは四捨五入して整数（最低1）
            return Math.max(1, Math.round(totalCost));
        }

        function isUuidParam(str) {
            if (!str) return false;
            // cc_ で始まるローカルUUID、または jb_ で始まるJSONBlob ID
            return str.length < 50 && (str.startsWith('cc_') || str.startsWith('jb_') || /^[A-Za-z0-9_-]+$/.test(str));
        }

        function fetchCardByUuid(uuid, callback) {
            let url;
            if (uuid.startsWith('jb_')) {
                const id = uuid.replace('jb_', '');
                url = `https://jsonblob.com/api/jsonBlob/${id}`;
            } else {
                url = `./cards/${uuid}.json`;
            }
            fetch(url)
                .then(res => {
                    if (!res.ok) {
                        throw new Error(`データが見つかりません (${res.status})`);
                    }
                    return res.json();
                })
                .then(card => {
                    const imported = importCard(card);
                    if (callback) callback(imported);
                })
                .catch(err => {
                    alert(`カードのデータ取得に失敗しました。\n\n詳細: ${err.message}`);
                });
        }

        // ブロック配列を極小シリアライズするための順番定義
        const BLOCK_PARAM_ORDER = {
            'repeat': ['count', 'indexVar'],
            'forever': [],
            'wait': ['duration'],
            'if': ['cond'],
            'once': [],
            'func_def': ['name', 'args'],
            'func_call': ['name', 'args', 'assignTo'],
            'func_return': ['value'],
            'const_var': ['name', 'value'],
            'shared_var': ['name', 'value', 'isConst'],
            'set_var': ['name', 'value'],
            'change_var': ['name', 'op', 'value'],
            'tween_var': ['name', 'from', 'to', 'mode', 'duration', 'stepVal', 'easing'],
            'tween_var_wait': ['name', 'from', 'to', 'mode', 'duration', 'stepVal', 'easing'],
            'tween_angle': ['from', 'to', 'mode', 'duration', 'easing', 'rotMode'],
            'tween_angle_wait': ['from', 'to', 'mode', 'duration', 'easing', 'rotMode'],
            'set_laser': ['warningTime', 'activeTime', 'laserWidth'],
            'aim_at_target': [],
            'aim_from_enemy': [],
            'aim_at_coord': ['targetX', 'targetY'],
            'move_owner': ['preset', 'duration'],
            'slide_owner': ['preset', 'duration'],
            'moving': ['x', 'y', 'frames', 'randX', 'randY'],
            'spawn_bullet': ['type', 'color', 'speed', 'angle', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_bullet_resist': ['type', 'color', 'speed', 'angle', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_trail': ['type', 'color', 'speed', 'angle', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_trail_resist': ['type', 'color', 'speed', 'angle', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_ring': ['type', 'color', 'speed', 'angle', 'count', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_ring_resist': ['type', 'color', 'speed', 'angle', 'count', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_way': ['type', 'color', 'speed', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_way_resist': ['type', 'color', 'speed', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'radius', 'bulletImage', 'coordMode', 'hitRadius'],
            'spawn_beam': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'spawn_beam_resist': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'spawn_laser_way': ['type', 'color', 'speed', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_laser_way_resist': ['type', 'color', 'speed', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_laser_ring': ['type', 'color', 'speed', 'angle', 'count', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_laser_ring_resist': ['type', 'color', 'speed', 'angle', 'count', 'offsetX', 'offsetY', 'radius', 'growTime', 'keepTime', 'shrinkTime', 'round', 'coordMode', 'hitRadius', 'bulletImage'],
            'spawn_beam_way': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'spawn_beam_way_resist': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'count', 'spread', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'spawn_beam_ring': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'count', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'spawn_beam_ring_resist': ['warningTime', 'activeTime', 'laserWidth', 'angle', 'count', 'offsetX', 'offsetY', 'coordMode', 'hitRadius'],
            'homing': ['turnSpeed'],
            'speed_add': ['value'],
            'speed_set': ['value'],
            'angle_add': ['value'],
            'angle_set': ['value'],
            'color_set': ['value'],
            'speed_scale_slow': ['effect', 'delay'],
            'speed_scale_fast': ['effect', 'delay'],
            'bounce': [],
            'bounce_all': [],
            'advance': ['distance'],
            'shape': ['shape', 'mode', 'count', 'size', 'angle', 'moveAngle', 'speed', 'color', 'bulletType', 'bulletImage', 'radius', 'hitRadius', 'offsetX', 'offsetY', 'coordMode', 'twist', 'sides', 'innerRatio', 'turns', 'arcAngle', 'aspect', 'layers', 'fill', 'reverse', 'interval', 'step', 'drawMode', 'hold', 'wait', 'follow', 'bulletDir', 'destroyResist', 'blend', 'transparency']
        };

        const BLOCK_TYPE_MAP = {
            'repeat': 'r', 'forever': 'f', 'wait': 'w', 'if': 'i', 'once': 'o',
            'func_def': 'fd', 'func_call': 'fc', 'func_return': 'fr',
            'const_var': 'v', 'shared_var': 'sv', 'set_var': 's', 'change_var': 'c',
            'tween_var': 't', 'tween_var_wait': 'tw',
            'tween_angle': 'ta', 'tween_angle_wait': 'taw',
            'set_laser': 'sl',
            'aim_at_target': 'a', 'aim_from_enemy': 'afe', 'aim_at_coord': 'ac', 'move_owner': 'm', 'slide_owner': 'd', 'moving': 'mv',
            'spawn_bullet': 'sb', 'spawn_bullet_resist': 'sbr', 
            'spawn_trail': 'st', 'spawn_trail_resist': 'str',
            'spawn_ring': 'sr', 'spawn_ring_resist': 'srr', 
            'spawn_way': 'sw', 'spawn_way_resist': 'swr',
            'spawn_beam': 'sbe', 'spawn_beam_resist': 'sber',
            'spawn_laser_way': 'slw', 'spawn_laser_way_resist': 'slwr',
            'spawn_laser_ring': 'slr', 'spawn_laser_ring_resist': 'slrr',
            'spawn_beam_way': 'sbw', 'spawn_beam_way_resist': 'sbwr',
            'spawn_beam_ring': 'sbrg', 'spawn_beam_ring_resist': 'sbrgr',
            'homing': 'h', 'speed_add': 'sa', 'speed_set': 'ss',
            'angle_add': 'aa', 'angle_set': 'as', 'color_set': 'cs',
            'speed_scale_slow': 'sls', 'speed_scale_fast': 'ssf', 'bounce': 'b', 'bounce_all': 'ball',
            'advance': 'ad', 'shape': 'sh'
        };

        const BLOCK_TYPE_REVERSE_MAP = {};
        for (let k in BLOCK_TYPE_MAP) {
            BLOCK_TYPE_REVERSE_MAP[BLOCK_TYPE_MAP[k]] = k;
        }

        function serializeBlocks(blocks) {
            if (!Array.isArray(blocks)) return [];
            return blocks.map(b => {
                const shortType = BLOCK_TYPE_MAP[b.type] || b.type;
                const indent = b.indent || 0;
                const params = [];
                const keys = BLOCK_PARAM_ORDER[b.type];
                if (keys && b.params) {
                    keys.forEach(k => {
                        params.push(b.params[k] !== undefined ? b.params[k] : '');
                    });
                }
                return [indent, shortType, params];
            });
        }

        function deserializeBlocks(serialized) {
            if (!Array.isArray(serialized)) return [];
            return serialized.map(item => {
                const indent = item[0];
                const shortType = item[1];
                const paramValues = item[2] || [];
                const type = BLOCK_TYPE_REVERSE_MAP[shortType] || shortType;
                const params = {};
                const keys = BLOCK_PARAM_ORDER[type];
                if (keys) {
                    keys.forEach((k, idx) => {
                        params[k] = paramValues[idx] !== undefined ? paramValues[idx] : '';
                    });
                }
                return { type, params, indent };
            });
        }

        function parseSharedCard(decompressed) {
            const parsed = JSON.parse(decompressed);
            
            let name, cost, desc, duration, emitterData, bulletData, magicCircleData, despawnTime, difficulty;
            
            if (Array.isArray(parsed)) {
                // 配列形式のデシリアライズ (新フォーマット)
                name = parsed[0] || '無名カード';
                cost = parsed[1] !== undefined ? parsed[1] : 100;
                desc = parsed[2] || '';
                duration = parsed[3] !== undefined ? parsed[3] : 10;
                emitterData = parsed[4] || [];
                bulletData = parsed[5] || [];
                magicCircleData = parsed[6] || [];
                despawnTime = parsed[7] !== undefined ? parsed[7] : 1.5;
                difficulty = parsed[8] || 'NORMAL';
            } else {
                // オブジェクト形式のデシリアライズ (旧フォーマット)
                name = parsed.n || parsed.name || '無名カード';
                cost = parsed.c !== undefined ? parsed.c : (parsed.cost || 100);
                desc = parsed.d || parsed.desc || '';
                duration = parsed.t !== undefined ? parsed.t : (parsed.duration || 10);
                despawnTime = parsed.despawnTime !== undefined ? parsed.despawnTime : 1.5;
                difficulty = parsed.difficulty || 'NORMAL';
                
                emitterData = parsed.e !== undefined ? parsed.e : parsed.emitterScript;
                bulletData = parsed.b !== undefined ? parsed.b : parsed.bulletScript;
                magicCircleData = parsed.m !== undefined ? parsed.m : parsed.magicCircleScript;
            }
            
            // emitterScript の復元
            let emitterScript = [];
            if (Array.isArray(emitterData)) {
                if (emitterData.length > 0 && Array.isArray(emitterData[0])) {
                    emitterScript = deserializeBlocks(emitterData);
                } else {
                    emitterScript = emitterData;
                }
            } else if (typeof emitterData === 'string') {
                emitterScript = typeof _codeToBlocksBrace === 'function' ? _codeToBlocksBrace(emitterData) : [];
            }
            
            // bulletScript の復元
            let bulletScript = [];
            if (Array.isArray(bulletData)) {
                if (bulletData.length > 0 && Array.isArray(bulletData[0])) {
                    bulletScript = deserializeBlocks(bulletData);
                } else {
                    bulletScript = bulletData;
                }
            } else if (typeof bulletData === 'string') {
                bulletScript = typeof _codeToBlocksBrace === 'function' ? _codeToBlocksBrace(bulletData) : [];
            }
            
            // magicCircleScript の復元
            let magicCircleScript = [];
            if (Array.isArray(magicCircleData)) {
                if (magicCircleData.length > 0 && Array.isArray(magicCircleData[0])) {
                    magicCircleScript = deserializeBlocks(magicCircleData);
                } else {
                    magicCircleScript = magicCircleData;
                }
            } else if (typeof magicCircleData === 'string') {
                magicCircleScript = typeof _codeToBlocksBrace === 'function' ? _codeToBlocksBrace(magicCircleData) : [];
            }
            
            return {
                id: 'cc_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                name: name,
                cost: cost,
                rawCost: cost,
                desc: desc,
                duration: duration,
                despawnTime: despawnTime,
                difficulty: difficulty,
                emitterScript: emitterScript,
                bulletScript: bulletScript,
                magicCircleScript: magicCircleScript
            };
        }

        function shareCustomCard(cardId) {
            const card = customCards.find(c => c.id === cardId);
            if (!card) return;
            try {
                // 配列かつ極小シリアライズされたデータをパック
                const miniCard = [
                    card.name,
                    card.cost || 100,
                    card.desc || '',
                    card.duration || 10,
                    serializeBlocks(card.emitterScript || []),
                    serializeBlocks(card.bulletScript || []),
                    serializeBlocks(card.magicCircleScript || []),
                    card.despawnTime !== undefined ? card.despawnTime : 1.5,
                    card.difficulty || 'NORMAL'
                ];

                const jsonStr = JSON.stringify(miniCard);
                
                // Deflate + Base64url で圧縮
                let compressed = deflateAndBase64url(jsonStr);
                let shareUrl;
                if (compressed) {
                    shareUrl = `${window.location.origin}${window.location.pathname}?card=pk_${compressed}`;
                } else {
                    // pakoがロードされていない等の場合のセーフティフォールバック（旧LZString）
                    const lzCompressed = LZString.compressToEncodedURIComponent(jsonStr);
                    shareUrl = `${window.location.origin}${window.location.pathname}?card=${lzCompressed}`;
                }

                // クリップボードにコピー
                navigator.clipboard.writeText(shareUrl).then(() => {
                    alert(`「${card.name.replace('【A】', '')}」の共有URLをコピーしました！\n完全オフライン対応の超圧縮URLです。\n\nURL: ${shareUrl}`);
                }).catch(err => {
                    prompt("共有URLをコピーしてください：", shareUrl);
                });
            } catch (e) {
                alert("共有URLの作成に失敗しました: " + e.message);
            }
        }

        function importCustomCardFromCode() {
            const code = prompt("共有されたURL、コード、またはカードID(UUID)を入力してください：");
            if (!code) return;
            
            let cardDataStr = "";
            if (code.includes("?card=")) {
                const urlParams = new URLSearchParams(code.substring(code.indexOf("?")));
                cardDataStr = urlParams.get("card");
            } else {
                cardDataStr = code.trim();
            }
            
            if (cardDataStr) {
                if (isUuidParam(cardDataStr)) {
                    fetchCardByUuid(cardDataStr);
                } else {
                    try {
                        let decompressed = "";
                        if (cardDataStr.startsWith('pk_')) {
                            const cleanB64 = cardDataStr.slice(3);
                            decompressed = inflateAndBase64url(cleanB64);
                        } else {
                            decompressed = LZString.decompressFromEncodedURIComponent(cardDataStr);
                        }
                        if (!decompressed) {
                            throw new Error("デコンプレスに失敗しました（データ破損の可能性）");
                        }
                        const card = parseSharedCard(decompressed);
                        importCard(card);
                    } catch (e) {
                        alert("データのインポートに失敗しました。正しい共有URLまたはコードを入力してください。\nエラー: " + e.message);
                    }
                }
            } else {
                alert("有効なコードが見わからんでした。");
            }
        }

        function importCard(card) {
            if (!card.name || !card.emitterScript || !card.bulletScript) {
                alert("無効なカードデータです。");
                return null;
            }
            
            card.id = 'cc_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
            let baseName = card.name.replace('【A】', '');
            let name = '【A】' + baseName;
            let count = 1;
            while (customCards.some(c => c.name === name)) {
                name = `【A】${baseName} (${count})`;
                count++;
            }
            card.name = name;
            
            customCards.push(card);
            try {
                localStorage.setItem('touhou_kyoukaisen_custom_cards', JSON.stringify(customCards));
            } catch (e) {}
            
            alert(`スペルカード「${card.name.replace('【A】', '')}」をインポートしました！`);
            integrateCustomCards();
            renderCardMakerList();
            return card;
        }

        // --- オフライン用 Deflate (pako.js) + Base64url 圧縮ヘルパー ---
        function deflateAndBase64url(jsonStr) {
            if (typeof pako === 'undefined') return "";
            try {
                const enc = new TextEncoder();
                const bytes = enc.encode(jsonStr);
                const compressed = pako.deflate(bytes);
                let binary = '';
                const len = compressed.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(compressed[i]);
                }
                const b64 = btoa(binary);
                return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            } catch (e) {
                console.error("Deflate error:", e);
                return "";
            }
        }

        function inflateAndBase64url(compressedB64) {
            if (typeof pako === 'undefined') return "";
            try {
                let b64 = compressedB64.replace(/-/g, '+').replace(/_/g, '/');
                while (b64.length % 4) {
                    b64 += '=';
                }
                const binary = atob(b64);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) {
                    bytes[i] = binary.charCodeAt(i);
                }
                const decompressed = pako.inflate(bytes);
                const dec = new TextDecoder();
                return dec.decode(decompressed);
            } catch (e) {
                console.error("Inflate error:", e);
                return "";
            }
        }

        function checkUrlParams() {
            const params = new URLSearchParams(window.location.search);
            const cardDataStr = params.get('card');
            if (cardDataStr) {
                if (isUuidParam(cardDataStr)) {
                    setTimeout(() => {
                        if (confirm(`共有されたスペルカード (ID: ${cardDataStr}) をインポートして即座にテストプレイしますか？`)) {
                            fetchCardByUuid(cardDataStr, (importedCard) => {
                                if (importedCard) {
                                    customCardMakerOpenEditor(importedCard.id);
                                    startCustomCardTest();
                                }
                            });
                        }
                        const newUrl = window.location.pathname;
                        window.history.replaceState({}, document.title, newUrl);
                    }, 500);
                } else {
                    try {
                        let decompressed = "";
                        if (cardDataStr.startsWith('pk_')) {
                            // 新フォーマット：pako (deflate) による解凍
                            const cleanB64 = cardDataStr.slice(3); // 'pk_' プレフィックスを除去
                            decompressed = inflateAndBase64url(cleanB64);
                        } else {
                            // 旧フォーマット：LZString による解凍
                            decompressed = LZString.decompressFromEncodedURIComponent(cardDataStr);
                        }

                        if (decompressed) {
                            const card = parseSharedCard(decompressed);
                            setTimeout(() => {
                                if (confirm(`共有されたスペルカード「${card.name.replace('【A】', '')}」をインポートして即座にテストプレイしますか？`)) {
                                    const importedCard = importCard(card);
                                    if (importedCard) {
                                        customCardMakerOpenEditor(importedCard.id);
                                        startCustomCardTest();
                                    }
                                }
                                const newUrl = window.location.pathname;
                                window.history.replaceState({}, document.title, newUrl);
                            }, 500);
                        }
                    } catch (e) {
                        console.error("URLパラメータからのインポートに失敗:", e);
                    }
                }
            }
        }

        function renderCardMakerList() {
            const container = document.getElementById('custom-cards-list-container');
            if (!container) return;
            
            container.innerHTML = '';
            
            if (customCards.length === 0) {
                container.innerHTML = '<div style="color:#aaa; font-size:12px; text-align:center; padding:30px 0;">登録されている自作カードはありません。</div>';
                return;
            }
            
            customCards.forEach(card => {
                const item = document.createElement('div');
                item.className = 'custom-card-item';
                
                let descText = card.desc ? card.desc.replace('【自作カード】', '') : '';
                
                item.innerHTML = `
                    <div class="custom-card-info">
                        <span class="custom-card-title">${card.name.replace('【A】', '')}</span>
                        <span class="custom-card-desc">${descText}</span>
                    </div>
                    <span class="custom-card-cost-badge">制限時間: ${getCustomCardDuration(card.duration)}s</span>
                    <div class="custom-card-actions">
                        <button class="custom-card-act-btn btn-edit" onclick="customCardMakerOpenEditor('${card.id}')">編集</button>
                        <button class="custom-card-act-btn btn-edit" style="border-color:#33aaff !important; color:#33aaff !important; background:rgba(51,170,255,0.05) !important;" onclick="copySavedCardToDanmaku2Format('${card.id}')" title="danmaku2.js貼り付け用コードをコピー">コピー</button>
                        <button class="custom-card-act-btn btn-edit" style="border-color:#ffaa33 !important; color:#ffaa33 !important; background:rgba(255,170,51,0.05) !important;" onclick="shareCustomCard('${card.id}')">共有</button>
                        <button class="custom-card-act-btn btn-delete" onclick="customCardMakerDeleteCard('${card.id}')">削除</button>
                    </div>
                `;
                container.appendChild(item);
            });
        }

        let customCardDraftSaveTimer = null;

        function populateBg3dPresetSelect() {
            const bgSelect = document.getElementById('custom-card-bg');
            if (!bgSelect) return;
            const list = (typeof window !== 'undefined' && Array.isArray(window.BG3D_PRESETS)) ? window.BG3D_PRESETS : [{ id: 'none', label: 'なし（デフォルト黒背景）' }];
            if (bgSelect.options.length === list.length) return;
            const prevVal = bgSelect.value || 'none';
            bgSelect.innerHTML = '';
            list.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item.id;
                opt.textContent = item.label;
                bgSelect.appendChild(opt);
            });
            bgSelect.value = prevVal;
        }
        if (typeof window !== 'undefined') window.populateBg3dPresetSelect = populateBg3dPresetSelect;

        function saveCustomCardDraft(showNotification = false, skipCodeParse = false, defer = false) {
            const compiledTextarea = document.getElementById('workspace-compiled-textarea');
            if (compiledTextarea) compiledTextarea.value = '';

            if (defer && !showNotification) {
                if (customCardDraftSaveTimer) clearTimeout(customCardDraftSaveTimer);
                customCardDraftSaveTimer = setTimeout(() => {
                    customCardDraftSaveTimer = null;
                    saveCustomCardDraft(false, skipCodeParse, false);
                }, 1200);
                const restoreBtn = document.getElementById('custom-card-draft-load-btn');
                if (restoreBtn) restoreBtn.style.display = 'inline-block';
                return;
            }

            if (customCardDraftSaveTimer) {
                clearTimeout(customCardDraftSaveTimer);
                customCardDraftSaveTimer = null;
            }

            let nameVal = document.getElementById('custom-card-name').value;
            let descVal = document.getElementById('custom-card-desc').value;
            let durationVal = document.getElementById('custom-card-duration') ? document.getElementById('custom-card-duration').value : customCardMaker.duration;
            customCardMaker.duration = getCustomCardDuration(durationVal);
            let difficultyVal = document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value : (customCardMaker.difficulty || 'NORMAL');
            difficultyVal = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(difficultyVal) : difficultyVal.toUpperCase();
            customCardMaker.difficulty = difficultyVal;
            let bgVal = document.getElementById('custom-card-bg') ? (document.getElementById('custom-card-bg').value || 'none') : (customCardMaker.bg || 'none');
            customCardMaker.bg = bgVal;
            let bossModeVal = document.getElementById('custom-card-boss-mode') ? (document.getElementById('custom-card-boss-mode').value || 'single') : (customCardMaker.bossMode || 'single');
            customCardMaker.bossMode = bossModeVal;
            
            if (customCardMakerMode === 'code' && !skipCodeParse) {
                let code = document.getElementById('workspace-code-textarea').value;
                let parsed = codeToBlocks(code);
                if (typeof setScriptForTab === 'function') {
                    setScriptForTab(customCardMaker.activeTab, parsed);
                } else if (customCardMaker.activeTab === 'emitter') {
                    customCardMaker.emitterScript = parsed;
                } else if (customCardMaker.activeTab === 'bullet') {
                    customCardMaker.bulletScript = parsed;
                } else if (customCardMaker.activeTab === 'magicCircle') {
                    customCardMaker.magicCircleScript = parsed;
                }
            }

            let draftData = {
                editingId: customCardMaker.editingId,
                name: nameVal,
                desc: descVal,
                duration: durationVal,
                difficulty: difficultyVal,
                bg: bgVal,
                bossMode: bossModeVal,
                hp2: document.getElementById('custom-card-hp2') ? document.getElementById('custom-card-hp2').value : "1000",
                x_offset2: document.getElementById('custom-card-x-offset2') ? document.getElementById('custom-card-x-offset2').value : "0",
                y_offset2: document.getElementById('custom-card-y-offset2') ? document.getElementById('custom-card-y-offset2').value : "0",
                activeTab: customCardMaker.activeTab,
                customCardMakerMode: customCardMakerMode,
                emitterScript: customCardMaker.emitterScript,
                bulletScript: customCardMaker.bulletScript,
                magicCircleScript: customCardMaker.magicCircleScript || [],
                emitterScript2: customCardMaker.emitterScript2 || [],
                bulletScript2: customCardMaker.bulletScript2 || [],
                magicCircleScript2: customCardMaker.magicCircleScript2 || [],
                testPassed: customCardMaker.testPassed,
                x_offset: document.getElementById('custom-card-x-offset') ? document.getElementById('custom-card-x-offset').value : "0",
                y_offset: document.getElementById('custom-card-y-offset') ? document.getElementById('custom-card-y-offset').value : "0",
                hp: document.getElementById('custom-card-hp') ? document.getElementById('custom-card-hp').value : "1000",
                despawnTime: document.getElementById('custom-card-despawn-time') ? document.getElementById('custom-card-despawn-time').value : "1.5",
                maxMisses: document.getElementById('custom-card-max-misses') ? document.getElementById('custom-card-max-misses').value : "2",
                codeText: document.getElementById('workspace-code-textarea').value
            };
            
            localStorage.setItem('custom_card_draft', JSON.stringify(draftData));
            
            const restoreBtn = document.getElementById('custom-card-draft-load-btn');
            if (restoreBtn) restoreBtn.style.display = 'inline-block';
            
            if (showNotification) {
                alert("スペルカードの編集状態を一時保存しました。");
            }
        }

        function loadCustomCardDraft() {
            let draftStr = localStorage.getItem('custom_card_draft');
            if (!draftStr) {
                alert("一時保存されたデータがありません。");
                return;
            }
            
            try {
                populateBg3dPresetSelect();
                let draftData = JSON.parse(draftStr);
                customCardMaker.editingId = draftData.editingId;
                customCardMaker.name = draftData.name || 'カスタムスペル';
                customCardMaker.desc = draftData.desc || 'オリジナルの弾幕パターン。';
                customCardMaker.duration = getCustomCardDuration(draftData.duration);
                customCardMaker.maxMisses = draftData.maxMisses !== undefined ? draftData.maxMisses : 2;
                customCardMaker.difficulty = draftData.difficulty || 'NORMAL';
                customCardMaker.bg = draftData.bg || 'none';
                customCardMaker.bossMode = draftData.bossMode === 'double' ? 'double' : 'single';
                customCardMaker.hp2 = draftData.hp2 !== undefined ? Number(draftData.hp2) : 1000;
                customCardMaker.x_offset2 = Number(draftData.x_offset2) || 0;
                customCardMaker.y_offset2 = Number(draftData.y_offset2) || 0;
                customCardMaker.activeTab = draftData.activeTab || 'emitter';
                if (customCardMaker.bossMode !== 'double' && String(customCardMaker.activeTab).endsWith('2')) {
                    customCardMaker.activeTab = 'emitter';
                }
                customCardMaker.emitterScript = draftData.emitterScript || [];
                customCardMaker.bulletScript = draftData.bulletScript || [];
                customCardMaker.magicCircleScript = draftData.magicCircleScript || [];
                customCardMaker.emitterScript2 = draftData.emitterScript2 || [];
                customCardMaker.bulletScript2 = draftData.bulletScript2 || [];
                customCardMaker.magicCircleScript2 = draftData.magicCircleScript2 || [];
                customCardMaker.testPassed = draftData.testPassed || false;
                
                customCardMakerMode = draftData.customCardMakerMode || 'block';
                
                document.getElementById('custom-card-name').value = customCardMaker.name;
                document.getElementById('custom-card-desc').value = customCardMaker.desc;
                if (document.getElementById('custom-card-duration')) document.getElementById('custom-card-duration').value = customCardMaker.duration;
                customCardMaker.x_offset = Number(draftData.x_offset) || 0;
                customCardMaker.y_offset = Number(draftData.y_offset) || 0;
                customCardMaker.despawnTime = Number(draftData.despawnTime) || 1.5;
                if (document.getElementById('custom-card-x-offset')) document.getElementById('custom-card-x-offset').value = customCardMaker.x_offset;
                if (document.getElementById('custom-card-y-offset')) document.getElementById('custom-card-y-offset').value = customCardMaker.y_offset;
                if (document.getElementById('custom-card-hp')) document.getElementById('custom-card-hp').value = draftData.hp !== undefined ? draftData.hp : "1000";
                if (document.getElementById('custom-card-despawn-time')) document.getElementById('custom-card-despawn-time').value = customCardMaker.despawnTime;
                if (document.getElementById('custom-card-max-misses')) document.getElementById('custom-card-max-misses').value = customCardMaker.maxMisses;
                if (document.getElementById('custom-card-difficulty')) document.getElementById('custom-card-difficulty').value = customCardMaker.difficulty;
                if (document.getElementById('custom-card-bg')) document.getElementById('custom-card-bg').value = customCardMaker.bg;
                if (document.getElementById('custom-card-boss-mode')) document.getElementById('custom-card-boss-mode').value = customCardMaker.bossMode;
                if (document.getElementById('custom-card-hp2')) document.getElementById('custom-card-hp2').value = draftData.hp2 !== undefined ? draftData.hp2 : "1000";
                if (document.getElementById('custom-card-x-offset2')) document.getElementById('custom-card-x-offset2').value = customCardMaker.x_offset2;
                if (document.getElementById('custom-card-y-offset2')) document.getElementById('custom-card-y-offset2').value = customCardMaker.y_offset2;
                if (typeof syncCustomCardBossModeUI === 'function') syncCustomCardBossModeUI();
                
                const btnBlock = document.getElementById('mode-btn-block');
                const btnCode = document.getElementById('mode-btn-code');
                const blocksContainer = document.getElementById('workspace-blocks-container');
                const codeTextarea = document.getElementById('workspace-code-textarea');
                
                if (customCardMakerMode === 'block') {
                    if (btnBlock) btnBlock.className = 'tab-btn active';
                    if (btnCode) btnCode.className = 'tab-btn';
                    if (blocksContainer) blocksContainer.classList.remove('hidden');
                    if (codeTextarea) codeTextarea.classList.add('hidden');
                } else {
                    if (btnBlock) btnBlock.className = 'tab-btn';
                    if (btnCode) btnCode.className = 'tab-btn active';
                    if (blocksContainer) blocksContainer.classList.add('hidden');
                    if (codeTextarea) codeTextarea.classList.remove('hidden');
                }
                
                if (draftData.codeText !== undefined) {
                    document.getElementById('workspace-code-textarea').value = draftData.codeText;
                } else {
                    let script = (typeof getActiveScript === 'function') ? getActiveScript() : [];
                    document.getElementById('workspace-code-textarea').value = blocksToCode(script);
                }
                
                renderCardMaker();
                alert("一時保存データから復元しました。");
            } catch (e) {
                console.error(e);
                alert("データの復元に失敗しました。");
            }
        }

        function customCardMakerOpenEditor(cardId) {
            document.getElementById('card-maker-list-view').classList.add('hidden');
            document.getElementById('card-maker-editor-view').classList.remove('hidden');
            populateBg3dPresetSelect();
            
            const restoreBtn = document.getElementById('custom-card-draft-load-btn');
            if (restoreBtn) {
                if (localStorage.getItem('custom_card_draft')) {
                    restoreBtn.style.display = 'inline-block';
                } else {
                    restoreBtn.style.display = 'none';
                }
            }

            customCardMakerMode = 'block';
            const blocksContainer = document.getElementById('workspace-blocks-container');
            const codeTextarea = document.getElementById('workspace-code-textarea');
            if (blocksContainer) blocksContainer.classList.remove('hidden');
            if (codeTextarea) codeTextarea.classList.add('hidden');
            
            const btnBlock = document.getElementById('mode-btn-block');
            const btnCode = document.getElementById('mode-btn-code');
            if (btnBlock) btnBlock.className = 'tab-btn active';
            if (btnCode) btnCode.className = 'tab-btn';
            
            const palette = document.querySelector('.palette-panel');
            if (palette) {
                palette.style.opacity = '1.0';
                palette.style.pointerEvents = 'auto';
            }
            
            if (cardId) {
                let card = customCards.find(c => c.id === cardId);
                let migratedCard = migrateOldCustomCard(card);
                customCardMaker.editingId = migratedCard.id;
                customCardMaker.name = migratedCard.name.replace('【A】', '');
                customCardMaker.desc = migratedCard.desc;
                customCardMaker.duration = getCustomCardDuration(migratedCard.duration);
                customCardMaker.hp = migratedCard.hp !== undefined ? migratedCard.hp : 1000;
                customCardMaker.x_offset = migratedCard.x_offset || 0;
                customCardMaker.y_offset = migratedCard.y_offset || 0;
                customCardMaker.emitterScript = JSON.parse(JSON.stringify(migratedCard.emitterScript || []));
                customCardMaker.bulletScript = JSON.parse(JSON.stringify(migratedCard.bulletScript || []));
                customCardMaker.magicCircleScript = JSON.parse(JSON.stringify(migratedCard.magicCircleScript || []));
                customCardMaker.bg = migratedCard.bg || 'none';
                customCardMaker.bossMode = migratedCard.bossMode === 'double' ? 'double' : 'single';
                customCardMaker.hp2 = migratedCard.hp2 !== undefined ? migratedCard.hp2 : 1000;
                customCardMaker.x_offset2 = migratedCard.x_offset2 || 0;
                customCardMaker.y_offset2 = migratedCard.y_offset2 || 0;
                customCardMaker.emitterScript2 = JSON.parse(JSON.stringify(migratedCard.emitterScript2 || []));
                customCardMaker.bulletScript2 = JSON.parse(JSON.stringify(migratedCard.bulletScript2 || []));
                customCardMaker.magicCircleScript2 = JSON.parse(JSON.stringify(migratedCard.magicCircleScript2 || []));
                customCardMaker.despawnTime = migratedCard.despawnTime !== undefined ? migratedCard.despawnTime : 1.5;
                customCardMaker.maxMisses = migratedCard.maxMisses !== undefined ? migratedCard.maxMisses : 2;
                customCardMaker.difficulty = migratedCard.difficulty || 'NORMAL';
                customCardMaker.testPassed = true;
                document.getElementById('card-editor-title').textContent = "スペルカード編集";
            } else {
                customCardMaker.editingId = null;
                customCardMaker.name = 'カスタムスペル';
                customCardMaker.desc = 'オリジナルの弾幕パターン。';
                customCardMaker.duration = 15;
                customCardMaker.hp = 1000;
                customCardMaker.despawnTime = 1.5;
                customCardMaker.maxMisses = 2;
                customCardMaker.difficulty = 'NORMAL';
                customCardMaker.emitterScript = [
                    { type: 'forever', params: {}, indent: 0 },
                    { type: 'bullet', params: { bulletType: 'normal', color: '#ff3333', speed: '200', angle: 'angle', radius: '6', bulletImage: 'none', coordMode: 'relative' }, indent: 1 },
                    { type: 'change_var', params: { name: 'angle', op: '+', value: '30' }, indent: 1 },
                    { type: 'wait_frame', params: { frames: '12' }, indent: 1 }
                ];
                customCardMaker.x_offset = 0;
                customCardMaker.y_offset = 0;
                customCardMaker.bulletScript = [];
                customCardMaker.magicCircleScript = [];
                customCardMaker.bg = 'none';
                customCardMaker.bossMode = 'single';
                customCardMaker.hp2 = 1000;
                customCardMaker.x_offset2 = 0;
                customCardMaker.y_offset2 = 0;
                customCardMaker.emitterScript2 = [];
                customCardMaker.bulletScript2 = [];
                customCardMaker.magicCircleScript2 = [];
                customCardMaker.testPassed = false;
                document.getElementById('card-editor-title').textContent = "新規スペルカード作成";
            }
            
            customCardMaker.activeTab = 'emitter';
            
            const compiledTextarea = document.getElementById('workspace-compiled-textarea');
            if (compiledTextarea) compiledTextarea.value = '';
            
            document.getElementById('custom-card-name').value = customCardMaker.name;
            document.getElementById('custom-card-desc').value = customCardMaker.desc;
            if (document.getElementById('custom-card-hp')) document.getElementById('custom-card-hp').value = customCardMaker.hp !== undefined ? customCardMaker.hp : 1000;
            if (document.getElementById('custom-card-duration')) document.getElementById('custom-card-duration').value = customCardMaker.duration;
            if (document.getElementById('custom-card-x-offset')) document.getElementById('custom-card-x-offset').value = customCardMaker.x_offset || 0;
            if (document.getElementById('custom-card-y-offset')) document.getElementById('custom-card-y-offset').value = customCardMaker.y_offset || 0;
            if (document.getElementById('custom-card-despawn-time')) document.getElementById('custom-card-despawn-time').value = customCardMaker.despawnTime !== undefined ? customCardMaker.despawnTime : 1.5;
            if (document.getElementById('custom-card-max-misses')) document.getElementById('custom-card-max-misses').value = customCardMaker.maxMisses !== undefined ? customCardMaker.maxMisses : 2;
            if (document.getElementById('custom-card-difficulty')) document.getElementById('custom-card-difficulty').value = customCardMaker.difficulty;
            if (document.getElementById('custom-card-bg')) document.getElementById('custom-card-bg').value = customCardMaker.bg || 'none';
            if (document.getElementById('custom-card-boss-mode')) document.getElementById('custom-card-boss-mode').value = customCardMaker.bossMode || 'single';
            if (document.getElementById('custom-card-hp2')) document.getElementById('custom-card-hp2').value = customCardMaker.hp2 !== undefined ? customCardMaker.hp2 : 1000;
            if (document.getElementById('custom-card-x-offset2')) document.getElementById('custom-card-x-offset2').value = customCardMaker.x_offset2 || 0;
            if (document.getElementById('custom-card-y-offset2')) document.getElementById('custom-card-y-offset2').value = customCardMaker.y_offset2 || 0;
            if (typeof syncCustomCardBossModeUI === 'function') syncCustomCardBossModeUI();
            
            renderCardMaker();
        }

        function customCardMakerCloseEditor() {
            document.getElementById('card-maker-editor-view').classList.add('hidden');
            document.getElementById('card-maker-list-view').classList.remove('hidden');
            renderCardMakerList();
        }
