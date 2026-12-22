// Запекание света по вершинам. Каналы: небо, лампы по группам и отскок солнца для опорных часов одной даты.
// Величины в «единицах three.js»: исходящий свет = albedo × E. Прямое солнце в канал не входит: его даёт карта теней.
// Свет ламп хранится в KS ячейках на вершину: номер группы и её RGB, сильнейшие первыми; остаток групп сложен в последнюю.
// Вход: scene.bin (см. bake.mjs). Выход: небо RGB; если есть лампы — номера и RGB ячеек и доля остатка; затем солнце по часам.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { V r = {x, y, z}; return r; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline V mulv(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
// -ffast-math выбрасывает isfinite, поэтому проверка по битам
static inline int bad(float f) { unsigned u; memcpy(&u, &f, 4); return (u & 0x7f800000u) == 0x7f800000u; }
static inline V norm(V a) { float l = sqrtf(dot(a, a)); return l > 1e-12f ? mul(a, 1 / l) : v(0, 1, 0); }
typedef struct { V a, e1, e2, n; int i[3], mat; } Tri;
typedef struct { float lo[3], hi[3]; int l, c; } Node;   // l — левый ребёнок или первый треугольник, c — число треугольников (0 — узел)
typedef struct { V alb; float through; int dbl; } Mat;
typedef struct { V p, col; float r; int g; } Lamp;
#define KS 10
#define NG 32
typedef struct { unsigned char id[KS]; V v[KS]; } Slots;
static int NV, NT, NM, NL, NB; static V *P, *N, *S; static unsigned char *BK; static Tri *T; static Node *B; static int nb; static Mat *M; static Lamp *L;
#define MAXS 8
static int SUNS, LAMPS_ON; static V sun[MAXS], sunCol, zen, hor, gnd; static int RAYS;
static unsigned char *FZ; static V *sky[2], *sn[MAXS][2], *dsun[MAXS]; static Slots *lm[2], *dlamp, *tmpL; static float *rem;
static int axis_; static int cmp(const void *a, const void *b) { const Tri *p = a, *q = b; float u = ((float *)&p->a)[axis_] + (((float *)&p->e1)[axis_] + ((float *)&p->e2)[axis_]) / 3, w = ((float *)&q->a)[axis_] + (((float *)&q->e1)[axis_] + ((float *)&q->e2)[axis_]) / 3; return u < w ? -1 : u > w; }
static void bounds(int a, int b, Node *n) { for (int k = 0; k < 3; k++) { n->lo[k] = 1e9; n->hi[k] = -1e9; } for (int i = a; i < b; i++) { V q[3] = {T[i].a, add(T[i].a, T[i].e1), add(T[i].a, T[i].e2)}; for (int j = 0; j < 3; j++) for (int k = 0; k < 3; k++) { float f = ((float *)&q[j])[k]; if (f < n->lo[k]) n->lo[k] = f; if (f > n->hi[k]) n->hi[k] = f; } } }
static float area(Node *n) { float x = n->hi[0] - n->lo[0], y = n->hi[1] - n->lo[1], z = n->hi[2] - n->lo[2]; return x * y + y * z + z * x; }
static void build(int me, int a, int b) {
  bounds(a, b, &B[me]); if (b - a <= 4) { B[me].l = a; B[me].c = b - a; return; }
  // SAH по корзинам
  float best = 1e30f; int bax = -1, bk = 0; float cl[3], ch[3]; for (int k = 0; k < 3; k++) { cl[k] = 1e9; ch[k] = -1e9; }
  #define CEN(i, k) (((float *)&T[i].a)[k] + (((float *)&T[i].e1)[k] + ((float *)&T[i].e2)[k]) / 3)
  for (int i = a; i < b; i++) for (int k = 0; k < 3; k++) { float c = CEN(i, k); if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c; }
  for (int k = 0; k < 3; k++) { if (ch[k] - cl[k] < 1e-5f) continue; Node bn[16]; int cn[16] = {0}; for (int q = 0; q < 16; q++) for (int j = 0; j < 3; j++) { bn[q].lo[j] = 1e9; bn[q].hi[j] = -1e9; }
    for (int i = a; i < b; i++) { int q = (int)((CEN(i, k) - cl[k]) / (ch[k] - cl[k]) * 15.999f); Node t; bounds(i, i + 1, &t); cn[q]++; for (int j = 0; j < 3; j++) { if (t.lo[j] < bn[q].lo[j]) bn[q].lo[j] = t.lo[j]; if (t.hi[j] > bn[q].hi[j]) bn[q].hi[j] = t.hi[j]; } }
    for (int s = 1; s < 16; s++) { Node l = bn[0], r = bn[15]; int c1 = cn[0], c2 = cn[15]; for (int q = 1; q < s; q++) { c1 += cn[q]; for (int j = 0; j < 3; j++) { l.lo[j] = fminf(l.lo[j], bn[q].lo[j]); l.hi[j] = fmaxf(l.hi[j], bn[q].hi[j]); } } for (int q = s; q < 15; q++) { c2 += cn[q]; for (int j = 0; j < 3; j++) { r.lo[j] = fminf(r.lo[j], bn[q].lo[j]); r.hi[j] = fmaxf(r.hi[j], bn[q].hi[j]); } } if (!c1 || !c2) continue; float cost = area(&l) * c1 + area(&r) * c2; if (cost < best) { best = cost; bax = k; bk = s; } } }
  int m = a; if (bax < 0) { m = (a + b) / 2; } else { for (int i = a; i < b; i++) { int q = (int)((CEN(i, bax) - cl[bax]) / (ch[bax] - cl[bax]) * 15.999f); if (q < bk) { Tri t = T[i]; T[i] = T[m]; T[m++] = t; } } if (m == a || m == b) { axis_ = bax; qsort(T + a, b - a, sizeof(Tri), cmp); m = (a + b) / 2; } }
  int l = nb; nb += 2; B[me].l = l; B[me].c = 0; build(l, a, m); build(l + 1, m, b);
}
static inline unsigned rnd(unsigned *s) { *s ^= *s << 13; *s ^= *s >> 17; return *s ^= *s << 5; }
static inline float rf(unsigned *s) { return (rnd(s) >> 8) * (1.0f / 16777216); }
/** Ближайшее попадание; листва и ткань пропускают луч с вероятностью through. any — достаточно любого. */
static int hit(V o, V d, float mx, int any, unsigned *sd, float *tt, float *uu, float *vv) {
  int st[64], sp = 0, bi = -1; st[0] = 0; float ix = 1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), iy = 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), iz = 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z);
  while (sp >= 0) { Node *n = &B[st[sp--]];
    for (;;) {
      if (n->c) { for (int i = n->l; i < n->l + n->c; i++) { Tri *t = &T[i]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-12f) continue; float f = 1 / det; V s = sub(o, t->a); float u = dot(s, p) * f; if (u < 0 || u > 1) continue; V q = cross(s, t->e1); float w = dot(d, q) * f; if (w < 0 || u + w > 1) continue; float h = dot(t->e2, q) * f; if (h < 1e-4f || h >= mx) continue; float th = M[t->mat].through; if (th > 0 && rf(sd) < th) continue; mx = h; bi = i; *uu = u; *vv = w; if (any) { *tt = h; return bi; } } break; }
      Node *a = &B[n->l], *b = a + 1; float ta, tb;
      #define SL(q, r) { float x0 = (q->lo[0] - o.x) * ix, x1 = (q->hi[0] - o.x) * ix, y0 = (q->lo[1] - o.y) * iy, y1 = (q->hi[1] - o.y) * iy, z0 = (q->lo[2] - o.z) * iz, z1 = (q->hi[2] - o.z) * iz; float n0 = fmaxf(fmaxf(fminf(x0, x1), fminf(y0, y1)), fminf(z0, z1)), n1 = fminf(fminf(fmaxf(x0, x1), fmaxf(y0, y1)), fmaxf(z0, z1)); r = (n1 >= fmaxf(n0, 0) && n0 < mx) ? n0 : 1e30f; }
      SL(a, ta) SL(b, tb)
      if (ta > 1e29f && tb > 1e29f) break; if (ta <= tb) { if (tb < 1e29f) st[++sp] = (int)(b - B); n = a; } else { if (ta < 1e29f) st[++sp] = (int)(a - B); n = b; }
    } }
  *tt = mx; return bi;
}
static V skyAt(V d) { if (d.y < 0) return gnd; float k = powf(1 - d.y, 3.0f); return add(mul(zen, 1 - k), mul(hor, k)); }
static void basis(V n, V *t, V *b) { *t = norm(fabsf(n.y) < 0.9f ? cross(v(0, 1, 0), n) : cross(v(1, 0, 0), n)); *b = cross(n, *t); }
static float lumi(V a);
/** Разложить свет по группам в ячейки: сильнейшие KS групп, остаток — в последнюю занятую. Возвращает яркость остатка. */
static float pack(V *acc, Slots *o) {
  int top[KS], n = 0; float tl[KS];
  for (int g = 0; g < NG; g++) { float l = lumi(acc[g]); if (l <= 1e-9f) continue; int k = n < KS ? n++ : KS; if (k == KS) { if (l <= tl[KS - 1]) continue; k = KS - 1; } while (k > 0 && tl[k - 1] < l) { top[k] = top[k - 1]; tl[k] = tl[k - 1]; k--; } top[k] = g; tl[k] = l; }
  float r = 0; V extra = v(0, 0, 0); for (int g = 0; g < NG; g++) { int kept = 0; for (int k = 0; k < n; k++) if (top[k] == g) kept = 1; if (!kept) { extra = add(extra, acc[g]); r += lumi(acc[g]); } }
  for (int k = 0; k < KS; k++) { o->id[k] = k < n ? top[k] : (n ? top[0] : 0); o->v[k] = k < n ? acc[top[k]] : v(0, 0, 0); } if (n) o->v[n - 1] = add(o->v[n - 1], extra); return r;
}
static inline void spread(V *acc, const Slots *s, V al, float w) { for (int k = 0; k < KS; k++) { V q = s->v[k]; if (q.x + q.y + q.z <= 0) continue; acc[s->id[k]] = add(acc[s->id[k]], mul(mulv(al, q), w)); } }
static inline float slotsLum(const Slots *s) { float l = 0; for (int k = 0; k < KS; k++) l += lumi(s->v[k]); return l; }
static int pass; static volatile int next_;
#define CH 256
static void *directW(void *q) { (void)q; for (;;) { int s = __sync_fetch_and_add(&next_, CH); if (s >= NV) return 0; for (int i = s; i < s + CH && i < NV; i++) {
  unsigned sd = 7919u * (i + 1) ^ 0x9E3779B9u; float t, a, b; V n = N[i], o = S[i]; for (int w = 0; w < SUNS; w++) { float c = dot(n, sun[w]), vis = 0;
  if (c > 0) for (int k = 0; k < 8; k++) { V j = norm(add(sun[w], mul(v(rf(&sd) - .5f, rf(&sd) - .5f, rf(&sd) - .5f), 0.012f))); if (hit(o, j, 1e4f, 1, &sd, &t, &a, &b) < 0) vis += 0.125f; } dsun[w][i] = mul(sunCol, vis * fmaxf(c, 0)); }
  V acc[NG]; memset(acc, 0, sizeof acc); if (BK[i] && LAMPS_ON && !(FZ && FZ[i])) for (int l = 0; l < NL; l++) { V d0 = sub(L[l].p, o); float r2 = dot(d0, d0); if (r2 > 900) continue; float q2 = 0; for (int k = 0; k < 24; k++) { float u = 1 - 2 * (k + rf(&sd)) / 24, w = 6.2831853f * (k * 0.618034f + rf(&sd) * .1f), g = sqrtf(1 - u * u); V d = sub(add(L[l].p, mul(v(g * cosf(w), u, g * sinf(w)), L[l].r)), o); float D = sqrtf(dot(d, d)); d = mul(d, 1 / D); float cs = dot(n, d); if (cs <= 0) continue; if (hit(o, d, D - 0.02f, 1, &sd, &t, &a, &b) < 0) q2 += cs / (D * D + 0.02f); } acc[L[l].g] = add(acc[L[l].g], mul(L[l].col, q2 / 24)); } if (LAMPS_ON && !(FZ && FZ[i])) pack(acc, &dlamp[i]); } } }
static void *gatherW(void *q) { (void)q; int cur = pass & 1, prv = cur ^ 1; for (;;) { int s = __sync_fetch_and_add(&next_, CH); if (s >= NV) return 0; for (int i = s; i < s + CH && i < NV; i++) {
  if (FZ && FZ[i]) continue;
  if (!BK[i]) { sky[cur][i] = mul(skyAt(v(0, 1, 0)), 0.5f); for (int w = 0; w < SUNS; w++) sn[w][cur][i] = v(0, 0, 0); if (LAMPS_ON) memset(&lm[cur][i], 0, sizeof(Slots)); continue; }
  unsigned sd = 104729u * (i + 1) ^ (pass * 7919u) ^ 0xA5A5A5u; rnd(&sd); float r1 = rf(&sd), r2 = rf(&sd); V n = N[i], o = S[i], t, b; basis(n, &t, &b); V E = v(0, 0, 0), F[MAXS] = {{0}}, G[NG]; memset(G, 0, sizeof G); int m = BK[i] == 2 ? RAYS / 4 : RAYS;
  for (int k = 0; k < m; k++) { float u = (k + r1) / m, w = k * 0.61803398875f + r2; w = (w - floorf(w)) * 6.2831853f; float r = sqrtf(u), z = sqrtf(1 - u); V d = add(add(mul(t, r * cosf(w)), mul(b, r * sinf(w))), mul(n, z)); float h, a, c; int j = hit(o, d, 1e4f, 0, &sd, &h, &a, &c);
    if (j < 0) { E = add(E, skyAt(d)); continue; } Tri *q = &T[j]; Mat *mt = &M[q->mat]; if (dot(q->n, d) > 0 && !mt->dbl) continue; float g = 1 - a - c; int *I = q->i; V al = mt->alb;
    #define IP(X) add(add(mul(X[I[0]], g), mul(X[I[1]], a)), mul(X[I[2]], c))
    if (pass) { E = add(E, mulv(al, IP(sky[prv]))); for (int y = 0; y < SUNS; y++) F[y] = add(F[y], mulv(al, add(IP(sn[y][prv]), IP(dsun[y])))); } else for (int y = 0; y < SUNS; y++) F[y] = add(F[y], mulv(al, IP(dsun[y])));
    if (LAMPS_ON) { Slots *src = pass ? lm[prv] : dlamp; spread(G, &src[I[0]], al, g); spread(G, &src[I[1]], al, a); spread(G, &src[I[2]], al, c); } }
  float gs = 0; for (int q = 0; q < NG; q++) gs += G[q].x + G[q].y + G[q].z;
  if (bad(E.x + E.y + E.z + gs)) { static int told; if (!told++) fprintf(stderr, "не число в вершине %d\n", i); E = v(0, 0, 0); memset(G, 0, sizeof G); }
  sky[cur][i] = mul(E, 1.0f / m); for (int y = 0; y < SUNS; y++) sn[y][cur][i] = mul(F[y], 1.0f / m);
  if (LAMPS_ON) { for (int q = 0; q < NG; q++) G[q] = mul(G[q], 1.0f / m); for (int k = 0; k < KS; k++) G[dlamp[i].id[k]] = add(G[dlamp[i].id[k]], dlamp[i].v[k]); rem[i] = pack(G, &lm[cur][i]); } } } }
/** Точка под накладкой (филёнка, наличник, рама) видит изнанку вплотную: выносим её наружу. */
static void *unburyW(void *q) { (void)q; for (;;) { int s = __sync_fetch_and_add(&next_, CH); if (s >= NV) return 0; for (int i = s; i < s + CH && i < NV; i++) { if (!BK[i]) continue; unsigned sd = i + 1; for (int k = 0; k < 3; k++) { float t, a, b; int j = hit(S[i], N[i], 0.07f, 0, &sd, &t, &a, &b); if (j < 0 || dot(T[j].n, N[i]) < 0.05f) break; S[i] = add(S[i], mul(N[i], t + 0.006f)); } } } }
/** Сглаживание вдоль поверхности: соседи по рёбрам с близкой нормалью и близкой яркостью. Граница тени остаётся. */
static int *AO, *AD; static V *tmpS;
static void adjacency(int *I) { AO = calloc(NV + 1, 4); for (int i = 0; i < NT; i++) for (int k = 0; k < 3; k++) AO[I[i * 4 + k] + 1] += 2; for (int i = 0; i < NV; i++) AO[i + 1] += AO[i]; AD = malloc((size_t)AO[NV] * 4 + 4); int *c = malloc(NV * 4); memcpy(c, AO, NV * 4); for (int i = 0; i < NT; i++) for (int k = 0; k < 3; k++) { int a = I[i * 4 + k]; AD[c[a]++] = I[i * 4 + (k + 1) % 3]; AD[c[a]++] = I[i * 4 + (k + 2) % 3]; } free(c); tmpS = malloc(NV * sizeof(V)); }
static float lumi(V a) { return .2126f * a.x + .7152f * a.y + .0722f * a.z; }
static void smooth(V *E) { for (int i = 0; i < NV; i++) { V s = E[i]; float w = 1, l = lumi(E[i]) + .002f; for (int k = AO[i]; k < AO[i + 1]; k++) { int j = AD[k]; if (dot(N[i], N[j]) < 0.9f) continue; float r = (lumi(E[j]) + .002f) / l; if (r < 1) r = 1 / r; float g = r > 1.6f ? 0 : (1.6f - r) / .6f; s = add(s, mul(E[j], g * .5f)); w += g * .5f; } tmpS[i] = FZ && FZ[i] ? E[i] : mul(s, 1 / w); } memcpy(E, tmpS, NV * sizeof(V)); }
static void smoothL(Slots *E) { for (int i = 0; i < NV; i++) { V acc[NG]; memset(acc, 0, sizeof acc); float l = slotsLum(&E[i]) + .002f, w = 1; V one = v(1, 1, 1); spread(acc, &E[i], one, 1); for (int k = AO[i]; k < AO[i + 1]; k++) { int j = AD[k]; if (dot(N[i], N[j]) < 0.9f) continue; float r = (slotsLum(&E[j]) + .002f) / l; if (r < 1) r = 1 / r; float g = r > 1.6f ? 0 : (1.6f - r) / .6f; if (g <= 0) continue; spread(acc, &E[j], one, g * .5f); w += g * .5f; } for (int q = 0; q < NG; q++) acc[q] = mul(acc[q], 1 / w); if (FZ && FZ[i]) tmpL[i] = E[i]; else pack(acc, &tmpL[i]); } memcpy(E, tmpL, NV * sizeof(Slots)); }
static void run(void *(*f)(void *), int nt) { pthread_t th[16]; next_ = 0; for (int i = 0; i < nt; i++) pthread_create(&th[i], 0, f, 0); for (int i = 0; i < nt; i++) pthread_join(th[i], 0); }
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); RAYS = atoi(argv[3]); int passes = atoi(argv[4]), nt = argc > 5 ? atoi(argv[5]) : 2; int h[6]; if (!f || fread(h, 4, 6, f) != 6) return 1; NV = h[0]; NT = h[1]; NM = h[2]; NL = h[3]; SUNS = h[4]; LAMPS_ON = h[5] & 1 && NL > 0; if (SUNS > MAXS) return 2;
  float env[12], sd3[3 * MAXS]; size_t ok = fread(sd3, 4, 3 * SUNS, f); ok += fread(env, 4, 12, f); for (int w = 0; w < SUNS; w++) sun[w] = v(sd3[w * 3], sd3[w * 3 + 1], sd3[w * 3 + 2]); sunCol = v(env[0], env[1], env[2]); zen = v(env[3], env[4], env[5]); hor = v(env[6], env[7], env[8]); gnd = v(env[9], env[10], env[11]);
  P = malloc(NV * sizeof(V)); N = malloc(NV * sizeof(V)); S = calloc(NV, sizeof(V)); BK = malloc(NV); T = malloc(NT * sizeof(Tri)); M = malloc(NM * sizeof(Mat)); L = malloc((NL + 1) * sizeof(Lamp)); B = malloc(2 * NT * sizeof(Node)); int *I = malloc(NT * 16);
  ok += fread(P, sizeof(V), NV, f); ok += fread(N, sizeof(V), NV, f); ok += fread(BK, 1, NV, f); ok += fread(I, 16, NT, f);
  for (int i = 0; i < NM; i++) { float q[5]; ok += fread(q, 4, 5, f); M[i].alb = v(q[0], q[1], q[2]); M[i].through = q[3]; M[i].dbl = q[4] > 0; } for (int i = 0; i < NL; i++) { float q[8]; ok += fread(q, 4, 8, f); L[i].p = v(q[0], q[1], q[2]); L[i].col = v(q[3], q[4], q[5]); L[i].r = q[6]; L[i].g = (int)q[7]; if (L[i].g < 0 || L[i].g >= NG) return 3; }
  // замороженные вершины: свет из кэша прежнего запекания, не пересчитывается, но служит источником отражений
  V *cSky = 0, *cSun[MAXS] = {0}; unsigned char *cId = 0; V *cL = 0; int nf = 0;
  if (h[5] & 2) { FZ = malloc(NV); ok += fread(FZ, 1, NV, f); cSky = malloc(NV * sizeof(V)); ok += fread(cSky, sizeof(V), NV, f); for (int w = 0; w < SUNS; w++) { cSun[w] = malloc(NV * sizeof(V)); ok += fread(cSun[w], sizeof(V), NV, f); } if (LAMPS_ON) { cId = malloc((size_t)NV * KS); ok += fread(cId, 1, (size_t)NV * KS, f); cL = malloc((size_t)NV * KS * sizeof(V)); ok += fread(cL, sizeof(V), (size_t)NV * KS, f); } for (int i = 0; i < NV; i++) nf += FZ[i]; fprintf(stderr, "заморожено %d из %d вершин\n", nf, NV); }
  fclose(f); (void)ok;
  for (int i = 0; i < NV; i++) if (bad(N[i].x + N[i].y + N[i].z) || dot(N[i], N[i]) < .25f) N[i] = v(0, 1, 0);
  // точка измерения: чуть внутрь своих треугольников и над поверхностью — чтобы угол не попадал в соседнюю стену
  float *w = calloc(NV, 4); V *C = calloc(NV, sizeof(V)); for (int i = 0; i < NT; i++) { int *q = I + i * 4; V a = P[q[0]], b = P[q[1]], c = P[q[2]]; Tri *t = &T[i]; t->a = a; t->e1 = sub(b, a); t->e2 = sub(c, a); t->n = norm(cross(t->e1, t->e2)); t->i[0] = q[0]; t->i[1] = q[1]; t->i[2] = q[2]; t->mat = q[3]; V m = mul(add(add(a, b), c), 1 / 3.f); for (int k = 0; k < 3; k++) { C[q[k]] = add(C[q[k]], m); w[q[k]]++; } }
  for (int i = 0; i < NV; i++) { V m = w[i] ? mul(C[i], 1 / w[i]) : P[i], d = sub(m, P[i]); float l = sqrtf(dot(d, d)); S[i] = add(add(P[i], mul(d, l > 0.03f ? 0.03f / l : 1)), mul(N[i], 0.006f)); }
  nb = 1; build(0, 0, NT); adjacency(I); for (int k = 0; k < 2; k++) { sky[k] = calloc(NV, sizeof(V)); for (int w = 0; w < SUNS; w++) sn[w][k] = calloc(NV, sizeof(V)); if (LAMPS_ON) lm[k] = calloc(NV, sizeof(Slots)); } for (int w = 0; w < SUNS; w++) dsun[w] = calloc(NV, sizeof(V)); if (LAMPS_ON) { dlamp = calloc(NV, sizeof(Slots)); tmpL = calloc(NV, sizeof(Slots)); rem = calloc(NV, 4); }
  if (FZ) for (int i = 0; i < NV; i++) if (FZ[i]) { for (int k = 0; k < 2; k++) { sky[k][i] = cSky[i]; for (int w = 0; w < SUNS; w++) sn[w][k][i] = cSun[w][i]; if (LAMPS_ON) for (int q = 0; q < KS; q++) { lm[k][i].id[q] = cId[i * KS + q]; lm[k][i].v[q] = cL[i * KS + q]; } } if (LAMPS_ON) dlamp[i] = lm[0][i]; }
  run(unburyW, nt); run(directW, nt); fprintf(stderr, "прямой свет готов\n"); for (pass = 0; pass < passes; pass++) { run(gatherW, nt); int c = pass & 1; for (int k = 0; k < (pass == passes - 1 ? 4 : 2); k++) { smooth(sky[c]); for (int w = 0; w < SUNS; w++) smooth(sn[w][c]); if (k < 2 && LAMPS_ON) smoothL(lm[c]); } fprintf(stderr, "проход %d\n", pass + 1); }
  int c = (passes - 1) & 1; f = fopen(argv[2], "wb"); fwrite(sky[c], sizeof(V), NV, f); if (LAMPS_ON) { unsigned char *ids = malloc((size_t)NV * KS); V *vals = malloc((size_t)NV * KS * sizeof(V)); for (int i = 0; i < NV; i++) for (int k = 0; k < KS; k++) { ids[i * KS + k] = lm[c][i].id[k]; vals[i * KS + k] = lm[c][i].v[k]; } fwrite(ids, 1, (size_t)NV * KS, f); fwrite(vals, sizeof(V), (size_t)NV * KS, f); fwrite(rem, 4, NV, f); } for (int w = 0; w < SUNS; w++) fwrite(sn[w][c], sizeof(V), NV, f); fclose(f); return 0;
}
