/**
 * Danmaku DSL TypeScript Definition File
 * VS Code IntelliSense / Autocomplete Support
 */

declare type BulletType = 'normal' | 'trail' | 'laser';
declare type BulletImage = 'ohuda' | 'kome' | 'star' | 'b_star' | 'onmyoutama' | 'marutama' | 'ootama' | 'poihuru' | 'uroko' | 'sword' | 'knife' | 'kunai1' | 'kunai2' | 'virus' | 'dangan' | 'tyoudan' | 'butterfly' | 'onryou_red' | 'onryou_blue' | 'onryou_green' | 'onryou_yellow' | 'onryou' | 'onryou_light_red' | 'onryou_light_blue' | 'onryou_light_green' | 'onryou_light_yellow' | 'onryou_light' | 'mahoujin' | 'mahoujin64' | 'mahoujin128' | 'none';
declare type CoordMode = 'relative' | 'absolute';
declare type BlendMode = 'lighter' | 'source-over';
declare type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';
declare type TweenMode = 'seconds' | 'frames' | 'step' | 'vecstep';
declare type SoundName = 'shot' | 'tan00' | 'kira00' | 'cat00' | 'damage00' | 'damage01' | 'cardget' | 'fault' | 'pldead00' | 'timeout';

/**
 * 全方位リング弾を生成します。
 * @param bulletType 弾種 ('normal' | 'trail' | 'laser')
 * @param color 弾色 (例: '#ff3344')
 * @param speed 弾速 (例: 170)
 * @param angle 発射角度 (例: angle, angle + 15)
 * @param count 弾数 (例: 16)
 * @param offsetX Xオフセット (デフォルト: 0)
 * @param offsetY Yオフセット (デフォルト: 0)
 * @param radius 描画サイズ半径 (デフォルト: 20)
 * @param bulletImage 弾画像 ('ohuda' | 'kome' | 'star' | 'b_star' | 'onmyoutama' | 'marutama' | 'ootama' | 'poihuru' | 'uroko' | 'sword' | 'knife' | 'kunai1' | 'kunai2' | 'virus' | 'dangan' | 'none')
 * @param coordMode 座標空間 ('relative' | 'absolute')
 * @param hitRadius 当たり判定半径 (例: 6)
 */

export interface BulletOptions {
    type?: BulletType | 'life';
    bulletType?: BulletType | 'life';
    color?: string;
    speed?: number | string;
    accel?: number | string;
    acceleration?: number | string;
    angle?: number | string;
    radius?: number | string;
    hitRadius?: number | string;
    image?: BulletImage | string;
    bulletImage?: BulletImage | string;
    coordMode?: CoordMode;
    isAbsolute?: boolean | string;
    x?: number | string;
    y?: number | string;
    offsetX?: number | string;
    offsetY?: number | string;
    way?: number | string;
    count?: number | string;
    distance?: number | string;
    distanceType?: 'total' | 'step';
    destroyResist?: boolean | string;
    resist?: boolean | string;
    health?: number | string;
    blend?: BlendMode | string;
    additive?: boolean | string;
    growTime?: number | string;
    keepTime?: number | string;
    shrinkTime?: number | string;
    round?: boolean | string;
    laserWidth?: number | string;
    laserLength?: number | string;
    hitLength?: number | string;
    laserOffset?: number | string;
    hitOffset?: number | string;
    warningTime?: number | string;
    activeTime?: number | string;
    warningWidth?: number | string;
    warningImage?: BulletImage | string;
    originOrb?: boolean | string;
    transparency?: number | string;
    [key: string]: any;
}

/**
 * 統合版 汎用弾を発射します。
 */
declare function bullet(options: BulletOptions): void;

declare type ShapeName =
    | 'circle' | 'ellipse' | 'triangle' | 'square' | 'diamond'
    | 'pentagon' | 'hexagon' | 'octagon' | 'polygon'
    | 'star' | 'star4' | 'pentagram' | 'hexagram'
    | 'heart' | 'cross' | 'x' | 'flower' | 'butterfly'
    | 'crescent' | 'infinity' | 'spiral' | 'wave'
    | 'arrow' | 'line' | 'arc' | 'grid'
    | string;

declare type ShapeEmitMode =
    | 'expand' | 'move' | 'place' | 'outward' | 'inward' | 'normal' | 'tangent' | 'draw'
    | string;

declare type ShapeDirection = number | string | 'player' | 'target' | 'aim' | 'up' | 'down' | 'left' | 'right';
declare type ShapeBulletDir = 'auto' | 'outward' | 'inward' | 'tangent' | 'normal' | 'shape' | 'move' | 'target' | number | string;

export interface ShapeOptions extends BulletOptions {
    /** 図形の種類 ('star' | 'pentagram' | 'hexagram' | 'heart' | 'butterfly' | 'flower' | 'crescent' | 'circle' | 'triangle' | 'square' | 'polygon' | 'arrow' 等) */
    shape?: ShapeName;
    /** 出し方 ('expand' | 'move' | 'place' | 'outward' | 'inward' | 'normal' | 'tangent' | 'draw') */
    mode?: ShapeEmitMode;
    /** 弾数 (デフォルト: 図形に応じて 24〜32) */
    count?: number | string;
    /** 図形の半径(px)。expand時はデフォルト0、それ以外はデフォルト100 */
    size?: number | string;
    /** 図形自体の向き（度数法または 'player' | 'up' | 'down' | 'left' | 'right'） */
    angle?: ShapeDirection;
    /** moveモード時に図形全体が飛ぶ方向（省略時は angle と同じ） */
    moveAngle?: ShapeDirection;
    /** 発射角度に加えるひねり角度（度） */
    twist?: number | string;
    /** 各弾の向き / スプライト向き ('auto' | 'outward' | 'inward' | 'tangent' | 'normal' | 'shape' | 'target' | 数値) */
    bulletDir?: ShapeBulletDir;
    /** 多角形の角数・星の頂点数・花の花びら数 */
    sides?: number | string;
    /** 星や花の凹み比率 (0.1〜0.95) */
    innerRatio?: number | string;
    /** 渦巻きの巻数・サイン波の波数 */
    turns?: number | string;
    /** 円弧 (arc) の開き角（度） */
    arcAngle?: number | string;
    /** 縦横比 (ellipse / square / diamond / wave / infinity / grid) */
    aspect?: number | string;
    /** X/Y方向の倍率・反転 */
    scaleX?: number | string;
    scaleY?: number | string;
    flipX?: boolean | string;
    flipY?: boolean | string;
    /** 同心多重レイヤー数 */
    layers?: number | string;
    /** trueで内側を同心レイヤーで埋める */
    fill?: boolean | string;
    /** 逆回りにする */
    reverse?: boolean | string;
    /** drawモード: 何フレームごとに描画するか (デフォルト: 1) */
    interval?: number | string;
    /** drawモード: 1回に出す弾数 (デフォルト: 1) */
    step?: number | string;
    /** drawモード: 描画した弾の飛び方 ('auto' | 'place' | 'move' | 'expand' | 'outward' | 'inward' | 'normal' | 'tangent') */
    drawMode?: ShapeEmitMode | 'auto';
    /** drawモード: trueで描き終わるまで速度0にし完了時に一斉発射。数値Nを指定すると描き終わり後さらにNフレーム停止してから発射 */
    hold?: boolean | number | string;
    /** drawモード: 描画完了までスクリプトを待機するか */
    wait?: boolean | string;
    /** drawモード: 発射元の移動に追従するか */
    follow?: boolean | string;
}

/**
 * 特定の図形（星・ハート・多角形・蝶・三日月など）を好みの出し方と向きで発射します。
 */
declare function shape(options: ShapeOptions): void;
declare function shape(
    shapeName: ShapeName,
    mode?: ShapeEmitMode,
    angle?: ShapeDirection,
    speed?: number | string,
    count?: number | string,
    size?: number | string,
    image?: BulletImage | string,
    color?: string
): void;
declare function spawnShape(options: ShapeOptions): void;

declare function spawnRing(
    bulletType: BulletType,
    color: string,
    speed: number | string,
    angle: number | string,
    count: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    radius?: number | string,
    bulletImage?: BulletImage,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * 扇状（Way）弾を生成します。
 */
declare function spawnWay(
    bulletType: BulletType,
    color: string,
    speed: number | string,
    angle: number | string,
    count: number | string,
    spread: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    radius?: number | string,
    bulletImage?: BulletImage,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * 直線単発弾を生成します。
 */
declare function spawnStraight(
    bulletType: BulletType,
    color: string,
    speed: number | string,
    angle: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    radius?: number | string,
    bulletImage?: BulletImage,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * トレイル（軌跡）弾を生成します。
 */
declare function spawnTrail(
    color: string,
    speed: number | string,
    angle: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    radius?: number | string,
    growTime?: number | string,
    keepTime?: number | string,
    shrinkTime?: number | string,
    round?: boolean | string,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * レーザーWay弾を生成します。
 */
declare function spawnLaserWay(
    color: string,
    radius: number | string,
    speed: number | string,
    angle: number | string,
    count: number | string,
    spread: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    growTime?: number | string,
    keepTime?: number | string,
    shrinkTime?: number | string,
    round?: boolean | string,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * レーザーリング弾を生成します。
 */
declare function spawnLaserRing(
    color: string,
    radius: number | string,
    speed: number | string,
    angle: number | string,
    count: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    growTime?: number | string,
    keepTime?: number | string,
    shrinkTime?: number | string,
    round?: boolean | string,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * 極太ビームレーザーを生成します。
 */
declare function spawnBeam(
    warningTime: number | string,
    activeTime: number | string,
    laserWidth: number | string,
    angle: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    coordMode?: CoordMode,
    hitRadius?: number | string
): void;

/**
 * 魔法陣（子機）を配置します。
 */
declare function spawnMagicCircle(
    color: string,
    radius: number | string,
    duration: number | string,
    offsetX?: number | string,
    offsetY?: number | string,
    coordMode?: CoordMode
): void;

/**
 * ターゲット（自機）の方向へ発射角度（angle）を設定します。
 * ※弾スクリプト内で使用した場合、弾自身の位置から自機を狙います。
 */
declare function aimAtTarget(): void;

/**
 * エネミー（ボス）から見たターゲット（自機）の方向へ発射角度（angle）を設定します。
 * 弾スクリプト（bulletScript）内で使用すると、各弾自身の位置ではなくボスの位置を基準に自機を狙うため、
 * 展開された弾幕の形状・フォーメーションを崩さずにそのまま自機へ向けることができます。
 */
declare function aimFromEnemy(): void;
declare function aimAtTargetFromEnemy(): void;

/**
 * 指定した座標へ向けて発射角度（angle）を設定します。
 */
declare function aimAt(targetX: number | string, targetY: number | string): void;

/**
 * 発射元（ボス等）を指定の座標へ即座に移動させます。
 */
declare function moveTo(x: number | string, y: number | string): void;

/**
 * 発射元（ボス等）を指定の座標へ指定フレーム数かけて移動させます（ランダムブレ幅指定可）。
 */
declare function moving(
    x: number | string,
    y: number | string,
    frames: number | string,
    randX?: number | string,
    randY?: number | string
): void;

/**
 * @deprecated 旧式コマンドです。座標・フレーム・ランダム性指定には `moving()` を使用してください。
 * 発射元（ボス等）を指定の座標へ指定秒数かけて移動させます。
 */
declare function slideTo(x: number | string, y: number | string, duration: number | string): void;

/**
 * 指定秒数だけ処理を待機します。
 */
declare function wait(seconds: number | string): void;

/**
 * 指定した回数だけ処理を繰り返します。
 */
declare function repeat(count: number | string): void;

/**
 * 変数を時間をかけて滑らかに変化させます。
 */
declare function tween(
    varName: string,
    fromVal: number | string,
    toVal: number | string,
    mode?: TweenMode,
    duration?: number | string,
    easing?: EasingType
): void;

/**
 * 完了待機付きで変数を変化させます。
 */
declare function tweenWait(
    varName: string,
    fromVal: number | string,
    toVal: number | string,
    mode?: TweenMode,
    duration?: number | string,
    easing?: EasingType
): void;

/**
 * 角度（angle）を滑らかに変化させます。
 */
declare function tweenAngle(
    fromAngle: number | string,
    toAngle: number | string,
    mode?: 'seconds' | 'frames',
    duration?: number | string,
    easing?: EasingType
): void;

/**
 * 効果音（SE）を再生します。
 */
declare function playSound(soundName: SoundName): void;

/**
 * 弾速を減速させます。
 */
declare function slow(effect: number | string, delay?: number | string): void;

/**
 * 弾速を加速させます。
 */
declare function fast(effect: number | string, delay?: number | string): void;

/**
 * 画面端で弾を反射（バウンス）させます。
 */
declare function bounce(): void;

/**
 * 弾をホーミング追尾弾にします。
 */
declare function homing(turnSpeed?: number | string): void;

/**
 * ランダムな数値を返します。
 */
declare function rand(min: number, max: number): number;

/** 現在の発射角度 */
declare let angle: number;
/** 現在の弾速 */
declare let speed: number;
/** X座標オフセット */
declare let x_offset: number;
/** Y座標オフセット */
declare let y_offset: number;
/** 経過秒数 */
declare let second: number;
/** 経過フレーム数 */
declare let frame: number;
/** 一筆書き(draw)完了からの経過フレーム数（描画中は -1、完了後は全弾同時に 1, 2, 3...） */
declare const drawFrame: number;
/** drawFrame のエイリアス */
declare const shapeFrame: number;
/** 一筆書き(draw)完了からの経過秒数（描画中は -1） */
declare const drawSecond: number;
/** 一筆書き(draw)完了フラグ（描画中: 0 / 完了後: 1） */
declare const drawDone: number;
/** 弾画像の回転角度 */
declare let spriteAngle: number;

/** 弾の合成モード ('lighter' または 'source-over') */
declare let blend: BlendMode | string;
/** 加算合成フラグ */
declare let additive: boolean;
/** 自機の機体番号 (1:normal, 2:missile, 3:slash, 4:snake, 5:knife, 6:wave, 7:idol, 8:butterfly) */
declare const shottype: number;
/** 自機の機体番号 (shottype のエイリアス) */
declare const shotType: number;
/** 自機の機体ID文字列 ('normal' | 'missile' | 'slash' | 'snake' | 'knife' | 'wave' | 'idol' | 'butterfly') */
declare const shipType: string;
/** 自機の機体ID文字列 (shipType のエイリアス) */
declare const shottypeName: string;
