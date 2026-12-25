// Морозные узоры на стекле — «папоротник», а не снежинки.
//
// Снежинка растёт в воздухе, со всех сторон одинаково переохлаждённом: шесть равных лучей. На стекле иначе. Лёд
// зарождается у холодной рамы, на царапинах и пылинках, и растёт в тонкой плёнке по стеклу, а середина стекла теплее
// (с той стороны комната). Ветви, вышедшие раньше, отнимают у соседок влагу и холод; выживают длинные стволы,
// которые на ходу выпускают боковые веточки под углом решётки льда (60°), у тех свои веточки — перо или лист
// папоротника. Здесь так и растёт:
//   — поле — одно стекло, не бесшовное; v = 0 — низ (снизу холоднее: холодный воздух стекает вниз);
//   — стволы выходят от краёв (снизу гуще) и вдоль пары царапин, направления — по осям решётки зародыша;
//   — ветви растут по очереди во времени (очередь событий): место достаётся тому, кто пришёл раньше;
//   — скорость падает к тёплой середине и сверху; ветвь останавливается у чужого льда или когда кончился запас.
// Выход: N×N байт плотности и N×N байт времени нарастания (0…254 — когда точка замёрзла, 255 — не замёрзла).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>

static int N;
static float *DEN, *AGE;
static unsigned short *OCC; // занятость на грубой сетке (шаг G пикселей): чья ветвь там
static int G = 2, GN, NEXT = 1;
static unsigned s0 = 1;
static float rnd(void) {
  s0 ^= s0 << 13;
  s0 ^= s0 >> 17;
  s0 ^= s0 << 5;
  return (s0 >> 8) / 16777216.f;
}
typedef struct {
  float x, y, a, w, t, left, step; // позиция, направление, толщина, время, запас длины, путь до следующей ветки
  int gen, side, owner, parent, grace;
  float o, bend, k; // ориентация решётки, изгиб, текущая кривизна
} Br;
static Br *Q;
static int nq, capq;
static void push(Br b) {
  if (nq == capq) Q = realloc(Q, (capq = capq * 2 + 64) * sizeof(Br));
  int i = nq++;
  while (i && Q[(i - 1) / 2].t > b.t) {
    Q[i] = Q[(i - 1) / 2];
    i = (i - 1) / 2;
  }
  Q[i] = b;
}
static Br pop(void) {
  Br r = Q[0], b = Q[--nq];
  int i = 0;
  for (;;) {
    int c = 2 * i + 1;
    if (c >= nq) break;
    if (c + 1 < nq && Q[c + 1].t < Q[c].t) c++;
    if (Q[c].t >= b.t) break;
    Q[i] = Q[c];
    i = c;
  }
  if (nq) Q[i] = b;
  return r;
}
/** Теплота стекла: 0 у рамы, к середине до 1; сверху теплее. Скорость роста — 1 − теплота. */
static float warm(float x, float y) {
  float u = x / N, v = y / N, e = fminf(fminf(u, 1 - u), fminf(v, 1 - v)) * 2;
  float w = powf(e, 0.8f) * 0.9f + 0.3f * v;
  return w > 1 ? 1 : w;
}
/** Мазок: кружок радиуса r с мягким краем; плотность — максимум, время — минимум. */
static void dab(float x, float y, float r, float t, float k) {
  int x0 = (int)floorf(x - r - 1), x1 = (int)ceilf(x + r + 1), y0 = (int)floorf(y - r - 1), y1 = (int)ceilf(y + r + 1);
  for (int j = y0; j <= y1; j++) {
    if (j < 0 || j >= N) continue;
    for (int i = x0; i <= x1; i++) {
      if (i < 0 || i >= N) continue;
      float d = hypotf(i + 0.5f - x, j + 0.5f - y), c = r + 0.6f - d;
      if (c <= 0) continue;
      c = (c > 1 ? 1 : c) * k;
      int q = j * N + i;
      if (c > DEN[q]) DEN[q] = c;
      if (t < AGE[q]) AGE[q] = t;
    }
  }
}
static int occAt(float x, float y) {
  int i = (int)(x / G), j = (int)(y / G);
  if (i < 0 || j < 0 || i >= GN || j >= GN) return 65535;
  return OCC[j * GN + i];
}
static void claim(float x, float y, float r, int owner) {
  int rr = (int)ceilf(r / G), ci = (int)(x / G), cj = (int)(y / G);
  for (int j = cj - rr; j <= cj + rr; j++)
    for (int i = ci - rr; i <= ci + rr; i++)
      if (i >= 0 && j >= 0 && i < GN && j < GN && !OCC[j * GN + i]) OCC[j * GN + i] = (unsigned short)owner;
}
/** Сколько льда вокруг точки (клетки 5×5 грубой сетки), не считая своей ветви и её родителя. */
static float crowd(float x, float y, int own, int parent) {
  int ci = (int)(x / G), cj = (int)(y / G), n = 0;
  for (int j = cj - 2; j <= cj + 2; j++)
    for (int i = ci - 2; i <= ci + 2; i++) {
      if (i < 0 || j < 0 || i >= GN || j >= GN) {
        n++;
        continue;
      }
      int o = OCC[j * GN + i];
      if (o && o != own && o != parent) n++;
    }
  return n / 25.f;
}
/** Ближайшая к a ось решётки: o + k·60°. */
static float snap(float a, float o) {
  float k = roundf((a - o) / (float)(M_PI / 3));
  return o + k * (float)(M_PI / 3);
}
int main(int argc, char **argv) {
  // frost N стволов_снизу seed out [густота веток] [предел времени]
  N = atoi(argv[1]);
  int per = atoi(argv[2]);
  s0 = (unsigned)atoi(argv[3]) * 2654435761u + 1;
  float bush = argc > 5 ? atof(argv[5]) : 1;
  size_t n = (size_t)N * N;
  DEN = calloc(n, 4);
  AGE = malloc(n * 4);
  for (size_t i = 0; i < n; i++) AGE[i] = 1e30f;
  GN = N / G + 1;
  OCC = calloc((size_t)GN * GN, 2);
  float sc = N / 512.f; // все размеры — от стекла в 512 пикселей
  // зародыши по краям: снизу per, по бокам per/2, сверху per/4
  int cnt[4] = {per, per / 2 + 1, per / 2 + 1, per / 4 + 1};
  for (int side = 0; side < 4; side++)
    for (int k = 0; k < cnt[side]; k++) {
      float s = (k + 0.15f + 0.7f * rnd()) / cnt[side] * N, in = 1 + rnd() * 2;
      Br b = {0};
      b.x = side == 0 || side == 3 ? s : side == 1 ? in : N - 1 - in;
      b.y = side == 0 ? in : side == 3 ? N - 1 - in : s;
      float inward = side == 0 ? M_PI / 2 : side == 3 ? -M_PI / 2 : side == 1 ? 0 : M_PI;
      b.o = rnd() * (float)(M_PI / 3);
      // ствол — по оси решётки, ближайшей к «внутрь», с разбросом
      b.a = snap(inward + (rnd() - 0.5f) * 1.1f, b.o);
      b.w = (2.4f + rnd() * 0.9f) * sc;
      b.t = (side == 0 ? 0 : side == 3 ? 0.25f : 0.1f) + rnd() * rnd() * 0.6f;
      b.left = (0.35f + 0.5f * rnd()) * N * (side == 3 ? 0.6f : 1);
      b.step = (8 + rnd() * 6) * sc;
      b.gen = 0;
      b.side = rnd() < 0.5f ? 1 : -1;
      b.owner = NEXT++;
      b.bend = 0;
      b.k = (rnd() - 0.5f) * 0.01f;
      push(b);
    }
  // царапины: короткий ряд зародышей вдоль линии, ветви поперёк неё
  int scr = 1 + (int)(rnd() * 2.2f);
  for (int c = 0; c < scr; c++) {
    float x0 = N * (0.2f + 0.6f * rnd()), y0 = N * (0.15f + 0.45f * rnd()), an = rnd() * (float)M_PI, L = N * (0.1f + 0.2f * rnd());
    for (int k = 0; k < 7; k++) {
      Br b = {0};
      float q = (k / 6.f - 0.5f) * L;
      b.x = x0 + cosf(an) * q;
      b.y = y0 + sinf(an) * q;
      b.o = an;
      b.a = snap(an + (k & 1 ? 1 : -1) * (float)(M_PI / 3) * (1 + (rnd() < 0.3f)), an);
      b.w = (1.6f + rnd() * 0.5f) * sc;
      b.t = 0.25f + rnd() * 0.4f;
      b.left = (0.08f + 0.12f * rnd()) * N;
      b.step = (6 + rnd() * 5) * sc;
      b.gen = 1;
      b.side = k & 1 ? 1 : -1;
      b.owner = NEXT++;
      b.bend = 0;
      b.k = (rnd() - 0.5f) * 0.01f;
      push(b);
    }
  }
  float tmax = 0, TL = argc > 6 ? atof(argv[6]) : 1.3f; // предел времени: иней успел вырасти до сих пор
  const float ds = 1.0f * sc;
  while (nq) {
    Br b = pop();
    if (b.t > TL) continue;
    float wm = warm(b.x, b.y), sp = powf(fmaxf(0, 1 - wm), 1.3f);
    if (sp < 0.03f || b.left <= 0 || b.w < 0.55f * sc) continue;
    float nx = b.x + cosf(b.a) * ds, ny = b.y + sinf(b.a) * ds;
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
    // лёд впереди (свой ли, чужой) — стоп; новая ветка первые шаги не видит родителя, из которого выходит
    float look = b.w + 2.4f * sc, ax = nx + cosf(b.a) * look, ay = ny + sinf(b.a) * look;
    int oc = occAt(ax, ay);
    if (oc && oc != b.owner && !(b.grace > 0 && oc == b.parent)) continue;
    dab(nx, ny, b.w, b.t, 1);
    claim(nx, ny, b.w * 0.7f, b.owner);
    if (b.t > tmax) tmax = b.t;
    b.x = nx;
    b.y = ny;
    b.left -= ds;
    if (b.grace > 0) b.grace--;
    b.t += ds / (N * 0.5f) / (0.1f + sp); // к тёплой середине — медленнее
    b.w *= 1 - 0.0010f * (1 + b.gen) / sc;
    // Кривизна: (1) решётка не жёсткая — кривизна ветви медленно блуждает; (2) кончик уходит от чужого льда к свободному
    // месту — там больше пара (сравниваем, сколько льда впереди слева и справа); (3) у веток — закрутка в свою сторону.
    b.k += (rnd() - 0.5) * 0.0045;
    b.k *= 0.985;
    float la = 7 * sc, sl = b.a + 0.55f, sr = b.a - 0.55f;
    float dl = crowd(b.x + cosf(sl) * la, b.y + sinf(sl) * la, b.owner, b.parent), dr = crowd(b.x + cosf(sr) * la, b.y + sinf(sr) * la, b.owner, b.parent);
    b.a += b.k + 0.09f * (dr - dl) + (b.gen ? b.side * 0.0035f * (1 + b.gen) : 0);
    // и лишь слабая память о решётке у веток
    if (b.gen) b.a += (snap(b.a, b.o) - b.a) * 0.01f;
    b.step -= ds;
    if (b.step <= 0 && b.gen < 3) {
      // боковые ветки под 60°: у ствола — парами в обе стороны (перо), у веток — в одну
      for (int k = 0; k < (b.gen == 0 && rnd() < 0.75f ? 2 : 1); k++) {
        Br c = b;
        c.gen = b.gen + 1;
        c.side = k ? -b.side : b.side;
        c.a = b.a + c.side * (float)(M_PI / 3) * (0.85f + 0.3f * rnd());
        c.o = c.a;
        c.k = 0;
        c.w = b.w * (0.6f + 0.12f * rnd());
        c.left = fminf(b.left * (0.18f + 0.25f * rnd()) * bush, N * 0.16f / (1 + b.gen));
        c.step = (4 + rnd() * 3) * sc / (1 + 0.5f * b.gen);
        c.t = b.t + 0.001f;
        c.parent = b.owner;
        c.owner = NEXT++;
        c.grace = (int)(b.w * 3 / ds) + 2;
        push(c);
      }
      if (b.gen > 0) b.side = -b.side;
      b.step = (b.gen == 0 ? 3.5f + rnd() * 2.5f : 3 + rnd() * 3) * sc;
    }
    push(b);
  }
  FILE *f = fopen(argv[4], "wb");
  unsigned char *o = malloc(n * 2);
  for (size_t i = 0; i < n; i++) {
    o[i * 2] = (unsigned char)(fminf(1, DEN[i]) * 255);
    o[i * 2 + 1] = AGE[i] > 1e29f ? 255 : (unsigned char)(fminf(1, AGE[i] / tmax) * 254);
  }
  fwrite(o, 1, n * 2, f);
  fclose(f);
  fprintf(stderr, "время %.2f\n", tmax);
  return 0;
}
