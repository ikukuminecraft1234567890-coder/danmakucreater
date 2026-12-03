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
    desc: "",
    bg: "youkai_mountain",
    bossMode: "double",
    hp2: 2000,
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
},{
    difficulty: "NORMAL",
    name: "柱祝「グレイソーオンバシラ」",
    desc: "オリジナルの弾幕パターン。",
    bg: "moriya_shrine",
    bossMode: "double",
    hp2: 2000,
    x_offset2: 0,
    y_offset2: 0,
    hp: 2000,
    duration: 50,
    maxMisses: 2,
    x_offset: -115,
    y_offset: 0,
    despawnTime: 10,
    emitterScript: `
moveTo(384,400)
cx = 384
cy = 400
R = 300
while (true) {
    rot = rand(0, 360)
    for (let m = 0; m < 5; m++) {
        a1 = -90 + rot + 144 * m
        a2 = -90 + rot + 144 * (m + 1)
        ax = cx + R * cos(a1)
        ay = cy + R * sin(a1)
        bx = cx + R * cos(a2)
        by = cy + R * sin(a2)
        for (let k = 0; k < 12; k++) {
            for (let j = 0; j < 3; j++) {
                n = k * 3 + j
                bullet({ "type": "normal", "image": "bluenormal", "speed": 0, "angle": frame * 9 + j * 3, "radius": 12, "hitRadius": 4, "isAbsolute": true, "x": ax + (bx - ax) * n / 36, "y": ay + (by - ay) * n / 36, "color": "#66ccff", "destroyResist": true, "kind": 1 })
            }
            playSound("shot")
            wf(1)
        }
    }
    wf(300)
}
    `,
    bulletScript: `
if (touchColor == #ff3333) {
    once {
        wf(30)
        tween("speed", 0, 200, "seconds", 1)
        wait(9999)
    }
}
if (frame==60000..90000) {
    once {
        tween("speed", 0, 200, "seconds", 1)
        imageTo("blueknife")
        radius = 20
        aimAtTarget()
        spriteAngle = angle
        wait(9999)
    }
}
    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    for (let i = 0; i < 3; i++) {
        wf(90)
        aimAtTarget()
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "radius": 15, "destroyResist": true, "blend": "lighter", "multf": 0 })
        wf(30)
        tween("ex", ex, 384 + random(-100,100), "frames", 30, "easeOut")
        tween("ey", ey, 250 + random(-100,100), "frames", 30, "easeOut")
    }
    wf(120)
    for (let i = 0; i < 10; i++) {
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "angle": 90 + random(-15,15), "radius": 15, "isAbsolute": true, "x": 384 + random(-350,350), "y": random(-200,0), "destroyResist": true, "blend": "lighter", "multf": 0 })
        wf(6)
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "angle": 0 + random(-15,15), "radius": 15, "isAbsolute": true, "x": random(-200,0), "y": 350 + random(-350,350), "destroyResist": true, "blend": "lighter", "multf": 0 })
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "angle": 180 + random(-15,15), "radius": 15, "isAbsolute": true, "x": 760 + random(0,200), "y": 350 + random(-350,350), "destroyResist": true, "blend": "lighter", "multf": 0 })
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "angle": 0 + random(-15,15), "radius": 15, "isAbsolute": true, "x": random(-200,0), "y": 350 + random(-350,350), "destroyResist": true, "blend": "lighter", "multf": 0 })
        bullet({ "type": "normal", "image": "redsimple", "speed": 0, "angle": 180 + random(-15,15), "radius": 15, "isAbsolute": true, "x": 760 + random(0,200), "y": 350 + random(-350,350), "destroyResist": true, "blend": "lighter", "multf": 0 })
    }
    wf(150)
}
    `,
    bulletScript2: `
once {
    tween("multf", 0, 20, "frames", 40)
    playSound("laser")
    wf(40)
    speed = 700
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "HARD",
    name: "無意識「スーパーイド」",
    desc: "オリジナルの弾幕パターン。",
    bg: "chireiden",
    bossMode: "double",
    hp2: 2000,
    x_offset2: 115,
    y_offset2: 0,
    hp: 2000,
    duration: 150,
    maxMisses: 2,
    x_offset: -115,
    y_offset: 0,
    despawnTime: 5,
    emitterScript: `
while (true) {
    wf(60)
    tween("ex", ex, 384 + random(-334,334), "frames", 20, "easeOut")
    tween("ey", ey, 224 + random(-200,200), "frames", 20, "easeOut")
    for (let i = 0; i < 10; i++) {
        wf(20)
        bullet({ "type": "normal", "image": "redheart", "angle": -frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": 1 })
        bullet({ "type": "normal", "image": "pinkheart", "angle": frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": -1 })
    }
    wf(260)
    wf(60)
    tween("ex", ex, 384 + random(-334,334), "frames", 20, "easeOut")
    tween("ey", ey, 672 + random(-200,200), "frames", 20, "easeOut")
    for (let i = 0; i < 10; i++) {
        wf(20)
        bullet({ "type": "normal", "image": "redheart", "angle": -frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": 1 })
        bullet({ "type": "normal", "image": "pinkheart", "angle": frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": -1 })
    }
    wf(260)
}
    `,
    bulletScript: `
if (frame == 0..220) {
    angle += muki * 0.5
    spriteAngle = angle
}
    `,
    magicCircleScript: ``,
    emitterScript2: `
while (true) {
    wf(60)
    tween("ex", ex, 384 + random(-100,100), "frames", 20, "easeOut")
    tween("ey", ey, 448 + random(-100,100), "frames", 20, "easeOut")
    for (let i = 0; i < 10; i++) {
        wf(20)
    }
    wf(60)
    for (let i = 0; i < 10; i++) {
        wf(20)
        bullet({ "type": "normal", "image": "yellowheart", "angle": -frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": 1 })
        bullet({ "type": "normal", "image": "blueheart", "angle": frame * 0.2, "radius": 20, "hitRadius": 10, "way": 12, "muki": -1 })
    }
}
    `,
    bulletScript2: `
once {
    advance(600)
    wf(1)
    angle += 180
    angle += muki * -40
}
if (frame == 0..190) {
    angle += muki * 0.45
    spriteAngle = angle
}
if (frame == 200..200) {
    y = -9999
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "想起「千変化の虚構」",
    desc: "オリジナルの弾幕パターン。",
    bg: "chireiden",
    hp: 1500,
    duration: 20,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 0,
    despawnTime: 1.5,
    emitterScript: `
if (shottype == 1) {
    once {
        enemyHp = 1000
        ey = 250
    }
    while (true) {
        bullet({ "type": "normal", "image": "player_normal", "speed": 500 + random(-100,100), "angle": random(0,360), "radius": 12, "hitRadius": 3, "x": random(-150,150), "y": random(-150,150), "way": 36 })
        wf(15)
        playSound("shot")
    }
}
if (shottype == 2) {
    once {
        enemyHp = 200
        ey = 300
    }
}
while (true) {
    if (shottype == 2) {
        aimAtTarget()
        bullet({ "type": "life", "image": "tyoudan", "speed": 110, "angle": angle + 180, "radius": 25, "hitRadius": 20, "x": , "y": , "color": "#3388ff", "way": 72, "distance": 270, "health": 100 })
        bullet({ "type": "life", "image": "player_missile", "speed": 100, "radius": 12, "hitRadius": 3, "x": , "y": , "way": 36, "distance": 90, "health": 100 })
        wf(180)
        playSound("shot")
    }
}
while (true) {
    if (shottype == 2) {
        bullet({ "type": "normal", "image": "yellowgun", "speed": 300, "angle": random(0,360), "radius": 30, "hitRadius": 20, "x": , "y": , "way": 9 })
        bullet({ "type": "normal", "image": "yellowgun", "speed": 500, "angle": random(0,360), "radius": 30, "hitRadius": 20, "x": , "y": , "way": 5 })
        wf(9)
        playSound("shot")
    }
}
if (shottype == 3) {
    once {
        enemyHp = 2000
        ey = 448
    }
    while (true) {
        wf(30)
        playSound("shot")
        bullet({ "type": "trail", "speed": 300, "angle": 0 + random(-10,10), "radius": 9, "hitRadius": 3, "color": "#33ffff", "way": 9, "distance": 10, "distanceType": "step", "growTime": 0.05, "keepTime": 0.01, "shrinkTime": 0.4, "round": true })
        bullet({ "type": "trail", "speed": 300, "angle": 180 + random(-10,10), "radius": 9, "hitRadius": 3, "color": "#33ffff", "way": 9, "distance": 10, "distanceType": "step", "growTime": 0.05, "keepTime": 0.01, "shrinkTime": 0.4, "round": true })
    }
}
if (shottype == 4) {
    once {
        enemyHp = 800
        ey = 300
    }
    while (true) {
        wf(30)
        playSound("shot")
        bullet({ "type": "trail", "speed": 300, "angle": -90 + random(-40,40), "radius": 9, "hitRadius": 3, "color": "#00aa00", "way": 9, "distance": 180, "growTime": 0.04, "keepTime": 0.01, "shrinkTime": 0.6, "round": true })
        tween("ex", ex, 384 + random(-200,200), "frames", 10, "easeOut")
        tween("ey", ey, 300 + random(-200,200), "frames", 10, "easeOut")
    }
}
if (shottype == 5) {
    once {
        enemyHp = 1000
    }
    while (true) {
        if (cardSecond == 0..14) {
            wf(30)
            bullet({ "type": "normal", "image": "player_knife", "speed": 300, "angle": random(0,360), "radius": 20, "hitRadius": 10, "way": 18 })
            playSound("shot")
            tween("ex", ex, 768 -50, "frames", 10, "easeOut")
            tween("ey", ey, 448, "frames", 10, "easeOut")
            wf(30)
            bullet({ "type": "normal", "image": "player_knife", "speed": 300, "angle": random(0,360), "radius": 20, "hitRadius": 10, "way": 18 })
            playSound("shot")
            tween("ex", ex, 384, "frames", 10, "easeOut")
            tween("ey", ey, 800, "frames", 10, "easeOut")
            wf(30)
            bullet({ "type": "normal", "image": "player_knife", "speed": 300, "angle": random(0,360), "radius": 20, "hitRadius": 10, "way": 18 })
            playSound("shot")
            tween("ex", ex, 0 + 50, "frames", 10, "easeOut")
            tween("ey", ey, 448, "frames", 10, "easeOut")
            wf(30)
            bullet({ "type": "normal", "image": "player_knife", "speed": 300, "angle": random(0,360), "radius": 20, "hitRadius": 10, "way": 18 })
            playSound("shot")
            tween("ex", ex, 384, "frames", 10, "easeOut")
            tween("ey", ey, 50, "frames", 10, "easeOut")
        }
        if (cardSecond == 16..9999) {
            bullet({ "type": "normal", "image": "player_knife", "speed": 700 + random(-300,300), "angle": random(0,360), "radius": 20, "hitRadius": 10, "way": 18 })
            playSound("shot")
        }
    }
}
if (shottype == 6) {
    once {
        enemyHp = 600
        ey = 300
    }
    while (true) {
        for (let i = 0; i < 5; i++) {
            wf(30)
            aimAtTarget()
            playSound("shot")
            bullet({ "type": "life", "image": "bluenormal", "speed": 300, "radius": 20, "hitRadius": 10, "color": "#3388ff", "way": 9, "distance": 30, "distanceType": "step", "blend": "lighter", "health": 50 })
        }
        tween("ex", ex, 384 + random(-200,200), "frames", 10, "easeOut")
        tween("ey", ey, 300 + random(-50,50), "frames", 10, "easeOut")
    }
}
if (shottype == 7) {
    once {
        enemyHp = 1500
        ey = 300
    }
    while (true) {
        playSound("shot")
        bullet({ "type": "life", "image": "haniwa", "speed": 300, "angle": -90 + random(-30,30), "radius": 40, "hitRadius": 30, "way": 12, "distance": 220, "health": 100 })
        wf(30)
        playSound("shot")
        g = 76.8 / 2
        for (let i = 0; i < 10; i++) {
            bullet({ "type": "life", "image": "haniwa", "speed": 300, "angle": 90, "radius": 40, "hitRadius": 30, "isAbsolute": true, "x": g, "y": 10, "health": 100, "sss": 1 })
            g += 76.8
        }
        wf(105)
    }
}
if (shottype == 8) {
    once {
        enemyHp = 350
        ey = 250
    }
    while (true) {
        wf(60)
        l = 80
        angle = random(0,360)
        for (let i = 0; i < 4; i++) {
            wf(15)
            l -= 10
            playSound("shot")
            sak = 0
            angle += 5
            for (let j = 0; j < 5; j++) {
                bullet({ "type": "normal", "image": "tyoudan", "radius": 26, "hitRadius": 10, "color": "#3388ff", "way": 36, "muki": 0 })
                sak += 100
            }
        }
        wf(60)
        l = 80
        angle = random(0,360)
        for (let i = 0; i < 2; i++) {
            wf(30)
            playSound("shot")
            sak = 0
            angle = random(0,360)
            for (let j = 0; j < 5; j++) {
                bullet({ "type": "normal", "image": "tyoudan", "radius": 26, "hitRadius": 10, "color": "", "way": 24, "muki": 1 })
                sak += 100
            }
            wf(30)
            playSound("shot")
            sak = 0
            angle = random(0,360)
            for (let j = 0; j < 5; j++) {
                bullet({ "type": "normal", "image": "tyoudan", "radius": 26, "hitRadius": 10, "color": "", "way": 24, "muki": -1 })
                sak += 100
            }
        }
        wf(60)
    }
}
    `,
    bulletScript: `
if (shottype == 3) {
    if (isBounced) {
        once {
            bounce()
            speed = 500
        }
    }
}
if (shottype == 4) {
    if (isBounced) {
        once {
            angle = 90
            speed = 800
        }
    }
}
if (shottype == 6) {
    once {
        speed += random(-50,50)
    }
    if (frame == 0..120) {
        homing(90)
    }
}
if (shottype == 7) {
    once {
        if (sss != 1) {
            advance(100)
        }
    }
    if (isTouchEdge) {
        playSound("shot")
        for (let i = 0; i < 10; i++) {
            bullet({ "type": "normal", "image": "orangediamond", "speed": 200 + random(-50,50), "angle": random(0,360), "radius": 12, "hitRadius": 5, "blend": "lighter" })
        }
        y = -9999
    }
}
if (shottype == 8) {
    if (frame == l..l) {
        once {
            tween("speed", speed, speed + sak, "frames", 30)
        }
    }
    if (frame == 0..l) {
        angle += muki
        spriteAngle = angle
    }
}
    `,
    magicCircleScript: ``
},{
    difficulty: "LUNATIC",
    name: "地霊符「核熱猫乱歩」",
    desc: "オリジナルの弾幕パターン。",
    bg: "mantle",
    bossMode: "double",
    hp2: 1500,
    x_offset2: 115,
    y_offset2: 0,
    hp: 2000,
    duration: 40,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 0,
    despawnTime: 1.5,
    emitterScript: `
while (true) {
    bullet({ "type": "normal", "image": "light", "speed": 300 + random(-90,90), "angle": 90 + random(-1,1), "radius": 20, "hitRadius": 100, "x": , "color": "#ffaa33", "way": 9, "distance": 0, "blend": "lighter", "auraRange": 6 })
    playSound("don00")
    moving(383, 183, 45, 330, 100)
    wf(45)
}
    `,
    bulletScript: `
once {
    tween("radius", 30, 10, "frames", 200)
}
hitRadius = radius * 5
    `,
    magicCircleScript: ``,
    emitterScript2: `
function myFunc() {
    bullet({ "type": "normal", "image": "bluekunai2", "speed": 0, "angle": random(0,360), "radius": 11, "hitRadius": 5, "way": 32, "susumu": 50, "tik": 10 })
    bullet({ "type": "normal", "image": "bluekunai2", "speed": 0, "angle": random(0,360), "radius": 11, "hitRadius": 5, "way": 32, "susumu": 90, "tik": 0 })
}
while (true) {
    myFunc()
    moving(187, 166, 30, 50, 50)
    wf(30)
    myFunc()
    moving(376, 195, 30, 50, 50)
    wf(30)
    myFunc()
    moving(644, 244, 30, 50, 50)
    wf(30)
    myFunc()
    moving(378, 287, 30, 50, 50)
    wf(30)
    myFunc()
    moving(93, 329, 30, 50, 50)
    wf(30)
    myFunc()
    moving(380, 379, 30, 50, 50)
    wf(30)
    myFunc()
    moving(675, 433, 30, 50, 50)
    wf(30)
    myFunc()
    moving(387, 501, 30, 50, 50)
    wf(30)
    myFunc()
    moving(152, 551, 30, 50, 50)
    wf(30)
    myFunc()
    moving(500, 176, 120)
    wf(180)
}
    `,
    bulletScript2: `
once {
    advance(susumu)
    imageTo("whitekunai2")
    playSound("shot")
    wf(60 + tik)
    imageTo("bluekunai2")
    tween("speed", 0, 260, "seconds", 1)
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "HARD",
    name: "紅魔符「ヴァンパイアディレクション」",
    desc: "オリジナルの弾幕パターン。",
    bg: "scarlet_mansion",
    bossMode: "double",
    hp2: 600,
    x_offset2: 0,
    y_offset2: 0,
    hp: 1600,
    duration: 60,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 300,
    despawnTime: 1.5,
    emitterScript: `
while (true) {
    bullet({ "type": "normal", "image": "redbig2", "speed": 700 + random(-100,100), "angle": -90 + random(-10,10), "radius": 40, "hitRadius": 20, "x": random(-80,80), "y": random(-80,80), "way": 7, "distance": 35, "distanceType": "step", "blend": "lighter" })
    playSound("shot")
    wf(15)
    moving(385, 424, 20, 200, 101)
    wf(50)
}
    `,
    bulletScript: `
once {
    aaa = random(-5,5)
}
if (frame == 2 * n) {
    bullet({ "type": "normal", "image": "redbig", "angle": cardFrame * aaa, "radius": 12, "hitRadius": 5, "color": "#ffaa33", "blend": "lighter" })
}
    `,
    magicCircleScript: `
once {
    tween("speed", 10, 200, "seconds", 3)
}
    `,
    emitterScript2: `
while (true) {
    wf(200)
    for (let i = 0; i < 30; i++) {
        playSound("shot")
        bullet({ "type": "normal", "image": "blueknife", "speed": 360, "angle": frame * 4.21, "radius": 25, "hitRadius": 5, "way": 3, "distance": 40, "distanceType": "step" })
        wf(3)
    }
    moving(383, 218, 10, 300, 100)
}
    `,
    bulletScript2: `
if (isBounced) {
    once {
        bounce()
        spriteAngle = angle
        speed = speed * 0.75
    }
}
    `,
    magicCircleScript2: ``
},{
    difficulty: "NORMAL",
    name: "傘符「多々良転車台」",
    desc: "オリジナルの弾幕パターン。",
    bg: "sky_ruin",
    hp: 1600,
    duration: 50,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 0,
    despawnTime: 0.1,
    emitterScript: `
while (true) {
    ng = 450
    once {
        s = 1
    }
    ag = -450
    for (let i = 0; i < 3; i++) {
        for (let i = 0; i < 50; i++) {
            bullet({ "type": "normal", "image": "cyandiamond", "speed": 50, "angle": ag, "radius": 12, "hitRadius": 5, "way": 9, "distance": 28, "distanceType": "step", "transparency": 100 })
            wf(1)
            ag += 7.2 * s
            ng -= 1.5
        }
        for (let i = 0; i < 50; i++) {
            bullet({ "type": "normal", "image": "cyandiamond", "speed": 50, "angle": ag, "radius": 12, "hitRadius": 5, "way": 9, "distance": 30, "distanceType": "step", "transparency": 100 })
            wf(1)
            ag += 7.2 * s
            ng -= 1.5
        }
    }
    s = s * -1
}
    `,
    bulletScript: `
once {
    imageTo("bluebig2")
    transparency = 0
    radius = 50
    advance(ng)
    wf(2)
als = random(0,9)
    if (als == 0..1) {
        bullet({ "type": "normal", "image": "bluediamond", "angle": random(0,360), "radius": 13, "hitRadius": 1 })
    }
    imageTo("aquanormal")
    tween("transparency", 100, 0, "frames", 10)
    tween("radius", 40, 13, "frames", 10)
    wf(10)
    imageTo("cyandiamond")
    tween("speed", 400, 250, "frames", 20)
    wf(50)
    imageTo("aquadiamond")
    tween("speed", 250, 600, "frames", 50, "easeIn")
}
    `,
    magicCircleScript: ``
},{
    difficulty: "HARD",
    name: "宝塔「オーリエイトトレジャー」",
    desc: "オリジナルの弾幕パターン。",
    bg: "makai_esoteria",
    hp: 1200,
    duration: 50,
    maxMisses: 2,
    x_offset: 0,
    y_offset: 0,
    despawnTime: 1.5,
    emitterScript: `
while (true) {
    for (let i = 0; i < 12; i++) {
        bullet({ "type": "trail", "speed": 0, "angle": 90 + 15 + angle, "radius": 40, "hitRadius": 30, "color": "#33ffff", "blend": "lighter", "growTime": 0.6, "keepTime": 0.3, "shrinkTime": 0.5, "round": true })
        angle += 30
        wf(3)
    }
    for (let i = 0; i < 12; i++) {
        bullet({ "type": "trail", "speed": 0, "angle": 90 + angle, "radius": 40, "hitRadius": 30, "color": "#ffdd33", "blend": "lighter", "growTime": 0.6, "keepTime": 0.3, "shrinkTime": 0.5, "round": true })
        angle += 30
        wf(0)
    }
    wf(180)
    moving(384, 180, 30, 200, 50)
    wf(390)
}
    `,
    bulletScript: `
once {
    wf(1)
    speed = 2000
}
if (color==#33ffff) {
    once {
        wf(1)
        speed = 0
    }
    bullet({ "type": "normal", "image": "bluenormal", "speed": 0, "radius": 50, "hitRadius": 0, "x": , "y": , "color": "#888888", "blend": "lighter", "transparency": 100, "gl": 1, "lg": 0 })
    bullet({ "type": "normal", "image": "bluenormal", "speed": 0, "radius": 50, "hitRadius": 0, "x": , "y": , "color": "#888888", "blend": "lighter", "transparency": 100, "gl": 1, "lg": 180 })
    advance(20)
}
if (color==#ffdd33) {
    once {
        wf(1)
        speed = 0
    }
    bullet({ "type": "normal", "image": "goldnormal", "speed": 0, "radius": 50, "hitRadius": 0, "x": , "y": , "color": "#888888", "blend": "lighter", "transparency": 100, "gl": -1, "lg": 0 })
    bullet({ "type": "normal", "image": "goldnormal", "speed": 0, "radius": 50, "hitRadius": 0, "x": , "y": , "color": "#888888", "blend": "lighter", "transparency": 100, "gl": -1, "lg": 180 })
    advance(20)
}
    `,
    magicCircleScript: `
if (color==#888888) {
    once {
        wf(70)
        tween("transparency", 100, 0, "frames", 10)
        tween("radius", 40, 12, "frames", 10)
        hitRadius = 3
        wf(40)
        angle += lg + ((gl * cardFrame) * 15.5)
        tween("speed", 0, 150, "frames", 500)
    }
}
    `
}
];

if (typeof window !== 'undefined') {
    window.sharedDanmakuListS3 = sharedDanmakuListS3;
}
