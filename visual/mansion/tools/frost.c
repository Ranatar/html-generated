// Морозные узоры: рост кристаллов льда по модели фазового поля Кобаяши (1993) на бесшовном поле.
// Выход: N×N байт плотности и N×N байт времени нарастания (когда точка замёрзла) — для каждого варианта.
// Ориентация кристаллов своя у каждого зародыша (ячейки Вороного), анизотропия шестилучевая, как у льда.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
static int N, NT; static float *P, *T, *P2, *T2, *TH0, *AGE, *EPS, *EPSD, *PX, *PY;
static float tau = 0.0003f, eb = 0.01f, del, aniso, alpha = 0.9f, gam = 10.f, K, dx = 0.03f, dt = 0.0001f; static int step;
static inline int W(int i) { return (i + N) % N; }
static void *grad(void *a) { int t = (long)a; for (int y = t; y < N; y += NT) for (int x = 0; x < N; x++) { int i = y * N + x; float gx = (P[y * N + W(x + 1)] - P[y * N + W(x - 1)]) / (2 * dx), gy = (P[W(y + 1) * N + x] - P[W(y - 1) * N + x]) / (2 * dx); PX[i] = gx; PY[i] = gy; float th = atan2f(gy, gx); EPS[i] = eb * (1 + del * cosf(aniso * (th - TH0[i]))); EPSD[i] = -eb * aniso * del * sinf(aniso * (th - TH0[i])); } return 0; }
static void *upd(void *a) { int t = (long)a; for (int y = t; y < N; y += NT) for (int x = 0; x < N; x++) {
  int i = y * N + x, r = y * N + W(x + 1), l = y * N + W(x - 1), u = W(y + 1) * N + x, d = W(y - 1) * N + x; float p = P[i];
  float lap = (P[r] + P[l] + P[u] + P[d] - 4 * p) / (dx * dx), e2 = EPS[i] * EPS[i];
  float t1 = (EPS[u] * EPSD[u] * PX[u] - EPS[d] * EPSD[d] * PX[d]) / (2 * dx), t2 = -(EPS[r] * EPSD[r] * PY[r] - EPS[l] * EPSD[l] * PY[l]) / (2 * dx);
  float gx = (e2 - EPS[l] * EPS[l]) / dx * 0 + ((EPS[r] * EPS[r]) - (EPS[l] * EPS[l])) / (2 * dx) * PX[i] + ((EPS[u] * EPS[u]) - (EPS[d] * EPS[d])) / (2 * dx) * PY[i];
  float m = alpha / 3.14159265f * atanf(gam * (1 - T[i]));
  float dp = dt / tau * (e2 * lap + gx + t1 + t2 + p * (1 - p) * (p - 0.5f + m));
  float np = p + dp; if (np < 0) np = 0; if (np > 1) np = 1; P2[i] = np;
  float lt = (T[r] + T[l] + T[u] + T[d] - 4 * T[i]) / (dx * dx); T2[i] = T[i] + dt * lt + K * (np - p);
  if (np > 0.5f && AGE[i] < 0) AGE[i] = step; } return 0; }
static void run(void *(*f)(void *)) { pthread_t th[16]; for (long t = 0; t < NT; t++) pthread_create(&th[t], 0, f, (void *)t); for (int t = 0; t < NT; t++) pthread_join(th[t], 0); }
static unsigned s0 = 12345; static float rnd() { s0 ^= s0 << 13; s0 ^= s0 >> 17; s0 ^= s0 << 5; return (s0 >> 8) / 16777216.f; }
int main(int argc, char **argv) {
  N = atoi(argv[1]); int steps = atoi(argv[2]), seeds = atoi(argv[3]); del = atof(argv[4]); aniso = atof(argv[5]); K = atof(argv[6]); s0 = atoi(argv[7]); NT = argc > 9 ? atoi(argv[9]) : 2;
  size_t n = (size_t)N * N; P = calloc(n, 4); T = calloc(n, 4); P2 = calloc(n, 4); T2 = calloc(n, 4); TH0 = calloc(n, 4); AGE = malloc(n * 4); EPS = calloc(n, 4); EPSD = calloc(n, 4); PX = calloc(n, 4); PY = calloc(n, 4);
  for (size_t i = 0; i < n; i++) AGE[i] = -1;
  float *sx = malloc(seeds * 4), *sy = malloc(seeds * 4), *so = malloc(seeds * 4); int *st = malloc(seeds * 4); for (int k = 0; k < seeds; k++) { sx[k] = rnd() * N; sy[k] = rnd() * N; so[k] = rnd() * 3.14159f; st[k] = k < seeds / 5 ? 0 : (int)(rnd() * rnd() * steps * 0.75f); }
  for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float best = 1e30f; int bk = 0; for (int k = 0; k < seeds; k++) { float ddx = fabsf(x - sx[k]), ddy = fabsf(y - sy[k]); if (ddx > N / 2) ddx = N - ddx; if (ddy > N / 2) ddy = N - ddy; float q = ddx * ddx + ddy * ddy; if (q < best) { best = q; bk = k; } } TH0[y * N + x] = so[bk]; }
  for (step = 0; step < steps; step++) { for (int k = 0; k < seeds; k++) if (st[k] == step) { int cx = (int)sx[k], cy = (int)sy[k]; if (P[cy * N + cx] > 0.1f) continue; for (int dy = -2; dy <= 2; dy++) for (int dx2 = -2; dx2 <= 2; dx2++) if (dx2 * dx2 + dy * dy <= 5) P[W(cy + dy) * N + W(cx + dx2)] = 1; } run(grad); run(upd); float *q = P; P = P2; P2 = q; q = T; T = T2; T2 = q; if (step % 500 == 0) fprintf(stderr, "шаг %d\n", step); }
  FILE *f = fopen(argv[8], "wb"); unsigned char *o = malloc(n * 2); for (size_t i = 0; i < n; i++) { float p = P[i]; o[i * 2] = (unsigned char)(fminf(1, fmaxf(0, p)) * 255); o[i * 2 + 1] = AGE[i] < 0 ? 255 : (unsigned char)(AGE[i] / steps * 254); } fwrite(o, 1, n * 2, f); fclose(f); return 0;
}
