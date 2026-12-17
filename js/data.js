        function normalizeDifficulty(diff) {
            if (!diff) return 'NORMAL';
            let d = diff.toString().toUpperCase().trim();
            if (d === 'E' || d === 'EASY') return 'EASY';
            if (d === 'N' || d === 'NORMAL') return 'NORMAL';
            if (d === 'H' || d === 'HARD') return 'HARD';
            if (d === 'L' || d === 'LUNATIC') return 'LUNATIC';
            
            if (d.includes('EASY')) return 'EASY';
            if (d.includes('HARD')) return 'HARD';
            if (d.includes('LUNATIC')) return 'LUNATIC';
            if (d.includes('NORMAL')) return 'NORMAL';
            
            return 'NORMAL';
        }
        window.normalizeDifficulty = normalizeDifficulty;

        window.showDebugProfiler = false;
        let currentEditingDeck = null;
        let isGameRunning = false;
        let cpuDifficulty = 'NORMAL'; // 'EASY', 'NORMAL', 'HARD', 'LUNATIC'
        window.cpuDifficulty = cpuDifficulty;
        window.currentDifficulty = cpuDifficulty;
        let activeSelectSlotType = null; // 'active' or 'passive'
        let activeSelectSlotIndex = null; // 0-4 or 0-2

        // ==========================================
        // キーコンフィグ ＆ ゲームパッド管理システム
        // ==========================================
        let keyConfig = {
            moveUp: 'ArrowUp',
            moveDown: 'ArrowDown',
            moveLeft: 'ArrowLeft',
            moveRight: 'ArrowRight',
            slowMove: 'Shift',
            castSpell: ' ',
            bomb: 'x',
            card1: '1',
            card2: '2',
            card3: '3',
            card4: '4',
            card5: '5',
            card6: '6'
        };

        const keyLabels = {
            moveUp: '移動：上',
            moveDown: '移動：下',
            moveLeft: '移動：左',
            moveRight: '移動：右',
            slowMove: '低速移動(自機)',
            castSpell: '弾幕展開(決定)',
            bomb: '霊撃(ボム)',
            card1: 'カード1選択',
            card2: 'カード2選択',
            card3: 'カード3選択',
            card4: 'カード4選択',
            card5: 'カード5選択',
            card6: 'カード6選択'
        };

        let activeConfiguringKey = null;
        let activeConfiguringGamepadAction = null;
        let focusedCardIndex = 0; // PLANNINGフェーズ時のカードフォーカス選択（ゲームパッド用）

        let gamepadConfig = {
            slowMove: 7,   // R2
            castSpell: 3,  // Y
            bomb: 1,       // B (Button 1)
            cardPrev: 4,   // L1
            cardNext: 5,   // R1
            confirm: 0,    // A
            pause: 9       // + / Start (Button 9)
        };

// ==========================================
        // オンライン対戦 (P2P / PeerJS) 管理システム
        // ==========================================
        let peer = null;
        let conn = null;
        let isOnlineMode = false;
        let onlineRole = null; // 'host' or 'client'
        let onlineConnected = false;
        let opponentDeck = null;
        let connectionTimeoutId = null;
        let hostTimeoutId = null;
        let currentHostedRoomCode = null;

        // 同期用バッファ
        let receivedState = null;
        let receivedCastIds = null;
        let receivedBomb = false;
        let sentDamageSync = false;
        let receivedDamageSync = false;

        // スマホ用タッチ操作バッファ・トグル変数
        let touchStartX = 0;
        let touchStartY = 0;
        let touchStartPlayerX = 0;
        let touchStartPlayerY = 0;
        let isDragging = false;
        let mobileSlowActive = false;
        let mobileBombTriggered = false;
        let mobileTargetX = null;
        let mobileTargetY = null;

        // ==========================================
        // UI・デッキ管理システム (ビジュアル化)
        // ==========================================
        const defaultCards = {
            active: [
                { id: 'a1', name: '星弓「スターボウ」', duration: 15, pattern: 'starbow', interval: 0.28, cost: 4, desc: '【移植スペル】五方に放たれた虹色の光弾が、光の尾を残しながら美しく大旋回する。' },
                { id: 'a2', name: '獄符「ヘルカーブ」', duration: 15, pattern: 'hellcurve', interval: 0.15, cost: 2, desc: '【移植スペル】相手に向けて交差するように、赤と黄の対の螺旋を描くカーブ弾を連射する。' },
                { id: 'a3', name: '狙い3WAY弾', duration: 15, pattern: '3way', interval: 0.12, cost: 1, desc: '相手に向かって扇状に広がる大粒の3方向狙い弾を超高速連射する。' },
                { id: 'a4', name: '設置弾', duration: 20, pattern: 'place', interval: 0.8, cost: 1, desc: 'ゆっくり漂う巨大な設置型の球体を放つ。' },
                { id: 'a5', name: '高密度弾', duration: 15, pattern: 'dense', interval: 0.25, cost: 2, desc: '前方へ扇状に密度の高い弾を連射する。' },
                // 靈刻門からの移植スペル
                { id: 'a6', name: 'エボリューション', duration: 16, pattern: 'evolution', interval: 0.45, cost: 3, desc: '【靈刻門】直進する親弾から左右に子弾が分裂する。' },
                { id: 'a7', name: '消える魔球', duration: 14, pattern: 'vanishing', interval: 0.5, cost: 2, desc: '【靈刻門】静止後、赤く輝き超高速で相手を再追尾する。' },
                { id: 'a8', name: 'スパイラル', duration: 10, pattern: 'spiral', interval: 0.08, cost: 1, desc: '【靈刻門】回転しながら全方位へ放ち、途中で逆回転する。' },
                { id: 'a9', name: 'クロスカーブ', duration: 15, pattern: 'cross', interval: 0.9, cost: 2, desc: '【新スペル】発射時の相手方向を基準に、後方から放たれた大量の弾がゆっくりカーブして美しくX字クロスする。' },
                { id: 'a10', name: '霊符「夢想妙珠」', duration: 15, pattern: 'myouju', interval: 3.5, cost: 4, desc: '【博麗霊夢】自機の周囲を回転しながら広がり、その後相手を強力に自動追尾する虹色の光弾を放つ。' },
                { id: 'a11', name: '恋符「マスタースパーク」', duration: 26, pattern: 'masterspark', interval: 99.0, cost: 4, desc: '【霧雨魔理沙】移動速度が激減する代わりに、画面を埋め尽くす極太の七色ビームを前方に照射する。' },
                { id: 'a12', name: '神槍「スピア・オブ・グングニル」', duration: 8, pattern: 'gungnir', interval: 1.2, cost: 7, desc: '【レミリア】全てを貫通する超高速の紅い槍を投げ、衝突時に大爆発を起こして破片を撒き散らす。' },
                { id: 'a13', name: '突符「チャージ曲がり角」', duration: 15, pattern: 'charge_corner', interval: 0.3, cost: 7, desc: '【靈刻門】放射状に放たれた弾が一度静止し、直角に分裂して急加速する。' },
                { id: 'a14', name: '「オーバードライブ」', duration: 20, pattern: 'overdrive', interval: 22.0, cost: 6, desc: '【靈刻門】極限の弾幕。周囲を回る赤弾のチャージ突進、交差する格子弾幕、最後に跳ね返る桜弾の3フェーズを連続展開する。' }
            ],
            ability: [
                { id: 'ab1', name: '【急】霊力充填', desc: '【即時アビリティ】自身のボム（霊撃）を即座に1つ回復する。' },
                { id: 'ab2', name: '【急】生命息吹', desc: '【即時アビリティ】自身のHPを200即座に回復する。' },
                { id: 'ab3', name: '【急】精神統一', desc: '【即時アビリティ】次の相手の弾幕フェーズ中に受けるダメージをすべて半減するシールドを展開する。' },
                { id: 'ab4', name: '【急】波状爆撃', desc: '【即時アビリティ】相手に60ポイントの即時直接ダメージを与える。' },
                { id: 'ab5', name: '【急】瞬間結界', desc: '【即時アビリティ】即座に1.5秒間の完全無敵状態になる。' },
                { id: 'ab6', name: '【急】霊力還元', desc: '【即時アビリティ】グレイズ数を即座に+150し、自身のHPを50回復する。' }
            ],
            passive: [
                { id: 'p1', name: '【P】被弾軽減', desc: '受ける被弾ダメージを毎回20ポイント軽減する。' },
                { id: 'p2', name: '【P】移動支援', desc: '自機・敵機の通常移動速度が大幅にアップする。' },
                { id: 'p3', name: '【P】かすり拡大', desc: 'グレイズ（掠り判定）の範囲が1.5倍に拡大する。' },
                { id: 'p4', name: '【P】霊撃増幅', desc: 'ボム（霊撃）の初期所持数と最大数が＋1される。' },
                { id: 'p5', name: '【P】かすり回復', desc: 'グレイズ数が500の倍数に達するたびに、ボム（霊撃）が1つ回復する。' },
                { id: 'p6', name: '【P】かすり治癒', desc: 'グレイズ（掠り）が発生したとき、50%の確率で自身のHPが1回復する。' },
                { id: 'p7', name: '【P】豊穣の守り', desc: 'HPが25%以下になったとき、一度だけHPを300即座に回復する。' },
                { id: 'p8', name: '【P】死中活路', desc: '所持ボム（霊撃）が0のとき、相手に与える弾幕ダメージが1.25倍になる。' },
                { id: 'p9', name: '【P】縮地・神風', desc: '自機の移動速度（通常・低速ともに）が常時12%上昇する。' },
                { id: 'p10', name: '【P】霊力還元', desc: 'グレイズ時に1%の超低確率でボム（霊撃）が即座に1つ回復する。' },
                { id: 'p11', name: '【P】八卦の加護', desc: 'ボム（霊撃）展開時の無敵時間が通常2.0秒から3.0秒に延長される。' },
                { id: 'p12', name: '【P】金剛身', desc: '最大HPの上限が 1000 ➔ 1200 に増加する。' },
                { id: 'p13', name: '【P】自然治癒', desc: '毎ターンの精算（RESOLUTION）時にHPを30自動回復する。' },
                { id: 'p14', name: '【P】気炎万丈', desc: '自身が相手に与える蓄積ダメージが常時10%増加する。' },
                { id: 'p15', name: '【P】弾幕結界', desc: '相手がスペルカードを発動したターン、自身が受ける被弾ダメージを毎回15ポイント軽減する。' },
                { id: 'p16', name: '【P】背水の陣', desc: '自身のHPが300以下のとき、相手に与える蓄積ダメージが25%増加する。' },
                { id: 'p17', name: '【P】金剛結界', desc: '自身のHPが300以下のとき、被弾ダメージが20%軽減される。' },
                { id: 'p18', name: '【P】韋駄天', desc: '低速移動（Shiftキー/スローボタン）時の移動速度が25%上昇する。' },
                { id: 'p19', name: '【P】乾坤一擲', desc: '自分がボム（霊撃）を発動した際、相手に即座に30のダメージを与える。' },
                { id: 'p20', name: '【P】霊力節約', desc: 'ボム（霊撃）を発動したとき、8%の確率でボム残数が消費されない。' },
                { id: 'p21', name: '【P】吸血の牙', desc: '累計20回グレイズするごとに、自身のHPが10回復する。' },
                { id: 'p22', name: '【P】憤怒の炎', desc: '被弾ダメージを受けた次のターン、与える蓄積ダメージが20%増加する。' },
                { id: 'p23', name: '【P】幸運のダイス', desc: '毎ターン開始時、10%の確率で「1.5秒間の完全無敵」または「ボム1個回復」が発動する。' },
                { id: 'p24', name: '【P】共鳴波動', desc: '境界の歪み（ターンスケール）による相手のダメージ倍率の増加量が15%上昇する。' },
                { id: 'p25', name: '【P】絶体絶命', desc: 'HPが0になるダメージを受けた時、一度だけHP1で踏みとどまり1.5秒間無敵になる。' },
                { id: 'p26', name: '【P】霊素調和', desc: 'ターン開始時に20%の確率でボムが1回復する。' }
            ]
        };

        // --- CUSTOM SPELL CARD SYSTEM ---
        const CUSTOM_CARD_COST_LIMIT = 30;
        const CUSTOM_CARD_PLAY_COST_DIVISOR = 2;
        const CUSTOM_SPAWN_WAY_MAX_COUNT = 9999;
        const CUSTOM_SPAWN_RING_MAX_COUNT = 9999;
        let customCards = [];
        let onlineCustomCards = [];
        let isCustomCardTesting = false;
        let customCardTestEmitterDone = false; // エミッター停止後、弾が消えるまで待つフラグ
        let customCardDeathEffect = null; // 死亡エフェクト { timer: 残り秒数, particles: [] }
        let customCardMaker = {
            editingId: null,
            name: 'カスタムスペル',
            desc: 'オリジナルの弾幕パターン。',
            duration: 15,
            activeTab: 'emitter', // 'emitter' or 'bullet' or 'bounce'
            emitterScript: [
                { type: 'forever', params: {}, indent: 0 },
                { type: 'bullet', params: { bulletType: 'normal', color: '#ff3333', speed: '200', angle: 'angle', radius: '6', bulletImage: 'none', coordMode: 'relative' }, indent: 1 },
                { type: 'change_var', params: { name: 'angle', op: '+', value: '30' }, indent: 1 },
                { type: 'wait_frame', params: { frames: '12' }, indent: 1 }
            ],
            bulletScript: [],
            magicCircleScript: [],
            bg: 'none',
            bossMode: 'single',
            hp2: 1000,
            x_offset2: 0,
            y_offset2: 0,
            emitterScript2: [],
            bulletScript2: [],
            magicCircleScript2: [],
            bounceScript: [],
            testPassed: false
        };

        function getCustomCardPlayCost(rawCost) {
            return Math.max(1, Math.ceil((Number(rawCost) || 1) / CUSTOM_CARD_PLAY_COST_DIVISOR));
        }

        function getCustomCardDuration(value) {
            let duration = Number(value);
            if (!Number.isFinite(duration) || duration <= 0) duration = 15;
            return Math.max(1, Math.min(999.99, duration));
        }

        function applyCustomCardCosts(cc, recalc = false) {
            let rawCost = Number(cc.rawCost);
            if (recalc) {
                rawCost = calculateCustomCardCost(cc.emitterScript, cc.bulletScript);
            } else if (!Number.isFinite(rawCost) || rawCost <= 0) {
                rawCost = Math.max(1, Number(cc.cost) || estimateCustomCardEditCost(cc.emitterScript || [], cc.bulletScript || []));
            }
            cc.rawCost = rawCost;
            cc.cost = getCustomCardPlayCost(rawCost);
            cc.duration = getCustomCardDuration(cc.duration);
            return cc;
        }

        function migrateOldCustomCard(cc) {
            let changed = false;
            
            // bounceブロックをif文4つに分解する処理は、PLAY_WIDTH(600)/canvas.height(480)とのズレや下端反射バグの原因となるため削除。
            // 現在はネイティブの bounce() アクションが正しく動作するため、ブロックのまま維持します。
            
            if (cc.bounceScript && cc.bounceScript.length > 0) {
                changed = true;
                // 右端は790から590（PLAY_WIDTH-10）に修正。下端（y > 890）は反射除外のため削除（3辺反射へ）。
                const conds = ['x < 10', 'x > 590', 'y < 10'];
                const angles = ['180 - angle', '180 - angle', '-angle'];
                
                let combinedList = [];
                for (let i = 0; i < 3; i++) {
                    combinedList.push({ type: 'if', params: { cond: conds[i] }, indent: 0 });
                    combinedList.push({ type: 'set_var', params: { name: 'angle', value: angles[i] }, indent: 1 });
                    cc.bounceScript.forEach(b => {
                        let newB = JSON.parse(JSON.stringify(b));
                        newB.indent = (newB.indent || 0) + 1;
                        combinedList.push(newB);
                    });
                }
                
                cc.bulletScript.push(...combinedList);
                cc.bounceScript = [];
            }
            if (cc.x_offset === undefined) {
                cc.x_offset = 0;
                changed = true;
            }
            if (cc.y_offset === undefined) {
                cc.y_offset = 0;
                changed = true;
            }
            if (cc.magicCircleScript === undefined) {
                cc.magicCircleScript = [];
                changed = true;
            }
            if (cc.bg === undefined) {
                cc.bg = 'none';
                changed = true;
            }
            if (cc.bossMode === undefined) {
                cc.bossMode = 'single';
                changed = true;
            }
            if (cc.hp2 === undefined) {
                cc.hp2 = 1000;
                changed = true;
            }
            if (cc.x_offset2 === undefined) {
                cc.x_offset2 = 0;
                changed = true;
            }
            if (cc.y_offset2 === undefined) {
                cc.y_offset2 = 0;
                changed = true;
            }
            if (cc.emitterScript2 === undefined) {
                cc.emitterScript2 = [];
                changed = true;
            }
            if (cc.bulletScript2 === undefined) {
                cc.bulletScript2 = [];
                changed = true;
            }
            if (cc.magicCircleScript2 === undefined) {
                cc.magicCircleScript2 = [];
                changed = true;
            }
            if (cc.despawnTime === undefined) {
                cc.despawnTime = 1.5;
                changed = true;
            }
            if (cc.maxMisses === undefined) {
                cc.maxMisses = 2;
                changed = true;
            }
            if (cc.difficulty === undefined) {
                cc.difficulty = 'NORMAL';
                changed = true;
            } else {
                let normalized = normalizeDifficulty(cc.difficulty);
                if (normalized !== cc.difficulty) {
                    cc.difficulty = normalized;
                    changed = true;
                }
            }
            if (changed) {
                applyCustomCardCosts(cc);
            }
            return cc;
        }

        try {
            const saved = localStorage.getItem('touhou_kyoukaisen_custom_cards');
            if (saved) {
                const parsedCards = JSON.parse(saved);
                customCards = parsedCards.map(card => {
                    try {
                        return migrateOldCustomCard(card);
                    } catch (cardError) {
                        console.error('Failed to migrate custom card:', cardError, card);
                        return null;
                    }
                }).filter(Boolean);
            }
        } catch(e) {
            console.error('Failed to load custom cards:', e);
            customCards = [];
        }

        function pushIntegratedCustomCard(cc) {
            let migrated = migrateOldCustomCard(cc);
            defaultCards.active = defaultCards.active.filter(c => c.id !== migrated.id);
            defaultCards.active.push({
                id: migrated.id,
                name: migrated.name,
                duration: getCustomCardDuration(migrated.duration),
                pattern: migrated.id,
                interval: 0.1,
                cost: migrated.cost,
                rawCost: migrated.rawCost || migrated.cost,
                desc: migrated.desc,
                isCustom: true,
                difficulty: migrated.difficulty || 'NORMAL',
                emitterScript: migrated.emitterScript,
                bulletScript: migrated.bulletScript,
                magicCircleScript: migrated.magicCircleScript || []
            });
        }

        function serializeCustomCardsForDeck(cardIds) {
            const idSet = new Set((cardIds || []).filter(Boolean));
            return customCards
                .filter(c => idSet.has(c.id))
                .map(c => {
                    let migrated = migrateOldCustomCard(c);
                    return {
                        id: migrated.id,
                        name: migrated.name,
                        duration: getCustomCardDuration(migrated.duration),
                        rawCost: migrated.rawCost || migrated.cost,
                        cost: migrated.cost,
                        desc: migrated.desc,
                        isCustom: true,
                        difficulty: migrated.difficulty || 'NORMAL',
                        emitterScript: JSON.parse(JSON.stringify(migrated.emitterScript || [])),
                        bulletScript: JSON.parse(JSON.stringify(migrated.bulletScript || [])),
                        magicCircleScript: JSON.parse(JSON.stringify(migrated.magicCircleScript || []))
                    };
                });
        }

        function integrateOnlineCustomCards(cards) {
            onlineCustomCards = Array.isArray(cards) ? cards.map(c => migrateOldCustomCard(c)) : [];
            integrateCustomCards();
        }

        function integrateCustomCards() {
            // Remove existing custom cards in defaultCards.active first
            defaultCards.active = defaultCards.active.filter(c => !c.isCustom);
            customCards.forEach(cc => pushIntegratedCustomCard(cc));
            onlineCustomCards.forEach(cc => pushIntegratedCustomCard(cc));
        }
        document.addEventListener('DOMContentLoaded', () => {
            integrateCustomCards();
            if (typeof renderShipSelectors === 'function') {
                renderShipSelectors();
            }
            if (typeof checkUrlParams === 'function') {
                checkUrlParams();
            }
        });
        // --------------------------------

        // ==========================================
        // 自機（機体）システム定義
        // ==========================================
        const PLAYER_SHIPS = {
            normal: {
                id: 'normal',
                name: 'ノーマル型',
                shortName: 'ノーマル',
                tag: '標準6way連射',
                color: '#88ddff',
                accent: '#ffffff',
                stats: { power: 72, range: 90, area: 62 },
                desc: '正面2本と左右に少し広がる4本の計6wayショットを高速連射。扱いやすいバランス型。'
            },
            missile: {
                id: 'missile',
                name: 'ミサイル型',
                shortName: 'ミサイル',
                tag: '着弾小爆発',
                color: '#ff9933',
                accent: '#ffdd66',
                stats: { power: 62, range: 85, area: 85 },
                desc: '単体DPSはノーマルに劣るが、着弾時に小さな爆発を起こして周囲にもダメージを与える。'
            },
            slash: {
                id: 'slash',
                name: '斬撃型',
                shortName: '斬撃',
                tag: '近接広範囲',
                color: '#66eeff',
                accent: '#ffffff',
                stats: { power: 85, range: 22, area: 95 },
                desc: '自機前方に左から右へ巨大な斬撃を放つ。遠距離攻撃手段は0だが、接近時のDPSはノーマルの約1.5倍。'
            },
            snake: {
                id: 'snake',
                name: '蛇型',
                shortName: '蛇',
                tag: '軌跡弾・高速X追尾',
                color: '#33ff77',
                accent: '#bbffdd',
                stats: { power: 42, range: 95, area: 60 },
                desc: '前方に軌跡弾を直進させ、敵とY軸が合うとY軸を固定したまま最寄りの敵へ高速でX軸を合わせて突き刺さる。'
            },
            knife: {
                id: 'knife',
                name: 'スローイングナイフ型',
                shortName: 'ナイフ',
                tag: '前方＋移動＆反対方向',
                color: '#d8b4fe',
                accent: '#ffffff',
                stats: { power: 78, range: 90, area: 18 },
                desc: '前方に1本、移動方向とその反対方向へ2本ずつ（同威力・計5本）を放つ（低速移動中は向き固定）。狭い攻撃幅ながら高火力。'
            },
            wave: {
                id: 'wave',
                name: '波動弾型',
                shortName: '波動弾',
                tag: '微誘導・3連貫通',
                color: '#38bdf8',
                accent: '#e0f2fe',
                stats: { power: 54, range: 100, area: 78 },
                desc: '0.3sごとに微追尾する貫通波動弾を3発放つ。DPSはノーマルよりやや低いが、耐久弾も貫通して敵を撃ち抜く。'
            },
            idol: {
                id: 'idol',
                name: '偶像型',
                shortName: '偶像弾',
                tag: '1s周期・巨大回転埴輪爆砕',
                color: '#f59e0b',
                accent: '#fde68a',
                stats: { power: 76, range: 90, area: 95 },
                desc: '1秒ごとにゆっくり飛びながら回転する巨大な偶像弾（埴輪）を前方に放ち、着弾時に広範囲へ大ダメージを与える。'
            },
            butterfly: {
                id: 'butterfly',
                name: '蝶型',
                shortName: '蝶',
                tag: '超低速・拡散・密着高DPS',
                color: '#f472b6',
                accent: '#fbcfe8',
                stats: { power: 88, range: 35, area: 80 },
                desc: '極端に遅い蝶弾を広範囲にばら撒く。DPSは高いが拡散が大きく、最大火力は敵に密着しないと出ない。'
            }
        };
        const PLAYER_SHIP_ORDER = ['normal', 'missile', 'slash', 'snake', 'knife', 'wave', 'idol', 'butterfly'];
        const PLAYER_SHIP_ID_MAP = {};
        PLAYER_SHIP_ORDER.forEach((id, idx) => { PLAYER_SHIP_ID_MAP[id] = idx + 1; });
        window.PLAYER_SHIPS = PLAYER_SHIPS;
        window.PLAYER_SHIP_ORDER = PLAYER_SHIP_ORDER;
        window.PLAYER_SHIP_ID_MAP = PLAYER_SHIP_ID_MAP;

        window.selectedShipType = 'normal';
        try {
            const savedShip = localStorage.getItem('touhou_kyoukaisen_player_ship');
            if (savedShip && PLAYER_SHIPS[savedShip]) {
                window.selectedShipType = savedShip;
            }
        } catch (e) { }

        function resetPlayerShipCombatState() {
            if (typeof player === 'undefined' || !player) return;
            player.shipType = window.selectedShipType || 'normal';
            player.slashSwingDir = 1;
            player.knifeAimAngle = -Math.PI / 2;
            player.isSlowMoving = false;
            player.lastKnifeTrackX = undefined;
            player.lastKnifeTrackY = undefined;
        }
        window.resetPlayerShipCombatState = resetPlayerShipCombatState;

        function getPlayerShipType() {
            const ship = (typeof player !== 'undefined' && player && player.shipType && PLAYER_SHIPS[player.shipType])
                ? player.shipType
                : window.selectedShipType;
            return PLAYER_SHIPS[ship] ? ship : 'normal';
        }
        window.getPlayerShipType = getPlayerShipType;

        function getPlayerShotTypeId(shipId) {
            const id = shipId || getPlayerShipType();
            return PLAYER_SHIP_ID_MAP[id] || 1;
        }
        window.getPlayerShotTypeId = getPlayerShotTypeId;

        function getPlayerShipSpec(shipId) {
            const id = shipId || getPlayerShipType();
            return PLAYER_SHIPS[id] || PLAYER_SHIPS.normal;
        }
        window.getPlayerShipSpec = getPlayerShipSpec;

        function getPlayerShipPreviewSvg(shipId) {
            if (shipId === 'butterfly') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <ellipse cx="46" cy="22" rx="14" ry="9" transform="rotate(-25 46 22)" fill="rgba(244,114,182,0.55)" stroke="#f472b6" stroke-width="1.2"/>
                    <ellipse cx="74" cy="22" rx="14" ry="9" transform="rotate(25 74 22)" fill="rgba(244,114,182,0.55)" stroke="#f472b6" stroke-width="1.2"/>
                    <ellipse cx="50" cy="34" rx="9" ry="6" transform="rotate(20 50 34)" fill="rgba(251,207,232,0.5)"/>
                    <ellipse cx="70" cy="34" rx="9" ry="6" transform="rotate(-20 70 34)" fill="rgba(251,207,232,0.5)"/>
                    <line x1="60" y1="16" x2="60" y2="40" stroke="#ffffff" stroke-width="2"/>
                    <polygon points="60,54 51,69 69,69" fill="#f472b6" opacity="0.95"/>
                </svg>`;
            }
            if (shipId === 'missile') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <circle cx="60" cy="24" r="18" fill="rgba(255,140,40,0.2)" stroke="#ff9933" stroke-width="1.5" stroke-dasharray="3 2"/>
                    <circle cx="60" cy="24" r="9" fill="rgba(255,220,100,0.45)"/>
                    <path d="M38,44 L44,24 L50,44 Z" fill="#ffaa44"/>
                    <path d="M70,44 L76,24 L82,44 Z" fill="#ffaa44"/>
                    <path d="M41,44 L44,54 L47,44 Z" fill="#ff5522"/>
                    <path d="M73,44 L76,54 L79,44 Z" fill="#ff5522"/>
                    <polygon points="60,54 51,69 69,69" fill="#ffaa33" opacity="0.9"/>
                </svg>`;
            }
            if (shipId === 'slash') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <path d="M12,48 C26,18 94,16 110,36 C88,26 32,28 12,48 Z" fill="rgba(51,221,255,0.45)"/>
                    <path d="M18,44 C34,20 88,18 106,33 C84,25 36,27 18,44 Z" fill="#ffffff"/>
                    <circle cx="106" cy="33" r="4" fill="#ffffff"/>
                    <line x1="99" y1="26" x2="113" y2="40" stroke="#99f6ff" stroke-width="2"/>
                    <polygon points="60,52 51,67 69,67" fill="#66eeff" opacity="0.9"/>
                </svg>`;
            }
            if (shipId === 'snake') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <path d="M44,58 L44,22 L92,22" fill="none" stroke="rgba(51,255,119,0.5)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M44,58 L44,22 L92,22" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="94" cy="22" r="5" fill="#33ff77"/>
                    <circle cx="94" cy="22" r="2.5" fill="#ffffff"/>
                    <circle cx="98" cy="22" r="9" fill="none" stroke="#ff5577" stroke-width="1.2" stroke-dasharray="2 2"/>
                    <polygon points="44,58 36,71 52,71" fill="#33ff77" opacity="0.9"/>
                </svg>`;
            }
            if (shipId === 'knife') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <polygon points="60,7 57,19 63,19" fill="#e9d5ff" opacity="0.95"/>
                    <line x1="60" y1="19" x2="60" y2="38" stroke="rgba(216,180,254,0.38)" stroke-width="1.5" stroke-dasharray="3 2"/>
                    <line x1="20" y1="62" x2="100" y2="24" stroke="rgba(216,180,254,0.32)" stroke-width="2" stroke-dasharray="4 3"/>
                    <polygon points="103,18 89,20 93,27" fill="#ffffff" stroke="#d8b4fe" stroke-width="1"/>
                    <polygon points="106,27 92,29 96,36" fill="#ffffff" stroke="#d8b4fe" stroke-width="1"/>
                    <polygon points="16,60 30,58 26,51" fill="#ffffff" stroke="#d8b4fe" stroke-width="1"/>
                    <polygon points="19,68 33,66 29,59" fill="#ffffff" stroke="#d8b4fe" stroke-width="1"/>
                    <polygon points="60,37 52,50 68,50" fill="#d8b4fe" opacity="0.95"/>
                </svg>`;
            }
            if (shipId === 'wave') {
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <path d="M46,54 Q40,34 45,14" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="2" stroke-dasharray="3 2"/>
                    <path d="M60,54 Q60,34 60,12" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="2" stroke-dasharray="3 2"/>
                    <path d="M74,54 Q80,34 75,14" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="2" stroke-dasharray="3 2"/>
                    <circle cx="45" cy="18" r="6" fill="rgba(56,189,248,0.45)" stroke="#38bdf8" stroke-width="1.2"/>
                    <circle cx="45" cy="18" r="2.8" fill="#ffffff"/>
                    <circle cx="60" cy="14" r="6" fill="rgba(56,189,248,0.45)" stroke="#38bdf8" stroke-width="1.2"/>
                    <circle cx="60" cy="14" r="2.8" fill="#ffffff"/>
                    <circle cx="75" cy="18" r="6" fill="rgba(56,189,248,0.45)" stroke="#38bdf8" stroke-width="1.2"/>
                    <circle cx="75" cy="18" r="2.8" fill="#ffffff"/>
                    <polygon points="60,54 51,69 69,69" fill="#38bdf8" opacity="0.95"/>
                </svg>`;
            }
            if (shipId === 'idol') {
                const haniwaUrl = window.HANIWA_IMAGE_URL || 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgU_owdpJrMdJp5UzfYgWeCxCh_ZBW61L0ZoZS0pVC9uI8j4ozg556X8EwuoNHZR92g7GscB6K8Kay6pDZag6st3D0iSBqjdTMTgTWB5tkfOQnucqiy8biP9JSCLD7ccCxjewkCh6nN4R4/s400-rw/haniwa.png';
                return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                    <circle cx="60" cy="28" r="24" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>
                    <circle cx="60" cy="28" r="16" fill="rgba(253,230,138,0.22)"/>
                    <path d="M40,22 A21,21 0 0,1 80,22" fill="none" stroke="#fde68a" stroke-width="1.4" stroke-dasharray="3 2"/>
                    <path d="M80,34 A21,21 0 0,1 40,34" fill="none" stroke="#fde68a" stroke-width="1.4" stroke-dasharray="3 2"/>
                    <image href="${haniwaUrl}" x="43" y="10" width="34" height="36" transform="rotate(-14 60 28)" preserveAspectRatio="xMidYMid meet"/>
                    <polygon points="60,55 51,69 69,69" fill="#f59e0b" opacity="0.95"/>
                </svg>`;
            }
            return `<svg viewBox="0 0 120 76" class="ship-preview-svg" aria-hidden="true">
                <rect x="49" y="10" width="5" height="20" rx="1.5" fill="#ffffff" stroke="#88ddff" stroke-width="1"/>
                <rect x="66" y="10" width="5" height="20" rx="1.5" fill="#ffffff" stroke="#88ddff" stroke-width="1"/>
                <rect x="36" y="13" width="4.5" height="17" rx="1.5" transform="rotate(-7 38 22)" fill="#ffffff" stroke="#88ddff" stroke-width="0.9"/>
                <rect x="79.5" y="13" width="4.5" height="17" rx="1.5" transform="rotate(7 82 22)" fill="#ffffff" stroke="#88ddff" stroke-width="0.9"/>
                <rect x="23" y="18" width="4.5" height="16" rx="1.5" transform="rotate(-14 25 26)" fill="rgba(255,255,255,0.85)" stroke="#88ddff" stroke-width="0.9"/>
                <rect x="92.5" y="18" width="4.5" height="16" rx="1.5" transform="rotate(14 95 26)" fill="rgba(255,255,255,0.85)" stroke="#88ddff" stroke-width="0.9"/>
                <polygon points="60,54 51,69 69,69" fill="#88ddff" opacity="0.9"/>
            </svg>`;
        }

        function renderShipSelectModalGrid() {
            const grid = document.getElementById('ship-select-modal-grid');
            const summary = document.getElementById('ship-select-modal-summary');
            if (!grid) return;
            const current = getPlayerShipType();
            const currentSpec = getPlayerShipSpec(current);
            grid.innerHTML = '';

            PLAYER_SHIP_ORDER.forEach(id => {
                const spec = PLAYER_SHIPS[id];
                const isSelected = id === current;
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'ship-modal-card' + (isSelected ? ' active' : '');
                card.style.setProperty('--ship-accent', spec.color);
                card.innerHTML = `
                    <div class="ship-card-top">
                        <span class="ship-card-name">${spec.name}</span>
                        <span class="ship-card-tag">${isSelected ? '★ 装備中' : spec.tag}</span>
                    </div>
                    <div class="ship-card-preview">${getPlayerShipPreviewSvg(id)}</div>
                    <div class="ship-card-desc">${spec.desc}</div>
                    <div class="ship-card-stats">
                        <div class="ship-stat-row"><span>火力</span><div class="ship-stat-track"><div class="ship-stat-fill" style="width:${spec.stats.power}%;"></div></div></div>
                        <div class="ship-stat-row"><span>射程</span><div class="ship-stat-track"><div class="ship-stat-fill" style="width:${spec.stats.range}%;"></div></div></div>
                        <div class="ship-stat-row"><span>範囲</span><div class="ship-stat-track"><div class="ship-stat-fill" style="width:${spec.stats.area}%;"></div></div></div>
                    </div>
                `;
                card.onclick = () => {
                    selectPlayerShip(id);
                };
                grid.appendChild(card);
            });

            if (summary) {
                summary.innerHTML = `装備中: <strong style="color:${currentSpec.color};">${currentSpec.name}</strong> <span style="opacity:0.8;">(${currentSpec.tag})</span>`;
            }
        }

        function openShipSelectModal() {
            const modal = document.getElementById('ship-select-modal');
            if (!modal) return;
            renderShipSelectModalGrid();
            modal.classList.remove('hidden');
        }
        window.openShipSelectModal = openShipSelectModal;

        function closeShipSelectModal() {
            const modal = document.getElementById('ship-select-modal');
            if (!modal) return;
            modal.classList.add('hidden');
        }
        window.closeShipSelectModal = closeShipSelectModal;

        function selectPlayerShip(shipId) {
            if (!PLAYER_SHIPS[shipId]) return;
            window.selectedShipType = shipId;
            if (typeof player !== 'undefined' && player) {
                player.shipType = shipId;
            }
            try {
                localStorage.setItem('touhou_kyoukaisen_player_ship', shipId);
            } catch (e) { }
            renderShipSelectors();
            renderShipSelectModalGrid();
        }
        window.selectPlayerShip = selectPlayerShip;

        function renderShipSelectors() {
            const current = window.selectedShipType && PLAYER_SHIPS[window.selectedShipType] ? window.selectedShipType : 'normal';
            const currentSpec = PLAYER_SHIPS[current];
            const containers = document.querySelectorAll('[data-ship-selector]');
            containers.forEach(container => {
                const mode = container.getAttribute('data-ship-selector') || 'compact';
                container.innerHTML = '';

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.style.setProperty('--ship-accent', currentSpec.color);
                if (mode === 'full') {
                    btn.className = 'menu-btn ship-menu-trigger-btn';
                    btn.innerHTML = `<span class="ship-trigger-main">機体選択</span><span class="ship-trigger-badge">${currentSpec.name}</span>`;
                } else {
                    btn.className = 'ship-compact-trigger-btn';
                    btn.innerHTML = `<span class="ship-strip-label">機体選択:</span><strong class="ship-compact-name">${currentSpec.name}</strong><span class="ship-compact-edit">変更</span>`;
                }
                btn.onclick = (e) => {
                    e.stopPropagation();
                    openShipSelectModal();
                };
                container.appendChild(btn);
            });
            renderShipSelectModalGrid();
        }
        window.renderShipSelectors = renderShipSelectors;

        let editingDeckIndex = -1; // -1:新規作成, >=0:編集中のデッキインデックス
        let activeEffects = []; // 戦闘中のパッシブ等の発動エフェクト表示用
        let screenShakeAmount = 0; // 画面揺れ（地震エフェクト）の強度管理用

        function addBattleEffect(text, color = '#ffcc00') {
            activeEffects.push({
                text: text,
                timer: 2.0,
                maxTime: 2.0,
                color: color
            });
        }

        let decks = []; // 保存されたデッキ一覧
        let selectedDeckIndex = 0; // 現在選択中のバトル用アクティブデッキのインデックス

        // ローカルストレージからデッキ一覧・選択インデックスをロード
        try {
            const savedDecks = localStorage.getItem('touhou_kyoukaisen_decks');
            if (savedDecks) {
                decks = JSON.parse(savedDecks);
                decks.forEach(d => {
                    if (!d.ability) {
                        d.ability = ["ab1", "ab2", "ab3", "ab4", "ab5", "ab6"];
                    }
                });
            }
            const savedSelectedDeckIndex = localStorage.getItem('touhou_kyoukaisen_selected_deck_index');
            if (savedSelectedDeckIndex !== null) {
                selectedDeckIndex = parseInt(savedSelectedDeckIndex, 10);
            } else if (decks.length > 0) {
                selectedDeckIndex = decks.length - 1; // デフォルトで最後のデッキ
            }
        } catch (e) { }



        const gamepadLabels = {
            slowMove: '低速移動(自機)',
            castSpell: '弾幕展開(決定)',
            bomb: '霊撃(ボム)',
            cardPrev: 'フォーカス左移動',
            cardNext: 'フォーカス右移動',
            confirm: 'カード選択/決定',
            pause: 'ポーズ(+ / Start)'
        };

        let prevGamepadAxes = [];

        function getGamepadButtonLabel(bIndex) {
            const labels = {
                0: 'A / Button 0',
                1: 'B / Button 1',
                2: 'X / Button 2',
                3: 'Y / Button 3',
                4: 'L1 / LB',
                5: 'R1 / RB',
                6: 'L2 / LT',
                7: 'R2 / RT',
                8: 'Select / Back',
                9: 'Start / Options',
                10: 'LStick Button',
                11: 'RStick Button',
                12: 'D-Pad Up',
                13: 'D-Pad Down',
                14: 'D-Pad Left',
                15: 'D-Pad Right'
            };
            return labels[bIndex] !== undefined ? labels[bIndex] : `Button ${bIndex}`;
        }

        // ローカルストレージからキー設定・ゲームパッド設定・当たり判定色設定ロード
        window.hitboxColorSetting = 'red';
        window.seVolumeSetting = 30; // デフォルト30%
        window.bg3dBrightnessSetting = 70; // デフォルト70%
        try {
            const savedKeys = localStorage.getItem('touhou_kyoukaisen_keys');
            if (savedKeys) {
                keyConfig = Object.assign(keyConfig, JSON.parse(savedKeys));
            }
            const savedSEVolume = localStorage.getItem('touhou_kyoukaisen_se_volume');
            if (savedSEVolume !== null) {
                window.seVolumeSetting = parseInt(savedSEVolume, 10);
            }
            if (window.soundManager) {
                window.soundManager.setVolume(window.seVolumeSetting / 100);
            }
            const savedGamepad = localStorage.getItem('touhou_kyoukaisen_gamepad');
            if (savedGamepad) {
                gamepadConfig = Object.assign(gamepadConfig, JSON.parse(savedGamepad));
            }
            const savedHitboxColor = localStorage.getItem('touhou_kyoukaisen_hitbox_color');
            if (savedHitboxColor) {
                window.hitboxColorSetting = savedHitboxColor;
            }
            const savedMobileBomb = localStorage.getItem('touhou_kyoukaisen_mobile_bomb');
            window.mobileBombSetting = savedMobileBomb || 'button';
            const savedBg3d = localStorage.getItem('touhou_kyoukaisen_bg3d_brightness');
            if (savedBg3d !== null) {
                const parsedBg = parseInt(savedBg3d, 10);
                if (!isNaN(parsedBg)) window.bg3dBrightnessSetting = Math.max(0, Math.min(100, parsedBg));
            }
        } catch (e) { }

        function renderKeyConfig() {
            const container = document.getElementById('key-config-container');
            if (!container) return;
            container.innerHTML = '';

            Object.keys(keyConfig).forEach(action => {
                const row = document.createElement('div');
                row.style.display = 'flex';
                row.style.justifyContent = 'space-between';
                row.style.alignItems = 'center';
                row.style.width = '100%';
                row.style.padding = '6px 12px';
                row.style.background = 'rgba(255, 255, 255, 0.05)';
                row.style.border = '1px solid rgba(255, 255, 255, 0.1)';
                row.style.borderRadius = '4px';
                row.style.boxSizing = 'border-box';

                const label = document.createElement('span');
                label.textContent = keyLabels[action];
                label.style.fontSize = '12px';
                label.style.color = '#e0e0e8';

                const btn = document.createElement('button');
                const val = keyConfig[action] === ' ' ? 'Space' : keyConfig[action];
                btn.textContent = val;
                btn.style.width = '110px';
                btn.style.padding = '4px';
                btn.style.fontSize = '12px';
                btn.style.background = '#151525';
                btn.style.color = '#00ffcc';
                btn.style.border = '1px solid #005544';
                btn.style.borderRadius = '4px';
                btn.style.cursor = 'pointer';
                btn.style.fontWeight = 'bold';

                if (activeConfiguringKey === action) {
                    btn.textContent = '入力待機...';
                    btn.style.background = '#331111';
                    btn.style.color = '#ff8888';
                    btn.style.borderColor = '#ff4444';
                }

                btn.onclick = () => {
                    activeConfiguringGamepadAction = null; // ゲームパッド入力をキャンセル
                    activeConfiguringKey = action;
                    renderKeyConfig();
                    renderGamepadConfig();
                };

                row.appendChild(label);
                row.appendChild(btn);
                container.appendChild(row);
            });
        }

        function renderGamepadConfig() {
            const container = document.getElementById('gamepad-config-container');
            if (!container) return;
            container.innerHTML = '';

            Object.keys(gamepadConfig).forEach(action => {
                const row = document.createElement('div');
                row.style.display = 'flex';
                row.style.justifyContent = 'space-between';
                row.style.alignItems = 'center';
                row.style.width = '100%';
                row.style.padding = '6px 12px';
                row.style.background = 'rgba(255, 255, 255, 0.05)';
                row.style.border = '1px solid rgba(255, 255, 255, 0.1)';
                row.style.borderRadius = '4px';
                row.style.boxSizing = 'border-box';

                const label = document.createElement('span');
                label.textContent = gamepadLabels[action];
                label.style.fontSize = '12px';
                label.style.color = '#e0e0e8';

                const btn = document.createElement('button');
                const bVal = gamepadConfig[action];
                btn.textContent = getGamepadButtonLabel(bVal);
                btn.style.width = '130px';
                btn.style.padding = '4px';
                btn.style.fontSize = '12px';
                btn.style.background = '#151525';
                btn.style.color = '#00ffcc';
                btn.style.border = '1px solid #005544';
                btn.style.borderRadius = '4px';
                btn.style.cursor = 'pointer';
                btn.style.fontWeight = 'bold';

                if (activeConfiguringGamepadAction === action) {
                    btn.textContent = 'ボタン入力待機...';
                    btn.style.background = '#331111';
                    btn.style.color = '#ff8888';
                    btn.style.borderColor = '#ff4444';
                }

                btn.onclick = () => {
                    activeConfiguringKey = null; // キーボード入力をキャンセル
                    activeConfiguringGamepadAction = action;
                    renderKeyConfig();
                    renderGamepadConfig();
                };

                row.appendChild(label);
                row.appendChild(btn);
                container.appendChild(row);
            });
        }

        // キーコンフィグ画面用キーボードキャプチャ
        window.addEventListener('keydown', e => {
            if (activeConfiguringKey) {
                e.preventDefault();
                keyConfig[activeConfiguringKey] = e.key;
                activeConfiguringKey = null;
                renderKeyConfig();
            }
        });

        // 能動的ゲームパッドキーキャプチャ用ポーラ
        setInterval(() => {
            if (!activeConfiguringGamepadAction) return;
            const gamepads = navigator.getGamepads();
            for (let i = 0; i < gamepads.length; i++) {
                const gp = gamepads[i];
                if (gp) {
                    for (let bIndex = 0; bIndex < gp.buttons.length; bIndex++) {
                        if (gp.buttons[bIndex] && gp.buttons[bIndex].pressed) {
                            gamepadConfig[activeConfiguringGamepadAction] = bIndex;
                            activeConfiguringGamepadAction = null;
                            renderKeyConfig();
                            renderGamepadConfig();
                            break;
                        }
                    }
                }
            }
        }, 50);

        function saveKeyConfigAndSettings() {
            const select = document.getElementById('setting-hitbox-color');
            if (select) {
                window.hitboxColorSetting = select.value;
                try {
                    localStorage.setItem('touhou_kyoukaisen_hitbox_color', window.hitboxColorSetting);
                } catch (e) {}
            }
            const mobileBombSelect = document.getElementById('setting-mobile-bomb');
            if (mobileBombSelect) {
                window.mobileBombSetting = mobileBombSelect.value;
                try {
                    localStorage.setItem('touhou_kyoukaisen_mobile_bomb', window.mobileBombSetting);
                } catch (e) {}
            }
            const volumeSlider = document.getElementById('setting-se-volume');
            if (volumeSlider) {
                window.seVolumeSetting = parseInt(volumeSlider.value, 10);
                try {
                    localStorage.setItem('touhou_kyoukaisen_se_volume', window.seVolumeSetting.toString());
                } catch (e) {}
                if (window.soundManager) {
                    window.soundManager.setVolume(window.seVolumeSetting / 100);
                }
            }
            const bgSlider = document.getElementById('setting-bg3d-brightness');
            if (bgSlider) {
                const parsedBg = parseInt(bgSlider.value, 10);
                window.bg3dBrightnessSetting = isNaN(parsedBg) ? 70 : Math.max(0, Math.min(100, parsedBg));
                try {
                    localStorage.setItem('touhou_kyoukaisen_bg3d_brightness', window.bg3dBrightnessSetting.toString());
                } catch (e) {}
            }
            try {
                localStorage.setItem('touhou_kyoukaisen_keys', JSON.stringify(keyConfig));
                localStorage.setItem('touhou_kyoukaisen_gamepad', JSON.stringify(gamepadConfig));
                alert('設定を保存しました！');
                showScreen('screen-menu');
            } catch (e) {
                alert('保存に失敗しました。');
            }
        }
        function updateSEVolumeDisplay(value) {
            const display = document.getElementById('se-volume-value');
            if (display) {
                display.textContent = value + '%';
            }
        }
        function updateBg3dBrightnessDisplay(value) {
            const display = document.getElementById('bg3d-brightness-value');
            if (display) {
                const num = parseInt(value, 10);
                display.textContent = (num <= 0) ? 'OFF' : (num + '%');
            }
        }
        window.updateSEVolumeDisplay = updateSEVolumeDisplay;
        window.updateBg3dBrightnessDisplay = updateBg3dBrightnessDisplay;
        window.saveKeyConfigAndSettings = saveKeyConfigAndSettings;

        function openConfigScreen() {
            showScreen('screen-config');
            renderKeyConfig();
            renderGamepadConfig();
            const volumeSlider = document.getElementById('setting-se-volume');
            if (volumeSlider) {
                volumeSlider.value = window.seVolumeSetting;
            }
            updateSEVolumeDisplay(window.seVolumeSetting);
            const bgSlider = document.getElementById('setting-bg3d-brightness');
            if (bgSlider) {
                bgSlider.value = (window.bg3dBrightnessSetting !== undefined) ? window.bg3dBrightnessSetting : 70;
            }
            updateBg3dBrightnessDisplay((window.bg3dBrightnessSetting !== undefined) ? window.bg3dBrightnessSetting : 70);
            const select = document.getElementById('setting-hitbox-color');
            if (select) {
                select.value = window.hitboxColorSetting || 'red';
            }
            const mobileBombSelect = document.getElementById('setting-mobile-bomb');
            if (mobileBombSelect) {
                mobileBombSelect.value = window.mobileBombSetting || 'button';
            }
        }
        window.openConfigScreen = openConfigScreen;

        function resetKeyConfig() {
            if (confirm('設定をすべて初期化しますか？')) {
                keyConfig = {
                    moveUp: 'ArrowUp',
                    moveDown: 'ArrowDown',
                    moveLeft: 'ArrowLeft',
                    moveRight: 'ArrowRight',
                    slowMove: 'Shift',
                    castSpell: ' ',
                    bomb: 'x',
                    card1: '1',
                    card2: '2',
                    card3: '3',
                    card4: '4',
                    card5: '5',
                    card6: '6'
                };
                gamepadConfig = {
                    slowMove: 7,   // R2
                    castSpell: 3,  // Y
                    bomb: 1,       // B
                    cardPrev: 4,   // L1
                    cardNext: 5,   // R1
                    confirm: 0,    // A
                    pause: 9       // + / Start
                };
                activeConfiguringKey = null;
                activeConfiguringGamepadAction = null;
                renderKeyConfig();
                renderGamepadConfig();

                window.seVolumeSetting = 30;
                try {
                    localStorage.setItem('touhou_kyoukaisen_se_volume', '30');
                } catch (e) {}
                if (window.soundManager) {
                    window.soundManager.setVolume(0.3);
                }
                const volumeSlider = document.getElementById('setting-se-volume');
                if (volumeSlider) {
                    volumeSlider.value = 30;
                }
                updateSEVolumeDisplay(30);
                window.bg3dBrightnessSetting = 70;
                try {
                    localStorage.setItem('touhou_kyoukaisen_bg3d_brightness', '70');
                } catch (e) {}
                const bgSlider = document.getElementById('setting-bg3d-brightness');
                if (bgSlider) {
                    bgSlider.value = 70;
                }
                updateBg3dBrightnessDisplay(70);
            }
        }

        // PLANNINGフェーズ時のカードフォーカス移動
        function moveCardFocus(dir) {
            if (player.hand.length === 0) return;
            focusedCardIndex = (focusedCardIndex + dir + player.hand.length) % player.hand.length;
            renderHand();
        }

        // 新機能: アナログスティック/十字キーの上下操作によるカードの縦移動（改行対応）
        function moveCardFocusVertical(dir) {
            const elements = document.querySelectorAll('.hand-card');
            if (elements.length === 0 || focusedCardIndex < 0 || focusedCardIndex >= elements.length) return;

            const currentRect = elements[focusedCardIndex].getBoundingClientRect();
            const curX = currentRect.left + currentRect.width / 2;
            const curY = currentRect.top + currentRect.height / 2;

            let bestIndex = -1;
            let minDistance = Infinity;

            for (let i = 0; i < elements.length; i++) {
                if (i === focusedCardIndex) continue;
                const rect = elements[i].getBoundingClientRect();
                const targetX = rect.left + rect.width / 2;
                const targetY = rect.top + rect.height / 2;

                if (dir === 1) { // DOWN: 下の行を探す
                    if (targetY > curY + 20) {
                        const dist = Math.abs(targetX - curX);
                        if (dist < minDistance) {
                            minDistance = dist;
                            bestIndex = i;
                        }
                    }
                } else if (dir === -1) { // UP: 上の行を探す
                    if (targetY < curY - 20) {
                        const dist = Math.abs(targetX - curX);
                        if (dist < minDistance) {
                            minDistance = dist;
                            bestIndex = i;
                        }
                    }
                }
            }

            if (bestIndex !== -1) {
                focusedCardIndex = bestIndex;
                renderHand();
            }
        }

        function toggleFocusedCard() {
            if (focusedCardIndex >= 0 && focusedCardIndex < player.hand.length) {
                selectPlayerCard(focusedCardIndex);
            }
        }

        // 仮想フォーカスシステム (メニュー画面でのキーボード・コントローラー操作用)
        let uiFocusElements = [];
        let uiFocusedIndex = -1;

        function scanUIFocusElements() {
            const screens = [
                'screen-menu',
                'screen-deck-list',
                'screen-deck-edit',
                'screen-key-config'
            ];

            let activeScreenId = null;
            const titleScreen = document.getElementById('titleScreen');
            if (titleScreen && titleScreen.style.display !== 'none') {
                for (const id of screens) {
                    const scr = document.getElementById(id);
                    if (scr && !scr.classList.contains('hidden')) {
                        activeScreenId = id;
                        break;
                    }
                }
            }

            // 古いフォーカスのクリア
            uiFocusElements.forEach(el => {
                el.classList.remove('ui-focused');
                el.style.boxShadow = '';
                el.style.transform = '';
                el.style.borderColor = '';
            });

            uiFocusElements = [];
            uiFocusedIndex = -1;

            if (!activeScreenId) return;

            const scr = document.getElementById(activeScreenId);
            if (!scr) return;

            // クエリ対象とするインタラクティブなセレクタ
            const candidates = scr.querySelectorAll('button, [onclick], input, select, .deck-slot, .card-item');
            candidates.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0 && !el.disabled && !el.classList.contains('hidden') && window.getComputedStyle(el).opacity > 0.1) {
                    uiFocusElements.push(el);
                }
            });

            if (uiFocusElements.length > 0) {
                uiFocusedIndex = 0;
                highlightFocusedUIElement();
            }
        }

        function highlightFocusedUIElement() {
            uiFocusElements.forEach((el, idx) => {
                if (idx === uiFocusedIndex) {
                    el.classList.add('ui-focused');
                    el.style.outline = 'none';
                    el.style.border = '1px solid #00ffcc';
                    el.style.boxShadow = '0 0 15px rgba(0, 255, 200, 0.8), inset 0 0 5px rgba(0, 255, 200, 0.4)';
                    el.style.transform = 'scale(1.03)';
                    el.style.transition = 'all 0.15s ease';
                } else {
                    el.classList.remove('ui-focused');
                    el.style.boxShadow = '';
                    el.style.transform = '';
                    el.style.borderColor = '';
                }
            });
        }

        function clickFocusedUIElement() {
            if (uiFocusedIndex >= 0 && uiFocusedIndex < uiFocusElements.length) {
                const el = uiFocusElements[uiFocusedIndex];
                if (el && !el.disabled) {
                    el.click();
                    setTimeout(scanUIFocusElements, 100);
                }
            }
        }

        function moveUIFocus2D(dx, dy) {
            if (uiFocusElements.length === 0 || uiFocusedIndex < 0) return;

            const currentEl = uiFocusElements[uiFocusedIndex];
            const currentRect = currentEl.getBoundingClientRect();
            const curX = currentRect.left + currentRect.width / 2;
            const curY = currentRect.top + currentRect.height / 2;

            let bestIndex = -1;
            let minDistance = Infinity;

            for (let i = 0; i < uiFocusElements.length; i++) {
                if (i === uiFocusedIndex) continue;

                const rect = uiFocusElements[i].getBoundingClientRect();
                const targetX = rect.left + rect.width / 2;
                const targetY = rect.top + rect.height / 2;

                const diffX = targetX - curX;
                const diffY = targetY - curY;

                if (dx > 0 && diffX < 10) continue;
                if (dx < 0 && diffX > -10) continue;
                if (dy > 0 && diffY < 10) continue;
                if (dy < 0 && diffY > -10) continue;

                const dist = Math.sqrt(diffX * diffX + diffY * diffY) +
                    (dx !== 0 ? Math.abs(diffY) * 1.5 : Math.abs(diffX) * 1.5);

                if (dist < minDistance) {
                    minDistance = dist;
                    bestIndex = i;
                }
            }

            if (bestIndex !== -1) {
                uiFocusedIndex = bestIndex;
                highlightFocusedUIElement();
            }
        }

        function showScreen(screenId) {
            document.querySelectorAll('.selection-group').forEach(s => s.classList.add('hidden'));
            const screen = document.getElementById(screenId);
            if (screen) screen.classList.remove('hidden');

            setCardMakerScreenActive(screenId === 'screen-card-maker');

            const logo = document.getElementById('gameLogo');
            if (logo) {
                if (screenId === 'screen-menu') {
                    logo.classList.remove('hidden');
                } else {
                    logo.classList.add('hidden');
                }
            }

            activeConfiguringKey = null;
            activeConfiguringGamepadAction = null;
            if (typeof renderShipSelectors === 'function') {
                renderShipSelectors();
            }
            setTimeout(scanUIFocusElements, 100);
        }

        function setCardMakerScreenActive(active) {
            const titleScreen = document.getElementById('titleScreen');
            if (titleScreen) {
                titleScreen.classList.toggle('card-maker-active', active);
            }
            const gameContainer = document.getElementById('gameContainer');
            if (gameContainer) {
                gameContainer.classList.toggle('card-maker-active', active);
            }
        }

        function showBattleSetup() {
            showScreen('screen-battle-setup');
            renderSetupDeckList();
            selectDifficulty(cpuDifficulty);
        }

        function renderSetupDeckList() {
            const container = document.getElementById('setup-deck-list-container');
            if (!container) return;
            container.innerHTML = '';

            if (decks.length === 0) {
                container.innerHTML = '<p style="color:#888a9e; font-size:12px; margin-top:10px; text-align:center;">デッキがありません。デッキ構築で作成してください。</p>';
                return;
            }

            decks.forEach((deck, idx) => {
                const div = document.createElement('div');
                const isSelected = (idx === selectedDeckIndex);
                div.className = isSelected ? 'deck-card selected-deck-card' : 'deck-card';
                div.style.padding = '6px 12px';
                div.style.fontSize = '12px';
                div.style.cursor = 'pointer';
                div.style.border = isSelected ? '1px solid #00ffcc' : '1px solid rgba(255,255,255,0.1)';

                div.onclick = () => {
                    selectedDeckIndex = idx;
                    try {
                        localStorage.setItem('touhou_kyoukaisen_selected_deck_index', selectedDeckIndex.toString());
                    } catch (e) { }
                    renderSetupDeckList();
                };

                div.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong style="color:#ffb3b3; font-size:14px;">${deck.name}</strong>
                        ${isSelected ? '<span style="color:#00ffcc; font-size:9px; font-weight:bold;">SELECTED</span>' : '<span style="color:#666; font-size:9px;">選択する</span>'}
                    </div>
                    <div style="margin-top:4px; font-size:10px; color:#aaa; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:left;">
                        アクティブ: ${deck.active.map(id => defaultCards.active.find(c => c.id === id)?.name.replace('【A】', '')).join(', ')}
                    </div>
                `;
                container.appendChild(div);
            });
            setTimeout(scanUIFocusElements, 100);
        }

        function selectDifficulty(diff) {
            cpuDifficulty = diff;
            window.cpuDifficulty = diff;
            window.currentDifficulty = diff;

            const buttons = document.querySelectorAll('.diff-btn');
            buttons.forEach(btn => {
                btn.classList.remove('active');
                if (btn.textContent === diff) {
                    btn.classList.add('active');
                }
            });

            const desc = document.getElementById('setup-diff-desc');
            if (desc) {
                if (diff === 'EASY') {
                    desc.textContent = '初級者向け。CPUの動きが緩慢になり、弾幕も避けやすくなります。';
                    desc.style.color = '#55ff55';
                } else if (diff === 'NORMAL') {
                    desc.textContent = '中級者向け。標準的な難易度で、熱い駆け引きを楽しめます。';
                    desc.style.color = '#00ffcc';
                } else if (diff === 'HARD') {
                    desc.textContent = '上級者向け。CPUの動きが活発になり、弾幕の間隔が20%短縮されます！';
                    desc.style.color = '#ff66ff';
                } else if (diff === 'LUNATIC') {
                    desc.textContent = '狂気の難易度。極限のCPU速度と、間隔40%短縮された圧倒的密度の弾幕の嵐！';
                    desc.style.color = '#ff3366';
                }
            }
        }

        function startGame() {
            resetZoom();
            setCardMakerScreenActive(false);
            document.getElementById('titleScreen').style.display = 'none';
            isGameRunning = true;
            initBattle();
            lastTime = performance.now(); // デルタタイムのリセット
            timeAccumulator = 0;
            startGameLoop();
        }

        function createNewDeck() {
            editingDeckIndex = -1;
            // 初期状態にデフォルトで使いやすいカードをセットして、操作を劇的に楽にする
            currentEditingDeck = {
                name: `カスタムデッキ ${decks.length + 1}`,
                active: ["a1", "a9", "a3", "a6", "a7", "a8"], // クロスカーブ、スパイラルも標準で入る
                ability: ["ab1", "ab2", "ab3", "ab4", "ab5", "ab6"], // デフォルトアビリティ
                passive: ["p1", "p2", "p3"]
            };
            showScreen('screen-deck-edit');
            const nameInput = document.getElementById('deck-name-input');
            if (nameInput) nameInput.value = currentEditingDeck.name;
            renderDeckEdit();
        }

        function editDeck(index) {
            editingDeckIndex = index;
            const originalDeck = decks[index];
            currentEditingDeck = {
                name: originalDeck.name,
                active: [...originalDeck.active],
                ability: originalDeck.ability ? [...originalDeck.ability] : ["ab1", "ab2", "ab3", "ab4", "ab5", "ab6"],
                passive: [...originalDeck.passive]
            };
            showScreen('screen-deck-edit');
            const nameInput = document.getElementById('deck-name-input');
            if (nameInput) nameInput.value = currentEditingDeck.name;
            renderDeckEdit();
        }

        function renderDeckEdit() {
            const actContainer = document.getElementById('active-slots');
            const abiContainer = document.getElementById('ability-slots');
            const pasContainer = document.getElementById('passive-slots');
            actContainer.innerHTML = '';
            abiContainer.innerHTML = '';
            pasContainer.innerHTML = '';

            // アクティブスロット生成 (6個)
            for (let i = 0; i < 6; i++) {
                const slot = document.createElement('div');
                const cardId = currentEditingDeck.active[i];
                const cardData = defaultCards.active.find(c => c.id === cardId);

                slot.className = cardData ? 'deck-slot filled' : 'deck-slot';
                slot.innerHTML = cardData
                    ? `<span style="font-size:10px;color:#00ffff;">枠 ${i + 1} (コスト:${cardData.cost})</span><span style="margin-top:4px;">${cardData.name.replace('【A】', '')}</span>`
                    : `<span>スロット ${i + 1}<br>(未設定)</span>`;

                slot.onclick = () => openCardSelector('active', i);
                actContainer.appendChild(slot);
            }

            // アビリティスロット生成 (6個)
            for (let i = 0; i < 6; i++) {
                const slot = document.createElement('div');
                const cardId = currentEditingDeck.ability ? currentEditingDeck.ability[i] : null;
                const cardData = defaultCards.ability.find(c => c.id === cardId);

                slot.className = cardData ? 'deck-slot filled' : 'deck-slot';
                slot.innerHTML = cardData
                    ? `<span style="font-size:10px;color:#ffcc00;">枠 ${i + 1}</span><span style="margin-top:4px;">${cardData.name.replace('【急】', '')}</span>`
                    : `<span>スロット ${i + 1}<br>(未設定)</span>`;

                slot.onclick = () => openCardSelector('ability', i);
                abiContainer.appendChild(slot);
            }

            // パッシブスロット生成 (3個)
            for (let i = 0; i < 3; i++) {
                const slot = document.createElement('div');
                const cardId = currentEditingDeck.passive[i];
                const cardData = defaultCards.passive.find(c => c.id === cardId);

                slot.className = cardData ? 'deck-slot filled' : 'deck-slot';
                slot.innerHTML = cardData
                    ? `<span style="font-size:10px;color:#aaffaa;">枠 ${i + 1}</span><span style="margin-top:4px;">${cardData.name.replace('【P】', '')}</span>`
                    : `<span>スロット ${i + 1}<br>(未設定)</span>`;

                slot.onclick = () => openCardSelector('passive', i);
                pasContainer.appendChild(slot);
            }

            checkDeckValid();
        }

        function openCardSelector(type, index) {
            activeSelectSlotType = type;
            activeSelectSlotIndex = index;

            const modal = document.getElementById('card-selector-modal');
            const container = document.getElementById('selector-cards-container');
            const title = document.getElementById('selector-modal-title');

            title.textContent = type === 'active' ? `アクティブカード選択 (スロット ${index + 1})` : (type === 'ability' ? `アビリティカード選択 (スロット ${index + 1})` : `パッシブカード選択 (スロット ${index + 1})`);
            container.innerHTML = '';

            const list = type === 'active' ? defaultCards.active : (type === 'ability' ? defaultCards.ability : defaultCards.passive);
            const currentEquipped = type === 'active' ? currentEditingDeck.active : (type === 'ability' ? currentEditingDeck.ability : currentEditingDeck.passive);

            // クリア用オプション
            const clearItem = document.createElement('div');
            clearItem.className = 'selector-card-item';
            clearItem.style.borderColor = '#ff5555';
            clearItem.innerHTML = `
                <span class="item-name" style="color:#ff8888; font-weight:bold;">外す</span>
                <span class="item-desc" style="color:#aaa;">スロットを空にします</span>
            `;
            clearItem.onclick = () => selectCard(null);
            container.appendChild(clearItem);

            list.forEach(card => {
                const isEquippedElsewhere = currentEquipped && currentEquipped.includes(card.id) && currentEquipped[index] !== card.id;
                const item = document.createElement('div');
                item.className = isEquippedElsewhere ? 'selector-card-item disabled' : 'selector-card-item';

                let statsHtml = '';
                if (type === 'active') {
                    statsHtml = `<div class="item-stats">持続:${card.duration}s 間隔:${card.interval}s <span style="color:#00ffff; font-weight:bold;">(コスト: ${card.cost})</span></div>`;
                }

                item.innerHTML = `
                    <span class="item-name">${card.name}</span>
                    <span class="item-desc">${card.desc}</span>
                    ${statsHtml}
                `;

                if (!isEquippedElsewhere) {
                    item.onclick = () => selectCard(card.id);
                }
                container.appendChild(item);
            });

            modal.classList.remove('hidden');
        }

        function selectCard(cardId) {
            if (activeSelectSlotType === 'active') {
                currentEditingDeck.active[activeSelectSlotIndex] = cardId || "";
            } else if (activeSelectSlotType === 'ability') {
                if (!currentEditingDeck.ability) currentEditingDeck.ability = [];
                currentEditingDeck.ability[activeSelectSlotIndex] = cardId || "";
            } else {
                currentEditingDeck.passive[activeSelectSlotIndex] = cardId || "";
            }
            closeCardSelector();
            renderDeckEdit();
        }

        function closeCardSelector() {
            document.getElementById('card-selector-modal').classList.add('hidden');
        }

        function checkDeckValid() {
            const isActFull = currentEditingDeck.active.every(v => v !== "");
            const isPasFull = currentEditingDeck.passive.every(v => v !== "");
            
            let totalCost = 0;
            currentEditingDeck.active.forEach(cardId => {
                const card = defaultCards.active.find(c => c.id === cardId);
                if (card) totalCost += (card.cost || 0);
            });
            
            const costLimit = 20;
            const isCostOk = totalCost <= costLimit;
            
            document.getElementById('save-deck-btn').disabled = !(isActFull && isPasFull && isCostOk);

            const costEl = document.getElementById('deck-total-cost');
            if (costEl) {
                costEl.textContent = `アクティブカード総コスト: ${totalCost} / ${costLimit}`;
                costEl.style.color = isCostOk ? '#00ffff' : '#ff5555';
            }
        }

        function saveDeck() {
            const nameInput = document.getElementById('deck-name-input');
            let deckName = nameInput ? nameInput.value.trim() : "";
            if (deckName === "") {
                deckName = editingDeckIndex >= 0 ? decks[editingDeckIndex].name : `カスタムデッキ ${decks.length + 1}`;
            }
            currentEditingDeck.name = deckName;

            if (editingDeckIndex >= 0) {
                // 上書き編集
                decks[editingDeckIndex] = currentEditingDeck;
                selectedDeckIndex = editingDeckIndex;
            } else {
                // 新規作成
                decks.push(currentEditingDeck);
                selectedDeckIndex = decks.length - 1; // 自動選択
            }

            try {
                localStorage.setItem('touhou_kyoukaisen_decks', JSON.stringify(decks));
                localStorage.setItem('touhou_kyoukaisen_selected_deck_index', selectedDeckIndex.toString());
            } catch (e) { }

            showScreen('screen-deck-list');
            renderDeckList();
        }

        function selectDeck(index) {
            selectedDeckIndex = index;
            try {
                localStorage.setItem('touhou_kyoukaisen_selected_deck_index', selectedDeckIndex.toString());
            } catch (e) { }
            renderDeckList();
        }

        function renderDeckList() {
            const container = document.getElementById('deck-list-container');
            container.innerHTML = '';
            if (decks.length === 0) {
                container.innerHTML = '<p style="color:#888a9e; font-size:14px; margin-top:20px;">デッキがありません。</p>';
                return;
            }
            decks.forEach((deck, idx) => {
                const div = document.createElement('div');
                const isSelected = (idx === selectedDeckIndex);
                div.className = isSelected ? 'deck-card selected-deck-card' : 'deck-card';

                div.onclick = (e) => {
                    // 削除ボタンや編集ボタンなどのボタン類がクリックされたときは選択処理を行わない
                    if (e.target.tagName.toLowerCase() === 'button') return;
                    selectDeck(idx);
                };

                div.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <strong style="color:#ffb3b3; font-size:16px;">${deck.name}</strong>
                        ${isSelected ? '<span style="color:#00ffcc; font-size:10px; font-weight:bold; border:1px solid #00ffcc; padding:2px 6px; border-radius:4px; box-shadow: 0 0 8px rgba(0,255,200,0.5);">使用中</span>' : '<span style="color:#666; font-size:10px;">選択する</span>'}
                    </div>
                    <div style="margin-top:6px;">
                        <span style="font-size: 12px; color: #aaa;">アクティブ: ${deck.active.map(id => defaultCards.active.find(c => c.id === id)?.name.replace('【A】', '')).join(', ')}</span><br>
                        <span style="font-size: 12px; color: #ffcc00;">アビリティ: ${deck.ability ? deck.ability.map(id => defaultCards.ability.find(c => c.id === id)?.name.replace('【急】', '')).join(', ') : '未装備'}</span><br>
                        <span style="font-size: 12px; color: #99a;">パッシブ: ${deck.passive.map(id => defaultCards.passive.find(c => c.id === id)?.name.replace('【P】', '')).join(', ')}</span>
                    </div>
                    <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:4px;">
                        <button class="deck-card-btn" onclick="editDeck(${idx})" style="padding:4px 10px; font-size:11px; margin-top:6px; background: linear-gradient(135deg, #004455 0%, #001122 100%); border-color: #00ffcc; color: #00ffff;">編集</button>
                        <button class="deck-card-btn" onclick="deleteDeck(${idx})" style="padding:4px 10px; font-size:11px; margin-top:6px;">削除</button>
                    </div>
                `;
                container.appendChild(div);
            });
            setTimeout(scanUIFocusElements, 100);
        }

        function deleteDeck(index) {
            if (confirm("このデッキを削除しますか？")) {
                decks.splice(index, 1);
                if (selectedDeckIndex >= decks.length) {
                    selectedDeckIndex = Math.max(0, decks.length - 1);
                }
                try {
                    localStorage.setItem('touhou_kyoukaisen_decks', JSON.stringify(decks));
                    localStorage.setItem('touhou_kyoukaisen_selected_deck_index', selectedDeckIndex.toString());
                } catch (e) { }
                renderDeckList();
            }
        }

        // ==========================================
        // ゲームコアロジック (戦闘システム拡張)
        // ==========================================
        const canvas = document.getElementById('gameCanvas');
        window.canvas = canvas;
        const ctx = canvas.getContext('2d');
        window.ctx = ctx;
        const PLAY_WIDTH = 768;
        window.PLAY_WIDTH = PLAY_WIDTH;

        // ==========================================
        // 画像リソース
        // ==========================================
        // 弾アセット画像プリロード
        const bulletImgNames = [
            'knife', 'kome', 'marutama', 'ohuda', 'ootama', 'poihuru', 'star', 'uroko', 'virus', 'onmyoutama', 'sword',
            'b_knife', 'b_marutama', 'b_ohuda', 'b_poihuru', 'b_star', 'b_uroko',
            'dangan', 'kunai1', 'kunai2', 'tyoudan', 'normal',
            'onryou_red', 'onryou_blue', 'onryou_green', 'onryou_yellow',
            'onryou_light_red', 'onryou_light_blue', 'onryou_light_green', 'onryou_light_yellow',
            'mahoujin', 'mahoujin64', 'mahoujin128'
        ];
        window.bulletImages = {};
        bulletImgNames.forEach(name => {
            const img = new Image();
            img.src = `${name}.png`;
            window.bulletImages[name] = img;
            window.bulletImages[`${name}.png`] = img;
        });
        window.bulletImages['onmyoudama'] = window.bulletImages['onmyoutama'];
        window.bulletImages['onmyoudama.png'] = window.bulletImages['onmyoutama'];
        window.bulletImages['grain'] = window.bulletImages['kome'];
        window.bulletImages['butterfly'] = window.bulletImages['tyoudan'];
        window.bulletImages['mahoujin_64'] = window.bulletImages['mahoujin64'];
        window.bulletImages['mahoujin_64.png'] = window.bulletImages['mahoujin64'];
        window.bulletImages['mahoujin_128'] = window.bulletImages['mahoujin128'];
        window.bulletImages['mahoujin_128.png'] = window.bulletImages['mahoujin128'];
        window.bulletImages['魔法陣'] = window.bulletImages['mahoujin'];
        window.bulletImages['魔法陣64'] = window.bulletImages['mahoujin64'];
        window.bulletImages['魔法陣128'] = window.bulletImages['mahoujin128'];

        // 怨霊アニメーションフレームの管理 (4色 × 4コマ 32x32px)
        window.onryouFrames = { red: [], blue: [], green: [], yellow: [] };
        const onryouMasterImg = new Image();
        onryouMasterImg.src = 'onryou.png';
        window.bulletImages['onryou'] = onryouMasterImg;
        window.bulletImages['onryou.png'] = onryouMasterImg;

        // 偶像型（埴輪弾）画像プリロード
        const HANIWA_IMAGE_URL = 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgU_owdpJrMdJp5UzfYgWeCxCh_ZBW61L0ZoZS0pVC9uI8j4ozg556X8EwuoNHZR92g7GscB6K8Kay6pDZag6st3D0iSBqjdTMTgTWB5tkfOQnucqiy8biP9JSCLD7ccCxjewkCh6nN4R4/s400-rw/haniwa.png';
        const haniwaImg = new Image();
        haniwaImg.referrerPolicy = 'no-referrer';
        haniwaImg.src = HANIWA_IMAGE_URL;
        window.haniwaImg = haniwaImg;
        window.HANIWA_IMAGE_URL = HANIWA_IMAGE_URL;
        window.bulletImages['haniwa'] = haniwaImg;
        window.bulletImages['haniwa.png'] = haniwaImg;
        window.bulletImages['idol'] = haniwaImg;
        window.bulletImages['doguu'] = haniwaImg;

        function initOnryouFrames() {
            if (!onryouMasterImg.complete || onryouMasterImg.naturalWidth <= 0) return;
            const colors = [
                { key: 'red', startX: 0, startY: 0 },
                { key: 'blue', startX: 128, startY: 0 },
                { key: 'green', startX: 0, startY: 32 },
                { key: 'yellow', startX: 128, startY: 32 }
            ];
            colors.forEach(col => {
                window.onryouFrames[col.key] = [];
                for (let i = 0; i < 4; i++) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 32;
                    canvas.height = 32;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(onryouMasterImg, col.startX + i * 32, col.startY, 32, 32, 0, 0, 32, 32);
                    window.onryouFrames[col.key].push(canvas);
                }
                window.bulletImages[`onryou_${col.key}`] = window.onryouFrames[col.key][0];
                window.bulletImages[`onryou_${col.key}.png`] = window.onryouFrames[col.key][0];
            });
            // エイリアス（通常怨霊）
            window.bulletImages['onryou_r'] = window.bulletImages['onryou_red'];
            window.bulletImages['onryou_b'] = window.bulletImages['onryou_blue'];
            window.bulletImages['onryou_g'] = window.bulletImages['onryou_green'];
            window.bulletImages['onryou_y'] = window.bulletImages['onryou_yellow'];
            window.bulletImages['赤怨霊'] = window.bulletImages['onryou_red'];
            window.bulletImages['青怨霊'] = window.bulletImages['onryou_blue'];
            window.bulletImages['緑怨霊'] = window.bulletImages['onryou_green'];
            window.bulletImages['黄怨霊'] = window.bulletImages['onryou_yellow'];
            window.bulletImages['怨霊'] = window.bulletImages['onryou_red'];

            // エイリアス（光式怨霊）
            window.bulletImages['l_onryou_red'] = window.bulletImages['onryou_light_red'];
            window.bulletImages['l_onryou_blue'] = window.bulletImages['onryou_light_blue'];
            window.bulletImages['l_onryou_green'] = window.bulletImages['onryou_light_green'];
            window.bulletImages['l_onryou_yellow'] = window.bulletImages['onryou_light_yellow'];
            window.bulletImages['光式赤怨霊'] = window.bulletImages['onryou_light_red'];
            window.bulletImages['光式青怨霊'] = window.bulletImages['onryou_light_blue'];
            window.bulletImages['光式緑怨霊'] = window.bulletImages['onryou_light_green'];
            window.bulletImages['光式黄怨霊'] = window.bulletImages['onryou_light_yellow'];
            window.bulletImages['光式怨霊'] = window.bulletImages['onryou_light_red'];
            window.bulletImages['onryou_light'] = window.bulletImages['onryou_light_red'];
            window.bulletImages['l_onryou'] = window.bulletImages['onryou_light_red'];
        }
        if (onryouMasterImg.complete && onryouMasterImg.naturalWidth > 0) {
            initOnryouFrames();
        } else {
            onryouMasterImg.onload = initOnryouFrames;
        }

        // パレット弾（pallets/*.png 全218種）プリロード
        const paletteBulletFiles = [
            "aquaamulet","aquaarrow","aquabig","aquadiamond","aquaeye","aquagun","aquaknife","aquakunai","aquakunai2","aqualaser","aquanormal","aquaorb","aquascale","aquasimple","aquastar",
            "blueamulet","bluearrow","bluebig","bluebig2","bluediamond","blueeye","bluegun","blueheart","blueknife","bluekunai","bluekunai2","bluelaser","bluenormal","blueorb","bluescale","bluesimple","bluestar",
            "cobaltamulet","cobaltbig","cobaltdiamond","cobalteye","cobaltgun","cobaltkunai","cobaltkunai2","cobaltlaser","cobaltnormal","cobaltorb","cobaltscale","cobaltstar",
            "crimamulet","crimbig","crimdiamond","crimeye","crimgun","crimkunai","crimkunai2","crimlaser","crimnormal","crimorb","crimscale","crimstar",
            "cyanamulet","cyanbig","cyandiamond","cyaneye","cyangun","cyankunai","cyankunai2","cyanlaser","cyannormal","cyanorb","cyanscale","cyanstar",
            "glayarrow","glayheart","glayknife","glaysimple",
            "goldamulet","goldbig","golddiamond","goldeye","goldgun","goldkunai","goldkunai2","goldlaser","goldnormal","goldorb","goldscale","goldstar",
            "greenamulet","greenarrow","greenbig","greenbig2","greendiamond","greeneye","greengun","greenheart","greenknife","greenkunai","greenkunai2","greenlaser","greennormal","greenorb","greenscale","greensimple","greenstar",
            "heart",
            "limeamulet","limebig","limediamond","limeeye","limegun","limekunai","limekunai2","limelaser","limenormal","limeorb","limescale","limestar",
            "oliveamulet","olivebig","olivediamond","oliveeye","olivegun","oliveknife","olivekunai","olivekunai2","olivelaser","olivenormal","oliveorb","olivescale","olivestar",
            "orangeamulet","orangebig","orangediamond","orangeeye","orangegun","orangekunai","orangekunai2","orangelaser","orangenormal","orangeorb","orangescale","orangestar",
            "pinkamulet","pinkbig","pinkdiamond","pinkeye","pinkgun","pinkheart","pinkknife","pinkkunai","pinkkunai2","pinklaser","pinknormal","pinkorb","pinkscale","pinksimple","pinkstar",
            "purpleamulet","purplearrow","purplebig","purplediamond","purpleeye","purplegun","purpleheart","purplekunai","purplekunai2","purplelaser","purplenormal","purpleorb","purplescale","purplestar",
            "redamulet","redarrow","redbig","redbig2","reddiamond","redeye","redgun","redheart","redknife","redkunai","redkunai2","redlaser","rednormal","redorb","redscale","redsimple","redsmall","redstar",
            "whiteamulet","whitearrow","whitebig","whitediamond","whiteeye","whitegun","whiteheart","whiteknife","whitekunai","whitekunai2","whitelaser","whitenormal","whiteorb","whitescale","whitesimple","whitestar",
            "yellowamulet","yellowarrow","yellowbig","yellowbig2","yellowdiamond","yelloweye","yellowgun","yellowheart","yellowkunai","yellowkunai2","yellowlaser","yellownormal","yelloworb","yellowscale","yellowsimple","yellowstar"
        ];
        window.paletteBulletNames = [...paletteBulletFiles];
        window.inlineLaserDataUris = {
            "aqualaser": "data:image/png;base64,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",
            "bluelaser": "data:image/png;base64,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",
            "cobaltlaser": "data:image/png;base64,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",
            "crimlaser": "data:image/png;base64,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",
            "cyanlaser": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAEACAYAAAC6UvZOAAAPvElEQVR4AbSZy64kx3GGI6u6e87hXOjReBaGAQuydxQMQ/DSsGEYfgU9hjeGvB++h59AegBD8EaABViC9lpQAkEIWggYUsPhXM6luzL1f5mVVVkVRXTPQs2MzMi4/HHJrOo+w862PikFJ96SyWgbIIQk3XJsyWSxDSDFpePPBKB6f/jjH/f/8dVXT16I4E2yrax8BjL85Cc/2R9+8A//9ezjJ6//6jsfv77+xx/86F9/9rP+MgBZPX706Krvun/q+2B4PTgc/sXsi91WFp1tfN68fRtDCFcPpMNgsHR19/KhP9pRr2U5vvu97/3zfr//9ycSR1Efun97/NfP/06sGwRwwp3ZoQp7McrGhqEHS7vl2ASQya7rZhUAYbcDS6rlmK2q/NNPqTVnUJUAXO92V/bpp+iqZV6rTd7UKVnc48QeA/juQX/Ffk3o1zKTwyNRlhMSfkjpOgtW0yZA3/cTAPb0ox/CQ/g1OYAffvJJUAoZAGWQBxmkEJ+KdQMbJ1QGH+OEMwZkYKF7lsFX1uhXIm07expCMN0HAyQE8SFwr6RcDgfw8vnzoJv3LARcLT8LAZh+9xzd0t3MAWDQdf1fdM1F6jpl0PeX9eDN48+CPlMTOyF2IVi/6z5+8/hxsNUH/UpkemrtSQiBxHOKIcgspcsyuPn8aRBip0927vMGUfjLm88/h5FkHoKeNzOXHgUL0xYwbf5W5IYD+O6jRyF04Ts4cYwlA8yCoVsjoFnIbq6vQ9K3Ap1HAUDfa1ZC6JC15ADuXr7M7SMDDOVngf8kZb8mB4BBCME4OkrAYNcHnUyyuwcvg60+6Beie5WggEYGStww+EgWIQS7/+r6PMCzw0E9SNZ3PTgZgLez8xQogwCsE90LIIRge2k0MkB9kwA+GY4MNiO7XHgpEnWf8yg6wAs3zw7g5uamw5GoNBFT9klne9zvYRFN5ACqBmeUewnwoqmnb76BlWQe2Mw7cdfX15Os154NXmTw+EMykG9uIABkw/6024EFOxH6aQNTjYiOdWtQddhVavVZ9rDXtROH4qATAASSyKoOvhJ2lc/r/nB4lBlNKCGxgtJ8OHCnxMyj6ifJ/qP9EzbUjRKiHONymXEoqCfqJm5kdiHUjHMTca5G14/2XI/RsixVV3aadd5dCAUDJQDsQgjWBf8Fi421nxBC/hbGEcKZcrgHZvtDawvfMbUU0m4vkCxCCQiktCzEeL4HepazEU5EhzKaJgHn7MROgyDTJjMh5kYBQOoQvJxRny8hmk1nDToZ9LiKxE86bfPAJjN1CqmbSkCJMzTqz2cgwwPpKpoBwEoZyGKXMrhspoHNtMlMV24bUXGGOmM2018RFwBYymniQmQIMOMT7PwpEIV0cQKkk2PhtUsJVpJ5oJ934vStdpBp/mVSrSejZDk7mU1j0k0SK0akvgaSzQUAIfQyzBkAQgSIskSIUE+EbtpkRnUGC5lFCYEoZ1N55wFk9ADjXiDAQICAqCfyPICcd0mxenngCED1qg+aVNPAZtrAhJiuBJJ7gBJn1vyu7co1x64SusrnNVraB6WPgix66/RfVuk3QrmlZVfmrizzrOgEzRmEUdyPq34A7id2ZByA6s9njaI6gtgFJPOjPvpP2dW9dSnsQxcWGWRXlSW5fx/Y6hNDaSJR+xG/k00nUC05O63TQDdtYIIyQFjTR8ae1aTLazNNukkWLL8TWwVgaq7FFM9nIKtD6LrcgwraiwFAp3K+BynYFR2nB/LLQ47WBeYLTkEeOzWcIbaMnZagrPSc5PK0nUZbahVeE420qwAj4ovOlxBCyEY4tQB9D2S4oImmHihdzCsAvIDZZnCYSm2gLIspfYQxTlmgaWed6Wvf1JgL3spmGUD1WvsJ8tbjeAFA6A5ksGu9xYegyS47xpxun+3niRJCF85noMfZyFbPvsXmPzmrAnMf10QsuIlkoItjlUIoNaBvyQPIrpNxV9KYbLkHZDEJRqYb18XS914cQqcSyGdhqgNe7i3oP1MGrSl8J9AQwsraPIAuknWdz4D2A7RG8JbBJgAcKnGH9c209vcZYMEpsLYEAM1tZfAugxCCbTURANv4OADS3G8Y5h7oD6+1ygGEEPIvjFo7K06AXlaCrDHWshj8+bsQjJtuXBcLxkRuyb2KRg8HgNNWw3IPRqd2cQAoiQZQS5QVUK7IAWDk3t1yAlSLGw4AC0poo8PzeKNbkwPAmHq3DclvqXEAmJAuQC1hmN9WS//tZ4ESVnaLL9tWB3C7zzwAbXT4D+oBqPrTR69UmwgZQDlCMyFvtoXdirZpKHMnr1HWGfBFU3Xym4YDQMOtY10TJ7SWbQKsjdiTAeuaHABpIlyXgAzdWQAMqjEOlXrbKsD8RcLh23qAjgAtEazdZz4o2iBuTRK54QCI8u0UzgNgsW5g3QOMviWXgSl9DLfINj4bAPP9r5HruuHvTyHqJ8W3RUe+BtnIIBjdr1HrepLnRQAYQdWxrsgg4SzGRgamIrZp4TluHABRatT1im70m5ZNAHqwRTR48hyZTYB15Lo33RFbfRwAelLdotIZLGZyAETbSh9ZvCQDImO8Rejm2IVzGWAUpdsidFItxibAVnRkHwSwzuBiAM567Vz3F2XAO0f/k1YPVHKU8hfdogX+ccb5KBuevpaQpc1jlHE7MEoS1LTrWmVSLYY7hahnkYZtEbqFtzYOwJTmljMysrDVxwGQMvVuURL4yt83McmCaFuETurFcBlgtOWM7KIeYNQeX8unS0qIMiLaFsVF8mWzWQINbCPDI0vFZzFvAlQHnCoho7yFtzabAFvpIzOVZ6vPJgDRcGgJ2UUl0KjWseUvLoFoW5Q+pIQtgIsyoIR7NWqLLstAr6S27pbXP5MJejn8Keiv05PSGFaEjL9ql+628TQKAEP+GaAlZCkKdYXgM5BR0ltpkwS+8vcZ6N8TLQpkiyymtb8H8Cazz5bOl5CibUVHRlkzXOEcgP6pRkOmqjc3rlmlKF7N7ACqU3sC8Fmu3jS+mfUAatQxDptlJOmyVzM5ANI8NmnnyOMeXeOb2U2Ak9otn2xf11Nlsts8OYCkUxhUa9Ta0lEydLNr4RwAYaOiQUlrJcpCV9zm2QHgcOIqN84ZbJTNroVzALKz7NAAADpoj664zfMGQDIahlNLBUDdnX0z5wBwwpiVTCD4Cpq9mmkDIBodzyehzvMMQOyTTqbxzawDoNM1g6S6IbJAhi57NZMD4Lre56ucjMiFUs4KXeObWQdAlFJvFJtGikYW2mSndvIA0vKdoGUx/NuwqB1AUvqnYbCTGkjjKiFDV9zm2QGg4ruAPy449UIp/2pFtyYHQKOIHvXsR2VRKOWM0J0FoFHlca4NLCsydGcByrnH3HX4SiddoiQ6CxBpoi5QSV1AYxlcpCT+LEA20CkkgVTiDpy0v+xppHmnQeWW2ivIIDl8DtBM/hQUKakMjFsSpE6WQ228xToAU6OSSoiqd0GSASifxXAAGNGsvJJNpQzgL7QDoFFx7AHNgzIYvzh8Bf7b2YikHizSp5yTfrNqXeSvjcuAIEnRBnpR02eVzLTKZzEcgFpt9GBKXU65BEVPAl14a+MBcFAJA+tIBcw3UP6+BykOt2lIFhUx6vLEvOpK09gYb3FqyWWg9O9SPBkZRKWcxiySsgox3rXO8A5AxygARayO46qULKako8Btpg2AJACVMDrKSdkIsJzCu9m1cB4gphtTugO1q4QogkeW4gUZqOY5AzVRTqRuqWRwU+LOs8sgxnibBjWRDAQQM8V8Nyyl86cQLN2rkbJNWuSofzMY1A9TKSlF/gqYw4vrzDS3I9ptUvQkJ/ngZ4XXJZeuNYV3JcjsHgCiJiFAMYORjZ3PQA4qQenjJDQtuYlWwM4DhJROSV6FFFWOkb2aiY60W/IlxFhKUB8G3YeoFUriBXr+Kivre8NJUXPkcTWtFwKkexlarKnLMYq4SOqM++Z3JYRYSohkkUluWpMA0bX1w28BHHO60vJnXgpqpHjdKlMTz59CHNKJF+uglyt0Gtd0Olk8qZOANeQySEk90P+0VDNJpNDokIKu+cjXxQGETj9G9DDNPYg20ANRMOmq57g6AHX8pCwUOekkCrE3NVEY599IIemFqFuHk8CsrGqkvAPNGSPXxWdw0lVW46IcINJnzUDSVce6OoCQeGmkHBmnSmoEx3jBCyWEky6eAJS2mAKgLxXxQboaua4ug2hDuUhyoAeVAMq66jmuDiAM6cgLBaJ2CD4JEN3oNy0OQBFvlf/iCCUzo6mJ/ky+mXEAauKRaKk9ypFHl72ayQEo5fw+SEQcCT5noCe18c2sA+iMr7ZyAqReiazQZa9mcgDDEPIjiwO9YIXgq67x978PQjqqB+XciY5zpYt6MAynW+ql7qTHP4qSemF6mIZhOH8Tu+Px1nTmJWrJBB7QrGvzF+96cIx9fmTbF4rs8jjGmHV5M04OINzclO9GpR2VNkQJZIFu9JsWB9D3t3e8QHFI4wWCp6ysm1wL4wDe3XRH6rXqrEwygPZZV/ym2QHY7a3skwKqC1Mzx710k+fIeIAHD7C2pMhRxAqZeEM3OtbFA7x/nzMwzn/KgKstF+k0L4YHIIocTSQkLaUU04lclsG7d/JTFfy0HUGsrtItwmvjM7i6kreiqmYhyVdb/XaWrRm6zMyTB3jzRh4aDYCRvo7R0M2+mfMA19dK2OQzPwdpGHS3lJV02auZPABKIJSBUCyXUX6lonHkAV69SvkIBYCzKf18DwBFt4LwAA8fZj+TA0yi9pE36Vb+/o1kjx+rWA0ykHNS9aYemDIpuiWEz0D6ENPrJABTZBMIq15nX0vlhgf4wx9STOkdTrkEgSSBKYFvTLo1ggd4+jQp2rukZ2ECEYAO9huT7jxAsXiPc2E1K7xKeSPODZ/BZ58p81QAlH4G0pqG05cm3RrBA2AxDMdctxwByPz9/StUa/IAz5+ndDq9U8ry1SECoocp3d1/bdKdB8BiGN6zLGg4XtgDeaXjURnMD5PpFOLtpSV8//vJjvd3yt/SeInEmJ2Orw2dArTD9wDt6fTaqF3XWF3QFdDVvlNf0K1oEyDe379N+ezHMsjk7u7Cq0yEqL8PlUEaSSlIOtxpcmMzA1PDEi8RIgskl6NvVuctgQd48UJl649s/TSXPo8ESNBlQJcl8+QB0J2af6lICERD6DW7sQ3wu9/9T3z95kecv1HG7f1/25df/tJ5S7ANcDj0OvevTRdINpZ2/d/Y9fsPyODVqzf29u3vc+2qP7x7/xv7yi4+hWRffHFnn/z9/8Zf/OrZ8PP/fxb/7+f/ab/97b2yqR0RWwYlFG45J3vxItpPf/rHTL/+9aYzLt8GgO4i+rMBNNdoSmRLZn8CAAD//3IcTsQAAAAGSURBVAMAMA6fmTPdA/AAAAAASUVORK5CYII=",
            "goldlaser": "data:image/png;base64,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",
            "greenlaser": "data:image/png;base64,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",
            "limelaser": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAEACAYAAAC6UvZOAAAQAElEQVR4AbSZza4syVHHI7Kq+9w7nk+Phw8hIWtggdixYoFBCLHhAeYx2CCznweBF8AP4AUbb+cB8AYJNggkjMaez3vO6a4Mfv/Mqu6syhqdmoXrZFRGZkT88x+RWdXd9ybbu8K8m96bw2kfwC2wrdveHB77ABiOtt8SQFCDf/lk+PP4+3f/Lj591+KTgaT6ukCzZ6DgX35y+vgn4z/+2P7gi5/Yn3zxZ29+9FP7xV8P+HetB8Dlh+evX6Ux/cVog53tZKdh+CszG/dYJAxdG57fZE/Dq5EYgRi6PTwdTAG44Qfv/6W7/+0JBkY5zOxvfvd3fu+P6Lu2yyCFn531HkoCNXU/5dxFM7EP4Gl0T/YAg4S4c4quKARs2w7Ap4o9u7nKxz1KjNvwyuxTt821A2AGgZNxjWXRGuM+AcDkpu0ChNvb8ntFDRIcEunA57XmtpK2ExqT8dspJTYxmf7O6WQp5R/YztUD/OzfXAzc3V7BQAk8UA1P4wc78SywM+th77k7DAYcHJjR0hAfGuBb97Sd0NjdP3D3GsiEA5PD37WdK3VzH/0KAvGhuxPm7MNAb5TSPjJstrnSZlyGbv6+uxPoCrT5OliDd75yrrc9DQS7Jf4GeDB4z7DZ5kqbcRlGxLvuRqgT52XOIg4yeP2xIgB2ABJrJztx50D/yKrN2gvHdnjTy0EayvrCc3P3j2/WRukA/vj8Nb72Q90IM8d5sMSdho37qs2W+9x1fOMBX53/RPhAsFKQx4+xqW8ltQPp1/EjFnfz5IQmsk+8F07m7rZ3dQBycvdyCt28AIwcarESuG2utBlbHh6dqwQmABwer9gHzclmmyttxjb9qr599SQOBCdAzjDwreM8TnN/6/L4XvEd4eAADPQP+WRisIBbc6VGv6ly1qojAMncTmkstgW8DOZbmvtbN52/LnMDK4vKCMBramD0MdT0rLlSozeq21ts3lBAEuGj6crDRZhSb5Ju2qy8Oz6UuQH6A6sOgAzoMr+f3n4ZQI6S8xw4AnJCV11yOsAgp7fwdQ7SiXUToQMQdWHZBN5KagfStQoI9poapALh1GAwzckmn1Y6gPNgJdGHcnjc6l8yAQzT9NAGS0+6tXK5pvL2fcW6NQknjeo2nIeTba5qaSbDs5t5+VBJpDASzoTp4oF6rb6VDuDkfKbhIQaDCcLr3YGJ1H3AJttcEV6cHkghwUQQAxC8aM0HNsfWV1oPzdIwndydEg6QT4R66d3dpuwn21xpM745jYQNhEscJu5uNrNrY1I7KHpwBFCcoLq+A+Omy9OBFGxIZa8Hq+FiIk0AFrnYij7f0tzfupR5ezDymUGiHxB3ZuIAgylVJwdEwQkmA8LQclRw6YukRVl6viOWXaiBA6FOOZPpCj+wCzbTHAlNUB/oJe6OVs+INVdq9KKGc4LQfA5WXwQAbAOmVesAxMDdC+0ESGLdATEuAM50q5ZWIwbLXieCBwKHuRcLi3gZIDInARQFJ4IVOMLHpPNdzzZX2owthuLNLbF+uvXufP30GLf+aTvBZ3s5bVpZkgoMGgDYDgC4j+5uQ07z6uho7jCIQ+cgyvsg8V5JrM7ahFei4XGyzVUtzWSYcxIVKlG4lXeDuwNUz4g1V2r0WfWS50DVEwwGwhK6OykAPjvdunTTZiWsPkzjHKjpASClZO6lwJpbJC3K0rPOSc6JIJ8nB/SiRvQAxdDccs6liAoaYCHTCIA70HbgJLp7YTDOwQJw48+RsJPGraR2MOvlwwP3eWhAJXOHgdf63AwoCdm2s7uzdXdTIoUhMT5SA3N75e5lVZsvAbgPjA7sAu+Dcg7cnIDaRhi4l3FJr87WO7yqstzd/bW2UUG3OcCGhGvwpWGZnHtmZ23ueB88AMKad9NIQifE/UARSbXUIAExY6I5RS3/CnLgIE35rcQbSaveARJL8w8YUQ/ZMq8+6daKu7+lGngzmajBDFhOaWOCXTtCB4CvSYmMB0a1OQBnksD2cgo44ToA4DWau1aXYHuZQZSDMEAtWW7+BCAbeKuWVqN5cIKDQ5t3A3B8r2C+ptC79zM4DwRLamiF0ZcuTF3rAMiTZ3YEwlfOZ2ZXE/OgA9D8aVVCzRjhowm8ju73dFfvWq3B3aQkzjugirh7aTTLCedZvXVnONwGjbID4DxyY+Nipmqc2RnbudJ2Tt9Ih10GI66ComtaavSiJvfy4JRBczsdZaCYhzlfFU+if4X7HufACB+Es5IzDCC3mtMg6daKanAGIngOgoMs0Yk8A9D6LXoH4O5zDdYF+x41cHsFxLLC0tcarEFlS7q1oqKd2Eb1rZyPpiCw6tyG60NxlKmTjoE8lMI63EjrJFMnOwBBBcbO8czOaDe2hh0AI1t9BmgD7/IAgLb4RQDn0TkDsU1hoLDuvo3n3dlNGU/jaT5CdwZnAAxw21xpMy7DsTgX9XbTXL++9QzE8gTAfe2qeYFSYkW53ToGcjmXGtTA5Z6gL9stclbS3K+6EYDVBAPvyZquDkBbJYBMGRcRCznLpr6VDkDG02a1Sr1WQfZWdgHOHJp66hRaZaAGbeCidwBaR5ML/aW3AiAwW13yXU1okHBW3q0cZhDzIupaAAdU4FtJ2wnlnjZFvPsI9j6S1gO41jWbeKlObOVdVI0jAMA6IpitMN21ngEuAylsgzXG1LW0nZGjyO6JbFv/DkAOe8Gak20rHYBWkWg3WtGc5BBAZgf2pN8Do1pbSMaZ7duTygiHpnUpNLZD6g5AzIcod/0e4i5ALinkTSVUAX3VWMN0AFGCg2DbSGARyAsAMmdcM+Fr6YPl2zEwgieynwBYy2R65SuolQ5A62RA9kS2Nlh6B6DJmm1/l20rOwC5JFDTWN+D34Q9wHaGsajuyeEaXLsCZtNcXl6YLLK0nRSCFGqAghbRjmiHlsCl3wHI8/rq1+K8L5fApe8AlLvCAh6tZMbfM4Ug77tMnI2DRVRQJnjqJABZqC99l4IMWm0r151g+e4ABNlOcyHX/aGDJJoTq+2JCqxVW/lOBlPh0d6vxB16oRj0MxKdgNC1XQYK3xMjtS1CBxA4XVl72ojmDtVAABMgE0utRZYDNRDNC0foYtu/K7A9h90UlP+0SUFzAofYqnUAsk6slTeiuX793c/G4ATkXTnEIFj50Z6pwNRJYBPDVnZSCEp4hcG0qYL2pE+iAwjee5cSKqC1tCsveg9AsDZwKhzW98MpPOfJLht5yhf+e0FpLGvXvmOgacLhEZTsLhOVkW0rHQD/AG/P6WrXRMgsF3rN2ZG3svb6iQ28UIMLPCRX9GcYiM/LDCD+zDmYCJoIkghAIvAXAeRUATLhVSaYXGFlvg23/mtewOAJZ6VwhcUiGsu2heiKKIeJwAzQIhP6lTnZttIBBHSVwoUELgRJFHxhHAC9DMCXiO1JvBIsUX1eBJDDMytPrNbKE3U5xoAULvbERl6RSxHRf0YL2GmBVroaiOaV1TIsMmCSif5KGkbfBkvfATDCJ9wrxESQRFwUsJUOIMj9Ct0rDO5yJakLlgMvFMNNOU+sfEW/iz4bDwBECRLElTTuciEx2V5MQQ41LEgiN9K/TOS7UwMFTQQKZoLFhD7RP8Pt4Eeb3K+EreXCgkdqgI845LJeppR1NAGICZB120lhgq5KJrlSukXYxmMn0eZVo6w5wUSSmV2vXUcdAyMg80pfy9Vy5hzwoVPD7vcegEQzVDPOrUwBD+buoVXrAGIKyzjnAgLxuZ9CDGpQe+8A+PihTQUkCK4CLXQm29ii7wBQBagugVF0sRIIUsLut+8AqNSX4GD1OJwCNYgMQGbVlXCMGd/XrlrPgG3UiplCRlk5U5NM+gCQTg2733sA0lRgvgEEABKeRmz30Kr1AFM8xpQtymHKluknDlFAP67xWMPu9w4A1k+Gc0YJKEuqDoPMm+0eW7QOgNknUyBnH+KqCFOZnho4zxajtnUAHvHE4pAgSECLwMrNvmmDpXcAkf2NUYNM7rlsZ2Y4QWqyPIXeKoq7SQfA15in0FlYVqZXDYw5fva9uUXOSg8wUWmcc9nGYGUJ+WsLM7Y5cOk6ABZ8DvkX+tAuqUwWV2qS+cRZIuc+mc3arWMVUHC/z7AHbApjbNzb1jHAcWYw2VJEFTSu5DAdYVCcYs793hvbKPB2dek9A+e5pYhBIYJUJDbr7BCvJYXdpQfI/qzV8qQUJmKzTRRSczbF0z20aj1ABAC8lVxlzLAOCxiojuZ+ACABIOrkHGylIcHYGB9KgQrAICxDe+IwTawe6NDnLBzZBYuLFjSenJplWJCOaTJgVydv974GGQ7QFYO7AMIcILwUbrFF6QGCXeDMBCuG6M+9UoDKc4lqbjsAQerZlHdQwEz+khADLE1sUTuAnPUCxMbKuTAAjN5glRM/nDC1rQMw86ux2p0+kYBpzrIfqEFeihiWb/SJ4xE32Wx97TGYX92KqM4h/kV8ttV53XsAVikpK40bAyCEh01BrfQA4foyxMNAkHJHQogAmmxtNHoPMFFpPc7bLRSAbAS1rQcIXlul8GKgLdSAXinI1kaj9wApXQixgDo3Gu+Eoss7HfhcyJmnEWeCKojKIUjmZKNrW89gynw2EkTOgWRqoZ4zwH/9YGuj0XsATzBgRSofvA+C3iSAmWwEta0HiOmi1RQYJQ2qR29gmmxtNHoPkIfHAlCoq/phmQNVHmfZCGrbDkB+NNfrqCyJr3o6TWVsqG3rAQa2CspB3hJDr0KYbHRt6wGmiRRwoWgCEP0gHWNssmFqWw8QJ7YR2jAoK6t6hQVhstG1rQd4erwoxgSgVSUC4Pkw2dpo9B7gwr+0KEBSkOZtxNlkU99ID/AMgD5CeQmZPtIXXWPZmmCpPcAPAGDRUjTRb0U2RTXSAyyrqAbU0pRK6YlabKhL6wGeEkePiLIyVG49IbLRta0HeCQF5QvGzVEswDLZbpNV6QHegYGCFaCtWw6RmMhW4273HuDNEPxgtLIDChIb9QKU7RZalR5A84UyNNQvIgDZNtIDfPPfMwM8FVREYIxlo2tbD/ABxw9/7rzXcC0M1COy0bWtB/iKUAGUvFGWXgWVrY1G7wGYpIhfIGaFPhPqw3+D1rUe4HMYZH5YaEUF3hjYlybbBqIH+H0AAgAFt/mHf2myvQhQHOJbcynU4NbFV1K30jP4HxhM/u2tBvz8mZ/M/zPZNgg9QHHgI17vgZICVCqRXxfT5tYD/CkMcv6Ge90FKQKI+I3J9iKAHLJ9axklkLIL9JEO1gBfgr+Z864s9EBd4mAKv4RzGK92kAIKtPKx9jR9YbIx3ba+BrKGfQELq68zEGj2HN2vVrnuA+T4ehWsU/mUDx5lwV75Wq9VlxQ099z/WtH0PoOn+DWVWKdwLUkpZiU9wKeEZr7q5ZWfcTLDZLP11QPI/miPZT2BSHQqLzbItJV9gP98/Ll9m39aC0nIxf7J/uPxM7Su7QN8zWpPE1XnOSAjDtUfQD55gwAAAFtJREFUMvM9GLyxr+yb+K+aBiCT/TtLd78ZmbM9BmG/4CS+8/Sv9tnnH9pn/4t8+Q/2c3s29gVZNQGsJuaBKp7tn+3zIj/bD5bvdwHIdkh+SwBhVG5DYG/OzP4fAAD//5HpXg4AAAAGSURBVAMAvTyfiGGxfBoAAAAASUVORK5CYII=",
            "olivelaser": "data:image/png;base64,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",
            "orangelaser": "data:image/png;base64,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",
            "pinklaser": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAEACAYAAAC6UvZOAAAOcElEQVR4AbSbza4kRxGFI6tv35/xeGzP2AtbAiFgZS/ZICEQQrwCe17AG2T25j14AtjDgiULiwewNyADkgUaYcyM7Zm5P12VnC+qqzuqIj23RpZbGZ2RGREnTkRmVV/bcmeNT7ValtutPXyaAMVKxRiltYe9CYBhrXwzANRbf/G7TX33D/fq+xL0Rl9gmRio+GL2m611w6/th289tre/9di29T3tbQhYSgLA4bP7dm4vn/3INjIjL1/8xL5jJzCzxUceix0t+40Nms6tExkNu9ic2+4emrbnowlw/97dHwvi52aKAWTT/czO+u9Z49ME2JTulFiXTiBbuZUCqwQhS9oz3aMTO5FJsV7Gifp30unL0kdey733FSYGG01lL1u5bbpznYQ25v6yzDd8NQw6xmDqpNdBAG6dfckyW4+LTblrWzGeWJzKrTu5GI3zb1nmG76qAjgRWy9BO6cCs/qStDQaAB8qcrh7aCIsANiU11K0NhoA7JZX/BZyhAinULoHZm8LXPYw2gCmbH6M8i8S1+1eiDuoDYB3im3Kg7EEBcPg/MTMyhtmH2nDZp8GgOzVXrVTBWElBBbFXrPGB5fF9r8UolM4U+fJjuBR1JcfvCkbi6M0AGTsyj0vgWAuEbOtZfD2W8WKdcbREVhs/BR73Z79e1qNe/puMygqAQBqny5UV74r/zQywPV/ixjc9xK4RIAQRinX9wtqlAywe1BML0YjEKEMvAjdfcZ3jFets6UWO726eA9KdevEAjD2FgL2YktL8iCeXUoRJU2t92IGGB4Xp4+FusnMDBg24ceBW1yb9XeLrrJZkamYGeUQjGi5HPKab/1neFIOOwTRA2bkdYEfjKOSAPTEmOGM8BQyj75muztlUqc5Adgr1pm7qXEEb/RMwALpv3TLFMzc8ZXEA2UiSJMVxQnP+gspc2/Ms51HOxjs/QCKMjzdG44hCcBNVekI5FWGh4ti753pyz0OX5gOC5RXBzlN584RIhwpDe1lwylIArDhqhjZEfIx40U/hkt2LH4wxbXZ6fldv0jsEkygKY5Gnr90xnaUDFA295yB178P5J0AmNk2BqN3fM1kq5Q48wARSA8QfmBLfzHz1SIDDLVzBjQO2tAHkMae8wutqDAywIn+nKHjYm8i42AAUNLQnYZYVzOAqU4yEwx1wABAqmwedvzqjupe6/vtISu08QCMfmzL+d7rMGE+LFzp7OLwQmXDQeS23ZgN/SlbUWSJS/STM6OBUKYEPNCRsjnDIwrmuDY1fSyhqIvQpnkEj71Yw6CeGoHULTTjg04Jq5poZWs4EwQQAKy3YmRrTsHEgFtI86APAGDbE7POVpwCWdy5EDpKJ52GFtNR2OzTzVYsNuXUuPcEsEbwoolVNtZBMIWl1F4lQJ+sWvqglDtKvpHNN45fGaArG2cQATbFzBmVk2PoqGWAXd0YdJHRxwwwX5cVAGZndrox84A9AiWdnWhR+dJ8HN1R3WtFTt7Est/QRAnchX7NPah64gCYLpHizRmI1WYNwKZszX/OAjnAvIQ1AF05sXNlK8UOH5oIq1pXvFSHcmrUG5tID1h33dkBdK8EnvudOmyNbGTdb3lJ9MHK2bQ1zd2kHOZaz41j9IDDrvldGNbcxFK25iWUEC3Vua7pQad3ojNYArBew2CwU7tQszcEKPM0vCereqCXBn/qcxemYGYepqprjh6kC/qobnQPOLJxdfweGaz6bbywsqAPDAClnqFGyQxMTjhHL3T2eNmgB8kAVT34yhIEHoJRM4CVO35psEYBtKz5eTe7Y8sjBIgSYIceJDPodA9wDk6ucozdmmPEG2fmKF5CWfHDUhUFr0H/xiNK0X5j4Drfhn6LQWtPkRkAx1YTea3pRaWY2cgAphoAmblpwd7yHaHtDIATIhywDgJAow8ZgIjGrnEKiLLG0XBVGt5I0Qu9Ecx2BsCRk8AahT1scU96BhABpyvjbMCq8ZhnAKJwZo6yvomKat0D9ihD5jgyA5xw5jSiVJ0rthgtPQPg2GiWfJsjA+D2tQDEFIymcEILQ2bAH5l6kmP5rhPISTAHyQDPYxACJzUDNGhOzkaDD4tRyQATA+aljDGz7wwwM9++eDGAVU0k6ZL6tMa2kMzgeU1cBLPMABx61UWg4zPZ7xEVpAEQrEt11cPUeGkccBrlZQaDOqbhl2ZWgmDY1xRHBvAeyAXnpaxioNgXGZmBZ9XXjP5+3UDOADjJn0qS+AYOR3kxAICPsa61Ady07isDtGqPewvcDMBtiwFRX32MjVob/XMumQHBMWvULVPIAKSKQVHH5nmPXw2Ao3GNlgFgqUffWkJ5C9QMQGCkHfVVJfDLtMjyvGVm0IunhidLMxtzuAxADyLtmT4PZvViAE6LsKNkAGy81lqSK7AMQCB94DSisLcKYHJijgIz+sEcJDOgTneM0ZMeIvdqBsCXMpLsIxZTZ4uN5y6d2dwjM+AhSNlFi3/8WQeAs7IkEO01RmageCNbAtCZrmIAQFO445lCZuDHKEeyLQWbTHE0AGRO9EXJ92RbjAbA5NyYG1VkAMWZZ5OynHs18lYGivNSW7Mb5giZgV8kZfKjXMyAzuMbj7N3Xl44t0SmODIDGuUgik6zGMVo6Rlg2bi45qWioDgygDOQiwh4z+Ks7eXIAGTZiWpLYLNAyACkpfaFo//dWAS82G8AyCPSjrpMy9EGgCqlRPG9NQyg37pEfo2hM+eQGfCnPtlaAvg8vnUT5UGiluQKGgCcAiXAJAp7iPDjyCUAQPN2ohCFPS5ZjJbeANCuYsFJQl9kjiMD0CiotgRbjJaeAbTJK6EpMMMeJANAs5V92gvBqBmARtEwB1LKOHtTCDtKBiAAgJasuwdCV2JPlmY2ZA8jMyByqnc5rzoFnCjjqyRkR20w0DZMl0L97MkcRwaAAa8zHt+lUFKMlp4BuEGAtKTxd3QDQLDUvzxG9hCZ48gAZF4Gs+bJXNUD4HFsCbaFZAY0ypsnBDIfRMfQ94twa72R5EMZ8W3kugCZZY4jM8B6vdN/5VaAknIoo2gNMPYgDQA53ogqHaecg2h/FQBOAFB7ZMAaW8iOmhngdCUGBHgzhcIRelnSiQrSAJB1JwCAvAyoK5DrzZ7McWQAHmdKmIKnGQarAGga1KfAafY9MYnppWcGZGkxYE/VKGY2MgAl0AOaeMiuSABgMQtv3UQY0LApeJoBxbYOQKcwBU4zDAbtrwNQsyghCqy+FoNG/ZBpNxHnifo0v0APLo3nnvsQxQGGS7JGyQzqcOX/vOD1y5W+uY5Sr7QzGxnA7Mq8BPlN9NVTI34oN9qdjQRQYUDHD8G6ROhjCU9m0VokgGL2zDjvWL/rUKgrGJjqhAF1kxlBpywbninpbGQG1S7NM6pwD9yXwJ7JNgu31lu5Xls/vVSnYM3eA9kywGLHupHBGGD+Zz5XmFd6WcuAt89NKIH6eS/Wcp3SLTeU8XrsgbpOD6Ym+sn0KwCs7vwiEazS/UfFZ32VoubMU6ZTcAY7+dEDqB9EjIqu+Ty+cQplGEsg0JunzP5wMeua3wpAowiGAfUjrAEpKu9WABMDSvAgZQWAm8lFqmvuQR1u/FkAgCCaCRtnsOYYTZ0mkKwEI+j+UuUs5zXkU5iaOOgkpiYCyE2kP/P4ximYXh0kIiNlQN17IsCCYY6QGQzqNI0jq24zP1R2XN/+PjDvgS4NAJQwBaMXsbP5JzPguhLk9HWM3kQBUsbAc34bwFAvrSoAAIAQToE1L5t5fKOJRanoFSUcRICcgnE0c4RcgnVjo6bMNFLxBlix0RYwMsCgNy/OUOYIASIxe9hCMGoGKPRAzaMPBNN9n0VjVQ9MDKiXIFjwHJCdPWykDdJgYNfmWZVRz5VRBqcHQFnzSuuLflzVOc5fGP56g42LbCE7amKwK7sjA88uFGbKWMWgcIw0UQILMpMK6bGhHCUxqDv9EUG9nnWffdKLTugY61oGKL2usmwi4E+iN1Q9YQ24THG0AHTb5A2L6UoDwoNYOJYY3vhxrUW/jR6srFDnLvgxCrTc3P43Un/ZXTl1mkcws7D8bmxkmxPIT2NvVzcGA2gTDAuOUATsiWy3AVT/n8eUkmdhAoISOrbbAZ4oF0PiJUxgWtuWrxlEPgWyTPTJ6iDEEPslXywO0gAgi/wIPpQhFv47j+0Q60oCGOxzRcvGtzevN38bwWpdCds6yHkQg0EALr4GcQ8u/Gk0GJzKvarvg05Tsl+xY3YKyhTrcwPgbHRSoCFcZ7ERogL2NmnTSACjgaahjVhoNiKMavhOAL19qnxVfRv20muWCOAT2UKsqwlgZ6JZ3aYvmLAYZYdNu3E0AC5GBroD40kou3YGMdjZRY3B6AmAzVrrY4l6SFjVrLjaP8K2lARwbf9U7wc9EFPwOA+1fv59uyukOUQCeCaafalPqmhXXSSfgazD52Yf3w4Afh3qU/GWKn8F81/MBfqFNtJIDL6wl+tQ6tOqh6cqeJJ+6D812ZYICQCH3upNraod2QPtSv0ftqUkgJ/aG1UP0JOxBLlXyhgEYzqFN7Sw2ScBYN3ZvgSFVQFQzmB1XQ8A6AvHWEVCogvE924Y1pVg9nvdQbuqqt8fIM1VO2LwGBsJojRLKFblHMpVGb0NT2LgpDcBbob+y6qgSvZ9CZd2oyZOYce5CWCmP+sJdhB1QLpZ/scd06cJ0FsfGkYpVX/3dDzbCpmPFkAttrkxUT8ITKwfkWz+aQEo2+5SXR8hPFhlWL+Zh46rJsAH9vSPQ3/5njdRANJ/+6HZX8aQ+XcToLOrTVfsEU+h6VOsfvuRPV3PoNjui6v++pMqBDXE9Gz9VTjp359oL/99UOT+S/vH1Zv25z89fPb3Bw+fffzg4fDwV+/a366xERSFEuLadRwlwzv2wWejfNQMxrkJgGGtfDMA1dQ9m39ae3j8HwAA///8KV9tAAAABklEQVQDAII3kXmRlZQIAAAAAElFTkSuQmCC",
            "purplelaser": "data:image/png;base64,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",
            "redlaser": "data:image/png;base64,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",
            "whitelaser": "data:image/png;base64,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",
            "yellowlaser": "data:image/png;base64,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"
        };
        window.paletteBulletSet = new Set();
        paletteBulletFiles.forEach(pName => {
            window.paletteBulletSet.add(pName);
            window.paletteBulletSet.add(`${pName}.png`);
            window.paletteBulletSet.add(`pallets/${pName}`);
            window.paletteBulletSet.add(`pallets/${pName}.png`);
            const pImg = new Image();
            pImg.src = window.inlineLaserDataUris[pName] || `pallets/${pName}.png`;
            window.bulletImages[pName] = pImg;
            window.bulletImages[`${pName}.png`] = pImg;
            window.bulletImages[`pallets/${pName}`] = pImg;
            window.bulletImages[`pallets/${pName}.png`] = pImg;
        });

        const reimuImg = new Image();
        reimuImg.src = "data:image/png;base64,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";

        const reimuImg_idle = new Image(); reimuImg_idle.src = "data:image/png;base64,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";
        const reimuImg_left = new Image(); reimuImg_left.src = "data:image/png;base64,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"; // 左移動用ダミー

        const youmuImg_idle = new Image(); youmuImg_idle.src = "data:image/png;base64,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"; // 仮データ

        const youmuImg_left = new Image(); youmuImg_left.src = "data:image/png;base64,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"; // 仮データ

        const youmuImg_right = new Image(); youmuImg_right.src = "data:image/png;base64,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"; // 仮データ


        const battleOverlay = document.getElementById('battleOverlay');
        const phaseText = document.getElementById('phaseText');
        const handContainer = document.getElementById('handContainer');

        const boundaryY = canvas.height / 2;

        let gameState = 'BATTLE'; // 'BATTLE', 'RESULT'
        let battlePhase = 'PLANNING'; // 'PLANNING', 'ACTION', 'RESOLUTION'
        let turnOwner = 'PLAYER'; // 'PLAYER', 'CPU'
        let turnCount = 1;

        let actionTimer = 0;
        let resolutionTimer = 0;
        let activeCard = null;
        let spawnTimer = 0;
        let normalShotTimer = 0;

        // 霊撃（ボム）関連のグローバル変数
        let activeReigekis = [];
        let reigekiCutinTimer = 0;
        let reigekiCutinOwner = 'PLAYER';
        let prevBombInput = false;

        // エンティティ
        const player = {
            team: 'PLAYER',
            shipType: window.selectedShipType || 'normal',
            slashSwingDir: 1,
            knifeAimAngle: -Math.PI / 2,
            isSlowMoving: false,
            lastKnifeTrackX: undefined,
            lastKnifeTrackY: undefined,
            x: PLAY_WIDTH / 2, y: canvas.height * 0.8,
            hp: 1000, maxHp: 1000, grazeCount: 0, pendingDamage: 0, pendingHeal: 0,
            recentHits: [], // 被弾履歴 (デスボム用)
            hitboxRadius: 2.25, grazeRadius: 30, speed: 405, slowSpeed: 135,
            deck: [], hand: [], passives: [],
            bombs: 3,
            maxBombs: 3,
            bombPieces: 0,
            isInvincible: false,
            invincibleTimer: 0,
            deathbombWindowFrames: 20,
            optionAngle: 0 // オプション回転用
        };

        const cpu = {
            bossKey: 'CPU',
            team: 'CPU',
            x: PLAY_WIDTH / 2, y: canvas.height * 0.2,
            hp: 1000, maxHp: 1000, pendingDamage: 0, pendingHeal: 0, grazeCount: 0,
            recentHits: [], // 被弾履歴 (デスボム用)
            hitboxRadius: 40, grazeRadius: 45, speed: 200,
            deck: [], hand: [], passives: [], targetX: PLAY_WIDTH / 2, targetY: 180,
            prevX: PLAY_WIDTH / 2, moveDir: 0,
            bombs: 3,
            maxBombs: 3,
            bombCooldown: 0,
            isInvincible: false,
            invincibleTimer: 0,
            defeated: false
        };

        const cpu2 = {
            bossKey: 'CPU2',
            team: 'CPU',
            active: false,
            defeated: false,
            x: PLAY_WIDTH / 2, y: canvas.height * 0.2,
            hp: 1000, maxHp: 1000, pendingDamage: 0, pendingHeal: 0, grazeCount: 0,
            recentHits: [],
            hitboxRadius: 40, grazeRadius: 45, speed: 200,
            deck: [], hand: [], passives: [], targetX: PLAY_WIDTH / 2, targetY: 180,
            prevX: PLAY_WIDTH / 2, moveDir: 0,
            bombs: 0,
            maxBombs: 0,
            bombCooldown: 0,
            isInvincible: false,
            invincibleTimer: 0
        };
        if (typeof window !== 'undefined') window.cpu2 = cpu2;

        let bullets = [];
        let magicCircles = [];
        let activeCards = []; // activeCardからactiveCards(配列)へ変更

        const customOwnerPositionLocks = {
            PLAYER: null,
            CPU: null,
            CPU2: null
        };

        function resetCustomOwnerPositionLocks() {
            customOwnerPositionLocks.PLAYER = null;
            customOwnerPositionLocks.CPU = null;
            customOwnerPositionLocks.CPU2 = null;
        }
        if (typeof window !== 'undefined') window.resetCustomOwnerPositionLocks = resetCustomOwnerPositionLocks;

        function getHomePositionForOwner(owner) {
            if (owner === 'PLAYER') {
                return { x: PLAY_WIDTH / 2, y: canvas.height * 0.8 };
            }
            const activeCard = (typeof activeCards !== 'undefined' && activeCards && activeCards[0]) ? activeCards[0] : null;
            const clampX = (val) => Math.max(24, Math.min(PLAY_WIDTH - 24, val));
            const clampY = (val) => Math.max(24, Math.min(canvas.height - 48, val));
            if (owner === 'CPU2') {
                const ox2 = activeCard ? (Number(activeCard.x_offset2) || 0) : 0;
                const oy2 = activeCard ? (Number(activeCard.y_offset2) || 0) : 0;
                return {
                    x: clampX(PLAY_WIDTH / 2 + ox2),
                    y: clampY(canvas.height * 0.2 + oy2)
                };
            }
            const ox1 = activeCard ? (Number(activeCard.x_offset) || 0) : 0;
            const oy1 = activeCard ? (Number(activeCard.y_offset) || 0) : 0;
            return {
                x: clampX(PLAY_WIDTH / 2 + ox1),
                y: clampY(canvas.height * 0.2 + oy1)
            };
        }

        function getCustomOwnerPosition(owner, preset) {
            let unit;
            if (owner === 'PLAYER') unit = player;
            else if (owner === 'CPU') unit = cpu;
            else if (owner === 'CPU2') unit = cpu2;
            else {
                // Find matching magic circle by ID
                unit = magicCircles ? magicCircles.find(mc => mc.id === owner) : null;
            }
            if (!unit) unit = cpu;
            const radius = unit.grazeRadius || unit.hitboxRadius || unit.radius || 10;
            const minX = radius + 10;
            const maxX = PLAY_WIDTH - radius - 10;
            const centerX = PLAY_WIDTH / 2;

            if (String(preset).includes(',')) {
                let parts = String(preset).split(',').map(s => parseFloat(s.trim()));
                if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                    let targetX = Math.max(minX, Math.min(maxX, parts[0]));
                    let targetY = Math.max(radius + 10, Math.min(canvas.height - radius - 10, parts[1]));
                    return { x: targetX, y: targetY };
                }
            }

            const key = String(preset || 'center').trim().toLowerCase().replace(/[\s_-]/g, '');
            let x = centerX;
            let y = owner === 'PLAYER' ? canvas.height * 0.8 : canvas.height * 0.2;

            if (key === 'right' || key === 'r') x = centerX + PLAY_WIDTH * 0.18;
            if (key === 'left' || key === 'l') x = centerX - PLAY_WIDTH * 0.18;
            if (key === 'farright' || key === 'maxright' || key === 'rightedge') x = maxX;
            if (key === 'farleft' || key === 'maxleft' || key === 'leftedge') x = minX;
            if (key === 'enemyrightup' || key === 'rightup' || key === 'ru') {
                x = centerX + PLAY_WIDTH * 0.28;
                y = owner === 'PLAYER' ? canvas.height * 0.68 : canvas.height * 0.12;
            }
            if (key === 'enemyleftup' || key === 'leftup' || key === 'lu') {
                x = centerX - PLAY_WIDTH * 0.28;
                y = owner === 'PLAYER' ? canvas.height * 0.68 : canvas.height * 0.12;
            }

            return { x: Math.max(minX, Math.min(maxX, x)), y };
        }

        function placeCustomOwnerAt(owner, pos) {
            let unit;
            if (owner === 'PLAYER') unit = player;
            else if (owner === 'CPU') unit = cpu;
            else if (owner === 'CPU2') unit = cpu2;
            else {
                unit = magicCircles ? magicCircles.find(mc => mc.id === owner) : null;
            }
            if (!unit) return;

            unit.x = pos.x;
            unit.y = pos.y;
            unit.moveDir = 0;
            unit.prevX = pos.x;
            if (owner === 'PLAYER') {
                mobileTargetX = pos.x;
                mobileTargetY = pos.y;
            } else if (owner === 'CPU') {
                cpu.targetX = pos.x;
                cpu.targetY = pos.y;
            } else if (owner === 'CPU2') {
                cpu2.targetX = pos.x;
                cpu2.targetY = pos.y;
            }
        }

        function moveOwnerToHome(owner) {
            placeCustomOwnerAt(owner, getHomePositionForOwner(owner));
        }

        function setCustomOwnerPosition(owner, preset, duration = 0) {
            let unit;
            if (owner === 'PLAYER') unit = player;
            else if (owner === 'CPU') unit = cpu;
            else if (owner === 'CPU2') unit = cpu2;
            else {
                unit = magicCircles ? magicCircles.find(mc => mc.id === owner) : null;
            }
            if (!unit) return;

            const target = getCustomOwnerPosition(owner, preset);
            const moveDuration = Math.max(0, Number(duration) || 0);
            customOwnerPositionLocks[owner] = {
                startX: unit.x,
                startY: unit.y,
                targetX: target.x,
                targetY: target.y,
                duration: moveDuration,
                elapsed: 0,
                endSynced: moveDuration <= 0
            };
            if (moveDuration <= 0) {
                placeCustomOwnerAt(owner, target);
            }
        }

        function applyCustomOwnerPositionLock(owner, dt = 0) {
            let lock = customOwnerPositionLocks[owner];
            if (!lock) {
                const home = getHomePositionForOwner(owner);
                customOwnerPositionLocks[owner] = {
                    startX: home.x,
                    startY: home.y,
                    targetX: home.x,
                    targetY: home.y,
                    duration: 0,
                    elapsed: 0
                };
                placeCustomOwnerAt(owner, home);
                return;
            }
            if (lock.duration <= 0) {
                placeCustomOwnerAt(owner, { x: lock.targetX, y: lock.targetY });
                return;
            }
            lock.elapsed = Math.min(lock.duration, lock.elapsed + Math.max(0, dt || 0));
            const t = lock.duration > 0 ? lock.elapsed / lock.duration : 1;
            const eased = t * (2 - t); // easeOut (減速移動)
            placeCustomOwnerAt(owner, {
                x: lock.startX + (lock.targetX - lock.startX) * eased,
                y: lock.startY + (lock.targetY - lock.startY) * eased
            });
        }

        function isCustomActionLocked(owner = turnOwner) {
            return battlePhase === 'ACTION'
                && owner === turnOwner
                && activeCards.some(c => c && c.isCustom);
        }

        function enforceCustomActionLock(dt = 0) {
            if (isCustomActionLocked('PLAYER')) applyCustomOwnerPositionLock('PLAYER', dt);
            if (isCustomActionLocked('CPU')) {
                applyCustomOwnerPositionLock('CPU', dt);
                if (typeof window !== 'undefined' && window.isDoubleBossMode && cpu2 && cpu2.active && cpu2.hp > 0) {
                    applyCustomOwnerPositionLock('CPU2', dt);
                }
            }
        }

        // ==========================================
        // 統合入力管理システム (ゲームパッド・キーコンフィグ対応)
        // ==========================================
        const keyboardState = {};
        let gamepadIndex = null;
        let prevGamepadButtons = [];

        // メニュー用デバウンス追跡
        let prevMenuGamepadButtons = [];
        let prevMenuGamepadAxes = [];

        window.addEventListener("gamepadconnected", (e) => {
            gamepadIndex = e.gamepad.index;
            // ゲームパッドが接続されたら即時メニューフォーカスを初期化・アクティブ化
            setTimeout(scanUIFocusElements, 150);
        });
        window.addEventListener("gamepaddisconnected", (e) => {
            if (gamepadIndex === e.gamepad.index) gamepadIndex = null;
        });

        // ページロード直後に一度フォーカスを走査
        setTimeout(scanUIFocusElements, 200);

        // メニュー画面でのゲームパッド操作用ポーラー (50ms間隔)
        setInterval(() => {
            const titleScreen = document.getElementById('titleScreen');
            // タイトル画面が開いており、かつキー/ゲームパッドマッピング待機中でない時のみ動作
            if (!titleScreen || titleScreen.style.display === 'none' || activeConfiguringKey || activeConfiguringGamepadAction) return;

            const gamepads = navigator.getGamepads();
            let gp = null;
            if (gamepadIndex !== null) {
                gp = gamepads[gamepadIndex];
            } else {
                for (let i = 0; i < gamepads.length; i++) {
                    if (gamepads[i]) {
                        gp = gamepads[i];
                        break;
                    }
                }
            }

            if (gp) {
                const threshold = 0.5;
                const stickLeft = gp.axes[0] < -threshold;
                const stickRight = gp.axes[0] > threshold;
                const stickUp = gp.axes[1] < -threshold;
                const stickDown = gp.axes[1] > threshold;

                const dpadUp = gp.buttons[12] && gp.buttons[12].pressed;
                const dpadDown = gp.buttons[13] && gp.buttons[13].pressed;
                const dpadLeft = gp.buttons[14] && gp.buttons[14].pressed;
                const dpadRight = gp.buttons[15] && gp.buttons[15].pressed;

                // 決定ボタン
                const btnConfirm = gp.buttons[gamepadConfig.confirm] && gp.buttons[gamepadConfig.confirm].pressed;

                const prevL = (prevMenuGamepadAxes[0] !== undefined) ? (prevMenuGamepadAxes[0] < -threshold) : false;
                const prevR = (prevMenuGamepadAxes[0] !== undefined) ? (prevMenuGamepadAxes[0] > threshold) : false;
                const prevU = (prevMenuGamepadAxes[1] !== undefined) ? (prevMenuGamepadAxes[1] < -threshold) : false;
                const prevD = (prevMenuGamepadAxes[1] !== undefined) ? (prevMenuGamepadAxes[1] > threshold) : false;

                const prevDpadU = prevMenuGamepadButtons[12] || false;
                const prevDpadD = prevMenuGamepadButtons[13] || false;
                const prevDpadL = prevMenuGamepadButtons[14] || false;
                const prevDpadR = prevMenuGamepadButtons[15] || false;

                const prevConfirm = prevMenuGamepadButtons[gamepadConfig.confirm] || false;

                // 2Dナビゲーション判定（新しく倒された瞬間のみ発動）
                if ((stickUp && !prevU) || (dpadUp && !prevDpadU)) {
                    moveUIFocus2D(0, -1);
                }
                if ((stickDown && !prevD) || (dpadDown && !prevDpadD)) {
                    moveUIFocus2D(0, 1);
                }
                if ((stickLeft && !prevL) || (dpadLeft && !prevDpadL)) {
                    moveUIFocus2D(-1, 0);
                }
                if ((stickRight && !prevR) || (dpadRight && !prevDpadR)) {
                    moveUIFocus2D(1, 0);
                }

                if (btnConfirm && !prevConfirm) {
                    clickFocusedUIElement();
                }

                prevMenuGamepadButtons = gp.buttons.map(b => b.pressed);
                prevMenuGamepadAxes = [...gp.axes];
            } else {
                prevMenuGamepadButtons = [];
                prevMenuGamepadAxes = [];
            }
        }, 50);

        // 毎フレーム更新される統合入力状態
        const inputState = {
            up: false,
            down: false,
            left: false,
            right: false,
            slow: false,
            cast: false,
            confirm: false
        };

        window.addEventListener('keydown', e => {
            // キー設定中の場合はキャプチャするので、ここでは処理しない
            if (activeConfiguringKey) return;

            // textarea / input にフォーカスがある場合はゲーム側のキー処理を完全にスキップ
            // （JSコードエディタのカーソル移動・改行・文字入力をブロックしないため）
            const focused = document.activeElement;
            if (focused && (focused.tagName === 'TEXTAREA' || focused.tagName === 'INPUT')) return;

            // クリアエフェクト中は Z / Enter / Space キーでもタップ進行可能
            if (window.customCardClearEffect && (e.key === 'z' || e.key === 'Z' || e.key === 'Enter' || e.key === ' ')) {
                window.customCardClearEffect.tapCount = (window.customCardClearEffect.tapCount || 0) + 1;
                return;
            }

            // ポーズキー判定: ESCキー または +キー（+ / ; / NumpadAdd）
            if (isGameRunning && (e.key === 'Escape' || e.key === '+' || e.key === ';' || e.code === 'NumpadAdd' || e.key === 'Add' || e.key === '=')) {
                e.preventDefault();
                if (typeof window.togglePauseMenu === 'function') {
                    window.togglePauseMenu();
                }
                return;
            }

            if (e.key === 'F3' || e.keyCode === 114) {
                e.preventDefault();
            }

            if (e.key === 'd' || e.key === 'D') {
                window.showDebugProfiler = !window.showDebugProfiler;
                window.debugShowHitboxes = !window.debugShowHitboxes;
            }

            // 開発者モード時: Gキーで黄金無敵モード切り替え
            if (e.key === 'g' || e.key === 'G') {
                const isDev = typeof isDeveloperEnvironment === 'function' ? isDeveloperEnvironment() : (typeof window.isDeveloperEnvironment === 'function' ? window.isDeveloperEnvironment() : false);
                if (isDev && typeof window.toggleDevInvincible === 'function') {
                    window.toggleDevInvincible();
                }
            }

            // 開発者モード時: Lキーで超攻撃モード切り替え
            if (e.key === 'l' || e.key === 'L') {
                const isDev = typeof isDeveloperEnvironment === 'function' ? isDeveloperEnvironment() : (typeof window.isDeveloperEnvironment === 'function' ? window.isDeveloperEnvironment() : false);
                if (isDev && typeof window.toggleDevHyper === 'function') {
                    window.toggleDevHyper();
                }
            }

            keyboardState[e.key] = true;
            if (e.code) keyboardState[e.code] = true;

            // F+J 同時押しによるオートよけモード切り替え
            const isF = keyboardState['f'] || keyboardState['F'] || keyboardState['KeyF'];
            const isJ = keyboardState['j'] || keyboardState['J'] || keyboardState['KeyJ'];
            if (isF && isJ) {
                if (!window._autoDodgeKeyTriggered) {
                    window._autoDodgeKeyTriggered = true;
                    if (typeof window.toggleAutoDodge === 'function') {
                        window.toggleAutoDodge();
                    } else {
                        window.autoDodgeMode = !window.autoDodgeMode;
                        if (typeof window.playSound === 'function') {
                            window.playSound(window.autoDodgeMode ? 'se_cardget' : 'change');
                        }
                    }
                }
            }

            // 1. タイトル画面表示中（メニュー操作時）のキーボード・仮想フォーカス処理
            const titleScreen = document.getElementById('titleScreen');
            if (titleScreen && titleScreen.style.display !== 'none') {
                if (e.key === keyConfig.moveUp || e.key === 'ArrowUp') {
                    e.preventDefault();
                    moveUIFocus2D(0, -1);
                } else if (e.key === keyConfig.moveDown || e.key === 'ArrowDown') {
                    e.preventDefault();
                    moveUIFocus2D(0, 1);
                } else if (e.key === keyConfig.moveLeft || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    moveUIFocus2D(-1, 0);
                } else if (e.key === keyConfig.moveRight || e.key === 'ArrowRight') {
                    e.preventDefault();
                    moveUIFocus2D(1, 0);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    clickFocusedUIElement();
                }
                return; // メニュー画面表示中ならバトル操作はバイパスする
            }

            // 2. PLANNINGフェーズ時のキーボードショートカット＆フォーカス操作
            if (battlePhase === 'PLANNING' && turnOwner === 'PLAYER' && gameState === 'BATTLE') {
                // クイックカード選択（キーコンフィグ設定に基づいて処理）
                if (e.key === keyConfig.card1) { selectPlayerCard(0); focusedCardIndex = 0; }
                else if (e.key === keyConfig.card2) { selectPlayerCard(1); focusedCardIndex = 1; }
                else if (e.key === keyConfig.card3) { selectPlayerCard(2); focusedCardIndex = 2; }
                else if (e.key === keyConfig.card4) { selectPlayerCard(3); focusedCardIndex = 3; }
                else if (e.key === keyConfig.card5) { selectPlayerCard(4); focusedCardIndex = 4; }
                else if (e.key === keyConfig.card6) { selectPlayerCard(5); focusedCardIndex = 5; }

                // 左右キーでのフォーカス移動
                if (e.key === keyConfig.moveLeft) {
                    e.preventDefault();
                    moveCardFocus(-1);
                }
                if (e.key === keyConfig.moveRight) {
                    e.preventDefault();
                    moveCardFocus(1);
                }
                // 上下キーでのカード縦移動（改行対応）
                if (e.key === keyConfig.moveUp || e.key === 'ArrowUp') {
                    e.preventDefault();
                    moveCardFocusVertical(-1);
                }
                if (e.key === keyConfig.moveDown || e.key === 'ArrowDown') {
                    e.preventDefault();
                    moveCardFocusVertical(1);
                }

                // 決定キーでのカード選択トグル
                if (e.key === 'Enter') {
                    e.preventDefault();
                    toggleFocusedCard();
                }

                // 弾幕展開キャストキー
                if (e.key === keyConfig.castSpell) {
                    let neededCount = turnCount >= 7 ? 2 : 1;
                    neededCount = Math.min(neededCount, player.hand.length);
                    if (selectedPlayerCards.length === neededCount) {
                        e.preventDefault();
                        castSelectedSpells();
                    }
                }
            }
        });

        window.addEventListener('keyup', e => {
            keyboardState[e.key] = false;
            if (e.code) keyboardState[e.code] = false;
            const isF = keyboardState['f'] || keyboardState['F'] || keyboardState['KeyF'];
            const isJ = keyboardState['j'] || keyboardState['J'] || keyboardState['KeyJ'];
            if (!isF || !isJ) {
                window._autoDodgeKeyTriggered = false;
            }
        });

        // ウィンドウのフォーカスが外れた瞬間に全キーをリセット
        // （被弾エフェクト等の演出でフォーカスが移動し keyup が届かない "スタック" バグの防止）
        window.addEventListener('blur', () => {
            for (let k in keyboardState) keyboardState[k] = false;
            window._autoDodgeKeyTriggered = false;
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                for (let k in keyboardState) keyboardState[k] = false;
                window._autoDodgeKeyTriggered = false;
            }
        });

        function updateInputState() {
            // 1. キーボード入力をマッピング
            inputState.up = keyboardState[keyConfig.moveUp] || false;
            inputState.down = keyboardState[keyConfig.moveDown] || false;
            inputState.left = keyboardState[keyConfig.moveLeft] || false;
            inputState.right = keyboardState[keyConfig.moveRight] || false;
            inputState.slow = keyboardState[keyConfig.slowMove] || false;
            inputState.cast = keyboardState[keyConfig.castSpell] || false;
            inputState.bomb = keyboardState[keyConfig.bomb] || false;
            inputState.confirm = keyboardState['Enter'] || false;

            // 能動的ポーリングによるゲームパッド自動検出（イベント不発時の安全策）
            const gamepads = navigator.getGamepads();
            if (gamepadIndex === null) {
                for (let i = 0; i < gamepads.length; i++) {
                    if (gamepads[i]) {
                        gamepadIndex = i;
                        console.log("Gamepad auto-detected at index:", i, gamepads[i].id);
                        break;
                    }
                }
            }

            // 2. ゲームパッド入力を統合
            if (gamepadIndex !== null) {
                const gp = gamepads[gamepadIndex];
                if (gp) {
                    const threshold = 0.25; // デッドゾーン

                    // アナログスティックでの自機移動
                    if (gp.axes[1] < -threshold) inputState.up = true;
                    if (gp.axes[1] > threshold) inputState.down = true;
                    if (gp.axes[0] < -threshold) inputState.left = true;
                    if (gp.axes[0] > threshold) inputState.right = true;

                    // 十字キーで自機移動 (12:上, 13:下, 14:左, 15:右)
                    if (gp.buttons[12] && gp.buttons[12].pressed) inputState.up = true;
                    if (gp.buttons[13] && gp.buttons[13].pressed) inputState.down = true;
                    if (gp.buttons[14] && gp.buttons[14].pressed) inputState.left = true;
                    if (gp.buttons[15] && gp.buttons[15].pressed) inputState.right = true;

                    // 低速移動 (設定されたカスタムボタンを使用)
                    if (gp.buttons[gamepadConfig.slowMove] && gp.buttons[gamepadConfig.slowMove].pressed) {
                        inputState.slow = true;
                    }

                    // 弾幕展開 (設定されたカスタムボタンを使用)
                    if (gp.buttons[gamepadConfig.castSpell] && gp.buttons[gamepadConfig.castSpell].pressed) {
                        inputState.cast = true;
                    }

                    // 霊撃 (設定されたカスタムボタンを使用)
                    if (gp.buttons[gamepadConfig.bomb] && gp.buttons[gamepadConfig.bomb].pressed) {
                        inputState.bomb = true;
                    }

                    // 開発者モード時: ZLボタン (Button 6) による黄金無敵モード切り替え
                    const btnZL = gp.buttons[6] && gp.buttons[6].pressed;
                    const prevZL = prevGamepadButtons[6] || false;
                    if (btnZL && !prevZL) {
                        const isDev = typeof isDeveloperEnvironment === 'function' ? isDeveloperEnvironment() : (typeof window.isDeveloperEnvironment === 'function' ? window.isDeveloperEnvironment() : false);
                        if (isDev && typeof window.toggleDevInvincible === 'function') {
                            window.toggleDevInvincible();
                        }
                    }

                    // 開発者モード時: Lボタン (Button 4) による超攻撃モード切り替え
                    const btnL = gp.buttons[4] && gp.buttons[4].pressed;
                    const prevL_btn = prevGamepadButtons[4] || false;
                    if (btnL && !prevL_btn) {
                        const isDev = typeof isDeveloperEnvironment === 'function' ? isDeveloperEnvironment() : (typeof window.isDeveloperEnvironment === 'function' ? window.isDeveloperEnvironment() : false);
                        if (isDev && typeof window.toggleDevHyper === 'function') {
                            window.toggleDevHyper();
                        }
                    }

                    // コントローラーの + ボタン (Button 9: Start / +) によるポーズ切り替え
                    const pauseBtnIdx = (typeof gamepadConfig !== 'undefined' && gamepadConfig.pause !== undefined) ? gamepadConfig.pause : 9;
                    const btnPause = (gp.buttons[pauseBtnIdx] && gp.buttons[pauseBtnIdx].pressed) || (gp.buttons[9] && gp.buttons[9].pressed);
                    const prevPause = (prevGamepadButtons[pauseBtnIdx] || prevGamepadButtons[9]) || false;

                    if (btnPause && !prevPause && isGameRunning) {
                        if (typeof window.togglePauseMenu === 'function') {
                            window.togglePauseMenu();
                        }
                    }

                    // ポーズメニュー表示中のコントローラー操作（十字キー/スティックで選択、Aボタンで決定）
                    if (window.isGamePaused) {
                        const pauseModal = document.getElementById('pause-modal');
                        const confirmModal = document.getElementById('pause-confirm-modal');
                        let activeModal = (confirmModal && !confirmModal.classList.contains('hidden')) ? confirmModal : pauseModal;
                        if (activeModal && !activeModal.classList.contains('hidden')) {
                            const buttons = Array.from(activeModal.querySelectorAll('button:not([disabled])'));
                            if (buttons.length > 0) {
                                let focusedIdx = buttons.findIndex(b => document.activeElement === b);
                                if (focusedIdx === -1) {
                                    focusedIdx = 0;
                                    buttons[0].focus();
                                }

                                const stickUp = gp.axes[1] < -0.5;
                                const stickDown = gp.axes[1] > 0.5;
                                const stickLeft = gp.axes[0] < -0.5;
                                const stickRight = gp.axes[0] > 0.5;
                                const dpadUp = gp.buttons[12] && gp.buttons[12].pressed;
                                const dpadDown = gp.buttons[13] && gp.buttons[13].pressed;
                                const dpadLeft = gp.buttons[14] && gp.buttons[14].pressed;
                                const dpadRight = gp.buttons[15] && gp.buttons[15].pressed;

                                const prevStickUp = (prevGamepadAxes[1] !== undefined) ? (prevGamepadAxes[1] < -0.5) : false;
                                const prevStickDown = (prevGamepadAxes[1] !== undefined) ? (prevGamepadAxes[1] > 0.5) : false;
                                const prevStickLeft = (prevGamepadAxes[0] !== undefined) ? (prevGamepadAxes[0] < -0.5) : false;
                                const prevStickRight = (prevGamepadAxes[0] !== undefined) ? (prevGamepadAxes[0] > 0.5) : false;
                                const prevDpadUp = prevGamepadButtons[12] || false;
                                const prevDpadDown = prevGamepadButtons[13] || false;
                                const prevDpadLeft = prevGamepadButtons[14] || false;
                                const prevDpadRight = prevGamepadButtons[15] || false;

                                const moveUp = (stickUp && !prevStickUp) || (dpadUp && !prevDpadUp) || (stickLeft && !prevStickLeft) || (dpadLeft && !prevDpadLeft);
                                const moveDown = (stickDown && !prevStickDown) || (dpadDown && !prevDpadDown) || (stickRight && !prevStickRight) || (dpadRight && !prevDpadRight);

                                if (moveUp) {
                                    focusedIdx = (focusedIdx - 1 + buttons.length) % buttons.length;
                                    buttons[focusedIdx].focus();
                                } else if (moveDown) {
                                    focusedIdx = (focusedIdx + 1) % buttons.length;
                                    buttons[focusedIdx].focus();
                                }

                                const confirmBtnIdx = (typeof gamepadConfig !== 'undefined' && gamepadConfig.confirm !== undefined) ? gamepadConfig.confirm : 0;
                                const btnConfirm = (gp.buttons[confirmBtnIdx] && gp.buttons[confirmBtnIdx].pressed) || (gp.buttons[0] && gp.buttons[0].pressed);
                                const prevConfirm = (prevGamepadButtons[confirmBtnIdx] || prevGamepadButtons[0]) || false;

                                if (btnConfirm && !prevConfirm) {
                                    buttons[focusedIdx].click();
                                }

                                // キャンセルボタン (Button 1: Bボタン / slowMove)
                                const cancelBtnIdx = (typeof gamepadConfig !== 'undefined' && gamepadConfig.slowMove !== undefined && gamepadConfig.slowMove !== 0) ? gamepadConfig.slowMove : 1;
                                const btnCancel = (gp.buttons[1] && gp.buttons[1].pressed) || (gp.buttons[cancelBtnIdx] && gp.buttons[cancelBtnIdx].pressed);
                                const prevCancel = (prevGamepadButtons[1] || prevGamepadButtons[cancelBtnIdx]) || false;

                                if (btnCancel && !prevCancel) {
                                    if (activeModal === confirmModal) {
                                        if (typeof closePauseConfirm === 'function') closePauseConfirm();
                                    } else {
                                        if (typeof resumeGameFromPause === 'function') resumeGameFromPause();
                                    }
                                }
                            }
                        }
                    }

                    // PLANNINGフェーズ時の選択＆決定処理
                    if (battlePhase === 'PLANNING' && turnOwner === 'PLAYER' && gameState === 'BATTLE') {
                        const btnL1 = gp.buttons[gamepadConfig.cardPrev] && gp.buttons[gamepadConfig.cardPrev].pressed;
                        const btnR1 = gp.buttons[gamepadConfig.cardNext] && gp.buttons[gamepadConfig.cardNext].pressed;
                        const btnA = gp.buttons[gamepadConfig.confirm] && gp.buttons[gamepadConfig.confirm].pressed;
                        const btnY = gp.buttons[gamepadConfig.castSpell] && gp.buttons[gamepadConfig.castSpell].pressed;
                        const btnStart = gp.buttons[9] && gp.buttons[9].pressed; // Startボタンは常にバックアップ対応

                        // アナログスティック（左右・上下）および十字キー（左右・上下）によるカード選択移動
                        const stickLeft = gp.axes[0] < -0.5;
                        const stickRight = gp.axes[0] > 0.5;
                        const stickUp = gp.axes[1] < -0.5;
                        const stickDown = gp.axes[1] > 0.5;

                        const dpadLeft = gp.buttons[14] && gp.buttons[14].pressed;
                        const dpadRight = gp.buttons[15] && gp.buttons[15].pressed;
                        const dpadUp = gp.buttons[12] && gp.buttons[12].pressed;
                        const dpadDown = gp.buttons[13] && gp.buttons[13].pressed;

                        const prevL1 = prevGamepadButtons[gamepadConfig.cardPrev] || false;
                        const prevR1 = prevGamepadButtons[gamepadConfig.cardNext] || false;
                        const prevA = prevGamepadButtons[gamepadConfig.confirm] || false;
                        const prevY = prevGamepadButtons[gamepadConfig.castSpell] || false;
                        const prevStart = prevGamepadButtons[9] || false;

                        const prevStickLeft = (prevGamepadAxes[0] !== undefined) ? (prevGamepadAxes[0] < -0.5) : false;
                        const prevStickRight = (prevGamepadAxes[0] !== undefined) ? (prevGamepadAxes[0] > 0.5) : false;
                        const prevStickUp = (prevGamepadAxes[1] !== undefined) ? (prevGamepadAxes[1] < -0.5) : false;
                        const prevStickDown = (prevGamepadAxes[1] !== undefined) ? (prevGamepadAxes[1] > 0.5) : false;

                        const prevDpadLeft = prevGamepadButtons[14] || false;
                        const prevDpadRight = prevGamepadButtons[15] || false;
                        const prevDpadUp = prevGamepadButtons[12] || false;
                        const prevDpadDown = prevGamepadButtons[13] || false;

                        // 前フレームと比較して新しく入力が入った瞬間のみフォーカス移動（チャタリング防止）
                        if ((btnL1 && !prevL1) || (stickLeft && !prevStickLeft) || (dpadLeft && !prevDpadLeft)) {
                            moveCardFocus(-1);
                        }
                        if ((btnR1 && !prevR1) || (stickRight && !prevStickRight) || (dpadRight && !prevDpadRight)) {
                            moveCardFocus(1);
                        }
                        if ((stickUp && !prevStickUp) || (dpadUp && !prevDpadUp)) {
                            moveCardFocusVertical(-1);
                        }
                        if ((stickDown && !prevStickDown) || (dpadDown && !prevDpadDown)) {
                            moveCardFocusVertical(1);
                        }

                        if (btnA && !prevA) {
                            toggleFocusedCard();
                        }
                        if ((btnY && !prevY) || (btnStart && !prevStart)) {
                            let neededCount = turnCount >= 7 ? 2 : 1;
                            neededCount = Math.min(neededCount, player.hand.length);
                            if (selectedPlayerCards.length === neededCount) {
                                castSelectedSpells();
                            }
                        }
                    }

                    // 現在のフレームの状態を記憶
                    prevGamepadButtons = gp.buttons.map(b => b.pressed);
                    prevGamepadAxes = [...gp.axes];
                } else {
                    // 対応インデックスのゲームパッドが失われていればリセット
                    gamepadIndex = null;
                    prevGamepadButtons = [];
                    prevGamepadAxes = [];
                }
            } else {
                prevGamepadButtons = [];
                prevGamepadAxes = [];
            }
        }

        // ボムのかけらアイテムの生成（廃止）
        function spawnBombPiece(x, y, value = 10) {
            // 廃止されたため何もしない
        }

        function initOnlineBattle() {
            isOnlineMode = true;
            setCardMakerScreenActive(false);
            document.getElementById('titleScreen').style.display = 'none';
            isGameRunning = true;

            // 選択されたデッキのロード
            let selectedDeck = (decks.length > 0 && selectedDeckIndex >= 0 && selectedDeckIndex < decks.length) ? decks[selectedDeckIndex] : null;
            let baseActive = selectedDeck ? selectedDeck.active.filter(v => v !== "") : defaultCards.active.slice(0, 6).map(c => c.id);
            let baseAbility = selectedDeck && selectedDeck.ability ? selectedDeck.ability.filter(v => v !== "") : defaultCards.ability.map(c => c.id);
            let basePassive = selectedDeck ? selectedDeck.passive.filter(v => v !== "") : defaultCards.passive.map(c => c.id);
            player.deck = [...baseActive]; player.hand = [...player.deck];
            player.abilities = [...baseAbility];
            player.usedAbilities = [];
            player.ab3Shield = false;
            player.passives = [...basePassive];

            // 金剛身 (p12) 判定による最大HPの設定
            if (player.passives.includes('p12')) {
                player.maxHp = 1200;
                player.hp = 1200;
            } else {
                player.maxHp = 1000;
                player.hp = 1000;
            }

            // プレイヤー初期化
            player.grazeCount = 0; player.pendingDamage = 0; player.pendingHeal = 0; player.recentHits = []; player.recentHits = [];
            player.x = PLAY_WIDTH / 2; player.y = canvas.height * 0.8;
            player.isInvincible = false;
            player.invincibleTimer = 0;

            // パッシブの適用（ボム最大数）
            player.maxBombs = player.passives.includes('p4') ? 4 : 3;
            player.bombs = player.maxBombs;
            player.bombPieces = 0;

            // 相手（cpuオブジェクト）の初期化
            cpu.x = PLAY_WIDTH / 2; cpu.y = canvas.height * 0.2;
            cpu.isInvincible = false;
            cpu.invincibleTimer = 0;

            // 相手のデッキ適用
            if (opponentDeck) {
                cpu.deck = [...opponentDeck.active];
                cpu.hand = [...cpu.deck];
                cpu.abilities = opponentDeck.ability ? [...opponentDeck.ability] : defaultCards.ability.map(c => c.id);
                cpu.usedAbilities = [];
                cpu.ab3Shield = false;
                cpu.passives = [...opponentDeck.passive];
            } else {
                cpu.deck = defaultCards.active.map(c => c.id);
                cpu.hand = [...cpu.deck];
                cpu.abilities = defaultCards.ability.map(c => c.id);
                cpu.usedAbilities = [];
                cpu.ab3Shield = false;
                cpu.passives = defaultCards.passive.map(c => c.id);
            }

            if (cpu.passives.includes('p12')) {
                cpu.maxHp = 1200;
                cpu.hp = 1200;
            } else {
                cpu.maxHp = 1000;
                cpu.hp = 1000;
            }

            cpu.grazeCount = 0; cpu.pendingDamage = 0; cpu.pendingHeal = 0; cpu.recentHits = []; cpu.recentHits = [];
            cpu.maxBombs = cpu.passives.includes('p4') ? 4 : 3;
            cpu.bombs = cpu.maxBombs;
            cpu.bombCooldown = 0;

            activeReigekis.length = 0;
            reigekiCutinTimer = 0;
            bullets.length = 0;
            magicCircles.length = 0;
            gameState = 'BATTLE';
            turnCount = 1;
            selectedPlayerCards = [];

            // ホストが先攻、クライアントが後攻（相手が先攻）
            if (onlineRole === 'host') {
                changePhase('PLANNING', 'PLAYER');
            } else {
                changePhase('PLANNING', 'CPU');
            }

            lastTime = performance.now();
            timeAccumulator = 0;
            startGameLoop();
        }

        function initBattle() {
            // 難易度に応じたCPUの基本パラメータ（移動速度、回避の思考間隔、弾の認識漏れ確率）設定
            if (cpuDifficulty === 'EASY') {
                cpu.speed = 140;
                cpu.thinkInterval = 40;  // 40フレーム(約0.6秒)に1回しか回避を考えない
                cpu.ignoreChance = 0.50;  // 50%の確率で迫る弾をうっかり見落とす（人間味のある被弾）
            } else if (cpuDifficulty === 'NORMAL') {
                cpu.speed = 200;
                cpu.thinkInterval = 15;  // 15フレームに1回思考
                cpu.ignoreChance = 0.20;  // 20%の確率で見落とす
            } else if (cpuDifficulty === 'HARD') {
                cpu.speed = 250;
                cpu.thinkInterval = 5;   // 5フレームに1回思考
                cpu.ignoreChance = 0.05;  // 5%の確率で見落とす
            } else if (cpuDifficulty === 'LUNATIC') {
                cpu.speed = 300;
                cpu.thinkInterval = 1;   // 毎フレーム超高速思考
                cpu.ignoreChance = 0.00;  // 0%で見落とさない（完全見切り）
            }
            cpu.thinkTimer = 0;
            resetPlayerShipCombatState();
            player.x = PLAY_WIDTH / 2; player.y = canvas.height * 0.8;
            player.isInvincible = false;
            player.invincibleTimer = 0;

            // デッキのロードと手札生成
            let selectedDeck = (decks.length > 0 && selectedDeckIndex >= 0 && selectedDeckIndex < decks.length) ? decks[selectedDeckIndex] : null;
            let baseActive = selectedDeck ? selectedDeck.active.filter(v => v !== "") : defaultCards.active.slice(0, 6).map(c => c.id);
            let basePassive = selectedDeck ? selectedDeck.passive.filter(v => v !== "") : defaultCards.passive.map(c => c.id);
            player.deck = [...baseActive]; player.hand = [...player.deck];
            let baseAbility = selectedDeck && selectedDeck.ability ? selectedDeck.ability.filter(v => v !== "") : defaultCards.ability.map(c => c.id);
            player.abilities = [...baseAbility];
            player.usedAbilities = [];
            player.ab3Shield = false;
            player.passives = [...basePassive];

            // 金剛身 (p12) 判定による最大HPの設定
            if (player.passives.includes('p12')) {
                player.maxHp = 1200;
                player.hp = 1200;
            } else {
                player.maxHp = 1000;
                player.hp = 1000;
            }

            if (cpu.passives.includes('p12')) {
                cpu.maxHp = 1200;
                cpu.hp = 1200;
            } else {
                cpu.maxHp = 1000;
                cpu.hp = 1000;
            }

            player.grazeCount = 0; player.pendingDamage = 0; player.pendingHeal = 0; player.recentHits = []; player.recentHits = [];

            // パッシブ効果の適用
            if (player.passives.includes('p4')) {
                player.maxBombs = 4;
                player.bombs = 4;
            } else {
                player.maxBombs = 3;
                player.bombs = 3;
            }
            player.bombPieces = 0;

            cpu.bombs = 3;
            cpu.maxBombs = 3;
            cpu.bombCooldown = 0;
            cpu.isInvincible = false;
            cpu.invincibleTimer = 0;

            activeReigekis.length = 0;
            reigekiCutinTimer = 0;
            reigekiCutinOwner = 'PLAYER';
            prevBombInput = false;
            activeEffects.length = 0; // エフェクト配列のクリア
            player.p7Triggered = false; // HP25%以下自動回復フラグ
            cpu.p7Triggered = false;
            cpu.hp = 1000; cpu.pendingDamage = 0; cpu.pendingHeal = 0; cpu.grazeCount = 0; cpu.recentHits = []; cpu.x = PLAY_WIDTH / 2; cpu.y = canvas.height * 0.2;
            cpu.targetX = cpu.x; cpu.targetY = cpu.y;
            bullets.length = 0;
            magicCircles.length = 0;
            gameState = 'BATTLE';
            turnCount = 1;
            selectedPlayerCards = []; // リセット

            // CPUのデッキ・アビリティ・パッシブをプレイヤーと同じ枚数制限に設定してバランス調整
            let allActiveIds = defaultCards.active.map(c => c.id);
            let cpuDeck = [];
            while (true) {
                let shuffledActives = [...allActiveIds].sort(() => Math.random() - 0.5);
                let candidateDeck = shuffledActives.slice(0, 6);
                let totalCost = candidateDeck.reduce((sum, id) => {
                    const card = defaultCards.active.find(c => c.id === id);
                    return sum + (card ? card.cost : 0);
                }, 0);
                if (totalCost <= 20) {
                    cpuDeck = candidateDeck;
                    break;
                }
            }
            cpu.deck = cpuDeck;
            cpu.hand = [...cpu.deck];

            let allAbilityIds = defaultCards.ability.map(c => c.id);
            let shuffledAbilities = [...allAbilityIds].sort(() => Math.random() - 0.5);
            cpu.abilities = shuffledAbilities.slice(0, 3);
            cpu.usedAbilities = [];
            cpu.ab3Shield = false;

            let allPassiveIds = defaultCards.passive.map(c => c.id);
            let shuffledPassives = [...allPassiveIds].sort(() => Math.random() - 0.5);
            let numPassives = cpuDifficulty === 'EASY' ? 1 : cpuDifficulty === 'NORMAL' ? 2 : cpuDifficulty === 'HARD' ? 3 : 4;
            cpu.passives = shuffledPassives.slice(0, numPassives);

            changePhase('PLANNING', 'PLAYER'); // プレイヤー先攻で開始
        }

        function applyPassives() {
            player.speed = 405; player.slowSpeed = 135; player.grazeRadius = 30;
            cpu.speed = 200; cpu.slowSpeed = 70; cpu.grazeRadius = 30;

            if (turnCount === 1) return; // 第1ターンはパッシブ無効

            // player パッシブ
            if (player.passives.includes('p2')) {
                player.speed = 500;
                player.slowSpeed = 170;
            }
            if (player.passives.includes('p9')) {
                player.speed = Math.floor(player.speed * 1.12);
                player.slowSpeed = Math.floor(player.slowSpeed * 1.12);
            }
            if (player.passives.includes('p18')) {
                player.slowSpeed = Math.floor(player.slowSpeed * 1.25); // 韋駄天 (低速速度+25%)
            }
            if (player.passives.includes('p3')) player.grazeRadius = 45;

            // cpu パッシブ
            if (cpu.passives.includes('p2')) {
                cpu.speed = 280;
                cpu.slowSpeed = 95;
            }
            if (cpu.passives.includes('p9')) {
                cpu.speed = Math.floor(cpu.speed * 1.12);
                cpu.slowSpeed = Math.floor(cpu.slowSpeed * 1.12);
            }
            if (cpu.passives.includes('p18')) {
                cpu.slowSpeed = Math.floor(cpu.slowSpeed * 1.25); // 韋駄天 (低速速度+25%)
            }
            if (cpu.passives.includes('p3')) cpu.grazeRadius = 45;
        }

        let selectedPlayerCards = []; // PLANNINGフェーズでのプレイヤーのカード選択インデックス

        function fillHandAbilities(owner = 'PLAYER') {
            let target = owner === 'PLAYER' ? player : cpu;
            if (!target.abilities) target.abilities = [];
            if (!target.usedAbilities) target.usedAbilities = [];
            if (!target.hand) target.hand = [];

            // 手札の長さが6になるまで、装備アビリティ(未使用かつ手札にないもの)からランダムに補充
            while (target.hand.length < 6) {
                let candidates = target.abilities.filter(id => id && !target.usedAbilities.includes(id) && !target.hand.includes(id));
                if (candidates.length === 0) break; // 補充できるアビリティがなければ終了

                let randIdx = Math.floor(Math.random() * candidates.length);
                let chosenId = candidates[randIdx];
                target.hand.push(chosenId);
            }
        }

        function changePhase(phase, owner) {
            if (isCustomCardTesting) return;
            if (gameState !== 'BATTLE') return;

            battlePhase = phase;
            turnOwner = owner;

            // 古い決定ボタンがあればフェーズ移行時に確実に消去
            const oldBtn = document.querySelector('.cast-btn');
            if (oldBtn) oldBtn.remove();

            if (phase === 'PLANNING') {
                // 憤怒の炎 (p22) バフの準備＆更新
                player.p22Buff = (turnCount > 1 && player.hitLastTurn) || false;
                player.hitLastTurn = false; // 消費
                cpu.p22Buff = (turnCount > 1 && cpu.hitLastTurn) || false;
                cpu.hitLastTurn = false; // 消費

                // 幸運のダイス (p23) / 霊素調和 (p26) の処理 (毎ターン開始時)
                if (turnCount > 1) {
                    // PLAYER の開始時パッシブ
                    if (player.passives.includes('p23') && Math.random() < 0.10) {
                        if (Math.random() < 0.5) {
                            player.isInvincible = true;
                            player.invincibleTimer = 1.5;
                            addBattleEffect("【幸運のダイス】 完全無敵(1.5秒)獲得！", "#ffff88");
                        } else {
                            if (player.bombs < player.maxBombs) {
                                player.bombs++;
                                addBattleEffect("【幸運のダイス】 ボムが1つ回復！", "#aaffaa");
                            }
                        }
                    }
                    if (player.passives.includes('p26') && Math.random() < 0.20) {
                        if (player.bombs < player.maxBombs) {
                            player.bombs++;
                            addBattleEffect("【霊素調和】 ボムが1つ回復！", "#aaffaa");
                        }
                    }

                    // CPU の開始時パッシブ
                    if (cpu.passives.includes('p23') && Math.random() < 0.10) {
                        if (Math.random() < 0.5) {
                            cpu.isInvincible = true;
                            cpu.invincibleTimer = 1.5;
                            addBattleEffect("【幸運のダイス】 相手が完全無敵(1.5秒)を獲得！", "#ffff88");
                        } else {
                            if (cpu.bombs < cpu.maxBombs) {
                                cpu.bombs++;
                                addBattleEffect("【幸運のダイス】 相手のボムが1つ回復！", "#ffaacc");
                            }
                        }
                    }
                    if (cpu.passives.includes('p26') && Math.random() < 0.20) {
                        if (cpu.bombs < cpu.maxBombs) {
                            cpu.bombs++;
                            addBattleEffect("【霊素調和】 相手のボムが1つ回復！", "#ffaacc");
                        }
                    }
                }

                // 6ターンごとの一括カードリセット (1ターン目、7ターン目、13ターン目...)
                // ターン内の所有者切り替え（CPUへの移行時）に重複リロードが走るバグを防ぐため、PLAYERターン開始時にのみ実行する
                if (owner === 'PLAYER' && (turnCount - 1) % 6 === 0) {
                    player.hand = [...player.deck];
                    player.usedAbilities = [];
                    cpu.hand = [...cpu.deck];
                    cpu.usedAbilities = [];
                    // 戦闘中ならリロードエフェクトを出す
                    if (turnCount > 1) {
                        addBattleEffect("◆ デッキ ＆ アビリティ 全リロード！ ◆", "#ffff00");
                    }
                }

                // アビリティによる手札の空き枠の穴埋め補充
                fillHandAbilities('PLAYER');
                fillHandAbilities('CPU');

                applyPassives();
                selectedPlayerCards = []; // フェーズ移行時に選択をクリア
                battleOverlay.classList.remove('hidden');
                let turnText = turnCount === 1 ? "第1ターン (パッシブ無効)" : `第${turnCount}ターン`;

                if (owner === 'PLAYER') {
                    if (turnCount >= 7) {
                        phaseText.innerHTML = `${turnText}<br><span style="color:#00ffff; font-family:'Noto Serif JP',serif; font-size:22px;">あなたのターン：策謀 (T7以降 同時2枚使用可能！)</span><br><span style="font-size:12px;color:#ffaaff;margin-top:6px;display:block;">[1]〜[6]キー またはクリックでカードを2枚選択してください</span>`;
                    } else {
                        phaseText.innerHTML = `${turnText}<br><span style="color:#00ffff; font-family:'Noto Serif JP',serif; font-size:22px;">あなたのターン：策謀</span><br><span style="font-size:12px;color:#aaa;margin-top:6px;display:block;">[1]〜[6]キー またはクリックでカードを選択</span>`;
                    }
                    renderHand();
                } else {
                    if (turnCount >= 7) {
                        phaseText.innerHTML = `${turnText}<br><span style="color:#ff5555; font-family:'Noto Serif JP',serif; font-size:22px;">相手のターン：策謀 (T7以降 同時2枚使用！)</span><br><span style="font-size:12px;color:#aaa;margin-top:6px;display:block;">相手がカードを2枚選んでいます...</span>`;
                    } else {
                        phaseText.innerHTML = `${turnText}<br><span style="color:#ff5555; font-family:'Noto Serif JP',serif; font-size:22px;">相手のターン：策謀</span><br><span style="font-size:12px;color:#aaa;margin-top:6px;display:block;">相手がカードを選んでいます...</span>`;
                    }
                    handContainer.innerHTML = '';

                    // オンライン対戦中は自動思考タイマーを起動させず、通信経由でのキャスト情報を待つ
                    if (isOnlineMode) {
                        return;
                    }

                    setTimeout(() => {
                        if (gameState !== 'BATTLE') return;

                        // CPUのアビリティ使用判断AI
                        let abIdsInHand = cpu.hand.filter(id => id && id.startsWith('ab'));
                        let chosenAbiId = null;

                        if (abIdsInHand.length > 0) {
                            // 1. 瀕死（HP<350）時の生命息吹(ab2)・霊力還元(ab6)の緊急回復
                            if (cpu.hp < 350) {
                                if (abIdsInHand.includes('ab2')) chosenAbiId = 'ab2';
                                else if (abIdsInHand.includes('ab6')) chosenAbiId = 'ab6';
                            }
                            // 2. とどめ（プレイヤーHP<=120）時の波状爆撃(ab4)の奇襲
                            if (!chosenAbiId && player.hp <= 120 && abIdsInHand.includes('ab4')) {
                                chosenAbiId = 'ab4';
                            }
                            // 3. ボム枯渇時の霊力充填(ab1)
                            if (!chosenAbiId && cpu.bombs === 0 && abIdsInHand.includes('ab1')) {
                                chosenAbiId = 'ab1';
                            }
                            // 4. 防御目的の瞬間結界(ab5)・精神統一(ab3)
                            if (!chosenAbiId && cpu.hp < 500 && cpu.bombs === 0) {
                                if (abIdsInHand.includes('ab5') && Math.random() < 0.6) chosenAbiId = 'ab5';
                                else if (abIdsInHand.includes('ab3') && Math.random() < 0.6) chosenAbiId = 'ab3';
                            }

                            // 5. 手札がすべてアビリティカードの場合は、どれか1つを必ず使う
                            if (!chosenAbiId && cpu.hand.every(id => id && id.startsWith('ab'))) {
                                chosenAbiId = abIdsInHand[Math.floor(Math.random() * abIdsInHand.length)];
                            }

                            // 6. 通常時もたまにトリッキーに使う (25%の確率)
                            if (!chosenAbiId && Math.random() < 0.25) {
                                chosenAbiId = abIdsInHand[Math.floor(Math.random() * abIdsInHand.length)];
                            }
                        }

                        let selectedIds = [];

                        if (turnCount >= 7) {
                            // 2枚選ぶ
                            if (chosenAbiId) {
                                selectedIds.push(chosenAbiId);
                            }
                            let needed = 2 - selectedIds.length;
                            for (let i = 0; i < needed; i++) {
                                let remaining = cpu.hand.filter(id => id && !selectedIds.includes(id));
                                if (remaining.length === 0) break;
                                // アクティブカードを優先
                                let actives = remaining.filter(id => !id.startsWith('ab'));
                                if (actives.length > 0) {
                                    let picked = actives[Math.floor(Math.random() * actives.length)];
                                    selectedIds.push(picked);
                                } else {
                                    let picked = remaining[Math.floor(Math.random() * remaining.length)];
                                    selectedIds.push(picked);
                                }
                            }
                        } else {
                            // 1枚選ぶ
                            if (chosenAbiId) {
                                selectedIds.push(chosenAbiId);
                            } else {
                                let actives = cpu.hand.filter(id => id && !id.startsWith('ab'));
                                if (actives.length > 0) {
                                    let picked = actives[Math.floor(Math.random() * actives.length)];
                                    selectedIds.push(picked);
                                } else if (abIdsInHand.length > 0) {
                                    let picked = abIdsInHand[Math.floor(Math.random() * abIdsInHand.length)];
                                    selectedIds.push(picked);
                                }
                            }
                        }

                        if (selectedIds.length > 0) {
                            selectedIds = filterCustomCompatibleCastIds(selectedIds);
                            // 手札から消費
                            selectedIds.forEach(id => {
                                let idx = cpu.hand.indexOf(id);
                                if (idx !== -1) {
                                    cpu.hand.splice(idx, 1);
                                }
                            });

                            let abilityIds = selectedIds.filter(id => id && id.startsWith('ab'));
                            let activeIds = selectedIds.filter(id => id && !id.startsWith('ab'));

                            if (abilityIds.length > 0) {
                                abilityIds.forEach(id => {
                                    applyAbilityEffect(id, 'CPU');
                                });
                            }

                            fillHandAbilities('CPU');

                            if (activeIds.length > 0) {
                                startActionPhase(activeIds);
                            } else {
                                changePhase('RESOLUTION', 'CPU');
                                resolutionTimer = 0.8;
                            }
                        } else {
                            fillHandAbilities('CPU');
                            changePhase('RESOLUTION', 'CPU');
                            resolutionTimer = 0.5;
                        }
                    }, 1500);
                }
            } else if (phase === 'ACTION') {
                battleOverlay.classList.add('hidden');
            } else if (phase === 'RESOLUTION') {
                battleOverlay.classList.remove('hidden');
                handContainer.innerHTML = '';

                let t = turnCount - 1;
                let baseDmgMult = Math.pow(2, (t * t + 15 * t) / 450);

                // p24 共鳴波動 の適用（相手の歪み倍率の増加量が 15% 上昇）
                let playerDmgMult = baseDmgMult;
                let cpuDmgMult = baseDmgMult;
                if (cpu.passives.includes('p24') && t > 0) {
                    playerDmgMult = 1.0 + (baseDmgMult - 1.0) * 1.15;
                }
                if (player.passives.includes('p24') && t > 0) {
                    cpuDmgMult = 1.0 + (baseDmgMult - 1.0) * 1.15;
                }

                let healReducePercent = (400 / 59) * (Math.pow(3.95, t / 15) - 1);
                let healMult = Math.max(0, 1 - (healReducePercent / 100));

                let playerDmg = Math.floor(player.pendingDamage * playerDmgMult);
                let cpuDmg = Math.floor(cpu.pendingDamage * cpuDmgMult);
                let playerHeal = Math.floor(player.pendingHeal * healMult);
                let cpuHeal = Math.floor(cpu.pendingHeal * healMult);
                let pMsg = [];

                if (turnCount > 1) {
                    if (playerDmg > 0 && player.passives.includes('p1')) {
                        let reduce = Math.min(playerDmg, 20); playerDmg -= reduce;
                        pMsg.push(`[PLAYER] パッシブ被弾軽減: ダメージ${reduce}軽減`);
                    }
                    if (cpuDmg > 0 && cpu.passives.includes('p1')) {
                        let reduce = Math.min(cpuDmg, 20); cpuDmg -= reduce;
                        let oppLabel = isOnlineMode ? 'ENEMY' : 'CPU';
                        pMsg.push(`[${oppLabel}] パッシブ被弾軽減: ダメージ${reduce}軽減`);
                    }
                }

                // 【急】精神統一の半減シールド処理
                if (playerDmg > 0 && player.ab3Shield) {
                    let prevDmg = playerDmg;
                    playerDmg = Math.floor(playerDmg / 2);
                    player.ab3Shield = false; // 消費
                    pMsg.push(`[PLAYER] 【急】精神統一シールド：ダメージ${prevDmg - playerDmg}軽減(半減)`);
                }
                if (cpuDmg > 0 && cpu.ab3Shield) {
                    let prevDmg = cpuDmg;
                    cpuDmg = Math.floor(cpuDmg / 2);
                    cpu.ab3Shield = false; // 消費
                    let oppLabel = isOnlineMode ? 'ENEMY' : 'CPU';
                    pMsg.push(`[${oppLabel}] 【急】精神統一シールド：ダメージ${prevDmg - cpuDmg}軽減(半減)`);
                }

                player.hp -= playerDmg;
                // p25 絶体絶命 (プレイヤー踏みとどまり判定)
                if (turnCount > 1 && player.hp <= 0 && player.passives.includes('p25') && !player.p25Triggered) {
                    player.hp = 1;
                    player.p25Triggered = true;
                    player.isInvincible = true;
                    player.invincibleTimer = 1.5;
                    pMsg.push(`[PLAYER] 【絶体絶命】 発動！ 一度だけHP1で踏みとどまり完全無敵！`);
                }

                cpu.hp -= cpuDmg;
                // p25 絶体絶命 (CPU踏みとどまり判定)
                if (turnCount > 1 && cpu.hp <= 0 && cpu.passives.includes('p25') && !cpu.p25Triggered) {
                    cpu.hp = 1;
                    cpu.p25Triggered = true;
                    cpu.isInvincible = true;
                    cpu.invincibleTimer = 1.5;
                    let oppLabel = isOnlineMode ? 'ENEMY' : 'CPU';
                    pMsg.push(`[${oppLabel}] 【絶体絶命】 発動！ 一度だけHP1で踏みとどまり完全無敵！`);
                }

                player.hp = Math.min(player.maxHp || 1000, player.hp + playerHeal);
                cpu.hp = Math.min(cpu.maxHp || 1000, cpu.hp + cpuHeal);
                player.pendingDamage = 0; cpu.pendingDamage = 0; player.pendingHeal = 0; cpu.pendingHeal = 0;
                player.recentHits = []; cpu.recentHits = [];

                let html = `<span style="font-family:'Noto Serif JP',serif; font-size:24px; color:#ffcc00; letter-spacing:2px;">精算フェーズ</span><br>`;
                if (t > 0) html += `<span style="font-size:12px; color:#cccccc;">【境界の歪み】 ダメージ ${baseDmgMult.toFixed(2)}倍 / 回復量 -${Math.floor(healReducePercent)}%</span><br>`;
                html += `<br><span style="font-size:18px; color:#ff8888;">PLAYER: -${playerDmg} DMG</span>`;
                if (playerHeal > 0) html += ` <span style="font-size:18px; color:#88ff88;">(+${playerHeal} HP)</span>`;
                let oppLabel = isOnlineMode ? 'ENEMY' : 'CPU';
                html += `<br><span style="font-size:18px; color:#ff8888;">${oppLabel}: -${cpuDmg} DMG</span>`;
                if (cpuHeal > 0) html += ` <span style="font-size:18px; color:#88ff88;">(+${cpuHeal} HP)</span>`;
                html += `<br>`;

                if (pMsg.length > 0) html += `<br><span style="font-size:12px; color:#88ff88; line-height:1.4;">${pMsg.join('<br>')}</span>`;
                phaseText.innerHTML = html;
                phaseText.style.color = "#ffffff";

                checkDeath();

                if (gameState === 'BATTLE') {
                    resolutionTimer = 4.0;
                }
            }
        }

        // 変数の大文字小文字を区別せずに取得・設定するグローバルヘルパー（O(1)高速版）
        const _bulletVarLowerCache = Object.create(null);
        window.getBulletVar = function(variables, name) {
            if (!variables) return undefined;
            let val = variables[name];
            if (val !== undefined) return val;
            let lowerName = _bulletVarLowerCache[name];
            if (lowerName === undefined) {
                lowerName = _bulletVarLowerCache[name] = name.toLowerCase();
            }
            if (lowerName !== name) {
                return variables[lowerName];
            }
            return undefined;
        };

        window.setBulletVar = function(variables, name, value) {
            if (!variables) return;
            if (variables[name] !== undefined || Object.prototype.hasOwnProperty.call(variables, name)) {
                variables[name] = value;
                return;
            }
            let lowerName = _bulletVarLowerCache[name];
            if (lowerName === undefined) {
                lowerName = _bulletVarLowerCache[name] = name.toLowerCase();
            }
            if (lowerName !== name && (variables[lowerName] !== undefined || Object.prototype.hasOwnProperty.call(variables, lowerName))) {
                variables[lowerName] = value;
                return;
            }
            variables[name] = value;
        };

        window.hasBulletVar = function(variables, name) {
            if (!variables) return false;
            if (variables[name] !== undefined || Object.prototype.hasOwnProperty.call(variables, name)) return true;
            let lowerName = _bulletVarLowerCache[name];
            if (lowerName === undefined) {
                lowerName = _bulletVarLowerCache[name] = name.toLowerCase();
            }
            if (lowerName !== name && (variables[lowerName] !== undefined || Object.prototype.hasOwnProperty.call(variables, lowerName))) {
                return true;
            }
            return false;
        };
