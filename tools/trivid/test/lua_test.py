# Проверка Lua-ядра расширения Aseprite через lupa: тот же объём и те же пиксели, что у JS-ядра.
import json, sys, lupa
ref = json.load(open(sys.argv[1]))
L = lupa.LuaRuntime(unpack_returned_tuples=True)
L.execute(open(sys.argv[2], encoding='utf-8').read())
T = L.globals().Trivid
w, px = ref['w'], ref['px']
def get(x, y):
    i = (y * w + x) * 4
    return px[i] | (px[i+1] << 8) | (px[i+2] << 16) | (px[i+3] << 24)
vol = T.build(w // 2, get)
assert vol.count == ref['count'], (vol.count, ref['count'])
def run(cam):
    acc = {'n': 0, 's': 0}
    def put(x, y, c):
        acc['n'] += 1; acc['s'] += (c & 255) + 2 * ((c >> 8) & 255) + 3 * ((c >> 16) & 255)
    opts = L.eval('{mode="normal"}')
    T.render(vol, cam, opts, put)
    return acc
a = run(T.freeCamera(32, 45, 30, 2)); b = run(T.pixelCamera(32, 1, 1, 2)); c = run(T.pixelCamera(32, 2, 2, 4))
print('lua', vol.count, a, b, c['n']); print('js ', ref['count'], ref['free'], ref['sumFree'], ref['pix'], ref['sumPix'], ref['pix2'])
assert a['n'] == ref['free'] and b['n'] == ref['pix'] and c['n'] == ref['pix2']
assert abs(a['s'] - ref['sumFree']) <= a['n'] * 6 and abs(b['s'] - ref['sumPix']) <= b['n'] * 6
print('OK')
