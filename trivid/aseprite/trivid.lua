-- Тривид для Aseprite: объём по трём видам прямо в редакторе.
-- Спрайт 2N×2N в раскладке Тривида: сверху-слева — вид сверху, снизу-слева — спереди, снизу-справа — сбоку;
-- правая верхняя четверть не используется. Пустой вид объём не ограничивает.
-- Ядро (Trivid.build, Trivid.render) не зависит от Aseprite: его же проверяют тесты.

Trivid = Trivid or {}
local T = Trivid

local function rgba(r, g, b, a) return (r & 255) | ((g & 255) << 8) | ((b & 255) << 16) | ((a & 255) << 24) end
local function R(c) return c & 255 end
local function G(c) return (c >> 8) & 255 end
local function B(c) return (c >> 16) & 255 end
local function A(c) return (c >> 24) & 255 end
T.rgba, T.R, T.G, T.B, T.A = rgba, R, G, B, A

-- getPx(x, y) → упакованный RGBA (0 — пусто). Возвращает объём: occ[i] = цвет (по граням: cz, cx, cy).
function T.build(N, getPx)
  local F, S, Tp = {}, {}, {}
  local fe, se, te = false, false, false
  for y = 0, N - 1 do for x = 0, N - 1 do
    local f = getPx(x, N + y); if A(f) < 128 then f = 0 end; F[y * N + x] = f; if f ~= 0 then fe = true end
    local s = getPx(N + x, N + y); if A(s) < 128 then s = 0 end; S[y * N + x] = s; if s ~= 0 then se = true end
    local t = getPx(x, y); if A(t) < 128 then t = 0 end; Tp[y * N + x] = t; if t ~= 0 then te = true end
  end end
  local vol = { N = N, occ = {}, cx = {}, cy = {}, cz = {}, count = 0, minY = N }
  if not (fe or se or te) then vol.minY = 0; return vol end
  for z = 0, N - 1 do for y = 0, N - 1 do
    local r0 = (N - 1 - y) * N
    local sv = S[r0 + N - 1 - z]
    if not (se and sv == 0) then
      for x = 0, N - 1 do
        local fv, tv = F[r0 + x], Tp[z * N + x]
        if not (fe and fv == 0) and not (te and tv == 0) then
          local i = x + N * (y + N * z)
          local cz = fe and fv or (se and sv or tv)
          local cx = se and sv or (fe and fv or tv)
          local cy = te and tv or (fe and fv or sv)
          vol.occ[i] = cz; vol.cz[i] = cz; vol.cx[i] = cx; vol.cy[i] = cy
          vol.count = vol.count + 1
          if y < vol.minY then vol.minY = y end
        end
      end
    end
  end end
  if vol.count == 0 then vol.minY = 0 end
  return vol
end

local function norm(v) local l = math.sqrt(v[1] ^ 2 + v[2] ^ 2 + v[3] ^ 2); if l == 0 then l = 1 end; return { v[1] / l, v[2] / l, v[3] / l } end
local function basis(f)
  local r = norm({ -f[3], 0, f[1] })
  local u = norm({ r[2] * f[3] - r[3] * f[2], r[3] * f[1] - r[1] * f[3], r[1] * f[2] - r[2] * f[1] })
  return r, u
end

-- Камеры: те же формулы, что в camera.js
function T.freeCamera(N, rot, pitch, ppu)
  local th, ph = math.rad(rot), math.rad(pitch)
  local f = { -math.sin(th) * math.cos(ph), -math.sin(ph), -math.cos(th) * math.cos(ph) }
  local r, u = basis(f)
  local W = math.ceil(N * math.sqrt(3) * ppu) + 2
  local C, D = N / 2, N * 2
  return { W = W, H = W, d = f, f = f, r = r, u = u, origin = function(px, py)
    local sx, sy = (px + 0.5 - W / 2) / ppu, (W / 2 - py - 0.5) / ppu
    return C + r[1] * sx + u[1] * sy - f[1] * D, C + r[2] * sx + u[2] * sy - f[2] * D, C + r[3] * sx + u[3] * sy - f[3] * D
  end }
end
function T.pixelCamera(N, dir, k, h)
  local i = dir % 8
  local diag = (i % 2) == 1
  local m = ((i - (diag and 1 or 0)) // 2) % 4
  local cs, sn = ({ 1, 0, -1, 0 })[m + 1], ({ 0, 1, 0, -1 })[m + 1]
  local n = N / 2
  local hw = math.max(2 * k * 2 * n, 2 * k * n)
  local hh = math.max(k * 2 * n + h * n, k * n + h * n)
  local W, H = 2 * math.ceil(hw + 2), 2 * math.ceil(hh + 2)
  local C, ox, oy = N / 2, W / 2, H / 2
  local du = diag and { -1, -2 * k / h, -1 } or { 0, -k / h, -1 }
  local function toWorld(x, y, z) return x * cs + z * sn, y, -x * sn + z * cs end
  local dx, dy, dz = toWorld(du[1], du[2], du[3])
  local f = norm({ dx, dy, dz })
  local r, u = basis(f)
  return { W = W, H = H, d = { dx, dy, dz }, f = f, r = r, u = u, origin = function(px, py)
    local sx, sy = px + 0.5 - ox, py + 0.5 - oy
    local ux, uz
    if diag then local a, b = sx / (2 * k), sy / k; ux = (a + b) / 2; uz = (b - a) / 2
    else ux = sx / (2 * k); uz = sy / k end
    local wx, _, wz = toWorld(ux, 0, uz)
    return C + wx, C, C + wz
  end }
end

local function trace(occ, N, ox, oy, oz, dx, dy, dz)
  local t0, t1, ax = -math.huge, math.huge, -1
  local o, d = { ox, oy, oz }, { dx, dy, dz }
  for a = 1, 3 do
    if d[a] == 0 then
      if o[a] < 0 or o[a] > N then return nil end
    else
      local ta, tb = -o[a] / d[a], (N - o[a]) / d[a]
      if ta > tb then ta, tb = tb, ta end
      if ta > t0 then t0 = ta; ax = a end
      if tb < t1 then t1 = tb end
    end
  end
  if t1 <= t0 then return nil end
  local e = 1e-7
  local px, py, pz = ox + dx * (t0 + e), oy + dy * (t0 + e), oz + dz * (t0 + e)
  local function cl(v) v = math.floor(v); if v < 0 then return 0 elseif v > N - 1 then return N - 1 end; return v end
  local ix, iy, iz = cl(px), cl(py), cl(pz)
  local sx, sy, sz = dx > 0 and 1 or -1, dy > 0 and 1 or -1, dz > 0 and 1 or -1
  local tdx = dx ~= 0 and math.abs(1 / dx) or math.huge
  local tdy = dy ~= 0 and math.abs(1 / dy) or math.huge
  local tdz = dz ~= 0 and math.abs(1 / dz) or math.huge
  local tmx = dx ~= 0 and ((ix + (dx > 0 and 1 or 0)) - px) / dx or math.huge
  local tmy = dy ~= 0 and ((iy + (dy > 0 and 1 or 0)) - py) / dy or math.huge
  local tmz = dz ~= 0 and ((iz + (dz > 0 and 1 or 0)) - pz) / dz or math.huge
  local last = ax
  for _ = 1, 3 * N + 3 do
    local idx = ix + N * iy + N * N * iz
    if occ[idx] then return idx, last, (last == 1 and sx or (last == 2 and sy or sz)) end
    if tmx < tmy and tmx < tmz then ix = ix + sx; if ix < 0 or ix >= N then return nil end; tmx = tmx + tdx; last = 1
    elseif tmy < tmz then iy = iy + sy; if iy < 0 or iy >= N then return nil end; tmy = tmy + tdy; last = 2
    else iz = iz + sz; if iz < 0 or iz >= N then return nil end; tmz = tmz + tdz; last = 3 end
  end
  return nil
end

-- opts: mode ('normal'|'lit'|'flat'), steps, amb (0..1), laz, lel (градусы), outline (bool)
-- putPx(x, y, packedRGBA). Возвращает число закрашенных пикселей.
function T.render(vol, cam, opts, putPx)
  local N, occ, W, H = vol.N, vol.occ, cam.W, cam.H
  local d, r, u, f = cam.d, cam.r, cam.u, cam.f
  local la, le = math.rad(opts.laz or -40), math.rad(opts.lel or 45)
  local Lv = { math.cos(le) * math.sin(la), math.sin(le), math.cos(le) * math.cos(la) }
  local Lw = { r[1] * Lv[1] + u[1] * Lv[2] - f[1] * Lv[3], r[2] * Lv[1] + u[2] * Lv[2] - f[2] * Lv[3], r[3] * Lv[1] + u[3] * Lv[2] - f[3] * Lv[3] }
  local amb, steps, mode = opts.amb or 0.3, opts.steps or 4, opts.mode or 'normal'
  local buf, hit, n = {}, {}, 0
  for py = 0, H - 1 do for px = 0, W - 1 do
    local ox, oy, oz = cam.origin(px, py)
    local idx, axis, sg = trace(occ, N, ox, oy, oz, d[1], d[2], d[3])
    if idx then
      local nv = { 0, 0, 0 }; nv[axis] = -sg
      local c
      if mode == 'normal' then
        local vx = nv[1] * r[1] + nv[2] * r[2] + nv[3] * r[3]
        local vy = nv[1] * u[1] + nv[2] * u[2] + nv[3] * u[3]
        local vz = -(nv[1] * f[1] + nv[2] * f[2] + nv[3] * f[3])
        c = rgba(math.floor((vx + 1) * 127.5), math.floor(((opts.flipg and -vy or vy) + 1) * 127.5), math.floor((vz + 1) * 127.5), 255)
      else
        local base = axis == 1 and vol.cx[idx] or (axis == 2 and vol.cy[idx] or vol.cz[idx])
        local I = 1
        if mode == 'lit' then
          local dif = math.max(0, nv[1] * Lw[1] + nv[2] * Lw[2] + nv[3] * Lw[3])
          I = amb + (1 - amb) * dif
          if steps > 0 then I = math.floor(I * steps + 0.5) / steps end
        end
        c = rgba(math.floor(R(base) * I), math.floor(G(base) * I), math.floor(B(base) * I), 255)
      end
      buf[py * W + px] = c; hit[py * W + px] = true; n = n + 1
    end
  end end
  if opts.outline and mode ~= 'normal' then
    for py = 0, H - 1 do for px = 0, W - 1 do
      local i = py * W + px
      if not hit[i] then
        local j = (px > 0 and hit[i - 1] and i - 1) or (px < W - 1 and hit[i + 1] and i + 1) or (py > 0 and hit[i - W] and i - W) or (py < H - 1 and hit[i + W] and i + W)
        if j then local c = buf[j]; buf[i] = rgba(math.floor(R(c) * 0.42), math.floor(G(c) * 0.42), math.floor(B(c) * 0.42), 255) end
      end
    end end
  end
  for i, c in pairs(buf) do putPx(i % W, i // W, c) end
  return n
end

-- ---------- Aseprite ----------
local function readSprite(spr, frame)
  if spr.width ~= spr.height or spr.width % 2 ~= 0 then return nil, 'Нужен квадратный спрайт 2N×2N (раскладка Тривида)' end
  local img = Image(spr.spec)
  img:drawSprite(spr, type(frame) == "number" and frame or frame.frameNumber)
  local pal = spr.palettes[1]
  local get
  if img.colorMode == ColorMode.INDEXED then
    local tr = spr.transparentColor
    get = function(x, y) local i = img:getPixel(x, y); if i == tr then return 0 end; local c = pal:getColor(i); return rgba(c.red, c.green, c.blue, c.alpha) end
  elseif img.colorMode == ColorMode.GRAY then
    get = function(x, y) local v = img:getPixel(x, y); local g, a = app.pixelColor.grayaV(v), app.pixelColor.grayaA(v); return rgba(g, g, g, a) end
  else
    get = function(x, y) local v = img:getPixel(x, y); return rgba(app.pixelColor.rgbaR(v), app.pixelColor.rgbaG(v), app.pixelColor.rgbaB(v), app.pixelColor.rgbaA(v)) end
  end
  return T.build(spr.width // 2, get)
end
local function toImage(vol, cam, opts)
  local img = Image(cam.W, cam.H, ColorMode.RGB)
  img:clear()
  T.render(vol, cam, opts, function(x, y, c) img:drawPixel(x, y, app.pixelColor.rgba(R(c), G(c), B(c), A(c))) end)
  return img
end

local function camFor(N, st, rot)
  if st.cam == 'Пиксельная 2:1' then return T.pixelCamera(N, math.floor(rot / 45 + 0.5) % 8, st.k, st.k * st.hm) end
  return T.freeCamera(N, rot, st.pitch, st.ppu)
end
local MODES = { ['Нормали'] = 'normal', ['Свет'] = 'lit', ['Цвет'] = 'flat' }

local function openDialog()
  local spr = app.activeSprite
  if not spr then return app.alert('Откройте спрайт в раскладке Тривида (2N×2N)') end
  local vol, err = readSprite(spr, app.activeFrame)
  if not vol then return app.alert(err) end
  local st = { rot = 45, pitch = 30, ppu = 2, cam = 'Свободная', k = 1, hm = 2, mode = 'Нормали', outline = false, zoom = 2 }
  local preview
  local function opts() return { mode = MODES[st.mode], steps = 4, amb = 0.3, outline = st.outline } end
  local function refresh() preview = toImage(vol, camFor(vol.N, st, st.rot), opts()) end
  refresh()
  local dlg = Dialog { title = 'Тривид — объём по трём видам' }
  dlg:canvas { id = 'view', width = 320, height = 320, onpaint = function(ev)
    local gc = ev.context
    gc.antialias = false
    local z = st.zoom
    local w, h = preview.width * z, preview.height * z
    gc:drawImage(preview, Rectangle(0, 0, preview.width, preview.height), Rectangle((gc.width - w) // 2, (gc.height - h) // 2, w, h))
  end }
  local function upd() refresh(); dlg:repaint() end
  dlg:combobox { id = 'cam', label = 'Камера', option = st.cam, options = { 'Свободная', 'Пиксельная 2:1' }, onchange = function() st.cam = dlg.data.cam; upd() end }
  dlg:slider { id = 'rot', label = 'Поворот', min = 0, max = 359, value = st.rot, onchange = function() st.rot = dlg.data.rot; upd() end }
  dlg:slider { id = 'pitch', label = 'Наклон', min = 0, max = 90, value = st.pitch, onchange = function() st.pitch = dlg.data.pitch; upd() end }
  dlg:slider { id = 'k', label = 'Плитка k', min = 1, max = 4, value = st.k, onchange = function() st.k = dlg.data.k; upd() end }
  dlg:combobox { id = 'mode', label = 'Режим', option = st.mode, options = { 'Нормали', 'Свет', 'Цвет' }, onchange = function() st.mode = dlg.data.mode; upd() end }
  dlg:check { id = 'outline', text = 'Контур sel-out', selected = false, onclick = function() st.outline = dlg.data.outline; upd() end }
  dlg:slider { id = 'zoom', label = 'Масштаб', min = 1, max = 6, value = st.zoom, onchange = function() st.zoom = dlg.data.zoom; dlg:repaint() end }
  dlg:number { id = 'dirs', label = 'Направлений', text = '8', decimals = 0 }
  dlg:button { text = 'Перечитать спрайт', onclick = function() local v, e = readSprite(spr, app.activeFrame); if v then vol = v; upd() else app.alert(e) end end }
  dlg:button { text = 'Лист в новый спрайт', onclick = function()
    local D = math.max(1, math.floor(dlg.data.dirs))
    local cam0 = camFor(vol.N, st, 0)
    local out = Sprite(cam0.W, cam0.H, ColorMode.RGB)
    out.filename = 'trivid_sheet'
    local modes = { MODES[st.mode] }
    if modes[1] ~= 'normal' then modes[2] = 'normal' end
    local layers = { out.layers[1] }
    layers[1].name = modes[1]
    if modes[2] then layers[2] = out:newLayer(); layers[2].name = 'normal' end
    for i = 1, D do
      if i > 1 then out:newEmptyFrame() end
      local rot = (i - 1) * 360 / D
      for li, m in ipairs(modes) do
        local o = opts(); o.mode = m
        out:newCel(layers[li], i, toImage(vol, camFor(vol.N, st, rot), o), Point(0, 0))
      end
    end
    app.refresh()
  end }
  dlg:button { text = 'Закрыть' }
  dlg:show { wait = false }
end

function init(plugin)
  plugin:newCommand { id = 'TrividPreview', title = 'Тривид: объём по трём видам…', group = 'edit_fx', onclick = openDialog }
end
function exit(plugin) end

return T
