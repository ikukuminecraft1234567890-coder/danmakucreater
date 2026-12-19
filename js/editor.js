function getScriptForTab(tab) {
            if (tab === 'emitter') { if (!customCardMaker.emitterScript) customCardMaker.emitterScript = []; return customCardMaker.emitterScript; }
            if (tab === 'bullet') { if (!customCardMaker.bulletScript) customCardMaker.bulletScript = []; return customCardMaker.bulletScript; }
            if (tab === 'magicCircle') { if (!customCardMaker.magicCircleScript) customCardMaker.magicCircleScript = []; return customCardMaker.magicCircleScript; }
            if (tab === 'emitter2') { if (!customCardMaker.emitterScript2) customCardMaker.emitterScript2 = []; return customCardMaker.emitterScript2; }
            if (tab === 'bullet2') { if (!customCardMaker.bulletScript2) customCardMaker.bulletScript2 = []; return customCardMaker.bulletScript2; }
            if (tab === 'magicCircle2') { if (!customCardMaker.magicCircleScript2) customCardMaker.magicCircleScript2 = []; return customCardMaker.magicCircleScript2; }
            if (!customCardMaker.emitterScript) customCardMaker.emitterScript = [];
            return customCardMaker.emitterScript;
        }

        function setScriptForTab(tab, blocks) {
            if (tab === 'emitter') customCardMaker.emitterScript = blocks;
            else if (tab === 'bullet') customCardMaker.bulletScript = blocks;
            else if (tab === 'magicCircle') customCardMaker.magicCircleScript = blocks;
            else if (tab === 'emitter2') customCardMaker.emitterScript2 = blocks;
            else if (tab === 'bullet2') customCardMaker.bulletScript2 = blocks;
            else if (tab === 'magicCircle2') customCardMaker.magicCircleScript2 = blocks;
        }

        function syncCustomCardBossModeUI() {
            const bossModeSel = document.getElementById('custom-card-boss-mode');
            const isDouble = bossModeSel ? (bossModeSel.value === 'double') : (customCardMaker.bossMode === 'double');
            customCardMaker.bossMode = isDouble ? 'double' : 'single';

            const meta2 = document.getElementById('custom-card-boss2-meta');
            if (meta2) meta2.classList.toggle('hidden', !isDouble);

            const boss2Tabs = [
                { id: 'tab-btn-emitter2', tab: 'emitter2' },
                { id: 'tab-btn-bullet2', tab: 'bullet2' },
                { id: 'tab-btn-magic-circle2', tab: 'magicCircle2' }
            ];
            boss2Tabs.forEach(t => {
                const el = document.getElementById(t.id);
                if (!el) return;
                el.className = (customCardMaker.activeTab === t.tab ? 'tab-btn active' : 'tab-btn') + (isDouble ? '' : ' hidden');
            });

            const b1Tabs = [
                { id: 'tab-btn-emitter', tab: 'emitter' },
                { id: 'tab-btn-bullet', tab: 'bullet' },
                { id: 'tab-btn-magic-circle', tab: 'magicCircle' }
            ];
            b1Tabs.forEach(t => {
                const el = document.getElementById(t.id);
                if (el) el.className = customCardMaker.activeTab === t.tab ? 'tab-btn active' : 'tab-btn';
            });
        }

        function onCustomCardBossModeChange() {
            const bossModeSel = document.getElementById('custom-card-boss-mode');
            const isDouble = bossModeSel && bossModeSel.value === 'double';
            customCardMaker.bossMode = isDouble ? 'double' : 'single';

            const ox1El = document.getElementById('custom-card-x-offset');
            const ox2El = document.getElementById('custom-card-x-offset2');
            const curOx1 = ox1El ? (Number(ox1El.value) || 0) : (Number(customCardMaker.x_offset) || 0);
            const curOx2 = ox2El ? (Number(ox2El.value) || 0) : (Number(customCardMaker.x_offset2) || 0);
            if (isDouble) {
                if (curOx1 === 0 && curOx2 === 0) {
                    customCardMaker.x_offset = -115;
                    customCardMaker.x_offset2 = 115;
                    if (ox1El) ox1El.value = -115;
                    if (ox2El) ox2El.value = 115;
                }
            } else {
                if (curOx1 === -115 && curOx2 === 115) {
                    customCardMaker.x_offset = 0;
                    customCardMaker.x_offset2 = 0;
                    if (ox1El) ox1El.value = 0;
                    if (ox2El) ox2El.value = 0;
                }
                if (String(customCardMaker.activeTab || '').endsWith('2')) {
                    customCardMakerSwitchTab('emitter');
                }
            }
            syncCustomCardBossModeUI();
            saveCustomCardDraft(false, false, true);
        }
        window.syncCustomCardBossModeUI = syncCustomCardBossModeUI;
        window.onCustomCardBossModeChange = onCustomCardBossModeChange;

        function customCardMakerSwitchTab(tab) {
            if (customCardMakerMode === 'code') {
                let code = document.getElementById('workspace-code-textarea').value;
                let parsed = codeToBlocks(code);
                setScriptForTab(customCardMaker.activeTab, parsed);
            }

            customCardMaker.activeTab = tab;
            syncCustomCardBossModeUI();
            
            if (customCardMakerMode === 'code') {
                let script = getScriptForTab(tab);
                document.getElementById('workspace-code-textarea').value = blocksToCode(script);
                scheduleCustomCardCostCalculation();
            } else {
                renderCardMaker();
            }
        }

        function getActiveScript() {
            return getScriptForTab(customCardMaker.activeTab);
        }

        function customCardMakerAddBlock(type) {
            let script = getActiveScript();
            let block = { type: type, params: {}, indent: 0 };
            
            if (type === 'wait') {
                block.params.duration = '0.2';
            } else if (type === 'wait_frame' || type === 'wf') {
                block.type = 'wait_frame';
                block.params.frames = '10';
            } else if (type === 'repeat') {
                block.params.count = '10';
            } else if (type === 'if') {
                block.params.cond = 'x < 10';
            } else if (type === 'aif') {
                block.type = 'if';
                block.params.cond = 'abs(y - ty) <= 3';
                block.params.aifTol = '3';
                block.params.aifCond = 'y == ty';
            } else if (type === 'const_var') {
                block.params.name = 'baseSpeed';
                block.params.value = '250';
            } else if (type === 'shared_var') {
                block.params.name = 'phase';
                block.params.value = '0';
            } else if (type === 'set_var') {
                block.params.name = 'speed';
                block.params.value = '250';
            } else if (type === 'change_var') {
                block.params.name = 'angle';
                block.params.value = '10';
                block.params.op = '+';
            } else if (type === 'floor_var') {
                block.params.name = 'speed';
            } else if (type === 'speed_add') {
                block.type = 'change_var';
                block.params.name = 'speed';
                block.params.value = '10';
                block.params.op = '+';
            } else if (type === 'speed_set') {
                block.type = 'set_var';
                block.params.name = 'speed';
                block.params.value = '200';
            } else if (type === 'angle_add') {
                block.type = 'change_var';
                block.params.name = 'angle';
                block.params.value = '10';
                block.params.op = '+';
            } else if (type === 'angle_set') {
                block.type = 'set_var';
                block.params.name = 'angle';
                block.params.value = 'angle';
            } else if (type === 'color_set') {
                block.type = 'set_var';
                block.params.name = 'color';
                block.params.value = '#33ffff';
            } else if (type === 'blend_set') {
                block.type = 'blend_set';
                block.params.blend = 'lighter';
            } else if (type === 'bullet_image_set') {
                block.type = 'bullet_image_set';
                block.params.bulletImage = 'redeye';
            } else if (type === 'move_owner') {
                block.params.preset = 'center';
                block.params.duration = '0';
            } else if (type === 'aim_at_coord') {
                block.params.targetX = '384';
                block.params.targetY = '300';
            } else if (type === 'slide_owner') {
                block.type = 'move_owner';
                block.params.preset = 'right';
                block.params.duration = '1.0';
            } else if (type === 'moving') {
                block.type = 'moving';
                block.params.x = '384';
                block.params.y = '180';
                block.params.frames = '60';
                block.params.randX = '0';
                block.params.randY = '0';
            } else if (type === 'func_def') {
                block.type = 'func_def';
                const existingNames = new Set((script || []).filter(b => b && b.type === 'func_def' && b.params && b.params.name).map(b => String(b.params.name).trim()));
                let fnName = 'myFunc';
                let suffix = 2;
                while (existingNames.has(fnName)) { fnName = 'myFunc' + suffix; suffix++; }
                block.params.name = fnName;
                block.params.args = '';
            } else if (type === 'func_call') {
                block.type = 'func_call';
                const firstDef = (script || []).find(b => b && b.type === 'func_def' && b.params && b.params.name);
                block.params.name = firstDef ? String(firstDef.params.name).trim() : 'myFunc';
                block.params.args = '';
                block.params.assignTo = '';
            } else if (type === 'func_return') {
                block.type = 'func_return';
                block.params.value = '';
            } else if (type === 'play_sound') {
                block.params.soundName = 'shot';
            } else if (type === 'bullet') {
                block.type = 'bullet';
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
                block.params.isAbsolute = 'false';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.health = '200';
                block.params.way = '1';
                block.params.distance = '';
                block.params.distanceType = 'total';
                block.params.destroyResist = 'false';
                block.params.blend = 'source-over';
                block.params.growTime = '0.2';
                block.params.keepTime = '0.3';
                block.params.shrinkTime = '0.5';
                block.params.round = 'true';
                block.params.laserWidth = '20';
                block.params.laserLength = '1200';
                block.params.hitLength = '';
                block.params.laserOffset = '0';
                block.params.hitOffset = '0';
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.warningWidth = '4';
                block.params.warningImage = 'whitesimple';
                block.params.originOrb = 'true';
                block.params.transparency = '0';
                block.params.accel = '0';
                block.params.customVars = {};
            } else if (type === 'shape') {
                block.type = 'shape';
                block.params.shape = 'star';
                block.params.mode = 'expand';
                block.params.count = '30';
                block.params.size = '';
                block.params.angle = 'angle';
                block.params.moveAngle = '';
                block.params.twist = '0';
                block.params.bulletDir = 'auto';
                block.params.sides = '';
                block.params.innerRatio = '';
                block.params.turns = '';
                block.params.arcAngle = '';
                block.params.aspect = '';
                block.params.scaleX = '';
                block.params.scaleY = '';
                block.params.flipX = 'false';
                block.params.flipY = 'false';
                block.params.layers = '1';
                block.params.fill = 'false';
                block.params.reverse = 'false';
                block.params.interval = '1';
                block.params.step = '1';
                block.params.drawMode = 'auto';
                block.params.hold = 'false';
                block.params.wait = 'false';
                block.params.follow = 'false';
                block.params.bulletType = 'normal';
                block.params.color = '#ff3366';
                block.params.speed = '180';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
                block.params.isAbsolute = 'false';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.health = '200';
                block.params.destroyResist = 'false';
                block.params.blend = 'source-over';
                block.params.growTime = '0.2';
                block.params.keepTime = '0.3';
                block.params.shrinkTime = '0.5';
                block.params.round = 'true';
                block.params.laserWidth = '20';
                block.params.laserLength = '1200';
                block.params.hitLength = '';
                block.params.laserOffset = '0';
                block.params.hitOffset = '0';
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.warningWidth = '4';
                block.params.warningImage = 'whitesimple';
                block.params.originOrb = 'true';
                block.params.transparency = '0';
                block.params.customVars = {};
            } else if (type === 'spawn_bullet') {
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'spawn_bullet_resist') {
                block.type = 'spawn_bullet_resist';
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'spawn_ring') {
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = '0';
                block.params.count = '12';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'spawn_ring_resist') {
                block.type = 'spawn_ring_resist';
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = '0';
                block.params.count = '12';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'spawn_way') {
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.count = '3';
                block.params.spread = '30';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'spawn_way_resist') {
                block.type = 'spawn_way_resist';
                block.params.bulletType = 'normal';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.count = '3';
                block.params.spread = '30';
                block.params.radius = '6';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
                block.params.coordMode = 'relative';
            } else if (type === 'homing') {
                block.params.turnSpeed = '90';
            } else if (type === 'spawn_magic_circle') {
                block.params.color = '#00ffff';
                block.params.offsetX = '50';
                block.params.offsetY = '-50';
            } else if (type === 'spawn_trail' || type === 'spawn_trail_resist') {
                block.type = type;
                block.params.bulletType = 'trail';
                block.params.color = '#00ffff';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.radius = '8';
                block.params.growTime = '0.2';
                block.params.keepTime = '0.3';
                block.params.shrinkTime = '0.5';
                block.params.round = 'true';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
            } else if (type === 'spawn_laser_way' || type === 'spawn_laser_way_resist') {
                block.type = type;
                block.params.bulletType = 'laser';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.count = '3';
                block.params.spread = '45';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.radius = '6';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
            } else if (type === 'spawn_laser_ring' || type === 'spawn_laser_ring_resist') {
                block.type = type;
                block.params.bulletType = 'laser';
                block.params.color = '#ff3333';
                block.params.speed = '200';
                block.params.angle = 'angle';
                block.params.count = '12';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.radius = '6';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
                block.params.bulletImage = 'none';
            } else if (type === 'spawn_beam' || type === 'spawn_beam_resist') {
                block.type = type;
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.laserWidth = '12';
                block.params.angle = 'angle';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
            } else if (type === 'spawn_beam_way' || type === 'spawn_beam_way_resist') {
                block.type = type;
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.laserWidth = '12';
                block.params.angle = 'angle';
                block.params.count = '3';
                block.params.spread = '45';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
            } else if (type === 'spawn_beam_ring' || type === 'spawn_beam_ring_resist') {
                block.type = type;
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.laserWidth = '12';
                block.params.angle = 'angle';
                block.params.count = '12';
                block.params.offsetX = '0';
                block.params.offsetY = '0';
                block.params.coordMode = 'relative';
                block.params.hitRadius = '';
            } else if (type === 'speed_scale_slow') {
                block.type = 'speed_scale'; block.params.mode = 'slow'; block.params.effect = '0.5'; block.params.delay = '0';
            } else if (type === 'speed_scale_fast') {
                block.type = 'speed_scale'; block.params.mode = 'fast'; block.params.effect = '2'; block.params.delay = '0';
            } else if (type === 'set_laser') {
                block.params.warningTime = '1.0';
                block.params.activeTime = '1.5';
                block.params.laserWidth = '12';
            } else if (type === 'tween_var' || type === 'tween_var_wait') {
                block.params.name = 'angle';
                block.params.from = '0';
                block.params.to = '360';
                block.params.mode = 'seconds';
                block.params.duration = '1';
                block.params.stepVal = '5';
                block.params.easing = 'linear';
            } else if (type === 'tween_angle' || type === 'tween_angle_wait') {
                block.params.from = '0';
                block.params.to = '360';
                block.params.mode = 'seconds';
                block.params.duration = '1';
                block.params.easing = 'linear';
            } else if (type === 'advance') {
                block.params.distance = '50';
            } else if (type === 'to_front' || type === 'to_back') {
                block.type = type;
                block.params = {};
            } else if (type === 'once') {
                block.params = {};
            }
            
            script.push(block);
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerUpdateParam(idx, paramName, value) {
            let script = getActiveScript();
            let prevVal = script[idx].params[paramName];
            script[idx].params[paramName] = value;
            if ((script[idx].type === 'bullet' || script[idx].type === 'shape') && paramName === 'bulletType') {
                let bp = script[idx].params;
                if (value === 'laser' && prevVal !== 'laser') {
                    if (!bp.bulletImage || bp.bulletImage === 'none') bp.bulletImage = 'redsimple';
                    if (bp.warningImage === undefined) bp.warningImage = 'whitesimple';
                    if (bp.laserWidth === undefined || bp.laserWidth === '') bp.laserWidth = '20';
                    if (bp.laserLength === undefined || bp.laserLength === '') bp.laserLength = '1200';
                    if (bp.hitLength === undefined) bp.hitLength = '';
                    if (bp.laserOffset === undefined) bp.laserOffset = '0';
                    if (bp.hitOffset === undefined) bp.hitOffset = '0';
                    if (bp.warningTime === undefined || bp.warningTime === '') bp.warningTime = '1.0';
                    if (bp.activeTime === undefined || bp.activeTime === '') bp.activeTime = '1.5';
                    if (bp.warningWidth === undefined || bp.warningWidth === '') bp.warningWidth = '4';
                    if (bp.originOrb === undefined) bp.originOrb = 'true';
                    if (bp.growTime === undefined || bp.growTime === '0.2') bp.growTime = '0.15';
                    if (bp.shrinkTime === undefined || bp.shrinkTime === '0.5') bp.shrinkTime = '0.2';
                    if (bp.speed === undefined || bp.speed === '200' || bp.speed === '180') bp.speed = '0';
                } else if (prevVal === 'laser' && value !== 'laser') {
                    if (bp.speed === '0') bp.speed = (script[idx].type === 'shape') ? '180' : '200';
                }
            }
            if (paramName === 'aifTol' || paramName === 'aifCond') {
                let tol = script[idx].params.aifTol || '0';
                let condStr = script[idx].params.aifCond || 'y == ty';
                condStr = condStr.replace(/([^&|?,:=()]+)\s*==\s*([^&|?,:=()]+)/g, `abs($1 - $2) <= ${tol}`);
                condStr = condStr.replace(/([^&|?,:=()]+)\s*!=\s*([^&|?,:=()]+)/g, `abs($1 - $2) > ${tol}`);
                script[idx].params.cond = condStr;
            }
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerUpdateBulletCustomVar(idx, key, value) {
            let script = getActiveScript();
            if (!script[idx].params.customVars) script[idx].params.customVars = {};
            script[idx].params.customVars[key] = value;
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerDeleteBulletCustomVar(idx, key) {
            let script = getActiveScript();
            if (script[idx].params.customVars) {
                delete script[idx].params.customVars[key];
            }
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerAddBulletCustomVar(idx) {
            let key = prompt('自作変数名を入力してください:');
            if (!key || !key.trim()) return;
            key = key.trim();
            let script = getActiveScript();
            if (!script[idx].params.customVars) script[idx].params.customVars = {};
            script[idx].params.customVars[key] = '0';
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerOnIfCondSelectChange(idx, val) {
            let script = getActiveScript();
            if (val === 'custom') {
                let input = document.getElementById(`if-cond-input-${idx}`);
                if (input) {
                    input.style.display = 'inline-block';
                    input.focus();
                }
            } else {
                customCardMakerUpdateParam(idx, 'cond', val);
            }
        }

        function customCardMakerIndent(idx, dir) {
            let script = getActiveScript();
            script[idx].indent = Math.max(0, Math.min(20, (script[idx].indent || 0) + dir));
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function customCardMakerMove(idx, dir) {
            let script = getActiveScript();
            let targetIdx = idx + dir;
            if (targetIdx >= 0 && targetIdx < script.length) {
                let temp = script[idx];
                script[idx] = script[targetIdx];
                script[targetIdx] = temp;
                customCardMaker.testPassed = false;
                saveCustomCardDraft(false);
                renderCardMaker();
            }
        }

        function customCardMakerDelete(idx) {
            let script = getActiveScript();
            script.splice(idx, 1);
            customCardMaker.testPassed = false;
            saveCustomCardDraft(false);
            renderCardMaker();
        }

        function renderBlockControls(idx) {
            return `
                <div class="block-controls">
                    <button class="block-ctrl-btn" onclick="customCardMakerIndent(${idx}, -1)" title="インデントを下げる">◀</button>
                    <button class="block-ctrl-btn" onclick="customCardMakerIndent(${idx}, 1)" title="インデントを上げる">▶</button>
                    <button class="block-ctrl-btn" onclick="customCardMakerMove(${idx}, -1)" title="上に移動">▲</button>
                    <button class="block-ctrl-btn" onclick="customCardMakerMove(${idx}, 1)" title="下に移動">▼</button>
                    <button class="block-ctrl-btn btn-delete" onclick="customCardMakerDelete(${idx})" title="削除">×</button>
                </div>
            `;
        }

        // 弾画像ピッカー機能
        window.currentBulletPickerBlockIdx = null;

        const bulletBaseImageItems = [
            { val: 'none', label: '丸（ドロー）', icon: 'none' },
            { val: 'light', label: '光弾', icon: 'light' },
            { val: 'sword', label: '剣弾', icon: 'sword.png' },
            { val: 'normal', label: '通常弾画像 (normal.png)', icon: 'normal.png' },
            { val: 'heart', label: 'ハート (heart.png)', icon: 'pallets/heart.png' },
            { val: 'marutama', label: '丸弾', icon: 'marutama.png' },
            { val: 'kome', label: '米弾', icon: 'kome.png' },
            { val: 'ootama', label: '大玉', icon: 'ootama.png' },
            { val: 'ohuda', label: 'お札', icon: 'ohuda.png' },
            { val: 'star', label: '星', icon: 'star.png' },
            { val: 'knife', label: 'ナイフ', icon: 'knife.png' },
            { val: 'uroko', label: '鱗弾', icon: 'uroko.png' },
            { val: 'poihuru', label: 'ポイフル', icon: 'poihuru.png' },
            { val: 'virus', label: 'ウイルス', icon: 'virus.png' },
            { val: 'onmyoutama', label: '陰陽弾', icon: 'onmyoutama.png' },
            { val: 'b_marutama', label: '巨大丸弾', icon: 'b_marutama.png' },
            { val: 'b_ohuda', label: '巨大お札', icon: 'b_ohuda.png' },
            { val: 'b_star', label: '巨大星弾', icon: 'b_star.png' },
            { val: 'b_knife', label: '巨大ナイフ', icon: 'b_knife.png' },
            { val: 'b_poihuru', label: '巨大ポイフル', icon: 'b_poihuru.png' },
            { val: 'b_uroko', label: '巨大鱗弾', icon: 'b_uroko.png' },
            { val: 'dangan', label: '弾丸', icon: 'dangan.png' },
            { val: 'kunai1', label: 'クナイ1', icon: 'kunai1.png' },
            { val: 'kunai2', label: 'クナイ2', icon: 'kunai2.png' },
            { val: 'tyoudan', label: '蝶弾', icon: 'tyoudan.png' },
            { val: 'onryou_red', label: '赤怨霊(通常)', icon: 'onryou_red.png' },
            { val: 'onryou_blue', label: '青怨霊(通常)', icon: 'onryou_blue.png' },
            { val: 'onryou_green', label: '緑怨霊(通常)', icon: 'onryou_green.png' },
            { val: 'onryou_yellow', label: '黄怨霊(通常)', icon: 'onryou_yellow.png' },
            { val: 'onryou_light_red', label: '光式赤怨霊(光弾)', icon: 'onryou_light_red.png' },
            { val: 'onryou_light_blue', label: '光式青怨霊(光弾)', icon: 'onryou_light_blue.png' },
            { val: 'onryou_light_green', label: '光式緑怨霊(光弾)', icon: 'onryou_light_green.png' },
            { val: 'onryou_light_yellow', label: '光式黄怨霊(光弾)', icon: 'onryou_light_yellow.png' },
            { val: 'mahoujin', label: '魔法陣(32px)', icon: 'mahoujin.png' },
            { val: 'mahoujin64', label: '魔法陣64(64px)', icon: 'mahoujin64.png' },
            { val: 'mahoujin128', label: '魔法陣128(128px)', icon: 'mahoujin128.png' },
            { val: 'haniwa', label: '偶像弾 (埴輪/土偶)', icon: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgU_owdpJrMdJp5UzfYgWeCxCh_ZBW61L0ZoZS0pVC9uI8j4ozg556X8EwuoNHZR92g7GscB6K8Kay6pDZag6st3D0iSBqjdTMTgTWB5tkfOQnucqiy8biP9JSCLD7ccCxjewkCh6nN4R4/s400-rw/haniwa.png' },
            { val: 'player_normal', label: '自機弾 (ノーマル)', icon: 'svg:player_normal' },
            { val: 'player_missile', label: '自機弾 (ミサイル)', icon: 'svg:player_missile' },
            { val: 'player_slash', label: '自機弾 (斬撃)', icon: 'svg:player_slash' },
            { val: 'player_snake', label: '自機弾 (蛇弾)', icon: 'svg:player_snake' },
            { val: 'player_knife', label: '自機弾 (ナイフ)', icon: 'svg:player_knife' },
            { val: 'player_wave', label: '自機弾 (波動弾)', icon: 'svg:player_wave' }
        ];

        const bulletShapeLabelMap = {
            'amulet': 'お札', 'arrow': '矢弾', 'big': '大玉', 'big2': '大玉2', 'diamond': 'ダイヤ',
            'eye': '目玉', 'gun': '弾丸', 'heart': 'ハート', 'knife': 'ナイフ', 'kunai': 'クナイ',
            'kunai2': 'クナイ2', 'laser': 'レーザー', 'normal': '通常', 'orb': '宝玉', 'scale': '鱗',
            'simple': 'シンプル', 'small': '小弾', 'star': '星'
        };

        const bulletPaletteGroups = [
            { key: 'red', name: '🔴 パレット: 赤 (Red)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'big2', label: '大玉2' },
                { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' },
                { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' },
                { key: 'small', label: '小弾' }, { key: 'star', label: '星' }
            ]},
            { key: 'crim', name: '🍷 パレット: 深紅 (Crimson)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'blue', name: '🔵 パレット: 青 (Blue)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'big2', label: '大玉2' },
                { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' },
                { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' },
                { key: 'star', label: '星' }
            ]},
            { key: 'cobalt', name: '🔷 パレット: コバルト (Cobalt)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'cyan', name: '💠 パレット: シアン (Cyan)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'aqua', name: '💧 パレット: 水色 (Aqua)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' },
                { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' },
                { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' },
                { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' }, { key: 'star', label: '星' }
            ]},
            { key: 'yellow', name: '🟡 パレット: 黄 (Yellow)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'big2', label: '大玉2' },
                { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' },
                { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' },
                { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' }, { key: 'star', label: '星' }
            ]},
            { key: 'gold', name: '⭐ パレット: 金 (Gold)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'green', name: '🟢 パレット: 緑 (Green)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'big2', label: '大玉2' },
                { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' },
                { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' },
                { key: 'star', label: '星' }
            ]},
            { key: 'lime', name: '🌱 パレット: 黄緑 (Lime)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'olive', name: '🫒 パレット: オリーブ (Olive)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' },
                { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' },
                { key: 'star', label: '星' }
            ]},
            { key: 'orange', name: '🟠 パレット: 橙 (Orange)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' },
                { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'pink', name: '🌸 パレット: 桃 (Pink)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' }, { key: 'eye', label: '目玉' },
                { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' }, { key: 'knife', label: 'ナイフ' }, { key: 'kunai', label: 'クナイ' },
                { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' },
                { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' }, { key: 'star', label: '星' }
            ]},
            { key: 'purple', name: '🟣 パレット: 紫 (Purple)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' },
                { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' }, { key: 'kunai', label: 'クナイ' },
                { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' }, { key: 'orb', label: '宝玉' },
                { key: 'scale', label: '鱗' }, { key: 'star', label: '星' }
            ]},
            { key: 'white', name: '⚪ パレット: 白 (White)', items: [
                { key: 'amulet', label: 'お札' }, { key: 'arrow', label: '矢弾' }, { key: 'big', label: '大玉' }, { key: 'diamond', label: 'ダイヤ' },
                { key: 'eye', label: '目玉' }, { key: 'gun', label: '弾丸' }, { key: 'heart', label: 'ハート' }, { key: 'knife', label: 'ナイフ' },
                { key: 'kunai', label: 'クナイ' }, { key: 'kunai2', label: 'クナイ2' }, { key: 'laser', label: 'レーザー' }, { key: 'normal', label: '通常' },
                { key: 'orb', label: '宝玉' }, { key: 'scale', label: '鱗' }, { key: 'simple', label: 'シンプル' }, { key: 'star', label: '星' }
            ]},
            { key: 'glay', name: '🌪️ パレット: 灰 (Gray)', items: [
                { key: 'arrow', label: '矢弾' }, { key: 'heart', label: 'ハート' }, { key: 'knife', label: 'ナイフ' }, { key: 'simple', label: 'シンプル' }
            ]}
        ];

        function isBaseBulletImageMatch(itemVal, targetVal) {
            return itemVal === targetVal ||
                (itemVal === 'onmyoutama' && targetVal === 'onmyoudama') ||
                (itemVal === 'haniwa' && (targetVal === 'idol' || targetVal === 'doguu'));
        }

        function getPlayerShotThumbSvg(shotKey) {
            const svgs = {
                player_normal: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><rect x="8" y="3" width="8" height="18" rx="1.5" fill="#fff" stroke="#88ddff" stroke-width="1.6"/></svg>',
                player_missile: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><polygon points="12,2 8,9 16,9" fill="#ff4411"/><rect x="8.5" y="9" width="7" height="9" fill="#e2e8f0"/><polygon points="8.5,14 4,19 8.5,18" fill="#ff6622"/><polygon points="15.5,14 20,19 15.5,18" fill="#ff6622"/><polygon points="10,18 12,23 14,18" fill="#ffaa33"/></svg>',
                player_slash: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><path d="M3,17 C6,5 18,4 21,12 C16,8 8,9 3,17 Z" fill="#66eeff" stroke="#fff" stroke-width="1"/></svg>',
                player_snake: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><path d="M7,20 Q7,12 14,8" fill="none" stroke="#22ff66" stroke-width="4" stroke-linecap="round"/><circle cx="15" cy="7" r="4" fill="#22ff66"/><circle cx="15" cy="7" r="2" fill="#fff"/></svg>',
                player_knife: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><polygon points="12,2 15.5,13 12,17 8.5,13" fill="#fff" stroke="#c084fc" stroke-width="1.2"/><rect x="8.5" y="15.5" width="7" height="2" fill="#a855f7"/></svg>',
                player_wave: '<svg viewBox="0 0 24 24" class="bullet-item-thumb"><circle cx="12" cy="12" r="7" fill="rgba(56,189,248,0.45)" stroke="#38bdf8" stroke-width="1.4"/><path d="M6,10 A7,7 0 0,1 18,10" fill="none" stroke="#bae6fd" stroke-width="1.5"/><circle cx="12" cy="12" r="3.5" fill="#fff"/></svg>'
            };
            return svgs[shotKey] || '<span style="font-size: 14px; text-align: center;">⚪</span>';
        }

        function getBulletImageDisplayName(val) {
            if (!val || val === 'none') return '丸（ドロー）';
            const base = bulletBaseImageItems.find(b => isBaseBulletImageMatch(b.val, val));
            if (base) return base.label;

            // パレット弾チェック
            for (let grp of bulletPaletteGroups) {
                if (val.startsWith(grp.key) || val.startsWith(`pallets/${grp.key}`)) {
                    let clean = val.replace('pallets/', '');
                    let shapeKey = clean.substring(grp.key.length);
                    let shape = grp.items.find(s => s.key === shapeKey);
                    let shpName = shape ? shape.label : (bulletShapeLabelMap[shapeKey] || shapeKey);
                    return `${grp.name.split(' ')[0]} ${shpName} (${clean})`;
                }
            }
            return val;
        }

        window.openBulletImagePicker = function(blockIdx, paramKey = 'bulletImage') {
            window.currentBulletPickerBlockIdx = blockIdx;
            window.currentBulletPickerParamKey = paramKey || 'bulletImage';
            const modal = document.getElementById('bullet-image-picker-modal');
            if (!modal) return;
            
            let currentVal = 'none';
            let script = (typeof getActiveScript === 'function') ? getActiveScript() : null;
            if (blockIdx !== null && script && script[blockIdx] && script[blockIdx].params) {
                const key = window.currentBulletPickerParamKey;
                currentVal = script[blockIdx].params[key] || (key === 'bulletImage' ? script[blockIdx].params.value : null) || 'none';
            }
            
            renderBulletPickerContent(currentVal);
            modal.classList.remove('hidden');
        };

        window.closeBulletImagePicker = function() {
            const modal = document.getElementById('bullet-image-picker-modal');
            if (modal) modal.classList.add('hidden');
            window.currentBulletPickerBlockIdx = null;
            window.currentBulletPickerParamKey = null;
        };

        window.selectBulletImage = function(imgName) {
            if (window.currentBulletPickerBlockIdx !== null) {
                customCardMakerUpdateParam(window.currentBulletPickerBlockIdx, window.currentBulletPickerParamKey || 'bulletImage', imgName);
            }
            closeBulletImagePicker();
        };

        function renderBulletPickerContent(currentVal) {
            const container = document.getElementById('bullet-picker-container');
            if (!container) return;

            let html = '';

            // 1. 通常画像カテゴリ
            let isBaseSelected = bulletBaseImageItems.some(b => isBaseBulletImageMatch(b.val, currentVal)) || (!currentVal || currentVal === 'none');
            html += `
                <details class="bullet-cat-details" ${isBaseSelected ? 'open' : ''}>
                    <summary class="bullet-cat-summary">
                        <span>📁 通常画像 (全${bulletBaseImageItems.length}種)</span>
                        <span class="bullet-cat-arrow">▶</span>
                    </summary>
                    <div class="bullet-grid">
            `;
            bulletBaseImageItems.forEach(item => {
                const isActive = isBaseBulletImageMatch(item.val, currentVal) ? 'active' : '';
                let thumbInner = '<span style="font-size: 14px; text-align: center;">⚪</span>';
                if (item.icon && item.icon.startsWith('svg:')) {
                    thumbInner = getPlayerShotThumbSvg(item.icon.slice(4));
                } else if (item.icon && (item.icon.endsWith('.png') || item.icon.startsWith('http'))) {
                    const refAttr = item.icon.startsWith('http') ? ' referrerpolicy="no-referrer"' : '';
                    thumbInner = `<img src="${item.icon}" class="bullet-item-thumb" alt=""${refAttr}>`;
                }
                const thumbHtml = `<div class="bullet-item-thumb-box">${thumbInner}</div>`;
                html += `
                    <button type="button" class="bullet-item-btn ${isActive}" onclick="selectBulletImage('${item.val}')">
                        ${thumbHtml}
                        <div class="bullet-item-info">
                            <span class="bullet-item-name">${item.label}</span>
                            <span class="bullet-item-key">${item.val}</span>
                        </div>
                    </button>
                `;
            });
            html += `
                    </div>
                </details>
            `;

            // 2. パレット弾 16色カテゴリ
            bulletPaletteGroups.forEach(grp => {
                let isGroupSelected = currentVal && (currentVal.startsWith(grp.key) || currentVal.startsWith(`pallets/${grp.key}`));
                html += `
                    <details class="bullet-cat-details" ${isGroupSelected ? 'open' : ''}>
                        <summary class="bullet-cat-summary">
                            <span>${grp.name} (全${grp.items.length}種)</span>
                            <span class="bullet-cat-arrow">▶</span>
                        </summary>
                        <div class="bullet-grid">
                `;
                grp.items.forEach(shp => {
                    const pName = `${grp.key}${shp.key}`;
                    const isActive = (currentVal === pName || currentVal === `pallets/${pName}`) ? 'active' : '';
                    html += `
                        <button type="button" class="bullet-item-btn ${isActive}" onclick="selectBulletImage('${pName}')">
                            <div class="bullet-item-thumb-box"><img src="pallets/${pName}.png" class="bullet-item-thumb" alt=""></div>
                            <div class="bullet-item-info">
                                <span class="bullet-item-name">${shp.label}</span>
                                <span class="bullet-item-key">${pName}</span>
                            </div>
                        </button>
                    `;
                });
                html += `
                        </div>
                    </details>
                `;
            });

            container.innerHTML = html;
        }

        // moving 座標ピッカー機能
        window.currentMovingPickerBlockIdx = null;
        window._movingPickerState = { x: 384, y: 180, randX: 0, randY: 0, frames: 60, hoverX: null, hoverY: null, dragging: false, exprUntouched: {} };
        window._movingPickerInstantConfirm = false;

        function bindMovingPickerCanvasEvents() {
            const pCanvas = document.getElementById('moving-picker-canvas');
            if (!pCanvas || pCanvas.dataset.bound === '1') return;
            pCanvas.dataset.bound = '1';

            const toCanvasCoords = (clientX, clientY) => {
                const rect = pCanvas.getBoundingClientRect();
                if (!rect.width || !rect.height) return { x: 384, y: 180 };
                const scaleX = pCanvas.width / rect.width;
                const scaleY = pCanvas.height / rect.height;
                const x = Math.max(0, Math.min(pCanvas.width, Math.round((clientX - rect.left) * scaleX)));
                const y = Math.max(0, Math.min(pCanvas.height, Math.round((clientY - rect.top) * scaleY)));
                return { x, y };
            };

            const applyPointerCoords = (e) => {
                const pos = toCanvasCoords(e.clientX, e.clientY);
                window._movingPickerState.x = pos.x;
                window._movingPickerState.y = pos.y;
                window._movingPickerState.hoverX = pos.x;
                window._movingPickerState.hoverY = pos.y;
                window._movingPickerState.coordsChanged = true;
                const xInput = document.getElementById('moving-picker-x');
                const yInput = document.getElementById('moving-picker-y');
                if (xInput) xInput.value = pos.x;
                if (yInput) yInput.value = pos.y;
                updateMovingPickerHoverInfo();
                renderMovingPickerCanvas();
            };

            pCanvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                window._movingPickerState.dragging = true;
                if (pCanvas.setPointerCapture) {
                    try { pCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                applyPointerCoords(e);
            });

            pCanvas.addEventListener('pointermove', (e) => {
                const pos = toCanvasCoords(e.clientX, e.clientY);
                window._movingPickerState.hoverX = pos.x;
                window._movingPickerState.hoverY = pos.y;
                if (window._movingPickerState.dragging) {
                    applyPointerCoords(e);
                } else {
                    updateMovingPickerHoverInfo();
                    renderMovingPickerCanvas();
                }
            });

            const endDrag = (e) => {
                if (!window._movingPickerState.dragging) return;
                window._movingPickerState.dragging = false;
                if (pCanvas.releasePointerCapture) {
                    try { pCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
                }
                if (window._movingPickerInstantConfirm) {
                    confirmMovingPositionPicker();
                }
            };
            pCanvas.addEventListener('pointerup', endDrag);
            pCanvas.addEventListener('pointercancel', () => {
                window._movingPickerState.dragging = false;
            });
            pCanvas.addEventListener('pointerleave', () => {
                window._movingPickerState.hoverX = null;
                window._movingPickerState.hoverY = null;
                updateMovingPickerHoverInfo();
                renderMovingPickerCanvas();
            });
            pCanvas.addEventListener('dblclick', (e) => {
                applyPointerCoords(e);
                confirmMovingPositionPicker();
            });
        }

        function updateMovingPickerHoverInfo() {
            const infoEl = document.getElementById('moving-picker-hover-info');
            if (!infoEl) return;
            const st = window._movingPickerState;
            if (st.hoverX !== null && st.hoverY !== null) {
                infoEl.textContent = `カーソル: (${st.hoverX}, ${st.hoverY})  |  選択中: (${st.x}, ${st.y}) ±(${st.randX}, ${st.randY})  ${st.frames}F`;
            } else {
                infoEl.textContent = `選択中: (${st.x}, ${st.y}) ±(${st.randX}, ${st.randY})  ${st.frames}F  (ダブルクリックで確定)`;
            }
        }

        function updateMovingPickerSecHint() {
            const hintEl = document.getElementById('moving-picker-sec-hint');
            if (!hintEl) return;
            const f = Math.max(0, Number(window._movingPickerState.frames) || 0);
            hintEl.textContent = f === 0 ? '(瞬間移動)' : `(${(f / 60).toFixed(2)}秒)`;
        }

        function renderMovingPickerCanvas() {
            const pCanvas = document.getElementById('moving-picker-canvas');
            if (!pCanvas || !pCanvas.getContext) return;
            const pCtx = pCanvas.getContext('2d');
            const W = pCanvas.width;
            const H = pCanvas.height;
            const st = window._movingPickerState;

            pCtx.clearRect(0, 0, W, H);
            pCtx.fillStyle = '#070b14';
            pCtx.fillRect(0, 0, W, H);

            // グリッド線
            pCtx.lineWidth = 1;
            pCtx.strokeStyle = 'rgba(120, 170, 255, 0.12)';
            for (let gx = 96; gx < W; gx += 96) {
                pCtx.beginPath();
                pCtx.moveTo(gx, 0);
                pCtx.lineTo(gx, H);
                pCtx.stroke();
            }
            for (let gy = 112; gy < H; gy += 112) {
                pCtx.beginPath();
                pCtx.moveTo(0, gy);
                pCtx.lineTo(W, gy);
                pCtx.stroke();
            }

            // 中央線
            pCtx.strokeStyle = 'rgba(0, 255, 204, 0.22)';
            pCtx.setLineDash([8, 6]);
            pCtx.beginPath();
            pCtx.moveTo(W / 2, 0);
            pCtx.lineTo(W / 2, H);
            pCtx.moveTo(0, H / 2);
            pCtx.lineTo(W, H / 2);
            pCtx.stroke();
            pCtx.setLineDash([]);

            // ボス移動可能領域ガイド (55..713, 55..841)
            pCtx.strokeStyle = 'rgba(255, 209, 102, 0.28)';
            pCtx.lineWidth = 2;
            pCtx.setLineDash([10, 8]);
            pCtx.strokeRect(55, 55, W - 110, H - 110);
            pCtx.setLineDash([]);

            // 下部エネミーマーカー領域
            pCtx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            pCtx.fillRect(0, H - 24, W, 24);
            pCtx.fillStyle = 'rgba(180, 210, 255, 0.55)';
            pCtx.font = 'bold 18px sans-serif';
            pCtx.textAlign = 'center';
            pCtx.fillText('下部マーカー領域 (y=872..896)', W / 2, H - 6);

            // 座標メモリラベル
            pCtx.fillStyle = 'rgba(160, 195, 235, 0.55)';
            pCtx.font = '18px Consolas, monospace';
            pCtx.textAlign = 'left';
            pCtx.fillText('0,0', 8, 22);
            pCtx.textAlign = 'center';
            pCtx.fillText('384', W / 2, 22);
            pCtx.textAlign = 'right';
            pCtx.fillText('768', W - 8, 22);

            // 自機初期位置
            const px = W / 2;
            const py = H * 0.8;
            pCtx.fillStyle = 'rgba(80, 200, 255, 0.22)';
            pCtx.strokeStyle = 'rgba(80, 200, 255, 0.65)';
            pCtx.lineWidth = 2;
            pCtx.beginPath();
            pCtx.arc(px, py, 16, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.stroke();
            pCtx.fillStyle = 'rgba(140, 225, 255, 0.85)';
            pCtx.font = 'bold 18px sans-serif';
            pCtx.textAlign = 'center';
            pCtx.fillText('自機位置 (384,717)', px, py + 38);

            // ボス1・ボス2初期位置
            const ox1 = Number(document.getElementById('custom-card-x-offset')?.value) || 0;
            const oy1 = Number(document.getElementById('custom-card-y-offset')?.value) || 0;
            const b1x = Math.max(24, Math.min(W - 24, W / 2 + ox1));
            const b1y = Math.max(24, Math.min(H - 48, H * 0.2 + oy1));
            pCtx.fillStyle = 'rgba(255, 110, 150, 0.2)';
            pCtx.strokeStyle = 'rgba(255, 110, 150, 0.65)';
            pCtx.lineWidth = 2;
            pCtx.beginPath();
            pCtx.arc(b1x, b1y, 24, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.stroke();
            pCtx.fillStyle = 'rgba(255, 160, 190, 0.9)';
            pCtx.fillText('ボス1初期', b1x, b1y - 30);

            const bossModeSel = document.getElementById('custom-card-boss-mode');
            if (bossModeSel && bossModeSel.value === 'double') {
                const ox2 = Number(document.getElementById('custom-card-x-offset2')?.value) || 0;
                const oy2 = Number(document.getElementById('custom-card-y-offset2')?.value) || 0;
                const b2x = Math.max(24, Math.min(W - 24, W / 2 + ox2));
                const b2y = Math.max(24, Math.min(H - 48, H * 0.2 + oy2));
                pCtx.fillStyle = 'rgba(100, 225, 255, 0.18)';
                pCtx.strokeStyle = 'rgba(100, 225, 255, 0.65)';
                pCtx.beginPath();
                pCtx.arc(b2x, b2y, 24, 0, Math.PI * 2);
                pCtx.fill();
                pCtx.stroke();
                pCtx.fillStyle = 'rgba(130, 235, 255, 0.9)';
                pCtx.fillText('ボス2初期', b2x, b2y - 30);
            }

            // 同じスクリプト内の他の moving ブロックの経由点を描画
            const script = (typeof getActiveScript === 'function') ? getActiveScript() : [];
            const waypoints = [];
            (script || []).forEach((blk, bIdx) => {
                if (!blk || !blk.params) return;
                if (blk.type === 'moving') {
                    const isCurrent = (bIdx === window.currentMovingPickerBlockIdx);
                    const wx = isCurrent ? st.x : Number(blk.params.x);
                    const wy = isCurrent ? st.y : Number(blk.params.y);
                    if (!isNaN(wx) && !isNaN(wy)) {
                        waypoints.push({ x: wx, y: wy, idx: bIdx, isCurrent });
                    }
                }
            });
            if (waypoints.length > 1) {
                pCtx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
                pCtx.lineWidth = 2;
                pCtx.setLineDash([6, 6]);
                pCtx.beginPath();
                waypoints.forEach((wp, i) => {
                    if (i === 0) pCtx.moveTo(wp.x, wp.y);
                    else pCtx.lineTo(wp.x, wp.y);
                });
                pCtx.stroke();
                pCtx.setLineDash([]);
            }
            waypoints.forEach((wp, i) => {
                if (wp.isCurrent) return;
                pCtx.fillStyle = 'rgba(255, 255, 255, 0.25)';
                pCtx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
                pCtx.lineWidth = 2;
                pCtx.beginPath();
                pCtx.arc(wp.x, wp.y, 12, 0, Math.PI * 2);
                pCtx.fill();
                pCtx.stroke();
                pCtx.fillStyle = '#fff';
                pCtx.font = 'bold 16px sans-serif';
                pCtx.textAlign = 'center';
                pCtx.fillText(String(i + 1), wp.x, wp.y + 6);
            });

            // ランダム性範囲の描画
            const rx = Math.max(0, Number(st.randX) || 0);
            const ry = Math.max(0, Number(st.randY) || 0);
            if (rx > 0 || ry > 0) {
                const boxX = st.x - rx;
                const boxY = st.y - ry;
                const boxW = Math.max(4, rx * 2);
                const boxH = Math.max(4, ry * 2);
                pCtx.fillStyle = 'rgba(0, 255, 204, 0.14)';
                pCtx.strokeStyle = '#00ffcc';
                pCtx.lineWidth = 2;
                pCtx.setLineDash([8, 5]);
                pCtx.fillRect(boxX, boxY, boxW, boxH);
                pCtx.strokeRect(boxX, boxY, boxW, boxH);
                pCtx.setLineDash([]);
            }

            // 選択中のターゲット座標マーカー
            pCtx.strokeStyle = '#00ffcc';
            pCtx.lineWidth = 2.5;
            pCtx.beginPath();
            pCtx.moveTo(st.x - 22, st.y);
            pCtx.lineTo(st.x + 22, st.y);
            pCtx.moveTo(st.x, st.y - 22);
            pCtx.lineTo(st.x, st.y + 22);
            pCtx.stroke();

            pCtx.fillStyle = 'rgba(0, 255, 204, 0.32)';
            pCtx.beginPath();
            pCtx.arc(st.x, st.y, 14, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.stroke();

            // 座標バッジ
            const label = `(${st.x}, ${st.y})`;
            pCtx.font = 'bold 20px Consolas, monospace';
            const tw = pCtx.measureText(label).width;
            const lx = Math.max(tw / 2 + 12, Math.min(W - tw / 2 - 12, st.x));
            const ly = st.y > 60 ? st.y - 28 : st.y + 44;
            pCtx.fillStyle = 'rgba(0, 20, 16, 0.88)';
            pCtx.fillRect(lx - tw / 2 - 8, ly - 18, tw + 16, 26);
            pCtx.strokeStyle = '#00ffcc';
            pCtx.lineWidth = 1.5;
            pCtx.strokeRect(lx - tw / 2 - 8, ly - 18, tw + 16, 26);
            pCtx.fillStyle = '#00ffcc';
            pCtx.textAlign = 'center';
            pCtx.fillText(label, lx, ly + 1);

            // ホバー中のカーソル
            if (st.hoverX !== null && st.hoverY !== null && !st.dragging) {
                pCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                pCtx.lineWidth = 1.5;
                pCtx.setLineDash([4, 4]);
                pCtx.beginPath();
                pCtx.moveTo(st.hoverX, 0);
                pCtx.lineTo(st.hoverX, H);
                pCtx.moveTo(0, st.hoverY);
                pCtx.lineTo(W, st.hoverY);
                pCtx.stroke();
                pCtx.setLineDash([]);
            }
        }

        window.openMovingPositionPicker = function(blockIdx) {
            window.currentMovingPickerBlockIdx = blockIdx;
            const modal = document.getElementById('moving-position-picker-modal');
            if (!modal) return;
            bindMovingPickerCanvasEvents();

            let script = (typeof getActiveScript === 'function') ? getActiveScript() : null;
            let params = (blockIdx !== null && script && script[blockIdx] && script[blockIdx].params) ? script[blockIdx].params : {};

            const isNumeric = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !isNaN(Number(v));
            const exprNotes = [];
            const st = window._movingPickerState;
            st.exprUntouched = {};
            st.coordsChanged = false;

            if (isNumeric(params.x)) { st.x = Math.round(Number(params.x)); }
            else { st.x = 384; if (params.x) exprNotes.push(`X="${params.x}"`); }

            if (isNumeric(params.y)) { st.y = Math.round(Number(params.y)); }
            else { st.y = 180; if (params.y) exprNotes.push(`Y="${params.y}"`); }

            if (isNumeric(params.randX)) { st.randX = Math.max(0, Math.round(Number(params.randX))); }
            else { st.randX = 0; if (params.randX && String(params.randX).trim() !== '0') { st.exprUntouched.randX = String(params.randX); exprNotes.push(`±X="${params.randX}"`); } }

            if (isNumeric(params.randY)) { st.randY = Math.max(0, Math.round(Number(params.randY))); }
            else { st.randY = 0; if (params.randY && String(params.randY).trim() !== '0') { st.exprUntouched.randY = String(params.randY); exprNotes.push(`±Y="${params.randY}"`); } }

            if (isNumeric(params.frames)) { st.frames = Math.max(0, Math.round(Number(params.frames))); }
            else { st.frames = 60; if (params.frames) { st.exprUntouched.frames = String(params.frames); exprNotes.push(`時間="${params.frames}"`); } }

            const noteEl = document.getElementById('moving-picker-expr-note');
            if (noteEl) {
                if (exprNotes.length > 0) {
                    noteEl.textContent = `※ 現在の式設定 (${exprNotes.join(', ')}) は変更した項目のみ上書きされます。`;
                    noteEl.classList.remove('hidden');
                } else {
                    noteEl.classList.add('hidden');
                }
            }

            const xEl = document.getElementById('moving-picker-x');
            const yEl = document.getElementById('moving-picker-y');
            const rxEl = document.getElementById('moving-picker-randx');
            const ryEl = document.getElementById('moving-picker-randy');
            const fEl = document.getElementById('moving-picker-frames');
            const instEl = document.getElementById('moving-picker-instant-confirm');
            if (xEl) xEl.value = st.x;
            if (yEl) yEl.value = st.y;
            if (rxEl) rxEl.value = st.randX;
            if (ryEl) ryEl.value = st.randY;
            if (fEl) fEl.value = st.frames;
            if (instEl) instEl.checked = !!window._movingPickerInstantConfirm;

            updateMovingPickerSecHint();
            updateMovingPickerHoverInfo();
            modal.classList.remove('hidden');
            renderMovingPickerCanvas();
        };

        window.closeMovingPositionPicker = function() {
            const modal = document.getElementById('moving-position-picker-modal');
            if (modal) modal.classList.add('hidden');
            window._movingPickerState.dragging = false;
            window.currentMovingPickerBlockIdx = null;
        };

        window.onMovingPickerInputChange = function() {
            const st = window._movingPickerState;
            const xEl = document.getElementById('moving-picker-x');
            const yEl = document.getElementById('moving-picker-y');
            const rxEl = document.getElementById('moving-picker-randx');
            const ryEl = document.getElementById('moving-picker-randy');
            const fEl = document.getElementById('moving-picker-frames');
            if (xEl && xEl.value !== '') { st.x = Number(xEl.value) || 0; st.coordsChanged = true; }
            if (yEl && yEl.value !== '') { st.y = Number(yEl.value) || 0; st.coordsChanged = true; }
            if (rxEl && rxEl.value !== '') { st.randX = Math.max(0, Number(rxEl.value) || 0); delete st.exprUntouched.randX; }
            if (ryEl && ryEl.value !== '') { st.randY = Math.max(0, Number(ryEl.value) || 0); delete st.exprUntouched.randY; }
            if (fEl && fEl.value !== '') { st.frames = Math.max(0, Number(fEl.value) || 0); delete st.exprUntouched.frames; }
            updateMovingPickerSecHint();
            updateMovingPickerHoverInfo();
            renderMovingPickerCanvas();
        };

        window.setMovingPickerCoords = function(x, y) {
            const st = window._movingPickerState;
            st.x = x;
            st.y = y;
            st.coordsChanged = true;
            const xEl = document.getElementById('moving-picker-x');
            const yEl = document.getElementById('moving-picker-y');
            if (xEl) xEl.value = x;
            if (yEl) yEl.value = y;
            updateMovingPickerHoverInfo();
            renderMovingPickerCanvas();
        };

        window.setMovingPickerRandom = function(rx, ry) {
            const st = window._movingPickerState;
            st.randX = rx;
            st.randY = ry;
            delete st.exprUntouched.randX;
            delete st.exprUntouched.randY;
            const rxEl = document.getElementById('moving-picker-randx');
            const ryEl = document.getElementById('moving-picker-randy');
            if (rxEl) rxEl.value = rx;
            if (ryEl) ryEl.value = ry;
            updateMovingPickerHoverInfo();
            renderMovingPickerCanvas();
        };

        window.setMovingPickerFrames = function(f) {
            const st = window._movingPickerState;
            st.frames = f;
            delete st.exprUntouched.frames;
            const fEl = document.getElementById('moving-picker-frames');
            if (fEl) fEl.value = f;
            updateMovingPickerSecHint();
            updateMovingPickerHoverInfo();
        };

        window.confirmMovingPositionPicker = function() {
            const idx = window.currentMovingPickerBlockIdx;
            if (idx !== null) {
                let script = (typeof getActiveScript === 'function') ? getActiveScript() : null;
                if (script && script[idx]) {
                    const st = window._movingPickerState;
                    if (!script[idx].params) script[idx].params = {};
                    if (st.coordsChanged || !script[idx].params.x || !isNaN(Number(script[idx].params.x))) {
                        script[idx].params.x = String(st.x);
                    }
                    if (st.coordsChanged || !script[idx].params.y || !isNaN(Number(script[idx].params.y))) {
                        script[idx].params.y = String(st.y);
                    }
                    if (!st.exprUntouched.randX) script[idx].params.randX = String(st.randX);
                    if (!st.exprUntouched.randY) script[idx].params.randY = String(st.randY);
                    if (!st.exprUntouched.frames) script[idx].params.frames = String(st.frames);
                    customCardMaker.testPassed = false;
                    saveCustomCardDraft(false);
                    renderCardMaker();
                }
            }
            closeMovingPositionPicker();
        };

        function renderCardMaker() {
            let tab = customCardMaker.activeTab;
            
            const setDisplay = (id, disp) => {
                const el = document.getElementById(id);
                if (el) el.style.display = disp;
            };

            // 制御グループ
            setDisplay('palette-title-control', 'block');
            setDisplay('palette-btn-repeat', 'block');
            setDisplay('palette-btn-forever', 'block');
            setDisplay('palette-btn-wf', 'block');
            setDisplay('palette-btn-wait', 'block');
            setDisplay('palette-btn-if', 'block');
            setDisplay('palette-btn-once', 'block');
            setDisplay('palette-title-func', 'block');
            setDisplay('palette-btn-func-def', 'block');
            setDisplay('palette-btn-func-call', 'block');
            setDisplay('palette-btn-func-return', 'block');
            
            // 変数グループ
            setDisplay('palette-title-vars', 'block');
            setDisplay('palette-btn-setconst', 'block');
            setDisplay('palette-btn-setvar', 'block');
            setDisplay('palette-btn-changevar', 'block');
            setDisplay('palette-btn-tweenvar', 'block');
            setDisplay('palette-btn-tweenvarwait', 'block');
            let isEmitterTab = (tab === 'emitter' || tab === 'emitter2');
            let isBulletTab = (tab === 'bullet' || tab === 'magicCircle' || tab === 'bullet2' || tab === 'magicCircle2');
            setDisplay('palette-btn-setlaser', isBulletTab ? 'block' : 'none');
            
            // 動作グループ
            setDisplay('palette-btn-aim', 'block');
            setDisplay('palette-btn-move-owner', isEmitterTab ? 'block' : 'none');
            setDisplay('palette-btn-slide-owner', isEmitterTab ? 'block' : 'none');
            setDisplay('palette-btn-moving', isEmitterTab ? 'block' : 'none');
            setDisplay('palette-btn-bullet', 'block');
            setDisplay('palette-btn-shape', 'block');
            setDisplay('palette-btn-spawn', 'block');
            setDisplay('palette-btn-spawn-ring', 'block');
            setDisplay('palette-btn-spawn-way', 'block');
            setDisplay('palette-btn-magic-circle', 'block');
            setDisplay('palette-btn-homing', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-speed-add', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-speed-set', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-angle-add', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-angle-set', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-color-set', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-bullet-image-set', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-blend-set', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-slow', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-fast', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-bounce', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-bounce-all', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-advance', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-to-front', isBulletTab ? 'block' : 'none');
            setDisplay('palette-btn-to-back', isBulletTab ? 'block' : 'none');
            
            let container = document.getElementById('workspace-blocks-container');
            container.innerHTML = '';
            
            let script = getActiveScript();

            const funcDatalist = document.getElementById('func-suggestions');
            if (funcDatalist) {
                const defs = (script || []).filter(b => b && b.type === 'func_def' && b.params && b.params.name);
                funcDatalist.innerHTML = defs.map(d => {
                    const fnName = String(d.params.name).trim();
                    const fnArgs = d.params.args ? `(${d.params.args})` : '()';
                    return `<option value="${fnName.replace(/"/g, '&quot;')}">${fnName}${fnArgs.replace(/"/g, '&quot;')}</option>`;
                }).join('');
            }
            
            if (script.length === 0) {
                container.innerHTML = '<div style="color:#888; font-size:12px; text-align:center; padding:50px 0; border:1.5px dashed rgba(255,255,255,0.1); border-radius:8px;">ブロックがありません。左のパレットをクリックしてブロックを追加してください。</div>';
            } else {
                for (let i = 0; i < script.length; i++) {
                    if (i === 0) script[i].indent = 0;
                    else script[i].indent = Math.min(script[i].indent || 0, script[i - 1].indent + 1);
                }

                script.forEach((b, idx) => {
                    const blockDiv = document.createElement('div');
                    let margin = b.indent * 20;
                    blockDiv.style.marginLeft = margin + 'px';
                    
                    let html = '';
                    switch (b.type) {
                        case 'unknown':
                            blockDiv.className = 'maker-block color-unknown';
                            blockDiv.style.backgroundColor = '#3e3e3e';
                            blockDiv.style.borderLeft = '4px solid #888888';
                            html = `
                                <span style="color:#aaa; font-weight:bold; margin-right:5px;">[未解釈]</span>
                                <input type="text" style="width:260px; background:#1a1a1a; color:#fff; border:1px solid #444; padding:3px 6px; border-radius:4px; font-family:monospace;" value="${b.params.code}" onchange="customCardMakerUpdateParam(${idx}, 'code', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'wait':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御]</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.duration || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'duration', this.value)">
                                <span>秒待つ (wait)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'wait_frame':
                        case 'wf':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御]</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.frames !== undefined ? b.params.frames : (b.params.duration !== undefined ? b.params.duration : '10')}" onchange="customCardMakerUpdateParam(${idx}, 'frames', this.value)">
                                <span>フレーム待つ (wf)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'repeat':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御]</span>
                                <span>変数</span>
                                <input type="text" list="var-suggestions" style="width:44px; min-width:44px;" value="${b.params.indexVar || 'i'}" onchange="customCardMakerUpdateParam(${idx}, 'indexVar', this.value)">
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.count}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>回くりかえす</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'forever':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御] ずっとくりかえす</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'while':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御] while</span>
                                <input type="text" list="val-suggestions" style="width:110px;" value="${b.params.cond || 'second < 14'}" onchange="customCardMakerUpdateParam(${idx}, 'cond', this.value)">
                                <span>の間</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'once':
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御] 1度だけ実行する</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'func_def':
                            blockDiv.className = 'maker-block color-func';
                            html = `
                                <span>[関数定義] function</span>
                                <input type="text" style="width:96px;" placeholder="関数名" value="${(b.params.name || 'myFunc').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>(</span>
                                <input type="text" style="width:120px;" placeholder="引数 例: count, spd" value="${(b.params.args || '').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'args', this.value)">
                                <span>)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'func_call':
                            blockDiv.className = 'maker-block color-func';
                            html = `
                                <span>[関数呼出]</span>
                                <input type="text" list="func-suggestions" style="width:96px;" placeholder="関数名" value="${(b.params.name || 'myFunc').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>(</span>
                                <input type="text" list="val-suggestions" style="width:120px;" placeholder="引数 例: 12, 200" value="${(b.params.args || '').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'args', this.value)">
                                <span>)</span>
                                <span style="opacity:0.85;">→ 戻り値先:</span>
                                <input type="text" list="var-suggestions" style="width:64px;" placeholder="任意" value="${(b.params.assignTo || '').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'assignTo', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'func_return':
                            blockDiv.className = 'maker-block color-func';
                            html = `
                                <span>[関数] return</span>
                                <input type="text" list="val-suggestions" style="width:100px;" placeholder="戻り値(任意)" value="${(b.params.value !== undefined ? String(b.params.value) : '').replace(/"/g, '&quot;')}" onchange="customCardMakerUpdateParam(${idx}, 'value', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'if': {
                            if (b.params.aifTol !== undefined) {
                                blockDiv.className = 'maker-block color-control';
                                html = `
                                    <span>[制御] <span style="color:#ffcc00;font-weight:bold;">aif</span>[<input type="text" class="block-param-input" style="width:40px;" value="${b.params.aifTol}" onchange="customCardMakerUpdateParam(${idx}, 'aifTol', this.value)">] (
                                    <input type="text" class="block-param-input" style="width:120px;" value="${b.params.aifCond}" onchange="customCardMakerUpdateParam(${idx}, 'aifCond', this.value)"> )</span>
                                    ${renderBlockControls(idx)}
                                `;
                                break;
                            }
                            let cond = b.params.cond || 'isBounced';
                            let normalizedCond = cond.replace(/\s+/g, '');
                            let selectVal = 'custom';
                            if (normalizedCond === 'isdestroyed' || cond === 'isDestroyed' || normalizedCond === 'destroyed') selectVal = 'isDestroyed';
                            else if (normalizedCond === 'isbounced' || cond === 'isBounced') selectVal = 'isBounced';
                            else if (normalizedCond === 'istouchedge' || cond === 'isTouchEdge') selectVal = 'isTouchEdge';
                            else if (normalizedCond === 'touchingedge' || cond === 'touchingEdge') selectVal = 'touchingEdge';
                            else if (normalizedCond === 'istouchbullet' || cond === 'isTouchBullet') selectVal = 'isTouchBullet';
                            else if (normalizedCond === 'touchingbullet' || cond === 'touchingBullet') selectVal = 'touchingBullet';
                            else if (normalizedCond === 'cardsecond==5*n' || cond === 'cardSecond == 5 * n') selectVal = 'cardSecond == 5 * n';
                            else if (normalizedCond === 'cardframe==60*n' || cond === 'cardFrame == 60 * n') selectVal = 'cardFrame == 60 * n';
                            else if (normalizedCond === 'touchcolor==#ff3333') selectVal = 'touchColor == #ff3333';
                            else if (normalizedCond === 'timer>1' || normalizedCond === 'timer>1.0') selectVal = 'timer > 1';
                            else if (normalizedCond === 'x<10') selectVal = 'x < 10';
                            else if (normalizedCond === 'x>758' || normalizedCond === 'x>590' || normalizedCond === 'x>790') selectVal = 'x > 758';
                            else if (normalizedCond === 'y<10') selectVal = 'y < 10';
                            else if (normalizedCond === 'y>886' || normalizedCond === 'y>890') selectVal = 'y > 886';
                            else if (normalizedCond === 'dist<150') selectVal = 'dist < 150';
                            else if (normalizedCond === 'color==#33ffff') selectVal = 'color == #33ffff';
                            else if (normalizedCond === 'color!=#33ffff') selectVal = 'color != #33ffff';
                            
                            blockDiv.className = 'maker-block color-control';
                            html = `
                                <span>[制御] もし</span>
                                <select onchange="customCardMakerOnIfCondSelectChange(${idx}, this.value)" style="margin-right: 4px;">
                                    <option value="isDestroyed" ${selectVal === 'isDestroyed' ? 'selected' : ''}>破壊された瞬間 (isDestroyed)</option>
                                    <option value="isBounced" ${selectVal === 'isBounced' ? 'selected' : ''}>壁に触れたら (isBounced)</option>
                                    <option value="isTouchEdge" ${selectVal === 'isTouchEdge' ? 'selected' : ''}>画面端に触れた瞬間 (isTouchEdge)</option>
                                    <option value="touchingEdge" ${selectVal === 'touchingEdge' ? 'selected' : ''}>画面端に接触中 (touchingEdge)</option>
                                    <option value="isTouchBullet" ${selectVal === 'isTouchBullet' ? 'selected' : ''}>弾に触れた瞬間 (isTouchBullet)</option>
                                    <option value="touchingBullet" ${selectVal === 'touchingBullet' ? 'selected' : ''}>弾に触れている間 (touchingBullet)</option>
                                    <option value="cardSecond == 5 * n" ${selectVal === 'cardSecond == 5 * n' ? 'selected' : ''}>5秒おきに (cardSecond == 5 * n)</option>
                                    <option value="cardFrame == 60 * n" ${selectVal === 'cardFrame == 60 * n' ? 'selected' : ''}>1秒(60F)おきに (cardFrame == 60 * n)</option>
                                    <option value="touchColor == #ff3333" ${selectVal === 'touchColor == #ff3333' ? 'selected' : ''}>触れた弾が赤なら (touchColor == #ff3333)</option>
                                    <option value="timer > 1" ${selectVal === 'timer > 1' ? 'selected' : ''}>1秒経過したら (timer > 1)</option>
                                    <option value="x < 10" ${selectVal === 'x < 10' ? 'selected' : ''}>画面左端に達したら (x < 10)</option>
                                    <option value="x > 758" ${selectVal === 'x > 758' ? 'selected' : ''}>画面右端に達したら (x > 758)</option>
                                    <option value="y < 10" ${selectVal === 'y < 10' ? 'selected' : ''}>画面上端に達したら (y < 10)</option>
                                    <option value="y > 886" ${selectVal === 'y > 886' ? 'selected' : ''}>画面下端に達したら (y > 886)</option>
                                    <option value="dist < 150" ${selectVal === 'dist < 150' ? 'selected' : ''}>相手に近づいたら (dist < 150)</option>
                                    <option value="color == #33ffff" ${selectVal === 'color == #33ffff' ? 'selected' : ''}>色がシアンなら (color == #33ffff)</option>
                                    <option value="color != #33ffff" ${selectVal === 'color != #33ffff' ? 'selected' : ''}>色がシアン以外なら (color != #33ffff)</option>
                                    <option value="custom" ${selectVal === 'custom' ? 'selected' : ''}>その他 (自由記述)</option>
                                </select>
                                <input type="text" id="if-cond-input-${idx}" list="val-suggestions" style="width:90px; display:${selectVal === 'custom' ? 'inline-block' : 'none'};" value="${cond}" onchange="customCardMakerUpdateParam(${idx}, 'cond', this.value)">
                                <span>なら</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'const_var':
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[const]</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>=</span>
                                <input type="text" list="val-suggestions" style="width:70px;" value="${b.params.value}" onchange="customCardMakerUpdateParam(${idx}, 'value', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'shared_var':
                            blockDiv.className = 'maker-block color-vars';
                            blockDiv.style.borderLeft = '3px solid #00e5ff';
                            html = `
                                <span style="color:#80f4ff; font-weight:bold;">[${b.params.isConst ? '共通const' : '共通変数'}]</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>=</span>
                                <input type="text" list="val-suggestions" style="width:70px;" value="${b.params.value}" onchange="customCardMakerUpdateParam(${idx}, 'value', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'set_var':
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[変数]</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>を</span>
                                <input type="text" list="${b.params.name === 'bulletImage' ? 'image-suggestions' : (b.params.name === 'color' ? 'color-suggestions' : 'val-suggestions')}" style="width:70px;" value="${b.params.value}" onchange="customCardMakerUpdateParam(${idx}, 'value', this.value)">
                                <span>にする</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'change_var':
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[変数]</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>を</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'op', this.value)">
                                    <option value="+" ${(b.params.op || '+') === '+' ? 'selected' : ''}>+=</option>
                                    <option value="-" ${b.params.op === '-' ? 'selected' : ''}>-=</option>
                                </select>
                                <input type="text" list="val-suggestions" style="width:70px;" value="${b.params.value}" onchange="customCardMakerUpdateParam(${idx}, 'value', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'floor_var':
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[変数]</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name || 'speed'}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>の小数点以下を切り捨てる</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'bullet_image_set':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 画像変更:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage || b.params.value || 'none')} ▾
                                </button>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'aim_from_enemy':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] ボスから見た相手の方向を向く (angleを設定)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'aim_at_target':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 相手の方向を向く (angleを設定)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'aim_at_coord':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 座標を向く X:</span>
                                <input type="text" list="val-suggestions" style="width:70px;" value="${b.params.targetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'targetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:70px;" value="${b.params.targetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'targetY', this.value)">
                                <span>(angleを設定)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'moving': {
                            blockDiv.className = 'maker-block color-motion';
                            let mx = b.params.x !== undefined ? b.params.x : '384';
                            let my = b.params.y !== undefined ? b.params.y : '180';
                            let mf = b.params.frames !== undefined ? b.params.frames : '60';
                            let mrx = b.params.randX !== undefined ? b.params.randX : '0';
                            let mry = b.params.randY !== undefined ? b.params.randY : '0';
                            html = `
                                <span>[移動]</span>
                                <button type="button" class="moving-picker-btn" onclick="openMovingPositionPicker(${idx})">📍 クリックで位置指定</button>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:62px;" value="${mx}" onchange="customCardMakerUpdateParam(${idx}, 'x', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:62px;" value="${my}" onchange="customCardMakerUpdateParam(${idx}, 'y', this.value)">
                                <span>ランダム ±X:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${mrx}" onchange="customCardMakerUpdateParam(${idx}, 'randX', this.value)">
                                <span>±Y:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${mry}" onchange="customCardMakerUpdateParam(${idx}, 'randY', this.value)">
                                <span>時間:</span>
                                <input type="text" list="val-suggestions" style="width:54px;" value="${mf}" onchange="customCardMakerUpdateParam(${idx}, 'frames', this.value)">
                                <span>F</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'move_owner':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[位置]</span>
                                <select style="min-width:180px;" onchange="customCardMakerUpdateParam(${idx}, 'preset', this.value)">
                                    <option value="center" ${(b.params.preset || 'center') === 'center' ? 'selected' : ''}>中央</option>
                                    <option value="right" ${b.params.preset === 'right' ? 'selected' : ''}>右</option>
                                    <option value="left" ${b.params.preset === 'left' ? 'selected' : ''}>左</option>
                                    <option value="farRight" ${b.params.preset === 'farRight' ? 'selected' : ''}>最右</option>
                                    <option value="farLeft" ${b.params.preset === 'farLeft' ? 'selected' : ''}>最左</option>
                                    <option value="rightUp" ${(b.params.preset === 'rightUp' || b.params.preset === 'enemyRightUp') ? 'selected' : ''}>右上（敵使用時、こっちから見て右上）</option>
                                    <option value="leftUp" ${(b.params.preset === 'leftUp' || b.params.preset === 'enemyLeftUp') ? 'selected' : ''}>左上（敵使用時、こっちから見て左上）</option>
                                </select>
                                <span>へ</span><span>時間</span>
                                <input type="text" list="val-suggestions" style="width:70px; min-width:70px;" value="${b.params.duration || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'duration', this.value)">
                                <span>秒</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'play_sound':
                            blockDiv.className = 'maker-block color-action';
                            html = `
                                <span>[効果音]</span>
                                <select style="min-width:180px;" onchange="customCardMakerUpdateParam(${idx}, 'soundName', this.value)">
                                    <option value="shot" ${(b.params.soundName || 'shot') === 'shot' ? 'selected' : ''}>ショット音 (se_tan00/小)</option>
                                    <option value="shot_raw" ${b.params.soundName === 'shot_raw' ? 'selected' : ''}>等倍ショット音 (se_tan00/大)</option>
                                    <option value="laser" ${b.params.soundName === 'laser' ? 'selected' : ''}>細レーザー音 (se_lazer00)</option>
                                    <option value="laser_heavy" ${b.params.soundName === 'laser_heavy' ? 'selected' : ''}>太レーザー音 (se_gun00)</option>
                                    <option value="charge" ${b.params.soundName === 'charge' ? 'selected' : ''}>チャージ音1 (se_ch00)</option>
                                    <option value="charge2" ${b.params.soundName === 'charge2' ? 'selected' : ''}>チャージ音2 (se_ch02)</option>
                                    <option value="maspa_short" ${b.params.soundName === 'maspa_short' ? 'selected' : ''}>マスパ短 (bomb)</option>
                                    <option value="maspa_long" ${b.params.soundName === 'maspa_long' ? 'selected' : ''}>マスパ長 (bomb2)</option>
                                    <option value="don00" ${b.params.soundName === 'don00' ? 'selected' : ''}>ドン音 (se_don00)</option>
                                    <option value="change" ${b.params.soundName === 'change' ? 'selected' : ''}>切り替え音 (change)</option>
                                    <option value="boon00" ${b.params.soundName === 'boon00' ? 'selected' : ''}>アビリティ音 (se_boon00)</option>
                                    <option value="boon01" ${b.params.soundName === 'boon01' ? 'selected' : ''}>回復/警告音 (se_boon01)</option>
                                </select>
                                <button class="menu-btn" style="min-width:32px; height:24px; padding:0 6px; margin:0 0 0 6px; line-height:22px; vertical-align:middle; background:linear-gradient(135deg, #005544 0%, #002211 100%); border-color:#00ffcc; color:#00ffcc; font-weight:bold; cursor:pointer;" onclick="playSound('${b.params.soundName || 'shot'}', true)">試聴 ▶</button>
                                <span>を鳴らす</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'bullet': {
                            blockDiv.className = 'maker-block color-action';
                            let bType = b.params.bulletType || 'normal';
                            let isLife = (bType === 'life');
                            let isTrail = (bType === 'trail');
                            let isLaser = (bType === 'laser');
                            let isNormal = (bType === 'normal');

                            let customVarsHtml = '';
                            let cVars = b.params.customVars || {};
                            let accelVal = (cVars.accel !== undefined) ? cVars.accel : (cVars.acceleration !== undefined ? cVars.acceleration : '0');
                            let cvKeys = Object.keys(cVars).filter(k => k !== 'accel' && k !== 'acceleration');
                            if (cvKeys.length > 0) {
                                customVarsHtml = `<div style="margin-top:6px; padding:4px 6px; background:rgba(0,0,0,0.25); border-radius:4px; font-size:12px;">
                                    <span style="color:#00ffcc; font-weight:bold;">自作変数:</span>
                                    ${cvKeys.map(k => `
                                        <span style="display:inline-block; margin:2px 6px 2px 0;">
                                            <span style="color:#ffcc66;">${k}:</span>
                                            <input type="text" list="val-suggestions" style="width:50px;" value="${cVars[k]}" onchange="customCardMakerUpdateBulletCustomVar(${idx}, '${k}', this.value)">
                                            <button type="button" style="padding:0 4px; font-size:10px; color:#ff4444; background:transparent; border:none; cursor:pointer;" onclick="customCardMakerDeleteBulletCustomVar(${idx}, '${k}')" title="削除">×</button>
                                        </span>
                                    `).join('')}
                                </div>`;
                            }

                            html = `
                                <span style="color:#00ffcc; font-weight:bold;">[汎用弾] bullet(...)</span>
                                <span>種類:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${bType === 'normal' ? 'selected' : ''}>通常弾 (normal)</option>
                                    <option value="life" ${bType === 'life' ? 'selected' : ''}>耐久弾 (life)</option>
                                    <option value="trail" ${bType === 'trail' ? 'selected' : ''}>軌跡弾 (trail)</option>
                                    <option value="laser" ${bType === 'laser' ? 'selected' : ''}>レーザー (laser)</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx}, 'bulletImage')" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                ${isLaser ? `
                                    <span>太さ:</span>
                                    <input type="text" list="val-suggestions" style="width:36px;" value="${b.params.laserWidth !== undefined ? b.params.laserWidth : '20'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                ` : `
                                    <span>半径:</span>
                                    <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                `}
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${(b.params.coordMode === 'relative' || b.params.isAbsolute === 'false' || b.params.isAbsolute === false) ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${(b.params.coordMode === 'absolute' || b.params.isAbsolute === 'true' || b.params.isAbsolute === true) ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>透明度:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.transparency !== undefined ? b.params.transparency : '0'}" onchange="customCardMakerUpdateParam(${idx}, 'transparency', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed !== undefined ? b.params.speed : (isLaser ? '0' : '200')}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>加速度:</span>
                                <input type="text" list="val-suggestions" style="width:44px;" value="${accelVal}" onchange="if (this.value.trim() === '' || this.value.trim() === '0') { customCardMakerDeleteBulletCustomVar(${idx}, 'accel'); customCardMakerDeleteBulletCustomVar(${idx}, 'acceleration'); } else { customCardMakerUpdateBulletCustomVar(${idx}, 'accel', this.value); }">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle !== undefined ? b.params.angle : 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>way数:</span>
                                <input type="text" list="val-suggestions" style="width:36px;" value="${b.params.way !== undefined ? b.params.way : '1'}" onchange="customCardMakerUpdateParam(${idx}, 'way', this.value)">
                                <span>間隔/範囲:</span>
                                <input type="text" placeholder="全方位" list="val-suggestions" style="width:44px;" value="${b.params.distance !== undefined ? b.params.distance : ''}" onchange="customCardMakerUpdateParam(${idx}, 'distance', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'distanceType', this.value)">
                                    <option value="total" ${b.params.distanceType !== 'step' ? 'selected' : ''}>全体幅</option>
                                    <option value="step" ${b.params.distanceType === 'step' ? 'selected' : ''}>弾間隔</option>
                                </select>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || b.params.x || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || b.params.y || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${isLife ? `
                                    <span style="color:#ff77aa; font-weight:bold;">HP(耐久):</span>
                                    <input type="text" list="val-suggestions" style="width:45px; border-color:#ff77aa;" value="${b.params.health || '200'}" onchange="customCardMakerUpdateParam(${idx}, 'health', this.value)">
                                ` : ''}
                                ${isTrail ? `
                                    <span style="color:#ffff66;">伸び:</span>
                                    <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.growTime || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)">
                                    <span style="color:#ffff66;">維持:</span>
                                    <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.keepTime || '0.3'}" onchange="customCardMakerUpdateParam(${idx}, 'keepTime', this.value)">
                                    <span style="color:#ffff66;">縮み:</span>
                                    <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.shrinkTime || '0.5'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)">
                                    <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${b.params.round === 'true' || b.params.round === true || b.params.round === undefined ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'round', this.checked ? 'true' : 'false')">丸</label>
                                ` : ''}
                                ${isLaser ? `
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">長さ:</span><input type="text" list="val-suggestions" style="width:44px;" value="${b.params.laserLength !== undefined ? b.params.laserLength : '1200'}" onchange="customCardMakerUpdateParam(${idx}, 'laserLength', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">判定長:</span><input type="text" placeholder="自動" list="val-suggestions" style="width:44px;" value="${b.params.hitLength !== undefined ? b.params.hitLength : ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitLength', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="向き（角度）方向への見た目位置オフセット（正=前方 / 負=後方）"><span style="color:#66eeff;">前方:</span><input type="text" list="val-suggestions" style="width:38px;" value="${b.params.laserOffset !== undefined ? b.params.laserOffset : '0'}" onchange="customCardMakerUpdateParam(${idx}, 'laserOffset', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;" title="向き（角度）方向への当たり判定位置オフセット（正=前方 / 負=後方）"><span style="color:#66eeff;">判定前方:</span><input type="text" list="val-suggestions" style="width:38px;" value="${b.params.hitOffset !== undefined ? b.params.hitOffset : '0'}" onchange="customCardMakerUpdateParam(${idx}, 'hitOffset', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">予告:</span><input type="text" list="val-suggestions" style="width:34px;" value="${b.params.warningTime !== undefined ? b.params.warningTime : '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">展開:</span><input type="text" list="val-suggestions" style="width:34px;" value="${b.params.growTime !== undefined ? b.params.growTime : '0.15'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">照射:</span><input type="text" list="val-suggestions" style="width:34px;" value="${b.params.activeTime !== undefined ? b.params.activeTime : '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#66eeff;">収束:</span><input type="text" list="val-suggestions" style="width:34px;" value="${b.params.shrinkTime !== undefined ? b.params.shrinkTime : '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#ffdd77;">予告太さ:</span><input type="text" list="val-suggestions" style="width:34px;" value="${b.params.warningWidth !== undefined ? b.params.warningWidth : '4'}" onchange="customCardMakerUpdateParam(${idx}, 'warningWidth', this.value)"></span>
                                    <span style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><span style="color:#ffdd77;">予告画像:</span><button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx}, 'warningImage')" title="予告線に引き延ばす画像を選択">${getBulletImageDisplayName(b.params.warningImage !== undefined ? b.params.warningImage : 'whitesimple')} ▾</button></span>
                                    <label style="margin-left:4px; font-size:11px; cursor:pointer; color:#ffdd77;" title="発射元に光玉（発射口）を描画します"><input type="checkbox" ${b.params.originOrb !== 'false' && b.params.originOrb !== false ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'originOrb', this.checked ? 'true' : 'false')">根元玉</label>
                                ` : ''}
                                <label style="margin-left:4px; font-size:11px; cursor:pointer;" title="ボム等の弾消し耐性（HP破壊やボムダメージは有効）"><input type="checkbox" ${(b.params.destroyResist === 'true' || b.params.destroyResist === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'destroyResist', this.checked ? 'true' : 'false')">耐性</label>
                                <label style="margin-left:4px; font-size:11px; cursor:pointer; color:#ffee77;" title="弾を加算合成（lighter）で描画して光らせます"><input type="checkbox" ${(b.params.blend === 'lighter' || b.params.blend === 'true' || b.params.blend === true || b.params.additive === 'true' || b.params.additive === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'blend', this.checked ? 'lighter' : 'source-over')">加算合成</label>
                                <button type="button" class="menu-btn" style="min-width:24px; height:22px; padding:0 5px; font-size:11px; margin-left:4px;" onclick="customCardMakerAddBulletCustomVar(${idx})" title="この弾専用の変数を追加">+変数</button>
                                ${renderBlockControls(idx)}
                                ${customVarsHtml}
                            `;
                            break;
                        }
                        case 'shape': {
                            blockDiv.className = 'maker-block color-action';
                            let bp = b.params || {};
                            let bType = bp.bulletType || 'normal';
                            let sName = bp.shape || 'star';
                            let sMode = bp.mode || 'expand';
                            let isLife = (bType === 'life');
                            let isTrail = (bType === 'trail');
                            let isLaser = (bType === 'laser');
                            let isDraw = (sMode === 'draw');
                            let isMove = (sMode === 'move');
                            let isPlace = (sMode === 'place');
                            let hasSides = ['polygon', 'star', 'pentagram', 'flower'].includes(sName);
                            let hasInner = ['star', 'star4', 'flower', 'crescent'].includes(sName);
                            let hasTurns = ['spiral', 'wave'].includes(sName);
                            let hasArc = (sName === 'arc');
                            let hasAspect = ['ellipse', 'square', 'diamond', 'wave', 'infinity', 'grid'].includes(sName);

                            let customVarsHtml = '';
                            let cVars = bp.customVars || {};
                            let accelVal = (cVars.accel !== undefined) ? cVars.accel : (cVars.acceleration !== undefined ? cVars.acceleration : '0');
                            let cvKeys = Object.keys(cVars).filter(k => k !== 'accel' && k !== 'acceleration');
                            if (cvKeys.length > 0) {
                                customVarsHtml = `<div style="margin-top:6px; padding:4px 6px; background:rgba(0,0,0,0.25); border-radius:4px; font-size:12px;">
                                    <span style="color:#00ffcc; font-weight:bold;">自作変数:</span>
                                    ${cvKeys.map(k => `
                                        <span style="display:inline-block; margin:2px 6px 2px 0;">
                                            <span style="color:#ffcc66;">${k}:</span>
                                            <input type="text" list="val-suggestions" style="width:50px;" value="${cVars[k]}" onchange="customCardMakerUpdateBulletCustomVar(${idx}, '${k}', this.value)">
                                            <button type="button" style="padding:0 4px; font-size:10px; color:#ff4444; background:transparent; border:none; cursor:pointer;" onclick="customCardMakerDeleteBulletCustomVar(${idx}, '${k}')" title="削除">×</button>
                                        </span>
                                    `).join('')}
                                </div>`;
                            }

                            const shapeOpts = [
                                ['star', '星 (star)'], ['pentagram', '五芒星 (pentagram)'], ['hexagram', '六芒星 (hexagram)'], ['star4', '四芒星 (star4)'],
                                ['heart', 'ハート (heart)'], ['butterfly', '蝶 (butterfly)'], ['flower', '花 (flower)'], ['crescent', '三日月 (crescent)'],
                                ['circle', '円 (circle)'], ['ellipse', '楕円 (ellipse)'], ['triangle', '三角 (triangle)'], ['square', '四角 (square)'],
                                ['diamond', 'ひし形 (diamond)'], ['pentagon', '五角形 (pentagon)'], ['hexagon', '六角形 (hexagon)'], ['octagon', '八角形 (octagon)'],
                                ['polygon', '正N角形 (polygon)'], ['cross', '十字 (cross)'], ['x', 'バツ (x)'], ['arrow', '矢印 (arrow)'],
                                ['infinity', '無限 (infinity)'], ['spiral', '渦巻き (spiral)'], ['wave', 'サイン波 (wave)'], ['line', '直線 (line)'],
                                ['arc', '円弧 (arc)'], ['grid', '格子 (grid)']
                            ];
                            const modeOpts = [
                                ['expand', '拡大展開 (expand)'],
                                ['move', '平行移動 (move)'],
                                ['place', 'その場配置 (place)'],
                                ['outward', '等速拡散 (outward)'],
                                ['inward', '中心収束 (inward)'],
                                ['normal', '辺の法線 (normal)'],
                                ['tangent', '輪郭の接線 (tangent)'],
                                ['draw', '一筆書き (draw)']
                            ];
                            const bulletDirOpts = [
                                ['auto', '自動'], ['outward', '外向き'], ['inward', '内向き'],
                                ['tangent', '接線'], ['normal', '法線'], ['shape', '図形向き'], ['target', '自機狙い']
                            ];

                            html = `
                                <span style="color:#66e0ff; font-weight:bold;">[図形弾] shape(...)</span>
                                <span>図形:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'shape', this.value)">
                                    ${shapeOpts.map(([v, lbl]) => `<option value="${v}" ${sName === v ? 'selected' : ''}>${lbl}</option>`).join('')}
                                    ${!shapeOpts.some(([v]) => v === sName) ? `<option value="${sName}" selected>${sName}</option>` : ''}
                                </select>
                                <span>出し方:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'mode', this.value)">
                                    ${modeOpts.map(([v, lbl]) => `<option value="${v}" ${sMode === v ? 'selected' : ''}>${lbl}</option>`).join('')}
                                </select>
                                <span>向き:</span>
                                <input type="text" list="val-suggestions" style="width:54px;" placeholder="angle/player" value="${bp.angle !== undefined ? bp.angle : 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                ${isMove ? `
                                    <span>飛ぶ向き:</span>
                                    <input type="text" list="val-suggestions" style="width:50px;" placeholder="向きと同じ" value="${bp.moveAngle || ''}" onchange="customCardMakerUpdateParam(${idx}, 'moveAngle', this.value)">
                                ` : ''}
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:36px;" value="${bp.count || '30'}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>サイズ:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" placeholder="${sMode === 'expand' ? '0' : '100'}" value="${bp.size !== undefined ? bp.size : ''}" onchange="customCardMakerUpdateParam(${idx}, 'size', this.value)">
                                ${!isPlace ? `
                                    <span>速度:</span>
                                    <input type="text" list="val-suggestions" style="width:46px;" value="${bp.speed !== undefined ? bp.speed : (isLaser ? '0' : '180')}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                ` : ''}
                                <span>加速度:</span>
                                <input type="text" list="val-suggestions" style="width:44px;" value="${accelVal}" onchange="if (this.value.trim() === '' || this.value.trim() === '0') { customCardMakerDeleteBulletCustomVar(${idx}, 'accel'); customCardMakerDeleteBulletCustomVar(${idx}, 'acceleration'); } else { customCardMakerUpdateBulletCustomVar(${idx}, 'accel', this.value); }">
                                <span>ひねり:</span>
                                <input type="text" list="val-suggestions" style="width:34px;" value="${bp.twist || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'twist', this.value)">
                                <span>層数:</span>
                                <input type="text" list="val-suggestions" style="width:28px;" value="${bp.layers || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'layers', this.value)">
                                ${hasSides ? `<span>角/花びら:</span><input type="text" list="val-suggestions" style="width:30px;" placeholder="5" value="${bp.sides || ''}" onchange="customCardMakerUpdateParam(${idx}, 'sides', this.value)">` : ''}
                                ${hasInner ? `<span>凹み比:</span><input type="text" list="val-suggestions" style="width:34px;" placeholder="0.42" value="${bp.innerRatio || ''}" onchange="customCardMakerUpdateParam(${idx}, 'innerRatio', this.value)">` : ''}
                                ${hasTurns ? `<span>巻/波数:</span><input type="text" list="val-suggestions" style="width:30px;" placeholder="2" value="${bp.turns || ''}" onchange="customCardMakerUpdateParam(${idx}, 'turns', this.value)">` : ''}
                                ${hasArc ? `<span>開き角:</span><input type="text" list="val-suggestions" style="width:36px;" placeholder="180" value="${bp.arcAngle || ''}" onchange="customCardMakerUpdateParam(${idx}, 'arcAngle', this.value)">` : ''}
                                ${hasAspect ? `<span>縦横比:</span><input type="text" list="val-suggestions" style="width:34px;" placeholder="自動" value="${bp.aspect || ''}" onchange="customCardMakerUpdateParam(${idx}, 'aspect', this.value)">` : ''}
                                ${isDraw ? `
                                    <span>間隔(F):</span><input type="text" list="val-suggestions" style="width:28px;" value="${bp.interval || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'interval', this.value)">
                                    <span>1回弾数:</span><input type="text" list="val-suggestions" style="width:28px;" value="${bp.step || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'step', this.value)">
                                    <span>描画後:</span>
                                    <select onchange="customCardMakerUpdateParam(${idx}, 'drawMode', this.value)">
                                        <option value="auto" ${(bp.drawMode || 'auto') === 'auto' ? 'selected' : ''}>自動</option>
                                        <option value="place" ${bp.drawMode === 'place' ? 'selected' : ''}>配置</option>
                                        <option value="move" ${bp.drawMode === 'move' ? 'selected' : ''}>平行移動</option>
                                        <option value="expand" ${bp.drawMode === 'expand' ? 'selected' : ''}>拡大</option>
                                        <option value="outward" ${bp.drawMode === 'outward' ? 'selected' : ''}>外向き</option>
                                        <option value="inward" ${bp.drawMode === 'inward' ? 'selected' : ''}>内向き</option>
                                        <option value="normal" ${bp.drawMode === 'normal' ? 'selected' : ''}>法線</option>
                                        <option value="tangent" ${bp.drawMode === 'tangent' ? 'selected' : ''}>接線</option>
                                    </select>
                                    <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${(bp.hold !== undefined && bp.hold !== '' && bp.hold !== 'false' && bp.hold !== false && bp.hold !== '0') ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'hold', this.checked ? 'true' : 'false')">描き終わるまで停止</label>
                                    ${(bp.hold !== undefined && bp.hold !== '' && bp.hold !== 'false' && bp.hold !== false && bp.hold !== '0') ? `
                                        <span>溜め(F):</span><input type="text" list="val-suggestions" style="width:32px;" value="${(bp.hold === 'true' || bp.hold === true) ? '0' : bp.hold}" onchange="customCardMakerUpdateParam(${idx}, 'hold', (this.value.trim() === '' || this.value.trim() === '0') ? 'true' : this.value.trim())">
                                    ` : ''}
                                    <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${(bp.wait === 'true' || bp.wait === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'wait', this.checked ? 'true' : 'false')">完了待機</label>
                                    <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${(bp.follow === 'true' || bp.follow === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'follow', this.checked ? 'true' : 'false')">追従</label>
                                ` : ''}
                                <span>種類:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${bType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="life" ${bType === 'life' ? 'selected' : ''}>耐久弾</option>
                                    <option value="trail" ${bType === 'trail' ? 'selected' : ''}>軌跡弾</option>
                                    <option value="laser" ${bType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx}, 'bulletImage')" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(bp.bulletImage)} ▾
                                </button>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:70px;" value="${bp.color || '#ff3366'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${bp.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${bp.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <span>弾向き:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletDir', this.value)">
                                    ${bulletDirOpts.map(([v, lbl]) => `<option value="${v}" ${(bp.bulletDir || 'auto') === v ? 'selected' : ''}>${lbl}</option>`).join('')}
                                </select>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${(bp.coordMode !== 'absolute' && bp.isAbsolute !== 'true' && bp.isAbsolute !== true) ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${(bp.coordMode === 'absolute' || bp.isAbsolute === 'true' || bp.isAbsolute === true) ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:38px;" value="${bp.offsetX || bp.x || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:38px;" value="${bp.offsetY || bp.y || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${isLife ? `<span>HP:</span><input type="text" list="val-suggestions" style="width:42px;" value="${bp.health || '200'}" onchange="customCardMakerUpdateParam(${idx}, 'health', this.value)">` : ''}
                                ${isTrail ? `
                                    <span>伸び:</span><input type="text" list="val-suggestions" style="width:30px;" value="${bp.growTime || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)">
                                    <span>維持:</span><input type="text" list="val-suggestions" style="width:30px;" value="${bp.keepTime || '0.3'}" onchange="customCardMakerUpdateParam(${idx}, 'keepTime', this.value)">
                                    <span>縮み:</span><input type="text" list="val-suggestions" style="width:30px;" value="${bp.shrinkTime || '0.5'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)">
                                ` : ''}
                                ${isLaser ? `
                                    <span>太さ:</span><input type="text" list="val-suggestions" style="width:34px;" value="${bp.laserWidth || '20'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                    <span>長さ:</span><input type="text" list="val-suggestions" style="width:42px;" value="${bp.laserLength || '1200'}" onchange="customCardMakerUpdateParam(${idx}, 'laserLength', this.value)">
                                    <span>予告:</span><input type="text" list="val-suggestions" style="width:32px;" value="${bp.warningTime || '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)">
                                    <span>照射:</span><input type="text" list="val-suggestions" style="width:32px;" value="${bp.activeTime || '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)">
                                ` : ''}
                                <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${(bp.reverse === 'true' || bp.reverse === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'reverse', this.checked ? 'true' : 'false')">逆回り</label>
                                <label style="margin-left:4px; font-size:11px; cursor:pointer;"><input type="checkbox" ${(bp.destroyResist === 'true' || bp.destroyResist === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'destroyResist', this.checked ? 'true' : 'false')">耐性</label>
                                <label style="margin-left:4px; font-size:11px; cursor:pointer; color:#ffee77;"><input type="checkbox" ${(bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true) ? 'checked' : ''} onchange="customCardMakerUpdateParam(${idx}, 'blend', this.checked ? 'lighter' : 'source-over')">加算合成</label>
                                <button type="button" class="menu-btn" style="min-width:24px; height:22px; padding:0 5px; font-size:11px; margin-left:4px;" onclick="customCardMakerAddBulletCustomVar(${idx})" title="この図形弾専用の変数を追加">+変数</button>
                                ${renderBlockControls(idx)}
                                ${customVarsHtml}
                            `;
                            break;
                        }
                        case 'spawn_bullet':
                            blockDiv.className = 'maker-block color-action';
                            html = `
                                <span>[発射] 弾を発射する - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_bullet_resist':
                            blockDiv.className = 'maker-block color-action';
                            blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="color:#ffcc66; font-weight:bold;">[発射] 弾を発射する(耐性) - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_ring':
                            blockDiv.className = 'maker-block color-action';
                            html = `
                                <span>[発射] 全方位円形弾 - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.angle || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_ring_resist':
                            blockDiv.className = 'maker-block color-action';
                            blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="color:#ffcc66; font-weight:bold;">[発射] 全方位円形弾(耐性) - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.angle || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_way':
                            blockDiv.className = 'maker-block color-action';
                            html = `
                                <span>[発射] Way弾 - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>中心角:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>分散角:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.spread}" onchange="customCardMakerUpdateParam(${idx}, 'spread', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_way_resist':
                            blockDiv.className = 'maker-block color-action';
                            blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="color:#ffcc66; font-weight:bold;">[発射] Way弾(耐性) - 見た目:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'bulletType', this.value)">
                                    <option value="normal" ${b.params.bulletType === 'normal' ? 'selected' : ''}>通常弾</option>
                                    <option value="laser" ${b.params.bulletType === 'laser' ? 'selected' : ''}>レーザー</option>
                                </select>
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>中心角:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>分散角:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.spread}" onchange="customCardMakerUpdateParam(${idx}, 'spread', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'spawn_trail':
                        case 'spawn_trail_resist': {
                            let isRes = b.type === 'spawn_trail_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 軌跡弾${isRes ? '(耐性)' : ''} - 色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#00ffff'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed || '200'}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '8'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>発生:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.growTime || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)">
                                <span>持続:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.keepTime || '0.3'}" onchange="customCardMakerUpdateParam(${idx}, 'keepTime', this.value)">
                                <span>縮小:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.shrinkTime || '0.5'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)">
                                <span>丸み:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'round', this.value)">
                                    <option value="true" ${b.params.round !== 'false' && b.params.round !== false ? 'selected' : ''}>あり</option>
                                    <option value="false" ${b.params.round === 'false' || b.params.round === false ? 'selected' : ''}>なし</option>
                                </select>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_laser_way':
                        case 'spawn_laser_way_resist': {
                            let isRes = b.type === 'spawn_laser_way_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 軌跡弾Way${isRes ? '(耐性)' : ''} - 色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed || '200'}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>中心角:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count || '3'}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>分散角:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.spread || '45'}" onchange="customCardMakerUpdateParam(${idx}, 'spread', this.value)">
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>発生:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.growTime || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)">
                                <span>持続:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.keepTime || '0.3'}" onchange="customCardMakerUpdateParam(${idx}, 'keepTime', this.value)">
                                <span>縮小:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.shrinkTime || '0.5'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)">
                                <span>丸み:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'round', this.value)">
                                    <option value="true" ${b.params.round !== 'false' && b.params.round !== false ? 'selected' : ''}>あり</option>
                                    <option value="false" ${b.params.round === 'false' || b.params.round === false ? 'selected' : ''}>なし</option>
                                </select>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_laser_ring':
                        case 'spawn_laser_ring_resist': {
                            let isRes = b.type === 'spawn_laser_ring_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 軌跡弾Ring${isRes ? '(耐性)' : ''} - 色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#ff3333'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.speed || '200'}" onchange="customCardMakerUpdateParam(${idx}, 'speed', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>弾数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>半径:</span>
                                <input type="text" list="val-suggestions" style="width:30px;" value="${b.params.radius || '6'}" onchange="customCardMakerUpdateParam(${idx}, 'radius', this.value)">
                                <span>発生:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.growTime || '0.2'}" onchange="customCardMakerUpdateParam(${idx}, 'growTime', this.value)">
                                <span>持続:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.keepTime || '0.3'}" onchange="customCardMakerUpdateParam(${idx}, 'keepTime', this.value)">
                                <span>縮小:</span>
                                <input type="text" list="val-suggestions" style="width:35px;" value="${b.params.shrinkTime || '0.5'}" onchange="customCardMakerUpdateParam(${idx}, 'shrinkTime', this.value)">
                                <span>丸み:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'round', this.value)">
                                    <option value="true" ${b.params.round !== 'false' && b.params.round !== false ? 'selected' : ''}>あり</option>
                                    <option value="false" ${b.params.round === 'false' || b.params.round === false ? 'selected' : ''}>なし</option>
                                </select>
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                <span>画像:</span>
                                <button type="button" class="bullet-picker-btn" onclick="openBulletImagePicker(${idx})" title="クリックして展開・画像を選択">
                                    ${getBulletImageDisplayName(b.params.bulletImage)} ▾
                                </button>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_beam':
                        case 'spawn_beam_resist': {
                            let isRes = b.type === 'spawn_beam_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 設置レーザー${isRes ? '(耐性)' : ''} - 予告:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.warningTime || '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)">
                                <span>秒, 照射:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.activeTime || '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)">
                                <span>秒, 太さ:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.laserWidth || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_beam_way':
                        case 'spawn_beam_way_resist': {
                            let isRes = b.type === 'spawn_beam_way_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 設置レーザーWay${isRes ? '(耐性)' : ''} - 予告:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.warningTime || '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)">
                                <span>秒, 照射:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.activeTime || '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)">
                                <span>秒, 太さ:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.laserWidth || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                <span>中心角:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>本数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count || '3'}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>分散角:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.spread || '45'}" onchange="customCardMakerUpdateParam(${idx}, 'spread', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_beam_ring':
                        case 'spawn_beam_ring_resist': {
                            let isRes = b.type === 'spawn_beam_ring_resist';
                            blockDiv.className = 'maker-block color-action';
                            if (isRes) blockDiv.style.border = '1.5px dashed #ffb833';
                            html = `
                                <span style="${isRes ? 'color:#ffcc66; font-weight:bold;' : ''}">[発射] 設置レーザーRing${isRes ? '(耐性)' : ''} - 予告:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.warningTime || '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)">
                                <span>秒, 照射:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.activeTime || '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)">
                                <span>秒, 太さ:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.laserWidth || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                <span>角度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.angle || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'angle', this.value)">
                                <span>本数:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.count || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'count', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'coordMode', this.value)">
                                    <option value="relative" ${b.params.coordMode === 'relative' ? 'selected' : ''}>相対座標</option>
                                    <option value="absolute" ${b.params.coordMode === 'absolute' ? 'selected' : ''}>絶対座標</option>
                                </select>
                                <span>判定:</span>
                                <input type="text" placeholder="自動" list="val-suggestions" style="width:30px;" value="${b.params.hitRadius || ''}" onchange="customCardMakerUpdateParam(${idx}, 'hitRadius', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'spawn_magic_circle':
                            blockDiv.className = 'maker-block color-action';
                            html = `
                                <span>[子弾] 魔法陣弾を発射する - 色:</span>
                                <input type="text" list="color-suggestions" style="width:76px;" value="${b.params.color || '#00ffff'}" onchange="customCardMakerUpdateParam(${idx}, 'color', this.value)">
                                <span>X:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetX || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetX', this.value)">
                                <span>Y:</span>
                                <input type="text" list="val-suggestions" style="width:40px;" value="${b.params.offsetY || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'offsetY', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'speed_scale':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[speed] ${b.params.mode === 'fast' ? 'fast' : 'slow'} e:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.effect || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'effect', this.value)">
                                <span>f:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.delay || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'delay', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'homing':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 相手を追尾する - 回転速度:</span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.turnSpeed}" onchange="customCardMakerUpdateParam(${idx}, 'turnSpeed', this.value)">
                                <span>度/秒</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'set_laser':
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[設定] 設置レーザー - 予告:</span>
                                <input type="text" list="val-suggestions" style="width:45px;" value="${b.params.warningTime || '1.0'}" onchange="customCardMakerUpdateParam(${idx}, 'warningTime', this.value)">
                                <span>秒, 照射:</span>
                                <input type="text" list="val-suggestions" style="width:45px;" value="${b.params.activeTime || '1.5'}" onchange="customCardMakerUpdateParam(${idx}, 'activeTime', this.value)">
                                <span>秒, 太さ:</span>
                                <input type="text" list="val-suggestions" style="width:45px;" value="${b.params.laserWidth || '12'}" onchange="customCardMakerUpdateParam(${idx}, 'laserWidth', this.value)">
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'tween_var':
                        case 'tween_var_wait': {
                            let mode = b.params.mode || 'seconds';
                            let isWait = b.type === 'tween_var_wait';
                            let easing = b.params.easing || 'linear';
                            blockDiv.className = 'maker-block color-vars';
                            html = `
                                <span>[変数] ${isWait ? 'スムーズ移行して待つ' : 'スムーズ移行'}</span>
                                <input type="text" list="var-suggestions" style="width:75px;" value="${b.params.name || 'angle'}" onchange="customCardMakerUpdateParam(${idx}, 'name', this.value)">
                                <span>を</span>
                                <input type="text" list="val-suggestions" style="width:55px;" value="${b.params.from || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'from', this.value)">
                                <span>から</span>
                                <input type="text" list="val-suggestions" style="width:55px;" value="${b.params.to || '360'}" onchange="customCardMakerUpdateParam(${idx}, 'to', this.value)">
                                <span>へ</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'mode', this.value)">
                                    <option value="seconds" ${mode === 'seconds' ? 'selected' : ''}>秒で</option>
                                    <option value="frames"  ${mode === 'frames'  ? 'selected' : ''}>フレームで</option>
                                    <option value="step"    ${mode === 'step'    ? 'selected' : ''}>ずつ（毎フレーム）</option>
                                    <option value="vecstep" ${mode === 'vecstep' ? 'selected' : ''}>等速（ベクトル）で</option>
                                </select>
                                ${(mode !== 'step' && mode !== 'vecstep') ? `
                                    <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.duration || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'duration', this.value)">
                                    <select onchange="customCardMakerUpdateParam(${idx}, 'easing', this.value)">
                                        <option value="linear" ${easing === 'linear' ? 'selected' : ''}>等速</option>
                                        <option value="easeIn" ${easing === 'easeIn' ? 'selected' : ''}>加速</option>
                                        <option value="easeOut" ${easing === 'easeOut' ? 'selected' : ''}>減速</option>
                                        <option value="easeInOut" ${easing === 'easeInOut' ? 'selected' : ''}>加減速</option>
                                    </select>
                                ` : `
                                    <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.stepVal || '5'}" onchange="customCardMakerUpdateParam(${idx}, 'stepVal', this.value)">
                                `}
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'tween_angle':
                        case 'tween_angle_wait': {
                            let mode = b.params.mode || 'seconds';
                            let isWait = b.type === 'tween_angle_wait';
                            let easing = b.params.easing || 'linear';
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 角度を${isWait ? 'スムーズに変えて待つ' : 'スムーズに変える'}</span>
                                <input type="text" list="val-suggestions" style="width:55px;" value="${b.params.from || '0'}" onchange="customCardMakerUpdateParam(${idx}, 'from', this.value)">
                                <span>から</span>
                                <input type="text" list="val-suggestions" style="width:55px;" value="${b.params.to || '360'}" onchange="customCardMakerUpdateParam(${idx}, 'to', this.value)">
                                <span>へ</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'mode', this.value)">
                                    <option value="seconds" ${mode === 'seconds' ? 'selected' : ''}>秒で</option>
                                    <option value="frames"  ${mode === 'frames'  ? 'selected' : ''}>フレームで</option>
                                </select>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.duration || '1'}" onchange="customCardMakerUpdateParam(${idx}, 'duration', this.value)">
                                <select onchange="customCardMakerUpdateParam(${idx}, 'easing', this.value)">
                                    <option value="linear" ${easing === 'linear' ? 'selected' : ''}>等速</option>
                                    <option value="easeIn" ${easing === 'easeIn' ? 'selected' : ''}>加速</option>
                                    <option value="easeOut" ${easing === 'easeOut' ? 'selected' : ''}>減速</option>
                                    <option value="easeInOut" ${easing === 'easeInOut' ? 'selected' : ''}>加減速</option>
                                </select>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        }
                        case 'blend_set':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 合成モード:</span>
                                <select onchange="customCardMakerUpdateParam(${idx}, 'blend', this.value)">
                                    <option value="lighter" ${b.params.blend !== 'source-over' ? 'selected' : ''}>加算合成 (lighter)</option>
                                    <option value="source-over" ${b.params.blend === 'source-over' ? 'selected' : ''}>通常合成 (source-over)</option>
                                </select>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'bounce':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 壁で跳ね返る (isBouncedを設定)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'bounce_all':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 全方位で反射する (isBouncedを設定)</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'to_front':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 弾を最前面に移動</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'to_back':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 弾を最背面に移動</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                        case 'advance':
                            blockDiv.className = 'maker-block color-motion';
                            html = `
                                <span>[動作] 進行方向に </span>
                                <input type="text" list="val-suggestions" style="width:50px;" value="${b.params.distance || '50'}" onchange="customCardMakerUpdateParam(${idx}, 'distance', this.value)">
                                <span> px進める</span>
                                ${renderBlockControls(idx)}
                            `;
                            break;
                    }
                    
                    blockDiv.innerHTML = html;
                    container.appendChild(blockDiv);
                });
            }
            
            scheduleCustomCardCostCalculation();
        }

        function customCardMakerDeleteCard(cardId) {
            if (confirm('この自作カードを削除しますか？')) {
                customCards = customCards.filter(c => c.id !== cardId);
                try {
                    localStorage.setItem('touhou_kyoukaisen_custom_cards', JSON.stringify(customCards));
                } catch(e) {}
                integrateCustomCards();
                renderCardMakerList();
            }
        }

        function startCustomCardTest() {
            // コードエリアが非表示でない場合は、テキストコードからブロックを強制同期パースする
            // (リロード直後に変数モードとUIの表示がズレて、初回のテストプレイだけデフォルト赤弾が出る不具合を解消)
            const codeTextarea = document.getElementById('workspace-code-textarea');
            const compiledTextarea = document.getElementById('workspace-compiled-textarea');
            let isCompiled = false;
            
            if (compiledTextarea && compiledTextarea.value.trim().length > 0) {
                isCompiled = true;
                // コンパイル済みのコードがある場合、ASTパースを無視し、直接evalしてメモリに乗せる
                try {
                    eval(compiledTextarea.value);
                } catch (e) {
                    console.error("Failed to eval compiled code for test:", e);
                }
                
            } else {
                if (codeTextarea && !codeTextarea.classList.contains('hidden')) {
                    let code = codeTextarea.value;
                    let parsed = codeToBlocks(code);
                    setScriptForTab(customCardMaker.activeTab, parsed);
                }
            }

            // コスト制限チェックを無効化
            let cardDuration = getCustomCardDuration(document.getElementById('custom-card-duration') ? document.getElementById('custom-card-duration').value : customCardMaker.duration);
            customCardMaker.duration = cardDuration;
            
            let xOffsetInput = document.getElementById('custom-card-x-offset') ? Number(document.getElementById('custom-card-x-offset').value) || 0 : 0;
            let yOffsetInput = document.getElementById('custom-card-y-offset') ? Number(document.getElementById('custom-card-y-offset').value) || 0 : 0;
            let bgInput = document.getElementById('custom-card-bg') ? (document.getElementById('custom-card-bg').value || 'none') : (customCardMaker.bg || 'none');
            let bossModeInput = document.getElementById('custom-card-boss-mode') ? (document.getElementById('custom-card-boss-mode').value || 'single') : (customCardMaker.bossMode || 'single');
            let isDouble = bossModeInput === 'double';
            let hp2Input = document.getElementById('custom-card-hp2') ? parseInt(document.getElementById('custom-card-hp2').value, 10) || 0 : 0;
            let xOffset2Input = document.getElementById('custom-card-x-offset2') ? Number(document.getElementById('custom-card-x-offset2').value) || 0 : 0;
            let yOffset2Input = document.getElementById('custom-card-y-offset2') ? Number(document.getElementById('custom-card-y-offset2').value) || 0 : 0;

            let currentDiffVal = document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value : 'NORMAL';
            let formattedDiff = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(currentDiffVal) : currentDiffVal.toUpperCase();

            let rawName = document.getElementById('custom-card-name').value.trim() || 'テスト弾幕';
            let testName = (isCompiled ? '' : '【未コンパイル】') + rawName;

            let hpInput = document.getElementById('custom-card-hp') ? parseInt(document.getElementById('custom-card-hp').value, 10) || 0 : 0;

            let tempCustomCard = {
                id: 'custom_test',
                name: testName,
                duration: cardDuration,
                hp: hpInput,
                bg: bgInput,
                bossMode: bossModeInput,
                hp2: hp2Input,
                x_offset2: xOffset2Input,
                y_offset2: yOffset2Input,
                x_offset: xOffsetInput,
                y_offset: yOffsetInput,
                despawnTime: document.getElementById('custom-card-despawn-time') ? parseFloat(document.getElementById('custom-card-despawn-time').value) || 1.5 : 1.5,
                maxMisses: (() => {
                    if (!document.getElementById('custom-card-max-misses')) return 2;
                    let val = document.getElementById('custom-card-max-misses').value.trim().toLowerCase();
                    if (val === 'inf' || val === 'infinity') return Infinity;
                    let parsed = parseInt(val, 10);
                    return isNaN(parsed) ? 2 : parsed;
                })(),
                difficulty: formattedDiff,
                pattern: 'custom_test',
                interval: 0.1,
                rawCost: 0,
                cost: 0,
                desc: 'テスト中',
                isCustom: true,
                emitterScript: JSON.parse(JSON.stringify(customCardMaker.emitterScript)),
                bulletScript: JSON.parse(JSON.stringify(customCardMaker.bulletScript)),
                magicCircleScript: JSON.parse(JSON.stringify(customCardMaker.magicCircleScript || [])),
                emitterScript2: JSON.parse(JSON.stringify(customCardMaker.emitterScript2 || [])),
                bulletScript2: JSON.parse(JSON.stringify(customCardMaker.bulletScript2 || [])),
                magicCircleScript2: JSON.parse(JSON.stringify(customCardMaker.magicCircleScript2 || []))
            };
            
            window.cpuDifficulty = formattedDiff;
            window.currentDifficulty = formattedDiff;
            
            let testCardIdx = defaultCards.active.findIndex(c => c.id === 'custom_test');
            if (testCardIdx !== -1) {
                defaultCards.active[testCardIdx] = tempCustomCard;
            } else {
                defaultCards.active.push(tempCustomCard);
            }
            
            isCustomCardTesting = true;
            window.isDoubleBossMode = isDouble;
            window.isBossMode = (hpInput > 0) || (isDouble && hp2Input > 0);
            if (typeof checkBulletTouchRequirement === 'function') {
                checkBulletTouchRequirement();
            }
            currentTestPlaySource = 'maker';
            window.currentCardSecond = 0;
            window.currentCardFrame = 0;
            if (typeof window.resetCardSharedVars === 'function') window.resetCardSharedVars();
            window.spellMissCount = 0;
            window.spellBombCount = 0;
            window.spellMaxBonus = 10000000;
            window.spellCurrentBonus = window.spellMaxBonus;
            window.spellBonusFailed = false;
            window.spellClearResult = null;
            window.spellTransitionTimer = 0;
            window.lastTimeoutSecond = 11;
            window.spellDeclarationTimer = 2.8;
            if (window.soundManager) {
                window.soundManager.stopPreviousCancelableSound();
                if (window.soundManager.ctx && window.soundManager.ctx.state === 'suspended') {
                    window.soundManager.ctx.resume();
                }
            }
            if (window.isBossMode && window.playSound) window.playSound('se_cat00');
            player.respawnTimer = 0;
            window.playerMissCount = 0;
            window.playerMaxMisses = tempCustomCard.maxMisses;
            window.playerInvincibleTimer = 0;
            window.miniExplosionEffect = null;
            window.miniExplosionShockwave = null;
            
            setCardMakerScreenActive(false);
            document.getElementById('titleScreen').style.display = 'none';
            isGameRunning = true;

            // モバイルボムボタンの表示切り替え（ボス戦モード時のみ表示）
            const bombBtn = document.getElementById('mobile-bomb-button');
            if (bombBtn) {
                if (window.isBossMode && window.mobileBombSetting !== 'double_tap') {
                    bombBtn.classList.remove('hidden');
                } else {
                    bombBtn.classList.add('hidden');
                }
            }
            
            // テストプレイ開始時に全キー入力をリセット（スタックキー防止）
            for (let k in keyboardState) keyboardState[k] = false;
            
            bullets.length = 0;
            magicCircles.length = 0;
            activeReigekis.length = 0;
            reigekiCutinTimer = 0;
            prevBombInput = false;
            activeEffects.length = 0;
            
            if (window.resetPlayerShipCombatState) window.resetPlayerShipCombatState();
            player.x = PLAY_WIDTH / 2;
            player.y = canvas.height * 0.8;
            player.targetX = player.x;
            player.targetY = player.y;
            player.prevX = player.x;
            player.prevY = player.y;
            player.isInvincible = false;
            player.invincibleTimer = 0;
            player.hp = 1000;
            player.maxHp = 1000;
            player.pendingDamage = 0;
            player.pendingHeal = 0;
            player.deathbombWindowFrames = 20;
            player.grazeCount = 0;
            player.bombs = window.isBossMode ? 2 : 0;
            player.maxBombs = window.isBossMode ? 2 : 0;
            player.passives = [];
            player.recentHits = [];
            
            activeCards = [ tempCustomCard ];
            if (typeof resetCustomOwnerPositionLocks === 'function') resetCustomOwnerPositionLocks();
            const _home1 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
            cpu.x = _home1.x;
            cpu.y = _home1.y;
            cpu.targetX = cpu.x;
            cpu.targetY = cpu.y;
            cpu.prevX = cpu.x;
            cpu.prevY = cpu.y;
            cpu.hp = hpInput > 0 ? hpInput : 1000;
            cpu.maxHp = hpInput > 0 ? hpInput : 1000;
            cpu.defeated = false;
            cpu.pendingDamage = 0;
            cpu.pendingHeal = 0;
            cpu.grazeCount = 0;
            cpu.bombs = 0;
            cpu.maxBombs = 0;
            cpu.passives = [];
            cpu.recentHits = [];

            if (typeof cpu2 !== 'undefined' && cpu2) {
                if (isDouble) {
                    const _home2 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU2') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
                    cpu2.active = true;
                    cpu2.defeated = false;
                    cpu2.x = _home2.x;
                    cpu2.y = _home2.y;
                    cpu2.targetX = cpu2.x;
                    cpu2.targetY = cpu2.y;
                    cpu2.prevX = cpu2.x;
                    cpu2.prevY = cpu2.y;
                    cpu2.hp = hp2Input > 0 ? hp2Input : 1000;
                    cpu2.maxHp = hp2Input > 0 ? hp2Input : 1000;
                    cpu2.pendingDamage = 0;
                    cpu2.pendingHeal = 0;
                    cpu2.grazeCount = 0;
                    cpu2.bombs = 0;
                    cpu2.maxBombs = 0;
                    cpu2.passives = [];
                    cpu2.recentHits = [];
                } else {
                    cpu2.active = false;
                    cpu2.defeated = false;
                    cpu2.hp = 0;
                }
            }
            
            gameState = 'BATTLE';
            battlePhase = 'ACTION';
            turnOwner = 'CPU';
            turnCount = 1;
            
            activeCards[0].emitterState = initEmitterState(tempCustomCard.emitterScript, cpu, player, 0, 0, tempCustomCard.id);
            activeCards[0].emitterState.bulletScript = tempCustomCard.bulletScript || [];
            activeCards[0].emitterState.magicCircleScript = tempCustomCard.magicCircleScript || [];
            if (isDouble && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) {
                activeCards[0].emitterState2 = initEmitterState(tempCustomCard.emitterScript2 || [], cpu2, player, 0, 0, tempCustomCard.id + '_boss2');
                activeCards[0].emitterState2.bulletScript = tempCustomCard.bulletScript2 || [];
                activeCards[0].emitterState2.magicCircleScript = tempCustomCard.magicCircleScript2 || [];
            } else {
                activeCards[0].emitterState2 = null;
            }
            actionTimer = tempCustomCard.duration;
            customCardTestEmitterDone = false;
            customCardDeathEffect = null;
            normalShotTimer = 0;
            
            lastTime = performance.now();
            timeAccumulator = 0;
            startGameLoop();
        }

        let currentTestPlaySource = 'maker';

        function endCustomCardTest(success) {
            if (typeof resumeGameFromPause === 'function') resumeGameFromPause();
            isCustomCardTesting = false;
            window.isBossMode = false;
            window.isDoubleBossMode = false;
            if (typeof cpu2 !== 'undefined' && cpu2) cpu2.active = false;
            window.isBossPracticeMode = false;
            window.isEnduranceSpell = false;
            isGameRunning = false;
            gameState = 'TITLE';
            customCardDeathEffect = null;
            
            bullets.length = 0;
            magicCircles.length = 0;
            activeReigekis.length = 0;
            
            const bombBtn = document.getElementById('mobileBombBtn');
            if (bombBtn) bombBtn.style.display = 'none';
            const mBombBtn = document.getElementById('mobile-bomb-button');
            if (mBombBtn) mBombBtn.classList.add('hidden');
            const overlay = document.getElementById('battleOverlay');
            if (overlay) overlay.classList.add('hidden');
            
            document.getElementById('titleScreen').style.display = 'flex';
            
            if (success && typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'shared' && typeof currentSharedDanmakuName !== 'undefined' && currentSharedDanmakuName) {
                let missCount = typeof window.playerMissCount === 'number' ? window.playerMissCount : 0;
                let isNoMiss = missCount === 0;
                let bombCount = typeof window.spellBombCount === 'number' ? window.spellBombCount : 0;
                let isNoBomb = bombCount === 0;
                let maxMisses = window.playerMaxMisses;
                let isInfMisses = maxMisses === Infinity;
                let season = window.currentDanmakuSeason || 1;
                let finalScore = window.totalScore || 0;
                saveClearedSharedDanmaku(currentSharedDanmakuName, isNoMiss, isNoBomb, missCount, isInfMisses, finalScore, season);
            }
            
            if (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss' && typeof currentBoss !== 'undefined' && currentBoss && currentBoss.id) {
                if (typeof updateBossHighScore === 'function') {
                    updateBossHighScore(currentBoss.id, window.totalScore || 0);
                }
            }

            if (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'shared') {
                showScreen('screen-shared-danmaku');
                renderSharedDanmakuList();
            } else if (typeof currentTestPlaySource !== 'undefined' && currentTestPlaySource === 'boss') {
                showBossListScreen();
            } else {
                showScreen('screen-card-maker');
                // プレイ結果による成否メッセージ表示を非表示にする
                customCardMaker.testPassed = true;
                renderCardMaker();
            }
        }

        function registerCustomCard() {
            if (customCardMakerMode === 'code') {
                let code = document.getElementById('workspace-code-textarea').value;
                let parsed = codeToBlocks(code);
                setScriptForTab(customCardMaker.activeTab, parsed);
            }

            // コスト制限チェックを無効化
            let cost = 0;
            // テストクリア状態の確認をバイパスします

            let nameInput = document.getElementById('custom-card-name').value.trim().replace(/^【A】/, '') || 'カスタムスペル';
            let descInput = document.getElementById('custom-card-desc').value.trim() || 'オリジナルの弾幕パターン。';
            let cardDuration = getCustomCardDuration(document.getElementById('custom-card-duration') ? document.getElementById('custom-card-duration').value : customCardMaker.duration);
            customCardMaker.duration = cardDuration;

            if (!descInput.startsWith('【自作カード】')) {
                descInput = '【自作カード】' + descInput;
            }

            let xOffsetInput = document.getElementById('custom-card-x-offset') ? Number(document.getElementById('custom-card-x-offset').value) || 0 : 0;
            let yOffsetInput = document.getElementById('custom-card-y-offset') ? Number(document.getElementById('custom-card-y-offset').value) || 0 : 0;

            let hpInput = document.getElementById('custom-card-hp') ? parseInt(document.getElementById('custom-card-hp').value, 10) || 0 : 0;
            let bgInput = document.getElementById('custom-card-bg') ? (document.getElementById('custom-card-bg').value || 'none') : (customCardMaker.bg || 'none');
            let bossModeInput = document.getElementById('custom-card-boss-mode') ? (document.getElementById('custom-card-boss-mode').value || 'single') : (customCardMaker.bossMode || 'single');
            let hp2Input = document.getElementById('custom-card-hp2') ? parseInt(document.getElementById('custom-card-hp2').value, 10) || 0 : 1000;
            let xOffset2Input = document.getElementById('custom-card-x-offset2') ? Number(document.getElementById('custom-card-x-offset2').value) || 0 : 0;
            let yOffset2Input = document.getElementById('custom-card-y-offset2') ? Number(document.getElementById('custom-card-y-offset2').value) || 0 : 0;
            let cardId = customCardMaker.editingId || ('custom_' + Date.now());
            let cardData = {
                id: cardId,
                name: nameInput,
                desc: descInput,
                duration: cardDuration,
                hp: hpInput,
                bg: bgInput,
                bossMode: bossModeInput,
                hp2: hp2Input,
                x_offset2: xOffset2Input,
                y_offset2: yOffset2Input,
                x_offset: xOffsetInput,
                y_offset: yOffsetInput,
                despawnTime: document.getElementById('custom-card-despawn-time') ? parseFloat(document.getElementById('custom-card-despawn-time').value) || 1.5 : 1.5,
                maxMisses: (() => {
                    if (!document.getElementById('custom-card-max-misses')) return 2;
                    let val = document.getElementById('custom-card-max-misses').value.trim().toLowerCase();
                    if (val === 'inf' || val === 'infinity') return Infinity;
                    let parsed = parseInt(val, 10);
                    return isNaN(parsed) ? 2 : parsed;
                })(),
                difficulty: typeof normalizeDifficulty === 'function' ? normalizeDifficulty(document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value : 'NORMAL') : (document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value.toUpperCase() : 'NORMAL'),
                rawCost: cost,
                cost: getCustomCardPlayCost(cost),
                isCustom: true,
                emitterScript: JSON.parse(JSON.stringify(customCardMaker.emitterScript)),
                bulletScript: JSON.parse(JSON.stringify(customCardMaker.bulletScript)),
                magicCircleScript: JSON.parse(JSON.stringify(customCardMaker.magicCircleScript || [])),
                emitterScript2: JSON.parse(JSON.stringify(customCardMaker.emitterScript2 || [])),
                bulletScript2: JSON.parse(JSON.stringify(customCardMaker.bulletScript2 || [])),
                magicCircleScript2: JSON.parse(JSON.stringify(customCardMaker.magicCircleScript2 || []))
            };

            if (customCardMaker.editingId) {
                let idx = customCards.findIndex(c => c.id === customCardMaker.editingId);
                if (idx !== -1) {
                    customCards[idx] = cardData;
                } else {
                    customCards.push(cardData);
                }
            } else {
                customCards.push(cardData);
            }
            try {
                const serializedCards = JSON.stringify(customCards);
                localStorage.setItem('touhou_kyoukaisen_custom_cards', serializedCards);
                const savedCards = localStorage.getItem('touhou_kyoukaisen_custom_cards');
                if (savedCards !== serializedCards) {
                    throw new Error('save verification failed');
                }
                localStorage.removeItem('custom_card_draft');
                const restoreBtn = document.getElementById('custom-card-draft-load-btn');
                if (restoreBtn) restoreBtn.style.display = 'none';
            } catch(e) {
                console.error("Failed to save custom cards:", e);
                alert('\u30ab\u30fc\u30c9\u4fdd\u5b58\u306b\u5931\u6557\u3057\u307e\u3057\u305f: ' + (e && e.message ? e.message : e));
                return;
            }

            integrateCustomCards();
            customCardMakerCloseEditor();
            alert('\u30ab\u30fc\u30c9\u3092\u4fdd\u5b58\u3057\u307e\u3057\u305f\u3002');
        }

        function formatCardToDanmaku2(card) {
            let difficulty = (card.difficulty || 'NORMAL').toUpperCase();
            let name = (card.name || 'カスタムスペル').replace(/^【A】/, '').trim();
            let desc = (card.desc || '').replace(/^【自作カード】/, '').trim();
            let hp = (card.hp !== undefined && !isNaN(Number(card.hp))) ? Number(card.hp) : 1000;
            let duration = (card.duration !== undefined && !isNaN(Number(card.duration))) ? Number(card.duration) : 15;
            
            let maxMisses = '2';
            if (card.maxMisses === Infinity || String(card.maxMisses).toLowerCase() === 'inf' || String(card.maxMisses).toLowerCase() === 'infinity') {
                maxMisses = '"inf"';
            } else if (card.maxMisses !== undefined && !isNaN(Number(card.maxMisses))) {
                maxMisses = String(Number(card.maxMisses));
            }
            
            let x_offset = (card.x_offset !== undefined && !isNaN(Number(card.x_offset))) ? Number(card.x_offset) : 0;
            let y_offset = (card.y_offset !== undefined && !isNaN(Number(card.y_offset))) ? Number(card.y_offset) : 0;
            let despawnTime = (card.despawnTime !== undefined && !isNaN(Number(card.despawnTime))) ? Number(card.despawnTime) : 1.5;

            const escCode = (s) => s.replace(/`/g, '\\`').replace(/\${/g, '\\${');
            const toCode = (src) => escCode((typeof src === 'string' ? src : (typeof blocksToCode === 'function' ? blocksToCode(src || []) : '')).trim());

            let emitterCode = toCode(card.emitterScript);
            let bulletCode = toCode(card.bulletScript);
            let magicCircleCode = toCode(card.magicCircleScript);

            let bg = (card.bg && card.bg !== 'none') ? card.bg : null;
            let isDouble = card.bossMode === 'double';
            let extraLines = '';
            if (bg) {
                extraLines += `    bg: ${JSON.stringify(bg)},\n`;
            }
            if (isDouble) {
                let hp2 = (card.hp2 !== undefined && !isNaN(Number(card.hp2))) ? Number(card.hp2) : 1000;
                let x_offset2 = (card.x_offset2 !== undefined && !isNaN(Number(card.x_offset2))) ? Number(card.x_offset2) : 0;
                let y_offset2 = (card.y_offset2 !== undefined && !isNaN(Number(card.y_offset2))) ? Number(card.y_offset2) : 0;
                extraLines += `    bossMode: "double",\n    hp2: ${hp2},\n    x_offset2: ${x_offset2},\n    y_offset2: ${y_offset2},\n`;
            }

            let boss2Scripts = '';
            if (isDouble) {
                let emitterCode2 = toCode(card.emitterScript2);
                let bulletCode2 = toCode(card.bulletScript2);
                let magicCircleCode2 = toCode(card.magicCircleScript2);
                boss2Scripts = `,
    emitterScript2: \`
${emitterCode2}
    \`,
    bulletScript2: ${bulletCode2 ? `\`\n${bulletCode2}\n    \`` : '``'},
    magicCircleScript2: ${magicCircleCode2 ? `\`\n${magicCircleCode2}\n    \`` : '``'}`;
            }

            return `,{
    difficulty: "${difficulty}",
    name: ${JSON.stringify(name)},
    desc: ${JSON.stringify(desc)},
${extraLines}    hp: ${hp},
    duration: ${duration},
    maxMisses: ${maxMisses},
    x_offset: ${x_offset},
    y_offset: ${y_offset},
    despawnTime: ${despawnTime},
    emitterScript: \`
${emitterCode}
    \`,
    bulletScript: \`
${bulletCode}
    \`,
    magicCircleScript: ${magicCircleCode ? `\`\n${magicCircleCode}\n    \`` : '``'}${boss2Scripts}
}`;
        }

        function copyDanmakuCodeToClipboard(text, cardName) {
            function showSuccess() {
                alert(`スペルカード「${cardName}」の弾幕データをクリップボードにコピーしました！\n\njs/danmaku3.js（または js/danmaku2.js）の末尾に貼り付けて保存し、compile.bat を実行すればゲーム内に反映されます。`);
            }

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(showSuccess).catch(() => {
                    promptFallback(text);
                });
            } else {
                try {
                    const textArea = document.createElement("textarea");
                    textArea.value = text;
                    textArea.style.position = "fixed";
                    textArea.style.left = "-999999px";
                    textArea.style.top = "-999999px";
                    document.body.appendChild(textArea);
                    textArea.focus();
                    textArea.select();
                    const successful = document.execCommand('copy');
                    textArea.remove();
                    if (successful) {
                        showSuccess();
                    } else {
                        promptFallback(text);
                    }
                } catch (e) {
                    promptFallback(text);
                }
            }

            function promptFallback(copyStr) {
                prompt("クリップボードへのアクセスが制限されているため、以下のコードをコピーしてください：", copyStr);
            }
        }

        function copyCurrentCardToDanmaku2Format() {
            let nameInput = document.getElementById('custom-card-name') ? document.getElementById('custom-card-name').value.trim().replace(/^【A】/, '') : '';
            let name = nameInput || 'カスタムスペル';
            let descInput = document.getElementById('custom-card-desc') ? document.getElementById('custom-card-desc').value.trim().replace(/^【自作カード】/, '') : '';
            let desc = descInput;
            let hp = document.getElementById('custom-card-hp') ? (parseInt(document.getElementById('custom-card-hp').value, 10) || 1000) : 1000;
            let duration = document.getElementById('custom-card-duration') ? (parseFloat(document.getElementById('custom-card-duration').value) || 15) : 15;
            let maxMissesRaw = document.getElementById('custom-card-max-misses') ? document.getElementById('custom-card-max-misses').value.trim() : '2';
            let maxMisses = 2;
            if (maxMissesRaw.toLowerCase() === 'inf' || maxMissesRaw.toLowerCase() === 'infinity') {
                maxMisses = 'inf';
            } else {
                let parsed = parseInt(maxMissesRaw, 10);
                maxMisses = isNaN(parsed) ? 2 : parsed;
            }
            let x_offset = document.getElementById('custom-card-x-offset') ? (Number(document.getElementById('custom-card-x-offset').value) || 0) : 0;
            let y_offset = document.getElementById('custom-card-y-offset') ? (Number(document.getElementById('custom-card-y-offset').value) || 0) : 0;
            let despawnTime = document.getElementById('custom-card-despawn-time') ? (parseFloat(document.getElementById('custom-card-despawn-time').value) || 1.5) : 1.5;
            let difficulty = document.getElementById('custom-card-difficulty') ? document.getElementById('custom-card-difficulty').value.toUpperCase() : 'NORMAL';

            let bg = document.getElementById('custom-card-bg') ? (document.getElementById('custom-card-bg').value || 'none') : 'none';
            let bossMode = document.getElementById('custom-card-boss-mode') ? (document.getElementById('custom-card-boss-mode').value || 'single') : 'single';
            let hp2 = document.getElementById('custom-card-hp2') ? (parseInt(document.getElementById('custom-card-hp2').value, 10) || 1000) : 1000;
            let x_offset2 = document.getElementById('custom-card-x-offset2') ? (Number(document.getElementById('custom-card-x-offset2').value) || 0) : 0;
            let y_offset2 = document.getElementById('custom-card-y-offset2') ? (Number(document.getElementById('custom-card-y-offset2').value) || 0) : 0;

            // コードモードの場合は現在編集中のタブを最新化
            if (customCardMakerMode === 'code') {
                let codeArea = document.getElementById('workspace-code-textarea');
                let currentCode = codeArea ? codeArea.value : '';
                let parsed = (typeof codeToBlocks === 'function') ? codeToBlocks(currentCode) : [];
                setScriptForTab(customCardMaker.activeTab, parsed);
            }

            function getScript(tabName) {
                if (customCardMakerMode === 'code' && customCardMaker.activeTab === tabName) {
                    let codeArea = document.getElementById('workspace-code-textarea');
                    if (codeArea) return codeArea.value;
                }
                let s = getScriptForTab(tabName);
                if (typeof s === 'string') return s;
                if (Array.isArray(s) && typeof blocksToCode === 'function') return blocksToCode(s);
                return '';
            }

            let cardData = {
                name,
                desc,
                bg,
                bossMode,
                hp,
                hp2,
                duration,
                maxMisses,
                x_offset,
                y_offset,
                x_offset2,
                y_offset2,
                despawnTime,
                difficulty,
                emitterScript: getScript('emitter'),
                bulletScript: getScript('bullet'),
                magicCircleScript: getScript('magicCircle'),
                emitterScript2: getScript('emitter2'),
                bulletScript2: getScript('bullet2'),
                magicCircleScript2: getScript('magicCircle2')
            };

            let formattedText = formatCardToDanmaku2(cardData);

            // ボタンのフィードバック表示
            let copyBtn = document.getElementById('custom-card-copy-btn');
            if (copyBtn) {
                let origText = copyBtn.textContent;
                copyBtn.textContent = 'コピー完了！ ✔';
                copyBtn.style.borderColor = '#00ffcc';
                copyBtn.style.color = '#00ffcc';
                setTimeout(() => {
                    copyBtn.textContent = origText;
                    copyBtn.style.borderColor = '#33aaff';
                    copyBtn.style.color = '#33ccff';
                }, 2000);
            }

            copyDanmakuCodeToClipboard(formattedText, name);
        }

        function copySavedCardToDanmaku2Format(cardId) {
            let card = customCards.find(c => c.id === cardId);
            if (!card) {
                alert("指定されたカードが見つかりません。");
                return;
            }
            let formattedText = formatCardToDanmaku2(card);
            let cardName = (card.name || 'カスタムスペル').replace(/^【A】/, '').trim();
            copyDanmakuCodeToClipboard(formattedText, cardName);
        }

        window.formatCardToDanmaku2 = formatCardToDanmaku2;
        window.copyDanmakuCodeToClipboard = copyDanmakuCodeToClipboard;
        window.copyCurrentCardToDanmaku2Format = copyCurrentCardToDanmaku2Format;
        window.copySavedCardToDanmaku2Format = copySavedCardToDanmaku2Format;

        let customCardMakerMode = 'block';

        function toggleCustomCodeGuide(show) {
            const modal = document.getElementById('custom-code-guide-modal');
            if (!modal) return;
            modal.classList.toggle('hidden', !show);
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                toggleCustomCodeGuide(false);
            }
        });

        function customCardMakerCompileCurrent() {
            // 編集中のコードを反映
            const blocksContainer = document.getElementById('workspace-blocks-container');
            const codeTextarea = document.getElementById('workspace-code-textarea');
            const compiledTextarea = document.getElementById('workspace-compiled-textarea');

            if (!blocksContainer || !codeTextarea) {
                alert("コンパイル失敗: ワークスペース要素が見つかりません。");
                console.error("customCardMakerCompileCurrent: workspace elements not found");
                return;
            }

            let flatBlocks;
            if (!blocksContainer.classList.contains('hidden')) {
                flatBlocks = JSON.parse(JSON.stringify(getActiveScript()));
            } else {
                flatBlocks = codeToBlocks(codeTextarea.value);
            }
            
            // 現在のタブの最新コードを保存
            setScriptForTab(customCardMaker.activeTab, flatBlocks);

            try {
                window.compiledDanmaku = window.compiledDanmaku || {};
                let finalJS = "";

                const compileOne = (key, rawBlocks, isBullet) => {
                    let cBlocks = compileIndentedBlocks(JSON.parse(JSON.stringify(rawBlocks || [])));
                    if (!isBullet && typeof window.DanmakuCompiler.splitParallelThreadGroups === 'function') {
                        let groups = window.DanmakuCompiler.splitParallelThreadGroups(cBlocks);
                        if (groups && groups.length >= 2) {
                            let funcs = groups.map(g => window.DanmakuCompiler.compileSingle(g, false));
                            let code = `window.compiledDanmaku['${key}'] = [\n  ${funcs.join(',\n  ')}\n];`;
                            finalJS += `// ${key}\n${code}\n\n`;
                            eval(code);
                            return;
                        }
                    }
                    let cStr = window.DanmakuCompiler.compileSingle(cBlocks, isBullet);
                    let code = `window.compiledDanmaku['${key}'] = ${cStr};`;
                    finalJS += `// ${key}\n${code}\n\n`;
                    eval(code);
                };

                compileOne('custom_test', customCardMaker.emitterScript, false);
                compileOne('custom_test_bullet', customCardMaker.bulletScript, true);
                compileOne('custom_test_magic', customCardMaker.magicCircleScript, true);

                const bossModeSel = document.getElementById('custom-card-boss-mode');
                const isDouble = bossModeSel ? (bossModeSel.value === 'double') : (customCardMaker.bossMode === 'double');
                if (isDouble) {
                    compileOne('custom_test_boss2', customCardMaker.emitterScript2, false);
                    compileOne('custom_test_boss2_bullet', customCardMaker.bulletScript2, true);
                    compileOne('custom_test_boss2_magic', customCardMaker.magicCircleScript2, true);
                }
                
                if (compiledTextarea) {
                    compiledTextarea.value = finalJS;
                }
                
                customCardMakerSwitchMode('compiled');
                alert("コンパイル成功！全スクリプト（エミッター/弾/子弾）をメモリ上に展開しました。\nこのままテストプレイすると超高速で動作します。");
            } catch (e) {
                alert("コンパイルエラー: " + e.message);
                console.error(e);
            }
        }

function customCardMakerSwitchMode(mode) {
            if (customCardMakerMode === mode) return;
            
            const blocksContainer = document.getElementById('workspace-blocks-container');
            const codeTextarea = document.getElementById('workspace-code-textarea');
            const compiledTextarea = document.getElementById('workspace-compiled-textarea');
            const palette = document.querySelector('.palette-panel');
            const btnBlock = document.getElementById('mode-btn-block');
            const btnCode = document.getElementById('mode-btn-code');
            const btnCompiled = document.getElementById('mode-btn-compiled');

            const makerLayout = document.querySelector('.maker-layout');

            if (customCardMakerMode === 'code') {
                let code = codeTextarea ? codeTextarea.value : "";
                let parsedBlocks = codeToBlocks(code);
                setScriptForTab(customCardMaker.activeTab, parsedBlocks);
            }
            
            // 一旦すべてのメインエリアを非表示にする
            if (blocksContainer) blocksContainer.classList.add('hidden');
            if (codeTextarea) {
                codeTextarea.classList.add('hidden');
                codeTextarea.style.flex = '';
                codeTextarea.style.minHeight = '';
                codeTextarea.style.height = '';
            }
            if (compiledTextarea) {
                compiledTextarea.classList.add('hidden');
                compiledTextarea.style.flex = '';
                compiledTextarea.style.minHeight = '';
                compiledTextarea.style.height = '';
            }
            if (palette) palette.classList.add('hidden');
            if (makerLayout) makerLayout.classList.remove('code-mode');

            if (mode === 'code') {
                let script = getActiveScript();
                let code = blocksToCode(script);
                if (codeTextarea) {
                    codeTextarea.value = code;
                    codeTextarea.classList.remove('hidden');
                    // コードモード時は全幅・全高でエディタを表示
                    codeTextarea.style.flex = '1';
                    codeTextarea.style.minHeight = '0';
                    codeTextarea.style.height = '100%';
                    // フォーカスを当ててすぐ編集できるようにする
                    setTimeout(() => codeTextarea.focus(), 50);
                }
                // レイアウトに code-mode クラスを付ける
                if (makerLayout) makerLayout.classList.add('code-mode');
            } else if (mode === 'compiled') {
                if (compiledTextarea) {
                    compiledTextarea.classList.remove('hidden');
                    compiledTextarea.style.flex = '1';
                    compiledTextarea.style.minHeight = '0';
                    compiledTextarea.style.height = '100%';
                }
                if (makerLayout) makerLayout.classList.add('code-mode');
            } else {
                if (blocksContainer) blocksContainer.classList.remove('hidden');
                // パレットパネルを再表示
                if (palette) {
                    palette.classList.remove('hidden');
                    palette.style.opacity = '1.0';
                    palette.style.pointerEvents = 'auto';
                }
                customCardMaker.testPassed = false;
                renderCardMaker();
            }
            
            customCardMakerMode = mode;
            if (btnBlock) btnBlock.className = mode === 'block' ? 'tab-btn active' : 'tab-btn';
            if (btnCode) btnCode.className = mode === 'code' ? 'tab-btn active' : 'tab-btn';
            if (btnCompiled) btnCompiled.className = mode === 'compiled' ? 'tab-btn active' : 'tab-btn';
        }

        function customCardMakerOnCodeInput() {
            let textarea = document.getElementById('workspace-code-textarea');
            let code = textarea ? textarea.value : "";
            let parsedBlocks = codeToBlocks(code);
            setScriptForTab(customCardMaker.activeTab, parsedBlocks);
            
            customCardMaker.testPassed = false;
            scheduleCustomCardCostCalculation();
            saveCustomCardDraft(false, true);
        }

        function customCardMakerOnDurationInput() {
            const input = document.getElementById('custom-card-duration');
            customCardMaker.duration = getCustomCardDuration(input ? input.value : customCardMaker.duration);
            customCardMaker.testPassed = false;
            scheduleCustomCardCostCalculation();
            saveCustomCardDraft(false, false, true);
        }

        function formatCodeColorArg(color) {
            let s = String(color || '#ff3333').trim();
            if (!s) return '"#ff3333"';
            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s;
            if (/^[A-Za-z_$][\w$]*$/.test(s)) return s;
            return JSON.stringify(s);
        }

        function blocksToCode(blocks) {
            if (!blocks || blocks.length === 0) return "";
            let lines = [];
            let activeIndent = 0;
            
            blocks.forEach(b => {
                let indent = b.indent || 0;
                while (activeIndent > indent) {
                    activeIndent--;
                    let indentStr = "    ".repeat(activeIndent);
                    lines.push(indentStr + "}");
                }
                
                let indentStr = "    ".repeat(indent);
                let line = "";
                 switch (b.type) {
                     case 'unknown':
                         line = b.params.code;
                         break;
                     case 'wait':
                        line = `wait(${b.params.duration || '0.2'})`;
                        break;
                     case 'wait_frame':
                     case 'wf':
                        line = `wf(${b.params.frames !== undefined ? b.params.frames : (b.params.duration !== undefined ? b.params.duration : '10')})`;
                        break;
                    case 'repeat':
                        {
                            let indexVar = b.params.indexVar || 'i';
                            line = `for (let ${indexVar} = 0; ${indexVar} < ${b.params.count || '10'}; ${indexVar}++)`;
                        }
                        break;
                    case 'forever':
                        line = `while (true)`;
                        break;
                    case 'while':
                        line = `while (${b.params.cond || 'true'})`;
                        break;
                    case 'aim_at_coord':
                        line = `aimAt(${b.params.targetX || '0'}, ${b.params.targetY || '0'})`;
                        break;
                    case 'const_var':
                        line = `const ${b.params.name || 'angle'} = ${b.params.value || '0'}`;
                        break;
                    case 'shared_var':
                        line = `${b.params.isConst ? 'shared const' : 'shared'} ${b.params.name || 'phase'} = ${b.params.value || '0'}`;
                        break;
                    case 'set_var':
                        line = `${b.params.name || 'angle'} = ${b.params.value || '0'}`;
                        break;
                    case 'change_var':
                        line = `${b.params.name || 'angle'} ${b.params.op === '-' ? '-=' : '+='} ${b.params.value || '10'}`;
                        break;
                    case 'floor_var':
                        line = `floor(${b.params.name || 'speed'})`;
                        break;
                    case 'bullet_image_set': {
                        let img = b.params.bulletImage || b.params.value || 'none';
                        line = `imageTo("${img}")`;
                        break;
                    }
                    case 'aim_from_enemy':
                        line = `aimFromEnemy()`;
                        break;
                    case 'aim_at_target':
                        line = `aimAtTarget()`;
                        break;
                    case 'moving': {
                        let mx = (b.params.x !== undefined && b.params.x !== '') ? b.params.x : '384';
                        let my = (b.params.y !== undefined && b.params.y !== '') ? b.params.y : '180';
                        let mf = (b.params.frames !== undefined && b.params.frames !== '') ? b.params.frames : '60';
                        let rx = (b.params.randX !== undefined && b.params.randX !== '') ? b.params.randX : '0';
                        let ry = (b.params.randY !== undefined && b.params.randY !== '') ? b.params.randY : '0';
                        if (String(rx).trim() !== '0' || String(ry).trim() !== '0') {
                            line = `moving(${mx}, ${my}, ${mf}, ${rx}, ${ry})`;
                        } else {
                            line = `moving(${mx}, ${my}, ${mf})`;
                        }
                        break;
                    }
                    case 'move_owner': {
                        let preset = b.params.preset || 'center';
                        if (preset === 'enemyRightUp') preset = 'rightUp';
                        if (preset === 'enemyLeftUp') preset = 'leftUp';
                        let duration = b.params.duration || '0';
                        if (String(preset).includes(',')) {
                            line = (String(duration).trim() === '0')
                                ? `moveTo(${preset})`
                                : `slideTo(${preset}, ${duration})`;
                        } else {
                            line = (String(duration).trim() === '0')
                                ? `moveTo("${preset}")`
                                : `slideTo("${preset}", ${duration})`;
                        }
                        break;
                    }
                    case 'play_sound': {
                        let name = b.params.soundName || 'shot';
                        line = `playSound("${name}")`;
                        break;
                    }
                    case 'bullet': {
                        let bp = b.params || {};
                        let customArr = [];
                        if (bp.customVars && typeof bp.customVars === 'object') {
                            for (let k in bp.customVars) {
                                let v = bp.customVars[k];
                                customArr.push(`"${k}": ${v}`);
                            }
                        }
                        let parts = [];
                        parts.push(`"type": "${bp.bulletType || 'normal'}"`);
                        if (bp.bulletImage && bp.bulletImage !== 'none') {
                            parts.push(`"image": "${bp.bulletImage}"`);
                        }
                        if (bp.speed !== undefined && bp.speed !== '200') {
                            parts.push(`"speed": ${bp.speed}`);
                        }
                        if (bp.angle !== undefined && bp.angle !== 'angle') {
                            parts.push(`"angle": ${bp.angle}`);
                        }
                        if (bp.radius !== undefined && bp.radius !== '6') {
                            parts.push(`"radius": ${bp.radius}`);
                        }
                        if (bp.hitRadius !== undefined && bp.hitRadius !== '') {
                            parts.push(`"hitRadius": ${bp.hitRadius}`);
                        }
                        if (bp.coordMode === 'absolute' || bp.isAbsolute === 'true' || bp.isAbsolute === true) {
                            parts.push(`"isAbsolute": true`);
                        }
                        if (bp.offsetX !== undefined && bp.offsetX !== '0') {
                            parts.push(`"x": ${bp.offsetX}`);
                        }
                        if (bp.offsetY !== undefined && bp.offsetY !== '0') {
                            parts.push(`"y": ${bp.offsetY}`);
                        }
                        if (bp.color !== undefined && bp.color !== '#ff3333') {
                            parts.push(`"color": "${bp.color}"`);
                        }
                        if (bp.way !== undefined && bp.way !== '' && String(bp.way) !== '1') {
                            parts.push(`"way": ${bp.way}`);
                        }
                        if (bp.distance !== undefined && bp.distance !== '') {
                            parts.push(`"distance": ${bp.distance}`);
                            if (bp.distanceType && bp.distanceType !== 'total') {
                                parts.push(`"distanceType": "${bp.distanceType}"`);
                            }
                        }
                        if (bp.destroyResist === 'true' || bp.destroyResist === true || bp.resist === 'true' || bp.resist === true) {
                            parts.push(`"destroyResist": true`);
                        }
                        if (bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true || bp.blendMode === 'lighter') {
                            parts.push(`"blend": "lighter"`);
                        }
                        if (bp.bulletType === 'life') {
                            parts.push(`"health": ${bp.health !== undefined ? bp.health : '200'}`);
                        }
                        if (bp.bulletType === 'trail') {
                            if (bp.growTime) parts.push(`"growTime": ${bp.growTime}`);
                            if (bp.keepTime) parts.push(`"keepTime": ${bp.keepTime}`);
                            if (bp.shrinkTime) parts.push(`"shrinkTime": ${bp.shrinkTime}`);
                            if (bp.round !== undefined) parts.push(`"round": ${bp.round}`);
                        }
                        if (bp.bulletType === 'laser') {
                            if (bp.laserWidth !== undefined && bp.laserWidth !== '') parts.push(`"laserWidth": ${bp.laserWidth}`);
                            if (bp.laserLength !== undefined && bp.laserLength !== '') parts.push(`"laserLength": ${bp.laserLength}`);
                            if (bp.hitLength !== undefined && bp.hitLength !== '') parts.push(`"hitLength": ${bp.hitLength}`);
                            if (bp.laserOffset !== undefined && bp.laserOffset !== '' && String(bp.laserOffset) !== '0') parts.push(`"laserOffset": ${bp.laserOffset}`);
                            if (bp.hitOffset !== undefined && bp.hitOffset !== '' && String(bp.hitOffset) !== '0') parts.push(`"hitOffset": ${bp.hitOffset}`);
                            if (bp.warningTime !== undefined && bp.warningTime !== '') parts.push(`"warningTime": ${bp.warningTime}`);
                            if (bp.growTime !== undefined && bp.growTime !== '') parts.push(`"growTime": ${bp.growTime}`);
                            if (bp.activeTime !== undefined && bp.activeTime !== '') parts.push(`"activeTime": ${bp.activeTime}`);
                            if (bp.shrinkTime !== undefined && bp.shrinkTime !== '') parts.push(`"shrinkTime": ${bp.shrinkTime}`);
                            if (bp.warningWidth !== undefined && bp.warningWidth !== '') parts.push(`"warningWidth": ${bp.warningWidth}`);
                            if (bp.warningImage !== undefined && bp.warningImage !== '') parts.push(`"warningImage": "${bp.warningImage}"`);
                            if (bp.originOrb === 'false' || bp.originOrb === false) parts.push(`"originOrb": false`);
                        }
                        if (bp.transparency !== undefined && bp.transparency !== '' && String(bp.transparency) !== '0') {
                            parts.push(`"transparency": ${bp.transparency}`);
                        }
                        parts.push(...customArr);
                        line = `bullet({ ${parts.join(', ')} })`;
                        break;
                    }
                    case 'shape': {
                        let bp = b.params || {};
                        let parts = [];
                        const formatExprOrQuoted = (val) => {
                            let s = String(val).trim();
                            if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s;
                            if (['player', 'target', 'aim', 'up', 'down', 'left', 'right', 'top', 'bottom', '自機', '自機狙い', '上', '下', '左', '右'].includes(s.toLowerCase())) {
                                return `"${s}"`;
                            }
                            return s;
                        };
                        parts.push(`"shape": "${bp.shape || 'star'}"`);
                        parts.push(`"mode": "${bp.mode || 'expand'}"`);
                        if (bp.count !== undefined && bp.count !== '') parts.push(`"count": ${bp.count}`);
                        if (bp.size !== undefined && bp.size !== '') parts.push(`"size": ${bp.size}`);
                        if (bp.angle !== undefined && bp.angle !== '') parts.push(`"angle": ${formatExprOrQuoted(bp.angle)}`);
                        if (bp.moveAngle !== undefined && bp.moveAngle !== '') parts.push(`"moveAngle": ${formatExprOrQuoted(bp.moveAngle)}`);
                        if (bp.speed !== undefined && bp.speed !== '' && !(bp.mode === 'place' && String(bp.speed) === '0')) parts.push(`"speed": ${bp.speed}`);
                        if (bp.twist !== undefined && bp.twist !== '' && String(bp.twist) !== '0') parts.push(`"twist": ${bp.twist}`);
                        if (bp.bulletDir && bp.bulletDir !== 'auto') parts.push(`"bulletDir": "${bp.bulletDir}"`);
                        if (bp.sides !== undefined && bp.sides !== '') parts.push(`"sides": ${bp.sides}`);
                        if (bp.innerRatio !== undefined && bp.innerRatio !== '') parts.push(`"innerRatio": ${bp.innerRatio}`);
                        if (bp.turns !== undefined && bp.turns !== '') parts.push(`"turns": ${bp.turns}`);
                        if (bp.arcAngle !== undefined && bp.arcAngle !== '') parts.push(`"arcAngle": ${bp.arcAngle}`);
                        if (bp.aspect !== undefined && bp.aspect !== '') parts.push(`"aspect": ${bp.aspect}`);
                        if (bp.scaleX !== undefined && bp.scaleX !== '' && String(bp.scaleX) !== '1') parts.push(`"scaleX": ${bp.scaleX}`);
                        if (bp.scaleY !== undefined && bp.scaleY !== '' && String(bp.scaleY) !== '1') parts.push(`"scaleY": ${bp.scaleY}`);
                        if (bp.flipX === 'true' || bp.flipX === true) parts.push(`"flipX": true`);
                        if (bp.flipY === 'true' || bp.flipY === true) parts.push(`"flipY": true`);
                        if (bp.fill === 'true' || bp.fill === true) parts.push(`"fill": true`);
                        if (bp.layers !== undefined && bp.layers !== '' && String(bp.layers) !== '1') parts.push(`"layers": ${bp.layers}`);
                        if (bp.cols !== undefined && bp.cols !== '') parts.push(`"cols": ${bp.cols}`);
                        if (bp.rows !== undefined && bp.rows !== '') parts.push(`"rows": ${bp.rows}`);
                        if (bp.jump !== undefined && bp.jump !== '') parts.push(`"jump": ${bp.jump}`);
                        if (bp.reverse === 'true' || bp.reverse === true) parts.push(`"reverse": true`);
                        if (bp.mode === 'draw') {
                            if (bp.interval !== undefined && bp.interval !== '' && String(bp.interval) !== '1') parts.push(`"interval": ${bp.interval}`);
                            if (bp.step !== undefined && bp.step !== '' && String(bp.step) !== '1') parts.push(`"step": ${bp.step}`);
                            if (bp.drawMode && bp.drawMode !== 'auto') parts.push(`"drawMode": "${bp.drawMode}"`);
                            if (bp.hold === 'true' || bp.hold === true) parts.push(`"hold": true`);
                            else if (bp.hold !== undefined && bp.hold !== '' && bp.hold !== 'false' && bp.hold !== false && String(bp.hold) !== '0') parts.push(`"hold": ${bp.hold}`);
                            if (bp.wait === 'true' || bp.wait === true) parts.push(`"wait": true`);
                            if (bp.follow === 'true' || bp.follow === true) parts.push(`"follow": true`);
                        }
                        if (bp.bulletType && bp.bulletType !== 'normal') parts.push(`"type": "${bp.bulletType}"`);
                        if (bp.bulletImage && bp.bulletImage !== 'none') parts.push(`"image": "${bp.bulletImage}"`);
                        if (bp.color && bp.color !== '#ff3366') parts.push(`"color": "${bp.color}"`);
                        if (bp.radius !== undefined && bp.radius !== '' && String(bp.radius) !== '6') parts.push(`"radius": ${bp.radius}`);
                        if (bp.hitRadius !== undefined && bp.hitRadius !== '') parts.push(`"hitRadius": ${bp.hitRadius}`);
                        if (bp.coordMode === 'absolute' || bp.isAbsolute === 'true' || bp.isAbsolute === true) parts.push(`"isAbsolute": true`);
                        if (bp.offsetX !== undefined && bp.offsetX !== '' && String(bp.offsetX) !== '0') parts.push(`"x": ${bp.offsetX}`);
                        if (bp.offsetY !== undefined && bp.offsetY !== '' && String(bp.offsetY) !== '0') parts.push(`"y": ${bp.offsetY}`);
                        if (bp.destroyResist === 'true' || bp.destroyResist === true || bp.resist === 'true' || bp.resist === true) parts.push(`"destroyResist": true`);
                        if (bp.blend === 'lighter' || bp.blend === 'true' || bp.blend === true || bp.additive === 'true' || bp.additive === true) parts.push(`"blend": "lighter"`);
                        if (bp.bulletType === 'life') parts.push(`"health": ${bp.health !== undefined ? bp.health : '200'}`);
                        if (bp.bulletType === 'trail') {
                            if (bp.growTime) parts.push(`"growTime": ${bp.growTime}`);
                            if (bp.keepTime) parts.push(`"keepTime": ${bp.keepTime}`);
                            if (bp.shrinkTime) parts.push(`"shrinkTime": ${bp.shrinkTime}`);
                            if (bp.round !== undefined) parts.push(`"round": ${bp.round}`);
                        }
                        if (bp.bulletType === 'laser') {
                            if (bp.laserWidth !== undefined && bp.laserWidth !== '') parts.push(`"laserWidth": ${bp.laserWidth}`);
                            if (bp.laserLength !== undefined && bp.laserLength !== '') parts.push(`"laserLength": ${bp.laserLength}`);
                            if (bp.hitLength !== undefined && bp.hitLength !== '') parts.push(`"hitLength": ${bp.hitLength}`);
                            if (bp.laserOffset !== undefined && bp.laserOffset !== '' && String(bp.laserOffset) !== '0') parts.push(`"laserOffset": ${bp.laserOffset}`);
                            if (bp.hitOffset !== undefined && bp.hitOffset !== '' && String(bp.hitOffset) !== '0') parts.push(`"hitOffset": ${bp.hitOffset}`);
                            if (bp.warningTime !== undefined && bp.warningTime !== '') parts.push(`"warningTime": ${bp.warningTime}`);
                            if (bp.growTime !== undefined && bp.growTime !== '') parts.push(`"growTime": ${bp.growTime}`);
                            if (bp.activeTime !== undefined && bp.activeTime !== '') parts.push(`"activeTime": ${bp.activeTime}`);
                            if (bp.shrinkTime !== undefined && bp.shrinkTime !== '') parts.push(`"shrinkTime": ${bp.shrinkTime}`);
                            if (bp.warningWidth !== undefined && bp.warningWidth !== '') parts.push(`"warningWidth": ${bp.warningWidth}`);
                            if (bp.warningImage !== undefined && bp.warningImage !== '') parts.push(`"warningImage": "${bp.warningImage}"`);
                            if (bp.originOrb === 'false' || bp.originOrb === false) parts.push(`"originOrb": false`);
                        }
                        if (bp.transparency !== undefined && bp.transparency !== '' && String(bp.transparency) !== '0') parts.push(`"transparency": ${bp.transparency}`);
                        if (bp.customVars && typeof bp.customVars === 'object') {
                            for (let k in bp.customVars) {
                                parts.push(`"${k}": ${bp.customVars[k]}`);
                            }
                        }
                        line = `shape({ ${parts.join(', ')} })`;
                        break;
                    }
                    case 'spawn_bullet': {
                        let bt = b.params.bulletType || 'normal';
                        let col = b.params.color || '#ff3333';
                        let spd = b.params.speed || '200';
                        let ang = b.params.angle || 'angle';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let rad = b.params.radius || '6';
                        let img = b.params.bulletImage || 'none';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';

                        line = `spawnBullet("${bt}", ${formatCodeColorArg(col)}, ${spd}, ${ang}, ${ox}, ${oy}, ${rad}, "${img}", "${cm}", ${formatCodeColorArg(hr)})`;
                        break;
                    }
                    case 'spawn_bullet_resist': {
                        let bt = b.params.bulletType || 'normal';
                        let col = b.params.color || '#ff3333';
                        let spd = b.params.speed || '200';
                        let ang = b.params.angle || 'angle';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let rad = b.params.radius || '6';
                        let img = b.params.bulletImage || 'none';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';

                        line = `spawnBulletResist("${bt}", ${formatCodeColorArg(col)}, ${spd}, ${ang}, ${ox}, ${oy}, ${rad}, "${img}", "${cm}", ${formatCodeColorArg(hr)})`;
                        break;
                    }
                    case 'spawn_ring': {
                        let btRing = b.params.bulletType || 'normal';
                        let colRing = b.params.color || '#ff3333';
                        let spdRing = b.params.speed || '200';
                        let angRing = b.params.angle || '0';
                        let cntRing = b.params.count || '12';
                        let oxRing = b.params.offsetX || '0';
                        let oyRing = b.params.offsetY || '0';
                        let radRing = b.params.radius || '6';
                        let imgRing = b.params.bulletImage || 'none';
                        let cmRing = b.params.coordMode || 'relative';
                        let hrRing = b.params.hitRadius || '';

                        line = `spawnRing("${btRing}", ${formatCodeColorArg(colRing)}, ${spdRing}, ${angRing}, ${cntRing}, ${oxRing}, ${oyRing}, ${radRing}, "${imgRing}", "${cmRing}", ${formatCodeColorArg(hrRing)})`;
                        break;
                    }
                    case 'spawn_ring_resist': {
                        let btRing = b.params.bulletType || 'normal';
                        let colRing = b.params.color || '#ff3333';
                        let spdRing = b.params.speed || '200';
                        let angRing = b.params.angle || '0';
                        let cntRing = b.params.count || '12';
                        let oxRing = b.params.offsetX || '0';
                        let oyRing = b.params.offsetY || '0';
                        let radRing = b.params.radius || '6';
                        let imgRing = b.params.bulletImage || 'none';
                        let cmRing = b.params.coordMode || 'relative';
                        let hrRing = b.params.hitRadius || '';

                        line = `spawnRingResist("${btRing}", ${formatCodeColorArg(colRing)}, ${spdRing}, ${angRing}, ${cntRing}, ${oxRing}, ${oyRing}, ${radRing}, "${imgRing}", "${cmRing}", ${formatCodeColorArg(hrRing)})`;
                        break;
                    }
                    case 'spawn_way': {
                        let btWay = b.params.bulletType || 'normal';
                        let colWay = b.params.color || '#ff3333';
                        let spdWay = b.params.speed || '200';
                        let angWay = b.params.angle || 'angle';
                        let cntWay = b.params.count || '3';
                        let sprWay = b.params.spread || '30';
                        let oxWay = b.params.offsetX || '0';
                        let oyWay = b.params.offsetY || '0';
                        let radWay = b.params.radius || '6';
                        let imgWay = b.params.bulletImage || 'none';
                        let cmWay = b.params.coordMode || 'relative';
                        let hrWay = b.params.hitRadius || '';

                        line = `spawnWay("${btWay}", ${formatCodeColorArg(colWay)}, ${spdWay}, ${angWay}, ${cntWay}, ${sprWay}, ${oxWay}, ${oyWay}, ${radWay}, "${imgWay}", "${cmWay}", ${formatCodeColorArg(hrWay)})`;
                        break;
                    }
                    case 'spawn_way_resist': {
                        let btWay = b.params.bulletType || 'normal';
                        let colWay = b.params.color || '#ff3333';
                        let spdWay = b.params.speed || '200';
                        let angWay = b.params.angle || 'angle';
                        let cntWay = b.params.count || '3';
                        let sprWay = b.params.spread || '30';
                        let oxWay = b.params.offsetX || '0';
                        let oyWay = b.params.offsetY || '0';
                        let radWay = b.params.radius || '6';
                        let imgWay = b.params.bulletImage || 'none';
                        let cmWay = b.params.coordMode || 'relative';
                        let hrWay = b.params.hitRadius || '';

                        line = `spawnWayResist("${btWay}", ${formatCodeColorArg(colWay)}, ${spdWay}, ${angWay}, ${cntWay}, ${sprWay}, ${oxWay}, ${oyWay}, ${radWay}, "${imgWay}", "${cmWay}", ${formatCodeColorArg(hrWay)})`;
                        break;
                    }
                    case 'spawn_trail':
                    case 'spawn_trail_resist': {
                        let fnName = b.type === 'spawn_trail_resist' ? 'spawnTrailResist' : 'spawnTrail';
                        let col = b.params.color || '#00ffff';
                        let spd = b.params.speed || '200';
                        let ang = b.params.angle || 'angle';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let rad = b.params.radius || '8';
                        let gt = (b.params.growTime !== undefined && b.params.growTime !== '') ? b.params.growTime : '0.2';
                        let kt = (b.params.keepTime !== undefined && b.params.keepTime !== '') ? b.params.keepTime : '0.3';
                        let st = (b.params.shrinkTime !== undefined && b.params.shrinkTime !== '') ? b.params.shrinkTime : '0.5';
                        let rnd = (b.params.round !== undefined && b.params.round !== '') ? String(b.params.round) : 'true';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        let img = b.params.bulletImage || 'none';
                        line = `${fnName}(${formatCodeColorArg(col)}, ${spd}, ${ang}, ${ox}, ${oy}, ${rad}, ${gt}, ${kt}, ${st}, "${rnd}", "${cm}", ${formatCodeColorArg(hr)}${img !== 'none' ? `, "${img}"` : ''})`;
                        break;
                    }
                    case 'spawn_laser_way':
                    case 'spawn_laser_way_resist': {
                        let fnName = b.type === 'spawn_laser_way_resist' ? 'spawnLaserWayResist' : 'spawnLaserWay';
                        let col = b.params.color || '#ff3333';
                        let rad = b.params.radius || '6';
                        let spd = b.params.speed || '200';
                        let ang = b.params.angle || 'angle';
                        let cnt = b.params.count || '3';
                        let spr = b.params.spread || '45';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let gt = (b.params.growTime !== undefined && b.params.growTime !== '') ? b.params.growTime : '0.2';
                        let kt = (b.params.keepTime !== undefined && b.params.keepTime !== '') ? b.params.keepTime : '0.3';
                        let st = (b.params.shrinkTime !== undefined && b.params.shrinkTime !== '') ? b.params.shrinkTime : '0.5';
                        let rnd = (b.params.round !== undefined && b.params.round !== '') ? String(b.params.round) : 'true';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        let img = b.params.bulletImage || 'none';
                        line = `${fnName}(${formatCodeColorArg(col)}, ${rad}, ${spd}, ${ang}, ${cnt}, ${spr}, ${ox}, ${oy}, ${gt}, ${kt}, ${st}, "${rnd}", "${cm}", ${formatCodeColorArg(hr)}${img !== 'none' ? `, "${img}"` : ''})`;
                        break;
                    }
                    case 'spawn_laser_ring':
                    case 'spawn_laser_ring_resist': {
                        let fnName = b.type === 'spawn_laser_ring_resist' ? 'spawnLaserRingResist' : 'spawnLaserRing';
                        let col = b.params.color || '#ff3333';
                        let rad = b.params.radius || '6';
                        let spd = b.params.speed || '200';
                        let ang = b.params.angle || '0';
                        let cnt = b.params.count || '12';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let gt = (b.params.growTime !== undefined && b.params.growTime !== '') ? b.params.growTime : '0.2';
                        let kt = (b.params.keepTime !== undefined && b.params.keepTime !== '') ? b.params.keepTime : '0.3';
                        let st = (b.params.shrinkTime !== undefined && b.params.shrinkTime !== '') ? b.params.shrinkTime : '0.5';
                        let rnd = (b.params.round !== undefined && b.params.round !== '') ? String(b.params.round) : 'true';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        let img = b.params.bulletImage || 'none';
                        line = `${fnName}(${formatCodeColorArg(col)}, ${rad}, ${spd}, ${ang}, ${cnt}, ${ox}, ${oy}, ${gt}, ${kt}, ${st}, "${rnd}", "${cm}", ${formatCodeColorArg(hr)}${img !== 'none' ? `, "${img}"` : ''})`;
                        break;
                    }
                    case 'spawn_beam':
                    case 'spawn_beam_resist': {
                        let fnName = b.type === 'spawn_beam_resist' ? 'spawnBeamResist' : 'spawnBeam';
                        let wt = b.params.warningTime || '1.0';
                        let at = b.params.activeTime || '1.5';
                        let lw = b.params.laserWidth || '12';
                        let ang = b.params.angle || 'angle';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        line = `${fnName}(${wt}, ${at}, ${lw}, ${ang}, ${ox}, ${oy}, "${cm}", ${formatCodeColorArg(hr)})`;
                        break;
                    }
                    case 'spawn_beam_way':
                    case 'spawn_beam_way_resist': {
                        let fnName = b.type === 'spawn_beam_way_resist' ? 'spawnBeamWayResist' : 'spawnBeamWay';
                        let wt = b.params.warningTime || '1.0';
                        let at = b.params.activeTime || '1.5';
                        let lw = b.params.laserWidth || '12';
                        let ang = b.params.angle || 'angle';
                        let cnt = b.params.count || '3';
                        let spr = b.params.spread || '45';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        line = `${fnName}(${wt}, ${at}, ${lw}, ${ang}, ${cnt}, ${spr}, ${ox}, ${oy}, "${cm}", ${formatCodeColorArg(hr)})`;
                        break;
                    }
                    case 'spawn_beam_ring':
                    case 'spawn_beam_ring_resist': {
                        let fnName = b.type === 'spawn_beam_ring_resist' ? 'spawnBeamRingResist' : 'spawnBeamRing';
                        let wt = b.params.warningTime || '1.0';
                        let at = b.params.activeTime || '1.5';
                        let lw = b.params.laserWidth || '12';
                        let ang = b.params.angle || '0';
                        let cnt = b.params.count || '12';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        let cm = b.params.coordMode || 'relative';
                        let hr = b.params.hitRadius || '';
                        line = `${fnName}(${wt}, ${at}, ${lw}, ${ang}, ${cnt}, ${ox}, ${oy}, "${cm}", ${formatCodeColorArg(hr)})`;
                        break;
                    }
                    case 'spawn_magic_circle': {
                        let col = b.params.color || '#00ffff';
                        let ox = b.params.offsetX || '0';
                        let oy = b.params.offsetY || '0';
                        line = `spawnMagicCircle(${formatCodeColorArg(col)}, ${ox}, ${oy})`;
                        break;
                    }
                    case 'speed_scale':
                        line = `${b.params.mode === 'fast' ? 'fast' : 'slow'}(${b.params.effect || '1'}, ${b.params.delay || '0'})`;
                        break;
                    case 'homing':
                        line = `homing(${b.params.turnSpeed || '90'})`;
                        break;
                    case 'tween_var':
                    case 'tween_var_wait': {
                        let mode = b.params.mode || 'seconds';
                        let isWait = b.type === 'tween_var_wait';
                        let fnName = isWait ? 'tweenWait' : 'tween';
                        let nameStr = JSON.stringify(b.params.name || 'angle');
                        let fromVal = b.params.from || '0';
                        let toVal = b.params.to || '360';
                        let easingStr = b.params.easing && b.params.easing !== 'linear' ? `, "${b.params.easing}"` : '';
                        if (mode === 'step' || mode === 'vecstep') {
                            line = `${fnName}(${nameStr}, ${fromVal}, ${toVal}, "${mode}", ${b.params.stepVal || '5'})`;
                        } else {
                            line = `${fnName}(${nameStr}, ${fromVal}, ${toVal}, "${mode}", ${b.params.duration || '1'}${easingStr})`;
                        }
                        break;
                    }
                    case 'tween_angle':
                    case 'tween_angle_wait': {
                        let isWait = b.type === 'tween_angle_wait';
                        let fnName = isWait ? 'tweenAngleWait' : 'tweenAngle';
                        let easingStr = b.params.easing && b.params.easing !== 'linear' ? `, '${b.params.easing}'` : '';
                        line = `${fnName}(${b.params.from}, ${b.params.to}, "${b.params.mode}", ${b.params.duration}${easingStr})`;
                        break;
                    }
                    case 'blend_set': {
                        let mode = b.params.blend || 'lighter';
                        line = `blend = "${mode}"`;
                        break;
                    }
                    case 'bounce':
                        line = `bounce()`;
                        break;
                    case 'bounce_all':
                        line = `bounceAll()`;
                        break;
                    case 'to_front':
                        line = `toFront()`;
                        break;
                    case 'to_back':
                        line = `toBack()`;
                        break;
                    case 'advance':
                        line = `advance(${b.params.distance || '50'})`;
                        break;
                    case 'set_laser':
                        line = `warningTime = ${b.params.warningTime || '1.0'}\n${indentStr}activeTime = ${b.params.activeTime || '1.5'}\n${indentStr}laserWidth = ${b.params.laserWidth || '12'}`;
                        break;
                    case 'if':
                        if (b.params.aifTol !== undefined) {
                            line = `aif[${b.params.aifTol}](${b.params.aifCond})`;
                        } else {
                            line = `if (${b.params.cond || 'x < 10'})`;
                        }
                        break;
                    case 'once':
                        line = `once`;
                        break;
                    case 'func_def': {
                        let fnName = (b.params.name || 'myFunc').trim();
                        let fnArgs = (b.params.args || '').trim();
                        line = `function ${fnName}(${fnArgs})`;
                        break;
                    }
                    case 'func_call': {
                        let fnName = (b.params.name || 'myFunc').trim();
                        let fnArgs = (b.params.args || '').trim();
                        let assignTo = (b.params.assignTo || '').trim();
                        line = assignTo ? `${assignTo} = ${fnName}(${fnArgs})` : `${fnName}(${fnArgs})`;
                        break;
                    }
                    case 'func_return': {
                        let retVal = (b.params.value !== undefined && String(b.params.value).trim() !== '') ? String(b.params.value).trim() : '';
                        line = retVal ? `return ${retVal}` : `return`;
                        break;
                    }
                }
                
                if (line) {
                    let isContainer = ['repeat', 'forever', 'while', 'if', 'once', 'func_def'].includes(b.type);
                    if (isContainer) {
                        lines.push(indentStr + line + " {");
                        activeIndent = indent + 1;
                    } else {
                        lines.push(indentStr + line);
                    }
                }
            });
            
            while (activeIndent > 0) {
                activeIndent--;
                let indentStr = "    ".repeat(activeIndent);
                lines.push(indentStr + "}");
            }
            
            return lines.join("\n");
        }

        function stripComments(line) {
            if (!line) return '';
            let inQuote = null;
            let result = '';
            for (let i = 0; i < line.length; i++) {
                let ch = line[i];
                let prev = line[i - 1];
                if (inQuote) {
                    result += ch;
                    if (ch === inQuote && prev !== '\\') inQuote = null;
                } else if (ch === '"' || ch === "'") {
                    inQuote = ch;
                    result += ch;
                } else if (ch === '/' && line[i + 1] === '/') {
                    break;
                } else {
                    result += ch;
                }
            }
            return result;
        }

        // 最外のカンマだけで引数を分割するヘルパー（括弧のネストやクォートを考慮）
        function splitArgs(str) {
            const args = [];
            let current = '';
            let depth = 0;
            let quote = null;
            for (let i = 0; i < str.length; i++) {
                const ch = str[i];
                if (quote) {
                    if (ch === quote && str[i-1] !== '\\') {
                        quote = null;
                    }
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
            args.push(current.trim());
            return args;
        }

        // 統一弾関数 bullet(...) のパラメータ解析ヘルパー
        function parseBulletParams(argsStr) {
            let result = {
                bulletType: 'normal',
                bulletImage: 'none',
                speed: '200',
                angle: 'angle',
                radius: '6',
                hitRadius: '',
                coordMode: 'relative',
                isAbsolute: 'false',
                offsetX: '0',
                offsetY: '0',
                color: '#ff3333',
                health: '200',
                destroyResist: 'false',
                blend: 'source-over',
                way: '1',
                distance: '',
                distanceType: 'total',
                growTime: '0.2',
                keepTime: '0.3',
                shrinkTime: '0.5',
                round: 'true',
                laserWidth: '20',
                laserLength: '1200',
                hitLength: '',
                laserOffset: '0',
                hitOffset: '0',
                warningTime: '1.0',
                activeTime: '1.5',
                warningWidth: '4',
                warningImage: 'whitesimple',
                originOrb: 'true',
                transparency: '0',
                customVars: {}
            };
            let _hasSpeed = false;
            let _hasGrowTime = false;
            let _hasShrinkTime = false;

            if (!argsStr || !argsStr.trim()) return result;

            let s = argsStr.trim();
            let i = 0;
            let n = s.length;

            while (i < n) {
                while (i < n && (/\s/.test(s[i]) || s[i] === ',' || s[i] === '{')) {
                    i++;
                }
                if (i >= n) break;
                if (s[i] === '}') {
                    i++;
                    continue;
                }

                let key = '';
                let quote = null;
                if (s[i] === '"' || s[i] === "'" || s[i] === '`') {
                    quote = s[i];
                    i++;
                    while (i < n && (s[i] !== quote || s[i-1] === '\\')) {
                        key += s[i];
                        i++;
                    }
                    if (i < n) i++;
                } else {
                    while (i < n && s[i] !== ':' && !/\s/.test(s[i]) && s[i] !== '}' && s[i] !== ',') {
                        key += s[i];
                        i++;
                    }
                }
                key = key.trim();

                while (i < n && (/\s/.test(s[i]) || s[i] === ':')) {
                    i++;
                }
                if (i >= n) break;

                let val = '';
                let vQuote = null;
                let vDepth = 0;
                let pDepth = 0;
                let bDepth = 0;

                while (i < n) {
                    let ch = s[i];
                    if (vQuote) {
                        if (ch === vQuote && s[i-1] !== '\\') {
                            vQuote = null;
                        }
                        val += ch;
                        i++;
                    } else if (ch === '"' || ch === "'" || ch === '`') {
                        vQuote = ch;
                        val += ch;
                        i++;
                    } else if (ch === '(') {
                        pDepth++;
                        val += ch;
                        i++;
                    } else if (ch === ')') {
                        if (pDepth > 0) pDepth--;
                        val += ch;
                        i++;
                    } else if (ch === '[') {
                        bDepth++;
                        val += ch;
                        i++;
                    } else if (ch === ']') {
                        if (bDepth > 0) bDepth--;
                        val += ch;
                        i++;
                    } else if (ch === '{') {
                        vDepth++;
                        val += ch;
                        i++;
                    } else if (ch === '}') {
                        if (vDepth > 0) {
                            vDepth--;
                            val += ch;
                            i++;
                        } else {
                            i++;
                            break;
                        }
                    } else if (ch === ',' && vDepth === 0 && pDepth === 0 && bDepth === 0) {
                        i++;
                        break;
                    } else {
                        val += ch;
                        i++;
                    }
                }
                val = val.trim();

                if (!key) continue;

                let k = key;
                let v = val;
                let vUnquoted = ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")) || (v.startsWith("`") && v.endsWith("`")))
                    ? v.substring(1, v.length - 1)
                    : v;

                switch (k) {
                    case 'type':
                    case 'bulletType':
                        result.bulletType = vUnquoted || 'normal';
                        break;
                    case 'image':
                    case 'bulletImage':
                        result.bulletImage = vUnquoted || 'none';
                        break;
                    case 'speed':
                        result.speed = v;
                        _hasSpeed = true;
                        break;
                    case 'angle':
                        result.angle = v;
                        break;
                    case 'radius':
                        result.radius = v;
                        break;
                    case 'hitRadius':
                        result.hitRadius = v;
                        break;
                    case 'isAbsolute':
                        result.isAbsolute = v;
                        result.coordMode = (v === 'true' || v === true || vUnquoted === 'true') ? 'absolute' : 'relative';
                        break;
                    case 'coordMode':
                        result.coordMode = vUnquoted || 'relative';
                        result.isAbsolute = (result.coordMode === 'absolute') ? 'true' : 'false';
                        break;
                    case 'x':
                    case 'offsetX':
                        result.offsetX = v;
                        break;
                    case 'y':
                    case 'offsetY':
                        result.offsetY = v;
                        break;
                    case 'color':
                        result.color = vUnquoted;
                        break;
                    case 'health':
                    case 'hp':
                    case 'life':
                        result.health = v;
                        break;
                    case 'destroyresist':
                    case 'blend':
                    case 'blendmode':
                    case 'blendMode':
                    case 'additive':
                    case 'isadditive':
                    case 'isAdditive':
                    case 'lighter':
                        result.blend = (vUnquoted === 'lighter' || vUnquoted === 'true' || v === 'true' || v === true) ? 'lighter' : 'source-over';
                        result.additive = (result.blend === 'lighter') ? 'true' : 'false';
                        break;
                    case 'destroyResist':
                    case 'resist':
                    case 'isresist':
                    case 'isResist':
                        result.destroyResist = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false';
                        break;
                    case 'way':
                    case 'count':
                        result.way = v;
                        break;
                    case 'distance':
                    case 'spread':
                        result.distance = v;
                        break;
                    case 'distancetype':
                    case 'distanceType':
                    case 'distance_type':
                        result.distanceType = vUnquoted || 'total';
                        break;
                    case 'growTime':
                    case 'growtime':
                        result.growTime = v;
                        _hasGrowTime = true;
                        break;
                    case 'keepTime':
                    case 'keeptime':
                        result.keepTime = v;
                        break;
                    case 'shrinkTime':
                    case 'shrinktime':
                        result.shrinkTime = v;
                        _hasShrinkTime = true;
                        break;
                    case 'round':
                        result.round = v;
                        break;
                    case 'laserWidth':
                    case 'laserwidth':
                    case 'width':
                        result.laserWidth = v;
                        break;
                    case 'laserLength':
                    case 'laserlength':
                    case 'length':
                        result.laserLength = v;
                        break;
                    case 'hitLength':
                    case 'hitlength':
                    case 'laserHitLength':
                    case 'laserhitlength':
                        result.hitLength = v;
                        break;
                    case 'laserOffset':
                    case 'laseroffset':
                    case 'forwardOffset':
                    case 'forwardoffset':
                        result.laserOffset = v;
                        break;
                    case 'hitOffset':
                    case 'hitoffset':
                    case 'laserHitOffset':
                    case 'laserhitoffset':
                    case 'hitForwardOffset':
                        result.hitOffset = v;
                        break;
                    case 'warningTime':
                    case 'warningtime':
                    case 'warnTime':
                        result.warningTime = v;
                        break;
                    case 'activeTime':
                    case 'activetime':
                        result.activeTime = v;
                        break;
                    case 'warningWidth':
                    case 'warningwidth':
                    case 'warnWidth':
                        result.warningWidth = v;
                        break;
                    case 'warningImage':
                    case 'warningimage':
                    case 'warnImage':
                        result.warningImage = vUnquoted || 'none';
                        break;
                    case 'originOrb':
                    case 'originorb':
                    case 'muzzleOrb':
                        result.originOrb = (v === 'false' || v === false || vUnquoted === 'false') ? 'false' : 'true';
                        break;
                    case 'transparency':
                    case 'alpha':
                    case 'opacity':
                    case 'toumeido':
                        result.transparency = v;
                        break;
                    default:
                        result.customVars[k] = v;
                        break;
                }
            }

            if (result.bulletType === 'laser') {
                if (!_hasSpeed) result.speed = '0';
                if (!_hasGrowTime) result.growTime = '0.15';
                if (!_hasShrinkTime) result.shrinkTime = '0.2';
            }

            return result;
        }

        // 図形弾関数 shape(...) / spawnShape(...) のパラメータ解析ヘルパー
        function parseShapeParams(argsStr) {
            let result = {
                shape: 'star',
                mode: 'expand',
                count: '',
                size: '',
                angle: 'angle',
                moveAngle: '',
                twist: '0',
                bulletDir: 'auto',
                sides: '',
                innerRatio: '',
                turns: '',
                arcAngle: '',
                aspect: '',
                scaleX: '',
                scaleY: '',
                flipX: 'false',
                flipY: 'false',
                layers: '1',
                fill: 'false',
                cols: '',
                rows: '',
                jump: '',
                reverse: 'false',
                interval: '1',
                step: '1',
                drawMode: 'auto',
                hold: 'false',
                wait: 'false',
                follow: 'false',
                bulletType: 'normal',
                bulletImage: 'none',
                speed: '',
                radius: '6',
                hitRadius: '',
                coordMode: 'relative',
                isAbsolute: 'false',
                offsetX: '0',
                offsetY: '0',
                color: '#ff3366',
                health: '200',
                destroyResist: 'false',
                blend: 'source-over',
                growTime: '0.2',
                keepTime: '0.3',
                shrinkTime: '0.5',
                round: 'true',
                laserWidth: '20',
                laserLength: '1200',
                hitLength: '',
                laserOffset: '0',
                hitOffset: '0',
                warningTime: '1.0',
                activeTime: '1.5',
                warningWidth: '4',
                warningImage: 'whitesimple',
                originOrb: 'true',
                transparency: '0',
                customVars: {}
            };

            if (!argsStr || !argsStr.trim()) return result;
            let s = argsStr.trim();

            // 位置引数形式: shape("star", "expand", angle, speed, count, size, image, color)
            let isObjectSyntax = s.startsWith('{');
            if (!isObjectSyntax) {
                let quote = null, depth = 0;
                for (let ci = 0; ci < s.length; ci++) {
                    let ch = s[ci];
                    if (quote) {
                        if (ch === quote && s[ci - 1] !== '\\') quote = null;
                    } else if (ch === '"' || ch === "'" || ch === '`') {
                        quote = ch;
                    } else if (ch === '(' || ch === '[' || ch === '{') {
                        depth++;
                    } else if (ch === ')' || ch === ']' || ch === '}') {
                        depth--;
                    } else if (ch === ':' && depth === 0) {
                        isObjectSyntax = true;
                        break;
                    }
                }
            }

            const unquote = (val) => {
                let t = String(val || '').trim();
                if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")) || (t.startsWith('`') && t.endsWith('`'))) {
                    return t.substring(1, t.length - 1);
                }
                return t;
            };

            if (!isObjectSyntax) {
                let posArgs = splitArgs(s);
                if (posArgs[0] !== undefined && posArgs[0] !== '') result.shape = unquote(posArgs[0]) || 'star';
                if (posArgs[1] !== undefined && posArgs[1] !== '') result.mode = unquote(posArgs[1]) || 'expand';
                if (posArgs[2] !== undefined && posArgs[2] !== '') result.angle = posArgs[2].trim();
                if (posArgs[3] !== undefined && posArgs[3] !== '') result.speed = posArgs[3].trim();
                if (posArgs[4] !== undefined && posArgs[4] !== '') result.count = posArgs[4].trim();
                if (posArgs[5] !== undefined && posArgs[5] !== '') result.size = posArgs[5].trim();
                if (posArgs[6] !== undefined && posArgs[6] !== '') result.bulletImage = unquote(posArgs[6]) || 'none';
                if (posArgs[7] !== undefined && posArgs[7] !== '') result.color = unquote(posArgs[7]) || '#ff3366';
                return result;
            }

            let _hasSpeed = false;
            let _hasGrowTime = false;
            let _hasShrinkTime = false;
            let i = 0, n = s.length;
            while (i < n) {
                while (i < n && (/\s/.test(s[i]) || s[i] === ',' || s[i] === '{')) i++;
                if (i >= n) break;
                if (s[i] === '}') { i++; continue; }

                let key = '';
                if (s[i] === '"' || s[i] === "'" || s[i] === '`') {
                    let quote = s[i++];
                    while (i < n && (s[i] !== quote || s[i - 1] === '\\')) { key += s[i++]; }
                    if (i < n) i++;
                } else {
                    while (i < n && s[i] !== ':' && !/\s/.test(s[i]) && s[i] !== '}' && s[i] !== ',') { key += s[i++]; }
                }
                key = key.trim();

                while (i < n && (/\s/.test(s[i]) || s[i] === ':')) i++;
                if (i >= n) break;

                let val = '';
                let vQuote = null, vDepth = 0, pDepth = 0, bDepth = 0;
                while (i < n) {
                    let ch = s[i];
                    if (vQuote) {
                        if (ch === vQuote && s[i - 1] !== '\\') vQuote = null;
                        val += ch; i++;
                    } else if (ch === '"' || ch === "'" || ch === '`') {
                        vQuote = ch; val += ch; i++;
                    } else if (ch === '(') { pDepth++; val += ch; i++; }
                    else if (ch === ')') { if (pDepth > 0) pDepth--; val += ch; i++; }
                    else if (ch === '[') { bDepth++; val += ch; i++; }
                    else if (ch === ']') { if (bDepth > 0) bDepth--; val += ch; i++; }
                    else if (ch === '{') { vDepth++; val += ch; i++; }
                    else if (ch === '}') {
                        if (vDepth > 0) { vDepth--; val += ch; i++; }
                        else { i++; break; }
                    } else if (ch === ',' && vDepth === 0 && pDepth === 0 && bDepth === 0) {
                        i++; break;
                    } else {
                        val += ch; i++;
                    }
                }
                val = val.trim();
                if (!key) continue;
                let v = val;
                let vUnquoted = unquote(v);

                switch (key) {
                    case 'shape': case 'form': case 'kind': case 'figure':
                        result.shape = vUnquoted || 'star'; break;
                    case 'mode': case 'emitMode': case 'emitmode': case 'pattern': case 'spawnMode': case 'spawnmode':
                        result.mode = vUnquoted || 'expand'; break;
                    case 'count': case 'way':
                        result.count = v; break;
                    case 'size': case 'scale': case 'shapeRadius': case 'shaperadius': case 'shapeSize': case 'shapesize':
                        result.size = v; break;
                    case 'angle': case 'shapeAngle': case 'shapeangle': case 'rotation': case 'rot': case 'facing': case 'dir':
                        result.angle = v; break;
                    case 'moveAngle': case 'moveangle': case 'flyAngle': case 'flyangle': case 'velocityAngle': case 'velocityangle':
                        result.moveAngle = v; break;
                    case 'twist': case 'angleOffset': case 'angleoffset': case 'spinAngle': case 'spinangle':
                        result.twist = v; break;
                    case 'bulletDir': case 'bulletdir': case 'spriteDir': case 'spritedir': case 'bulletAngleMode': case 'bulletanglemode':
                        result.bulletDir = vUnquoted || 'auto'; break;
                    case 'sides': case 'corners': case 'points': case 'petals': case 'n':
                        result.sides = v; break;
                    case 'innerRatio': case 'innerratio': case 'inner':
                        result.innerRatio = v; break;
                    case 'turns': case 'cycles':
                        result.turns = v; break;
                    case 'arcAngle': case 'arcangle': case 'spread': case 'distance':
                        result.arcAngle = v; break;
                    case 'aspect':
                        result.aspect = v; break;
                    case 'scaleX': case 'scalex':
                        result.scaleX = v; break;
                    case 'scaleY': case 'scaley':
                        result.scaleY = v; break;
                    case 'flipX': case 'flipx':
                        result.flipX = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'flipY': case 'flipy':
                        result.flipY = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'layers':
                        result.layers = v; break;
                    case 'fill':
                        result.fill = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'cols':
                        result.cols = v; break;
                    case 'rows':
                        result.rows = v; break;
                    case 'jump':
                        result.jump = v; break;
                    case 'reverse': case 'ccw':
                        result.reverse = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'interval': case 'drawInterval': case 'drawinterval':
                        result.interval = v; break;
                    case 'step': case 'drawStep': case 'drawstep':
                        result.step = v; break;
                    case 'drawMode': case 'drawmode':
                        result.drawMode = vUnquoted || 'auto'; break;
                    case 'hold': case 'holdFrames': case 'holdframes': case 'waitLaunch': case 'waitlaunch': case 'holdUntilDone': case 'freezeUntilDone':
                        result.hold = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : ((v === 'false' || v === false || vUnquoted === 'false') ? 'false' : v); break;
                    case 'wait':
                        result.wait = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'follow':
                        result.follow = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'type': case 'bulletType':
                        result.bulletType = vUnquoted || 'normal'; break;
                    case 'image': case 'bulletImage':
                        result.bulletImage = vUnquoted || 'none'; break;
                    case 'speed':
                        result.speed = v; _hasSpeed = true; break;
                    case 'radius':
                        result.radius = v; break;
                    case 'hitRadius':
                        result.hitRadius = v; break;
                    case 'isAbsolute':
                        result.isAbsolute = v;
                        result.coordMode = (v === 'true' || v === true || vUnquoted === 'true') ? 'absolute' : 'relative';
                        break;
                    case 'coordMode':
                        result.coordMode = vUnquoted || 'relative';
                        result.isAbsolute = (result.coordMode === 'absolute') ? 'true' : 'false';
                        break;
                    case 'x': case 'offsetX':
                        result.offsetX = v; break;
                    case 'y': case 'offsetY':
                        result.offsetY = v; break;
                    case 'color':
                        result.color = vUnquoted; break;
                    case 'health': case 'hp': case 'life':
                        result.health = v; break;
                    case 'blend': case 'blendmode': case 'blendMode': case 'additive': case 'isadditive': case 'isAdditive': case 'lighter':
                        result.blend = (vUnquoted === 'lighter' || vUnquoted === 'true' || v === 'true' || v === true) ? 'lighter' : 'source-over';
                        result.additive = (result.blend === 'lighter') ? 'true' : 'false';
                        break;
                    case 'destroyResist': case 'destroyresist': case 'resist': case 'isresist': case 'isResist':
                        result.destroyResist = (v === 'true' || v === true || vUnquoted === 'true') ? 'true' : 'false'; break;
                    case 'growTime': case 'growtime':
                        result.growTime = v; _hasGrowTime = true; break;
                    case 'keepTime': case 'keeptime':
                        result.keepTime = v; break;
                    case 'shrinkTime': case 'shrinktime':
                        result.shrinkTime = v; _hasShrinkTime = true; break;
                    case 'round':
                        result.round = v; break;
                    case 'laserWidth': case 'laserwidth': case 'width':
                        result.laserWidth = v; break;
                    case 'laserLength': case 'laserlength': case 'length':
                        result.laserLength = v; break;
                    case 'hitLength': case 'hitlength': case 'laserHitLength': case 'laserhitlength':
                        result.hitLength = v; break;
                    case 'laserOffset': case 'laseroffset': case 'forwardOffset': case 'forwardoffset':
                        result.laserOffset = v; break;
                    case 'hitOffset': case 'hitoffset': case 'laserHitOffset': case 'laserhitoffset': case 'hitForwardOffset':
                        result.hitOffset = v; break;
                    case 'warningTime': case 'warningtime': case 'warnTime':
                        result.warningTime = v; break;
                    case 'activeTime': case 'activetime':
                        result.activeTime = v; break;
                    case 'warningWidth': case 'warningwidth': case 'warnWidth':
                        result.warningWidth = v; break;
                    case 'warningImage': case 'warningimage': case 'warnImage':
                        result.warningImage = vUnquoted || 'none'; break;
                    case 'originOrb': case 'originorb': case 'muzzleOrb':
                        result.originOrb = (v === 'false' || v === false || vUnquoted === 'false') ? 'false' : 'true'; break;
                    case 'transparency': case 'alpha': case 'opacity': case 'toumeido':
                        result.transparency = v; break;
                    default:
                        result.customVars[key] = v; break;
                }
            }

            if (result.bulletType === 'laser') {
                if (!_hasSpeed) result.speed = '0';
                if (!_hasGrowTime) result.growTime = '0.15';
                if (!_hasShrinkTime) result.shrinkTime = '0.2';
            }

            return result;
        }

        // 波括弧スタイルのコードをブロックリストに変換するヘルパー
        // repeat(20){ spawnRing(...); } のようなスタイルに対応
        const DANMAKU_BUILTIN_EXPR_FUNCS = new Set([
            'sin', 'cos', 'tan', 'atan2', 'sqrt', 'abs', 'min', 'max',
            'floor', 'trunc', 'int', 'round', 'ceil', 'pow', 'log', 'exp',
            'rand', 'random', 'seedrandom'
        ]);
        const DANMAKU_CONTROL_KEYWORDS = new Set([
            'if', 'else', 'while', 'for', 'repeat', 'aif', 'forever', 'once', 'function', 'return', 'switch', 'case'
        ]);

        function parseFuncDefOrReturn(trimmed, indent) {
            let mFnDef = trimmed.match(/^function\s+([A-Za-z_$\u3040-\u30ff\u4e00-\u9faf\w]*)\s*\(([^)]*)\)$/);
            if (mFnDef) {
                return {
                    type: 'func_def',
                    params: { name: mFnDef[1].trim() || 'myFunc', args: mFnDef[2].trim() },
                    indent
                };
            }
            let mRet = trimmed.match(/^return(?:\s+([\s\S]+))?$/);
            if (mRet) {
                return {
                    type: 'func_return',
                    params: { value: mRet[1] ? mRet[1].trim() : '' },
                    indent
                };
            }
            return null;
        }

        function matchBalancedFuncCall(str) {
            const s = String(str || '').trim();
            const openIdx = s.indexOf('(');
            if (openIdx <= 0 || !s.endsWith(')')) return null;
            const fnName = s.slice(0, openIdx).trim();
            if (!/^[A-Za-z_$\u3040-\u30ff\u4e00-\u9faf][A-Za-z0-9_$\u3040-\u30ff\u4e00-\u9faf]*$/.test(fnName)) return null;
            let depth = 0;
            let quote = null;
            for (let i = openIdx; i < s.length; i++) {
                const ch = s[i];
                if (quote) {
                    if (ch === quote && s[i - 1] !== '\\') quote = null;
                    continue;
                }
                if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
                if (ch === '(') depth++;
                else if (ch === ')') {
                    depth--;
                    if (depth === 0) {
                        if (i !== s.length - 1) return null;
                        return { name: fnName, args: s.slice(openIdx + 1, i).trim() };
                    }
                }
            }
            return null;
        }

        function parseUserFuncCallLine(trimmed, indent, isAssignment) {
            if (isAssignment) {
                let mAssign = trimmed.match(/^([^\s+\-*/=(),;{}]+)\s*=\s*([\s\S]+)$/);
                if (!mAssign) return null;
                const parsed = matchBalancedFuncCall(mAssign[2]);
                if (!parsed) return null;
                if (DANMAKU_BUILTIN_EXPR_FUNCS.has(parsed.name) || DANMAKU_CONTROL_KEYWORDS.has(parsed.name)) return null;
                return {
                    type: 'func_call',
                    params: { name: parsed.name, args: parsed.args, assignTo: mAssign[1].trim() },
                    indent
                };
            }
            const parsed = matchBalancedFuncCall(trimmed);
            if (!parsed) return null;
            if (DANMAKU_BUILTIN_EXPR_FUNCS.has(parsed.name) || DANMAKU_CONTROL_KEYWORDS.has(parsed.name)) return null;
            return {
                type: 'func_call',
                params: { name: parsed.name, args: parsed.args, assignTo: '' },
                indent
            };
        }

        function parseMovingBlockCall(trimmed, indent) {
            let mMoving = trimmed.match(/^moving\(([\s\S]*)\)$/i);
            if (!mMoving) return null;
            let inner = mMoving[1].trim();
            let params = { x: '384', y: '180', frames: '60', randX: '0', randY: '0' };
            if (inner.startsWith('{') && inner.endsWith('}')) {
                let objBody = inner.slice(1, -1).trim();
                let pairs = objBody ? splitArgs(objBody) : [];
                pairs.forEach(pair => {
                    let colonIdx = pair.indexOf(':');
                    if (colonIdx === -1) return;
                    let k = pair.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '').toLowerCase();
                    let v = pair.slice(colonIdx + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
                    if (k === 'x') params.x = v;
                    else if (k === 'y') params.y = v;
                    else if (k === 'frames' || k === 'frame' || k === 'f' || k === 'duration') params.frames = v;
                    else if (k === 'randx' || k === 'rx' || k === 'randomx') params.randX = v;
                    else if (k === 'randy' || k === 'ry' || k === 'randomy') params.randY = v;
                    else if (k === 'rand' || k === 'random') { params.randX = v; params.randY = v; }
                });
            } else if (inner.length > 0) {
                let args = splitArgs(inner).map(s => s.trim().replace(/^(['"])(.*)\1$/, '$2'));
                if (args[0] !== undefined && args[0] !== '') params.x = args[0];
                if (args[1] !== undefined && args[1] !== '') params.y = args[1];
                if (args[2] !== undefined && args[2] !== '') params.frames = args[2];
                if (args.length >= 5) {
                    if (args[3] !== '') params.randX = args[3];
                    if (args[4] !== '') params.randY = args[4];
                } else if (args.length === 4 && args[3] !== '') {
                    params.randX = args[3];
                    params.randY = args[3];
                }
            }
            return { type: 'moving', params, indent };
        }

        function _codeToBlocksBrace(code) {
            // トークン列に変換：各行を行ごとに処理しつつ { } を独立トークンとして扱う
            // アルゴリズム：再帰的に { } を認識してネストを解析し、indentを付ける
            const blocks = [];
            // スタックで現在の親ブロックを管理
            const stack = [{ children: blocks, indent: -1 }];

            function parseLine(rawLine, currentIndent) {
                // 行を前処理
                let trimmed = rawLine.trim();
                trimmed = trimmed.replace(/;+$/, "").trim();
                // コメント・空行・単独の { } をスキップ
                if (!trimmed || trimmed === '{' || trimmed === '}' || trimmed.startsWith('//')) return;

                // インデントを計算（スタックの深さで決定）
                let indent = Math.max(0, Math.min(20, currentIndent));

                const makeBlock = (trimmed, indent) => {
                    let block = parseFuncDefOrReturn(trimmed, indent);
                    if (block) return block;
                    let mBullet = trimmed.match(/^bullet\(([\s\S]*)\)$/i);
                    if (mBullet) {
                        let p = parseBulletParams(mBullet[1]);
                        block = {
                            type: 'bullet',
                            params: p,
                            indent
                        };
                    }
                    let mShape = trimmed.match(/^(?:shape|spawnShape)\(([\s\S]*)\)$/i);
                    if (mShape) {
                        let p = parseShapeParams(mShape[1]);
                        block = {
                            type: 'shape',
                            params: p,
                            indent
                        };
                    }
                    let mPlaySound = trimmed.match(/^playSound\((.*?)\)$/i);
                    if (mPlaySound) {
                        let args = splitArgs(mPlaySound[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: 'play_sound',
                            params: {
                                soundName: args[0] || 'shot'
                            },
                            indent
                        };
                    }
                    let mWait = trimmed.match(/^wait\((.*?)\)$/i);
                    if (mWait) block = { type: 'wait', params: { duration: mWait[1].trim() }, indent };
                    let mWf = trimmed.match(/^(?:wf|waitframe|wait_frame)\((.*?)\)$/i);
                    if (mWf) block = { type: 'wait_frame', params: { frames: mWf[1].trim() }, indent };
                    let mRepeat = trimmed.match(/^repeat\((.*?)\)$/i);
                    if (mRepeat) block = { type: 'repeat', params: { count: mRepeat[1].trim() }, indent };
                    let mForever = trimmed.match(/^forever\(\)$/i);
                    if (mForever) block = { type: 'forever', params: {}, indent };
                    let mWhileTrue = trimmed.match(/^while\s*\(\s*true\s*\)$/i);
                    if (mWhileTrue) block = { type: 'forever', params: {}, indent };
                    let mWhile = trimmed.match(/^while\s*\((.*?)\)$/i);
                    if (mWhile && !mWhileTrue) block = { type: 'while', params: { cond: mWhile[1].trim() }, indent };
                    let mForRepeat = trimmed.match(/^for\s*\(\s*(?:let|var)?\s*(\w+)\s*=\s*0\s*;\s*\1\s*<\s*(.*?)\s*;\s*\1\+\+\s*\)$/i);
                    if (mForRepeat) block = { type: 'repeat', params: { count: mForRepeat[2].trim(), indexVar: mForRepeat[1].trim() }, indent };
                    let mIf = trimmed.match(/^if\s*\((.*?)\)$/i);
                    if (mIf) block = { type: 'if', params: { cond: mIf[1].trim() }, indent };
                    let mAIf = trimmed.match(/^aif\s*\[(.*?)\]\s*\((.*?)\)$/i);
                    if (mAIf) {
                        let tol = mAIf[1].trim();
                        let condRaw = mAIf[2].trim();
                        let condStr = condRaw;
                        condStr = condStr.replace(/([^&|?,:=()]+)\s*==\s*([^&|?,:=()]+)/g, `abs($1 - $2) <= ${tol}`);
                        condStr = condStr.replace(/([^&|?,:=()]+)\s*!=\s*([^&|?,:=()]+)/g, `abs($1 - $2) > ${tol}`);
                        block = { type: 'if', params: { cond: condStr, aifTol: tol, aifCond: condRaw }, indent };
                    }
                    let mImageTo = trimmed.match(/^(?:imageTo|imageto|changeImage)\((.*?)\)$/i);
                    if (mImageTo) {
                        let arg = mImageTo[1].trim().replace(/^['"]|['"]$/g, '');
                        block = { type: 'bullet_image_set', params: { bulletImage: arg || 'none' }, indent };
                    }
                    let mAim = trimmed.match(/^aimAtTarget\(\)$/i);
                    if (mAim) block = { type: 'aim_at_target', params: {}, indent };
                    let mAimEnemy = trimmed.match(/^(?:aimFromEnemy|aimAtTargetFromEnemy|aimFromBoss|aimAtTargetFromBoss)\(\)$/i);
                    if (mAimEnemy) block = { type: 'aim_from_enemy', params: {}, indent };
                    let mAimCoord = trimmed.match(/^(?:aimAt|aimAtCoord)\((.*?)\)$/i);
                    if (mAimCoord) {
                        let args = splitArgs(mAimCoord[1]).map(s => s.trim());
                        block = { type: 'aim_at_coord', params: { targetX: args[0] || '0', targetY: args[1] || '0' }, indent };
                    }
                    let mMoveOwner = trimmed.match(/^moveTo\((.*?)\)$/i);
                    if (mMoveOwner) {
                        let args = splitArgs(mMoveOwner[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let preset = 'center';
                        if (args.length >= 2) {
                            preset = args[0] + ',' + args[1];
                        } else if (args.length === 1) {
                            preset = args[0];
                        }
                        block = { type: 'move_owner', params: { preset: preset || 'center', duration: '0' }, indent };
                    }
                    let mSlideOwner = trimmed.match(/^slideTo\((.*?)\)$/i);
                    if (mSlideOwner) {
                        let args = splitArgs(mSlideOwner[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let preset = 'center';
                        let duration = '1.0';
                        if (args.length >= 3) {
                            preset = args[0] + ',' + args[1];
                            duration = args[2];
                        } else if (args.length === 2) {
                            if (!isNaN(parseFloat(args[0])) && !isNaN(parseFloat(args[1]))) {
                                preset = args[0] + ',' + args[1];
                                duration = '1.0';
                            } else {
                                preset = args[0];
                                duration = args[1];
                            }
                        } else if (args.length === 1) {
                            preset = args[0];
                        }
                        block = { type: 'move_owner', params: { preset, duration }, indent };
                    }
                    let mMoving = parseMovingBlockCall(trimmed, indent);
                    if (mMoving) block = mMoving;
                    let mBounce = trimmed.match(/^(?:bounce|壁で跳ね返る|壁で反射する)(?:\(\))?$/i);
                    if (mBounce) block = { type: 'bounce', params: {}, indent };
                    let mBounceAll = trimmed.match(/^(?:bounceAll|bounce_all|全方位で反射する|全画面反射|全方位反射)(?:\(\))?$/i);
                    if (mBounceAll) block = { type: 'bounce_all', params: {}, indent };
                    let mToFront = trimmed.match(/^(?:toFront|bringToFront|setFront|layer\(['"]front['"]\))(?:\(\))?$/i);
                    if (mToFront) block = { type: 'to_front', params: {}, indent };
                    let mToBack = trimmed.match(/^(?:toBack|sendToBack|setBack|layer\(['"]back['"]\))(?:\(\))?$/i);
                    if (mToBack) block = { type: 'to_back', params: {}, indent };
                    let mFloor = trimmed.match(/^(?:floor|trunc|int)\(([^)]+)\)$/i);
                    if (!mFloor) {
                        let mFloorAssign = trimmed.match(/^([a-zA-Z0-9_]+)\s*=\s*(?:Math\.)?(?:floor|trunc|int)\(\s*\1\s*\)$/i);
                        if (mFloorAssign) mFloor = [trimmed, mFloorAssign[1]];
                    }
                    if (mFloor) block = { type: 'floor_var', params: { name: mFloor[1].trim() }, indent };
                    let mAdvance = trimmed.match(/^advance\((.*?)\)$/i);
                    if (mAdvance) block = { type: 'advance', params: { distance: mAdvance[1].trim() }, indent };
                    let mOnce = trimmed.match(/^once(\(\))?$/i);
                    if (mOnce) block = { type: 'once', params: {}, indent };
                    let mHoming = trimmed.match(/^homing\((.*?)\)$/i);
                    if (mHoming) block = { type: 'homing', params: { turnSpeed: mHoming[1].trim() }, indent };
                    let mTween = trimmed.match(/^(tween|tweenWait)\((.*?)\)$/i);
                    if (mTween) {
                        let isWait = mTween[1].toLowerCase() === 'tweenwait';
                        let args = splitArgs(mTween[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let varName = args[0] || 'angle';
                        let fromVal = args[1] || '0';
                        let toVal = args[2] || '360';
                        let mode = args[3] || 'seconds';
                        let modeVal = args[4] || '1';
                        let easing = args[5] || 'linear';
                        block = {
                            type: isWait ? 'tween_var_wait' : 'tween_var',
                            params: {
                                name: varName,
                                from: fromVal,
                                to: toVal,
                                mode: mode,
                                duration: (mode !== 'step' && mode !== 'vecstep') ? modeVal : '1',
                                stepVal: (mode === 'step' || mode === 'vecstep') ? modeVal : '5',
                                easing: easing
                            },
                            indent
                        };
                    }
                    let mTweenAngle = trimmed.match(/^tweenAngle(Wait)?\((.*?)\)$/i);
                    if (mTweenAngle) {
                        let isWait = !!mTweenAngle[1];
                        let args = splitArgs(mTweenAngle[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: isWait ? 'tween_angle_wait' : 'tween_angle',
                            params: {
                                from: args[0] || '0',
                                to: args[1] || '360',
                                mode: args[2] || 'seconds',
                                duration: args[3] || '1',
                                easing: args[4] || 'linear'
                            },
                            indent
                        };
                    }
                    let mSlow = trimmed.match(/^slow\((.*?)\)$/i);
                    if (mSlow) { let args = splitArgs(mSlow[1]).map(s => s.trim()); block = { type: 'speed_scale', params: { mode: 'slow', effect: args[0] || '0.5', delay: args[1] || '0' }, indent }; }
                    let mFast = trimmed.match(/^fast\((.*?)\)$/i);
                    if (mFast) { let args = splitArgs(mFast[1]).map(s => s.trim()); block = { type: 'speed_scale', params: { mode: 'fast', effect: args[0] || '2', delay: args[1] || '0' }, indent }; }
                    let mSpawn = trimmed.match(/^spawnBullet\((.*?)\)$/i);
                    if (mSpawn) {
                        let args = splitArgs(mSpawn[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = false;
                        if (args.length === 5) {
                            let arg3IsNumber = !isNaN(parseFloat(args[3]));
                            let arg2IsRadius = args[2] === '6' || args[2] === '8' || args[2] === '12';
                            if (arg2IsRadius && arg3IsNumber) isLegacy = true;
                        }
                        block = {
                            type: 'spawn_bullet',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                                offsetX: isLegacy ? '0' : (args[4] || '0'),
                                offsetY: isLegacy ? '0' : (args[5] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 7 ? args[6] : '6'),
                                bulletImage: args.length >= 8 ? args[7] : 'none',
                                coordMode: args.length >= 9 ? args[8] : 'relative',
                                hitRadius: (args.length >= 10 && args[9] !== '""') ? args[9] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnResist = trimmed.match(/^spawnBulletResist\((.*?)\)$/i);
                    if (mSpawnResist) {
                        let args = splitArgs(mSpawnResist[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = false;
                        if (args.length === 5) {
                            let arg3IsNumber = !isNaN(parseFloat(args[3]));
                            let arg2IsRadius = args[2] === '6' || args[2] === '8' || args[2] === '12';
                            if (arg2IsRadius && arg3IsNumber) isLegacy = true;
                        }
                        block = {
                            type: 'spawn_bullet_resist',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                                offsetX: isLegacy ? '0' : (args[4] || '0'),
                                offsetY: isLegacy ? '0' : (args[5] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 7 ? args[6] : '6'),
                                bulletImage: args.length >= 8 ? args[7] : 'none',
                                coordMode: args.length >= 9 ? args[8] : 'relative',
                                hitRadius: (args.length >= 10 && args[9] !== '""') ? args[9] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnRing = trimmed.match(/^spawnRing\((.*?)\)$/i);
                    if (mSpawnRing) {
                        let args = splitArgs(mSpawnRing[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = args.length === 5 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                        block = {
                            type: 'spawn_ring',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? '0' : (args[3] || '0'),
                                count: isLegacy ? (args[4] || '12') : (args[4] || '12'),
                                offsetX: isLegacy ? '0' : (args[5] || '0'),
                                offsetY: isLegacy ? '0' : (args[6] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 8 ? args[7] : '6'),
                                bulletImage: args.length >= 9 ? args[8] : 'none',
                                coordMode: args.length >= 10 ? args[9] : 'relative',
                                hitRadius: (args.length >= 11 && args[10] !== '""') ? args[10] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnRingResist = trimmed.match(/^spawnRingResist\((.*?)\)$/i);
                    if (mSpawnRingResist) {
                        let args = splitArgs(mSpawnRingResist[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = args.length === 5 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                        block = {
                            type: 'spawn_ring_resist',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? '0' : (args[3] || '0'),
                                count: isLegacy ? (args[4] || '12') : (args[4] || '12'),
                                offsetX: isLegacy ? '0' : (args[5] || '0'),
                                offsetY: isLegacy ? '0' : (args[6] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 8 ? args[7] : '6'),
                                bulletImage: args.length >= 9 ? args[8] : 'none',
                                coordMode: args.length >= 10 ? args[9] : 'relative',
                                hitRadius: (args.length >= 11 && args[10] !== '""') ? args[10] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnWay = trimmed.match(/^spawnWay\((.*?)\)$/i);
                    if (mSpawnWay) {
                        let args = splitArgs(mSpawnWay[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = args.length === 7 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                        block = {
                            type: 'spawn_way',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                                count: isLegacy ? (args[5] || '3') : (args[4] || '3'),
                                spread: isLegacy ? (args[6] || '30') : (args[5] || '30'),
                                offsetX: isLegacy ? '0' : (args[6] || '0'),
                                offsetY: isLegacy ? '0' : (args[7] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 9 ? args[8] : '6'),
                                bulletImage: args.length >= 10 ? args[9] : 'none',
                                coordMode: args.length >= 11 ? args[10] : 'relative',
                                hitRadius: (args.length >= 12 && args[11] !== '""') ? args[11] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnWayResist = trimmed.match(/^spawnWayResist\((.*?)\)$/i);
                    if (mSpawnWayResist) {
                        let args = splitArgs(mSpawnWayResist[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let isLegacy = args.length === 7 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                        block = {
                            type: 'spawn_way_resist',
                            params: {
                                bulletType: args[0] || 'normal',
                                color: args[1] || '#ff3333',
                                speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                                angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                                count: isLegacy ? (args[5] || '3') : (args[4] || '3'),
                                spread: isLegacy ? (args[6] || '30') : (args[5] || '30'),
                                offsetX: isLegacy ? '0' : (args[6] || '0'),
                                offsetY: isLegacy ? '0' : (args[7] || '0'),
                                radius: isLegacy ? args[2] : (args.length >= 9 ? args[8] : '6'),
                                bulletImage: args.length >= 10 ? args[9] : 'none',
                                coordMode: args.length >= 11 ? args[10] : 'relative',
                                hitRadius: (args.length >= 12 && args[11] !== '""') ? args[11] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnMC = trimmed.match(/^spawnMagicCircle\((.*?)\)$/i);
                    if (mSpawnMC) {
                        let args = splitArgs(mSpawnMC[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: 'spawn_magic_circle',
                            params: {
                                color: args[0] || '#00ffff',
                                offsetX: args[1] || '0',
                                offsetY: args[2] || '0'
                            },
                            indent
                        };
                    }
                    let mSpawnTrail = trimmed.match(/^spawnTrail(Resist)?\((.*?)\)$/i);
                    if (mSpawnTrail) {
                        let isRes = !!mSpawnTrail[1];
                        let args = splitArgs(mSpawnTrail[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: isRes ? 'spawn_trail_resist' : 'spawn_trail',
                            params: {
                                bulletType: 'trail',
                                color: args[0] || '#00ffff',
                                speed: args[1] || '200',
                                angle: args[2] || 'angle',
                                offsetX: args[3] || '0',
                                offsetY: args[4] || '0',
                                radius: args[5] || '8',
                                growTime: args[6] || '0.2',
                                keepTime: args[7] || '0.3',
                                shrinkTime: args[8] || '0.5',
                                round: args[9] || 'true',
                                coordMode: args[10] || 'relative',
                                hitRadius: (args[11] !== undefined && args[11] !== '""') ? args[11] : '',
                                bulletImage: (args[12] !== undefined && args[12] !== '""') ? args[12] : 'none'
                            },
                            indent
                        };
                    }
                    let mSpawnBeam = trimmed.match(/^spawnBeam(Resist)?\((.*?)\)$/i);
                    if (mSpawnBeam) {
                        let isRes = !!mSpawnBeam[1];
                        let args = splitArgs(mSpawnBeam[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: isRes ? 'spawn_beam_resist' : 'spawn_beam',
                            params: {
                                warningTime: args[0] || '1.0',
                                activeTime: args[1] || '1.5',
                                laserWidth: args[2] || '12',
                                angle: args[3] || 'angle',
                                offsetX: args[4] || '0',
                                offsetY: args[5] || '0',
                                coordMode: args[6] || 'relative',
                                hitRadius: (args[7] !== undefined && args[7] !== '""') ? args[7] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnLaserWay = trimmed.match(/^spawnLaserWay(Resist)?\((.*?)\)$/i);
                    if (mSpawnLaserWay) {
                        let isRes = !!mSpawnLaserWay[1];
                        let args = splitArgs(mSpawnLaserWay[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let hasTrailArgs = args.length >= 13 || (args.length >= 12 && (args[11] === 'true' || args[11] === 'false' || args[12] === 'relative' || args[12] === 'absolute'));
                        block = {
                            type: isRes ? 'spawn_laser_way_resist' : 'spawn_laser_way',
                            params: {
                                bulletType: 'laser',
                                color: args[0] || '#ff3333',
                                radius: args[1] || '6',
                                speed: args[2] || '200',
                                angle: args[3] || 'angle',
                                count: args[4] || '3',
                                spread: args[5] || '45',
                                offsetX: args[6] || '0',
                                offsetY: args[7] || '0',
                                growTime: hasTrailArgs ? args[8] : '0.2',
                                keepTime: hasTrailArgs ? args[9] : '0.3',
                                shrinkTime: hasTrailArgs ? args[10] : '0.5',
                                round: hasTrailArgs ? args[11] : 'true',
                                coordMode: hasTrailArgs ? (args[12] || 'relative') : (args[8] || 'relative'),
                                hitRadius: hasTrailArgs ? ((args[13] !== undefined && args[13] !== '""') ? args[13] : '') : ((args[9] !== undefined && args[9] !== '""') ? args[9] : ''),
                                bulletImage: hasTrailArgs ? ((args[14] !== undefined && args[14] !== '""') ? args[14] : 'none') : 'none'
                            },
                            indent
                        };
                    }
                    let mSpawnLaserRing = trimmed.match(/^spawnLaserRing(Resist)?\((.*?)\)$/i);
                    if (mSpawnLaserRing) {
                        let isRes = !!mSpawnLaserRing[1];
                        let args = splitArgs(mSpawnLaserRing[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        let hasTrailArgs = args.length >= 12 || (args.length >= 11 && (args[10] === 'true' || args[10] === 'false' || args[11] === 'relative' || args[11] === 'absolute'));
                        block = {
                            type: isRes ? 'spawn_laser_ring_resist' : 'spawn_laser_ring',
                            params: {
                                bulletType: 'laser',
                                color: args[0] || '#ff3333',
                                radius: args[1] || '6',
                                speed: args[2] || '200',
                                angle: args[3] || '0',
                                count: args[4] || '12',
                                offsetX: args[5] || '0',
                                offsetY: args[6] || '0',
                                growTime: hasTrailArgs ? args[7] : '0.2',
                                keepTime: hasTrailArgs ? args[8] : '0.3',
                                shrinkTime: hasTrailArgs ? args[9] : '0.5',
                                round: hasTrailArgs ? args[10] : 'true',
                                coordMode: hasTrailArgs ? (args[11] || 'relative') : (args[7] || 'relative'),
                                hitRadius: hasTrailArgs ? ((args[12] !== undefined && args[12] !== '""') ? args[12] : '') : ((args[8] !== undefined && args[8] !== '""') ? args[8] : ''),
                                bulletImage: hasTrailArgs ? ((args[13] !== undefined && args[13] !== '""') ? args[13] : 'none') : 'none'
                            },
                            indent
                        };
                    }
                    let mSpawnBeamWay = trimmed.match(/^spawnBeamWay(Resist)?\((.*?)\)$/i);
                    if (mSpawnBeamWay) {
                        let isRes = !!mSpawnBeamWay[1];
                        let args = splitArgs(mSpawnBeamWay[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: isRes ? 'spawn_beam_way_resist' : 'spawn_beam_way',
                            params: {
                                warningTime: args[0] || '1.0',
                                activeTime: args[1] || '1.5',
                                laserWidth: args[2] || '12',
                                angle: args[3] || 'angle',
                                count: args[4] || '3',
                                spread: args[5] || '45',
                                offsetX: args[6] || '0',
                                offsetY: args[7] || '0',
                                coordMode: args[8] || 'relative',
                                hitRadius: (args[9] !== undefined && args[9] !== '""') ? args[9] : ''
                            },
                            indent
                        };
                    }
                    let mSpawnBeamRing = trimmed.match(/^spawnBeamRing(Resist)?\((.*?)\)$/i);
                    if (mSpawnBeamRing) {
                        let isRes = !!mSpawnBeamRing[1];
                        let args = splitArgs(mSpawnBeamRing[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                        block = {
                            type: isRes ? 'spawn_beam_ring_resist' : 'spawn_beam_ring',
                            params: {
                                warningTime: args[0] || '1.0',
                                activeTime: args[1] || '1.5',
                                laserWidth: args[2] || '12',
                                angle: args[3] || '0',
                                count: args[4] || '12',
                                offsetX: args[5] || '0',
                                offsetY: args[6] || '0',
                                coordMode: args[7] || 'relative',
                                hitRadius: (args[8] !== undefined && args[8] !== '""') ? args[8] : ''
                            },
                            indent
                        };
                    }
                    if (!block) {
                        let mBlend = trimmed.match(/^blend\s*=\s*(.+)$/i);
                        if (mBlend) {
                            let rawVal = mBlend[1].trim().replace(/^['"]|['"]$/g, '').toLowerCase();
                            let mode = (rawVal === 'lighter' || rawVal === 'true' || rawVal === '1') ? 'lighter' : 'source-over';
                            block = { type: 'blend_set', params: { blend: mode }, indent };
                        } else {
                            let mAdditive = trimmed.match(/^additive\s*=\s*(.+)$/i);
                            if (mAdditive) {
                                let rawVal = mAdditive[1].trim().replace(/^['"]|['"]$/g, '').toLowerCase();
                                let mode = (rawVal === 'true' || rawVal === '1' || rawVal === 'lighter') ? 'lighter' : 'source-over';
                                block = { type: 'blend_set', params: { blend: mode }, indent };
                            } else {
                                let mSharedChange = trimmed.match(/^(?:shared|global)\s+([^\s+\-*/=(),;{}]+)\s*([+\-])=\s*(.+)$/i);
                                if (mSharedChange) {
                                    let sName = mSharedChange[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                    block = { type: 'change_var', params: { name: 'shared.' + sName, op: mSharedChange[2], value: mSharedChange[3].trim() }, indent };
                                } else {
                                    let mSharedConst = trimmed.match(/^(?:(?:shared|global)\s+const|const\s+(?:shared|global))\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                    if (mSharedConst) {
                                        let sName = mSharedConst[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                        block = { type: 'shared_var', params: { name: sName, value: mSharedConst[2].trim(), isConst: true }, indent };
                                    } else {
                                        let mShared = trimmed.match(/^(?:shared|global)\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                        if (mShared) {
                                            let sName = mShared[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                            block = { type: 'shared_var', params: { name: sName, value: mShared[2].trim() }, indent };
                                        } else {
                                            let mChange = trimmed.match(/^([^\s+\-*/=(),;{}]+)\s*([+\-])=\s*(.+)$/);
                                            if (mChange) block = { type: 'change_var', params: { name: mChange[1], op: mChange[2], value: mChange[3] }, indent };
                                            else {
                                                let mConst = trimmed.match(/^(const|let|var)\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                                if (mConst) block = { type: 'const_var', params: { name: mConst[2], value: mConst[3] }, indent };
                                                else {
                                                    block = parseUserFuncCallLine(trimmed, indent, true);
                                                    if (!block) { let mSet = trimmed.match(/^([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/); if (mSet) block = { type: 'set_var', params: { name: mSet[1], value: mSet[2] }, indent }; }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if (!block) block = parseUserFuncCallLine(trimmed, indent, false);
                    return block;
                };

                // ブロックを平坦リストへ追加
                let block = makeBlock(trimmed, indent);
                if (block) {
                    blocks.push(block);
                } else {
                    console.error(`[DANMAKU PARSE ERROR] 行: "${rawLine.trim()}" - 独自の弾幕構文として解釈できませんでした。スペルミス、引数の括弧の有無、代入式の形式などを確認してください。`);
                    blocks.push({
                        type: 'unknown',
                        params: { code: trimmed },
                        indent: indent
                    });
                }
            }

            const rawLines = [];
            let token = '';
            let parenDepth = 0;
            let quote = null;

            for (let i = 0; i < code.length; i++) {
                const ch = code[i];
                const prev = code[i - 1];

                if (quote) {
                    token += ch;
                    if (ch === quote && prev !== '\\') quote = null;
                    continue;
                }

                if (ch === '"' || ch === "'") {
                    quote = ch;
                    token += ch;
                    continue;
                }

                if (ch === '(') parenDepth++;
                if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

                if ((ch === '{' || ch === '}') && parenDepth === 0) {
                    if (token.trim()) rawLines.push(token);
                    rawLines.push(ch);
                    token = '';
                    continue;
                }

                if ((ch === ';' && parenDepth === 0) || ch === '\n' || ch === '\r') {
                    if (token.trim()) rawLines.push(token);
                    token = '';
                    continue;
                }

                token += ch;
            }
            if (token.trim()) rawLines.push(token);
            let depth = 0;

            rawLines.forEach(rawLine => {
                const t = rawLine.trim();
                if (!t) return;
                if (t === '{') { depth++; return; }
                if (t === '}') { depth = Math.max(0, depth - 1); return; }
                let line = t;
                let hasBraceAtEnd = /\{\s*$/.test(line);
                line = line.replace(/\{\s*$/, '').trim();
                if (line) {
                    parseLine(line, depth);
                }
                if (hasBraceAtEnd) depth++;
            });

            return blocks;
        }

        function codeToBlocks(code) {
            if (!code) return [];

            // --- 波括弧ベースのパース ---
            // 波括弧が含まれている場合はブレースパーサーを使う
            // （repeat(20){ ... } のようなスタイルに対応）
            const hasBraces = /\{/.test(code);
            if (hasBraces) {
                return _codeToBlocksBrace(code);
            }

            // --- インデントベースのパース（従来）---

            let lines = code.split("\n");
            let blocks = [];
            
            lines.forEach(line => {
                let matchIndent = line.match(/^([ \t]*)/);
                let indentStr = matchIndent ? matchIndent[1] : "";
                let spaceCount = 0;
                for (let i = 0; i < indentStr.length; i++) {
                    if (indentStr[i] === '\t') spaceCount += 4;
                    else spaceCount += 1;
                }
                let indent = Math.floor(spaceCount / 4);
                indent = Math.max(0, Math.min(20, indent));

                let trimmed = line.trim();
                // セミコロン、行末の波括弧を除去
                trimmed = trimmed.replace(/;+$/, "").trim();
                trimmed = trimmed.replace(/\{\s*$/, "").trim();
                
                if (trimmed === "" || trimmed === "{" || trimmed === "}" || trimmed.startsWith("//")) return;
                
                let block = parseFuncDefOrReturn(trimmed, indent);
                if (!block) {
                let mPlaySound = trimmed.match(/^playSound\((.*?)\)$/i);
                if (mPlaySound) {
                    let args = splitArgs(mPlaySound[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    block = {
                        type: 'play_sound',
                        params: {
                            soundName: args[0] || 'shot'
                        },
                        indent: indent
                    };
                }
                let mWait = trimmed.match(/^wait\((.*?)\)$/i);
                if (mWait) {
                    block = { type: 'wait', params: { duration: mWait[1].trim() }, indent: indent };
                }
                let mWf = trimmed.match(/^(?:wf|waitframe|wait_frame)\((.*?)\)$/i);
                if (mWf) {
                    block = { type: 'wait_frame', params: { frames: mWf[1].trim() }, indent: indent };
                }
                let mRepeat = trimmed.match(/^repeat\((.*?)\)$/i);
                if (mRepeat) {
                    block = { type: 'repeat', params: { count: mRepeat[1].trim() }, indent: indent };
                }
                let mForever = trimmed.match(/^forever\(\)$/i);
                if (mForever) {
                    block = { type: 'forever', params: {}, indent: indent };
                }
                let mWhileTrue = trimmed.match(/^while\s*\(\s*true\s*\)$/i);
                if (mWhileTrue) {
                    block = { type: 'forever', params: {}, indent: indent };
                }
                let mWhile = trimmed.match(/^while\s*\((.*?)\)$/i);
                if (mWhile && !mWhileTrue) {
                    block = { type: 'while', params: { cond: mWhile[1].trim() }, indent: indent };
                }
                let mForRepeat = trimmed.match(/^for\s*\(\s*(?:let|var)?\s*(\w+)\s*=\s*0\s*;\s*\1\s*<\s*(.*?)\s*;\s*\1\+\+\s*\)$/i);
                if (mForRepeat) {
                    block = { type: 'repeat', params: { count: mForRepeat[2].trim(), indexVar: mForRepeat[1].trim() }, indent: indent };
                }
                let mIf = trimmed.match(/^if\s*\((.*?)\)$/i);
                if (mIf) {
                    block = { type: 'if', params: { cond: mIf[1].trim() }, indent: indent };
                }
                let mAIf = trimmed.match(/^aif\s*\[(.*?)\]\s*\((.*?)\)$/i);
                if (mAIf) {
                    let tol = mAIf[1].trim();
                    let condRaw = mAIf[2].trim();
                    let condStr = condRaw;
                    condStr = condStr.replace(/([^&|?,:=()]+)\s*==\s*([^&|?,:=()]+)/g, `abs($1 - $2) <= ${tol}`);
                    condStr = condStr.replace(/([^&|?,:=()]+)\s*!=\s*([^&|?,:=()]+)/g, `abs($1 - $2) > ${tol}`);
                    block = { type: 'if', params: { cond: condStr, aifTol: tol, aifCond: condRaw }, indent: indent };
                }
                let mImageTo = trimmed.match(/^(?:imageTo|imageto|changeImage)\((.*?)\)$/i);
                if (mImageTo) {
                    let arg = mImageTo[1].trim().replace(/^['"]|['"]$/g, '');
                    block = { type: 'bullet_image_set', params: { bulletImage: arg || 'none' }, indent: indent };
                }
                let mAim = trimmed.match(/^aimAtTarget\(\)$/i);
                if (mAim) {
                    block = { type: 'aim_at_target', params: {}, indent: indent };
                }
                let mAimEnemy = trimmed.match(/^(?:aimFromEnemy|aimAtTargetFromEnemy|aimFromBoss|aimAtTargetFromBoss)\(\)$/i);
                if (mAimEnemy) {
                    block = { type: 'aim_from_enemy', params: {}, indent: indent };
                }
                let mAimCoord = trimmed.match(/^(?:aimAt|aimAtCoord)\((.*?)\)$/i);
                if (mAimCoord) {
                    let args = splitArgs(mAimCoord[1]).map(s => s.trim());
                    block = { type: 'aim_at_coord', params: { targetX: args[0] || '0', targetY: args[1] || '0' }, indent: indent };
                }
                let mMoveOwner = trimmed.match(/^moveTo\((.*?)\)$/i);
                if (mMoveOwner) {
                    let args = splitArgs(mMoveOwner[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                    let preset = 'center';
                    if (args.length >= 2) {
                        preset = args[0] + ',' + args[1];
                    } else if (args.length === 1) {
                        preset = args[0];
                    }
                    block = { type: 'move_owner', params: { preset: preset || 'center', duration: '0' }, indent: indent };
                }
                let mSlideOwner = trimmed.match(/^slideTo\((.*?)\)$/i);
                if (mSlideOwner) {
                    let args = splitArgs(mSlideOwner[1]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                    let preset = 'center';
                    let duration = '1.0';
                    if (args.length >= 3) {
                        preset = args[0] + ',' + args[1];
                        duration = args[2];
                    } else if (args.length === 2) {
                        if (!isNaN(parseFloat(args[0])) && !isNaN(parseFloat(args[1]))) {
                            preset = args[0] + ',' + args[1];
                            duration = '1.0';
                        } else {
                            preset = args[0];
                            duration = args[1];
                        }
                    } else if (args.length === 1) {
                        preset = args[0];
                    }
                    block = { type: 'move_owner', params: { preset, duration }, indent: indent };
                }
                let mMoving = parseMovingBlockCall(trimmed, indent);
                if (mMoving) block = mMoving;
                let mBounce = trimmed.match(/^(?:bounce|壁で跳ね返る|壁で反射する)(?:\(\))?$/i);
                if (mBounce) {
                    block = { type: 'bounce', params: {}, indent: indent };
                }
                let mBounceAll = trimmed.match(/^(?:bounceAll|bounce_all|全方位で反射する|全画面反射|全方位反射)(?:\(\))?$/i);
                if (mBounceAll) {
                    block = { type: 'bounce_all', params: {}, indent: indent };
                }
                let mToFront = trimmed.match(/^(?:toFront|bringToFront|setFront|layer\(['"]front['"]\))(?:\(\))?$/i);
                if (mToFront) {
                    block = { type: 'to_front', params: {}, indent: indent };
                }
                let mToBack = trimmed.match(/^(?:toBack|sendToBack|setBack|layer\(['"]back['"]\))(?:\(\))?$/i);
                if (mToBack) {
                    block = { type: 'to_back', params: {}, indent: indent };
                }
                let mFloor = trimmed.match(/^(?:floor|trunc|int)\(([^)]+)\)$/i);
                if (!mFloor) {
                    let mFloorAssign = trimmed.match(/^([a-zA-Z0-9_]+)\s*=\s*(?:Math\.)?(?:floor|trunc|int)\(\s*\1\s*\)$/i);
                    if (mFloorAssign) mFloor = [trimmed, mFloorAssign[1]];
                }
                if (mFloor) {
                    block = { type: 'floor_var', params: { name: mFloor[1].trim() }, indent: indent };
                }
                let mAdvance = trimmed.match(/^advance\((.*?)\)$/i);
                if (mAdvance) {
                    block = { type: 'advance', params: { distance: mAdvance[1].trim() }, indent: indent };
                }
                let mOnce = trimmed.match(/^once(\(\))?$/i);
                if (mOnce) {
                    block = { type: 'once', params: {}, indent: indent };
                }
                let mHoming = trimmed.match(/^homing\((.*?)\)$/i);
                if (mHoming) {
                    block = { type: 'homing', params: { turnSpeed: mHoming[1].trim() }, indent: indent };
                }
                let mTween = trimmed.match(/^(tween|tweenWait)\((.*?)\)$/i);
                if (mTween) {
                    let isWait = mTween[1].toLowerCase() === 'tweenwait';
                    let args = splitArgs(mTween[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let varName = args[0] || 'angle';
                    let fromVal = args[1] || '0';
                    let toVal = args[2] || '360';
                    let mode = args[3] || 'seconds';
                    let modeVal = args[4] || '1';
                    let easing = args[5] || 'linear';
                    block = {
                        type: isWait ? 'tween_var_wait' : 'tween_var',
                        params: {
                            name: varName,
                            from: fromVal,
                            to: toVal,
                            mode: mode,
                            duration: (mode !== 'step' && mode !== 'vecstep') ? modeVal : '1',
                            stepVal: (mode === 'step' || mode === 'vecstep') ? modeVal : '5',
                            easing: easing
                        },
                        indent: indent
                    };
                }
                let mTweenAngle = trimmed.match(/^tweenAngle(Wait)?\((.*?)\)$/i);
                if (mTweenAngle) {
                    let isWait = !!mTweenAngle[1];
                    let args = splitArgs(mTweenAngle[2]).map(s => s.trim().replace(/^['"]|['"]$/g, ''));
                    block = {
                        type: isWait ? 'tween_angle_wait' : 'tween_angle',
                        params: {
                            from: args[0] || '0',
                            to: args[1] || '360',
                            mode: args[2] || 'seconds',
                            duration: args[3] || '1',
                            easing: args[4] || 'linear'
                        },
                        indent: indent
                    };
                }
                let mSlow = trimmed.match(/^slow\((.*?)\)$/i);
                if (mSlow) { let args = splitArgs(mSlow[1]).map(s => s.trim()); block = { type: 'speed_scale', params: { mode: 'slow', effect: args[0] || '0.5', delay: args[1] || '0' }, indent: indent }; }
                let mFast = trimmed.match(/^fast\((.*?)\)$/i);
                if (mFast) { let args = splitArgs(mFast[1]).map(s => s.trim()); block = { type: 'speed_scale', params: { mode: 'fast', effect: args[0] || '2', delay: args[1] || '0' }, indent: indent }; }
                let mSpawnTrail = trimmed.match(/^spawnTrail\((.*?)\)$/i);
                if (mSpawnTrail) {
                    let args = splitArgs(mSpawnTrail[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let hasNewArgs = args.length >= 11;
                    block = {
                        type: 'spawn_trail',
                        params: {
                            bulletType: 'trail',
                            color: args[0] || '#00ffff',
                            speed: args[1] || '200',
                            angle: args[2] || 'angle',
                            offsetX: args[3] || '0',
                            offsetY: args[4] || '0',
                            radius: args[5] || '8',
                            growTime: args[6] || '0.2',
                            keepTime: hasNewArgs ? args[7] : '0.3',
                            shrinkTime: hasNewArgs ? args[8] : (args[7] || '0.5'),
                            round: hasNewArgs ? args[9] : 'true',
                            coordMode: hasNewArgs ? args[10] : (args.length >= 9 ? args[8] : 'relative'),
                            hitRadius: hasNewArgs ? ((args[11] !== undefined && args[11] !== '""') ? args[11] : '') : ((args.length >= 10 && args[9] !== '""') ? args[9] : ''),
                            bulletImage: hasNewArgs ? ((args[12] !== undefined && args[12] !== '""') ? args[12] : 'none') : 'none'
                        },
                        indent: indent
                    };
                }
                let mSpawnTrailResist = trimmed.match(/^spawnTrailResist\((.*?)\)$/i);
                if (mSpawnTrailResist) {
                    let args = splitArgs(mSpawnTrailResist[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let hasNewArgs = args.length >= 11;
                    block = {
                        type: 'spawn_trail_resist',
                        params: {
                            bulletType: 'trail',
                            color: args[0] || '#00ffff',
                            speed: args[1] || '200',
                            angle: args[2] || 'angle',
                            offsetX: args[3] || '0',
                            offsetY: args[4] || '0',
                            radius: args[5] || '8',
                            growTime: args[6] || '0.2',
                            keepTime: hasNewArgs ? args[7] : '0.3',
                            shrinkTime: hasNewArgs ? args[8] : (args[7] || '0.5'),
                            round: hasNewArgs ? args[9] : 'true',
                            coordMode: hasNewArgs ? args[10] : (args.length >= 9 ? args[8] : 'relative'),
                            hitRadius: hasNewArgs ? ((args[11] !== undefined && args[11] !== '""') ? args[11] : '') : ((args.length >= 10 && args[9] !== '""') ? args[9] : ''),
                            bulletImage: hasNewArgs ? ((args[12] !== undefined && args[12] !== '""') ? args[12] : 'none') : 'none'
                        },
                        indent: indent
                    };
                }
                let mSpawnBeam = trimmed.match(/^spawnBeam(Resist)?\((.*?)\)$/i);
                if (mSpawnBeam) {
                    let isRes = !!mSpawnBeam[1];
                    let args = splitArgs(mSpawnBeam[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    block = {
                        type: isRes ? 'spawn_beam_resist' : 'spawn_beam',
                        params: {
                            warningTime: args[0] || '1.0',
                            activeTime: args[1] || '1.5',
                            laserWidth: args[2] || '12',
                            angle: args[3] || 'angle',
                            offsetX: args[4] || '0',
                            offsetY: args[5] || '0',
                            coordMode: args[6] || 'relative',
                            hitRadius: (args[7] !== undefined && args[7] !== '""') ? args[7] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnLaserWay = trimmed.match(/^spawnLaserWay(Resist)?\((.*?)\)$/i);
                if (mSpawnLaserWay) {
                    let isRes = !!mSpawnLaserWay[1];
                    let args = splitArgs(mSpawnLaserWay[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let hasTrailArgs = args.length >= 13 || (args.length >= 12 && (args[11] === 'true' || args[11] === 'false' || args[12] === 'relative' || args[12] === 'absolute'));
                    block = {
                        type: isRes ? 'spawn_laser_way_resist' : 'spawn_laser_way',
                        params: {
                            bulletType: 'laser',
                            color: args[0] || '#ff3333',
                            radius: args[1] || '6',
                            speed: args[2] || '200',
                            angle: args[3] || 'angle',
                            count: args[4] || '3',
                            spread: args[5] || '45',
                            offsetX: args[6] || '0',
                            offsetY: args[7] || '0',
                            growTime: hasTrailArgs ? args[8] : '0.2',
                            keepTime: hasTrailArgs ? args[9] : '0.3',
                            shrinkTime: hasTrailArgs ? args[10] : '0.5',
                            round: hasTrailArgs ? args[11] : 'true',
                            coordMode: hasTrailArgs ? (args[12] || 'relative') : (args[8] || 'relative'),
                            hitRadius: hasTrailArgs ? ((args[13] !== undefined && args[13] !== '""') ? args[13] : '') : ((args[9] !== undefined && args[9] !== '""') ? args[9] : ''),
                            bulletImage: hasTrailArgs ? ((args[14] !== undefined && args[14] !== '""') ? args[14] : 'none') : 'none'
                        },
                        indent: indent
                    };
                }
                let mSpawnLaserRing = trimmed.match(/^spawnLaserRing(Resist)?\((.*?)\)$/i);
                if (mSpawnLaserRing) {
                    let isRes = !!mSpawnLaserRing[1];
                    let args = splitArgs(mSpawnLaserRing[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let hasTrailArgs = args.length >= 12 || (args.length >= 11 && (args[10] === 'true' || args[10] === 'false' || args[11] === 'relative' || args[11] === 'absolute'));
                    block = {
                        type: isRes ? 'spawn_laser_ring_resist' : 'spawn_laser_ring',
                        params: {
                            bulletType: 'laser',
                            color: args[0] || '#ff3333',
                            radius: args[1] || '6',
                            speed: args[2] || '200',
                            angle: args[3] || 'angle',
                            count: args[4] || '12',
                            offsetX: args[5] || '0',
                            offsetY: args[6] || '0',
                            growTime: hasTrailArgs ? args[7] : '0.2',
                            keepTime: hasTrailArgs ? args[8] : '0.3',
                            shrinkTime: hasTrailArgs ? args[9] : '0.5',
                            round: hasTrailArgs ? args[10] : 'true',
                            coordMode: hasTrailArgs ? (args[11] || 'relative') : (args[7] || 'relative'),
                            hitRadius: hasTrailArgs ? ((args[12] !== undefined && args[12] !== '""') ? args[12] : '') : ((args[8] !== undefined && args[8] !== '""') ? args[8] : ''),
                            bulletImage: hasTrailArgs ? ((args[13] !== undefined && args[13] !== '""') ? args[13] : 'none') : 'none'
                        },
                        indent: indent
                    };
                }
                let mSpawnBeamWay = trimmed.match(/^spawnBeamWay(Resist)?\((.*?)\)$/i);
                if (mSpawnBeamWay) {
                    let isRes = !!mSpawnBeamWay[1];
                    let args = splitArgs(mSpawnBeamWay[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    block = {
                        type: isRes ? 'spawn_beam_way_resist' : 'spawn_beam_way',
                        params: {
                            warningTime: args[0] || '1.0',
                            activeTime: args[1] || '1.5',
                            laserWidth: args[2] || '12',
                            angle: args[3] || 'angle',
                            count: args[4] || '3',
                            spread: args[5] || '45',
                            offsetX: args[6] || '0',
                            offsetY: args[7] || '0',
                            coordMode: args[8] || 'relative',
                            hitRadius: (args[9] !== undefined && args[9] !== '""') ? args[9] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnBeamRing = trimmed.match(/^spawnBeamRing(Resist)?\((.*?)\)$/i);
                if (mSpawnBeamRing) {
                    let isRes = !!mSpawnBeamRing[1];
                    let args = splitArgs(mSpawnBeamRing[2]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    block = {
                        type: isRes ? 'spawn_beam_ring_resist' : 'spawn_beam_ring',
                        params: {
                            warningTime: args[0] || '1.0',
                            activeTime: args[1] || '1.5',
                            laserWidth: args[2] || '12',
                            angle: args[3] || 'angle',
                            count: args[4] || '12',
                            offsetX: args[5] || '0',
                            offsetY: args[6] || '0',
                            coordMode: args[7] || 'relative',
                            hitRadius: (args[8] !== undefined && args[8] !== '""') ? args[8] : ''
                        },
                        indent: indent
                    };
                }

                let mBullet = trimmed.match(/^bullet\(([\s\S]*)\)$/i);
                if (mBullet) {
                    let p = parseBulletParams(mBullet[1]);
                    block = {
                        type: 'bullet',
                        params: p,
                        indent: indent
                    };
                }
                let mShape = trimmed.match(/^(?:shape|spawnShape)\(([\s\S]*)\)$/i);
                if (mShape) {
                    let p = parseShapeParams(mShape[1]);
                    block = {
                        type: 'shape',
                        params: p,
                        indent: indent
                    };
                }

                let mSpawn = trimmed.match(/^spawnBullet\((.*?)\)$/i);
                if (mSpawn) {
                    let args = splitArgs(mSpawn[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = false;
                    if (args.length === 5) {
                        let arg3IsNumber = !isNaN(parseFloat(args[3]));
                        let arg2IsRadius = args[2] === '6' || args[2] === '8' || args[2] === '12';
                        if (arg2IsRadius && arg3IsNumber) isLegacy = true;
                    }
                    block = {
                        type: 'spawn_bullet',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                            offsetX: isLegacy ? '0' : (args[4] || '0'),
                            offsetY: isLegacy ? '0' : (args[5] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 7 ? args[6] : '6'),
                            bulletImage: args.length >= 8 ? args[7] : 'none',
                            coordMode: args.length >= 9 ? args[8] : 'relative',
                            hitRadius: (args.length >= 10 && args[9] !== '""') ? args[9] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnResist = trimmed.match(/^spawnBulletResist\((.*?)\)$/i);
                if (mSpawnResist) {
                    let args = splitArgs(mSpawnResist[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = false;
                    if (args.length === 5) {
                        let arg3IsNumber = !isNaN(parseFloat(args[3]));
                        let arg2IsRadius = args[2] === '6' || args[2] === '8' || args[2] === '12';
                        if (arg2IsRadius && arg3IsNumber) isLegacy = true;
                    }
                    block = {
                        type: 'spawn_bullet_resist',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                            offsetX: isLegacy ? '0' : (args[4] || '0'),
                            offsetY: isLegacy ? '0' : (args[5] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 7 ? args[6] : '6'),
                            bulletImage: args.length >= 8 ? args[7] : 'none',
                            coordMode: args.length >= 9 ? args[8] : 'relative',
                            hitRadius: (args.length >= 10 && args[9] !== '""') ? args[9] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnRing = trimmed.match(/^spawnRing\((.*?)\)$/i);
                if (mSpawnRing) {
                    let args = splitArgs(mSpawnRing[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = args.length === 5 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                    block = {
                        type: 'spawn_ring',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? '0' : (args[3] || '0'),
                            count: isLegacy ? (args[4] || '12') : (args[4] || '12'),
                            offsetX: isLegacy ? '0' : (args[5] || '0'),
                            offsetY: isLegacy ? '0' : (args[6] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 8 ? args[7] : '6'),
                            bulletImage: args.length >= 9 ? args[8] : 'none',
                            coordMode: args.length >= 10 ? args[9] : 'relative',
                            hitRadius: (args.length >= 11 && args[10] !== '""') ? args[10] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnRingResist = trimmed.match(/^spawnRingResist\((.*?)\)$/i);
                if (mSpawnRingResist) {
                    let args = splitArgs(mSpawnRingResist[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = args.length === 5 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                    block = {
                        type: 'spawn_ring_resist',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? '0' : (args[3] || '0'),
                            count: isLegacy ? (args[4] || '12') : (args[4] || '12'),
                            offsetX: isLegacy ? '0' : (args[5] || '0'),
                            offsetY: isLegacy ? '0' : (args[6] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 8 ? args[7] : '6'),
                            bulletImage: args.length >= 9 ? args[8] : 'none',
                            coordMode: args.length >= 10 ? args[9] : 'relative',
                            hitRadius: (args.length >= 11 && args[10] !== '""') ? args[10] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnWay = trimmed.match(/^spawnWay\((.*?)\)$/i);
                if (mSpawnWay) {
                    let args = splitArgs(mSpawnWay[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = args.length === 7 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                    block = {
                        type: 'spawn_way',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                            count: isLegacy ? (args[5] || '3') : (args[4] || '3'),
                            spread: isLegacy ? (args[6] || '30') : (args[5] || '30'),
                            offsetX: isLegacy ? '0' : (args[6] || '0'),
                            offsetY: isLegacy ? '0' : (args[7] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 9 ? args[8] : '6'),
                            bulletImage: args.length >= 10 ? args[9] : 'none',
                            coordMode: args.length >= 11 ? args[10] : 'relative',
                            hitRadius: (args.length >= 12 && args[11] !== '""') ? args[11] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnWayResist = trimmed.match(/^spawnWayResist\((.*?)\)$/i);
                if (mSpawnWayResist) {
                    let args = splitArgs(mSpawnWayResist[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    let isLegacy = args.length === 7 && (args[2] === '6' || args[2] === '8' || args[2] === '12');
                    block = {
                        type: 'spawn_way_resist',
                        params: {
                            bulletType: args[0] || 'normal',
                            color: args[1] || '#ff3333',
                            speed: isLegacy ? (args[3] || '200') : (args[2] || '200'),
                            angle: isLegacy ? (args[4] || 'angle') : (args[3] || 'angle'),
                            count: isLegacy ? (args[5] || '3') : (args[4] || '3'),
                            spread: isLegacy ? (args[6] || '30') : (args[5] || '30'),
                            offsetX: isLegacy ? '0' : (args[6] || '0'),
                            offsetY: isLegacy ? '0' : (args[7] || '0'),
                            radius: isLegacy ? args[2] : (args.length >= 9 ? args[8] : '6'),
                            bulletImage: args.length >= 10 ? args[9] : 'none',
                            coordMode: args.length >= 11 ? args[10] : 'relative',
                            hitRadius: (args.length >= 12 && args[11] !== '""') ? args[11] : ''
                        },
                        indent: indent
                    };
                }
                let mSpawnMC = trimmed.match(/^spawnMagicCircle\((.*?)\)$/i);
                if (mSpawnMC) {
                    let args = splitArgs(mSpawnMC[1]).map(s => {
                        let sTrim = s.trim();
                        if ((sTrim.startsWith('"') && sTrim.endsWith('"')) || (sTrim.startsWith("'") && sTrim.endsWith("'"))) {
                            return sTrim.substring(1, sTrim.length - 1);
                        }
                        return sTrim;
                    });
                    block = {
                        type: 'spawn_magic_circle',
                        params: {
                            color: args[0] || '#00ffff',
                            offsetX: args[1] || '0',
                            offsetY: args[2] || '0'
                        },
                        indent: indent
                    };
                }
                
                if (!block) {
                    let mBlendLegacy = trimmed.match(/^blend\s*=\s*(.+)$/i);
                    if (mBlendLegacy) {
                        let rawVal = mBlendLegacy[1].trim().replace(/^['"]|['"]$/g, '').toLowerCase();
                        let mode = (rawVal === 'lighter' || rawVal === 'true' || rawVal === '1') ? 'lighter' : 'source-over';
                        block = { type: 'blend_set', params: { blend: mode }, indent: indent };
                    } else {
                        let mAdditiveLegacy = trimmed.match(/^additive\s*=\s*(.+)$/i);
                        if (mAdditiveLegacy) {
                            let rawVal = mAdditiveLegacy[1].trim().replace(/^['"]|['"]$/g, '').toLowerCase();
                            let mode = (rawVal === 'true' || rawVal === '1' || rawVal === 'lighter') ? 'lighter' : 'source-over';
                            block = { type: 'blend_set', params: { blend: mode }, indent: indent };
                        } else {
                            let mSharedChange = trimmed.match(/^(?:shared|global)\s+([^\s+\-*/=(),;{}]+)\s*([+\-])=\s*(.+)$/i);
                            if (mSharedChange) {
                                let sName = mSharedChange[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                block = {
                                    type: 'change_var',
                                    params: { name: 'shared.' + sName, op: mSharedChange[2], value: mSharedChange[3].trim() },
                                    indent: indent
                                };
                            } else {
                                let mSharedConst = trimmed.match(/^(?:(?:shared|global)\s+const|const\s+(?:shared|global))\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                if (mSharedConst) {
                                    let sName = mSharedConst[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                    block = { type: 'shared_var', params: { name: sName, value: mSharedConst[2].trim(), isConst: true }, indent: indent };
                                } else {
                                    let mShared = trimmed.match(/^(?:shared|global)\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                    if (mShared) {
                                        let sName = mShared[1].trim().replace(/^(?:(?:shared|global)\.|\$)/, '');
                                        block = { type: 'shared_var', params: { name: sName, value: mShared[2].trim() }, indent: indent };
                                    } else {
                                        let mChange = trimmed.match(/^([^\s+\-*/=(),;{}]+)\s*([+\-])=\s*(.+)$/);
                                        if (mChange) {
                                            block = {
                                                type: 'change_var',
                                                params: { name: mChange[1].trim(), op: mChange[2], value: mChange[3].trim() },
                                                indent: indent
                                            };
                                        } else {
                                            let mConst = trimmed.match(/^(const|let|var)\s+([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/i);
                                            if (mConst) { block = { type: 'const_var', params: { name: mConst[2].trim(), value: mConst[3].trim() }, indent: indent }; }
                                            else {
                                                block = parseUserFuncCallLine(trimmed, indent, true);
                                                if (!block) { let mSet = trimmed.match(/^([^\s+\-*/=(),;{}]+)\s*=\s*(.+)$/); if (mSet) { block = { type: 'set_var', params: { name: mSet[1].trim(), value: mSet[2].trim() }, indent: indent }; } }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                }
                if (!block) block = parseUserFuncCallLine(trimmed, indent, false);
                
                if (block) {
                    blocks.push(block);
                } else {
                    console.error(`[DANMAKU PARSE ERROR] 行: "${line.trim()}" - 独自の弾幕構文として解釈できませんでした。スペルミス、引数の括弧の有無、代入式の形式などを確認してください。`);
                    blocks.push({
                        type: 'unknown',
                        params: { code: trimmed },
                        indent: indent
                    });
                }
            });
            
            let mergedBlocks = [];
            for (let i = 0; i < blocks.length; i++) {
                let curr = blocks[i];
                let next = blocks[i + 1];
                let third = blocks[i + 2];
                if (curr.type === 'set_var' && curr.params.name === 'warningTime' &&
                    next && next.type === 'set_var' && next.params.name === 'activeTime' &&
                    curr.indent === next.indent) {
                    
                    mergedBlocks.push({
                        type: 'set_laser',
                        params: {
                            warningTime: curr.params.value,
                            activeTime: next.params.value,
                            laserWidth: (third && third.type === 'set_var' && third.params.name === 'laserWidth' && third.indent === curr.indent) ? third.params.value : '12'
                        },
                        indent: curr.indent
                    });
                    if (third && third.type === 'set_var' && third.params.name === 'laserWidth' && third.indent === curr.indent) {
                        i += 2;
                    } else {
                        i++; // activeTime block is merged
                    }
                } else if (curr.type === 'set_var' && curr.params.name === 'warningTime') {
                    mergedBlocks.push({
                        type: 'set_laser',
                        params: {
                            warningTime: curr.params.value,
                            activeTime: '1.5',
                            laserWidth: '12'
                        },
                        indent: curr.indent
                    });
                } else if (curr.type === 'set_var' && curr.params.name === 'activeTime') {
                    mergedBlocks.push({
                        type: 'set_laser',
                        params: {
                            warningTime: '1.0',
                            activeTime: curr.params.value,
                            laserWidth: '12'
                        },
                        indent: curr.indent
                    });
                } else {
                    mergedBlocks.push(curr);
                }
            }
            blocks = mergedBlocks;

            for (let i = 0; i < blocks.length; i++) {
                if (i === 0) blocks[i].indent = 0;
                else blocks[i].indent = Math.min(blocks[i].indent || 0, blocks[i - 1].indent + 1);
            }
            
            return blocks;
        }

        // スマホ操作の自動初期化
        initTouchControls();
        initZoomControls();

        // -------------------------------------------------------------
        // 共有弾幕（作った弾幕一覧）S1 / S2 / S3 表示・プレイ機能
        // -------------------------------------------------------------
        let currentSharedDanmakuName = null;
        let currentSharedDanmakuSeason = 1;
        window.currentSharedDanmakuSeason = currentSharedDanmakuSeason;

        function normalizeSharedSeason(season) {
            const s = Number(season);
            return (s === 2 || s === 3) ? s : 1;
        }

        function getSharedDanmakuListBySeason(season) {
            const s = normalizeSharedSeason(season);
            if (s === 3) return window.sharedDanmakuListS3 || [];
            if (s === 2) return window.sharedDanmakuListS2 || [];
            return window.sharedDanmakuList || [];
        }

        function getSharedDanmakuStorageKeys(season) {
            const s = normalizeSharedSeason(season);
            if (s === 3) {
                return {
                    cleared: 'touhou_kyoukaisen_cleared_s3',
                    nomiss: 'touhou_kyoukaisen_nomiss_s3',
                    nobomb: 'touhou_kyoukaisen_nobomb_s3',
                    nn: 'touhou_kyoukaisen_nn_s3',
                    minmiss: 'touhou_kyoukaisen_minmiss_s3',
                    score: 'touhou_kyoukaisen_highscore_s3'
                };
            }
            if (s === 2) {
                return {
                    cleared: 'touhou_kyoukaisen_cleared_s2',
                    nomiss: 'touhou_kyoukaisen_nomiss_s2',
                    nobomb: 'touhou_kyoukaisen_nobomb_s2',
                    nn: 'touhou_kyoukaisen_nn_s2',
                    minmiss: 'touhou_kyoukaisen_minmiss_s2',
                    score: 'touhou_kyoukaisen_highscore_s2'
                };
            }
            return {
                cleared: 'touhou_kyoukaisen_cleared_shared',
                nomiss: 'touhou_kyoukaisen_nomiss_shared',
                nobomb: 'touhou_kyoukaisen_nobomb_shared',
                nn: 'touhou_kyoukaisen_nn_shared',
                minmiss: 'touhou_kyoukaisen_minmiss_shared',
                score: 'touhou_kyoukaisen_highscore_shared'
            };
        }

        function showSharedDanmakuSeasonSelect() {
            showScreen('screen-shared-danmaku-season-select');
        }
        window.showSharedDanmakuSeasonSelect = showSharedDanmakuSeasonSelect;

        function openSharedDanmakuSeason(season) {
            currentSharedDanmakuSeason = normalizeSharedSeason(season);
            window.currentSharedDanmakuSeason = currentSharedDanmakuSeason;
            sharedDanmakuPage = 0;
            showScreen('screen-shared-danmaku');
            renderSharedDanmakuList();
        }
        window.openSharedDanmakuSeason = openSharedDanmakuSeason;

        function getSharedDanmakuMinMiss(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const key = getSharedDanmakuStorageKeys(season).minmiss;
            try {
                const saved = localStorage.getItem(key);
                if (saved) {
                    const minMissDict = JSON.parse(saved);
                    return minMissDict[name];
                }
            } catch(e) {}
            return undefined;
        }

        function getSharedDanmakuHighScore(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const key = getSharedDanmakuStorageKeys(season).score;
            try {
                const saved = localStorage.getItem(key);
                if (saved) {
                    const dict = JSON.parse(saved);
                    return dict[name];
                }
            } catch(e) {}
            return undefined;
        }

        function saveClearedSharedDanmaku(name, isNoMiss, isNoBomb, missCount, isInfMisses, finalScore, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const keys = getSharedDanmakuStorageKeys(season);
            const clearedKey = keys.cleared;
            const nomissKey = keys.nomiss;
            const nobombKey = keys.nobomb;
            const nnKey = keys.nn;
            const minmissKey = keys.minmiss;
            const scoreKey = keys.score;

            // 1. クリア記録
            let clearedList = [];
            try {
                const saved = localStorage.getItem(clearedKey);
                if (saved) clearedList = JSON.parse(saved);
            } catch(e) {}
            if (!clearedList.includes(name)) {
                clearedList.push(name);
                try { localStorage.setItem(clearedKey, JSON.stringify(clearedList)); } catch(e) {}
            }

            // 2. 最小ミス数記録
            let minMissDict = {};
            try {
                const savedMinMiss = localStorage.getItem(minmissKey);
                if (savedMinMiss) minMissDict = JSON.parse(savedMinMiss);
            } catch(e) {}
            if (typeof missCount === 'number') {
                if (!(name in minMissDict) || missCount < minMissDict[name]) {
                    minMissDict[name] = missCount;
                    try { localStorage.setItem(minmissKey, JSON.stringify(minMissDict)); } catch(e) {}
                }
            }

            // 3. 一プレイでノーミス＆ノーボム達成（NN / ノーノー融合）
            if (isNoMiss && isNoBomb) {
                let nnList = [];
                try {
                    const savedNN = localStorage.getItem(nnKey);
                    if (savedNN) nnList = JSON.parse(savedNN);
                } catch(e) {}
                if (!nnList.includes(name)) {
                    nnList.push(name);
                    try { localStorage.setItem(nnKey, JSON.stringify(nnList)); } catch(e) {}
                }
            }

            // 4. ノーミス記録
            if (isNoMiss) {
                let noMissList = [];
                try {
                    const savedNoMiss = localStorage.getItem(nomissKey);
                    if (savedNoMiss) noMissList = JSON.parse(savedNoMiss);
                } catch(e) {}
                if (!noMissList.includes(name)) {
                    noMissList.push(name);
                    try { localStorage.setItem(nomissKey, JSON.stringify(noMissList)); } catch(e) {}
                }
            }

            // 5. ノーボム記録
            if (isNoBomb) {
                let noBombList = [];
                try {
                    const savedNoBomb = localStorage.getItem(nobombKey);
                    if (savedNoBomb) noBombList = JSON.parse(savedNoBomb);
                } catch(e) {}
                if (!noBombList.includes(name)) {
                    noBombList.push(name);
                    try { localStorage.setItem(nobombKey, JSON.stringify(noBombList)); } catch(e) {}
                }
            }

            // 6. ハイスコア記録
            if (typeof finalScore === 'number' && finalScore > 0) {
                let scoreDict = {};
                try {
                    const savedScore = localStorage.getItem(scoreKey);
                    if (savedScore) scoreDict = JSON.parse(savedScore);
                } catch(e) {}
                if (!(name in scoreDict) || finalScore > scoreDict[name]) {
                    scoreDict[name] = finalScore;
                    try { localStorage.setItem(scoreKey, JSON.stringify(scoreDict)); } catch(e) {}
                }
            }
        }

        function isSharedDanmakuCleared(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const clearedKey = getSharedDanmakuStorageKeys(season).cleared;
            try {
                const saved = localStorage.getItem(clearedKey);
                if (saved) {
                    const clearedList = JSON.parse(saved);
                    return clearedList.includes(name);
                }
            } catch(e) {}
            return false;
        }

        function isSharedDanmakuNN(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const nnKey = getSharedDanmakuStorageKeys(season).nn;
            try {
                const saved = localStorage.getItem(nnKey);
                if (saved) {
                    const list = JSON.parse(saved);
                    return list.includes(name);
                }
            } catch(e) {}
            return false;
        }

        function isSharedDanmakuNoBomb(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const nobombKey = getSharedDanmakuStorageKeys(season).nobomb;
            try {
                const saved = localStorage.getItem(nobombKey);
                if (saved) {
                    const list = JSON.parse(saved);
                    return list.includes(name);
                }
            } catch(e) {}
            return false;
        }

        function isSharedDanmakuNoMiss(name, season) {
            season = season || currentSharedDanmakuSeason || 1;
            const nomissKey = getSharedDanmakuStorageKeys(season).nomiss;
            try {
                const saved = localStorage.getItem(nomissKey);
                if (saved) {
                    const noMissList = JSON.parse(saved);
                    return noMissList.includes(name);
                }
            } catch(e) {}
            return false;
        }

        function showSharedDanmakuScreen() {
            openSharedDanmakuSeason(currentSharedDanmakuSeason || 1);
        }

        let sharedDanmakuPage = 0;
        const SHARED_PAGE_SIZE = 8;

        function changeSharedDanmakuPage(delta) {
            const list = getSharedDanmakuListBySeason(currentSharedDanmakuSeason);
            const total = list.length;
            const maxPage = Math.max(0, Math.ceil(total / SHARED_PAGE_SIZE) - 1);
            sharedDanmakuPage = Math.max(0, Math.min(maxPage, sharedDanmakuPage + delta));
            renderSharedDanmakuList();
        }
        window.changeSharedDanmakuPage = changeSharedDanmakuPage;

        function renderSharedDanmakuList() {
            const container = document.getElementById('shared-danmaku-list-container');
            if (!container) return;
            container.innerHTML = '';

            const season = normalizeSharedSeason(currentSharedDanmakuSeason);
            const isS2 = season === 2;
            const isS3 = season === 3;
            const list = getSharedDanmakuListBySeason(season);

            // ヘッダータイトルの更新
            const titleEl = document.getElementById('shared-danmaku-title');
            if (titleEl) {
                if (isS3) {
                    titleEl.textContent = '作った弾幕 - シーズン3';
                    titleEl.style.color = '#44ffaa';
                    titleEl.style.textShadow = '0 0 8px rgba(68, 255, 170, 0.8)';
                } else if (isS2) {
                    titleEl.textContent = '作った弾幕 - シーズン2';
                    titleEl.style.color = '#00ccff';
                    titleEl.style.textShadow = '0 0 8px rgba(0, 204, 255, 0.8)';
                } else {
                    titleEl.textContent = '作った弾幕 - シーズン1';
                    titleEl.style.color = '#d800ff';
                    titleEl.style.textShadow = '0 0 8px rgba(216, 0, 255, 0.8)';
                }
            }

            // タブのアクティブスタイル更新
            const applyTabStyle = (el, active, bg, border, shadow) => {
                if (!el) return;
                if (active) {
                    el.style.background = bg;
                    el.style.borderColor = border;
                    el.style.color = '#fff';
                    el.style.boxShadow = shadow;
                } else {
                    el.style.background = '#1a1a24';
                    el.style.borderColor = '#444';
                    el.style.color = '#888';
                    el.style.boxShadow = 'none';
                }
            };
            applyTabStyle(document.getElementById('tab-season-1'), season === 1, 'linear-gradient(135deg, #3c0055 0%, #1a0022 100%)', '#d800ff', '0 0 8px rgba(216, 0, 255, 0.6)');
            applyTabStyle(document.getElementById('tab-season-2'), season === 2, 'linear-gradient(135deg, #004466 0%, #001a2b 100%)', '#00ccff', '0 0 8px rgba(0, 204, 255, 0.6)');
            applyTabStyle(document.getElementById('tab-season-3'), season === 3, 'linear-gradient(135deg, #0a4d3c 0%, #041f18 100%)', '#44ffaa', '0 0 8px rgba(68, 255, 170, 0.6)');

            if (list.length === 0) {
                const targetFile = isS3 ? 'js/danmaku3.js' : (isS2 ? 'js/danmaku2.js' : 'js/danmaku.js');
                container.innerHTML = `<div style="color:#888; font-size:12px; text-align:center; padding:50px 0; border:1.5px dashed rgba(255,255,255,0.1); border-radius:8px;">作った弾幕がありません。「${targetFile}」にデータを追加してください。</div>`;
                const pageInfo = document.getElementById('shared-page-info');
                if (pageInfo) pageInfo.textContent = '1 / 1';
                return;
            }

            const total = list.length;
            const totalPages = Math.ceil(total / SHARED_PAGE_SIZE);
            sharedDanmakuPage = Math.max(0, Math.min(totalPages - 1, sharedDanmakuPage));
            const start = sharedDanmakuPage * SHARED_PAGE_SIZE;
            const pageItems = list.slice(start, start + SHARED_PAGE_SIZE);

            // ページ情報更新
            const pageInfo = document.getElementById('shared-page-info');
            if (pageInfo) pageInfo.textContent = `${sharedDanmakuPage + 1} / ${totalPages}`;
            const prevBtn = document.getElementById('shared-page-prev');
            const nextBtn = document.getElementById('shared-page-next');
            if (prevBtn) prevBtn.disabled = sharedDanmakuPage === 0;
            if (nextBtn) nextBtn.disabled = sharedDanmakuPage >= totalPages - 1;

            pageItems.forEach((card, pageIdx) => {
                const idx = start + pageIdx; // 元のリスト上のインデックス
                const isCleared = isSharedDanmakuCleared(card.name, currentSharedDanmakuSeason);
                const isNoMiss = isSharedDanmakuNoMiss(card.name, currentSharedDanmakuSeason);
                const minMissCount = getSharedDanmakuMinMiss(card.name, currentSharedDanmakuSeason);
                const highScore = getSharedDanmakuHighScore(card.name, currentSharedDanmakuSeason);
                
                // 配色出し分け
                const borderNormal = isCleared ? (isS3 ? 'rgba(68,255,170,0.4)' : (isS2 ? 'rgba(0,180,255,0.35)' : 'rgba(0,120,255,0.3)')) : (isS3 ? 'rgba(40,180,120,0.28)' : (isS2 ? 'rgba(0,100,160,0.25)' : 'rgba(216,0,255,0.25)'));
                const borderHover = isCleared ? (isS3 ? 'rgba(68,255,170,0.75)' : (isS2 ? 'rgba(0,200,255,0.7)' : 'rgba(0,140,255,0.7)')) : (isS3 ? 'rgba(68,255,170,0.6)' : (isS2 ? 'rgba(0,160,255,0.6)' : 'rgba(216,0,255,0.6)'));
                const titleColor = isCleared ? (isS3 ? '#ccffea' : '#ccffff') : (isS3 ? '#b8ffdc' : '#ffccff');
                const titleShadow = isCleared ? (isS3 ? 'rgba(68,255,170,0.45)' : 'rgba(0,120,255,0.4)') : (isS3 ? 'rgba(68,255,170,0.35)' : 'rgba(216,0,255,0.4)');
                const btnBg = isCleared ? (isS3 ? 'linear-gradient(135deg, #0b4a3a 0%, #041d16 100%)' : (isS2 ? 'linear-gradient(135deg, #003355 0%, #001122 100%)' : 'linear-gradient(135deg, #002255 0%, #000c22 100%)')) : (isS3 ? 'linear-gradient(135deg, #0a5540 0%, #042219 100%)' : (isS2 ? 'linear-gradient(135deg, #004466 0%, #001a2b 100%)' : 'linear-gradient(135deg, #3c0055 0%, #1a0022 100%)'));
                const btnBorder = isCleared ? (isS3 ? '#44ffaa' : (isS2 ? '#00ccff' : '#0088ff')) : (isS3 ? '#22cc88' : (isS2 ? '#00aacc' : '#d800ff'));
                const btnShadow = isCleared ? (isS3 ? 'rgba(68,255,170,0.6)' : (isS2 ? 'rgba(0,204,255,0.6)' : 'rgba(0,136,255,0.6)')) : (isS3 ? 'rgba(34,204,136,0.5)' : (isS2 ? 'rgba(0,170,204,0.5)' : 'rgba(216,0,255,0.5)'));

                const cardDiv = document.createElement('div');
                cardDiv.className = 'shared-danmaku-card';
                cardDiv.style.border = `1px solid ${borderNormal}`;
                cardDiv.onmouseover = () => { cardDiv.style.borderColor = borderHover; };
                cardDiv.onmouseout = () => { cardDiv.style.borderColor = borderNormal; };
                
                // 難易度バッジ
                const diff = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(card.difficulty) : (card.difficulty || 'NORMAL');
                const badge = document.createElement('div');
                badge.className = `difficulty-badge difficulty-${diff.toLowerCase()}`;
                badge.textContent = diff.charAt(0).toUpperCase();
                badge.style.flexShrink = '0';
                
                // 情報コンテナ
                const infoDiv = document.createElement('div');
                infoDiv.className = 'shared-danmaku-card-info';
                
                // 1行目: [タイトル] [秒数] [Score] [★NoMiss] または [★CLEARED][Miss: 〇]
                const headerLine = document.createElement('div');
                headerLine.className = 'shared-danmaku-header-line';

                // タイトルテキスト
                const titleSpan = document.createElement('span');
                titleSpan.className = 'shared-danmaku-title-text';
                titleSpan.style.color = titleColor;
                titleSpan.style.textShadow = `0 0 5px ${titleShadow}`;
                titleSpan.textContent = card.name;
                headerLine.appendChild(titleSpan);

                // 秒数バッジ
                const timeSpan = document.createElement('span');
                timeSpan.className = 'shared-danmaku-badge';
                timeSpan.style.cssText = 'color: #00ffcc; background: rgba(0,255,200,0.15); border: 1px solid rgba(0,255,200,0.3);';
                timeSpan.textContent = `${card.duration || 15}秒`;
                headerLine.appendChild(timeSpan);

                // スコアバッジ（S2または記録がある場合）
                if (typeof highScore === 'number' && highScore > 0) {
                    const scoreSpan = document.createElement('span');
                    scoreSpan.className = 'shared-danmaku-badge';
                    scoreSpan.style.cssText = 'color: #ffdd44; background: rgba(255,221,68,0.15); border: 1px solid rgba(255,221,68,0.35);';
                    scoreSpan.textContent = `Score: ${highScore.toLocaleString()}`;
                    headerLine.appendChild(scoreSpan);
                }

                // クリア・ノーミス・ノーボム・ノーノー（NN）バッジ出し分け
                if (isCleared) {
                    const isNN = isSharedDanmakuNN(card.name, currentSharedDanmakuSeason);
                    if (isNN) {
                        // 一プレイでノーミス＆ノーボム達成時は融合して [★NN] を表示
                        const nnBadge = document.createElement('span');
                        nnBadge.className = 'shared-danmaku-badge';
                        nnBadge.style.cssText = 'color: #ffffff; background: linear-gradient(135deg, #ff007f 0%, #7928ca 50%, #0070f3 100%); border: 1px solid #ffd700; box-shadow: 0 0 8px rgba(255, 0, 128, 0.6); text-shadow: 0 0 4px #fff; font-weight: bold;';
                        nnBadge.textContent = '★NN';
                        headerLine.appendChild(nnBadge);
                    } else {
                        const isNoMiss = isSharedDanmakuNoMiss(card.name, currentSharedDanmakuSeason);
                        const isNoBomb = isSharedDanmakuNoBomb(card.name, currentSharedDanmakuSeason);

                        if (isNoMiss) {
                            const noMissBadge = document.createElement('span');
                            noMissBadge.className = 'shared-danmaku-badge';
                            noMissBadge.style.cssText = 'color: #ffbb00; background: rgba(255,187,0,0.18); border: 1px solid rgba(255,187,0,0.5);';
                            noMissBadge.textContent = '★NoMiss';
                            headerLine.appendChild(noMissBadge);
                        }

                        if (isNoBomb) {
                            const noBombBadge = document.createElement('span');
                            noBombBadge.className = 'shared-danmaku-badge';
                            noBombBadge.style.cssText = 'color: #00e5ff; background: rgba(0,229,255,0.18); border: 1px solid rgba(0,229,255,0.5);';
                            noBombBadge.textContent = '★NoBomb';
                            headerLine.appendChild(noBombBadge);
                        }

                        if (!isNoMiss && !isNoBomb) {
                            const clearBadge = document.createElement('span');
                            clearBadge.className = 'shared-danmaku-badge';
                            clearBadge.style.cssText = 'color: #00ff66; background: rgba(0,255,100,0.15); border: 1px solid rgba(0,255,100,0.3);';
                            clearBadge.textContent = '★CLEARED';
                            headerLine.appendChild(clearBadge);
                        }

                        if (!isNoMiss && typeof minMissCount === 'number') {
                            const minMissBadge = document.createElement('span');
                            minMissBadge.className = 'shared-danmaku-badge';
                            minMissBadge.style.cssText = 'color: #33ff99; background: rgba(51,255,153,0.15); border: 1px solid rgba(51,255,153,0.3);';
                            minMissBadge.textContent = `Miss: ${minMissCount}`;
                            headerLine.appendChild(minMissBadge);
                        }
                    }
                }

                // 2行目: 説明文
                const descP = document.createElement('p');
                descP.className = 'shared-danmaku-desc';
                descP.textContent = card.desc || '説明はありません。';
                
                infoDiv.appendChild(headerLine);
                infoDiv.appendChild(descP);
                
                // プレイボタン
                const playBtn = document.createElement('button');
                playBtn.className = 'menu-btn shared-danmaku-play-btn';
                playBtn.style.background = btnBg;
                playBtn.style.borderColor = btnBorder;
                playBtn.style.textShadow = `0 0 6px ${btnShadow}`;
                playBtn.textContent = 'プレイ';
                playBtn.onclick = () => playSharedDanmaku(idx, currentSharedDanmakuSeason);
                
                cardDiv.appendChild(badge);
                cardDiv.appendChild(infoDiv);
                cardDiv.appendChild(playBtn);
                container.appendChild(cardDiv);
            });
        }

        function playSharedDanmaku(idx, season) {
            season = normalizeSharedSeason(season || currentSharedDanmakuSeason || 1);
            window.currentDanmakuSeason = season;
            const list = getSharedDanmakuListBySeason(season);
            const sharedCard = list[idx];
            if (!sharedCard) return;
            currentSharedDanmakuName = sharedCard.name;

            const parseScriptVal = (val) => {
                if (typeof val === 'string') return codeToBlocks(val);
                if (Array.isArray(val)) return val;
                return [];
            };

            let emitterScript = parseScriptVal(sharedCard.emitterScript);
            let bulletScript = parseScriptVal(sharedCard.bulletScript);
            let magicCircleScript = parseScriptVal(sharedCard.magicCircleScript);
            let emitterScript2 = parseScriptVal(sharedCard.emitterScript2);
            let bulletScript2 = parseScriptVal(sharedCard.bulletScript2);
            let magicCircleScript2 = parseScriptVal(sharedCard.magicCircleScript2);

            let cardDuration = parseFloat(sharedCard.duration) || 15;
            let xOffset = Number(sharedCard.x_offset) || 0;
            let yOffset = Number(sharedCard.y_offset) || 0;
            let xOffset2 = Number(sharedCard.x_offset2) || 0;
            let yOffset2 = Number(sharedCard.y_offset2) || 0;
            let despawnTime = parseFloat(sharedCard.despawnTime) || 1.5;

            let cardDiffVal = sharedCard.difficulty || 'NORMAL';
            let formattedDiff = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(cardDiffVal) : cardDiffVal.toUpperCase();

            let isS2Plus = season >= 2;
            let isS3 = season === 3;
            let defaultHp = isS2Plus ? 2000 : 0;
            let cardHp = (sharedCard.hp !== undefined && sharedCard.hp !== null) ? parseInt(sharedCard.hp, 10) : defaultHp;
            if (isNaN(cardHp)) cardHp = defaultHp;

            let isDouble = (sharedCard.bossMode === 'double');
            let cardHp2 = (sharedCard.hp2 !== undefined && sharedCard.hp2 !== null) ? parseInt(sharedCard.hp2, 10) : (cardHp > 0 ? cardHp : 1000);
            if (isNaN(cardHp2)) cardHp2 = 1000;

            let cardId = sharedCard.id || (isS3 ? ('danmaku_s3_' + idx) : (season === 2 ? ('danmaku_s2_' + idx) : ('danmaku_' + idx)));

            let tempCustomCard = {
                id: cardId,
                name: (sharedCard.name || '共有弾幕').replace(/^【A】/, ''),
                duration: cardDuration,
                hp: cardHp,
                bg: sharedCard.bg || 'none',
                bossMode: isDouble ? 'double' : 'single',
                hp2: cardHp2,
                x_offset2: xOffset2,
                y_offset2: yOffset2,
                season: season,
                x_offset: xOffset,
                y_offset: yOffset,
                despawnTime: despawnTime,
                maxMisses: (() => {
                    if (sharedCard.maxMisses === undefined || sharedCard.maxMisses === null) return 2;
                    if (typeof sharedCard.maxMisses === 'number') return sharedCard.maxMisses;
                    let val = String(sharedCard.maxMisses).trim().toLowerCase();
                    if (val === 'inf' || val === 'infinity') return Infinity;
                    let parsed = parseInt(val, 10);
                    return isNaN(parsed) ? 2 : parsed;
                })(),
                difficulty: formattedDiff,
                pattern: isS3 ? ('custom_test_shared_s3_' + idx) : (season === 2 ? ('custom_test_shared_s2_' + idx) : ('custom_test_shared_' + idx)),
                interval: 0.1,
                rawCost: 0,
                cost: 0,
                desc: sharedCard.desc || '共有弾幕',
                isCustom: true,
                emitterScript: emitterScript,
                bulletScript: bulletScript,
                magicCircleScript: magicCircleScript,
                emitterScript2: emitterScript2,
                bulletScript2: bulletScript2,
                magicCircleScript2: magicCircleScript2
            };

            window.cpuDifficulty = formattedDiff;
            window.currentDifficulty = formattedDiff;

            // defaultCards.active に登録して上書き
            let testCardIdx = defaultCards.active.findIndex(c => c.id === tempCustomCard.id);
            if (testCardIdx !== -1) {
                defaultCards.active[testCardIdx] = tempCustomCard;
            } else {
                defaultCards.active.push(tempCustomCard);
            }

            isCustomCardTesting = true;
            window.isDoubleBossMode = isDouble;
            window.isBossMode = (cardHp > 0) || (isDouble && cardHp2 > 0);
            window.isS2Danmaku = isS2Plus;
            if (typeof checkBulletTouchRequirement === 'function') {
                checkBulletTouchRequirement();
            }
            currentTestPlaySource = 'shared';
            window.currentCardSecond = 0;
            window.currentCardFrame = 0;
            if (typeof window.resetCardSharedVars === 'function') window.resetCardSharedVars();
            window.spellMissCount = 0;
            window.spellBombCount = 0;
            window.spellMaxBonus = 10000000;
            window.spellCurrentBonus = window.spellMaxBonus;
            window.spellBonusFailed = false;
            window.spellClearResult = null;
            window.spellTransitionTimer = 0;
            window.lastTimeoutSecond = 11;
            window.spellDeclarationTimer = 2.8;
            window.totalScore = 0; // スコア初期化
            if (window.soundManager) {
                window.soundManager.stopPreviousCancelableSound();
                if (window.soundManager.ctx && window.soundManager.ctx.state === 'suspended') {
                    window.soundManager.ctx.resume();
                }
            }
            if (window.isBossMode && window.playSound) window.playSound('se_cat00');
            player.respawnTimer = 0;
            window.playerMissCount = 0;
            window.playerMaxMisses = tempCustomCard.maxMisses;
            window.playerInvincibleTimer = 0;
            window.miniExplosionEffect = null;
            window.miniExplosionShockwave = null;

            setCardMakerScreenActive(false);
            document.getElementById('titleScreen').style.display = 'none';
            isGameRunning = true;

            // モバイルボムボタンの表示切り替え（ボス戦/S2モード時のみ表示）
            const bombBtn = document.getElementById('mobile-bomb-button');
            if (bombBtn) {
                if (window.isBossMode && window.mobileBombSetting !== 'double_tap') {
                    bombBtn.classList.remove('hidden');
                } else {
                    bombBtn.classList.add('hidden');
                }
            }

            // キー入力状態のリセット
            for (let k in keyboardState) keyboardState[k] = false;

            bullets.length = 0;
            magicCircles.length = 0;
            activeReigekis.length = 0;
            reigekiCutinTimer = 0;
            prevBombInput = false;
            activeEffects.length = 0;

            if (window.resetPlayerShipCombatState) window.resetPlayerShipCombatState();
            player.x = PLAY_WIDTH / 2;
            player.y = canvas.height * 0.8;
            player.targetX = player.x;
            player.targetY = player.y;
            player.prevX = player.x;
            player.prevY = player.y;
            player.respawnDelay = 0;
            player.respawnTimer = 0;
            player.respawnStartY = 0;
            player.respawnTargetY = 0;
            player.isInvincible = false;
            player.invincibleTimer = 0;
            player.hp = 1000;
            player.maxHp = 1000;
            player.pendingDamage = 0;
            player.pendingHeal = 0;
            player.deathbombTimer = 0;
            player.deathbombWindowFrames = 20;
            player.bombLockTimer = 0;
            player.grazeCount = 0;
            player.bombs = window.isBossMode ? 2 : 0;
            player.maxBombs = window.isBossMode ? 2 : 0;
            player.passives = [];
            player.recentHits = [];

            activeCards = [ tempCustomCard ];
            if (typeof resetCustomOwnerPositionLocks === 'function') resetCustomOwnerPositionLocks();
            const _shHome1 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
            cpu.x = _shHome1.x;
            cpu.y = _shHome1.y;
            cpu.targetX = cpu.x;
            cpu.targetY = cpu.y;
            cpu.prevX = cpu.x;
            cpu.prevY = cpu.y;
            cpu.hp = cardHp > 0 ? cardHp : 1000;
            cpu.maxHp = cardHp > 0 ? cardHp : 1000;
            cpu.defeated = false;
            cpu.pendingDamage = 0;
            cpu.pendingHeal = 0;
            cpu.grazeCount = 0;
            cpu.bombs = 0;
            cpu.maxBombs = 0;
            cpu.passives = [];
            cpu.recentHits = [];

            if (typeof cpu2 !== 'undefined' && cpu2) {
                if (isDouble) {
                    const _shHome2 = (typeof getHomePositionForOwner === 'function') ? getHomePositionForOwner('CPU2') : { x: PLAY_WIDTH / 2, y: canvas.height * 0.2 };
                    cpu2.active = true;
                    cpu2.defeated = false;
                    cpu2.x = _shHome2.x;
                    cpu2.y = _shHome2.y;
                    cpu2.targetX = cpu2.x;
                    cpu2.targetY = cpu2.y;
                    cpu2.prevX = cpu2.x;
                    cpu2.prevY = cpu2.y;
                    cpu2.hp = cardHp2 > 0 ? cardHp2 : 1000;
                    cpu2.maxHp = cardHp2 > 0 ? cardHp2 : 1000;
                    cpu2.pendingDamage = 0;
                    cpu2.pendingHeal = 0;
                    cpu2.grazeCount = 0;
                    cpu2.bombs = 0;
                    cpu2.maxBombs = 0;
                    cpu2.passives = [];
                    cpu2.recentHits = [];
                } else {
                    cpu2.active = false;
                    cpu2.defeated = false;
                    cpu2.hp = 0;
                }
            }

            gameState = 'BATTLE';
            battlePhase = 'ACTION';
            turnOwner = 'CPU';
            turnCount = 1;

            activeCards[0].emitterState = initEmitterState(tempCustomCard.emitterScript, cpu, player, 0, 0, tempCustomCard.id);
            activeCards[0].emitterState.bulletScript = tempCustomCard.bulletScript || [];
            activeCards[0].emitterState.magicCircleScript = tempCustomCard.magicCircleScript || [];
            if (isDouble && typeof cpu2 !== 'undefined' && cpu2 && cpu2.active) {
                activeCards[0].emitterState2 = initEmitterState(tempCustomCard.emitterScript2 || [], cpu2, player, 0, 0, tempCustomCard.id + '_boss2');
                activeCards[0].emitterState2.bulletScript = tempCustomCard.bulletScript2 || [];
                activeCards[0].emitterState2.magicCircleScript = tempCustomCard.magicCircleScript2 || [];
            } else {
                activeCards[0].emitterState2 = null;
            }
            actionTimer = tempCustomCard.duration;
            customCardTestEmitterDone = false;
            customCardDeathEffect = null;
            normalShotTimer = 0;

            lastTime = performance.now();
            timeAccumulator = 0;
            startGameLoop();
        }

        // ==========================================
        // ボスモード（ボスに挑戦！）管理システム
        // ==========================================
        let currentBoss = null;
        let currentBossIndex = 0;
        let currentBossSpellIndex = 0;

        function showBossListScreen() {
            showScreen('screen-boss-list');
            renderBossList();
        }
        window.showBossListScreen = showBossListScreen;

        function isDeveloperEnvironment() {
            if (typeof window === 'undefined') return false;
            try {
                // 1. ローカル開発環境 (localhost, 127.0.0.1, file://)
                if (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:') {
                    return true;
                }
                // 2. URLパラメータ (?dev=1, ?debug=1)
                if (location.search.includes('dev=1') || location.search.includes('debug=1')) {
                    return true;
                }
            } catch (e) {}
            return false;
        }
        window.isDeveloperEnvironment = isDeveloperEnvironment;

        function renderBossList() {
            const container = document.getElementById('boss-list-container');
            if (!container) return;
            container.innerHTML = '';

            if (typeof bossList === 'undefined' || bossList.length === 0) {
                container.innerHTML = '<div style="color:#888; font-size:12px; text-align:center; padding:50px 0; border:1.5px dashed rgba(255,255,255,0.1); border-radius:8px;">登録されているボスがいません。「js/bossdanmakudata.js」にデータを追加してください。</div>';
                return;
            }

            const isDev = isDeveloperEnvironment();

            // 開発者以外には devOnly: true のボスを非表示
            const availableBosses = bossList
                .map((boss, originalIndex) => ({ boss, originalIndex }))
                .filter(({ boss }) => !boss.devOnly || isDev);

            if (availableBosses.length === 0) {
                container.innerHTML = '<div style="color:#888; font-size:12px; text-align:center; padding:50px 0; border:1.5px dashed rgba(255,255,255,0.1); border-radius:8px;">現在挑戦可能なボスはいません。</div>';
                return;
            }

            availableBosses.forEach(({ boss, originalIndex }) => {
                const cardDiv = document.createElement('div');
                cardDiv.style.cssText = `display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,51,102,0.3); border-radius: 8px; margin-bottom: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.3); transition: border-color 0.2s;`;
                cardDiv.onmouseover = () => { cardDiv.style.borderColor = 'rgba(255,51,102,0.8)'; };
                cardDiv.onmouseout = () => { cardDiv.style.borderColor = 'rgba(255,51,102,0.3)'; };

                const infoDiv = document.createElement('div');
                infoDiv.style.flex = '1';
                infoDiv.style.paddingRight = '12px';
                infoDiv.style.display = 'flex';
                infoDiv.style.alignItems = 'center';

                const titleSpan = document.createElement('span');
                titleSpan.style.cssText = `font-weight: bold; color: ${boss.color || '#ff88aa'}; font-size: 16px; text-shadow: 0 0 8px rgba(255,51,102,0.5); vertical-align: middle;`;
                titleSpan.textContent = boss.name;

                if (boss.devOnly) {
                    const devBadge = document.createElement('span');
                    devBadge.style.cssText = 'margin-left: 8px; font-size: 10px; color: #ffcc00; background: rgba(255,204,0,0.15); border: 1px solid rgba(255,204,0,0.5); padding: 1px 6px; border-radius: 4px; vertical-align: middle; font-weight: bold;';
                    devBadge.textContent = '開発中';
                    infoDiv.appendChild(titleSpan);
                    infoDiv.appendChild(devBadge);
                } else {
                    infoDiv.appendChild(titleSpan);
                }

                let hiScore = (typeof getBossHighScore === 'function') ? getBossHighScore(boss.id) : 0;

                const hiScoreSpan = document.createElement('span');
                hiScoreSpan.style.cssText = 'margin-left: 12px; font-size: 11px; color: #66ffcc; background: rgba(0,255,200,0.12); border: 1px solid rgba(0,255,200,0.3); padding: 2px 7px; border-radius: 4px; vertical-align: middle; font-family: monospace; font-weight: bold;';
                hiScoreSpan.textContent = `Hi-Score: ${hiScore.toLocaleString()}`;
                infoDiv.appendChild(hiScoreSpan);

                const playBtn = document.createElement('button');
                playBtn.className = 'menu-btn';
                playBtn.style.cssText = `width: 80px; height: 32px; font-size: 13px; margin: 0; background: linear-gradient(135deg, #660022 0%, #2a0011 100%); border-color: #ff3366; text-shadow: 0 0 6px rgba(255,51,102,0.8); font-weight: bold; flex-shrink: 0;`;
                playBtn.textContent = isDev ? '弾幕選択' : '挑む！';
                
                const onSelectBoss = () => {
                    if (isDev) {
                        showBossSpellSelectScreen(originalIndex);
                    } else {
                        playBossBattle(originalIndex, 0, false);
                    }
                };
                playBtn.onclick = onSelectBoss;
                cardDiv.onclick = onSelectBoss;
                cardDiv.style.cursor = 'pointer';

                const practiceBtn = document.createElement('button');
                practiceBtn.className = 'menu-btn';
                practiceBtn.style.cssText = 'width: 80px; height: 32px; font-size: 12px; margin: 0 0 0 6px; background: linear-gradient(135deg, #003b55 0%, #001722 100%); border-color: #00ccff; font-weight: bold; flex-shrink: 0;';
                practiceBtn.textContent = '練習';
                practiceBtn.onclick = (e) => {
                    e.stopPropagation();
                    showBossSpellSelectScreen(originalIndex, true);
                };

                cardDiv.appendChild(infoDiv);
                cardDiv.appendChild(playBtn);
                cardDiv.appendChild(practiceBtn);
                container.appendChild(cardDiv);
            });
        }
        window.renderBossList = renderBossList;

        function showBossSpellSelectScreen(bIdx, isPractice = false) {
            showScreen('screen-boss-spell-select');
            renderBossSpellSelect(bIdx, isPractice);
        }
        window.showBossSpellSelectScreen = showBossSpellSelectScreen;

        function renderBossSpellSelect(bIdx, isPractice = false) {
            const container = document.getElementById('boss-spell-list-container');
            const titleEl = document.getElementById('boss-spell-select-title');
            const playAllBtn = document.getElementById('boss-spell-play-all-btn');
            if (!container || typeof bossList === 'undefined' || !bossList[bIdx]) return;

            const boss = bossList[bIdx];
            if (titleEl) {
                titleEl.textContent = isPractice ? `${boss.name} のスペルプラクティス` : `${boss.name} の弾幕選択`;
                titleEl.style.color = boss.color || '#ff3366';
            }

            if (playAllBtn) {
                playAllBtn.style.display = isPractice ? 'none' : '';
                playAllBtn.onclick = () => playBossBattle(bIdx, 0, false);
            }

            container.innerHTML = '';

            if (!boss.spells || boss.spells.length === 0) {
                container.innerHTML = '<div style="color:#888; font-size:12px; text-align:center; padding:30px 0;">このボスには弾幕が設定されていません。</div>';
                return;
            }

            boss.spells.forEach((spellRef, spellIdx) => {
                const spell = getBossSpell(spellRef);
                const highestReached = getBossPracticeHighestReached(boss.id);
                const isUnlocked = !isPractice || spellIdx <= highestReached;
                const spellDiv = document.createElement('div');
                spellDiv.style.cssText = `display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,51,102,0.25); border-radius: 8px; margin-bottom: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer; transition: all 0.18s;`;
                if (!isUnlocked) spellDiv.style.opacity = '0.42';
                
                spellDiv.onmouseover = () => { 
                    spellDiv.style.borderColor = 'rgba(255,51,102,0.9)'; 
                    spellDiv.style.background = 'rgba(255,51,102,0.12)';
                };
                spellDiv.onmouseout = () => { 
                    spellDiv.style.borderColor = 'rgba(255,51,102,0.25)'; 
                    spellDiv.style.background = 'rgba(255,255,255,0.05)';
                };

                const infoDiv = document.createElement('div');
                infoDiv.style.flex = '1';
                infoDiv.style.paddingRight = '10px';
                infoDiv.style.display = 'flex';
                infoDiv.style.flexDirection = 'column';
                infoDiv.style.gap = '3px';

                let rawSpellName = (spell && spell.name !== undefined && spell.name !== null) ? String(spell.name).replace(/^【A】/, '').trim() : '';
                let isNamedSpell = rawSpellName.length > 0;
                let phaseNum = spellIdx + 1;

                // 1行目: フェーズ番号 & 弾幕名 / 通常弾幕
                const topRow = document.createElement('div');
                topRow.style.display = 'flex';
                topRow.style.alignItems = 'center';
                topRow.style.gap = '8px';

                const phaseBadge = document.createElement('span');
                phaseBadge.style.cssText = `font-size: 11px; font-weight: bold; font-family: monospace; padding: 1px 6px; border-radius: 4px; ${isNamedSpell ? 'color: #ff99bb; background: rgba(255,51,102,0.2); border: 1px solid rgba(255,51,102,0.4);' : 'color: #88ccff; background: rgba(0,150,255,0.15); border: 1px solid rgba(0,150,255,0.3);'}`;
                phaseBadge.textContent = `Phase ${phaseNum}`;
                topRow.appendChild(phaseBadge);

                const nameSpan = document.createElement('span');
                nameSpan.style.cssText = `font-weight: bold; font-size: 14px; color: ${isNamedSpell ? '#ffffff' : '#cccccc'}; text-shadow: 0 0 6px ${isNamedSpell ? 'rgba(255,100,150,0.6)' : 'rgba(0,0,0,0.5)'};`;
                nameSpan.textContent = isNamedSpell ? rawSpellName : '通常弾幕 (Non-Spell)';
                topRow.appendChild(nameSpan);

                infoDiv.appendChild(topRow);

                // 2行目: ステータス詳細 (HP, 制限時間, 難易度)
                if (spell) {
                    const subRow = document.createElement('div');
                    subRow.style.cssText = 'font-size: 11px; color: #8888aa; display: flex; gap: 10px; font-family: monospace;';
                    let hpText = `HP: ${(spell.hp || 1500).toLocaleString()}`;
                    let timeText = `Time: ${spell.duration || 30}s`;
                    let diffText = `Diff: ${spell.difficulty || 'NORMAL'}`;
                    subRow.innerHTML = `<span style="color:#ffbb66;">${hpText}</span> <span>${timeText}</span> <span>${diffText}</span>`;
                    infoDiv.appendChild(subRow);
                }

                // 開始ボタン
                const startBtn = document.createElement('button');
                startBtn.className = 'menu-btn';
                startBtn.style.cssText = `width: 90px; height: 30px; font-size: 12px; margin: 0; background: linear-gradient(135deg, #004455 0%, #001a22 100%); border-color: #00ddff; text-shadow: 0 0 6px rgba(0,221,255,0.8); font-weight: bold; flex-shrink: 0;`;
                startBtn.textContent = isUnlocked ? (isPractice ? '練習開始' : 'ここから開始') : '未到達';
                startBtn.disabled = !isUnlocked;
                
                const onStart = (e) => {
                    if (e) e.stopPropagation();
                    if (isUnlocked) playBossBattle(bIdx, spellIdx, false, isPractice);
                };
                startBtn.onclick = onStart;
                spellDiv.onclick = onStart;

                spellDiv.appendChild(infoDiv);
                spellDiv.appendChild(startBtn);
                container.appendChild(spellDiv);
            });
        }
        window.renderBossSpellSelect = renderBossSpellSelect;

        function getBossPracticeHighestReached(bossId) {
            try { return parseInt(localStorage.getItem('danmaku_boss_practice_reached_' + bossId) || '-1', 10); }
            catch (e) { return -1; }
        }

        function markBossPracticeReached(bossId, spellIdx) {
            if (!bossId) return;
            try {
                const key = 'danmaku_boss_practice_reached_' + bossId;
                const previous = getBossPracticeHighestReached(bossId);
                if (spellIdx > previous) localStorage.setItem(key, String(spellIdx));
            } catch (e) {}
        }

        function getBossHighScore(bossId) {
            if (!bossId) return 0;
            try {
                return parseInt(localStorage.getItem('danmaku_boss_hiscore_' + bossId) || '0', 10);
            } catch (e) {
                return 0;
            }
        }
        window.getBossHighScore = getBossHighScore;

        function updateBossHighScore(bossId, score) {
            if (!bossId || typeof score !== 'number' || isNaN(score)) return;
            try {
                let key = 'danmaku_boss_hiscore_' + bossId;
                let prev = parseInt(localStorage.getItem(key) || '0', 10);
                if (score > prev) {
                    localStorage.setItem(key, String(score));
                }
            } catch (e) {
                console.error('Failed to save boss high score:', e);
            }
        }
        window.updateBossHighScore = updateBossHighScore;

        function getBossSpell(spellRef) {
            if (!spellRef) return null;
            if (typeof spellRef === 'object') return spellRef;
            let spellId = String(spellRef).trim();
            if (typeof window.compiledBossDanmakuList !== 'undefined' && Array.isArray(window.compiledBossDanmakuList)) {
                let s = window.compiledBossDanmakuList.find(item => item.id === spellId || item.name === spellId);
                if (s) return s;
            }
            if (typeof bossDanmakuList !== 'undefined' && Array.isArray(bossDanmakuList)) {
                let s = bossDanmakuList.find(item => item.id === spellId || item.name === spellId);
                if (s) return s;
            }
            return null;
        }
        window.getBossSpell = getBossSpell;

        function playBossBattle(bIdxOrBoss, spellIdx = 0, isNextSpell = false, isPractice = false) {
            let bIdx = typeof bIdxOrBoss === 'number' ? bIdxOrBoss : -1;
            if (bIdx === -1 && typeof bossList !== 'undefined') {
                bIdx = bossList.findIndex(b => b === bIdxOrBoss || b.id === bIdxOrBoss || (bIdxOrBoss && b.id === bIdxOrBoss.id));
            }
            if (bIdx === -1 || typeof bossList === 'undefined' || !bossList[bIdx]) return;
            const boss = bossList[bIdx];
            if (!boss.spells || boss.spells.length === 0) return;
            if (spellIdx >= boss.spells.length) {
                // ボス戦完全制覇！
                if (typeof triggerCustomCardClear === 'function') {
                    triggerCustomCardClear();
                }
                return;
            }

            currentBoss = boss;
            currentBossIndex = bIdx;
            currentBossSpellIndex = spellIdx;
            currentTestPlaySource = 'boss';
            window.isBossPracticeMode = isPractice === true;
            if (!window.isBossPracticeMode) markBossPracticeReached(boss.id, spellIdx);

            const spellRef = boss.spells[spellIdx];
            const spell = getBossSpell(spellRef);
            if (!spell) {
                console.error("Spell not found:", spellRef);
                alert(`スペルデータが見つかりません: ${spellRef}\n「compile.bat」を実行してコンパイルされているか確認してください。`);
                if (typeof endCustomCardTest === 'function') {
                    endCustomCardTest(false);
                }
                return;
            }
            let emitterScript = [];
            if (typeof spell.emitterScript === 'string') {
                emitterScript = codeToBlocks(spell.emitterScript);
            } else if (Array.isArray(spell.emitterScript)) {
                emitterScript = spell.emitterScript;
            }

            let bulletScript = [];
            if (typeof spell.bulletScript === 'string') {
                bulletScript = codeToBlocks(spell.bulletScript);
            } else if (Array.isArray(spell.bulletScript)) {
                bulletScript = spell.bulletScript;
            }

            let magicCircleScript = [];
            if (typeof spell.magicCircleScript === 'string') {
                magicCircleScript = codeToBlocks(spell.magicCircleScript);
            } else if (Array.isArray(spell.magicCircleScript)) {
                magicCircleScript = spell.magicCircleScript;
            }

            let cardDuration = parseFloat(spell.duration) || 30;
            let bossHp = parseInt(spell.hp, 10) || 1500;
            let spellDiff = spell.difficulty || 'NORMAL';
            let formattedDiff = typeof normalizeDifficulty === 'function' ? normalizeDifficulty(spellDiff) : spellDiff.toUpperCase();

            let rawSpellName = (spell.name !== undefined && spell.name !== null) ? String(spell.name).replace(/^【A】/, '').trim() : '';
            let hasSpellName = rawSpellName.length > 0;
            window.isEnduranceSpell = hasSpellName && bossHp >= 100000;

            // 残機数（現在の機体を除く残機ストック数＝ミス可能回数。残機0なら1度死んだら即ゲームオーバー、残機2なら2回ミス可能）
            let bLives = (boss && (boss.playerLives !== undefined ? boss.playerLives : (boss.lives !== undefined ? boss.lives : (boss.life !== undefined ? boss.life : 2))));
            let bossMaxMisses = (boss && (boss.playerLives !== undefined || boss.lives !== undefined || boss.life !== undefined))
                ? Math.max(0, parseInt(bLives, 10) || 0)
                : 2;

            let tempSpellCard = {
                id: spell.id || (`boss_${bIdx}_spell_${spellIdx}`),
                name: rawSpellName,
                duration: cardDuration,
                hp: bossHp,
                x_offset: Number(spell.x_offset) || 0,
                y_offset: Number(spell.y_offset) || 0,
                despawnTime: parseFloat(spell.despawnTime) || 1.5,
                maxMisses: bossMaxMisses,
                difficulty: formattedDiff,
                pattern: 'boss_' + bIdx + '_' + spellIdx,
                interval: 0.1,
                rawCost: 0,
                cost: 0,
                desc: spell.desc || (hasSpellName ? `${boss.name} のスペルカード` : `${boss.name} の通常攻撃`),
                isCustom: true,
                emitterScript: emitterScript,
                bulletScript: bulletScript,
                magicCircleScript: magicCircleScript
            };

            window.cpuDifficulty = formattedDiff;
            window.currentDifficulty = formattedDiff;

            let testCardIdx = defaultCards.active.findIndex(c => c.id === tempSpellCard.id);
            if (testCardIdx !== -1) {
                defaultCards.active[testCardIdx] = tempSpellCard;
            } else {
                defaultCards.active.push(tempSpellCard);
            }

            isCustomCardTesting = true;
            window.isBossMode = true;
            window.isDoubleBossMode = false;
            if (typeof cpu2 !== 'undefined' && cpu2) { cpu2.active = false; cpu2.defeated = false; cpu2.hp = 0; }
            if (typeof resetCustomOwnerPositionLocks === 'function') resetCustomOwnerPositionLocks();
            if (typeof resumeGameFromPause === 'function') resumeGameFromPause();
            if (typeof checkBulletTouchRequirement === 'function') {
                checkBulletTouchRequirement();
            }

            window.isNonSpell = !hasSpellName;

            window.currentCardSecond = 0;
            window.currentCardFrame = 0;
            if (typeof window.resetCardSharedVars === 'function') window.resetCardSharedVars();
            window.spellMissCount = 0;
            window.spellBombCount = 0;
            window.spellMaxBonus = (tempSpellCard && tempSpellCard.bonusScore) ? parseInt(tempSpellCard.bonusScore, 10) : 10000000;
            window.spellCurrentBonus = window.spellMaxBonus;
            window.spellBonusFailed = false;
            window.spellClearResult = null;
            window.spellTransitionTimer = 0;
            window.bossPhaseEntryMoveTimer = isNextSpell ? 0.5 : 0;
            window.lastTimeoutSecond = 11;
            window.spellDeclarationTimer = hasSpellName ? 2.8 : 0;
            if (window.soundManager) {
                window.soundManager.stopPreviousCancelableSound();
                if (window.soundManager.ctx && window.soundManager.ctx.state === 'suspended') {
                    window.soundManager.ctx.resume();
                }
            }
            if (hasSpellName && window.playSound) {
                window.playSound('se_cat00');
            }
            player.respawnTimer = 0;
            if (!isNextSpell) {
                window.playerMissCount = 0;
                window.playerMaxMisses = bossMaxMisses;
                window.totalScore = 0;
                player.bombs = 2; // ボムは固定2個
                player.maxBombs = 2;
            }
            window.playerInvincibleTimer = 0;
            window.miniExplosionEffect = null;
            window.miniExplosionShockwave = null;

            setCardMakerScreenActive(false);
            document.getElementById('titleScreen').style.display = 'none';
            isGameRunning = true;

            // モバイルボムボタンの表示切り替え
            const bombBtn = document.getElementById('mobile-bomb-button');
            if (bombBtn) {
                if (window.mobileBombSetting !== 'double_tap') {
                    bombBtn.classList.remove('hidden');
                } else {
                    bombBtn.classList.add('hidden');
                }
            }

            // キー入力状態のリセット
            for (let k in keyboardState) keyboardState[k] = false;

            bullets.length = 0;
            magicCircles.length = 0;
            activeReigekis.length = 0;
            reigekiCutinTimer = 0;
            prevBombInput = false;
            activeEffects.length = 0;

            // 通常弾幕／スペルカードの切り替え時は、現在地から定位置へ自然に戻す。
            // setCustomOwnerPosition は smoothstep で補間するため、急な位置リセットを防げる。
            if (isNextSpell && typeof setCustomOwnerPosition === 'function') {
                setCustomOwnerPosition('CPU', 'center', 0.5);
            }

            if (!isNextSpell) {
                if (window.resetPlayerShipCombatState) window.resetPlayerShipCombatState();
                player.x = PLAY_WIDTH / 2;
                player.y = canvas.height * 0.8;
                player.targetX = player.x;
                player.targetY = player.y;
                player.prevX = player.x;
                player.prevY = player.y;

                cpu.x = PLAY_WIDTH / 2;
                cpu.y = canvas.height * 0.2;
                cpu.targetX = cpu.x;
                cpu.targetY = cpu.y;
                cpu.prevX = cpu.x;
                cpu.prevY = cpu.y;
            }
            player.respawnDelay = 0;
            player.respawnTimer = 0;
            player.respawnStartY = 0;
            player.respawnTargetY = 0;
            player.isInvincible = false;
            player.invincibleTimer = 0;
            player.hp = 1000;
            player.maxHp = 1000;
            player.pendingDamage = 0;
            player.pendingHeal = 0;
            player.deathbombTimer = 0;
            player.deathbombWindowFrames = 20;
            player.bombLockTimer = 0;
            player.grazeCount = 0;
            player.passives = [];
            player.recentHits = [];

            cpu.hp = bossHp;
            cpu.maxHp = bossHp;
            cpu.pendingDamage = 0;
            cpu.pendingHeal = 0;
            cpu.grazeCount = 0;
            cpu.bombs = 0;
            cpu.maxBombs = 0;
            cpu.passives = [];
            cpu.recentHits = [];

            gameState = 'BATTLE';
            battlePhase = 'ACTION';
            turnOwner = 'CPU';
            turnCount = 1;

            activeCards = [ tempSpellCard ];
            activeCards[0].emitterState = initEmitterState(tempSpellCard.emitterScript, cpu, player, tempSpellCard.x_offset || 0, tempSpellCard.y_offset || 0, tempSpellCard.id);
            activeCards[0].emitterState.bulletScript = tempSpellCard.bulletScript || [];
            activeCards[0].emitterState.magicCircleScript = tempSpellCard.magicCircleScript || [];
            actionTimer = tempSpellCard.duration;
            customCardTestEmitterDone = false;
            customCardDeathEffect = null;
            normalShotTimer = 0;

            lastTime = performance.now();
            timeAccumulator = 0;
            startGameLoop();
        }
        window.playBossBattle = playBossBattle;
