# 모드 zip 에서 데이터를 만드는 데 드는 글 파일(.lua · info.json · 한국어와 영어 이름)만 푼다. 게임의 모드 폴더는 읽기만 한다.
#   python -I -X utf8 unpack.py <게임의 모드 폴더> <풀 빈 폴더>
# 같은 모드의 버전이 여럿이면 가장 높은 것만 푼다. 푼 것은 남의 코드이므로 저장소 밖에 둔다.
import sys, os, zipfile, re
src, dst = sys.argv[1], sys.argv[2]
last = {}
for z in os.listdir(src):
    m = re.match(r'^(.+)_(\d+)\.(\d+)\.(\d+)\.zip$', z)
    if m: last[m[1]] = max(last.get(m[1], ((0, 0, 0), '')), (tuple(int(x) for x in m.groups()[1:]), z))
for _, z in sorted(last.values(), key=lambda v: v[1]):
    d = os.path.join(dst, z[:-4]); n = 0
    with zipfile.ZipFile(os.path.join(src, z)) as f:
        for i in f.infolist():
            if i.is_dir() or not re.search(r'(\.lua|/info\.json|/locale/(ko|en)/[^/]+\.cfg)$', i.filename): continue
            p = os.path.normpath(os.path.join(d, i.filename))
            if not p.startswith(os.path.normpath(d) + os.sep): raise SystemExit('bad path ' + i.filename)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'wb') as o: o.write(f.read(i))
            n += 1
    print(z[:-4], n)
