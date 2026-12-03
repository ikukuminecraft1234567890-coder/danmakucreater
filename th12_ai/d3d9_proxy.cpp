// ============================================================================
// Touhou 12: Undefined Fantastic Object (東方星蓮船 v1.00b)
// Auto-Dodge & Auto-Bomb Proxy DLL (d3d9.dll)
// Target Folder: C:\Program Files (x86)\Steam\steamapps\common\touhouseirensenaitousai
// ============================================================================

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <stdarg.h>
#include <math.h>
#include <float.h>

// ============================================================================
// Real-time Logging to touhouseirensenaitousai\th12_ai.log
// ============================================================================
static char g_LastCheckmateHazard[128] = { 0 };

static void LogMessage(const char* fmt, ...) {
    static char s_LogPath[MAX_PATH] = { 0 };
    if (s_LogPath[0] == 0) {
        GetModuleFileNameA(NULL, s_LogPath, sizeof(s_LogPath));
        char* lastSlash = strrchr(s_LogPath, '\\');
        if (lastSlash) *(lastSlash + 1) = 0;
        strcat_s(s_LogPath, sizeof(s_LogPath), "th12_ai.log");
    }

    FILE* fp = nullptr;
    if (fopen_s(&fp, s_LogPath, "a") == 0 && fp) {
        SYSTEMTIME st;
        GetLocalTime(&st);
        fprintf(fp, "[%02d:%02d:%02d.%03d] ", st.wHour, st.wMinute, st.wSecond, st.wMilliseconds);
        va_list args;
        va_start(args, fmt);
        vfprintf(fp, fmt, args);
        va_end(args);
        fprintf(fp, "\n");
        fflush(fp);
        fclose(fp);
    }
}

// ============================================================================
// 1. Touhou 12 (v1.00b) Memory Addresses & Struct Offsets
// ============================================================================
static const uintptr_t ADDR_BOMB_PTR          = 0x004B43C4; // BombInf*
static const uintptr_t ADDR_BULLET_MGR_PTR    = 0x004B43C8; // BulletInf*
static const uintptr_t ADDR_ENEMY_MGR_PTR     = 0x004B43DC; // EnemyCtrlInf*
static const uintptr_t ADDR_GUI_PTR           = 0x004B43E4; // FrontInf*
static const uintptr_t ADDR_ITEM_MGR_PTR      = 0x004B44F0; // ItemInf* (stride 0x9D8, count 2664 at +0x14)
static const uintptr_t ADDR_LASER_MGR_PTR     = 0x004B44F4; // LaserInf*
static const uintptr_t ADDR_PLAYER_PTR        = 0x004B4514; // PlayerInf*
static const uintptr_t ADDR_UFO_MGR_PTR       = 0x004B4534; // UfoInf* (+0x2C active, +0x34 Enemy*)

// Held Ventora (UFO Token) Stock in Globals (0=Empty, 1=Red, 2=Blue, 3=Green)
static const uintptr_t ADDR_STAGE             = 0x004B0C48; // int (1=Stage 1 .. 6=Stage 6)
static const uintptr_t ADDR_VENTORA_SLOT0     = 0x004B0C4C; // int
static const uintptr_t ADDR_VENTORA_SLOT1     = 0x004B0C50; // int
static const uintptr_t ADDR_VENTORA_SLOT2     = 0x004B0C54; // int
static const uintptr_t ADDR_VENTORA_COUNT     = 0x004B0C58; // int (0..3)

static const uintptr_t ADDR_BOMB_COUNT        = 0x004B0CA0; // int (current bombs)
static const uintptr_t ADDR_STAGE_INPUT       = 0x004D49D0; // DWORD (current frame stage input)
static const uintptr_t ADDR_PREV_STAGE_INPUT  = 0x004D49D4; // DWORD (previous frame stage input)
static const uintptr_t ADDR_CONFIG_FLAGS      = 0x004CEAE8; // DWORD (bit 0x200 = focus shot config)

static const uintptr_t ADDR_HOOK_CALL_SITE    = 0x0043B885; // call 0x0040F690 inside Replay::OnTick_Record
static const uintptr_t ADDR_ORIG_INPUT_FUNC   = 0x0040F690; // void __fastcall UpdateInputState(void* ecx)

// Laser VTables in th12.exe
static const uint32_t VTABLE_LASER_LINE       = 0x004A0654; // LaserLineInf (射出型レーザー)
static const uint32_t VTABLE_LASER_CURVE      = 0x004A06AC; // LaserCurveInf (曲がるレーザー)
static const uint32_t VTABLE_LASER_INFINITE   = 0x004A0704; // LaserInfiniteInf (予告線付き設置レーザー)

static const uintptr_t ADDR_ANM_MGR_PTR       = 0x004CE8CC; // AnmManager* (world list +0x8856B8, UI list +0x8856C0)
static const uint32_t  CALLBACK_UNZAN_FIST    = 0x0041B4D0; // Unzan Giant Fist custom collision callback (enemy + 0x27B0)

// Stage Input Bitmasks (0x004D49D0)
static const uint32_t INPUT_SHOT              = 0x001; // Z
static const uint32_t INPUT_BOMB              = 0x002; // X
static const uint32_t INPUT_FOCUS             = 0x008; // Shift
static const uint32_t INPUT_UP                = 0x010;
static const uint32_t INPUT_DOWN              = 0x020;
static const uint32_t INPUT_LEFT              = 0x040;
static const uint32_t INPUT_RIGHT             = 0x080;
static const uint32_t INPUT_SKIP              = 0x200; // Ctrl (Dialogue Fast-Forward / Skip)
static const uint32_t INPUT_FOCUS_SHOT        = 0x400;
static const uint32_t INPUT_DIR_MASK          = (INPUT_UP | INPUT_DOWN | INPUT_LEFT | INPUT_RIGHT);

// Playfield Bounds in Touhou 12
static const float PLAYFIELD_MIN_X            = -184.0f;
static const float PLAYFIELD_MAX_X            =  184.0f;
static const float PLAYFIELD_MIN_Y            =   32.0f;
static const float PLAYFIELD_MAX_Y            =  432.0f;

// ============================================================================
// 2. Internal Hazard Data Structures (Fixed Static Buffers for Zero Allocations)
// ============================================================================
struct CircleHazard {
    float x, y;
    float vx, vy;
    float ax, ay;     // Acceleration per frame
    float radius;     // effective collision radius (excluding player radius)
    bool isBox;       // true if AABB bullet
    float halfW, halfH;
};

struct LaserHazard {
    int source;       // 1 = UnzanPunch, 2 = UnzanWarn, 3 = MurasaAnchor, 4 = LaserInfinite, 5 = LaserLine, 6 = LaserCurve
    int type;         // 0 = Line, 1 = Infinite (Active/Expanding), 2 = Infinite (Warning Line), 3 = Curve Segment
    float ox, oy;     // Origin (or segment start)
    float vx, vy;     // Origin velocity per frame
    float angle;      // Current angle (radians)
    float angVel;     // Angular velocity per frame (radians/frame)
    float length;     // Current length
    float maxLength;  // Target max length
    float speed;      // Growth/movement speed
    float halfWidth;  // Current lethal collision half-width
    float warnHalfW;  // Target lethal half-width when warning line activates
    int remWarnFrames;// For type == 2 (Warning Line): frames until it turns lethal (state -> 4)
};

static const int MAX_CIRCLE_HAZARDS = 2200;
static const int MAX_LASER_HAZARDS  = 512;
static const int MAX_COLLECTIBLES   = 512;
static const int MAX_AVOID_VENTORAS = 32;

struct CollectibleTarget {
    float x, y;
    float vx, vy;
    float value;      // Priority weight
    bool  isVentora;  // true if Red/Green UFO token
};

struct AvoidVentora {
    float x, y;
    float vx, vy;
    float penalty;    // Penalty for accidentally picking up wrong color
};

static CircleHazard g_Circles[MAX_CIRCLE_HAZARDS];
static int g_NumCircles = 0;

static LaserHazard g_Lasers[MAX_LASER_HAZARDS];
static int g_NumLasers = 0;

static CollectibleTarget g_Collectibles[MAX_COLLECTIBLES];
static int g_NumCollectibles = 0;

static AvoidVentora g_AvoidVentoras[MAX_AVOID_VENTORAS];
static int g_NumAvoidVentoras = 0;

static int g_LastSelectedDir = 0;      // 0..8
static bool g_LastSelectedSlow = false;
static int g_BombCooldownFrames = 0;

// 9 Directions: Stay, U, D, L, R, UL, UR, DL, DR
struct DirEntry {
    int dx;
    int dy;
    uint32_t bits;
    bool isDiag;
    const char* name;
};

static const DirEntry g_Dirs[9] = {
    {  0,  0, 0,                        false, "STAY" }, // 0: Stay
    {  0, -1, INPUT_UP,                 false, "UP"   }, // 1: Up
    {  0,  1, INPUT_DOWN,               false, "DOWN" }, // 2: Down
    { -1,  0, INPUT_LEFT,               false, "LEFT" }, // 3: Left
    {  1,  0, INPUT_RIGHT,              false, "RGHT" }, // 4: Right
    { -1, -1, INPUT_UP | INPUT_LEFT,    true,  "U-L"  }, // 5: Up-Left
    {  1, -1, INPUT_UP | INPUT_RIGHT,   true,  "U-R"  }, // 6: Up-Right
    { -1,  1, INPUT_DOWN | INPUT_LEFT,  true,  "D-L"  }, // 7: Down-Left
    {  1,  1, INPUT_DOWN | INPUT_RIGHT, true,  "D-R"  }  // 8: Down-Right
};

// ============================================================================
// 3. Helper Functions for TH12 Hitbox Math
// ============================================================================
static inline float ClampF(float v, float lo, float hi) {
    return (v < lo) ? lo : ((v > hi) ? hi : v);
}

// Exact TH12 LaserInfiniteInf collision half-width formula (from 0x0042AFC1)
static inline float CalcInfiniteLaserHalfWidth(float width) {
    if (width <= 0.0f) return 0.0f;
    float collW;
    if (width <= 32.0f) {
        collW = width * 0.5f;
    } else {
        collW = width - (width + 16.0f) / 3.0f;
    }
    return (collW > 0.0f) ? (collW * 0.5f) : 0.0f;
}

// Exact TH12 LaserLineInf collision half-width formula (from 0x004299B0)
static inline float CalcLineLaserHalfWidth(float width) {
    if (width <= 3.0f) return 0.0f;
    float collW;
    if (width <= 32.0f) {
        collW = width * 0.5f;
    } else {
        collW = width - (width + 16.0f) * 0.5f;
    }
    return (collW > 0.0f) ? (collW * 0.5f) : 0.0f;
}

// Distance from point (px, py) to laser segment starting at (sx, sy) with direction (cosA, sinA) and length L
// Returns perpendicular distance if projection is within [0, L] (with small longitudinal margin),
// or Euclidean distance to the nearest endpoint.
static inline float DistPointToLaserSegment(
    float px, float py,
    float sx, float sy,
    float cosA, float sinA,
    float segLen,
    float* outProjRatio = nullptr)
{
    float dx = px - sx;
    float dy = py - sy;
    float proj = dx * cosA + dy * sinA;
    float perp = fabsf(-dx * sinA + dy * cosA);
    if (outProjRatio) {
        *outProjRatio = (segLen > 1.0f) ? (proj / segLen) : 0.0f;
    }
    if (proj < 0.0f) {
        return sqrtf(proj * proj + perp * perp);
    }
    if (proj > segLen) {
        float over = proj - segLen;
        return sqrtf(over * over + perp * perp);
    }
    return perp;
}

// ============================================================================
// 4. Scene Snapshot Extraction from TH12 Memory
// ============================================================================
static bool FindAnmVmAngle(int anmId, float* outAngle) {
    if (anmId == 0) return false;
    uintptr_t anmMgr = *(uintptr_t*)ADDR_ANM_MGR_PTR;
    if (anmMgr == 0) return false;

    static const uintptr_t listOffsets[2] = { 0x8856B8, 0x8856C0 };
    for (int lst = 0; lst < 2; ++lst) {
        uintptr_t node = *(uintptr_t*)(anmMgr + listOffsets[lst]);
        int safety = 0;
        while (node != 0 && safety < 4096) {
            safety++;
            uintptr_t vm = *(uintptr_t*)node;
            node = *(uintptr_t*)(node + 0x04);
            if (vm != 0 && *(int*)vm == anmId) {
                *outAngle = *(float*)(vm + 0x2C);
                return true;
            }
        }
    }
    return false;
}

static void CollectSceneHazards(
    float px, float py,
    float* outTargetX, bool* outHasTarget, bool* outIsPriorityTarget,
    float* outAvoidUfoX, bool* outShouldAvoidUfo)
{
    g_NumCircles         = 0;
    g_NumLasers          = 0;
    g_NumCollectibles    = 0;
    g_NumAvoidVentoras   = 0;
    *outTargetX          = 0.0f;
    *outHasTarget        = false;
    *outIsPriorityTarget = false;
    *outAvoidUfoX        = 0.0f;
    *outShouldAvoidUfo   = false;

    float bossVx = 0.0f;
    float bossVy = 0.0f;
    float bossX  = 0.0f;
    float bossY  = 0.0f;
    bool  hasBoss = false;

    // ------------------------------------------------------------------------
    // Determine which Ventora colors (1=Red, 2=Blue, 3=Green) we actively want
    // based on current held UFO stock (0x004B0C4C..0x004B0C58)
    // ------------------------------------------------------------------------
    int slot0     = *(int*)ADDR_VENTORA_SLOT0; // 0=Empty, 1=Red, 2=Blue, 3=Green
    int slot1     = *(int*)ADDR_VENTORA_SLOT1;
    int heldCount = *(int*)ADDR_VENTORA_COUNT; // 0..3

    bool wantColor[4] = { false, false, false, false };
    if (heldCount >= 3) {
        // Stock is full (UFO summoning/active): any Ventora gives 1000 bonus pts without changing stock
        wantColor[1] = true;
        wantColor[2] = true;
        wantColor[3] = true;
    } else if (heldCount <= 0 || slot0 == 0) {
        // Stock is empty ("からならどっちでも"): want both Red (1) and Green (3)
        wantColor[1] = true;
        wantColor[3] = true;
    } else if (heldCount == 1) {
        if (slot0 == 1) {
            wantColor[1] = true; // Already have Red -> strictly target Red
        } else if (slot0 == 3) {
            wantColor[3] = true; // Already have Green -> strictly target Green
        } else {
            wantColor[1] = true; // Have Blue -> aim for Red or Green to shift Blue out later
            wantColor[3] = true;
        }
    } else { // heldCount == 2
        if (slot1 == 1) {
            wantColor[1] = true; // [Red, Red] or [X, Red] -> strictly target Red
        } else if (slot1 == 3) {
            wantColor[3] = true; // [Green, Green] or [X, Green] -> strictly target Green
        } else if (slot0 == 1) {
            wantColor[1] = true;
        } else if (slot0 == 3) {
            wantColor[3] = true;
        } else {
            wantColor[1] = true;
            wantColor[3] = true;
        }
    }

    // Check if a summoned UFO is currently active on screen (g_UfoManager = *(uintptr_t*)0x004B4534)
    uintptr_t ufoMgr = *(uintptr_t*)ADDR_UFO_MGR_PTR;
    int  activeUfoEnemyId = 0;
    bool ufoGaugeFull     = false;
    if (ufoMgr != 0 && *(int*)(ufoMgr + 0x2C) != 0) {
        activeUfoEnemyId = *(int*)(ufoMgr + 0x38);
        // UFO item suction gauge at ufoMgr + 0x50 (0.0f .. 1.0f; full at >= 1.0f per 0x0044AD63)
        ufoGaugeFull     = (*(float*)(ufoMgr + 0x50) >= 0.999f);
    }

    float bestEnemyScore = -1e9f;
    bool  hasNonFullUfo  = false;
    float nonFullUfoX    = 0.0f;

    // ------------------------------------------------------------------------
    // A. Enemies & Boss (g_EnemyManager = *(uintptr_t*)0x004B43DC)
    // ------------------------------------------------------------------------
    uintptr_t enemyMgr = *(uintptr_t*)ADDR_ENEMY_MGR_PTR;
    if (enemyMgr != 0) {
        // Check primary boss pointer at +0x1C (TH12 engine holds the TRUE main boss here!)
        uintptr_t bossPtr = *(uintptr_t*)(enemyMgr + 0x1C);
        if (bossPtr != 0) {
            uint32_t bFlags = *(uint32_t*)(bossPtr + 0x26F8);
            // As long as primary boss is not deleted (0x01000000), she is the 100% undisputed main target!
            if ((bFlags & 0x01000000u) == 0) {
                bossX  = *(float*)(bossPtr + 0x1074);
                bossY  = *(float*)(bossPtr + 0x1078);
                bossVx = *(float*)(bossPtr + 0x1080);
                bossVy = *(float*)(bossPtr + 0x1084);
                if (bossX >= PLAYFIELD_MIN_X && bossX <= PLAYFIELD_MAX_X) {
                    *outTargetX          = ClampF(bossX, PLAYFIELD_MIN_X + 8.0f, PLAYFIELD_MAX_X - 8.0f);
                    *outHasTarget        = true;
                    *outIsPriorityTarget = true;
                    hasBoss              = true;
                    bestEnemyScore       = 99999999.0f; // Over 99 million! Minions/familiars can NEVER override Byakuren!
                }
            }
        }

        // Traverse active enemy linked list at +0x68
        uintptr_t node = *(uintptr_t*)(enemyMgr + 0x68);
        int safetyCount = 0;
        while (node != 0 && safetyCount < 256) {
            safetyCount++;
            uintptr_t enemy = *(uintptr_t*)node;
            node = *(uintptr_t*)(node + 0x04);
            if (enemy == 0) continue;

            uint32_t flags = *(uint32_t*)(enemy + 0x26F8);
            // Only skip deleted enemies (0x01000000).
            // Do NOT skip flags & 0x01 (invincible hazard enemies like Unzan's fists / Murasa's anchor have 0x01 set!)
            if (flags & 0x01000000u) continue;

            float ex  = *(float*)(enemy + 0x1074);
            float ey  = *(float*)(enemy + 0x1078);
            float evx = *(float*)(enemy + 0x1080);
            float evy = *(float*)(enemy + 0x1084);

            // Check if this enemy is a summoned UFO
            bool isSummonedUfo = (activeUfoEnemyId != 0 && *(int*)(enemy + 0x27B4) == activeUfoEnemyId);

            // Check Enemy Drop Table at enemy + 0x2660 (mainDrop) and +0x2664..+0x26A8 (extraDropCounts[1..18])
            int  mainDrop           = *(int*)(enemy + 0x2660);
            bool dropsWantedVentora = false;
            bool dropsAnyVentora    = false;
            bool dropsRareItem      = false;

            for (int t = 0; t <= 16; ++t) {
                int itemType = (t == 0) ? mainDrop : t;
                int count    = (t == 0) ? ((mainDrop > 0) ? 1 : 0) : *(int*)(enemy + 0x2660 + t * 4);
                if (count <= 0) continue;

                if (itemType >= 10 && itemType <= 15) {
                    dropsAnyVentora = true;
                    if (itemType == 10 && wantColor[1]) dropsWantedVentora = true; // Fixed Red
                    if (itemType == 11 && wantColor[2]) dropsWantedVentora = true; // Fixed Blue
                    if (itemType == 12 && wantColor[3]) dropsWantedVentora = true; // Fixed Green
                    if (itemType >= 13 && itemType <= 15) {
                        // Blinking/Rainbow Ventoras cycle through Red/Blue/Green, so they can always yield Red/Green!
                        dropsWantedVentora = true;
                    }
                } else if (itemType >= 4 && itemType <= 8) {
                    dropsRareItem = true; // Bomb/Life piece, 1UP, Full Power
                }
            }

            // Only consider targeting enemies that can be damaged by player shots
            // (0x00413D67: !(flags & 0x21) and !(flags & 0x10))
            bool canShoot = ((flags & 0x00000031u) == 0);

            // Check if this enemy has the Boss Marker flag (0x400000)
            if ((flags & 0x00400000u) != 0 && ex >= PLAYFIELD_MIN_X && ex <= PLAYFIELD_MAX_X) {
                hasBoss = true;
                bossX   = ex;
                bossY   = ey;
                bossVx  = evx;
                bossVy  = evy;
                // In spells with multiple boss-flagged entities (e.g. Byakuren's Flying Fantastica / 飛空円盤),
                // target the true main boss with highest HP!
                float bossHp = *(float*)(enemy + 0x26EC);
                float sc     = 800000.0f + bossHp * 0.1f;
                if (sc > bestEnemyScore) {
                    bestEnemyScore       = sc;
                    *outTargetX          = ClampF(ex, PLAYFIELD_MIN_X + 8.0f, PLAYFIELD_MAX_X - 8.0f);
                    *outHasTarget        = true;
                    *outIsPriorityTarget = true; // Boss is ALWAYS a top priority target for aggressive shotgunning!
                }
            } else if (canShoot) {
                // Only target shootable enemies that are above the player (shots travel upward!)
                if (ex >= PLAYFIELD_MIN_X && ex <= PLAYFIELD_MAX_X && ey >= -16.0f && ey <= py + 4.0f) {
                    float sc = 0.0f;
                    bool  isPrio = false;
                    if (isSummonedUfo) {
                        if (ufoGaugeFull) {
                            // UFO gauge is FULL: highest priority to shoot it down before it escapes!
                            sc     = 2000000.0f - fabsf(ex - px) * 3.0f;
                            isPrio = true;
                        } else {
                            // UFO gauge is NOT full yet: give it the lowest score (50.0f) so any surrounding
                            // fairy/enemy is attacked first!
                            hasNonFullUfo = true;
                            nonFullUfoX   = ClampF(ex + evx * 6.0f, PLAYFIELD_MIN_X + 8.0f, PLAYFIELD_MAX_X - 8.0f);
                            sc            = 50.0f - fabsf(ex - px) * 0.05f;
                            isPrio        = false;
                        }
                    } else if (dropsWantedVentora) {
                        // Top priority among stage enemies: enemy carrying a Red/Green/Rainbow Ventora!
                        sc     = 1000000.0f - fabsf(ex - px) * 3.0f;
                        isPrio = true;
                    } else if (dropsAnyVentora || dropsRareItem) {
                        // Secondary priority: enemy carrying any other Ventora or Life/Bomb piece
                        sc     = 500000.0f - fabsf(ex - px) * 3.0f;
                        isPrio = true;
                    } else {
                        // Regular trash mob (prioritized over a non-full UFO!)
                        sc     = 5000.0f - fabsf(ex - px) * 2.0f;
                        isPrio = false;
                    }

                    if (sc > bestEnemyScore) {
                        bestEnemyScore       = sc;
                        // Slightly lead moving enemies horizontally so upward shots hit dead-center
                        *outTargetX          = ClampF(ex + evx * 6.0f, PLAYFIELD_MIN_X + 8.0f, PLAYFIELD_MAX_X - 8.0f);
                        *outHasTarget        = true;
                        *outIsPriorityTarget = isPrio;
                    }
                }
            }

            // Add enemy body collision hazard / special custom enemy hitboxes (Unzan's Giant Fist, Murasa's Anchor)
            int moveTimer = *(int*)(enemy + 0x26E8);
            uint32_t customCol = *(uint32_t*)(enemy + 0x27B0);
            uint32_t onTickCb  = *(uint32_t*)(enemy + 0x27A8);

            int curStage = *(int*)ADDR_STAGE;
            if (customCol == CALLBACK_UNZAN_FIST && curStage == 3) {
                // ============================================================
                // Special Enemy Hitbox: Unzan's Giant Fist (雲居一輪＆雲山の巨大拳 - STAGE 3 ONLY!)
                // Custom collision callback 0x0041B4D0:
                //   1) Tip Circle at (ex + cos(ang)*24, ey + sin(ang)*24), radius = 40.0f
                //   2) Forearm OBB from (ex, ey) along ang, width = +0x128C, length = +0x1290
                // NOTE: 0x0041B4D0 is also shared by dummy emitter/marker enemies (e.g. Shou Toramaru's
                // Absolute Justice boundary markers) with fistWidth = 0.0f and fistLen = 0.0f!
                // CheckLaserBoxCollision (0x00437A80) returns 0 immediately if width <= 0 or length <= 0.
                // NEVER default to 80.0f/180.0f if width/length <= 10.0f, or phantom lethal lasers
                // will be spawned on dummy enemies and trigger false checkmate auto-bombs!
                // ============================================================
                float fistWidth = *(float*)(enemy + 0x128C); // +0x128C is WIDTH!
                float fistLen   = *(float*)(enemy + 0x1290); // +0x1290 is LENGTH!

                if (fistWidth > 10.0f && fistLen > 10.0f) {
                    int anmId = *(int*)(enemy + 0x1120);
                    float fistAngle = *(float*)(enemy + 0x109C);
                    FindAnmVmAngle(anmId, &fistAngle);

                    if (fistLen > 800.0f)   fistLen   = 800.0f;
                    if (fistWidth > 400.0f) fistWidth = 400.0f;

                    if ((flags & 0x02000022u) == 0 && moveTimer <= 0) {
                        // Active lethal punch!
                        if (g_NumCircles < MAX_CIRCLE_HAZARDS) {
                            CircleHazard& ch = g_Circles[g_NumCircles++];
                            ch.x      = ex + cosf(fistAngle) * 24.0f;
                            ch.y      = ey + sinf(fistAngle) * 24.0f;
                            ch.vx     = evx;
                            ch.vy     = evy;
                            ch.ax     = 0.0f;
                            ch.ay     = 0.0f;
                            ch.radius = 40.0f; // 0x0041B53B passes 40.0f directly!
                            ch.isBox  = false;
                            ch.halfW  = 40.0f;
                            ch.halfH  = 40.0f;
                        }
                        if (g_NumLasers < MAX_LASER_HAZARDS) {
                            LaserHazard& lh  = g_Lasers[g_NumLasers++];
                            lh.source        = 1; // UnzanPunch
                            lh.type          = 1; // Active Infinite-style OBB
                            lh.ox            = ex;
                            lh.oy            = ey;
                            lh.vx            = evx;
                            lh.vy            = evy;
                            lh.angle         = fistAngle;
                            lh.angVel        = 0.0f;
                            lh.length        = fistLen;
                            lh.maxLength     = fistLen;
                            lh.speed         = 0.0f;
                            lh.halfWidth     = fistWidth * 0.5f; // 0x0041B5A5 passes fistWidth to 0x00437A80, which halves it!
                            lh.warnHalfW     = lh.halfWidth;
                            lh.remWarnFrames = 0;
                        }
                    } else if (g_NumLasers < MAX_LASER_HAZARDS) {
                        // Windup shadow before Unzan's punch activates: emit Warning Line along punch trajectory!
                        LaserHazard& lh  = g_Lasers[g_NumLasers++];
                        lh.source        = 2; // UnzanWarn
                        lh.type          = 2; // Warning corridor
                        lh.ox            = ex;
                        lh.oy            = ey;
                        lh.vx            = evx;
                        lh.vy            = evy;
                        lh.angle         = fistAngle;
                        lh.angVel        = 0.0f;
                        lh.length        = fistLen;
                        lh.maxLength     = fistLen;
                        lh.speed         = 0.0f;
                        lh.halfWidth     = 0.0f;
                        lh.warnHalfW     = fistWidth * 0.5f;
                        lh.remWarnFrames = (moveTimer > 0) ? moveTimer : 14;
                    }
                }
            } else if (onTickCb == 0x0041BF50 && curStage == 4) {
                // ============================================================
                // Murasa's Anchor Base Enemy (0x0041BF50 - STAGE 4 ONLY!)
                // Connects Murasa's anchor base at (ex, ey) to anchor bullet at (bx, by)
                // ============================================================
                int anchorBulletId = *(int*)(enemy + 0x1284);
                if (anchorBulletId != 0 && g_NumLasers < MAX_LASER_HAZARDS) {
                    uintptr_t bMgr = *(uintptr_t*)ADDR_BULLET_MGR_PTR;
                    if (bMgr != 0) {
                        uintptr_t bBase = bMgr + 0x64;
                        for (int bi = 0; bi < 2000; ++bi) {
                            uintptr_t bp = bBase + (uintptr_t)bi * 0x9F8;
                            if ((*(uint32_t*)bp & 1) && *(uint16_t*)(bp + 0x532) == 1 && *(int*)(bp + 0x50C) == anchorBulletId) {
                                float abx = *(float*)(bp + 0x4BC);
                                float aby = *(float*)(bp + 0x4C0);
                                float cdx = abx - ex;
                                float cdy = aby - ey;
                                float cLen = sqrtf(cdx * cdx + cdy * cdy);
                                if (cLen > 10.0f) {
                                    LaserHazard& lh  = g_Lasers[g_NumLasers++];
                                    lh.source        = 3; // MurasaAnchor
                                    lh.type          = 1; // Lethal chain segment
                                    lh.ox            = ex;
                                    lh.oy            = ey;
                                    lh.vx            = evx;
                                    lh.vy            = evy;
                                    lh.angle         = atan2f(cdy, cdx);
                                    lh.angVel        = 0.0f;
                                    lh.length        = cLen;
                                    lh.maxLength     = cLen;
                                    lh.speed         = 0.0f;
                                    lh.halfWidth     = 8.0f;
                                    lh.warnHalfW     = 8.0f;
                                    lh.remWarnFrames = 0;
                                }
                                break;
                            }
                        }
                    }
                }
                // Also add anchor base body collision ONLY if it has an actual collision width
                if ((flags & 0x02000022u) == 0 && moveTimer <= 0 && g_NumCircles < MAX_CIRCLE_HAZARDS) {
                    float hitW = *(float*)(enemy + 0x1118);
                    float r = hitW * 0.5f;
                    if (r > 1.0f && r < 200.0f) {
                        CircleHazard& ch = g_Circles[g_NumCircles++];
                        ch.x      = ex;
                        ch.y      = ey;
                        ch.vx     = evx;
                        ch.vy     = evy;
                        ch.ax     = 0.0f;
                        ch.ay     = 0.0f;
                        ch.radius = r;
                        ch.isBox  = false;
                        ch.halfW  = r;
                        ch.halfH  = r;
                    }
                }
            } else if ((flags & 0x02000022u) == 0 && moveTimer <= 0 && g_NumCircles < MAX_CIRCLE_HAZARDS) {
                float hitW = *(float*)(enemy + 0x1118);
                float r = hitW * 0.5f;
                if (r > 1.0f && r < 200.0f) {
                    CircleHazard& ch = g_Circles[g_NumCircles++];
                    ch.x      = ex;
                    ch.y      = ey;
                    ch.vx     = evx;
                    ch.vy     = evy;
                    ch.ax     = 0.0f;
                    ch.ay     = 0.0f;
                    ch.radius = r;
                    ch.isBox  = false;
                    ch.halfW  = r;
                    ch.halfH  = r;
                }
            }
        }
    }

    // ------------------------------------------------------------------------
    // B. Enemy Bullets (g_BulletManager = *(uintptr_t*)0x004B43C8)
    //    Array at +0x64, count = 2000, stride = 0x9F8
    // ------------------------------------------------------------------------
    uintptr_t bulletMgr = *(uintptr_t*)ADDR_BULLET_MGR_PTR;
    if (bulletMgr != 0) {
        uintptr_t bulletBase = bulletMgr + 0x64;
        for (int i = 0; i < 2000; ++i) {
            uintptr_t b = bulletBase + (uintptr_t)i * 0x9F8;
            uint16_t state = *(uint16_t*)(b + 0x532);
            // state 1 = active, state 2 = spawning
            if (state != 1 && state != 2) continue;

            uint32_t flags = *(uint32_t*)(b + 0x000);
            if ((flags & 0x02u) == 0) continue; // Non-collidable

            float bx  = *(float*)(b + 0x4BC);
            float by  = *(float*)(b + 0x4C0);
            float bvx = *(float*)(b + 0x4C8);
            float bvy = *(float*)(b + 0x4CC);

            // In state 2 (spawn animation), velocity is halved until state becomes 1
            if (state == 2) {
                if (*(int*)(b + 0x4E8) < 8) continue;
                bvx *= 0.5f;
                bvy *= 0.5f;
            }

            // Account for bullet acceleration / special trajectory modifiers (0x0040BE10)
            uint32_t exFlags = *(uint32_t*)(b + 0x528);
            float bax = 0.0f;
            float bay = 0.0f;
            if (exFlags & 0x04u) {
                bax += *(float*)(b + 0x750);
                bay += *(float*)(b + 0x754);
            }
            if (exFlags & 0x20000000u) {
                bax += *(float*)(b + 0x958);
                bay += *(float*)(b + 0x95C);
            }
            if (exFlags & 0x08u) {
                float bAngle = *(float*)(b + 0x4C4);
                float bAccel = *(float*)(b + 0x4D0);
                bax += cosf(bAngle) * bAccel;
                bay += sinf(bAngle) * bAccel;
            }
            bvx += bax;
            bvy += bay;

            // Cull bullets far outside playfield or very far from player
            if (bx < PLAYFIELD_MIN_X - 60.0f || bx > PLAYFIELD_MAX_X + 60.0f ||
                by < PLAYFIELD_MIN_Y - 60.0f || by > PLAYFIELD_MAX_Y + 60.0f) {
                continue;
            }

            float hitW = *(float*)(b + 0x4DC);
            float hitH = *(float*)(b + 0x4E0);
            if (!(hitW > 0.0f && hitW < 200.0f)) hitW = 3.0f;
            if (!(hitH > 0.0f && hitH < 200.0f)) hitH = hitW;

            bool isCircle = ((flags & 0x10u) != 0);
            if (g_NumCircles < MAX_CIRCLE_HAZARDS) {
                CircleHazard& ch = g_Circles[g_NumCircles++];
                ch.x  = bx;
                ch.y  = by;
                ch.vx = bvx;
                ch.vy = bvy;
                ch.ax = bax;
                ch.ay = bay;
                if (isCircle) {
                    ch.isBox  = false;
                    ch.radius = hitW;
                    ch.halfW  = hitW;
                    ch.halfH  = hitW;
                } else {
                    // Box collision (0x00437810): uses half-width hitW * 0.5f and half-height hitH * 0.5f
                    ch.isBox  = true;
                    ch.halfW  = hitW * 0.5f;
                    ch.halfH  = hitH * 0.5f;
                    ch.radius = sqrtf(ch.halfW * ch.halfW + ch.halfH * ch.halfH);
                }
            }
        }
    }

    // ------------------------------------------------------------------------
    // C. Lasers (g_LaserManager = *(uintptr_t*)0x004B44F4)
    //    Linked list head at +0x18, next pointer at +0x08
    // ------------------------------------------------------------------------
    uintptr_t laserMgr = *(uintptr_t*)ADDR_LASER_MGR_PTR;
    if (laserMgr != 0) {
        uintptr_t laser = *(uintptr_t*)(laserMgr + 0x18);
        int laserSafety = 0;
        while (laser != 0 && laserSafety < 256 && g_NumLasers < MAX_LASER_HAZARDS) {
            laserSafety++;
            uintptr_t nextLaser = *(uintptr_t*)(laser + 0x08);
            int lState = *(int*)(laser + 0x0C);
            if (lState == 1) { // Dead / deleting
                laser = nextLaser;
                continue;
            }

            uint32_t vtable = *(uint32_t*)laser;
            float ox     = *(float*)(laser + 0x50);
            float oy     = *(float*)(laser + 0x54);
            float angle  = *(float*)(laser + 0x68);
            float length = *(float*)(laser + 0x6C);
            float width  = *(float*)(laser + 0x70);
            float speed  = *(float*)(laser + 0x74);

            if (vtable == VTABLE_LASER_INFINITE) {
                // ============================================================
                // 1) LaserInfiniteInf (予告線が出る設置レーザー / 回転レーザー)
                //    lState == 3: Warning line (予告線)
                //    lState == 4: Expanding (展開中・当たり判定あり)
                //    lState == 2: Active full width (本照射中・当たり判定あり)
                //    lState == 5: Shrinking (収束中・当たり判定なし)
                // ============================================================
                if (lState == 2 || lState == 3 || lState == 4) {
                    int timer       = *(int*)(laser + 0x18);
                    float lvx       = *(float*)(laser + 0x460);
                    float lvy       = *(float*)(laser + 0x464);
                    float angVel    = *(float*)(laser + 0x470);
                    float maxLen    = *(float*)(laser + 0x474);
                    float maxW      = *(float*)(laser + 0x47C);
                    int warnDur     = *(int*)(laser + 0x484);
                    uint8_t pinFlag = *(uint8_t*)(laser + 0x4A8);

                    if ((pinFlag & 1) && hasBoss) {
                        ox  = bossX;
                        oy  = bossY;
                        lvx = bossVx;
                        lvy = bossVy;
                    }
                    if (!(maxLen > 16.0f && maxLen < 2000.0f)) maxLen = (length > 16.0f) ? length : 600.0f;
                    if (!(maxW > 0.0f && maxW < 500.0f)) maxW = (width > 0.0f) ? width : 24.0f;

                    LaserHazard& lh = g_Lasers[g_NumLasers++];
                    lh.source    = 4; // LaserInfinite
                    lh.ox        = ox;
                    lh.oy        = oy;
                    lh.vx        = lvx;
                    lh.vy        = lvy;
                    lh.angle     = angle;
                    lh.angVel    = angVel;
                    lh.length    = (length > 16.0f) ? length : maxLen;
                    lh.maxLength = maxLen;
                    lh.speed     = speed;
                    lh.warnHalfW = CalcInfiniteLaserHalfWidth(maxW);

                    if (lState == 3) {
                        lh.type          = 2; // Warning Line!
                        lh.halfWidth     = 0.0f;
                        int rem          = warnDur - timer;
                        lh.remWarnFrames = (rem > 0) ? rem : 1;
                        if (timer == 1) {
                            LogMessage("[HAZARD] Laser Warning Line appeared: duration=%d frames, rem=%d, maxW=%.1f, angle=%.2f rad",
                                warnDur, lh.remWarnFrames, maxW, angle);
                        }
                    } else {
                        lh.type          = 1; // Active Lethal Infinite Laser!
                        // Physical collision in engine (0x0042AFC1) uses current actual width!
                        // Avoidance planner uses lh.warnHalfW (based on maxW) for repulsion.
                        lh.halfWidth     = CalcInfiniteLaserHalfWidth(width);
                        lh.remWarnFrames = 0;
                    }
                }
            } else if (vtable == VTABLE_LASER_LINE) {
                // ============================================================
                // 2) LaserLineInf (射出型レーザー / 虎丸星の直線レーザー等)
                //    Active hitbox is [0.1 * len, 0.9 * len]
                // ============================================================
                if ((lState == 2 || lState == 3 || lState == 4) && width > 2.0f &&
                    ox >= PLAYFIELD_MIN_X - 100.0f && ox <= PLAYFIELD_MAX_X + 100.0f &&
                    oy >= PLAYFIELD_MIN_Y - 100.0f && oy <= PLAYFIELD_MAX_Y + 100.0f)
                {
                    float curLen = (length > 16.0f) ? length : 16.0f;
                    float lvx    = *(float*)(laser + 0x5C);
                    float lvy    = *(float*)(laser + 0x60);
                    float maxLen = *(float*)(laser + 0x464);
                    if (!(maxLen > 0.0f && maxLen < 2000.0f)) maxLen = curLen;

                    LaserHazard& lh  = g_Lasers[g_NumLasers++];
                    lh.source        = 5; // LaserLine
                    lh.type          = 0;
                    lh.ox            = ox;
                    lh.oy            = oy;
                    lh.vx            = lvx;
                    lh.vy            = lvy;
                    lh.angle         = angle;
                    lh.angVel        = 0.0f;
                    lh.length        = curLen;
                    lh.maxLength     = maxLen;
                    lh.speed         = (speed > 0.1f) ? speed : 6.0f;
                    lh.halfWidth     = CalcLineLaserHalfWidth(width);
                    lh.warnHalfW     = lh.halfWidth;
                    lh.remWarnFrames = 0;
                }
            } else if (vtable == VTABLE_LASER_CURVE) {
                // ============================================================
                // 3) LaserCurveInf (曲がるレーザー)
                //    Node array at *(uintptr_t*)(laser + 0xF9C), count at +0x470
                // ============================================================
                if (lState == 2 || lState == 3 || lState == 4) {
                    int numNodes    = *(int*)(laser + 0x470);
                    uintptr_t nodes = *(uintptr_t*)(laser + 0xF9C);
                    float hw        = (width > 0.0f) ? (width * 0.25f) : 2.0f;
                    if (nodes != 0 && numNodes > 1 && numNodes < 512) {
                        int step = (numNodes > 64) ? 2 : 1;
                        for (int idx = 0; idx < numNodes - 1 && g_NumLasers < MAX_LASER_HAZARDS; idx += step) {
                            uintptr_t np = nodes + (uintptr_t)idx * 0x14;
                            float nx     = *(float*)(np + 0x00);
                            float ny     = *(float*)(np + 0x04);
                            float nAngle = *(float*)(np + 0x0C);
                            float nSpeed = *(float*)(np + 0x10);
                            if (nSpeed <= 0.01f) continue;

                            // Skip curve segments very far from player
                            if (fabsf(nx - px) > 170.0f || fabsf(ny - py) > 170.0f) continue;

                            float cosA = cosf(nAngle);
                            float sinA = sinf(nAngle);
                            LaserHazard& lh  = g_Lasers[g_NumLasers++];
                            lh.source        = 6; // LaserCurve
                            lh.type          = 3;
                            lh.ox            = nx + cosA * (nSpeed * 0.5f);
                            lh.oy            = ny + sinA * (nSpeed * 0.5f);
                            lh.vx            = cosA * nSpeed;
                            lh.vy            = sinA * nSpeed;
                            lh.angle         = nAngle;
                            lh.angVel        = 0.0f;
                            lh.length        = nSpeed * (float)step;
                            lh.maxLength     = lh.length;
                            lh.speed         = nSpeed;
                            lh.halfWidth     = hw;
                            lh.warnHalfW     = hw;
                            lh.remWarnFrames = 0;
                        }
                    }
                }
            }

            laser = nextLaser;
        }
    }

    // ------------------------------------------------------------------------
    // D. Items & Ventoras (g_ItemManager = *(uintptr_t*)0x004B44F0)
    //    Array at +0x14, count = 2664 (0xA68), stride = 0x9D8
    // ------------------------------------------------------------------------
    uintptr_t itemMgr = *(uintptr_t*)ADDR_ITEM_MGR_PTR;
    if (itemMgr != 0) {
        uintptr_t itemBase = itemMgr + 0x14;
        for (int i = 0; i < 2664; ++i) {
            uintptr_t item = itemBase + (uintptr_t)i * 0x9D8;
            int iState = *(int*)(item + 0x9B0);
            // States: 1 = falling, 2 = rising, 6 = Ventora, 8 = UFO drop
            // (Skip 0=dead, 3=auto-collect POC, 4=already attracted to player, 5=delayed, 7=sucked by UFO)
            if (iState != 1 && iState != 2 && iState != 6 && iState != 8) continue;

            float ix  = *(float*)(item + 0x96C);
            float iy  = *(float*)(item + 0x970);
            float ivx = *(float*)(item + 0x978);
            float ivy = *(float*)(item + 0x97C);

            if (ix < PLAYFIELD_MIN_X - 4.0f || ix > PLAYFIELD_MAX_X + 4.0f ||
                iy < PLAYFIELD_MIN_Y - 8.0f || iy > PLAYFIELD_MAX_Y + 8.0f) {
                continue;
            }

            int iType = *(int*)(item + 0x9B4);

            // Check if Ventora (state 6 or itemType 10..15)
            if (iState == 6 || (iType >= 10 && iType <= 15)) {
                int color = 0;
                if (iType == 10 || iType == 13)      color = 1; // Red
                else if (iType == 11 || iType == 14) color = 2; // Blue
                else if (iType == 12 || iType == 15) color = 3; // Green
                if (color == 0) continue;

                bool isBlinking = (iType >= 13 && iType <= 15);
                int colorTimer  = *(int*)(item + 0x9A0); // 0..150 (flips at 150)
                int remFrames   = 150 - colorTimer;
                int nextColor   = (color == 1) ? 2 : ((color == 2) ? 3 : 1);

                float distToP   = sqrtf((ix - px) * (ix - px) + (iy - py) * (iy - py));
                float estFrames = distToP / 4.2f;

                if (wantColor[color]) {
                    // If blinking and about to change into an UNWANTED color before we can reach it,
                    // do not rush into it right as it flips!
                    if (isBlinking && colorTimer >= 92 && estFrames > (float)(remFrames - 10) && !wantColor[nextColor]) {
                        if (distToP < 60.0f && g_NumAvoidVentoras < MAX_AVOID_VENTORAS) {
                            AvoidVentora& av = g_AvoidVentoras[g_NumAvoidVentoras++];
                            av.x       = ix;
                            av.y       = iy;
                            av.vx      = ivx;
                            av.vy      = ivy;
                            av.penalty = 90000.0f;
                        }
                    } else if (g_NumCollectibles < MAX_COLLECTIBLES) {
                        CollectibleTarget& ct = g_Collectibles[g_NumCollectibles++];
                        ct.x         = ix;
                        ct.y         = iy;
                        ct.vx        = ivx;
                        ct.vy        = ivy;
                        ct.isVentora = true;
                        // Slightly prefer Red over Green when empty; strongly boost when matching held stock
                        float baseVal = (color == 1) ? 6800.0f : 6200.0f;
                        if (heldCount == 1 && slot0 == color) baseVal = 9000.0f;
                        if (heldCount == 2 && slot1 == color) baseVal = 12000.0f;
                        ct.value = baseVal;
                    }
                } else {
                    // Unwanted Ventora color (e.g., Blue, or Green while holding Red)
                    if (heldCount < 3 && g_NumAvoidVentoras < MAX_AVOID_VENTORAS) {
                        AvoidVentora& av = g_AvoidVentoras[g_NumAvoidVentoras++];
                        av.x  = ix;
                        av.y  = iy;
                        av.vx = ivx;
                        av.vy = ivy;
                        av.penalty = (heldCount >= 2) ? 240000.0f : ((heldCount == 1) ? 170000.0f : 70000.0f);
                    }
                }
            } else if (g_NumCollectibles < MAX_COLLECTIBLES) {
                // Standard Collectible Item (Power, Point, Life Piece, Bomb Piece, Full Power, Faith)
                float val = 0.0f;
                switch (iType) {
                    case 5: // Full Bomb
                    case 7: // 1UP (Full Life)
                        val = 5800.0f;
                        break;
                    case 4: // Bomb Piece
                    case 6: // Life Piece
                        val = 4800.0f;
                        break;
                    case 3: // Big Power
                    case 8: // Full Power
                        val = 1400.0f;
                        break;
                    case 1: // Small Power
                    case 2: // Point Item (Blue)
                        val = 560.0f;
                        break;
                    case 9: // Faith / Star
                    case 16:// Cancelled bullet bonus
                        val = 220.0f;
                        break;
                    default:
                        val = 200.0f;
                        break;
                }
                if (val > 0.0f) {
                    CollectibleTarget& ct = g_Collectibles[g_NumCollectibles++];
                    ct.x         = ix;
                    ct.y         = iy;
                    ct.vx        = ivx;
                    ct.vy        = (iState == 1 && ivy < 1.2f) ? 1.8f : ivy;
                    ct.value     = val;
                    ct.isVentora = false;
                }
            }
        }
    }

    // ------------------------------------------------------------------------
    // E. Post-Process Summoned UFO Targeting Policy
    //    ("とりあえずUFOが出現したときにゲージが溜まるまではあんま攻撃しないようにして、
    //     周りにいる雑魚敵を優先的に攻撃。周りに雑魚敵とかアイテムがないならしゃーなしでUFOを打ち込み")
    // ------------------------------------------------------------------------
    if (hasNonFullUfo) {
        if (bestEnemyScore > 100.0f) {
            // Other enemies (surrounding fairies / Ventora carriers / boss) are present and targeted!
            // Gently avoid standing directly under the non-full UFO while attacking other enemies.
            *outShouldAvoidUfo = true;
            *outAvoidUfoX      = nonFullUfoX;
        } else {
            // The non-full UFO is the ONLY shootable enemy on screen:
            if (g_NumCollectibles > 0) {
                // Items or Ventoras are on screen: do NOT target the UFO yet; collect items and avoid
                // standing directly under the UFO so auto-shot doesn't destroy it before its gauge fills!
                *outHasTarget      = false;
                *outShouldAvoidUfo = true;
                *outAvoidUfoX      = nonFullUfoX;
            } else {
                // Neither other enemies nor items exist on screen: reluctantly shoot the UFO!
                *outHasTarget        = true;
                *outTargetX          = nonFullUfoX;
                *outIsPriorityTarget = true;
                *outShouldAvoidUfo   = false;
            }
        }
    }
}

// ============================================================================
// 5. True Game Engine Collision Check at Future Frame `f`
//    Returns true ONLY if a real lethal hitbox physically touches the player hitbox!
//    Used EXCLUSIVELY for Auto-Bomb Checkmate Detection.
//    (Warning lines / 予告線 have ZERO physical hitbox and will NEVER return true!)
// ============================================================================
static bool IsStrictEngineHitAtFrame(
    float px, float py,
    int f,
    float pRadius, float pBoxHalfW, float pBoxHalfH,
    char* outDesc = nullptr, size_t descSize = 0)
{
    float ff = (float)f;

    // 1. Check Bullets & Active Enemies
    for (int i = 0; i < g_NumCircles; ++i) {
        const CircleHazard& ch = g_Circles[i];
        float bx = ch.x + ch.vx * ff + 0.5f * ch.ax * ff * (ff + 1.0f);
        float by = ch.y + ch.vy * ff + 0.5f * ch.ay * ff * (ff + 1.0f);
        float dx = fabsf(px - bx);
        float dy = fabsf(py - by);

        if (ch.isBox) {
            // Box collision (0x00437810): hit if dx <= pBoxHalfW + ch.halfW and dy <= pBoxHalfH + ch.halfH
            if (dx <= (pBoxHalfW + ch.halfW) && dy <= (pBoxHalfH + ch.halfH)) {
                if (outDesc) {
                    snprintf(outDesc, descSize, "Bullet/Enemy Box #%d at (%.1f, %.1f) hw=(%.1f, %.1f)", i, bx, by, ch.halfW, ch.halfH);
                }
                return true;
            }
        } else {
            // Circle collision (0x00437980): hit if dx^2 + dy^2 <= pRadius^2 + ch.radius^2
            float distSq = dx * dx + dy * dy;
            float hitSq  = pRadius * pRadius + ch.radius * ch.radius;
            if (distSq <= hitSq) {
                if (outDesc) {
                    snprintf(outDesc, descSize, "Bullet/Enemy Circle #%d at (%.1f, %.1f) r=%.1f", i, bx, by, ch.radius);
                }
                return true;
            }
        }
    }

    // 2. Check Physical Lasers
    for (int i = 0; i < g_NumLasers; ++i) {
        const LaserHazard& lh = g_Lasers[i];

        // WARNING LINE (type == 2 / state == 3 / windup):
        // In the Touhou engine (0x00429A12), warning lines NEVER deal damage!
        // It ONLY becomes lethal once f >= remWarnFrames!
        if (lh.type == 2) {
            if (f < lh.remWarnFrames) {
                continue; // Physically harmless at frame f < remWarnFrames!
            }
        }

        float ang  = lh.angle + lh.angVel * ff;
        float cosA = cosf(ang);
        float sinA = sinf(ang);

        float sx, sy, segLen, hw;
        if (lh.type == 0) {
            // LaserLineInf: Only the physical central 80% segment of the moving laser
            float curLen = lh.length;
            float ox = lh.ox;
            float oy = lh.oy;
            for (int step = 0; step < f; ++step) {
                if (curLen < lh.maxLength) {
                    curLen += lh.speed;
                    if (curLen > lh.maxLength) curLen = lh.maxLength;
                } else {
                    ox += lh.vx;
                    oy += lh.vy;
                }
            }
            sx     = ox + cosA * (curLen * 0.1f);
            sy     = oy + sinA * (curLen * 0.1f);
            segLen = curLen * 0.8f;
            hw     = lh.halfWidth;
            // NOTE: Ahead corridor is for path planning, not true engine hit!
        } else if (lh.type == 1 || lh.type == 2) {
            sx     = lh.ox + lh.vx * ff;
            sy     = lh.oy + lh.vy * ff;
            segLen = (lh.length < lh.maxLength)
                   ? ClampF(lh.length + lh.speed * ff, lh.length, lh.maxLength)
                   : lh.length;
            hw     = (lh.type == 2) ? lh.warnHalfW : lh.halfWidth;
        } else {
            sx     = lh.ox + lh.vx * ff;
            sy     = lh.oy + lh.vy * ff;
            segLen = lh.length;
            hw     = lh.halfWidth;
        }

        float dist = DistPointToLaserSegment(px, py, sx, sy, cosA, sinA, segLen);
        if (dist <= (hw + pBoxHalfW)) {
            if (outDesc) {
                snprintf(outDesc, descSize, "Laser #%d (type=%d, hw=%.1f) dist=%.1f", i, lh.type, hw, dist);
            }
            return true;
        }
    }

    return false;
}

// ============================================================================
// 5. Point Clearance Check at Future Frame `f` (for Path Planning & Scoring)
//    Returns minimum clearance (in pixels) to any lethal hitbox at frame `f`.
//    If clearance <= 0.0f, (x, y) is colliding at frame `f`!
// ============================================================================
static float ComputeMinClearanceAtFrame(
    float x, float y,
    float startX, float startY,
    float vx, float vy,
    int f,
    float pRadius, float pBoxHalfW, float pBoxHalfH,
    float safetyMargin)
{
    float minClearance = 1e6f;
    float ff = (float)f;

    // 1. Check Bullets & Enemies
    for (int i = 0; i < g_NumCircles; ++i) {
        const CircleHazard& ch = g_Circles[i];
        float bx = ch.x + ch.vx * ff + 0.5f * ch.ax * ff * (ff + 1.0f);
        float by = ch.y + ch.vy * ff + 0.5f * ch.ay * ff * (ff + 1.0f);
        float dx = fabsf(x - bx);
        float dy = fabsf(y - by);

        // Murasa falling anchor / heavy downward projectile corridor protection:
        // Urges the planner to move laterally out of a dropping anchor lane,
        // but caps at 2.5f so it NEVER produces false <= 0.0f (collision)!
        if (ch.radius >= 8.0f && (ch.vy > 2.2f || ch.ay > 0.03f) && by < y + 8.0f) {
            float latDist = dx - (pBoxHalfW + ch.radius + safetyMargin + 8.0f);
            if (latDist < 0.0f && (y - by) < 160.0f) {
                if (minClearance > 2.5f) {
                    minClearance = 2.5f;
                }
            }
        }

        if (dx > 120.0f || dy > 120.0f) continue;

        float clearance;
        if (ch.isBox) {
            // Exact AABB overlap distance + radial safety margin
            float rx = dx - (pBoxHalfW + ch.halfW + safetyMargin);
            float ry = dy - (pBoxHalfH + ch.halfH + safetyMargin);
            if (rx <= 0.0f && ry <= 0.0f) {
                clearance = (rx > ry) ? rx : ry; // negative (inside box)
            } else if (rx > 0.0f && ry > 0.0f) {
                clearance = sqrtf(rx * rx + ry * ry);
            } else {
                clearance = (rx > ry) ? rx : ry;
            }
        } else {
            // Exact TH12 Circle collision: dist - sqrt(pRadius^2 + bRadius^2) - safetyMargin
            float dist = sqrtf(dx * dx + dy * dy);
            float hitDist = sqrtf(pRadius * pRadius + ch.radius * ch.radius) + safetyMargin;
            clearance = dist - hitDist;
        }

        if (clearance < minClearance) {
            minClearance = clearance;
        }
    }

    // 2. Check Lasers
    float pLaserMargin = pBoxHalfW + safetyMargin;
    for (int i = 0; i < g_NumLasers; ++i) {
        const LaserHazard& lh = g_Lasers[i];

        float evalX = x;
        float evalY = y;
        if (lh.type == 2) {
            // Warning line laser (state == 3 / Unzan fist windup shadow):
            // Only becomes a lethal hitbox once f >= remWarnFrames!
            if (f < lh.remWarnFrames) {
                continue; // Harmless while in warning state!
            }
            // Evaluate against continuous escape trajectory over f frames so wide lasers can be exited
            evalX = ClampF(startX + vx * ff, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
            evalY = ClampF(startY + vy * ff, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);
        }

        float ang  = lh.angle + lh.angVel * ff;
        float cosA = cosf(ang);
        float sinA = sinf(ang);

        float sx, sy, segLen, hw;
        if (lh.type == 0) {
            // LaserLineInf (shot laser): grows while length < maxLength, then translates
            float curLen = lh.length;
            float ox = lh.ox;
            float oy = lh.oy;
            for (int step = 0; step < f; ++step) {
                if (curLen < lh.maxLength) {
                    curLen += lh.speed;
                    if (curLen > lh.maxLength) curLen = lh.maxLength;
                } else {
                    ox += lh.vx;
                    oy += lh.vy;
                }
            }
            sx     = ox + cosA * (curLen * 0.1f);
            sy     = oy + sinA * (curLen * 0.1f);
            segLen = curLen * 0.8f;
            hw     = lh.halfWidth;

            // Forward corridor check: straight lasers travel fast, protect upcoming firing corridor!
            // Capped at 2.5f so it alerts the planner, but NEVER produces <= 0.0f (collision)!
            float headX = sx + cosA * segLen;
            float headY = sy + sinA * segLen;
            float aheadLen = lh.speed * 20.0f;
            float forwardDist = DistPointToLaserSegment(evalX, evalY, headX, headY, cosA, sinA, aheadLen);
            float fwdClearance = forwardDist - (hw + pLaserMargin + 4.0f);
            if (fwdClearance < minClearance) {
                if (fwdClearance > 2.5f) {
                    minClearance = fwdClearance;
                } else if (minClearance > 2.5f) {
                    minClearance = 2.5f;
                }
            }
        } else if (lh.type == 1 || lh.type == 2) {
            // LaserInfiniteInf (active or newly-activated warning laser / Unzan fist)
            sx     = lh.ox + lh.vx * ff;
            sy     = lh.oy + lh.vy * ff;
            segLen = (lh.length < lh.maxLength)
                   ? ClampF(lh.length + lh.speed * ff, lh.length, lh.maxLength)
                   : lh.length;
            hw     = (lh.type == 2) ? lh.warnHalfW : lh.halfWidth;
        } else {
            // LaserCurveInf segment
            sx     = lh.ox + lh.vx * ff;
            sy     = lh.oy + lh.vy * ff;
            segLen = lh.length;
            hw     = lh.halfWidth;
        }

        float dist = DistPointToLaserSegment(evalX, evalY, sx, sy, cosA, sinA, segLen);
        float clearance = dist - (hw + pLaserMargin);
        if (clearance < minClearance) {
            minClearance = clearance;
        }
    }

    return minClearance;
}

// ============================================================================
// 6. Core Auto-Dodge & Auto-Bomb Decision Engine
// ============================================================================
static void ExecuteAutoDodgeFrame() {
    uintptr_t player = *(uintptr_t*)ADDR_PLAYER_PTR;
    if (player == 0) return;

    int playerState = *(int*)(player + 0xA28);

    // Check bomb availability
    int bombsAvailable = *(int*)ADDR_BOMB_COUNT;
    uintptr_t bombPtr  = *(uintptr_t*)ADDR_BOMB_PTR;
    bool isBombActive  = (bombPtr != 0 && *(int*)(bombPtr + 0x3C) != 0);
    int invincTimer    = *(int*)(player + 0xC404);

    if (g_BombCooldownFrames > 0) {
        g_BombCooldownFrames--;
    }

    // ------------------------------------------------------------------------
    // Emergency Case 1: Player was just hit and is in Deathbomb Window (state == 4)!
    // Immediately fire a Deathbomb (喰らいボム) if we have bombs!
    // ------------------------------------------------------------------------
    if (playerState == 4) {
        if (bombsAvailable > 0 && !isBombActive) {
            *(uint32_t*)ADDR_PREV_STAGE_INPUT &= ~INPUT_BOMB;
            *(uint32_t*)ADDR_STAGE_INPUT      |= INPUT_BOMB;
            g_BombCooldownFrames = 30;
            LogMessage("[DEATHBOMB] Player state == 4 (喰らいボム受付中)! Auto-executed Deathbomb. Bombs left: %d", bombsAvailable);
        }
        return;
    }

    // Only control movement when player is in normal active state (state == 1)
    if (playerState != 1) return;

    // Auto-skip boss dialogue when active (g_Gui + 0x6D30 != 0)
    // Sets INPUT_SKIP (0x200 = Ctrl skip in GuiMsg::OnTick 0x0041FCE5) and pulses INPUT_SHOT
    static int s_DialogueTick = 0;
    uintptr_t gui = *(uintptr_t*)ADDR_GUI_PTR;
    if (gui != 0 && *(int*)(gui + 0x6D30) != 0) {
        s_DialogueTick++;
        *(uint32_t*)ADDR_STAGE_INPUT |= INPUT_SKIP;
        if ((s_DialogueTick & 1) == 0) {
            *(uint32_t*)ADDR_PREV_STAGE_INPUT &= ~INPUT_SHOT;
            *(uint32_t*)ADDR_STAGE_INPUT      |= INPUT_SHOT;
        }
        return;
    }

    // Read Player coordinates & speeds
    float px = *(float*)(player + 0x97C);
    float py = *(float*)(player + 0x980);

    float speedScale = *(float*)(player + 0x825C);
    if (!(speedScale > 0.1f && speedScale <= 4.0f)) speedScale = 1.0f;

    float normOrtho = (*(int*)(player + 0x990) / 128.0f) * speedScale;
    float slowOrtho = (*(int*)(player + 0x994) / 128.0f) * speedScale;
    float normDiag  = (*(int*)(player + 0x998) / 128.0f) * speedScale;
    float slowDiag  = (*(int*)(player + 0x99C) / 128.0f) * speedScale;

    uintptr_t charData = *(uintptr_t*)(player + 0xA2C);
    float pRadius   = (charData != 0) ? *(float*)(charData + 0x04) : 2.0f;
    float pBoxHalfW = *(float*)(player + 0x9E4);
    float pBoxHalfH = *(float*)(player + 0x9E8);
    if (!(pRadius > 0.5f && pRadius < 10.0f))   pRadius   = 2.0f;
    if (!(pBoxHalfW > 0.5f && pBoxHalfW < 10.0f)) pBoxHalfW = pRadius;
    if (!(pBoxHalfH > 0.5f && pBoxHalfH < 10.0f)) pBoxHalfH = pRadius;

    // Check if Focus (Slow) movement is enabled by TH12 engine on this frame
    // (0x004365A3: requires g_EnemyManager != 0 && active_enemies > 0 && spawn_timer >= 4)
    uintptr_t enemyMgr = *(uintptr_t*)ADDR_ENEMY_MGR_PTR;
    bool focusAllowed  = (enemyMgr != 0 && *(int*)(enemyMgr + 0x70) > 0 && *(int*)(player + 0xA48) >= 4);

    // Collect all bullets, lasers (including warning lines), enemies, Ventoras, and items
    float targetX          = 0.0f;
    bool  hasTarget        = false;
    bool  isPriorityTarget = false;
    float avoidUfoX        = 0.0f;
    bool  shouldAvoidUfo   = false;
    CollectSceneHazards(px, py, &targetX, &hasTarget, &isPriorityTarget, &avoidUfoX, &shouldAvoidUfo);

    // Evaluate 18 candidates (9 directions x Normal/Slow)
    static const int MOVE_FRAMES      = 6;  // 0.10s active step
    static const int HOLD_EVAL_FRAMES = 16; // 0.27s total horizon
    static const float SAFETY_MARGIN  = 1.8f; // Extra safety margin in pixels

    // Select the highest-utility safe Collectible (Wanted Red/Green Ventora or Item)
    bool  hasBestCol       = false;
    float bestColX         = px;
    float bestColY         = py;
    float bestColUtility   = 0.0f;
    bool  bestColIsVentora = false;

    for (int i = 0; i < g_NumCollectibles; ++i) {
        const CollectibleTarget& ct = g_Collectibles[i];
        float cx6 = ClampF(ct.x + ct.vx * 6.0f, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
        float cy6 = ClampF(ct.y + ct.vy * 6.0f, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);
        float dx  = cx6 - px;
        float dy  = cy6 - py;
        float dist = sqrtf(dx * dx + dy * dy);

        // If a Ventora-carrying enemy or Summoned UFO is on screen, do NOT get distracted
        // by ordinary small Power/Point items far away — kill the Ventora carrier first!
        if (isPriorityTarget && !ct.isVentora && ct.value < 5000.0f && dist > 36.0f) {
            continue;
        }

        // Skip collectibles currently covered by bullets/lasers unless already within immediate reach
        float clrAtCol = ComputeMinClearanceAtFrame(cx6, cy6, px, py, 0.0f, 0.0f, 6, pRadius, pBoxHalfW, pBoxHalfH, SAFETY_MARGIN);
        if (clrAtCol < 2.0f && dist > 24.0f) {
            continue;
        }

        // Skip regular items that are sitting right on top of an unwanted Ventora
        if (!ct.isVentora) {
            bool nearBadVentora = false;
            for (int j = 0; j < g_NumAvoidVentoras; ++j) {
                float bvx = g_AvoidVentoras[j].x + g_AvoidVentoras[j].vx * 6.0f;
                float bvy = g_AvoidVentoras[j].y + g_AvoidVentoras[j].vy * 6.0f;
                if ((cx6 - bvx) * (cx6 - bvx) + (cy6 - bvy) * (cy6 - bvy) < 28.0f * 28.0f) {
                    nearBadVentora = true;
                    break;
                }
            }
            if (nearBadVentora) continue;
        }

        float utility = ct.value / (dist + 35.0f);
        if (utility > bestColUtility) {
            bestColUtility   = utility;
            bestColX         = cx6;
            bestColY         = cy6;
            bestColIsVentora = ct.isVentora;
            hasBestCol       = true;
        }
    }

    struct CandidateDebugInfo {
        float hitPen;
        float proxPen;
        float futPen;
        float laserPen;
        float alignScore;
        float colScore;
        float totalScore;
    };
    CandidateDebugInfo debugCands[18] = { 0 };

    float bestScore              = -1e18f;
    int   bestDirIdx             = 0;
    bool  bestIsSlow             = false;
    int   numEscapableCandidates = 0; // Candidates that can reach safety during frames 1..6

    static const int STEP_FRAMES    = 3;  // Phase A: 0.05s immediate step (matches js/game.js T_STEP=0.045s)
    static const int HORIZON_FRAMES = 11; // Phase B: 0.18s lookahead horizon (matches js/game.js T_HORIZON=0.18s)

    int numSpeedModes = focusAllowed ? 2 : 1;
    for (int sMode = 0; sMode < numSpeedModes; ++sMode) {
        bool isSlow = (sMode == 1);
        for (int dIdx = 0; dIdx < 9; ++dIdx) {
            const DirEntry& dir = g_Dirs[dIdx];
            float stepSpd = dir.isDiag ? (isSlow ? slowDiag : normDiag) : (isSlow ? slowOrtho : normOrtho);
            float vx = (float)dir.dx * stepSpd;
            float vy = (float)dir.dy * stepSpd;

            float unclampedStepX = px + vx * (float)STEP_FRAMES;
            float unclampedStepY = py + vy * (float)STEP_FRAMES;
            float pos3X = ClampF(unclampedStepX, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
            float pos3Y = ClampF(unclampedStepY, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);
            float endX  = ClampF(px + vx * 6.0f, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
            float endY  = ClampF(py + vy * 6.0f, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);

            int   firstHitFrame     = 999; // 999 = no collision in Phase A
            bool  candHitAll6Frames = true; // False if candidate has any safe frame
            float minClearanceA     = 1e6f;

            float hitPenaltyA       = 0.0f;
            float proxPenaltyA      = 0.0f;
            float futurePenaltyHold = 0.0f;
            float futurePenaltyCont = 0.0f;

            // Penalty for pushing into the screen boundary (matches js/game.js lines 1820-1825)
            if (unclampedStepX < PLAYFIELD_MIN_X || unclampedStepX > PLAYFIELD_MAX_X) {
                hitPenaltyA += 3500.0f;
            }
            if (unclampedStepY < PLAYFIELD_MIN_Y || unclampedStepY > PLAYFIELD_MAX_Y) {
                hitPenaltyA += 3500.0f;
            }

            // ----------------------------------------------------------------
            // Phase A (frames 1..3): Immediate step continuous sweep & proximity
            // ----------------------------------------------------------------
            char candCheckmateHazard[128] = { 0 };
            float simX = px;
            float simY = py;
            for (int f = 1; f <= STEP_FRAMES; ++f) {
                simX = ClampF(simX + vx, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
                simY = ClampF(simY + vy, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);

                // 1) True engine hitbox check for Auto-Bomb checkmate detection
                // If this frame is NOT colliding, candidate can escape!
                char hitDesc[128] = { 0 };
                bool isHit = IsStrictEngineHitAtFrame(simX, simY, f, pRadius, pBoxHalfW, pBoxHalfH, hitDesc, sizeof(hitDesc));
                if (!isHit) {
                    candHitAll6Frames = false;
                } else if (candCheckmateHazard[0] == 0) {
                    strncpy_s(candCheckmateHazard, sizeof(candCheckmateHazard), hitDesc, _TRUNCATE);
                }

                // 2) Buffered hitbox (margin = SAFETY_MARGIN) for Phase A collision & clearance
                float clr = ComputeMinClearanceAtFrame(simX, simY, px, py, vx, vy, f, pRadius, pBoxHalfW, pBoxHalfH, SAFETY_MARGIN);
                if (clr < minClearanceA) {
                    minClearanceA = clr;
                }
                if (clr <= 0.0f) {
                    if (firstHitFrame == 999) firstHitFrame = f;
                    hitPenaltyA += 600000.0f + (float)(STEP_FRAMES + 1 - f) * 350000.0f + (-clr) * 50000.0f;
                }
            }

            // Local proximity penalty at end of Phase A (pos3X, pos3Y)
            // Focus ONLY on immediate true threats (clearance < 10px). Safe micro-gaps (>=10px) have ZERO penalty!
            float rawCrowdPenalty = 0.0f;
            for (int i = 0; i < g_NumCircles; ++i) {
                const CircleHazard& ch = g_Circles[i];
                float bx3 = ch.x + ch.vx * (float)STEP_FRAMES;
                float by3 = ch.y + ch.vy * (float)STEP_FRAMES;
                float dx3 = pos3X - bx3;
                float dy3 = pos3Y - by3;
                float safeR = pRadius + ch.radius + SAFETY_MARGIN;
                float clA = sqrtf(dx3 * dx3 + dy3 * dy3) - safeR;
                if (clA > 0.0f && clA < 10.0f) {
                    float d = 10.0f - clA;
                    rawCrowdPenalty += d * d * 1.2f;
                }
            }
            // Soft-cap crowd penalty at 120.0f so it never completely suffocates boss alignment
            proxPenaltyA += ClampF(rawCrowdPenalty, 0.0f, 120.0f);

            // Closest-bullet clearance penalty (only when closer than 10px; zero bonus beyond 10px!)
            if (minClearanceA < 10.0f && minClearanceA > 0.0f) {
                proxPenaltyA += (10.0f - minClearanceA) * 5.0f;
            }

            // ----------------------------------------------------------------
            // Phase B (frames 4..11): Evaluate BOTH "Hold (stop at pos3)" AND
            // "Continue (keep moving in dir)" and take the safer future penalty!
            // This allows cutting through gaps under falling bullets without fleeing to the edge!
            // ----------------------------------------------------------------
            float contX = pos3X;
            float contY = pos3Y;
            for (int f = STEP_FRAMES + 1; f <= HORIZON_FRAMES; ++f) {
                contX = ClampF(contX + vx, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
                contY = ClampF(contY + vy, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);

                // Check if candidate escapes or stays clear in frames 4..6
                if (f <= 6) {
                    bool hitHold = IsStrictEngineHitAtFrame(pos3X, pos3Y, f, pRadius, pBoxHalfW, pBoxHalfH);
                    bool hitCont = IsStrictEngineHitAtFrame(contX, contY, f, pRadius, pBoxHalfW, pBoxHalfH);
                    if (!hitHold || !hitCont) {
                        candHitAll6Frames = false;
                    }
                }

                float u = (float)(HORIZON_FRAMES + 2 - f) / (float)(HORIZON_FRAMES - STEP_FRAMES + 2);

                // Hold path at (pos3X, pos3Y): only penalize true imminent collisions (clearance < 7px)
                float clHold = ComputeMinClearanceAtFrame(pos3X, pos3Y, pos3X, pos3Y, 0.0f, 0.0f, f, pRadius, pBoxHalfW, pBoxHalfH, SAFETY_MARGIN);
                if (clHold <= 0.0f) {
                    futurePenaltyHold += (18000.0f + (-clHold) * 1800.0f) * u * u;
                } else if (clHold < 7.0f) {
                    float d = 7.0f - clHold;
                    futurePenaltyHold += d * d * 0.8f * u;
                }

                // Continue path at (contX, contY): only penalize true imminent collisions (clearance < 7px)
                float clCont = ComputeMinClearanceAtFrame(contX, contY, pos3X, pos3Y, vx, vy, f, pRadius, pBoxHalfW, pBoxHalfH, SAFETY_MARGIN);
                if (clCont <= 0.0f) {
                    futurePenaltyCont += (18000.0f + (-clCont) * 1800.0f) * u * u;
                } else if (clCont < 7.0f) {
                    float d = 7.0f - clCont;
                    futurePenaltyCont += d * d * 0.8f * u;
                }
            }

            if (!candHitAll6Frames) {
                numEscapableCandidates++;
            } else if (candCheckmateHazard[0] != 0) {
                strncpy_s(g_LastCheckmateHazard, sizeof(g_LastCheckmateHazard), candCheckmateHazard, _TRUNCATE);
            }

            float futurePenalty = (futurePenaltyHold < futurePenaltyCont) ? futurePenaltyHold : futurePenaltyCont;

            // ----------------------------------------------------------------
            // 2-Step Lookahead from frame 3 position (pos3X, pos3Y):
            // Check that we don't step into a complete dead-end trap (frames 4..9)
            // ----------------------------------------------------------------
            int step2SafeDirs = 0;
            static const int escDirs[5] = { 0, 1, 2, 3, 4 };
            for (int e = 0; e < 5; ++e) {
                const DirEntry& ed = g_Dirs[escDirs[e]];
                float evx = (float)ed.dx * normOrtho;
                float evy = (float)ed.dy * normOrtho;
                float ex = pos3X;
                float ey = pos3Y;
                bool escSafe = true;
                for (int f2 = 4; f2 <= 9; ++f2) {
                    ex = ClampF(ex + evx, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
                    ey = ClampF(ey + evy, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);
                    if (ComputeMinClearanceAtFrame(ex, ey, pos3X, pos3Y, evx, evy, f2, pRadius, pBoxHalfW, pBoxHalfH, 0.8f) <= 0.0f) {
                        escSafe = false;
                        break;
                    }
                }
                if (escSafe) step2SafeDirs++;
            }
            if (step2SafeDirs == 0) {
                futurePenalty += 250000.0f;
            }

            // ----------------------------------------------------------------
            // Score Calculation (matches js/game.js architecture!)
            // ----------------------------------------------------------------
            float score = -hitPenaltyA - proxPenaltyA - futurePenalty;
            float minClearance = minClearanceA;

            float scorePreLaser = score;
            // D. Warning Line Lasers & Active Lasers Evacuation Gradient
            // Distinction:
            // 1) Direct Line of Fire (dist <= beamHalfW): lethal path! Penalty MUST overpower Boss Alignment
            //    (-1500 to -20000pt) so the player immediately side-steps out of the upcoming/incoming laser.
            // 2) Flank Buffer (beamHalfW < dist < corrHalfW): candidate is already physically OUTSIDE the beam!
            //    Soft proximity penalty (-30 to -150pt) so the AI grazes safely without fleeing to the wall.
            for (int i = 0; i < g_NumLasers; ++i) {
                const LaserHazard& lh = g_Lasers[i];
                float ang3  = lh.angle + lh.angVel * 3.0f;
                float cosA3 = cosf(ang3);
                float sinA3 = sinf(ang3);
                float sx3   = lh.ox + lh.vx * 3.0f;
                float sy3   = lh.oy + lh.vy * 3.0f;

                if (lh.type == 2) {
                    // WARNING LINE LASER (予告線状態 / 雲山の拳予告影):
                    float beamHalfW = lh.warnHalfW + pBoxHalfW;
                    float warnBuf   = (lh.remWarnFrames <= 10) ? 14.0f : ((lh.remWarnFrames <= 25) ? 10.0f : 8.0f);
                    float corrHalfW = beamHalfW + warnBuf;
                    float dist3     = DistPointToLaserSegment(pos3X, pos3Y, sx3, sy3, cosA3, sinA3, lh.maxLength);

                    if (dist3 < corrHalfW) {
                        if (dist3 <= beamHalfW) {
                            // DIRECTLY IN UPCOMING BEAM PATH: Evacuate immediately!
                            float beamDepth = beamHalfW - dist3;
                            if (lh.remWarnFrames <= 10) {
                                // Imminent firing (<0.17s): emergency evacuation
                                score -= 15000.0f + beamDepth * 500.0f;
                            } else if (lh.remWarnFrames <= 25) {
                                // Approaching firing (<0.42s): strong evacuation
                                score -= 3500.0f + beamDepth * 150.0f;
                            } else {
                                // Early warning: steady side-step (overpowers Boss Alignment +500pt)
                                score -= 1500.0f + beamDepth * 50.0f;
                            }
                        } else {
                            // OUTSIDE BEAM (Flank Buffer): already physically safe, gentle clearance nudge
                            float flankDist = dist3 - beamHalfW;
                            float flankDepth = warnBuf - flankDist;
                            float u = (lh.remWarnFrames <= 10) ? 2.5f : 1.0f;
                            float flankPen = flankDepth * flankDepth * 1.5f * u;
                            score -= ClampF(flankPen, 0.0f, 150.0f);
                        }
                    }
                } else {
                    // ACTIVE LETHAL LASER (本照射中レーザー / 雲山の巨大拳 / アンカー鎖):
                    // Physical collision (dist <= hw + pBoxHalfW) is ALREADY checked in
                    // ComputeMinClearanceAtFrame with -600,000pt (hitPenaltyA).
                    float beamHalfW = lh.halfWidth + pBoxHalfW;
                    float corrHalfW = beamHalfW + 10.0f;
                    float segLen = (lh.type == 0) ? (lh.length * 0.8f) : lh.length;
                    if (lh.type == 0) {
                        sx3 += cosA3 * (lh.length * 0.1f);
                        sy3 += sinA3 * (lh.length * 0.1f);
                    }
                    float dist3 = DistPointToLaserSegment(pos3X, pos3Y, sx3, sy3, cosA3, sinA3, segLen);
                    if (dist3 < corrHalfW) {
                        if (dist3 <= beamHalfW) {
                            // Directly inside active beam (ComputeMinClearanceAtFrame will also hit -600k)
                            score -= 600000.0f;
                        } else {
                            // Outside beam (Flank Buffer): soft proximity repulsion
                            float flankDist  = dist3 - beamHalfW;
                            float flankDepth = 10.0f - flankDist;
                            float flankPen   = flankDepth * flankDepth * 2.0f;
                            score -= ClampF(flankPen, 0.0f, 150.0f);
                        }
                    }

                    // For LaserLineInf (射出型レーザー): forward upcoming path
                    if (lh.type == 0) {
                        float headX = sx3 + cosA3 * segLen;
                        float headY = sy3 + sinA3 * segLen;
                        float aheadLen = lh.speed * 18.0f;
                        float fwdBeamHalfW = lh.halfWidth + pBoxHalfW;
                        float fwdCorrHalfW = fwdBeamHalfW + 8.0f;
                        float fwdDist = DistPointToLaserSegment(pos3X, pos3Y, headX, headY, cosA3, sinA3, aheadLen);
                        if (fwdDist < fwdCorrHalfW) {
                            if (fwdDist <= fwdBeamHalfW) {
                                // Directly in the upcoming trajectory: must side-step out of line of fire!
                                score -= 3000.0f;
                            } else {
                                // Flank of upcoming corridor: gentle nudge
                                float fwdFlank = fwdDist - fwdBeamHalfW;
                                float fwdDepth = 8.0f - fwdFlank;
                                float fwdPen   = fwdDepth * fwdDepth * 1.5f;
                                score -= ClampF(fwdPen, 0.0f, 100.0f);
                            }
                        }
                    }
                }
            }
            float laserScore = score - scorePreLaser;

            // E1. Avoid Unwanted Ventoras (Wrong Color / Blue) when safe from bullets
            if (firstHitFrame == 999 && futurePenalty < 15000.0f) {
                for (int i = 0; i < g_NumAvoidVentoras; ++i) {
                    const AvoidVentora& av = g_AvoidVentoras[i];
                    float vx3 = av.x + av.vx * 3.0f;
                    float vy3 = av.y + av.vy * 3.0f;
                    float vx6 = av.x + av.vx * 6.0f;
                    float vy6 = av.y + av.vy * 6.0f;
                    float d3 = sqrtf((pos3X - vx3) * (pos3X - vx3) + (pos3Y - vy3) * (pos3Y - vy3));
                    float d6 = sqrtf((endX - vx6) * (endX - vx6) + (endY - vy6) * (endY - vy6));
                    float minD = (d3 < d6) ? d3 : d6;

                    if (minD < 22.0f) {
                        score -= av.penalty + (22.0f - minD) * 2000.0f;
                    } else if (minD < 36.0f) {
                        float pen = 36.0f - minD;
                        score -= pen * pen * 12.0f;
                    }
                }
            }

            // E2. Active Ventora (Red/Green) & Item Collection when trajectory is safe
            float step1X = ClampF(px + vx, PLAYFIELD_MIN_X, PLAYFIELD_MAX_X);
            float step1Y = ClampF(py + vy, PLAYFIELD_MIN_Y, PLAYFIELD_MAX_Y);
            bool isSafePath = (firstHitFrame == 999 && futurePenalty < 8000.0f && minClearance > 6.0f && step2SafeDirs >= 2);
            bool activelyPursuingCol = (hasBestCol && isSafePath);

            float scorePreCol = score;
            if (isSafePath) {
                for (int i = 0; i < g_NumCollectibles; ++i) {
                    const CollectibleTarget& ct = g_Collectibles[i];
                    float cx3 = ct.x + ct.vx * 3.0f;
                    float cy3 = ct.y + ct.vy * 3.0f;
                    float d3  = sqrtf((pos3X - cx3) * (pos3X - cx3) + (pos3Y - cy3) * (pos3Y - cy3));
                    float collectR = ct.isVentora ? 18.0f : 26.0f;
                    if (d3 < collectR) {
                        score += ct.value * 0.04f * (1.0f - d3 / collectR);
                    }
                }

                if (hasBestCol) {
                    float curDist2D = sqrtf((px - bestColX) * (px - bestColX) + (py - bestColY) * (py - bestColY));
                    float nxtDist1  = sqrtf((step1X - bestColX) * (step1X - bestColX) + (step1Y - bestColY) * (step1Y - bestColY));
                    float prog1     = curDist2D - nxtDist1;

                    float maxStep   = (normOrtho > 0.5f) ? normOrtho : 4.0f;
                    float pursueWeight = bestColIsVentora ? 2.0f : 1.1f;
                    if (minClearance < 14.0f) {
                        pursueWeight *= 0.45f;
                    }
                    score += (prog1 / maxStep) * 140.0f * pursueWeight;

                    if (!isSlow && curDist2D > 18.0f && minClearance > 15.0f) {
                        score += 22.0f;
                    }
                }
            }
            float colScore = score - scorePreCol;

            // E3. Boss / Enemy / UFO / Ventora-Carrier X-Alignment ("敵の真下にじりじり寄っていく")
            //     Matches js/game.js lines 2150-2170!
            if (shouldAvoidUfo && isSafePath) {
                // Avoid standing directly under a non-full UFO while other enemies or items exist,
                // so our continuous auto-shot doesn't prematurely destroy the UFO before its gauge fills!
                float dUfoX = fabsf(step1X - avoidUfoX);
                if (dUfoX < 30.0f && (!hasTarget || fabsf(targetX - avoidUfoX) > 26.0f)) {
                    score -= (30.0f - dUfoX) * 2.5f;
                }
            }

            float scorePreAlign = score;
            if (hasTarget) {
                float curDistX  = fabsf(px - targetX);
                float nextDistX = fabsf(step1X - targetX);
                float progressX = curDistX - nextDistX;
                float maxStep   = (normOrtho > 0.5f) ? normOrtho : 4.0f;

                float alignScale = isPriorityTarget ? 2.0f : 1.0f;
                if (activelyPursuingCol && bestColIsVentora) {
                    alignScale *= 0.35f;
                }
                if (minClearance < 4.0f) {
                    alignScale *= 0.4f;
                }

                // Strong positional penalty for straying away from boss X axis!
                // If the player flees to the screen edge (e.g. 100px away), impose a massive
                // distance penalty so that fleeing to the edge is NEVER preferred over returning to the boss!
                if (nextDistX > 14.0f) {
                    float strayDist = nextDistX - 14.0f;
                    score -= strayDist * 8.5f * alignScale;
                }

                // DEAD-ZONE: Player's shot width is ~30px (+-15px). If within 14px of boss X axis,
                // player's upward shots hit 100% dead-center! FIRMLY PREVENT OSCILLATION / CHATTERING!
                if (curDistX <= 14.0f) {
                    if (dir.dx == 0) {
                        // Strongly reward staying still horizontally — hold ground dead-center!
                        score += 220.0f * alignScale;
                    } else {
                        // Penalize horizontal jittering/twitching when already locked on
                        score -= 70.0f * alignScale;
                    }
                } else {
                    // Outside sweet spot: actively close the distance toward the boss
                    score += (progressX / maxStep) * 160.0f * alignScale;
                    if (progressX > 0.08f) {
                        score += 60.0f * alignScale;
                    } else if (progressX < -0.08f) {
                        score -= 60.0f * alignScale;
                    }
                    if (isPriorityTarget && !isSlow && isSafePath && curDistX > 20.0f && progressX > 0.0f) {
                        score += 50.0f; // Fast-dash toward boss under safe skies
                    }
                }
            }
            float alignScore = score - scorePreAlign;

            // F. Gentle Penalty for Upward Movement & Upper Screen Positioning
            //    Matches js/game.js lines 2172-2185!
            float homeY = 382.0f;
            if (activelyPursuingCol && bestColY < homeY) {
                homeY = ClampF(bestColY, 80.0f, 382.0f);
            }

            if (!(activelyPursuingCol && bestColY < py)) {
                if (dir.dy < 0) {
                    score -= 18.0f * (dir.isDiag ? 0.707f : 1.0f);
                }
            }

            float curDistHomeY  = fabsf(py - homeY);
            float nextDistHomeY = fabsf(step1Y - homeY);
            if (step1Y < homeY) {
                score += (curDistHomeY - nextDistHomeY) * 5.0f;
                if (step1Y < 260.0f && !activelyPursuingCol) {
                    score += (py - step1Y) * -8.0f;
                }
            } else if (step1Y > PLAYFIELD_MAX_Y - 22.0f && minClearance > 18.0f) {
                score += (curDistHomeY - nextDistHomeY) * 4.5f;
            }

            // G. Wall / Edge Avoidance Penalty (prevent hugging left/right screen edges)
            if (step1X < PLAYFIELD_MIN_X + 32.0f) {
                score -= (PLAYFIELD_MIN_X + 32.0f - step1X) * 2.2f;
            } else if (step1X > PLAYFIELD_MAX_X - 32.0f) {
                score -= (step1X - (PLAYFIELD_MAX_X - 32.0f)) * 2.2f;
            }

            // H. Precision Dodging (Slow) & Momentum Stability (matches js/game.js lines 2193-2207)
            if (minClearance < 14.0f) {
                if (isSlow) score += 20.0f; // Dense bullet grazing: lock to precision slow mode
            } else if (hasTarget && fabsf(px - targetX) > 14.0f && isSafePath) {
                if (!isSlow && dir.dx != 0) score += 20.0f; // Rapid horizontal catch-up to boss under safe skies
            }

            if (dIdx == g_LastSelectedDir) {
                score += 10.0f;
                if (isSlow == g_LastSelectedSlow) {
                    score += 5.0f;
                }
            }
            // If we were standing still horizontally, strongly prefer continuing to stand still (prevent twitching)
            if (g_Dirs[g_LastSelectedDir].dx == 0 && dir.dx == 0) {
                score += 18.0f;
            }

            int candIdx = dIdx + (isSlow ? 9 : 0);
            debugCands[candIdx].hitPen     = hitPenaltyA;
            debugCands[candIdx].proxPen    = proxPenaltyA;
            debugCands[candIdx].futPen     = futurePenalty;
            debugCands[candIdx].laserPen   = -laserScore;
            debugCands[candIdx].colScore   = colScore;
            debugCands[candIdx].alignScore = alignScore;
            debugCands[candIdx].totalScore = score;

            if (score > bestScore) {
                bestScore  = score;
                bestDirIdx = dIdx;
                bestIsSlow = isSlow;
            }
        }
    }

    g_LastSelectedDir  = bestDirIdx;
    g_LastSelectedSlow = bestIsSlow;

    // Diagnostic Logger for "Flying Fantastica" investigation
    static int s_StrayLogTick = 0;
    if (hasTarget && isPriorityTarget && fabsf(px - targetX) > 20.0f) {
        if (++s_StrayLogTick >= 8) { // Log every ~8 frames (~7 times per sec)
            s_StrayLogTick = 0;
            LogMessage("[DIAG] Player=(%.1f, %.1f) BossTargetX=%.1f (curDistX=%.1f) BestDir=%s %s TotalScore=%.1f",
                px, py, targetX, fabsf(px - targetX),
                g_Dirs[bestDirIdx].name, bestIsSlow ? "SLOW" : "FAST", bestScore);

            int bestCand = bestDirIdx + (bestIsSlow ? 9 : 0);
            LogMessage("       Chosen:  Hit=-%.0f, Prox=-%.0f, Fut=-%.0f, Laser=-%.0f, Align=%.0f, Col=%.0f -> Total=%.0f",
                debugCands[bestCand].hitPen,
                debugCands[bestCand].proxPen,
                debugCands[bestCand].futPen,
                debugCands[bestCand].laserPen,
                debugCands[bestCand].alignScore,
                debugCands[bestCand].colScore,
                debugCands[bestCand].totalScore);

            // Return to boss direction
            int retDirIdx = (targetX > px) ? 4 : 3; // 4=Right, 3=Left
            int retSlowCand = retDirIdx + 9;
            int retFastCand = retDirIdx;
            LogMessage("       RetSlow(%s): Hit=-%.0f, Prox=-%.0f, Fut=-%.0f, Laser=-%.0f, Align=%.0f, Col=%.0f -> Total=%.0f",
                g_Dirs[retDirIdx].name,
                debugCands[retSlowCand].hitPen,
                debugCands[retSlowCand].proxPen,
                debugCands[retSlowCand].futPen,
                debugCands[retSlowCand].laserPen,
                debugCands[retSlowCand].alignScore,
                debugCands[retSlowCand].colScore,
                debugCands[retSlowCand].totalScore);
            LogMessage("       RetFast(%s): Hit=-%.0f, Prox=-%.0f, Fut=-%.0f, Laser=-%.0f, Align=%.0f, Col=%.0f -> Total=%.0f",
                g_Dirs[retDirIdx].name,
                debugCands[retFastCand].hitPen,
                debugCands[retFastCand].proxPen,
                debugCands[retFastCand].futPen,
                debugCands[retFastCand].laserPen,
                debugCands[retFastCand].alignScore,
                debugCands[retFastCand].colScore,
                debugCands[retFastCand].totalScore);

            // Hold still (0: None)
            int stillSlow = 0 + 9;
            LogMessage("       Still(SLOW): Hit=-%.0f, Prox=-%.0f, Fut=-%.0f, Laser=-%.0f, Align=%.0f, Col=%.0f -> Total=%.0f",
                debugCands[stillSlow].hitPen,
                debugCands[stillSlow].proxPen,
                debugCands[stillSlow].futPen,
                debugCands[stillSlow].laserPen,
                debugCands[stillSlow].alignScore,
                debugCands[stillSlow].colScore,
                debugCands[stillSlow].totalScore);

            if (g_NumLasers > 0) {
                LogMessage("       Lasers count: %d", g_NumLasers);
                for (int li = 0; li < g_NumLasers && li < 6; ++li) {
                    const LaserHazard& lh = g_Lasers[li];
                    const char* srcName = (lh.source == 1) ? "UnzanPunch" :
                                          (lh.source == 2) ? "UnzanWarn" :
                                          (lh.source == 3) ? "MurasaAnchor" :
                                          (lh.source == 4) ? "LaserInfinite" :
                                          (lh.source == 5) ? "LaserLine" :
                                          (lh.source == 6) ? "LaserCurve" : "Unknown";
                    LogMessage("         #%d: src=%s type=%d ox=%.1f oy=%.1f vx=%.1f vy=%.1f ang=%.2f len=%.1f maxLen=%.1f hw=%.1f remWarn=%d",
                        li, srcName, lh.type, lh.ox, lh.oy, lh.vx, lh.vy, lh.angle, lh.length, lh.maxLength, lh.halfWidth, lh.remWarnFrames);
                }
            }
        }
    }

    // ------------------------------------------------------------------------
    // Auto-Bomb Checkmate Detection ("どの方向に移動しても、停止したとしても被弾が確定したならボム")
    // Trigger ONLY if ALL candidates across all directions are physically inescapable!
    // (If even 1 direction can dodge/escape to safety, DO NOT BOMB!)
    // ------------------------------------------------------------------------
    bool triggerAutoBomb = false;
    if (numEscapableCandidates == 0 && invincTimer <= 0 && !isBombActive && bombsAvailable > 0 && g_BombCooldownFrames <= 0) {
        triggerAutoBomb = true;
        g_BombCooldownFrames = 30;
        LogMessage("[AUTO-BOMB] Checkmate confirmed across ALL %d candidates (0 escape routes)! Player=(%.1f, %.1f), Bombs left: %d. Inescapable hazard: %s",
            numSpeedModes * 9, px, py, bombsAvailable, g_LastCheckmateHazard);
    }

    // ------------------------------------------------------------------------
    // Write AI Decision into Stage Input (0x004D49D0)
    // Always hold Auto-Shot (INPUT_SHOT), and preserve Bomb/Pause bits
    // ------------------------------------------------------------------------
    uint32_t stageInput = *(uint32_t*)ADDR_STAGE_INPUT;
    stageInput &= ~(INPUT_DIR_MASK | INPUT_FOCUS | INPUT_FOCUS_SHOT);
    stageInput |= g_Dirs[bestDirIdx].bits;
    stageInput |= INPUT_SHOT; // Always auto-fire shots during active stage play

    if (bestIsSlow && focusAllowed) {
        stageInput |= INPUT_FOCUS | INPUT_FOCUS_SHOT;
    }

    if (triggerAutoBomb) {
        *(uint32_t*)ADDR_PREV_STAGE_INPUT &= ~INPUT_BOMB;
        stageInput |= INPUT_BOMB;
    }

    *(uint32_t*)ADDR_STAGE_INPUT = stageInput;
}

// ============================================================================
// 7. Hook Wrapper & Safe SEH Guard
// ============================================================================
static void SafeExecuteAutoDodge() {
    __try {
        ExecuteAutoDodgeFrame();
    } __except (EXCEPTION_EXECUTE_HANDLER) {
        // Ignore any transient pointer exception during stage load/unload
    }
}

typedef void(__fastcall* PFN_OrigInputUpdate)(void* ecx);
static PFN_OrigInputUpdate g_OrigInputUpdate = (PFN_OrigInputUpdate)ADDR_ORIG_INPUT_FUNC;

static void __fastcall Hook_StageInputUpdate(void* inputCtx) {
    SafeExecuteAutoDodge();
    g_OrigInputUpdate(inputCtx);
}

static bool g_HookInstalled = false;

static void InstallStageInputHook() {
    if (g_HookInstalled) return;

    __try {
        uint8_t* callSite = (uint8_t*)ADDR_HOOK_CALL_SITE;
        // Verify that .text is decrypted and matches `E8 06 3E FD FF` (call 0x0040F690)
        if (callSite[0] == 0xE8) {
            int32_t relOrig = *(int32_t*)(callSite + 1);
            uintptr_t target = (ADDR_HOOK_CALL_SITE + 5) + (intptr_t)relOrig;
            if (target == ADDR_ORIG_INPUT_FUNC) {
                DWORD oldProtect = 0;
                if (VirtualProtect(callSite, 5, PAGE_EXECUTE_READWRITE, &oldProtect)) {
                    int32_t newRel = (int32_t)((uintptr_t)&Hook_StageInputUpdate - (ADDR_HOOK_CALL_SITE + 5));
                    *(int32_t*)(callSite + 1) = newRel;
                    FlushInstructionCache(GetCurrentProcess(), callSite, 5);
                    VirtualProtect(callSite, 5, oldProtect, &oldProtect);
                    g_HookInstalled = true;
                    LogMessage("[HOOK] Installed StageInputUpdate hook at 0x%08X", ADDR_HOOK_CALL_SITE);
                }
            }
        }
    } __except (EXCEPTION_EXECUTE_HANDLER) {
    }
}

// ============================================================================
// 8. In-Memory SteamStub v3.1 Unpacker (Pure C++, Loader-Lock Safe)
//    When `touhouseirensenaitousai\th12.exe` is launched directly outside Steam,
//    SteamStub (`0x004D9310`) normally aborts and tells Steam to launch the
//    vanilla `th12\th12.exe` instead.
//    Because `d3d9.dll` is in `th12.exe`'s static import table, `DllMain` runs
//    BEFORE `0x004D9310`. We decrypt `.text` (`0x00401000..0x00497BFF`) in
//    memory using the header at `0x004D9220` and redirect `0x004D9310` directly
//    to Original Entry Point (`0x0046E81D`) so `touhouseirensenaitousai\th12.exe`
//    runs standalone without redirecting to `th12\th12.exe`!
// ============================================================================
struct Aes256Ctx {
    uint8_t roundKey[240];
    uint8_t sbox[256];
    uint8_t invSbox[256];
};

static uint8_t GfMul(uint8_t a, uint8_t b) {
    uint8_t p = 0;
    for (int i = 0; i < 8; ++i) {
        if (b & 1) p ^= a;
        uint8_t hi = (uint8_t)(a & 0x80);
        a <<= 1;
        if (hi) a ^= 0x1B;
        b >>= 1;
    }
    return p;
}

static void Aes256Init(Aes256Ctx* ctx, const uint8_t* key32) {
    static const uint8_t kSbox[256] = {
        0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
        0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
        0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
        0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
        0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
        0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
        0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
        0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
        0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
        0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
        0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
        0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
        0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
        0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
        0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
        0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
    };
    for (int i = 0; i < 256; ++i) {
        ctx->sbox[i] = kSbox[i];
        ctx->invSbox[kSbox[i]] = (uint8_t)i;
    }
    for (int i = 0; i < 32; ++i) {
        ctx->roundKey[i] = key32[i];
    }
    uint8_t rcon = 0x01;
    uint8_t temp[4];
    for (int i = 8; i < 60; ++i) {
        for (int j = 0; j < 4; ++j) temp[j] = ctx->roundKey[(i - 1) * 4 + j];
        if (i % 8 == 0) {
            uint8_t t = temp[0];
            temp[0] = ctx->sbox[temp[1]] ^ rcon;
            temp[1] = ctx->sbox[temp[2]];
            temp[2] = ctx->sbox[temp[3]];
            temp[3] = ctx->sbox[t];
            rcon = GfMul(rcon, 0x02);
        } else if (i % 8 == 4) {
            for (int j = 0; j < 4; ++j) temp[j] = ctx->sbox[temp[j]];
        }
        for (int j = 0; j < 4; ++j) {
            ctx->roundKey[i * 4 + j] = ctx->roundKey[(i - 8) * 4 + j] ^ temp[j];
        }
    }
}

static void Aes256DecryptBlock(const Aes256Ctx* ctx, const uint8_t in[16], uint8_t out[16]) {
    uint8_t s[16];
    for (int i = 0; i < 16; ++i) s[i] = in[i] ^ ctx->roundKey[14 * 16 + i];

    for (int r = 13; r >= 1; --r) {
        // InvShiftRows
        uint8_t t;
        t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
        t = s[2];  s[2] = s[10]; s[10] = t;
        t = s[6];  s[6] = s[14]; s[14] = t;
        t = s[3];  s[3] = s[7];  s[7] = s[11]; s[11] = s[15]; s[15] = t;

        // InvSubBytes + AddRoundKey
        for (int i = 0; i < 16; ++i) {
            s[i] = ctx->invSbox[s[i]] ^ ctx->roundKey[r * 16 + i];
        }

        // InvMixColumns
        for (int c = 0; c < 4; ++c) {
            uint8_t a0 = s[c * 4 + 0];
            uint8_t a1 = s[c * 4 + 1];
            uint8_t a2 = s[c * 4 + 2];
            uint8_t a3 = s[c * 4 + 3];
            s[c * 4 + 0] = GfMul(a0, 0x0e) ^ GfMul(a1, 0x0b) ^ GfMul(a2, 0x0d) ^ GfMul(a3, 0x09);
            s[c * 4 + 1] = GfMul(a0, 0x09) ^ GfMul(a1, 0x0e) ^ GfMul(a2, 0x0b) ^ GfMul(a3, 0x0d);
            s[c * 4 + 2] = GfMul(a0, 0x0d) ^ GfMul(a1, 0x09) ^ GfMul(a2, 0x0e) ^ GfMul(a3, 0x0b);
            s[c * 4 + 3] = GfMul(a0, 0x0b) ^ GfMul(a1, 0x0d) ^ GfMul(a2, 0x09) ^ GfMul(a3, 0x0e);
        }
    }

    // Final round (InvShiftRows + InvSubBytes + AddRoundKey 0)
    uint8_t t;
    t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
    t = s[2];  s[2] = s[10]; s[10] = t;
    t = s[6];  s[6] = s[14]; s[14] = t;
    t = s[3];  s[3] = s[7];  s[7] = s[11]; s[11] = s[15]; s[15] = t;

    for (int i = 0; i < 16; ++i) {
        out[i] = ctx->invSbox[s[i]] ^ ctx->roundKey[i];
    }
}

static void UnpackSteamStubAndBypassRelaunch() {
    __try {
        // Check if .text is already decrypted
        uint8_t* callSite = (uint8_t*)ADDR_HOOK_CALL_SITE;
        if (callSite[0] == 0xE8) {
            InstallStageInputHook();
            return;
        }

        // Verify SteamStub v3.1 header at 0x004D9220
        const uint32_t* encHdr = (const uint32_t*)0x004D9220;
        if ((encHdr[0] ^ encHdr[1]) != 0xC0DEC0DFu) {
            return;
        }

        uint32_t hdr[60];
        uint32_t xk = encHdr[0];
        for (int i = 0; i < 60; ++i) {
            uint32_t v = encHdr[i];
            hdr[i] = v ^ xk;
            xk = v;
        }

        const uint8_t* aesKey = (const uint8_t*)&hdr[0x58 / 4];
        const uint8_t* encIv  = (const uint8_t*)&hdr[0x78 / 4];
        const uint8_t* blk0   = (const uint8_t*)&hdr[0x88 / 4];

        Aes256Ctx* ctx = (Aes256Ctx*)VirtualAlloc(NULL, sizeof(Aes256Ctx), MEM_COMMIT | MEM_RESERVE, PAGE_READWRITE);
        uint8_t* plainText = (uint8_t*)VirtualAlloc(NULL, 0x96C00, MEM_COMMIT | MEM_RESERVE, PAGE_READWRITE);
        if (!ctx || !plainText) {
            if (ctx) VirtualFree(ctx, 0, MEM_RELEASE);
            if (plainText) VirtualFree(plainText, 0, MEM_RELEASE);
            return;
        }

        Aes256Init(ctx, aesKey);

        // 1) Decrypt IV from hdr[+0x78]
        uint8_t iv0[16];
        Aes256DecryptBlock(ctx, encIv, iv0);

        // 2) Decrypt first 16 bytes of .text from hdr[+0x88] with CBC IV = iv0
        Aes256DecryptBlock(ctx, blk0, plainText);
        for (int j = 0; j < 16; ++j) plainText[j] ^= iv0[j];

        // 3) Decrypt remaining 0x96BF0 bytes of .text from 0x00401000..0x00497BEF
        const uint8_t* prevCipher = blk0;
        const uint8_t* srcText    = (const uint8_t*)0x00401000;
        for (size_t off = 0; off < 0x96BF0; off += 16) {
            uint8_t* dst = plainText + 16 + off;
            const uint8_t* curCipher = srcText + off;
            Aes256DecryptBlock(ctx, curCipher, dst);
            for (int j = 0; j < 16; ++j) dst[j] ^= prevCipher[j];
            prevCipher = curCipher;
        }

        // Verify decrypted .text matches OEP (0x0046E81D) and Hook Call Site (0x0043B885)
        if (plainText[0x6D81D] == 0xE8 && plainText[0x3A885] == 0xE8) {
            DWORD oldTextProt = 0;
            if (VirtualProtect((void*)0x00401000, 0x96C00, PAGE_EXECUTE_READWRITE, &oldTextProt)) {
                for (size_t i = 0; i < 0x96C00; ++i) {
                    ((uint8_t*)0x00401000)[i] = plainText[i];
                }
                FlushInstructionCache(GetCurrentProcess(), (void*)0x00401000, 0x96C00);
                VirtualProtect((void*)0x00401000, 0x96C00, oldTextProt, &oldTextProt);
            }

            // Install stage input hook now that .text is decrypted!
            InstallStageInputHook();

            // Redirect SteamStub EntryPoint (0x004D9310) directly to Original Entry Point (0x0046E81D)
            // so SteamStub NEVER terminates this process or redirects to vanilla `th12\th12.exe`!
            uint8_t* stubEp = (uint8_t*)0x004D9310;
            DWORD oldEpProt = 0;
            if (VirtualProtect(stubEp, 5, PAGE_EXECUTE_READWRITE, &oldEpProt)) {
                stubEp[0] = 0xE9; // jmp rel32
                *(int32_t*)(stubEp + 1) = (int32_t)(0x0046E81D - (0x004D9310 + 5));
                FlushInstructionCache(GetCurrentProcess(), stubEp, 5);
                VirtualProtect(stubEp, 5, oldEpProt, &oldEpProt);
            }
        }

        VirtualFree(plainText, 0, MEM_RELEASE);
        VirtualFree(ctx, 0, MEM_RELEASE);
    } __except (EXCEPTION_EXECUTE_HANDLER) {
    }
}

// ============================================================================
// 9. d3d9.dll Proxy Exports
// ============================================================================
static HMODULE g_RealD3D9 = NULL;

static void LoadRealD3D9() {
    if (g_RealD3D9) return;
    char sysDir[MAX_PATH] = { 0 };
    GetSystemDirectoryA(sysDir, MAX_PATH);
    lstrcatA(sysDir, "\\d3d9.dll");
    g_RealD3D9 = LoadLibraryA(sysDir);
}

extern "C" void* WINAPI Direct3DCreate9(UINT SDKVersion) {
    LoadRealD3D9();
    InstallStageInputHook();

    if (!g_RealD3D9) return NULL;
    typedef void* (WINAPI* PFN_Direct3DCreate9)(UINT);
    PFN_Direct3DCreate9 fn = (PFN_Direct3DCreate9)GetProcAddress(g_RealD3D9, "Direct3DCreate9");
    return fn ? fn(SDKVersion) : NULL;
}

extern "C" HRESULT WINAPI Direct3DCreate9Ex(UINT SDKVersion, void** ppD3D) {
    LoadRealD3D9();
    InstallStageInputHook();

    if (!g_RealD3D9) return E_FAIL;
    typedef HRESULT(WINAPI* PFN_Direct3DCreate9Ex)(UINT, void**);
    PFN_Direct3DCreate9Ex fn = (PFN_Direct3DCreate9Ex)GetProcAddress(g_RealD3D9, "Direct3DCreate9Ex");
    return fn ? fn(SDKVersion, ppD3D) : E_FAIL;
}

BOOL APIENTRY DllMain(HMODULE hModule, DWORD ul_reason_for_call, LPVOID lpReserved) {
    if (ul_reason_for_call == DLL_PROCESS_ATTACH) {
        DisableThreadLibraryCalls(hModule);
        LogMessage("=== Touhou 12 AI Proxy DLL Attached ===");
        UnpackSteamStubAndBypassRelaunch();
    }
    return TRUE;
}
