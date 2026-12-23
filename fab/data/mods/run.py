# 설치된 게임과 모드의 데이터 단계를 게임을 켜지 않고 돌려, 모드까지 다 반영된 원형을 파일 하나로 낸다.
#   python -I -X utf8 run.py <게임 폴더> <unpack.py 로 푼 폴더> <mod-settings.dat 또는 -> <낼 파일> [쓸 모드,쓸 모드 — 없으면 모두]
# Lua 는 이 컴퓨터에 있는 lua51.dll(LuaJIT)을 부른다. 없으면 LUA_DLL 에 다른 자리를 적는다. 모드의 코드는 boot.lua 가 만든 환경 안에서만 돌아서 파일이나 운영체제에 닿지 못한다.
# 낸 파일에는 모드의 내용이 들어 있으므로 저장소에 올리지 않는다(data/local/ 은 git 이 무시한다).
# 게임은 표를 넣은 차례로 훑지만 이 Lua 는 그러지 않는다. 그래서 메뉴의 정렬 순서와 재료가 적힌 차례는 돌릴 때마다 다르다. 종류와 양은 같다.
import ctypes, json, os, re, struct, sys
game, mods, setfile, out = [p.replace('\\', '/') for p in sys.argv[1:5]]
data, api = game + '/data', game + '/doc-html/runtime-api.json'
only = set(sys.argv[5].split(',')) if len(sys.argv) > 5 else None
infos = {}
for d in sorted(os.listdir(mods)):
    p = os.path.join(mods, d)
    for root, ds, fs in os.walk(p):
        if 'info.json' in fs:
            i = json.load(open(os.path.join(root, 'info.json'), encoding='utf-8-sig'))
            if only is None or i['name'] in only: infos[i['name']] = dict(i, root=root.replace('\\', '/'))
            break
base = json.load(open(data + '/base/info.json', encoding='utf-8-sig'))
infos['base'] = dict(base, root=data + '/base', dependencies=[])
def deps(i):
    for s in i.get('dependencies', ['base']):
        m = re.match(r'^\s*(\(\?\)|\?|!|~|\+)?\s*(.+?)\s*(?:[<>=]=?\s*[\d.]+)?\s*$', s)
        if m.group(1) in ('!', '~'): continue
        yield m.group(2)
depth = {}
def dep(n, path=()):
    if n in depth: return depth[n]
    if n in path: raise SystemExit('돌고 도는 의존: ' + ' '.join(path))
    depth[n] = 1 + max([dep(x, path + (n,)) for x in deps(infos[n]) if x in infos] or [0])
    return depth[n]
order = sorted(infos, key=lambda n: (0 if n == 'base' else dep(n), n.lower()))
order.remove('base'); order.insert(0, 'base')
print('부르는 차례:', ' → '.join(order))
def dat(path):
    b = open(path, 'rb').read(); p = 9
    def s():
        nonlocal p
        e = b[p]; p += 1
        if e: return ''
        n = b[p]; p += 1
        if n == 255: n, = struct.unpack_from('<I', b, p); p += 4
        v = b[p:p + n].decode('utf-8', 'replace'); p += n; return v
    def tree():
        nonlocal p
        t = b[p]; p += 2
        if t == 0: return None
        if t == 1: p += 1; return bool(b[p - 1])
        if t == 2: p += 8; return struct.unpack_from('<d', b, p - 8)[0]
        if t == 3: return s()
        if t in (4, 5):
            n, = struct.unpack_from('<I', b, p); p += 4; o = {}
            for i in range(n):
                k = s(); o[k if t == 5 else i] = tree()
            return o
        if t in (6, 7): p += 8; return struct.unpack_from('<q' if t == 6 else '<Q', b, p - 8)[0]
        raise SystemExit('모르는 형 %d' % t)
    return tree()
sets = {}
if setfile != '-':
    sets = {k: v['value'] for k, v in dat(setfile).get('startup', {}).items() if isinstance(v, dict) and 'value' in v}
def lua(v):
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, str): return '"' + ''.join(c if 32 <= ord(c) < 127 and c not in '"\\' else ''.join('\\%03d' % x for x in c.encode('utf-8')) for c in v) + '"'
    if isinstance(v, list): return '{' + ','.join(lua(x) for x in v) + '}'
    if isinstance(v, dict): return '{' + ','.join('[%s]=%s' % (lua(k), lua(x)) for k, x in v.items()) + '}'
    return 'nil'
r = json.load(open(api, encoding='utf-8'))
def define(d):
    o = {v['name']: v['order'] for v in d.get('values', [])}
    for k in d.get('subkeys', []): o[k['name']] = define(k)
    return o
defs = {d['name']: define(d) for d in r['defines']}
defs['default_icon_size'] = 64
flags = {k: False for k in ('quality', 'rail_bridges', 'space_travel', 'spoiling', 'freezing', 'segmented_units', 'expansion_shaders')}
types = ('recipe item ammo capsule gun item-with-entity-data item-with-label item-with-inventory item-with-tags module tool armor repair-tool rail-planner selection-tool blueprint-book blueprint deconstruction-item upgrade-item spidertron-remote space-platform-starter-pack fluid '
         'assembling-machine furnace rocket-silo beacon lab mining-drill transport-belt underground-belt splitter loader loader-1x1 inserter pipe pipe-to-ground electric-pole technology item-group item-subgroup recipe-category module-category resource tree plant fish tile').split()
cfg = {'order': [{'name': 'core', 'root': data + '/core'}] + [{'name': n, 'root': infos[n]['root']} for n in order], 'modlist': {n: infos[n]['version'] for n in order},
       'defines': defs, 'flags': flags, 'settings': sets, 'out': out, 'types': types, 'verbose': os.environ.get('VERBOSE') == '1'}
L = ctypes.CDLL(os.environ.get('LUA_DLL', r"C:\Program Files\obs-studio\bin\64bit\lua51.dll"))
L.luaL_newstate.restype = ctypes.c_void_p
for n, a in (('luaL_openlibs', []), ('luaL_loadbuffer', [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p]), ('lua_pcall', [ctypes.c_int] * 3), ('lua_settop', [ctypes.c_int])): getattr(L, n).argtypes = [ctypes.c_void_p] + a
L.lua_tolstring.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p]; L.lua_tolstring.restype = ctypes.c_char_p
st = L.luaL_newstate(); L.luaL_openlibs(st)
def run(code, name):
    code = code.encode('utf-8')
    e = L.luaL_loadbuffer(st, code, len(code), name.encode()) or L.lua_pcall(st, 0, 1, 0)
    v = L.lua_tolstring(st, -1, None); v = v.decode('utf-8', 'replace') if v else ''
    if e: raise SystemExit('Lua 오류: ' + v)
    L.lua_settop(st, 0); return v
run('CFG = ' + lua(cfg), '=cfg')
here = os.path.dirname(os.path.abspath(__file__))
sys.stdout.flush()
wrapped = 'local ok, e = xpcall(function() ' + open(os.path.join(here, 'boot.lua'), encoding='utf-8').read() + ' end, function(m) return tostring(m) .. "\\n" .. debug.traceback() end) io.stdout:flush() if not ok then error(e, 0) end return "ok"'
print(run(wrapped, '=boot'))
