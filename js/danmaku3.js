/**
 * 共有弾幕データの一覧 【Season 3 (S3)】
 * 
 * S3では以下の新要素に対応しています:
 * - bg: 2D疑似3D背景プリセットID ("none", "hakurei_shrine", "lunar_rainbow_market" 等)
 * - bossMode: "single"（シングルボス） または "double"（ダブルボス・個別HP）
 * - hp2, x_offset2, y_offset2: ボス2のHPと出現位置オフセット
 * - emitterScript2, bulletScript2, magicCircleScript2: ボス2の独立スクリプト
 *   (スクリプト内では boss1Hp / boss2Hp / partnerHp / partnerAlive / enemyHp などが参照可能)
 */
const sharedDanmakuListS3 = [
    {
    difficulty: "NORMAL",
    name: "氷霧符「アイシクルフェアリー」",
    desc: "オリジナルの弾幕パターン。",
    bg: "misty_lake",
    bossMode: "double",
    hp2: 1000,
    x_offset2: 115,
    y_offset2: 100,
    hp: 1000,
    duration: 40,
    maxMisses: 2,
    x_offset: -115,
    y_offset: 100,
    despawnTime: 1.5,
    emitterScript: `
while (true) {
    for (let i = 0; i < 50; i++) {
        bullet({ "type": "normal", "image": "bluediamond", "speed": 250, "angle": frame * 2.1254, "radius": 12, "hitRadius": 5, "way": 5, "muki": 0.5 })
        wf(6)
    }
    wf(30)
    for (let i = 0; i < 50; i++) {
        bullet({ "type": "normal", "image": "bluediamond", "speed": 250, "angle": -frame * 2.1254, "radius": 12, "hitRadius": 5, "way": 5, "muki": -0.5 })
        wf(6)
    }
    wf(30)
}
    `,
    bulletScript: `
if (frame==90..90) {
    once {
        angle += muki * 120
        spriteAngle += muki * 120
        tween("speed", 0, 300, "seconds", 1)
        imageTo("whitekunai2")
    }
}
    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    for (let i = 0; i < 25; i++) {
        bullet({ "type": "normal", "image": "greendiamond", "speed": 250, "angle": -frame * 2.1254, "radius": 12, "hitRadius": 5, "way": 5, "muki": -0.5 })
        wf(6)
    }
    wf(15)
    for (let i = 0; i < 25; i++) {
        bullet({ "type": "normal", "image": "greendiamond", "speed": 250, "angle": frame * 2.1254, "radius": 12, "hitRadius": 5, "way": 5, "muki": 0.5 })
        wf(6)
    }
    wf(15)
}
    `,
    bulletScript2: `
if (frame==0..180) {
    angle += muki
    spriteAngle += muki
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "紅魔符「セラギネラドール」",
    desc: "オリジナルの弾幕パターン。",
    bg: "scarlet_mansion",
    bossMode: "double",
    hp2: 1200,
    x_offset2: 0,
    y_offset2: 0,
    hp: 1200,
    duration: 50,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 150,
    despawnTime: 1.5,
    emitterScript: `
while (true) {
    if (phase == 0) {
        bullet({ "type": "normal", "image": "yellowkunai2", "speed": 600, "angle": frame * 1.54, "radius": 12, "hitRadius": 4, "way": 5, "muki": 1 })
        bullet({ "type": "normal", "image": "yellowkunai2", "speed": 600, "angle": -frame * 1.54, "radius": 12, "hitRadius": 4, "way": 5, "muki": -1 })
        wf(6)
    }
}
    `,
    bulletScript: `
if (s == 0..60) {
    speed -= 10
}
if (s == 61) {
    angle += 190 * muki
    spriteAngle += 190 * muki
    speed = 200
}
s += 1
if (phase == 1) {
    once {
        imageTo("whitekunai2")
        speed = 0
        once {
            a = random(0,50)
        }
        wf(a)
        angle += random(-120,120)
        spriteAngle = angle
        wf(70 - a)
        imageTo("yellowkunai2")
        speed = 200
    }
}
    `,
    magicCircleScript: ``,
    emitterScript2: `
shared phase = 0
while (true) {
    wf(120)
    spd = 0
    aimAtTarget()
    for (let i = 0; i < 10; i++) {
        bullet({ "type": "normal", "image": "blueknife", "speed": 200 + spd, "radius": 20, "hitRadius": 10, "way": 9, "distance": 3, "distanceType": "step", "img": 1 })
        spd += 15
    }
    wf(40)
    spd = 0
    aimAtTarget()
    for (let i = 0; i < 10; i++) {
        bullet({ "type": "normal", "image": "redknife", "speed": 200 + spd, "radius": 20, "hitRadius": 10, "way": 7, "distance": 3, "distanceType": "step", "img": 2 })
        spd += 15
    }
    wf(30)
    phase = 1
    wf(70)
    phase = 0
    wf(120)
}
    `,
    bulletScript2: `
once {
    moto = speed
}
if (phase == 1) {
    once {
        imageTo("whiteknife")
        speed = 0
        once {
            a = random(0,50)
        }
        wf(a)
        angle += random(-120,120)
        spriteAngle = angle
    }
}
if (phase == 0) {
    if (img == 1) {
        imageTo("blueknife")
    }
    if (img == 2) {
        imageTo("redknife")
    }
    speed = moto
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "幽剣符「現世墨染斬」",
    desc: "オリジナルの弾幕パターン。",
    bg: "hakugyokurou",
    bossMode: "double",
    hp2: 1400,
    x_offset2: 0,
    y_offset2: -60,
    hp: 1400,
    duration: 50,
    maxMisses: 2,
    x_offset: -115,
    y_offset: 0,
    despawnTime: 1.5,
    emitterScript: `
shared timeScale = 1
shared slashActive = 0
shared slashDir = 1
shared slashX = -100
shared slashY = 460
shared slashWidth = 55
wf(80)
while (true) {
    // 左から右へ斬る
    tween("ex", ex, 36, "frames", 25, "easeOut")
    tween("ey", ey, slashY, "frames", 25, "easeOut")
    wf(25)
    playSound("charge")
    timeScale = 1 / 3
    bullet({ "type": "trail", "coordMode": "absolute", "x": -20, "y": slashY, "angle": 0, "speed": 9600, "radius": 2, "hitRadius": 0, "color": "#ffffff", "blend": "lighter", "growTime": 0.02, "keepTime": 0.44, "shrinkTime": 0.05, "round": true })
    wf(30)
    timeScale = 1
    playSound("laser")
    bullet({ "type": "trail", "coordMode": "absolute", "x": -20, "y": slashY, "angle": 0, "speed": 6600, "radius": 24, "hitRadius": 0, "color": "#99ffff", "blend": "lighter", "growTime": 0.02, "keepTime": 0.38, "shrinkTime": 0.35, "round": true })
    bullet({ "type": "trail", "coordMode": "absolute", "x": -20, "y": slashY, "angle": 0, "speed": 6600, "radius": 8, "hitRadius": 0, "color": "#ffffff", "blend": "lighter", "growTime": 0.015, "keepTime": 0.42, "shrinkTime": 0.3, "round": true })
    slashDir = 1
    slashX = 0
    slashActive = 1
    for (let i = 0; i < 7; i++) {
        slashX += 110
        ex += 99.43
        wf(1)
    }
    ex = 732
    wf(20)
    slashActive = 0
    wf(10)
    // 右上で待機
    tween("ex", ex, 650, "frames", 25, "easeInOut")
    tween("ey", ey, slashY - 120, "frames", 25, "easeInOut")
    wf(140)

    // 右から左へ斬る
    tween("ex", ex, 732, "frames", 25, "easeOut")
    tween("ey", ey, slashY, "frames", 25, "easeOut")
    wf(25)
    playSound("charge")
    timeScale = 1 / 3
    bullet({ "type": "trail", "coordMode": "absolute", "x": 788, "y": slashY, "angle": 180, "speed": 9600, "radius": 2, "hitRadius": 0, "color": "#ffffff", "blend": "lighter", "growTime": 0.02, "keepTime": 0.44, "shrinkTime": 0.05, "round": true })
    wf(30)
    timeScale = 1
    playSound("laser")
    bullet({ "type": "trail", "coordMode": "absolute", "x": 788, "y": slashY, "angle": 180, "speed": 6600, "radius": 24, "hitRadius": 0, "color": "#99ffff", "blend": "lighter", "growTime": 0.02, "keepTime": 0.38, "shrinkTime": 0.35, "round": true })
    bullet({ "type": "trail", "coordMode": "absolute", "x": 788, "y": slashY, "angle": 180, "speed": 6600, "radius": 8, "hitRadius": 0, "color": "#ffffff", "blend": "lighter", "growTime": 0.015, "keepTime": 0.42, "shrinkTime": 0.3, "round": true })
    slashDir = -1
    slashX = 768
    slashActive = 1
    for (let i = 0; i < 7; i++) {
        slashX -= 110
        ex -= 99.43
        wf(1)
    }
    ex = 36
    wf(20)
    slashActive = 0
    wf(10)
    // 左上で待機
    tween("ex", ex, 118, "frames", 25, "easeInOut")
    tween("ey", ey, slashY - 120, "frames", 25, "easeInOut")
    wf(140)
}
    `,
    bulletScript: `

    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    wf(60)
    l = 50
    angle = random(0,360)
    for (let i = 0; i < 10; i++) {
        l += 50
        bullet({ "type": "normal", "image": "tyoudan", "radius": 25, "hitRadius": 10, "way": 18, "muki": 0.5 })
    }
    wf(30)
    l = 50
    angle = random(0,360)
    for (let i = 0; i < 10; i++) {
        l += 50
        bullet({ "type": "normal", "image": "tyoudan", "radius": 25, "hitRadius": 10, "way": 18, "muki": -0.5 })
    }
    wf(30)
    l = 50
    angle = random(0,360)
    for (let i = 0; i < 10; i++) {
        l += 50
        bullet({ "type": "normal", "image": "tyoudan", "radius": 25, "hitRadius": 10, "way": 18, "muki": 0.5 })
    }
    wf(30)
    l = 50
    angle = random(0,360)
    for (let i = 0; i < 10; i++) {
        l += 50
        bullet({ "type": "normal", "image": "tyoudan", "radius": 25, "hitRadius": 10, "way": 18, "muki": -0.5 })
    }
    wf(40)
}
    `,
    bulletScript2: `
if (slashed == 0 && frame == 70..80) {
    once {
        angle += 180 * muki
        tween("speed", speed, l, "frames", 20)
        spriteAngle = angle
    }
}
if (slashed == 0 && boss1Hp > 0 && slashActive == 1 && abs(y - slashY) <= slashWidth && ((slashDir == 1 && x <= slashX) || (slashDir == -1 && x >= slashX))) {
    once {
        slashed = 1
        imageTo("whiteknife")
        radius = 18
        hitRadius = 6
        speed = 0
        tween("speed", 0, 0, "frames", 1)
        aimAtTarget()
        spriteAngle = angle
        wf(20)
        tween("speed", 0, 130 + l * 0.7, "frames", 18, "easeIn")
    }
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "永夜符「結界マスタースパーク」",
    desc: "オリジナルの弾幕パターン。",
    bg: "bamboo_forest",
    bossMode: "double",
    hp2: 1300,
    x_offset2: 115,
    y_offset2: 0,
    hp: 1300,
    duration: 150,
    maxMisses: 2,
    x_offset: -115,
    y_offset: 180,
    despawnTime: 0.1,
    emitterScript: `
shared bx = 384
shared by = 390
shared r1 = 140
shared r2 = 320
ex = bx
ey = by
muki = 1
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx - r1 + 15, "y": by - r1, "destroyResist": true, "blend": "lighter", "spriteAngle": 0, "multf": r1 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx + r1, "y": by - r1 + 15, "destroyResist": true, "blend": "lighter", "spriteAngle": 90, "multf": r1 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx + r1 - 15, "y": by + r1, "destroyResist": true, "blend": "lighter", "spriteAngle": 180, "multf": r1 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx - r1, "y": by + r1 - 15, "destroyResist": true, "blend": "lighter", "spriteAngle": 270, "multf": r1 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx - r2 + 15, "y": by - r2, "destroyResist": true, "blend": "lighter", "spriteAngle": 0, "multf": r2 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx + r2, "y": by - r2 + 15, "destroyResist": true, "blend": "lighter", "spriteAngle": 90, "multf": r2 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx + r2 - 15, "y": by + r2, "destroyResist": true, "blend": "lighter", "spriteAngle": 180, "multf": r2 / 15, "multlr": 0.9, "step": 99 })
bullet({ "type": "normal", "image": "purplelaser", "speed": 0, "radius": 10, "hitRadius": 0, "isAbsolute": true, "x": bx - r2, "y": by + r2 - 15, "destroyResist": true, "blend": "lighter", "spriteAngle": 270, "multf": r2 / 15, "multlr": 0.9, "step": 99 })
while (true) {
    wf(10)
    playSound("shot")
    bullet({ "type": "normal", "image": "redamulet", "angle": frame * 0.941, "radius": 15, "hitRadius": 3, "way": 4 })
}
    `,
    bulletScript: `
if (step == 0) {
    if (abs(x - bx) >= r1 || abs(y - by) >= r1) {
        x = bx + (x - bx) * (r2 / r1)
        y = by + (y - by) * (r2 / r1)
        angle += 180
        spriteAngle = angle
        step = 1
    }
}
if (step == 1) {
    if (abs(x - bx) <= r1 && abs(y - by) <= r1) {
        x = bx + (x - bx) * (r2 / r1)
        y = by + (y - by) * (r2 / r1)
        angle += 180
        spriteAngle = angle
        step = 2
    }
}
    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    wf(60)
    tween("ex", ex, 384 + random(-30,30), "frames", 20, "easeInOut")
    tween("ey", ey, 390 + random(-30,30), "frames", 20, "easeInOut")
    wf(60)
    playSound("charge")
    playSound("charge")
    playSound("charge")
    playSound("charge")
    for (let i = 0; i < 40; i++) {
        bullet({ "type": "normal", "image": "light", "speed": random(50,400), "angle": random(0,360), "radius": random(6,20), "hitRadius": 0, "color": "#ffffff", "step": 120 })
        wf(1)
    }
    wf(50)
    aimAtTarget()
    wf(50)
    muki = 1
    playSound("maspa_long")
    for (let i = 0; i < 4; i++) {
        for (let i = 0; i < 60; i++) {
            for (let i = 0; i < 20; i++) {
                bullet({ "type": "normal", "image": "light", "speed": 1000 + random(-300,300), "angle": angle + random(-6,6), "radius": 30, "hitRadius": 20, "x": random(-30,30), "y": random(-30,30), "color": "#ffdd33" })
            }
            wf(1)
        }
        muki = muki * -1
    }
}
    `,
    bulletScript2: `
if (step == 120) {
    once {
        advance(speed)
        angle += 180
        speed = speed * 0.6
        wf(100)
        y = -9999
    }
}
if (step == 0) {
    if (abs(x - bx) >= r1 || abs(y - by) >= r1) {
        x = bx + (x - bx) * (r2 / r1)
        y = by + (y - by) * (r2 / r1)
        angle += 180
        spriteAngle = angle
        step = 1
    }
}
if (step == 1) {
    if (abs(x - bx) <= r1 && abs(y - by) <= r1) {
        x = bx + (x - bx) * (r2 / r1)
        y = by + (y - by) * (r2 / r1)
        angle += 180
        spriteAngle = angle
        step = 2
    }
}
spriteAngle += muki * 2
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "風神符「キューカンバードミナンス」",
    desc: "ヒント：文は無敵だぞ！当たるとショットが無駄になる",
    bg: "youkai_mountain",
    bossMode: "double",
    hp2: 600000000000000000000,
    x_offset2: 115,
    y_offset2: 100,
    hp: 1500,
    duration: 50,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 0,
    despawnTime: 1,
    emitterScript: `
while (true) {
    angle = random(0,360)
    for (let i = 0; i < 60; i++) {
        bullet({ "type": "normal", "image": "aquadiamond", "speed": 700, "radius": 12, "hitRadius": 3, "way": 71 })
        playSound("shot")
        wf(3)
    }
    tween("ex", ex, 384 + random(-100,100), "frames", 20, "easeOut")
    tween("ey", ey, 200 + random(-100,100), "frames", 20, "easeOut")
    wf(30)
}
    `,
    bulletScript: `

    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    ex = 10
    ikiy = 300 + random(-100,100)
    ey = ikiy
    tween("ey", ey, ikiy, "frames", 8, "easeOut")
    ikix = 750
    ikiy = 300 + random(-100,100)
    bullet({ "type": "trail", "speed": 50, "angle": 0, "radius": 20, "x": -100, "color": "#ff3322", "growTime": 0.05, "keepTime": 0.05, "shrinkTime": 0.1, "round": true })
    tween("ex", 10, 750, "frames", 8, "easeOut")
    tween("ey", ey, ikiy, "frames", 8, "easeOut")
    wf(8)
    ikix = 10
    ikiy = 300 + random(-100,100)
    bullet({ "type": "trail", "speed": 50, "angle": 180, "radius": 20, "x": 100, "growTime": 0.05, "keepTime": 0.05, "shrinkTime": 0.1, "round": true })
    tween("ex", 700, 10, "frames", 8, "easeOut")
    tween("ey", ey, ikiy, "frames", 8, "easeOut")
    wf(8)
}
    `,
    bulletScript2: `
once {
    aimAt(ikix, ikiy)
    wf(1)
    speed = 4000
}
r = random(0,4)
if (r == 0..1) {
    bullet({ "type": "normal", "image": "greendiamond", "speed": random(150,300), "angle": -90 + random(-20,20), "radius": 12, "hitRadius": 3, "blend": "lighter" })
}
    `,
    magicCircleScript2: `
s += 0.05
y += s
spriteAuto = 1
toFront()
    `
}
];

if (typeof window !== 'undefined') {
    window.sharedDanmakuListS3 = sharedDanmakuListS3;
}
