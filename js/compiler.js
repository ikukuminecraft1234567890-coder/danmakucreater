window.DanmakuCompiler = window.DanmakuCompiler || {};

window.DanmakuCompiler.formatCompiledBody = function(body) {
    if (!body) return body;
    return body
        .replace(/__v/g, 'vars')
        .replace(/__g/g, 'sharedVars')
        .replace(/__rand/g, 'random')
        .replace(/__fuzzyEqual/g, '_util.fuzzyEqual')
        .replace(/__fuzzyNotEqual/g, '_util.fuzzyNotEqual')
        .replace(/__seedrandom/g, '_util.seedrandom')
        .replace(/__checkInterval/g, '_util.checkInterval');
};

window.DanmakuCompiler.getExpr = function(block, key, defaultVal) {
    if (block.compiledParams && block.compiledParams[key]) {
        let fn = block.compiledParams[key];
        if (typeof fn === 'function') {
            let body = fn.__sourceCode;
            if (body) {
                return window.DanmakuCompiler.formatCompiledBody(body);
            }
        } else if (typeof fn === 'number') {
            return String(fn);
        } else if (typeof fn === 'string') {
            return JSON.stringify(fn);
        }
    }
    if (block.params && block.params[key] !== undefined) {
        let rawVal = block.params[key];
        if (typeof rawVal === 'number') {
            return String(rawVal);
        }
        if (typeof rawVal === 'string') {
            let trimmed = rawVal.trim();
            if (!isNaN(Number(trimmed)) && trimmed !== '') {
                return trimmed;
            }
            let compileCondFn = (typeof compileCondition === 'function') ? compileCondition : (typeof window !== 'undefined' ? window.compileCondition : null);
            if (key === 'cond' && compileCondFn) {
                try {
                    let fn = compileCondFn(trimmed);
                    if (fn && fn.__sourceCode) {
                        return window.DanmakuCompiler.formatCompiledBody(fn.__sourceCode);
                    }
                } catch (e) {}
            }
            let compileFn = (typeof compileNumericExpr === 'function') ? compileNumericExpr : (typeof window !== 'undefined' ? window.compileNumericExpr : null);
            if (compileFn) {
                try {
                    let fn = compileFn(trimmed);
                    if (fn && fn.__sourceCode) {
                        return window.DanmakuCompiler.formatCompiledBody(fn.__sourceCode);
                    }
                } catch (e) {}
            }
            return JSON.stringify(rawVal);
        }
        return JSON.stringify(rawVal);
    }
    return defaultVal;
};

window.DanmakuCompiler.splitCallArgs = function(str) {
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
};

window.DanmakuCompiler.collectFuncContext = function(blocks, extraFuncDefs) {
    const map = {};
    const list = [];
    let counter = 0;
    const register = (b) => {
        if (!b || b.type !== 'func_def' || !b.params || !b.params.name) return;
        const name = String(b.params.name).trim();
        if (!name) return;
        if (!map[name]) {
            const entry = { name, block: b, jsId: `_userFn_${counter++}` };
            map[name] = entry;
            list.push(entry);
        } else {
            map[name].block = b;
        }
    };
    const walk = (arr) => {
        if (!Array.isArray(arr)) return;
        for (let i = 0; i < arr.length; i++) {
            const b = arr[i];
            if (!b) continue;
            if (b.type === 'func_def') register(b);
            if (Array.isArray(b.children) && b.children.length > 0) walk(b.children);
        }
    };
    if (Array.isArray(extraFuncDefs)) walk(extraFuncDefs);
    walk(blocks);
    return { map, list };
};

// ループの直接の子ブロックに無条件のwaitが含まれるか調べる（if/onceなど条件付きの内部は除く）
window.DanmakuCompiler.hasDirectWait = function(blocks, funcCtx, visited) {
    if (!blocks) return false;
    for (let b of blocks) {
        if (!b) continue;
        if (b.type === 'wait' || b.type === 'wait_frame' || b.type === 'wf' || b.type === 'tween_var_wait') return true;
        if (b.type === 'func_call' && funcCtx && funcCtx.map && b.params && b.params.name) {
            const fnName = String(b.params.name).trim();
            const entry = funcCtx.map[fnName];
            const vis = visited || new Set();
            if (entry && !vis.has(fnName)) {
                vis.add(fnName);
                if (window.DanmakuCompiler.hasDirectWait(entry.block.children, funcCtx, vis)) return true;
            }
        }
    }
    return false;
};

window.DanmakuCompiler.generateBlocksJS = function(blocks, indent, funcCtx) {
    let js = "";
    let ind = "  ".repeat(indent);
    for (let i = 0; i < blocks.length; i++) {
        let block = blocks[i];
        let t = block.type;
        if (t === 'wait') {
            js += ind + `if (!b || !b.isDestroyed) {\n`;
            js += ind + `  state.waitTimer = Math.max(1 / 60, ${window.DanmakuCompiler.getExpr(block, 'duration', '1 / 60')});\n`;
            js += ind + `  yield;\n`;
            js += ind + `}\n`;
        } else if (t === 'wait_frame' || t === 'wf') {
            let framesExpr = window.DanmakuCompiler.getExpr(block, 'frames', '1');
            js += ind + `if (!b || !b.isDestroyed) {\n`;
            js += ind + `  state.waitTimer = (${framesExpr}) / 60;\n`;
            js += ind + `  yield;\n`;
            js += ind + `}\n`;
        } else if (t === 'blend_set') {
            let mode = JSON.stringify(block.params.blend || 'lighter');
            js += ind + `vars['blend'] = ${mode};\n`;
            js += ind + `if (b) b.blend = ${mode};\n`;
        } else if (t === 'bullet_image_set') {
            let img = JSON.stringify(block.params.bulletImage || block.params.value || 'none');
            js += ind + `vars['bulletImage'] = ${img};\n`;
            js += ind + `vars['image'] = ${img};\n`;
            js += ind + `if (b) b.bulletImage = ${img};\n`;
        } else if (t === 'to_front') {
            js += ind + `if (b && typeof window !== 'undefined' && window.requestBulletLayerChange) window.requestBulletLayerChange(b, 'front');\n`;
        } else if (t === 'to_back') {
            js += ind + `if (b && typeof window !== 'undefined' && window.requestBulletLayerChange) window.requestBulletLayerChange(b, 'back');\n`;
        } else if (t === 'shared_var') {
            let varName = block.params.var || block.params.name;
            if (varName) {
                let valExpr = window.DanmakuCompiler.getExpr(block, 'value', '0');
                let isConstFlag = block.params.isConst ? 'true' : 'false';
                js += ind + `if (typeof window !== 'undefined' && window.setScriptVariable) { window.setScriptVariable(state, ${JSON.stringify(varName)}, ${valExpr}, ${isConstFlag}, true); } else { sharedVars[${JSON.stringify(varName.replace(/^(?:(?:global|shared)\.|\$)/, ''))}] = ${valExpr}; }\n`;
            }
        } else if (t === 'assign' || t === 'set_var' || t === 'const_var') {
            let varName = block.params.var || block.params.name;
            if (varName) {
                let valExpr = window.DanmakuCompiler.getExpr(block, 'value', '0');
                let sharedMatch = String(varName).trim().match(/^(?:(?:global|shared)\.|\$)([a-zA-Z_][a-zA-Z0-9_]*)$/);
                if (sharedMatch) {
                    let isConstFlag = (t === 'const_var') ? 'true' : 'false';
                    js += ind + `if (typeof window !== 'undefined' && window.setScriptVariable) { window.setScriptVariable(state, ${JSON.stringify(varName)}, ${valExpr}, ${isConstFlag}, true); } else { sharedVars[${JSON.stringify(sharedMatch[1])}] = ${valExpr}; }\n`;
                } else if (varName === 'enemyHp' || varName === 'enemy_hp' || varName === 'bossHp' || varName === 'boss_hp') {
                    js += ind + `if (typeof cpu !== 'undefined' && cpu) {\n`;
                    js += ind + `  cpu.hp = Math.max(0, ${valExpr});\n`;
                    js += ind + `  vars['${varName}'] = cpu.hp;\n`;
                    js += ind + `  if (cpu.hp <= 0 && typeof handleBossDefeat === 'function') handleBossDefeat(false);\n`;
                    js += ind + `} else {\n`;
                    js += ind + `  vars['${varName}'] = ${valExpr};\n`;
                    js += ind + `}\n`;
                } else {
                    js += ind + `if (vars['${varName}'] === undefined && Object.prototype.hasOwnProperty.call(sharedVars, '${varName}')) { sharedVars['${varName}'] = ${valExpr}; } else { vars['${varName}'] = ${valExpr}; }\n`;
                    if (varName === 'image' || varName === 'bulletImage') {
                        js += ind + `if (b) b.bulletImage = String(${valExpr}).replace(/^['"]|['"]$/g, '');\n`;
                    } else if (varName === 'blend' || varName === 'blendMode') {
                        js += ind + `if (b) b.blend = String(${valExpr}).replace(/^['"]|['"]$/g, '');\n`;
                    } else if (varName === 'additive') {
                        js += ind + `if (b) b.blend = (${valExpr}) ? 'lighter' : 'source-over';\n`;
                    }
                }
            }
        } else if (t === 'change_var') {
            let varName = block.params.var || block.params.name;
            if (varName) {
                let op = block.params.op === '-' ? '-' : '+';
                let valExpr = window.DanmakuCompiler.getExpr(block, 'value', '0');
                let sharedMatch = String(varName).trim().match(/^(?:(?:global|shared)\.|\$)([a-zA-Z_][a-zA-Z0-9_]*)$/);
                if (sharedMatch) {
                    let bare = sharedMatch[1];
                    js += ind + `if (!(typeof window !== 'undefined' && window.isScriptVarConst && window.isScriptVarConst(state, ${JSON.stringify(varName)}))) { sharedVars[${JSON.stringify(bare)}] = (Number(sharedVars[${JSON.stringify(bare)}]) || 0) ${op} (${valExpr}); }\n`;
                } else if (varName === 'enemyHp' || varName === 'enemy_hp' || varName === 'bossHp' || varName === 'boss_hp') {
                    js += ind + `if (typeof cpu !== 'undefined' && cpu) {\n`;
                    js += ind + `  cpu.hp = Math.max(0, cpu.hp ${op} (${valExpr}));\n`;
                    js += ind + `  vars['${varName}'] = cpu.hp;\n`;
                    js += ind + `  if (cpu.hp <= 0 && typeof handleBossDefeat === 'function') handleBossDefeat(false);\n`;
                    js += ind + `} else {\n`;
                    js += ind + `  vars['${varName}'] = (vars['${varName}'] || 0) ${op} (${valExpr});\n`;
                    js += ind + `}\n`;
                } else {
                    js += ind + `if (vars['${varName}'] === undefined && Object.prototype.hasOwnProperty.call(sharedVars, '${varName}')) { if (!(typeof window !== 'undefined' && window.isScriptVarConst && window.isScriptVarConst(state, '${varName}'))) sharedVars['${varName}'] = (Number(sharedVars['${varName}']) || 0) ${op} (${valExpr}); } else { vars['${varName}'] = (vars['${varName}'] || 0) ${op} (${valExpr}); }\n`;
                }
            }
        } else if (t === 'floor_var') {
            let varName = block.params.var || block.params.name || 'speed';
            if (varName) {
                let sharedMatch = String(varName).trim().match(/^(?:(?:global|shared)\.|\$)([a-zA-Z_][a-zA-Z0-9_]*)$/);
                if (sharedMatch) {
                    let bare = sharedMatch[1];
                    js += ind + `if (!(typeof window !== 'undefined' && window.isScriptVarConst && window.isScriptVarConst(state, ${JSON.stringify(varName)}))) { sharedVars[${JSON.stringify(bare)}] = Math.floor(Number(sharedVars[${JSON.stringify(bare)}]) || 0); }\n`;
                } else if (varName === 'enemyHp' || varName === 'enemy_hp' || varName === 'bossHp' || varName === 'boss_hp') {
                    js += ind + `if (typeof cpu !== 'undefined' && cpu) {\n`;
                    js += ind + `  cpu.hp = Math.max(0, Math.floor(cpu.hp));\n`;
                    js += ind + `  vars['${varName}'] = cpu.hp;\n`;
                    js += ind + `} else {\n`;
                    js += ind + `  vars['${varName}'] = Math.floor(Number(vars['${varName}']) || 0);\n`;
                    js += ind + `}\n`;
                } else {
                    js += ind + `if (vars['${varName}'] === undefined && Object.prototype.hasOwnProperty.call(sharedVars, '${varName}')) { sharedVars['${varName}'] = Math.floor(Number(sharedVars['${varName}']) || 0); } else { vars['${varName}'] = Math.floor(Number(vars['${varName}']) || 0); }\n`;
                }
            }
        } else if (t === 'forever') {
            js += ind + `while (true) {\n`;
            js += ind + `  if (b && b.isDestroyed) break;\n`;
            js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
            if (!window.DanmakuCompiler.hasDirectWait(block.children, funcCtx)) {
                js += ind + `  if (b && b.isDestroyed) break;\n`;
                js += ind + `  state.waitTimer = Math.max(state.waitTimer || 0, state.dt || 0.0167);\n`;
                js += ind + `  yield;\n`;
            }
            js += ind + `}\n`;
        } else if (t === 'repeat') {
            let uid = (window.DanmakuCompiler._uid = (window.DanmakuCompiler._uid || 0) + 1);
            let count = window.DanmakuCompiler.getExpr(block, 'count', '1');
            if (block.params && block.params.indexVar) {
                let idxVar = `vars['${block.params.indexVar}']`;
                let prevVar = `_prev_${block.params.indexVar}_${uid}`;
                let loopIdx = `_loopIdx_${uid}`;
                // ローカル変数でループカウンターを管理し、vars['i']はスクリプト参照用に同期
                // これにより並列スレッドがvars['i']を共有してもforカウンターが狂わない
                js += ind + `let ${prevVar} = ${idxVar};\n`;
                js += ind + `for (let ${loopIdx} = 0, _limit_${uid} = Math.round(${count}); ${loopIdx} < _limit_${uid}; ${loopIdx}++) {\n`;
                js += ind + `  ${idxVar} = ${loopIdx};\n`;
                js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
                js += ind + `}\n`;
                js += ind + `${idxVar} = ${prevVar};\n`;
            } else {
                let idxVar = `_i_${uid}`;
                js += ind + `for (let _limit_${uid} = Math.round(${count}), ${idxVar} = 0; ${idxVar} < _limit_${uid}; ${idxVar}++) {\n`;
                js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
                js += ind + `}\n`;
            }
        } else if (t === 'while') {
            let cond = window.DanmakuCompiler.getExpr(block, 'cond', 'false');
            js += ind + `while (${cond}) {\n`;
            js += ind + `  if (b && b.isDestroyed) break;\n`;
            js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
            if (!window.DanmakuCompiler.hasDirectWait(block.children, funcCtx)) {
                js += ind + `  if (b && b.isDestroyed) break;\n`;
                js += ind + `  state.waitTimer = Math.max(state.waitTimer || 0, state.dt || 0.0167);\n`;
                js += ind + `  yield;\n`;
            }
            js += ind + `}\n`;
        } else if (t === 'if') {
            let cond = window.DanmakuCompiler.getExpr(block, 'cond', 'false');
            js += ind + `if (${cond}) {\n`;
            js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
            js += ind + `}\n`;
        } else if (t === 'once') {
            let bid = block.id || Math.random().toString(36).substr(2, 9);
            js += ind + `if (!state.onceMap) state.onceMap = {};\n`;
            js += ind + `if (!state.onceMap['${bid}']) {\n`;
            js += ind + `  state.onceMap['${bid}'] = true;\n`;
            js += window.DanmakuCompiler.generateBlocksJS(block.children || [], indent + 1, funcCtx);
            js += ind + `}\n`;
        } else if (t === 'func_def') {
            // Hoisted at top of compileSingle
        } else if (t === 'func_call') {
            let fnName = (block.params && block.params.name) ? String(block.params.name).trim() : '';
            let fnEntry = (funcCtx && funcCtx.map && fnName) ? funcCtx.map[fnName] : null;
            if (fnEntry) {
                let rawArgs = (block.params && block.params.args) ? window.DanmakuCompiler.splitCallArgs(block.params.args) : [];
                let compiledArgs = rawArgs.map(a => window.DanmakuCompiler.getExpr({ params: { val: a } }, 'val', '0'));
                let callArgsPart = compiledArgs.length > 0 ? ', ' + compiledArgs.join(', ') : '';
                let assignTo = (block.params && block.params.assignTo) ? String(block.params.assignTo).trim() : '';
                if (assignTo) {
                    let uid = (window.DanmakuCompiler._uid = (window.DanmakuCompiler._uid || 0) + 1);
                    js += ind + `let _fnRet_${uid} = yield* ${fnEntry.jsId}(state, b, attacker, target, _util${callArgsPart});\n`;
                    let sharedMatch = assignTo.match(/^(?:(?:global|shared)\.|\$)([a-zA-Z_][a-zA-Z0-9_]*)$/);
                    if (sharedMatch) {
                        js += ind + `if (typeof window !== 'undefined' && window.setScriptVariable) { window.setScriptVariable(state, ${JSON.stringify(assignTo)}, _fnRet_${uid}, false, true); } else { sharedVars[${JSON.stringify(sharedMatch[1])}] = _fnRet_${uid}; }\n`;
                    } else {
                        js += ind + `if (vars[${JSON.stringify(assignTo)}] === undefined && Object.prototype.hasOwnProperty.call(sharedVars, ${JSON.stringify(assignTo)})) { sharedVars[${JSON.stringify(assignTo)}] = _fnRet_${uid}; } else { vars[${JSON.stringify(assignTo)}] = _fnRet_${uid}; }\n`;
                    }
                } else {
                    js += ind + `yield* ${fnEntry.jsId}(state, b, attacker, target, _util${callArgsPart});\n`;
                }
            }
        } else if (t === 'func_return') {
            let hasRetVal = block.params && block.params.value !== undefined && String(block.params.value).trim() !== '';
            if (hasRetVal) {
                let retExpr = window.DanmakuCompiler.getExpr(block, 'value', '0');
                js += ind + `return (${retExpr});\n`;
            } else {
                js += ind + `return 0;\n`;
            }
        } else if (t === 'bounce' || t === 'bounce_all') {
            let isAll = (t === 'bounce_all');
            js += ind + `{\n`;
            js += ind + `  let _curX = (vars['x'] !== undefined ? Number(vars['x']) : (b ? b.x : 0));\n`;
            js += ind + `  let _curY = (vars['y'] !== undefined ? Number(vars['y']) : (b ? b.y : 0));\n`;
            js += ind + `  let _curAngle = Number(vars['angle']) || 0;\n`;
            js += ind + `  let _can = (typeof canvas !== 'undefined' && canvas && typeof canvas.height === 'number') ? canvas : ((typeof window !== 'undefined' && window.canvas && typeof window.canvas.height === 'number') ? window.canvas : null);\n`;
            js += ind + `  let _pw = (typeof PLAY_WIDTH !== 'undefined' && typeof PLAY_WIDTH === 'number') ? PLAY_WIDTH : (_can && typeof _can.width === 'number' ? _can.width : 768);\n`;
            js += ind + `  let _ch = (_can && typeof _can.height === 'number') ? _can.height : 896;\n`;
            js += ind + `  let _bounced = false;\n`;
            js += ind + `  if (_curX < 10 && Math.cos(_curAngle * Math.PI / 180) < 0) {\n`;
            js += ind + `    _curAngle = 180 - _curAngle;\n`;
            js += ind + `    _curX = 10;\n`;
            js += ind + `    if (b) b.x = 10;\n`;
            js += ind + `    _bounced = true;\n`;
            js += ind + `  }\n`;
            js += ind + `  if (_curX > _pw - 10 && Math.cos(_curAngle * Math.PI / 180) > 0) {\n`;
            js += ind + `    _curAngle = 180 - _curAngle;\n`;
            js += ind + `    _curX = _pw - 10;\n`;
            js += ind + `    if (b) b.x = _pw - 10;\n`;
            js += ind + `    _bounced = true;\n`;
            js += ind + `  }\n`;
            js += ind + `  if (_curY < 10 && Math.sin(_curAngle * Math.PI / 180) < 0) {\n`;
            js += ind + `    _curAngle = -_curAngle;\n`;
            js += ind + `    _curY = 10;\n`;
            js += ind + `    if (b) b.y = (state.isPlayerSide ? _ch - 10 : 10);\n`;
            js += ind + `    _bounced = true;\n`;
            js += ind + `  }\n`;
            if (isAll) {
                js += ind + `  let _botLimit = _ch - 10;\n`;
                js += ind + `  if (_curY > _botLimit && Math.sin(_curAngle * Math.PI / 180) > 0) {\n`;
                js += ind + `    _curAngle = -_curAngle;\n`;
                js += ind + `    _curY = _botLimit;\n`;
                js += ind + `    if (b) b.y = (state.isPlayerSide ? 10 : _botLimit);\n`;
                js += ind + `    _bounced = true;\n`;
                js += ind + `  }\n`;
            }
            js += ind + `  vars['x'] = _curX;\n`;
            js += ind + `  vars['y'] = _curY;\n`;
            js += ind + `  vars['angle'] = ((_curAngle % 360) + 360) % 360;\n`;
            js += ind + `  if (_bounced) {\n`;
            js += ind + `    vars['isBounced'] = 1;\n`;
            js += ind + `    if (b) {\n`;
            js += ind + `      let _rad = vars['angle'] * Math.PI / 180;\n`;
            js += ind + `      if (state.isPlayerSide) _rad = -_rad;\n`;
            js += ind + `      let _spd = Number(vars['speed']) || Math.sqrt(b.vx * b.vx + b.vy * b.vy);\n`;
            js += ind + `      b.vx = Math.cos(_rad) * _spd;\n`;
            js += ind + `      b.vy = Math.sin(_rad) * _spd;\n`;
            js += ind + `    }\n`;
            js += ind + `  }\n`;
            js += ind + `}\n`;
        } else {
            js += ind + `if (_util.executeBlock({ type: '${t}', `;
            if (block.id) {
                js += `id: "${block.id}", `;
            }
            if (block.params) {
                for (let key in block.params) {
                    let rawVal = block.params[key];
                    js += `${key}: ${JSON.stringify(rawVal)}, `;
                }
            }
            if (block.children && block.children.length > 0) {
                js += `children: ${JSON.stringify(block.children)}, `;
                let childFuncStr = window.DanmakuCompiler.compileSingle(block.children, true, funcCtx ? funcCtx.list.map(e => e.block) : undefined);
                js += `compiledFn: ${childFuncStr}, `;
            }
            js += `}, state, b, attacker, target, _util)) {\n`;
            js += ind + `  yield;\n`;
            js += ind + `}\n`;
        }
    }
    return js;
};

window.DanmakuCompiler.isParallelRootBlock = function(block) {
    return block && ['repeat', 'forever', 'while', 'if', 'once'].includes(block.type);
};

window.DanmakuCompiler.splitParallelThreadGroups = function(blocks) {
    const rootBlocks = blocks || [];
    const funcDefs = rootBlocks.filter(b => b && b.type === 'func_def');
    const execBlocks = rootBlocks.filter(b => !b || b.type !== 'func_def');
    if (execBlocks.filter(window.DanmakuCompiler.isParallelRootBlock).length < 2) return null;

    const setupBlocks = [];
    const threadGroups = [];
    let currentGroup = null;

    execBlocks.forEach(block => {
        if (window.DanmakuCompiler.isParallelRootBlock(block)) {
            currentGroup = [block];
            threadGroups.push(currentGroup);
        } else if (currentGroup) {
            currentGroup.push(block);
        } else {
            setupBlocks.push(block);
        }
    });

    if (setupBlocks.length > 0) {
        threadGroups.forEach(group => {
            group.unshift(...JSON.parse(JSON.stringify(setupBlocks)));
        });
    }
    if (funcDefs.length > 0) {
        threadGroups.forEach(group => {
            group.unshift(...JSON.parse(JSON.stringify(funcDefs)));
        });
    }

    return threadGroups;
};

window.DanmakuCompiler.compileSingle = function(blocks, isBulletScript, extraFuncDefs) {
    const funcCtx = window.DanmakuCompiler.collectFuncContext(blocks || [], extraFuncDefs);
    let funcStr = `function*(state, b, attacker, target, _util) {\n`;
    funcStr += `  let vars = state.variables;\n`;
    funcStr += `  const sharedVars = (_util && _util.getSharedVars) ? _util.getSharedVars() : ((typeof window !== 'undefined' && window.cardSharedVars) ? window.cardSharedVars : {});\n`;
    funcStr += `  const random = _util.rand;\n`;
    funcStr += `  const rand = _util.rand;\n`;
    funcStr += `  const seedrandom = _util.seedrandom;\n`;
    funcStr += `  const floor = Math.floor;\n`;
    funcStr += `  const trunc = Math.trunc || Math.floor;\n`;
    funcStr += `  const int = Math.trunc || Math.floor;\n`;
    funcStr += `  const round = Math.round;\n`;
    funcStr += `  const ceil = Math.ceil;\n`;
    if (funcCtx.list.length > 0) {
        funcCtx.list.forEach(entry => {
            let paramNames = (entry.block.params && entry.block.params.args)
                ? String(entry.block.params.args).split(',').map(s => s.trim()).filter(Boolean)
                : [];
            funcStr += `  function* ${entry.jsId}(state, b, attacker, target, _util) {\n`;
            funcStr += `    let _saved = [];\n`;
            if (paramNames.length > 0) {
                funcStr += `    let _paramNames = ${JSON.stringify(paramNames)};\n`;
                funcStr += `    for (let _pi = 0; _pi < _paramNames.length; _pi++) {\n`;
                funcStr += `      let _pn = _paramNames[_pi];\n`;
                funcStr += `      _saved.push({ n: _pn, h: Object.prototype.hasOwnProperty.call(vars, _pn), v: vars[_pn] });\n`;
                funcStr += `      vars[_pn] = (arguments.length > 5 + _pi && arguments[5 + _pi] !== undefined) ? arguments[5 + _pi] : 0;\n`;
                funcStr += `    }\n`;
            }
            funcStr += `    try {\n`;
            funcStr += window.DanmakuCompiler.generateBlocksJS(entry.block.children || [], 3, funcCtx);
            funcStr += `      return 0;\n`;
            funcStr += `    } finally {\n`;
            funcStr += `      for (let _pi = 0; _pi < _saved.length; _pi++) {\n`;
            funcStr += `        let _s = _saved[_pi];\n`;
            funcStr += `        if (_s.h) vars[_s.n] = _s.v;\n`;
            funcStr += `        else delete vars[_s.n];\n`;
            funcStr += `      }\n`;
            funcStr += `    }\n`;
            funcStr += `  }\n`;
        });
    }
    funcStr += `  if (typeof cpu !== 'undefined' && cpu) {\n`;
    funcStr += `    vars['enemyHp'] = cpu.hp;\n`;
    funcStr += `    vars['enemyMaxHp'] = cpu.maxHp;\n`;
    funcStr += `  }\n`;
    
    const hasExecutableBlocks = (blocks || []).some(bl => bl && bl.type !== 'func_def');
    if (isBulletScript && hasExecutableBlocks) {
        funcStr += `  while (true) {\n`;
        funcStr += `    if (typeof cpu !== 'undefined' && cpu) {\n`;
        funcStr += `      vars['enemyHp'] = cpu.hp;\n`;
        funcStr += `      vars['enemyMaxHp'] = cpu.maxHp;\n`;
        funcStr += `    }\n`;
        funcStr += window.DanmakuCompiler.generateBlocksJS(blocks, 2, funcCtx);
        funcStr += `    if (b && b.isDestroyed) break;\n`;
        funcStr += `    state.waitTimer = Math.max(state.waitTimer || 0, state.dt || 0.0167);\n`;
        funcStr += `    yield;\n`;
        funcStr += `  }\n`;
    } else {
        funcStr += window.DanmakuCompiler.generateBlocksJS(blocks || [], 1, funcCtx);
    }
    
    funcStr += `}`;
    return funcStr;
};
