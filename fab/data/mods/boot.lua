-- 믿는 쪽의 코드. 모드의 코드는 아래의 G 만 보는 환경에서 돈다(파일 · 운영체제 · ffi 에 닿지 못한다)
local CFG = CFG
local bit = require('bit')
local G = {}
for _, k in ipairs{'assert','error','ipairs','next','pairs','pcall','xpcall','rawequal','rawget','rawset','select','setmetatable','getmetatable','tonumber','tostring','type','collectgarbage'} do G[k] = _G[k] end
G._G = G; G._ENV = G
G._VERSION = 'Lua 5.2'
G.rawlen = function(t) return #t end
G.print = function(...) if CFG.verbose then print(...) end end
G.log = function(s) if CFG.verbose then print('LOG', tostring(s)) end end
G.localised_print = function() end
G.table_size = function(t) local n = 0; for _ in pairs(t) do n = n + 1 end; return n end
local function copy(t) local o = {}; for k, v in pairs(t) do o[k] = v end; return o end
G.math = copy(math); G.string = string; G.table = copy(table)
G.math.pow = G.math.pow or function(a, b) return a ^ b end
G.table.unpack = unpack; G.unpack = nil
G.table.pack = function(...) return { n = select('#', ...), ... } end
local function u32(x) return x < 0 and x + 4294967296 or x end
G.bit32 = {
  band = function(...) return u32(bit.band(...)) end, bor = function(...) return u32(bit.bor(...)) end, bxor = function(...) return u32(bit.bxor(...)) end,
  bnot = function(a) return u32(bit.bnot(a)) end, lshift = function(a, n) return u32(bit.lshift(a, n)) end, rshift = function(a, n) return u32(bit.rshift(a, n)) end,
  btest = function(...) return bit.band(...) ~= 0 end,
}
G.load = function(s, name, mode, env) return load(s, name, 't', env or G) end
G.debug = { getinfo = function() return { short_src = '?', source = '?', currentline = 0 } end, traceback = function(m) return tostring(m) end }
local function ser(v, depth, seen)
  if type(v) == 'table' then
    if seen[v] or depth > 6 then return '{…}' end
    seen[v] = true
    local o = {}
    for k, x in pairs(v) do o[#o + 1] = '[' .. ser(k, depth + 1, seen) .. ']=' .. ser(x, depth + 1, seen) end
    seen[v] = nil
    return '{' .. table.concat(o, ',') .. '}'
  end
  return type(v) == 'string' and string.format('%q', v) or tostring(v)
end
G.serpent = { block = function(t) return ser(t, 0, {}) end, line = function(t) return ser(t, 0, {}) end, dump = function(t) return ser(t, 0, {}) end }
G.defines = CFG.defines; G.feature_flags = CFG.flags; G.mods = CFG.modlist
local function ver(s) local o = {}; for d in tostring(s):gmatch('%d+') do o[#o + 1] = tonumber(d) end; return o end
G.helpers = {
  compare_versions = function(a, b) local p, q = ver(a), ver(b); for i = 1, 4 do local x, y = p[i] or 0, q[i] or 0; if x ~= y then return x < y and -1 or 1 end end; return 0 end,
  game_version = CFG.modlist.base,
}

local function read(p) local f = io.open(p, 'rb'); if not f then return nil end; local s = f:read('*a'); f:close(); if s and s:sub(1, 3) == '\239\187\191' then s = s:sub(4) end; return s end
local stack, loaded = {}, {}
local roots = {}
for _, m in ipairs(CFG.order) do roots[m.name] = m.root end
local lualib = roots.core .. '/lualib'
local function find(name)
  local cur, tries = stack[#stack], {}
  name = name:gsub('\\', '/'):gsub('%.lua$', '')
  local mod, rest = name:match('^__(.-)__[/%.]?(.*)$')
  local function add(base, n) tries[#tries + 1] = base .. '/' .. n .. '.lua'; local d = n:gsub('%.', '/'); if d ~= n then tries[#tries + 1] = base .. '/' .. d .. '.lua' end end
  if mod then if not roots[mod] then error('모드가 없다: ' .. name, 3) end; add(roots[mod], rest) else add(cur.root, name); add(cur.dir, name); add(lualib, name) end
  for _, p in ipairs(tries) do local s = read(p); if s then return p, s, mod and roots[mod] or (p:sub(1, #lualib) == lualib and lualib or cur.root) end end
  error("module '" .. name .. "' not found:\n  " .. table.concat(tries, '\n  '), 3)
end
local function exec(path, src, root, name)
  local fn, err = load(src, '@' .. path, 't', G)
  -- 5.1 은 줄 머리의 여는 괄호를 헷갈린다고 막는다. 5.2 처럼 앞줄에 잇는다
  while not fn and err:find('ambiguous syntax', 1, true) do
    local at, l = tonumber(err:match(':(%d+): ambiguous')), {}
    for x in (src .. '\n'):gmatch('(.-)\n') do l[#l + 1] = (x:gsub('\r$', '')) end
    local k = at - 1; while k > 1 and l[k]:match('^%s*$') do k = k - 1 end
    l[k] = l[k]:gsub('%-%-.*$', '') .. ' ' .. l[at]; l[at] = ''
    src = table.concat(l, '\n'); fn, err = load(src, '@' .. path, 't', G)
  end
  if not fn then error(err, 0) end
  stack[#stack + 1] = { root = root, dir = path:match('^(.*)/[^/]*$') }
  local r = fn(name or path:match('([^/]*)%.lua$'))
  stack[#stack] = nil
  return r
end
G.require = function(name)
  local p, src, root = find(name)
  if loaded[p] ~= nil then return loaded[p] end
  loaded[p] = true
  local r = exec(p, src, root, name)
  if r ~= nil then loaded[p] = r end
  return loaded[p]
end
G.package = { loaded = {}, path = '' }
local function stage(files)
  for _, file in ipairs(files) do for _, m in ipairs(CFG.order) do
    local p = m.root .. '/' .. file; local s = read(p)
    if s then loaded = {}; stack = { { root = m.root, dir = m.root } }; exec(p, s, m.root) end
  end end
end
local function fresh() loaded = {}; stack = { { root = roots.core, dir = roots.core } }; G.data = nil; exec(lualib .. '/dataloader.lua', read(lualib .. '/dataloader.lua'), lualib) end

-- 설정 단계
fresh()
stage{ 'settings.lua', 'settings-updates.lua', 'settings-final-fixes.lua' }
local startup, nset, own = {}, 0, 0
for _, t in ipairs{ 'bool-setting', 'int-setting', 'double-setting', 'string-setting', 'color-setting' } do
  for name, s in pairs(G.data.raw[t] or {}) do if s.setting_type == 'startup' then
    local v = s.default_value
    if s.forced_value ~= nil and s.hidden then v = s.forced_value elseif CFG.settings[name] ~= nil then v = CFG.settings[name]; own = own + 1 end
    startup[name] = { value = v }; nset = nset + 1
  end end
end
print('시작 설정 ' .. nset .. '개, 그 가운데 사용자 값이 있는 것 ' .. own .. '개')
G.settings = { startup = startup }

-- 원형 단계
fresh()
for _, f in ipairs{ 'data.lua', 'data-updates.lua', 'data-final-fixes.lua' } do local t = os.clock(); stage{ f }; print(f, string.format('%.1f초 · %d MB', os.clock() - t, collectgarbage('count') / 1024)) end

-- 내보내기
local function esc(s) return '"' .. s:gsub('[%c"\\\127-\255]', function(c) local b = c:byte(); if b >= 128 then return c end; return string.format('\\u%04x', b) end) .. '"' end
local function json(v, seen)
  local t = type(v)
  if t == 'table' then
    if seen[v] then return 'null' end
    seen[v] = true
    local o, n = {}, #v
    local count = 0; for _ in pairs(v) do count = count + 1 end
    if n > 0 and n == count then for i = 1, n do o[i] = json(v[i], seen) end; seen[v] = nil; return '[' .. table.concat(o, ',') .. ']' end
    for k, x in pairs(v) do if type(x) ~= 'function' then o[#o + 1] = esc(tostring(k)) .. ':' .. json(x, seen) end end
    seen[v] = nil
    return '{' .. table.concat(o, ',') .. '}'
  elseif t == 'string' then return esc(v)
  elseif t == 'number' then if v ~= v or v == math.huge or v == -math.huge then return 'null' end; return string.format('%.12g', v)
  elseif t == 'boolean' then return tostring(v) end
  return 'null'
end
local skip = {}
for k in ('animation animations picture pictures graphics_set working_sound sound icon icons idle_animation working_visualisations fluid_boxes_pictures pipe_picture pipe_covers circuit_connector circuit_connector_sprites corpse remnants dying_explosion damaged_trigger_effect open_sound close_sound water_reflection integration_patch radius_visualisation_picture base_picture animation_shadow belt_animation_set structure platform_picture hand_base_picture hand_open_picture hand_closed_picture hand_base_shadow hand_open_shadow hand_closed_shadow connector_frame_sprites frozen_patch light pick_sound drop_sound inventory_move_sound vehicle_impact_sound impact_category resistances'):gmatch('%S+') do skip[k] = true end
local function slim(v, seen) if type(v) ~= 'table' then return v end; if seen[v] then return nil end; seen[v] = true; local o = {}; for k, x in pairs(v) do if not skip[k] then o[k] = slim(x, seen) end end; seen[v] = nil; return o end
local f = assert(io.open(CFG.out, 'wb'))
f:write('{')
local first = true
-- 캐거나 긷는 것을 아는 데에는 무엇이 나오는지만 있으면 된다. 바닥과 나무는 수천 가지라 그 밖의 칸을 버린다
for t, key in pairs{ resource = 'minable', tree = 'minable', plant = 'minable', fish = 'minable', tile = 'fluid' } do for name, e in pairs(G.data.raw[t] or {}) do G.data.raw[t][name] = e[key] and { [key] = e[key] } or nil end end
for _, t in ipairs(CFG.types) do if G.data.raw[t] then f:write(first and '' or ',\n', esc(t), ':', json(slim(G.data.raw[t], {}), {})); first = false end end
f:write(',\n"startup-settings":', json(startup, {}), '}'); f:close()
local n = 0; for _ in pairs(G.data.raw.recipe) do n = n + 1 end
print('레시피 원형 ' .. n .. '개')
return 'ok'
