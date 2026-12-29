/* Классы развёрток: все остовные деревья графа смежности ячеек (до 32 рёбер — у 16-ячейника граф Q4:
   16 вершин, 32 ребра) и их канонические представители по группе симметрий.
   Вход (stdin): NV NE, NE пар вершин рёбер, затем G и G строк по NE чисел — образы рёбер.
   Выход (stdout): строки «маска стабилизатор», маска — 32 бита (бит i — ребро i в дереве), по возрастанию маски.
   Собирает и запускает dev/nets16.mjs. */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
static int NE, NV;
static int ea[32], eb[32], G;
static uint32_t (*T)[4][256];
static int par[32], rnk[32];
static int stackA[64], stackB[64], sp;
static long long trees = 0, classes = 0, sumOrbit = 0;
static int find(int x) { while (par[x] != x) x = par[x]; return x; }
static int unite(int a, int b) {
  a = find(a); b = find(b); if (a == b) return 0;
  if (rnk[a] < rnk[b]) { int t = a; a = b; b = t; }
  par[b] = a; stackA[sp] = b; stackB[sp] = (rnk[a] == rnk[b]); if (rnk[a] == rnk[b]) rnk[a]++; sp++;
  return 1;
}
static void undo(void) { sp--; int b = stackA[sp]; int a = par[b]; par[b] = b; if (stackB[sp]) rnk[a]--; }
static inline uint32_t img(int g, uint32_t m) {
  return T[g][0][m & 255] | T[g][1][(m >> 8) & 255] | T[g][2][(m >> 16) & 255] | T[g][3][(m >> 24) & 255];
}
static void leaf(uint32_t m) {
  trees++;
  int stab = 0;
  for (int g = 0; g < G; g++) { uint32_t x = img(g, m); if (x < m) return; if (x == m) stab++; }
  classes++; sumOrbit += G / stab;
  printf("%u %d\n", m, stab);
}
static void rec(int i, int k, uint32_t m) {
  if (k == NV - 1) { leaf(m); return; }
  if (k + (NE - i) < NV - 1) return;
  if (unite(ea[i], eb[i])) { rec(i + 1, k + 1, m | (1u << i)); undo(); }
  rec(i + 1, k, m);
}
int main(void) {
  if (scanf("%d %d", &NV, &NE) != 2 || NE > 32 || NV > 32) return 1;
  for (int i = 0; i < NE; i++) if (scanf("%d %d", &ea[i], &eb[i]) != 2) return 1;
  if (scanf("%d", &G) != 1) return 1;
  T = calloc(G, sizeof *T);
  for (int g = 0; g < G; g++) for (int i = 0; i < NE; i++) {
    int j; if (scanf("%d", &j) != 1) return 1;
    for (int byte = 0; byte < 4; byte++) if (i / 8 == byte) for (int v = 0; v < 256; v++) if (v >> (i % 8) & 1) T[g][byte][v] |= 1u << j;
  }
  for (int v = 0; v < NV; v++) { par[v] = v; rnk[v] = 0; }
  rec(0, 0, 0);
  fprintf(stderr, "trees %lld classes %lld orbit-sum %lld\n", trees, classes, sumOrbit);
  return 0;
}
