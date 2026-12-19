// ============================================================================
// Touhou 12: Undefined Fantastic Object (v1.00b)
// Reimu A: 30x3 (90) Horizontal Options + Super Buff Proxy DLL (d3d9.dll)
// ============================================================================

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <stdarg.h>
#include <string.h>
#include <math.h>

// ============================================================================
// 1. Logging & Crash Diagnostics
// ============================================================================
static void LogMsg(const char* fmt, ...) {
    static char s_LogPath[MAX_PATH] = { 0 };
    if (s_LogPath[0] == 0) {
        GetModuleFileNameA(NULL, s_LogPath, sizeof(s_LogPath));
        char* slash = strrchr(s_LogPath, '\\');
        if (slash) *(slash + 1) = 0;
        strcat_s(s_LogPath, sizeof(s_LogPath), "th12_reimu30.log");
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
        fclose(fp);
    }
}

static HMODULE          g_SelfMod = nullptr;
static PVOID            g_VehHandle = nullptr;
static volatile LONG    g_CrashLogged = 0;
static volatile const char* g_LastPhase = "init";
static volatile uint32_t    g_LastPhaseArg = 0;

static void FormatAddrModule(uintptr_t addr, char* outBuf, size_t outSize) {
    HMODULE mod = nullptr;
    if (addr >= 0x10000 && GetModuleHandleExA(
            GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS | GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
            (LPCSTR)addr, &mod) && mod) {
        char path[MAX_PATH] = { 0 };
        GetModuleFileNameA(mod, path, sizeof(path));
        const char* baseName = strrchr(path, '\\');
        baseName = baseName ? (baseName + 1) : path;
        snprintf(outBuf, outSize, "%s+0x%X (base=0x%08X)",
            baseName, (uint32_t)(addr - (uintptr_t)mod), (uint32_t)(uintptr_t)mod);
    } else {
        snprintf(outBuf, outSize, "<no-module>");
    }
}

static LONG CALLBACK VehHandler(PEXCEPTION_POINTERS ep) {
    if (ep && ep->ExceptionRecord) {
        DWORD code = ep->ExceptionRecord->ExceptionCode;
        // Ignore C++ throw / thread naming / breakpoint noise unless fatal access violation etc.
        if (code == EXCEPTION_ACCESS_VIOLATION ||
            code == EXCEPTION_INT_DIVIDE_BY_ZERO ||
            code == EXCEPTION_ILLEGAL_INSTRUCTION ||
            code == EXCEPTION_STACK_OVERFLOW) {
            if (InterlockedCompareExchange(&g_CrashLogged, 1, 0) == 0) {
                PEXCEPTION_RECORD er = ep->ExceptionRecord;
                PCONTEXT c = ep->ContextRecord;
                uintptr_t eip = c ? (uintptr_t)c->Eip : (uintptr_t)er->ExceptionAddress;
                ULONG_PTR op = (er->NumberParameters >= 1) ? er->ExceptionInformation[0] : 0;
                ULONG_PTR faultAddr = (er->NumberParameters >= 2) ? er->ExceptionInformation[1] : 0;
                char eipMod[256] = { 0 };
                FormatAddrModule(eip, eipMod, sizeof(eipMod));

                int pState = -1, pTimer = -1, pPower = -1, pStage = -1;
                uintptr_t pPtr = 0;
                __try {
                    pPtr = *(uintptr_t*)0x004B4514;
                    pPower = *(int32_t*)0x004B0C48;
                    pStage = *(int32_t*)0x004B0CB0;
                    if (pPtr) {
                        pState = *(int32_t*)(pPtr + 0xA28);
                        pTimer = *(int32_t*)(pPtr + 0xA34);
                    }
                } __except (EXCEPTION_EXECUTE_HANDLER) {}

                LogMsg("[CRASH] Code=0x%08X Op=%u FaultAddr=0x%08X EIP=0x%08X [%s] self=0x%08X",
                    code, (unsigned)op, (uint32_t)faultAddr, (uint32_t)eip, eipMod, (uint32_t)(uintptr_t)g_SelfMod);
                LogMsg("[CRASH] Phase=%s arg=0x%08X player=0x%08X state=%d timer=%d power=%d stage=%d",
                    g_LastPhase ? g_LastPhase : "?", g_LastPhaseArg, (uint32_t)pPtr, pState, pTimer, pPower, pStage);
                LogMsg("[CRASH] EAX=0x%08X EBX=0x%08X ECX=0x%08X EDX=0x%08X ESI=0x%08X EDI=0x%08X EBP=0x%08X ESP=0x%08X",
                    c ? c->Eax : 0, c ? c->Ebx : 0, c ? c->Ecx : 0, c ? c->Edx : 0,
                    c ? c->Esi : 0, c ? c->Edi : 0, c ? c->Ebp : 0, c ? c->Esp : 0);

                if (c && c->Esp) {
                    __try {
                        const uint32_t* sp = (const uint32_t*)(uintptr_t)c->Esp;
                        for (int i = 0; i < 20; ++i) {
                            uint32_t val = sp[i];
                            char m[256] = { 0 };
                            HMODULE hm = nullptr;
                            if (val >= 0x00400000 && GetModuleHandleExA(
                                    GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS | GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,
                                    (LPCSTR)(uintptr_t)val, &hm) && hm) {
                                FormatAddrModule(val, m, sizeof(m));
                                LogMsg("[STK+%02X] 0x%08X -> %s", i * 4, val, m);
                            } else {
                                LogMsg("[STK+%02X] 0x%08X", i * 4, val);
                            }
                        }
                    } __except (EXCEPTION_EXECUTE_HANDLER) {
                        LogMsg("[STK] <unreadable ESP>");
                    }
                }
            }
        }
    }
    return EXCEPTION_CONTINUE_SEARCH;
}

// ============================================================================
// 2. TH12 (v1.00b) Addresses & Structs
// ============================================================================
static const uintptr_t ADDR_PLAYER_PTR    = 0x004B4514;
static const uintptr_t ADDR_ANM_MGR_PTR   = 0x004CE8CC;
static const uintptr_t ADDR_POWER         = 0x004B0C48; // 0..400
static const uintptr_t ADDR_CHAR_ID       = 0x004B0C90; // 0=Reimu, 1=Marisa, 2=Sanae
static const uintptr_t ADDR_SHOT_TYPE     = 0x004B0C94; // 0=A, 1=B
static const uintptr_t ADDR_STAGE_NUM     = 0x004B0CB0; // current stage

// Engine functions
static const uintptr_t FN_CLEAR_OPTS      = 0x00435900; // void __stdcall (PlayerInf*)
static const uintptr_t FN_PLAYER_CTOR     = 0x004359A0; // PlayerInf* __stdcall (PlayerInf*)
static const uintptr_t FN_PLAYER_DTOR     = 0x00436270; // void __stdcall (PlayerInf*)
static const uintptr_t FN_PLAYER_ONTICK   = 0x00436BA0; // int  __stdcall (PlayerInf*)
static const uintptr_t FN_DEATH_CLEAR     = 0x004381E0; // void __cdecl   () (esi = PlayerInf*)
static const uintptr_t FN_UPDATE_OPTS     = 0x004385B0; // void __stdcall (PlayerInf*)
static const uintptr_t FN_SPAWN_BULLET    = 0x00439630; // ebx=player, ecx=pos*, stack(shooter, frame), ret 8
static const uintptr_t FN_FIRE_SHOOTERS   = 0x004399D0; // eax=player, edi=frame
static const uintptr_t CALL_FIRE_SHOOTERS = 0x00439AA1; // call 0x004399D0 inside 0x00439A40
static const uintptr_t FN_HOMING_TICK     = 0x0043A480; // Reimu homing amulet tick callback
static const uintptr_t FN_CREATE_ANM_VM   = 0x004615A0; // custom ABI
static const uintptr_t FN_FIND_ANM_VM     = 0x00461920; // edx=anmMgr, stack=id, ret 4
static const uintptr_t FN_SEND_ANM_INT    = 0x00461970; // bx=val, stack=id, ret 4
static const uintptr_t FN_KILL_ANM_VM     = 0x00461A70; // stack=id, ret 4

#pragma pack(push, 1)
struct Shooter {
    int8_t   rate;
    int8_t   delay;
    uint16_t damage;
    float    off_x;
    float    off_y;
    float    hitbox_w;
    float    hitbox_h;
    float    angle;
    float    speed;
    int8_t   option;
    uint8_t  btype;
    uint16_t anm_idx;
    uint16_t hit_anm;
    uint16_t sfx;
    uint32_t cb_init;
    uint32_t cb_tick;
    uint32_t cb_2c;
    uint32_t cb_hit;
};
#pragma pack(pop)

// ============================================================================
// 3. Expanded PlayerBullet Pool (4096 slots * 0x78 bytes = 480 KB)
// ============================================================================
static const int MAX_PLAYER_BULLETS = 4096;
static const int BULLET_STRIDE      = 0x78;
__declspec(align(16)) static uint8_t g_BulletPool[MAX_PLAYER_BULLETS * BULLET_STRIDE];

// ============================================================================
// 4. Custom 15 Scattered Options State for Reimu A
// ============================================================================
static const int CUSTOM_OPT_COUNT = 15;

struct CustomOption {
    bool     active;
    int32_t  cur_x_fixed;
    int32_t  cur_y_fixed;
    int32_t  unfocus_off_x_fixed;
    int32_t  unfocus_off_y_fixed;
    int32_t  focus_off_x_fixed;
    int32_t  focus_off_y_fixed;
    uint32_t anm_id;
    int      prev_focused;
};

static CustomOption g_Opts[CUSTOM_OPT_COUNT];
static uintptr_t    g_LastPlayerPtr = 0;
static int          g_LastLoggedPowerLvl = -1;
static bool         g_HooksInstalled = false;

static void ComputeOptionOffsets(int i, float& outUx, float& outUy, float& outFx, float& outFy) {
    // Deterministic per-option pseudo-random jitter in [-1, +1]
    uint32_t h1 = (uint32_t)(i * 2654435761u ^ 0x9E3779B9u);
    h1 ^= h1 >> 16; h1 *= 0x85EBCA6Bu; h1 ^= h1 >> 13;
    uint32_t h2 = h1 * 0xC2B2AE35u; h2 ^= h2 >> 16;
    float rx1 = ((float)(h1 & 0xFFFF) / 32767.5f) - 1.0f;
    float ry1 = ((float)(h2 & 0xFFFF) / 32767.5f) - 1.0f;

    // 1. Unfocused: wide horizontal scattered wing above/around Reimu
    float uOff  = (float)i - 7.0f; // -7 .. +7
    float uSide = (uOff < 0.0f) ? -1.0f : (uOff > 0.0f ? 1.0f : 0.0f);
    outUx = uOff * 21.5f + uSide * 6.0f + rx1 * 14.0f;
    outUy = -24.0f - fabsf(uOff) * 1.6f + ry1 * 18.0f;
    if (fabsf(outUx) < 18.0f && outUy > -24.0f) outUy = -24.0f;

    // 2. Focused (Shift): dramatically different formation!
    //    Permute option index so orbs swap positions and wrap into a forward-swept chevron / U-collar
    int fi = (i * 7 + 3) % CUSTOM_OPT_COUNT;
    float fOff  = (float)fi - 7.0f; // -7 .. +7
    float fAbs  = fabsf(fOff) / 7.0f; // 0 (center) .. 1 (outer)
    float fSide = (fOff < 0.0f) ? -1.0f : (fOff > 0.0f ? 1.0f : 0.0f);

    uint32_t h3 = (uint32_t)(fi * 2246822519u ^ 0x85EBCA6Bu);
    h3 ^= h3 >> 16; h3 *= 0xC2B2AE35u; h3 ^= h3 >> 13;
    float rx2 = ((float)(h3 & 0xFFFF) / 32767.5f) - 1.0f;
    float ry2 = ((float)((h3 >> 16) & 0xFFFF) / 32767.5f) - 1.0f;

    outFx = fOff * 12.5f + fSide * 6.0f + rx2 * 6.0f;          // spans roughly -98 .. +98 px
    outFy = -54.0f + (fAbs * fAbs) * 78.0f + ry2 * 8.0f;        // inner front (-54) -> outer sides/rear (+24)
    if (fabsf(outFx) < 16.0f && outFy > -24.0f && outFy < 18.0f) outFy = -26.0f;
}

// Static shooter definitions (must persist because bullets store Shooter* at +0x74)
static const int MAX_BODY_SHOOTERS = 8;
static Shooter g_BodyUnfocus[MAX_BODY_SHOOTERS];
static int     g_BodyUnfocusCount = 0;
static Shooter g_BodyFocus[MAX_BODY_SHOOTERS];
static int     g_BodyFocusCount = 0;
static Shooter g_UnfocusShooters[CUSTOM_OPT_COUNT];
static Shooter g_FocusNeedles[CUSTOM_OPT_COUNT];
static uint8_t* g_LaserPtrs[2][CUSTOM_OPT_COUNT];
static float    g_LaserDirX[2][CUSTOM_OPT_COUNT];
static float    g_LaserDirY[2][CUSTOM_OPT_COUNT];
static bool      g_ShootersInit = false;
static int       g_BuiltCharKey = -1;
static uintptr_t g_BuiltShtPtr  = 0;

static uint32_t __fastcall CustomLaserTick(uintptr_t player, uint8_t* bullet);

static inline int GetCharShotKey() {
    return (*(int*)ADDR_CHAR_ID) * 2 + (*(int*)ADDR_SHOT_TYPE);
}

static uint32_t GetOptionAnmScriptId() {
    switch (GetCharShotKey()) {
        case 0:  return 0x12; // Reimu A
        case 1:  return 0x13; // Reimu B
        case 2:  return 0x0B; // Marisa A
        case 3:  return 0x0C; // Marisa B
        case 4:  return 0x0F; // Sanae A
        case 5:  return 0x10; // Sanae B
        default: return 0x12;
    }
}

static void EnsureCharacterShooters(uintptr_t player) {
    int key = GetCharShotKey();
    uintptr_t sht = player ? *(uintptr_t*)(player + 0xA2C) : 0;
    if (g_ShootersInit && g_BuiltCharKey == key && g_BuiltShtPtr == sht) {
        return;
    }

    const float PI_HALF = 1.57079632679f;
    g_ShootersInit     = true;
    g_BuiltCharKey     = key;
    g_BuiltShtPtr      = sht;
    g_BodyUnfocusCount = 0;
    g_BodyFocusCount   = 0;
    memset(g_LaserPtrs, 0, sizeof(g_LaserPtrs));

    if (key == 0) {
        // Reimu A: tuned custom setup
        const float bodyOffX[3] = { -10.0f, 0.0f, 10.0f };
        g_BodyUnfocusCount = 3;
        g_BodyFocusCount   = 3;
        for (int i = 0; i < 3; ++i) {
            Shooter& s = g_BodyUnfocus[i];
            memset(&s, 0, sizeof(s));
            s.rate     = 2;
            s.delay    = 0;
            s.damage   = 42;
            s.off_x    = bodyOffX[i];
            s.off_y    = -10.0f;
            s.hitbox_w = 22.0f;
            s.hitbox_h = 56.0f;
            s.angle    = -PI_HALF;
            s.speed    = 28.0f;
            s.option   = 0;
            s.btype    = 0;
            s.anm_idx  = 0; // script 5 (main amulet)
            s.hit_anm  = 1;
            s.sfx      = (i == 1) ? 0x0000 : 0xFFFF;
            g_BodyFocus[i] = s;
        }

        for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
            float ux = 0.0f, uy = 0.0f, fx = 0.0f, fy = 0.0f;
            ComputeOptionOffsets(i, ux, uy, fx, fy);

            bool  isHoming = ((i % 2) == 0);
            float uAngle   = -PI_HALF + (((float)i - 7.0f) * 0.015f);
            float fAngle   = atan2f(-240.0f - fy, -fx);

            Shooter& u = g_UnfocusShooters[i];
            memset(&u, 0, sizeof(u));
            u.rate     = 4;
            u.delay    = 0;
            u.damage   = 38;
            u.off_x    = 0.0f;
            u.off_y    = -14.0f;
            u.hitbox_w = 18.0f;
            u.hitbox_h = 52.0f;
            u.angle    = uAngle;
            u.speed    = isHoming ? 24.0f : 30.0f;
            u.option   = 0;
            u.btype    = 0;
            u.anm_idx  = 2; // script 7 (sub amulet)
            u.hit_anm  = 3;
            u.sfx      = 0xFFFF;
            u.cb_tick  = isHoming ? FN_HOMING_TICK : 0;

            Shooter& f = g_FocusNeedles[i];
            memset(&f, 0, sizeof(f));
            f.rate     = 3;
            f.delay    = 0;
            f.damage   = 46;
            f.off_x    = 0.0f;
            f.off_y    = -18.0f;
            f.hitbox_w = 14.0f;
            f.hitbox_h = 56.0f;
            f.angle    = fAngle;
            f.speed    = 34.0f;
            f.option   = 0;
            f.btype    = 0;
            f.anm_idx  = 4; // script 9 (Persuasion Needle)
            f.hit_anm  = 5;
            f.sfx      = 0xFFFF;
            f.cb_tick  = 0;
        }
        LogMsg("[BUILD] ReimuA custom 15-opt shooters ready.");
        return;
    }

    // All other shot types (Reimu B, Marisa A/B, Sanae A/B):
    // Derive from the character's loaded ShtData at *(player + 0xA2C)
    if (!sht) return;

    int32_t pwrOffset = *(int32_t*)(sht + 0x20);
    if (pwrOffset < 1 || pwrOffset > 8) pwrOffset = 4;

    const Shooter* uSet = *(const Shooter**)(sht + 0x268 + 4 * 8);
    const Shooter* fSet = *(const Shooter**)(sht + 0x268 + (4 + pwrOffset + 1) * 8);

    Shooter uTemplates[16];
    int     uTmplCount = 0;
    Shooter fTemplates[16];
    int     fTmplCount = 0;

    if (uSet) {
        for (int k = 0; k < 32 && uSet[k].rate >= 0; ++k) {
            const Shooter& src = uSet[k];
            if (src.option == 0) {
                if (g_BodyUnfocusCount < MAX_BODY_SHOOTERS) {
                    Shooter& dst = g_BodyUnfocus[g_BodyUnfocusCount++];
                    dst = src;
                    if (dst.rate <= 0 || dst.rate > 2) dst.rate = 2;
                    dst.delay = 0;
                    uint32_t d = (uint32_t)src.damage * 3;
                    if (d < 38) d = 38;
                    dst.damage = (uint16_t)d;
                }
            } else if (uTmplCount < 16) {
                uTemplates[uTmplCount++] = src;
            }
        }
    }

    if (fSet) {
        for (int k = 0; k < 32 && fSet[k].rate >= 0; ++k) {
            const Shooter& src = fSet[k];
            if (src.option == 0) {
                if (g_BodyFocusCount < MAX_BODY_SHOOTERS) {
                    Shooter& dst = g_BodyFocus[g_BodyFocusCount++];
                    dst = src;
                    if (dst.rate <= 0 || dst.rate > 2) dst.rate = 2;
                    dst.delay = 0;
                    uint32_t d = (uint32_t)src.damage * 3;
                    if (d < 42) d = 42;
                    dst.damage = (uint16_t)d;
                }
            } else if (fTmplCount < 16) {
                fTemplates[fTmplCount++] = src;
            }
        }
    }

    if (uTmplCount == 0 && g_BodyUnfocusCount > 0) uTemplates[uTmplCount++] = g_BodyUnfocus[0];
    if (fTmplCount == 0 && uTmplCount > 0)         fTemplates[fTmplCount++] = uTemplates[0];
    if (fTmplCount == 0 && g_BodyFocusCount > 0)   fTemplates[fTmplCount++] = g_BodyFocus[0];

    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        float ux = 0.0f, uy = 0.0f, fx = 0.0f, fy = 0.0f;
        ComputeOptionOffsets(i, ux, uy, fx, fy);

        // Unfocused shooter from character's own template (preserve character's unfocused angle/feel)
        if (uTmplCount > 0) {
            const Shooter& tmpl = uTemplates[i % uTmplCount];
            Shooter& u = g_UnfocusShooters[i];
            u        = tmpl;
            u.option = 0;
            u.off_x  = 0.0f;
            if (u.off_y == 0.0f) u.off_y = -14.0f;
            u.delay  = 0;
            u.sfx    = 0xFFFF;
            if (u.btype == 2 || u.cb_tick == 0x0043A6B0) {
                // Keep real continuous beam laser (btype=2) driven by CustomLaserTick
                u.btype   = 2;
                u.rate    = 1;
                u.speed   = 0.0f;
                u.cb_tick = (uint32_t)(uintptr_t)&CustomLaserTick;
                u.cb_2c   = 0;
                u.damage  = 64; // hits once every 4 frames -> 16 dmg/f per laser
            } else {
                if (u.rate <= 0 || u.rate > 4) u.rate = 4;
                uint32_t d = (uint32_t)tmpl.damage * 3;
                if (d < 36) d = 36;
                u.damage = (uint16_t)d;
            }
            if (u.angle < -10.0f || u.angle > 10.0f) {
                u.angle = -PI_HALF + (((float)i - 7.0f) * 0.018f);
            }
            g_LaserDirX[0][i] = cosf(u.angle);
            g_LaserDirY[0][i] = sinf(u.angle);
        }

        // Focused shooter: inward static tilt scaling with left/right X distance
        if (fTmplCount > 0) {
            const Shooter& tmpl = fTemplates[i % fTmplCount];
            Shooter& f = g_FocusNeedles[i];
            f        = tmpl;
            f.option = 0;
            f.off_x  = 0.0f;
            if (f.off_y == 0.0f) f.off_y = -16.0f;
            f.delay  = 0;
            f.sfx    = 0xFFFF;
            if (f.btype == 2 || f.cb_tick == 0x0043A6B0) {
                // Keep real continuous beam laser (btype=2) driven by CustomLaserTick
                f.btype   = 2;
                f.rate    = 1;
                f.speed   = 0.0f;
                f.cb_tick = (uint32_t)(uintptr_t)&CustomLaserTick;
                f.cb_2c   = 0;
                f.damage  = 72; // hits once every 4 frames -> 18 dmg/f per laser (15x18 = 270 dmg/f!)
            } else {
                if (f.rate <= 0 || f.rate > 3) f.rate = 3;
                uint32_t d = (uint32_t)tmpl.damage * 3;
                if (d < 44) d = 44;
                f.damage = (uint16_t)d;
            }
            f.angle = atan2f(-240.0f - fy, -fx);
            g_LaserDirX[1][i] = cosf(f.angle);
            g_LaserDirY[1][i] = sinf(f.angle);
        }
    }

    LogMsg("[BUILD] key=%d sht=0x%08X uBody=%d fBody=%d uOpt=%d fOpt=%d anm=0x%X",
        key, (uint32_t)sht, g_BodyUnfocusCount, g_BodyFocusCount, uTmplCount, fTmplCount, GetOptionAnmScriptId());
}

// ============================================================================
// 5. Engine Call Wrappers (preserving exact register ABIs)
// ============================================================================

#pragma optimize("y", off)
static uint32_t CreateOptionAnm(uintptr_t anmLoaded, uint32_t scriptId) {
    if (!anmLoaded || *(uintptr_t*)ADDR_ANM_MGR_PTR == 0) return 0;
    uint32_t outId = 0;
    uint32_t* pOut = &outId;
    __asm {
        mov  edx, scriptId
        mov  esi, pOut
        mov  edi, anmLoaded
        push 0
        push edx
        push esi
        push edi
        mov  eax, 0x0C
        xor  ecx, ecx
        mov  edx, FN_CREATE_ANM_VM
        call edx
    }
    return outId;
}

static uintptr_t FindAnmVm(uint32_t anmId) {
    if (anmId == 0) return 0;
    uintptr_t anmMgr = *(uintptr_t*)ADDR_ANM_MGR_PTR;
    if (anmMgr == 0) return 0;
    uintptr_t res = 0;
    __asm {
        mov  eax, anmId
        mov  edx, anmMgr
        push eax
        mov  eax, FN_FIND_ANM_VM
        call eax
        mov  res, eax
    }
    return res;
}

static void SendAnmInterrupt(uint32_t anmId, uint16_t val) {
    if (anmId == 0 || *(uintptr_t*)ADDR_ANM_MGR_PTR == 0) return;
    uint32_t bval = val;
    __asm {
        mov  ecx, bval
        mov  edx, anmId
        push ebx
        mov  ebx, ecx
        push edx
        mov  eax, FN_SEND_ANM_INT
        call eax
        pop  ebx
    }
}

static void KillAnmImmediate(uint32_t anmId) {
    if (anmId == 0 || *(uintptr_t*)ADDR_ANM_MGR_PTR == 0) return;
    __asm {
        mov  eax, anmId
        push eax
        mov  eax, FN_KILL_ANM_VM
        call eax
    }
}

static void SpawnPlayerBullet(uintptr_t player, const float pos[3], const Shooter* shooter, int frame) {
    __asm {
        mov  eax, player
        mov  ecx, pos
        mov  edx, frame
        mov  esi, shooter
        push ebx
        mov  ebx, eax
        push edx
        push esi
        mov  eax, FN_SPAWN_BULLET
        call eax
        pop  ebx
    }
}
#pragma optimize("", on)

static void SetAnmVmAngleWithChildren(uintptr_t vm, float angle) {
    if (!vm) return;
    *(float*)(vm + 0x2C) = angle;
    *(uint32_t*)(vm + 0x47C) |= 4u;
    if (*(uint32_t*)(vm + 0x18) == 0) {
        for (uintptr_t node = *(uintptr_t*)(vm + 0x14); node != 0; node = *(uintptr_t*)(node + 4)) {
            uintptr_t child = *(uintptr_t*)node;
            if (child) {
                *(float*)(child + 0x2C) = angle;
                *(uint32_t*)(child + 0x47C) |= 4u;
            }
        }
    }
}

static uint32_t __fastcall CustomLaserTick(uintptr_t player, uint8_t* bullet) {
    if (!player || !bullet) return 0;
    const Shooter* sh = *(const Shooter**)(bullet + 0x74);
    int idx = -1;
    bool isFocusLaser = false;
    if (sh >= &g_UnfocusShooters[0] && sh < &g_UnfocusShooters[CUSTOM_OPT_COUNT]) {
        idx = (int)(sh - &g_UnfocusShooters[0]);
        isFocusLaser = false;
    } else if (sh >= &g_FocusNeedles[0] && sh < &g_FocusNeedles[CUSTOM_OPT_COUNT]) {
        idx = (int)(sh - &g_FocusNeedles[0]);
        isFocusLaser = true;
    }
    if (idx < 0 || idx >= CUSTOM_OPT_COUNT) return 0;

    // Anchor laser origin to custom option orb and preserve laser beam angle
    if (g_Opts[idx].active) {
        *(float*)(bullet + 0x14) = g_Opts[idx].cur_x_fixed * (1.0f / 128.0f);
        *(float*)(bullet + 0x18) = g_Opts[idx].cur_y_fixed * (1.0f / 128.0f);
        *(float*)(bullet + 0x1C) = 0.0f;
    }
    *(float*)(bullet + 0x30) = sh->angle;

    uint32_t anmId = *(uint32_t*)(bullet + 0x4C);
    uintptr_t vm = FindAnmVm(anmId);
    SetAnmVmAngleWithChildren(vm, sh->angle);

    int32_t state = *(int32_t*)(bullet + 0x48);
    if (state != 2) {
        float len = *(float*)(bullet + 0x6C);
        if (len < 512.0f) {
            len += 32.0f;
            *(float*)(bullet + 0x6C) = len;
        }

        uintptr_t guiPtr     = *(uintptr_t*)0x004B43E4;
        bool      inDialogue = (guiPtr && *(int32_t*)(guiPtr + 0x6D30) != 0);
        int32_t   pState     = *(int32_t*)(player + 0xA28);
        bool      pFocused   = (*(int32_t*)(player + 0xC598) != 0);
        bool      isFiring   = (*(int32_t*)(player + 0xC424) >= 0) && (pState == 1 || pState == 4) && !inDialogue;
        bool      aliveMode  = isFiring && (pFocused == isFocusLaser) && g_Opts[idx].active;

        if (!aliveMode) {
            *(int32_t*)(bullet + 0x48) = 2;
            uint32_t hitAnmId = *(uint32_t*)(bullet + 0x50);
            if (isFiring && (pFocused != isFocusLaser)) {
                // Mode toggle (Shift): clear previous mode's laser immediately so old & new beams never overlap
                if (anmId)    KillAnmImmediate(anmId);
                if (hitAnmId) KillAnmImmediate(hitAnmId);
            } else {
                // Vanilla laser stop uses ANM interrupt 1 (not 2)
                if (anmId)    SendAnmInterrupt(anmId, 1);
                if (hitAnmId) SendAnmInterrupt(hitAnmId, 1);
            }
            g_LaserPtrs[isFocusLaser ? 1 : 0][idx] = nullptr;
            return 0;
        }

        if (*(int32_t*)(bullet + 0x58) != 0 && state == 1 && *(int32_t*)(bullet + 0x5C) == 1) {
            if (anmId) SendAnmInterrupt(anmId, 3);
            *(int32_t*)(bullet + 0x5C) = 0;
        }
    }
    return 0;
}

static int __stdcall CheckLaserHitBox(const uint8_t* bullet, const uint8_t* espAtHook) {
    const Shooter* sh = *(const Shooter* const*)(bullet + 0x74);
    float dx = 0.0f, dy = -1.0f;
    if (sh >= &g_UnfocusShooters[0] && sh < &g_UnfocusShooters[CUSTOM_OPT_COUNT]) {
        int idx = (int)(sh - &g_UnfocusShooters[0]);
        dx = g_LaserDirX[0][idx];
        dy = g_LaserDirY[0][idx];
    } else if (sh >= &g_FocusNeedles[0] && sh < &g_FocusNeedles[CUSTOM_OPT_COUNT]) {
        int idx = (int)(sh - &g_FocusNeedles[0]);
        dx = g_LaserDirX[1][idx];
        dy = g_LaserDirY[1][idx];
    } else {
        return 0;
    }

    float bx  = *(const float*)(bullet + 0x14);
    float by  = *(const float*)(bullet + 0x18);
    float hw  = *(const float*)(bullet + 0x68) * 0.5f;
    if (hw < 8.0f) hw = 8.0f;
    float len = *(const float*)(bullet + 0x6C);
    if (len < 16.0f) len = 16.0f;

    float exMax = *(const float*)(espAtHook + 0x48);
    float eyMax = *(const float*)(espAtHook + 0x4C);
    float exMin = *(const float*)(espAtHook + 0x54);
    float eyMin = *(const float*)(espAtHook + 0x58);

    if (dy > -0.05f) dy = -0.05f; // lasers point upward

    float t0 = (eyMax - by) / dy;
    float t1 = (eyMin - by) / dy;
    if (t0 < 0.0f) t0 = 0.0f;
    if (t1 > len)  t1 = len;
    if (t0 > t1) return 0;

    float lx0 = bx + dx * t0;
    float lx1 = bx + dx * t1;
    float segMinX = (lx0 < lx1 ? lx0 : lx1) - hw;
    float segMaxX = (lx0 > lx1 ? lx0 : lx1) + hw;

    return (segMaxX >= exMin && segMinX <= exMax) ? 1 : 0;
}

static uintptr_t g_OrigBulletAABB = 0;

static void __declspec(naked) HookedBulletAABB() {
    __asm {
        mov  eax, dword ptr [edi + 0x5C]
        cmp  byte ptr [eax + 0x1D], 2
        jne  not_laser
        lea  ecx, [esp]
        pushad
        push ecx
        push esi
        call CheckLaserHitBox
        test eax, eax
        popad
        jne  laser_hit
        mov  eax, 0x0043A1D7
        jmp  eax
    laser_hit:
        fstp st(0)
        fstp st(0)
        fstp st(0)
        mov  edx, dword ptr [edi + 0x5C]
        mov  eax, 0x0043A054
        jmp  eax
    not_laser:
        jmp  g_OrigBulletAABB
    }
}

static void DestroyAllCustomOptions() {
    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        if (g_Opts[i].anm_id != 0) {
            KillAnmImmediate(g_Opts[i].anm_id);
            g_Opts[i].anm_id = 0;
        }
        g_Opts[i].active = false;
    }
    memset(g_LaserPtrs, 0, sizeof(g_LaserPtrs));
}

static void DestroyVanillaOptions(uintptr_t player) {
    if (!player) return;
    for (int i = 0; i < 8; ++i) {
        uint8_t* opt = (uint8_t*)(player + 0x8260 + i * 0xE4);
        *(int32_t*)(opt + 0x00) = 0;
        uint32_t id1 = *(uint32_t*)(opt + 0xB0);
        uint32_t id2 = *(uint32_t*)(opt + 0xB4);
        if (id1) { KillAnmImmediate(id1); *(uint32_t*)(opt + 0xB0) = 0; }
        if (id2) { SendAnmInterrupt(id2, 1); *(uint32_t*)(opt + 0xB4) = 0; }
    }
    *(int32_t*)(player + 0xC41C) = 0;
}

static bool HasActiveCustomOptions() {
    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        if (!g_Opts[i].active) return false;
    }
    return true;
}

static void Setup90HorizontalOptions(uintptr_t player) {
    if (!player) return;
    int playerState = *(int32_t*)(player + 0xA28);
    if (playerState == 2) return; // never spawn while dying

    uintptr_t anmLoaded = *(uintptr_t*)(player + 0x10);
    if (!anmLoaded || *(uintptr_t*)ADDR_ANM_MGR_PTR == 0) return;

    DestroyVanillaOptions(player);
    DestroyAllCustomOptions();

    int32_t pxFixed = *(int32_t*)(player + 0x988);
    int32_t pyFixed = *(int32_t*)(player + 0x98C);
    int isFocused   = (*(int32_t*)(player + 0xC598) != 0) ? 1 : 0;

    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        float ux = 0.0f, uy = 0.0f, fx = 0.0f, fy = 0.0f;
        ComputeOptionOffsets(i, ux, uy, fx, fy);

        CustomOption& o = g_Opts[i];
        o.active              = true;
        o.cur_x_fixed         = pxFixed;
        o.cur_y_fixed         = pyFixed;
        o.unfocus_off_x_fixed = (int32_t)(ux * 128.0f);
        o.unfocus_off_y_fixed = (int32_t)(uy * 128.0f);
        o.focus_off_x_fixed   = (int32_t)(fx * 128.0f);
        o.focus_off_y_fixed   = (int32_t)(fy * 128.0f);
        o.prev_focused        = isFocused;
        o.anm_id              = CreateOptionAnm(anmLoaded, GetOptionAnmScriptId());
    }
}

static void Update90HorizontalOptions(uintptr_t player) {
    if (!player) return;
    int playerState = *(int32_t*)(player + 0xA28);
    if (playerState == 2) {
        DestroyAllCustomOptions();
        return;
    }
    if (playerState != 1 && playerState != 4) {
        return;
    }

    if (!HasActiveCustomOptions()) {
        Setup90HorizontalOptions(player);
    }

    int32_t pxFixed = *(int32_t*)(player + 0x988);
    int32_t pyFixed = *(int32_t*)(player + 0x98C);
    int isFocused   = (*(int32_t*)(player + 0xC598) != 0) ? 1 : 0;

    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        CustomOption& o = g_Opts[i];
        if (!o.active) continue;

        o.prev_focused = isFocused;

        int32_t tx = pxFixed + (isFocused ? o.focus_off_x_fixed : o.unfocus_off_x_fixed);
        int32_t ty = pyFixed + (isFocused ? o.focus_off_y_fixed : o.unfocus_off_y_fixed);

        int32_t dx = tx - o.cur_x_fixed;
        int32_t dy = ty - o.cur_y_fixed;
        if (dx > -16 && dx < 16 && dy > -16 && dy < 16) {
            o.cur_x_fixed = tx;
            o.cur_y_fixed = ty;
        } else {
            o.cur_x_fixed += (dx >= 0) ? ((dx + 3) / 4) : ((dx - 3) / 4);
            o.cur_y_fixed += (dy >= 0) ? ((dy + 3) / 4) : ((dy - 3) / 4);
        }

        float wx = (o.cur_x_fixed * (1.0f / 128.0f)) + 224.0f;
        float wy = (o.cur_y_fixed * (1.0f / 128.0f)) + 16.0f;

        uintptr_t vm1 = FindAnmVm(o.anm_id);
        if (vm1) {
            *(float*)(vm1 + 0x430) = wx;
            *(float*)(vm1 + 0x434) = wy;
            *(float*)(vm1 + 0x438) = 0.0f;
        }
    }
}

// ============================================================================
// 6. Hook Callbacks & Trampolines
// ============================================================================
typedef void      (__stdcall* PFN_ClearOpts)(uintptr_t player);
typedef uintptr_t (__stdcall* PFN_PlayerCtor)(uintptr_t player);
typedef void      (__stdcall* PFN_PlayerDtor)(uintptr_t player);
typedef int       (__stdcall* PFN_PlayerOnTick)(uintptr_t player);
typedef void      (__stdcall* PFN_UpdateOpts)(uintptr_t player);

static PFN_ClearOpts    g_OrigClearOpts    = nullptr;
static PFN_PlayerCtor   g_OrigPlayerCtor   = nullptr;
static PFN_PlayerDtor   g_OrigPlayerDtor   = nullptr;
static PFN_PlayerOnTick g_OrigPlayerOnTick = nullptr;
static PFN_UpdateOpts   g_OrigUpdateOpts   = nullptr;

static uintptr_t __stdcall HookedPlayerCtor(uintptr_t player) {
    g_LastPhase = "PlayerCtor";
    g_LastPhaseArg = (uint32_t)player;
    memset(g_Opts, 0, sizeof(g_Opts));
    memset(g_BulletPool, 0, sizeof(g_BulletPool));
    memset(g_LaserPtrs, 0, sizeof(g_LaserPtrs));
    g_LastPlayerPtr = 0;
    g_LastLoggedPowerLvl = -1;
    LogMsg("[STATE] PlayerCtor ptr=0x%08X stage=%d char=%d shot=%d",
        (uint32_t)player, *(int*)ADDR_STAGE_NUM, *(int*)ADDR_CHAR_ID, *(int*)ADDR_SHOT_TYPE);
    return g_OrigPlayerCtor(player);
}

static void __stdcall HookedPlayerDtor(uintptr_t player) {
    g_LastPhase = "PlayerDtor";
    g_LastPhaseArg = (uint32_t)player;
    DestroyAllCustomOptions();
    memset(g_BulletPool, 0, sizeof(g_BulletPool));
    memset(g_LaserPtrs, 0, sizeof(g_LaserPtrs));
    g_LastPlayerPtr = 0;
    LogMsg("[STATE] PlayerDtor ptr=0x%08X", (uint32_t)player);
    g_OrigPlayerDtor(player);
}

static void __stdcall HookedClearOpts(uintptr_t player) {
    g_LastPhase = "ClearOpts";
    g_LastPhaseArg = (uint32_t)player;
    DestroyAllCustomOptions();
    memset(g_BulletPool, 0, sizeof(g_BulletPool));
    memset(g_LaserPtrs, 0, sizeof(g_LaserPtrs));
    g_OrigClearOpts(player);
}

static void __stdcall HookedUpdateOpts(uintptr_t player) {
    g_LastPhase = "UpdateOpts";
    g_LastPhaseArg = (uint32_t)player;
    int playerState = player ? *(int32_t*)(player + 0xA28) : 0;
    if (playerState == 2) {
        DestroyAllCustomOptions();
        return;
    }
    // Do not tear down & recreate ANMs if already active (prevents ANM churn on P-item pickup)
    if (!HasActiveCustomOptions()) {
        Setup90HorizontalOptions(player);
    }
}

static int __stdcall HookedPlayerOnTick(uintptr_t player) {
    g_LastPhase = "PlayerOnTick:enter";
    g_LastPhaseArg = (uint32_t)player;
    if (player != g_LastPlayerPtr) {
        g_LastPlayerPtr = player;
        DestroyAllCustomOptions();
        memset(g_BulletPool, 0, sizeof(g_BulletPool));
        *(int32_t*)ADDR_POWER = 400;
        EnsureCharacterShooters(player);
        LogMsg("[STATE] New PlayerOnTick ptr=0x%08X char=%d shot=%d stage=%d power=%d",
            (uint32_t)player, *(int*)ADDR_CHAR_ID, *(int*)ADDR_SHOT_TYPE, *(int*)ADDR_STAGE_NUM, *(int*)ADDR_POWER);
    }

    int curPowerLvl = *(int32_t*)ADDR_POWER / 100;
    if (curPowerLvl != g_LastLoggedPowerLvl) {
        g_LastLoggedPowerLvl = curPowerLvl;
        LogMsg("[STATE] PowerLevel=%d (raw=%d) stage=%d state=%d",
            curPowerLvl, *(int32_t*)ADDR_POWER, *(int*)ADDR_STAGE_NUM, player ? *(int32_t*)(player + 0xA28) : -1);
    }

    g_LastPhase = "PlayerOnTick:orig";
    int ret = g_OrigPlayerOnTick(player);

    g_LastPhase = "PlayerOnTick:updateOpts";
    Update90HorizontalOptions(player);
    g_LastPhase = "PlayerOnTick:exit";
    return ret;
}

// Returns 1 if handled, 0 to fall through to vanilla FireShooters
static int __stdcall OnFireShootersReimuA(uintptr_t player, int fireTimer) {
    EnsureCharacterShooters(player);
    if (g_BodyUnfocusCount == 0 && g_BodyFocusCount == 0) return 0;

    bool isFocused = (*(int32_t*)(player + 0xC598) != 0);

    // 1. Player main body shots
    const float* playerPos = (const float*)(player + 0x97C);
    const Shooter* bodyArr = (isFocused && g_BodyFocusCount > 0) ? g_BodyFocus : g_BodyUnfocus;
    int bodyCount          = (isFocused && g_BodyFocusCount > 0) ? g_BodyFocusCount : g_BodyUnfocusCount;
    for (int i = 0; i < bodyCount; ++i) {
        int rate  = (bodyArr[i].rate > 0) ? bodyArr[i].rate : 2;
        int delay = (bodyArr[i].delay >= 0 && bodyArr[i].delay < rate) ? bodyArr[i].delay : 0;
        if ((fireTimer % rate) == delay) {
            SpawnPlayerBullet(player, playerPos, &bodyArr[i], fireTimer);
        }
    }

    // 2. 15 scattered option shots
    int modeIdx = isFocused ? 1 : 0;
    for (int i = 0; i < CUSTOM_OPT_COUNT; ++i) {
        if (!g_Opts[i].active) continue;
        const Shooter& s = isFocused ? g_FocusNeedles[i] : g_UnfocusShooters[i];
        float optPos[3] = {
            g_Opts[i].cur_x_fixed * (1.0f / 128.0f),
            g_Opts[i].cur_y_fixed * (1.0f / 128.0f),
            0.0f
        };

        if (s.btype == 2) {
            uint8_t* existing = g_LaserPtrs[modeIdx][i];
            if (existing && *(int32_t*)(existing + 0x48) == 1 && *(const Shooter**)(existing + 0x74) == &s) {
                continue; // laser beam already active
            }
            *(int32_t*)(player + 0xC430) = 0;
            SpawnPlayerBullet(player, optPos, &s, fireTimer);
            *(int32_t*)(player + 0xC430) = 0;
            g_LaserPtrs[modeIdx][i] = nullptr;
            for (int b = 0; b < MAX_PLAYER_BULLETS; ++b) {
                uint8_t* bp = g_BulletPool + b * BULLET_STRIDE;
                if (*(int32_t*)(bp + 0x48) == 1 && *(const Shooter**)(bp + 0x74) == &s) {
                    g_LaserPtrs[modeIdx][i] = bp;
                    SetAnmVmAngleWithChildren(FindAnmVm(*(uint32_t*)(bp + 0x4C)), s.angle);
                    break;
                }
            }
        } else {
            int rate = (s.rate > 0) ? s.rate : (isFocused ? 3 : 4);
            if ((fireTimer % rate) == 0) {
                SpawnPlayerBullet(player, optPos, &s, fireTimer);
            }
        }
    }

    return 1;
}

static void __declspec(naked) HookedCallFireShooters() {
    __asm {
        pushad
        push edi // fireTimer
        push eax // player
        call OnFireShootersReimuA
        test eax, eax
        popad
        jne  handled
        mov  ecx, FN_FIRE_SHOOTERS
        jmp  ecx
    handled:
        ret
    }
}

// ============================================================================
// 7. Detour & Memory Patching Helpers
// ============================================================================
static uint8_t g_TrampolineBuf[256];
static size_t  g_TrampolineUsed = 0;

static void* CreateDetour(uintptr_t targetAddr, void* hookAddr, size_t stealBytes) {
    uint8_t* tramp = g_TrampolineBuf + g_TrampolineUsed;
    g_TrampolineUsed += stealBytes + 5;

    DWORD oldProt = 0;
    VirtualProtect(tramp, stealBytes + 5, PAGE_EXECUTE_READWRITE, &oldProt);
    memcpy(tramp, (void*)targetAddr, stealBytes);
    tramp[stealBytes] = 0xE9;
    *(int32_t*)(tramp + stealBytes + 1) = (int32_t)((targetAddr + stealBytes) - ((uintptr_t)tramp + stealBytes + 5));
    FlushInstructionCache(GetCurrentProcess(), tramp, stealBytes + 5);

    if (VirtualProtect((void*)targetAddr, stealBytes, PAGE_EXECUTE_READWRITE, &oldProt)) {
        uint8_t* p = (uint8_t*)targetAddr;
        p[0] = 0xE9;
        *(int32_t*)(p + 1) = (int32_t)((uintptr_t)hookAddr - (targetAddr + 5));
        for (size_t i = 5; i < stealBytes; ++i) p[i] = 0x90;
        FlushInstructionCache(GetCurrentProcess(), (void*)targetAddr, stealBytes);
        VirtualProtect((void*)targetAddr, stealBytes, oldProt, &oldProt);
    }
    return tramp;
}

static void PatchBytes(uintptr_t addr, const void* data, size_t len) {
    DWORD oldProt = 0;
    if (VirtualProtect((void*)addr, len, PAGE_EXECUTE_READWRITE, &oldProt)) {
        memcpy((void*)addr, data, len);
        FlushInstructionCache(GetCurrentProcess(), (void*)addr, len);
        VirtualProtect((void*)addr, len, oldProt, &oldProt);
    }
}

static void InstallPatches() {
    if (g_HooksInstalled) return;

    __try {
        uint8_t* pUpdateOpts = (uint8_t*)FN_UPDATE_OPTS;
        uint8_t* pOnTick     = (uint8_t*)FN_PLAYER_ONTICK;
        uint8_t* pSpawn      = (uint8_t*)0x0043963E;

        if (pUpdateOpts[0] != 0x83 || pUpdateOpts[1] != 0xEC || pUpdateOpts[2] != 0x38 ||
            pOnTick[0] != 0x55 || pOnTick[1] != 0x8B || pOnTick[2] != 0xEC ||
            pSpawn[0] != 0x8D || pSpawn[1] != 0xBB) {
            LogMsg("[WARN] .text not yet decrypted at patch time.");
            return;
        }

        if (!g_VehHandle) {
            g_VehHandle = AddVectoredExceptionHandler(1, VehHandler);
        }

        // 1. Expand PlayerBullet pool from 256 (0x100) to 4096 (0x1000) in g_BulletPool
        uint32_t poolAddr = (uint32_t)(uintptr_t)&g_BulletPool[0];
        uint32_t poolRef  = poolAddr + 0x54;
        uint32_t newCount = (uint32_t)MAX_PLAYER_BULLETS;

        // 0x0043963E: lea edi, [ebx + 0xa58] -> mov edi, poolAddr; nop
        uint8_t patchSpawnPtr[6] = { 0xBF, 0, 0, 0, 0, 0x90 };
        memcpy(&patchSpawnPtr[1], &poolAddr, 4);
        PatchBytes(0x0043963E, patchSpawnPtr, 6);
        PatchBytes(0x0043966A, &newCount, 4); // cmp eax, 0x1000

        // 0x00439B19: add edx, 0xa58 -> mov edx, poolAddr; nop
        uint8_t patchUpdPtr[6] = { 0xBA, 0, 0, 0, 0, 0x90 };
        memcpy(&patchUpdPtr[1], &poolAddr, 4);
        PatchBytes(0x00439B19, patchUpdPtr, 6);
        PatchBytes(0x00439B2C, &newCount, 4); // mov [esp+0x18], 0x1000

        // 0x00439F13: add esi, 0xa58 -> mov esi, poolAddr; nop
        uint8_t patchColPtr[6] = { 0xBE, 0, 0, 0, 0, 0x90 };
        memcpy(&patchColPtr[1], &poolAddr, 4);
        PatchBytes(0x00439F13, patchColPtr, 6);
        PatchBytes(0x00439F28, &newCount, 4); // mov [esp+0x1C], 0x1000

        // 0x0043AC0E: add eax, 0xaac -> mov eax, poolAddr + 0x54
        uint8_t patchClrPtr[5] = { 0xB8, 0, 0, 0, 0 };
        memcpy(&patchClrPtr[1], &poolRef, 4);
        PatchBytes(0x0043AC0E, patchClrPtr, 5);
        PatchBytes(0x0043AC14, &newCount, 4); // mov ecx, 0x1000

        // 2. Detour Player lifecycle, option & tick functions
        //    (Note: leave FN_DEATH_CLEAR 0x004381E0 unhooked; HookedUpdateOpts/PlayerOnTick clean up on state==2)
        g_OrigClearOpts    = (PFN_ClearOpts)CreateDetour(FN_CLEAR_OPTS, (void*)HookedClearOpts, 6);
        g_OrigPlayerCtor   = (PFN_PlayerCtor)CreateDetour(FN_PLAYER_CTOR, (void*)HookedPlayerCtor, 7);
        g_OrigPlayerDtor   = (PFN_PlayerDtor)CreateDetour(FN_PLAYER_DTOR, (void*)HookedPlayerDtor, 7);
        g_OrigPlayerOnTick = (PFN_PlayerOnTick)CreateDetour(FN_PLAYER_ONTICK, (void*)HookedPlayerOnTick, 6);
        g_OrigUpdateOpts   = (PFN_UpdateOpts)CreateDetour(FN_UPDATE_OPTS, (void*)HookedUpdateOpts, 9);
        g_OrigBulletAABB   = (uintptr_t)CreateDetour(0x00439F84, (void*)HookedBulletAABB, 6);

        // 3. Patch call 0x004399D0 at 0x00439AA1 -> HookedCallFireShooters
        int32_t relCall = (int32_t)((uintptr_t)HookedCallFireShooters - (CALL_FIRE_SHOOTERS + 5));
        PatchBytes(CALL_FIRE_SHOOTERS + 1, &relCall, 4);

        // 4. Remove per-frame damage caps:
        //    - 0x0043A40B: cmp esi, 0x50; jl 0x43a41e  (80 dmg/frame cap in bullet hit check)
        //    - 0x0041ACAD: cmp ebx, 0x1e; jl 0x41acf2  (soft-cap & 80 cap in multi-segment boss check)
        uint8_t jmpOpcode = 0xEB;
        if (*(uint8_t*)0x0043A40B == 0x83 && *(uint8_t*)0x0043A40D == 0x50 && *(uint8_t*)0x0043A40E == 0x7C) {
            PatchBytes(0x0043A40E, &jmpOpcode, 1);
        }
        if (*(uint8_t*)0x0041ACAD == 0x83 && *(uint8_t*)0x0041ACAF == 0x1E && *(uint8_t*)0x0041ACB0 == 0x7C) {
            PatchBytes(0x0041ACB0, &jmpOpcode, 1);
        }

        g_HooksInstalled = true;
        LogMsg("[OK] Installed All-Character 15 Scattered Options, Uncapped Damage & 4096-Bullet Pool patches.");
    } __except (EXCEPTION_EXECUTE_HANDLER) {
        LogMsg("[ERR] Exception during InstallPatches.");
    }
}

// ============================================================================
// 8. d3d9.dll Proxy Exports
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
    InstallPatches();
    if (!g_RealD3D9) return NULL;
    typedef void* (WINAPI* PFN_Direct3DCreate9)(UINT);
    PFN_Direct3DCreate9 fn = (PFN_Direct3DCreate9)GetProcAddress(g_RealD3D9, "Direct3DCreate9");
    return fn ? fn(SDKVersion) : NULL;
}

extern "C" HRESULT WINAPI Direct3DCreate9Ex(UINT SDKVersion, void** ppD3D) {
    LoadRealD3D9();
    InstallPatches();
    if (!g_RealD3D9) return E_FAIL;
    typedef HRESULT(WINAPI* PFN_Direct3DCreate9Ex)(UINT, void**);
    PFN_Direct3DCreate9Ex fn = (PFN_Direct3DCreate9Ex)GetProcAddress(g_RealD3D9, "Direct3DCreate9Ex");
    return fn ? fn(SDKVersion, ppD3D) : E_FAIL;
}

extern "C" int WINAPI D3DPERF_BeginEvent(DWORD col, LPCWSTR wszName) {
    LoadRealD3D9();
    typedef int (WINAPI* PFN)(DWORD, LPCWSTR);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_BeginEvent") : NULL;
    return fn ? fn(col, wszName) : 0;
}

extern "C" int WINAPI D3DPERF_EndEvent(void) {
    LoadRealD3D9();
    typedef int (WINAPI* PFN)(void);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_EndEvent") : NULL;
    return fn ? fn() : 0;
}

extern "C" DWORD WINAPI D3DPERF_GetStatus(void) {
    LoadRealD3D9();
    typedef DWORD (WINAPI* PFN)(void);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_GetStatus") : NULL;
    return fn ? fn() : 0;
}

extern "C" BOOL WINAPI D3DPERF_QueryRepeatFrame(void) {
    LoadRealD3D9();
    typedef BOOL (WINAPI* PFN)(void);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_QueryRepeatFrame") : NULL;
    return fn ? fn() : FALSE;
}

extern "C" void WINAPI D3DPERF_SetMarker(DWORD col, LPCWSTR wszName) {
    LoadRealD3D9();
    typedef void (WINAPI* PFN)(DWORD, LPCWSTR);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_SetMarker") : NULL;
    if (fn) fn(col, wszName);
}

extern "C" void WINAPI D3DPERF_SetOptions(DWORD dwOptions) {
    LoadRealD3D9();
    typedef void (WINAPI* PFN)(DWORD);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_SetOptions") : NULL;
    if (fn) fn(dwOptions);
}

extern "C" void WINAPI D3DPERF_SetRegion(DWORD col, LPCWSTR wszName) {
    LoadRealD3D9();
    typedef void (WINAPI* PFN)(DWORD, LPCWSTR);
    PFN fn = g_RealD3D9 ? (PFN)GetProcAddress(g_RealD3D9, "D3DPERF_SetRegion") : NULL;
    if (fn) fn(col, wszName);
}

BOOL APIENTRY DllMain(HMODULE hModule, DWORD ul_reason_for_call, LPVOID lpReserved) {
    if (ul_reason_for_call == DLL_PROCESS_ATTACH) {
        g_SelfMod = hModule;
        DisableThreadLibraryCalls(hModule);
        LogMsg("=== Touhou 12 Reimu-A 30x3 (90) Option Proxy DLL Attached (diag) ===");
    } else if (ul_reason_for_call == DLL_PROCESS_DETACH) {
        if (g_VehHandle) {
            RemoveVectoredExceptionHandler(g_VehHandle);
            g_VehHandle = nullptr;
        }
    }
    return TRUE;
}
